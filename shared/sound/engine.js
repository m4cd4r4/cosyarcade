// The page-wide sound engine (contract: docs/sound/PROJECT-PLAN.md, "The engine"). createEngine() takes its outside
// world as arguments (the context maker, fetch, a clock, a random, a timer) so node --test drives it on a fake
// AudioContext; shared/sound/index.js makes the page's one instance.
//
// Graph:  voice source -> voice gain [-> panner] -> bus gain (game | ambience | music | ui | voice) -> master -> limiter -> out
// A bus gain = its level x the voice duck (game, ambience, music) x the pause (game, ambience; music -6 dB): mix.busTarget().
// Music is streamed (shared/sound/music.js): an <audio> element -> media source -> music bus.
// Muted: master at 0, every source stopped, and nothing new starts (loops and beds wait, dormant, for unmute).

import { createCuePlayer } from './cues.js';
import { busTarget, distanceGain, pickFile, volumeGain, LEVELS } from './mix.js';
import { createBeds } from './beds.js';
import { createLoops } from './loops.js';
import { createMusic } from './music.js';

export const BUSES = ['game', 'ambience', 'music', 'ui', 'voice'];
export const MASTER = 0.8;
const FADE_TC = 0.015;          // time constant for a cut voice's fade (about 50 ms to silence)
const DUCK_ATTACK_TC = 0.04;    // a voice line pulls the mix down in about 120 ms
const DUCK_RELEASE_TC = 0.15;   // and lets it back up over about half a second
const DUCK_HOLD_S = 0.2;        // after the line ends, before the release starts
const PAUSE_TC = { down: 0.08, up: 0.15 };
const VOLUME_TC = 0.05;         // a volume slider moves its gain over about 150 ms
const SYNTH_DUR_S = 1.5;       // a synth one-shot's voice is freed after its cue's `dur` (seconds), else this
const SLICE_FADE_S = 0.01;      // a sliced take fades out over its last 10 ms
export const FIRST_TAP_MS = 1000; // a play in the first second after the first unlock() may wait for its file
const METER_MS = 25;            // test mode: the meter reads the master this often (its analyser holds about 43 ms)

export function createEngine({
  makeContext = null, fetch = null, now = () => Date.now(), random = Math.random, later = Object.assign((fn, ms) => setTimeout(fn, ms), { cancel: (id) => clearTimeout(id) }),
  pageUrl = 'http://localhost/', canPlay = null, muted = false, test = true, makeAudio = null, musicOn = true,
  effectsVolume = 1, musicVolume = 1,   // the Sound Effects and Music sliders (0..1, 1 = the usual level): shared/volume.js
} = {}) {
  const player = createCuePlayer({ now, random });
  const cues = new Map();      // id -> cue
  const files = new Map();     // url -> { bytes, buffer, failed, pending }
  const log = [], dropped = [];
  const live = new Set();      // sounding one-shots: { v (cue voice), src, gain, out, stop }
  let ctx = null, master = null, buses = null, meterNode = null;
  const meter = { peak: 0, limited: 0 };    // peak: linear, since clear(); limited: reads where the limiter pulled down
  const clamp01 = (p) => (Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 1);
  let fxVol = clamp01(effectsVolume), musicVol = clamp01(musicVolume);
  let isMuted = !!muted, paused = false, duckHolds = 0, duckExternal = false, firstUnlockAt = null;
  const ears = { pos: { x: 0, y: 0, z: 0 } };

  const record = (arr, e) => { if (test) { arr.push(e); if (arr.length > 500) arr.shift(); } };
  const drop = (id, why) => { record(dropped, { id, why, t: Math.round(now()) }); return null; };

  // ---------------------------------------------------------------- the graph
  function build() {
    try { ctx = makeContext ? makeContext() : null; } catch (_) { ctx = null; }
    if (!ctx) return;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -6; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.25;
    lim.connect(ctx.destination);
    master = ctx.createGain(); master.name = 'master';
    master.gain.value = masterTarget();
    master.connect(lim);
    if (test && ctx.createAnalyser) {
      // the meter (test mode only): reads the master before the limiter, so a bot can prove the mix never reaches it
      meterNode = { an: ctx.createAnalyser(), lim, buf: null };
      meterNode.an.fftSize = 2048; meterNode.buf = new Float32Array(meterNode.an.fftSize);
      master.connect(meterNode.an);
      readMeter();
    }
    buses = {};
    for (const b of BUSES) { const g = ctx.createGain(); g.name = b; g.gain.value = target(b); g.connect(master); buses[b] = g; }
    for (const f of files.values()) if (f.start) f.start();
  }
  function readMeter() {
    const m = meterNode;
    try {
      m.an.getFloatTimeDomainData(m.buf);
      for (let i = 0; i < m.buf.length; i++) { const v = Math.abs(m.buf[i]); if (v > meter.peak) meter.peak = v; }
      if (m.lim.reduction < -0.01) meter.limited++;
    } catch (_) { /* ignore */ }
    later(readMeter, METER_MS);
  }
  const masterTarget = () => (isMuted ? 0 : MASTER);
  // Each bus's level follows its slider: music the Music slider, every other bus the Sound Effects one. The duck and the
  // pause sit on top of it (mix.busTarget). Mute is the master alone.
  const sliderLevel = (b) => (b === 'music' ? LEVELS.music * volumeGain(musicVol) : (LEVELS[b] === undefined ? 1 : LEVELS[b]) * volumeGain(fxVol));
  const target = (b) => busTarget(b, { ducked: duckHolds > 0 || duckExternal, paused, level: sliderLevel(b) });
  // Every bus change first drops what is still scheduled (a duck release waiting its hold), so a stale target computed
  // earlier never lands on top of a newer one.
  function retarget(tc, delayS = 0) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const b of BUSES) { const g = buses[b].gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(target(b), t + delayS, tc); }
  }

  // ---------------------------------------------------------------- files
  function urlFor(bank, file) {
    const picked = pickFile(file, bank.formats, canPlay);
    if (!picked) return null;
    try { return new URL(picked, new URL(bank.base || '', pageUrl)).href; } catch (_) { return null; }
  }
  // A file is fetched only once the context exists (the first unlock()): a page that is opened and never tapped, or
  // the home page, which registers every game's bank it imports, downloads no takes. pending settles once it decoded.
  function want(url) {
    if (!url || files.has(url)) return files.get(url) && files.get(url).pending;
    const f = { bytes: null, buffer: null, failed: false, pending: null, start: null };
    files.set(url, f);
    let release;
    f.pending = new Promise((ok) => { release = ok; });
    f.start = () => { f.start = null; release(load(f, url)); };
    if (ctx) f.start();
    return f.pending;
  }
  async function load(f, url) {
    try {
      const r = fetch ? await fetch(url) : null;
      if (!r || !r.ok) { f.failed = true; return; }
      f.bytes = await r.arrayBuffer();
      await decode(f);
    } catch (_) { f.failed = true; }
  }
  function decode(f) {
    if (!ctx || !f.bytes || f.buffer || f.decoding) return f.decoding;
    const bytes = f.bytes;
    f.decoding = new Promise((ok, no) => {
      try { const p = ctx.decodeAudioData(bytes, ok, no); if (p && p.then) p.then(ok, no); } catch (err) { no(err); }
    }).then((buf) => { f.buffer = buf; f.bytes = null; wake(); }, () => { f.failed = true; f.bytes = null; });
    return f.decoding;
  }
  const bufferOf = (url) => (url && files.get(url) ? files.get(url).buffer : null);

  // ---------------------------------------------------------------- one-shots
  function startVoice(id, cue, d, opts) {
    const t = ctx.currentTime + Math.max(0, opts.delay || 0);
    const gain = ctx.createGain();
    let src = null, stopFn = null;
    const at = opts.at;
    gain.gain.value = d.gain * (opts.gain === undefined ? 1 : opts.gain) * (at ? distanceGain(dist(at), cue) : 1);
    const out = at ? panner(at) : null;
    if (out) { gain.connect(out); out.connect(buses[d.bus]); } else gain.connect(buses[d.bus]);
    const v = player.begin(id, d);
    const rec = { v, gain, out, src: null, kind: 'one-shot' };
    const done = () => { if (!live.has(rec)) return; live.delete(rec); player.end(v); try { gain.disconnect(); out && out.disconnect(); } catch (_) { /* ignore */ } };
    if (cue.synth) {
      let made = null;
      try { made = cue.synth(ctx, gain, { t, rate: d.rate * (opts.rate || 1), take: d.take }) || null; } catch (_) { made = null; }
      stopFn = (when) => { try { made && made.stop && made.stop(when); } catch (_) { /* ignore */ } };
      later(done, ((cue.dur || SYNTH_DUR_S) + (t - ctx.currentTime)) * 1000 + 50);
    } else {
      src = ctx.createBufferSource();
      src.buffer = bufferOf(cue.urls[d.take]);
      src.playbackRate.value = d.rate * (opts.rate || 1);
      // soft edges (2026-12-11, "more low-fi, more soft edges"): `lp` muffles the take through a gentle low-pass (Hz),
      // `attack` fades it in over that many seconds so its first transient never clicks or snaps
      if (cue.lp > 0) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = cue.lp; f.Q.value = 0.5;
        src.connect(f); f.connect(gain);
      } else src.connect(gain);
      const level = gain.gain.value;
      if (cue.attack > 0) { gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level, t + cue.attack); }
      src.onended = done;
      const cut = cue.cuts && cue.cuts[d.take];
      if (cut && cut.dur > 0) {
        // the recording goes on past the slice: fade its last 10 ms (in time heard) so the cut never clicks
        const end = t + cut.dur / src.playbackRate.value, g = gain.gain;
        g.setValueAtTime(level, Math.max(t + (cue.attack || 0), end - SLICE_FADE_S)); g.linearRampToValueAtTime(0, end);
        src.start(t, cut.offset, cut.dur);
      } else if (cut) src.start(t, cut.offset); else src.start(t);
      stopFn = (when) => { try { src.stop(when); } catch (_) { /* ignore */ } };
    }
    rec.src = src; rec.stop = stopFn;
    live.add(rec);
    record(log, { id, take: d.take, bus: d.bus, t: Math.round(now()) });
    return rec;
  }
  function fadeOut(rec, s = FADE_TC) {
    if (!ctx) return;
    const t = ctx.currentTime;
    try { rec.gain.gain.cancelScheduledValues(t); rec.gain.gain.setTargetAtTime(0, t, s); } catch (_) { /* ignore */ }
    rec.stop(t + s * 5);
    // A buffer source frees itself on its ended event; a synth voice is freed when its stop time has passed.
    if (!rec.src) later(() => { if (live.has(rec)) { live.delete(rec); player.end(rec.v); } }, s * 5000 + 50);
  }
  const handleOf = (rec) => ({ stop: (fadeMs = 60) => fadeOut(rec, Math.max(0.001, fadeMs / 5000)) });

  // A play that can sound now starts; otherwise the reason it cannot. A context that is not running (before a real
  // gesture, or one the browser suspended) never fires a source's ended event, so nothing may start in it.
  function attempt(id, opts) {
    const cue = cues.get(id);
    if (!cue) return { why: 'unknown' };
    if (isMuted) return { why: 'muted' };
    if (!ctx) return { why: 'no-context' };
    const bus = cue.bus || 'game';
    if (paused && (bus === 'game' || bus === 'ambience')) return { why: 'paused' };
    if (ctx.state !== 'running') return { why: 'suspended' };
    const d = player.decide(id, { loaded: (k) => cue.synth || !!bufferOf(cue.urls[k]) });
    if (!d.ok) return { why: d.why };
    for (const v of d.evict) { const rec = [...live].find((r) => r.v === v); if (rec) { player.end(v); fadeOut(rec); } }
    const rec = startVoice(id, cue, d, opts);
    if (bus === 'voice') holdDuck(rec);
    return { handle: handleOf(rec) };
  }
  function play(id, opts = {}) {
    const r = attempt(id, opts);
    if (r.handle) return r.handle;
    if (hold(id, opts, r.why)) return null;
    return drop(id, r.why);
  }

  // ---------------------------------------------------------------- the first tap
  // The tap that makes the context also asks for a sound, but files decode only once the context exists (and Safari's
  // context runs only after resume() settles). So in the first second after the first unlock(), a play that cannot
  // sound yet for those reasons waits, one per cue, and plays as soon as it can; after 1 s it is dropped.
  const held = new Map();      // id -> { opts, t, job }
  function hold(id, opts, why) {
    if (why !== 'loading' && why !== 'suspended') return false;
    if (firstUnlockAt === null || now() - firstUnlockAt > FIRST_TAP_MS || held.has(id)) return false;
    const h = { opts, t: now(), job: null, why };
    h.job = later(() => { if (held.get(id) === h) { held.delete(id); drop(id, h.why); } }, FIRST_TAP_MS);
    held.set(id, h);
    return true;
  }
  function flushHeld() {
    for (const [id, h] of [...held]) {
      const r = attempt(id, h.opts);
      if (!r.handle && (r.why === 'loading' || r.why === 'suspended') && now() - h.t <= FIRST_TAP_MS) { h.why = r.why; continue; }
      held.delete(id);
      if (later.cancel) later.cancel(h.job);
      if (!r.handle) drop(id, r.why);
    }
  }

  // ---------------------------------------------------------------- ducking under the voice bus
  function holdDuck(rec) {
    duckHolds++; retarget(DUCK_ATTACK_TC);
    const prev = rec.src ? rec.src.onended : null;
    let freed = false;
    const free = () => { if (freed) return; freed = true; duckHolds = Math.max(0, duckHolds - 1); releaseDuck(); };
    if (rec.src) rec.src.onended = () => { if (prev) prev(); free(); };
    else later(free, ((cues.get(rec.v.id).dur || SYNTH_DUR_S)) * 1000);
  }
  function releaseDuck() {
    if (!ctx || duckHolds > 0 || duckExternal) return;
    retarget(DUCK_RELEASE_TC, DUCK_HOLD_S);
  }

  // ---------------------------------------------------------------- positional
  const dist = (at) => Math.hypot((at.x || 0) - ears.pos.x, (at.y || 0) - ears.pos.y, (at.z || 0) - ears.pos.z);
  function setPos(p, at) {
    const t = ctx.currentTime;
    if (p.positionX) { p.positionX.setValueAtTime(at.x || 0, t); p.positionY.setValueAtTime(at.y || 0, t); p.positionZ.setValueAtTime(at.z || 0, t); }
    else if (p.setPosition) p.setPosition(at.x || 0, at.y || 0, at.z || 0);
  }
  function panner(at) {
    const p = ctx.createPanner();
    p.panningModel = 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = 1; p.rolloffFactor = 0; // fall-off is the voice gain (mix.distanceGain, with its floor)
    setPos(p, at);
    return p;
  }
  function listener(pos = {}, facing = null) {
    ears.pos = { x: pos.x || 0, y: pos.y || 0, z: pos.z || 0 };
    if (ctx) {
      const L = ctx.listener;
      setPos(L, ears.pos);
      if (facing) {
        const len = Math.hypot(facing.x || 0, facing.z || 0) || 1, fx = (facing.x || 0) / len, fz = (facing.z || 0) / len;
        if (L.forwardX) { const t = ctx.currentTime; L.forwardX.setValueAtTime(fx, t); L.forwardY.setValueAtTime(0, t); L.forwardZ.setValueAtTime(fz, t); L.upX.setValueAtTime(0, t); L.upY.setValueAtTime(1, t); L.upZ.setValueAtTime(0, t); }
        else if (L.setOrientation) L.setOrientation(fx, 0, fz, 0, 1, 0);
      }
    }
    loops.moved(); beds.update();
  }

  // ---------------------------------------------------------------- loops and ambience (own modules)
  const io = {
    get ctx() { return ctx; }, get muted() { return isMuted; }, bus: (b) => buses && buses[b], cue: (id) => cues.get(id),
    bufferOf, panner, setPos, dist, distanceGain, later, random, now, ears: () => ears.pos, record: (e) => record(log, e), drop,
    makeAudio, url: (base, file, formats) => urlFor({ base, formats }, file),
  };
  const loops = createLoops(io);
  const beds = createBeds(io);
  const music = createMusic(io, { enabled: musicOn });
  function wake() { loops.wake(); beds.update(); music.wake(); flushHeld(); }

  // ---------------------------------------------------------------- the public face
  function useBank(bank = {}) {
    const waits = [];
    for (const [id, cue] of Object.entries(bank.cues || {})) {
      // a take is a file name, or { file, offset, dur } (seconds): a slice of a longer recording, fetched once
      const takes = (cue.files || []).map((f) => (f && typeof f === 'object' ? f : { file: f }));
      const c = { ...cue, urls: takes.map((f) => urlFor(bank, f.file)), cuts: takes.map((f) => (f.offset || f.dur ? { offset: f.offset || 0, dur: f.dur } : null)) };
      cues.set(id, c); player.define(id, c);
      c.urls.forEach((u) => waits.push(want(u)));
    }
    for (const [id, bed] of Object.entries(bank.beds || {})) {
      const url = urlFor(bank, bed.file);
      beds.define(id, { ...bed, url });
      waits.push(want(url));
    }
    return Promise.all(waits.filter(Boolean)).then(() => Promise.all([...files.values()].map((f) => f.decoding).filter(Boolean))).then(() => undefined);
  }
  function unlock() {
    if (!ctx) { build(); if (ctx) firstUnlockAt = now(); wake(); }
    try { if (ctx && ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.then) p.then(wake, () => {}); } } catch (_) { /* ignore */ }
    if (ctx) music.wake();   // every tap retries a track the browser refused before a gesture
  }
  function setMuted(m) {
    m = !!m;
    if (m === isMuted) return;
    isMuted = m;
    if (ctx) master.gain.setTargetAtTime(masterTarget(), ctx.currentTime, 0.02);
    if (m) { for (const rec of [...live]) fadeOut(rec); loops.sleep(); beds.sleep(); music.sleep(); }
    else wake();
  }
  // The Sound Effects slider: every bus but music (game, ambience, ui, voice).
  function setEffectsVolume(p) {
    fxVol = clamp01(p);
    retarget(VOLUME_TC);
  }
  // The Music slider: the music bus only.
  function setMusicVolume(p) {
    musicVol = clamp01(p);
    retarget(VOLUME_TC);
  }
  function pauseGame(p) {
    p = !!p;
    if (p === paused) return;
    paused = p;
    retarget(p ? PAUSE_TC.down : PAUSE_TC.up);
  }
  function duck(on) {
    duckExternal = !!on;
    if (on) retarget(DUCK_ATTACK_TC); else releaseDuck();
  }
  function active() {
    return [...[...live].map((r) => ({ id: r.v.id, take: r.v.take, bus: r.v.bus, kind: 'one-shot' })), ...loops.active(), ...beds.active(), ...music.active()];
  }

  return {
    unlock, setMuted, isMuted: () => isMuted, setEffectsVolume, setMusicVolume, effectsVolume: () => fxVol, musicVolume: () => musicVol, useBank, play, listener, pauseGame, duck,
    loop: (id, opts) => loops.loop(id, opts),
    music,
    ambience: (entries) => beds.set(entries),
    get context() { return ctx; },
    get paused() { return paused; },
    log, dropped, active, clear: () => { log.length = 0; dropped.length = 0; meter.peak = 0; meter.limited = 0; },
    get meter() { return { peak: meter.peak > 0 ? 20 * Math.log10(meter.peak) : -Infinity, limited: meter.limited }; },
  };
}
