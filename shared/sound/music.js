// Background music (plan: docs/music/PROJECT-PLAN.md). A track is streamed through an <audio> element wired in with
// createMediaElementSource (never decoded: a 3-minute track decoded is about 60 MB), so mute, the limiter and the voice
// duck all apply. Graph:  <audio> -> media source -> track gain (the fades) -> music bus -> master -> limiter -> out
//
// A place asks for a playlist with play(place, files, { mode, base, formats }):
//   'playlist' (default)  a track, then a random quiet gap of 30-90 s, then another (never the same twice in a row), on and on
//   'once'                one track, once, then silence until a different place asks (Home, once per visit)
//   'race'                like a playlist with no gap: the next track starts as one ends (Block Kart, 2026-12-11). A track
//                         that fails still waits out the usual gap, so a missing file never retries in a tight loop.
// A same-place ask while it runs does nothing. A different place crossfades (3 s); the first track fades in over 2 s.
// Nothing exists before the first unlock() (the first tap): no element, no request. At most one element is alive,
// except for the length of a crossfade, when the old one is still fading out.
// Muted: the element is paused (and carries on at unmute). Music off (setEnabled(false)): the track fades out and goes;
// turning it back on starts the place's next track.

import { nextTrackIndex, musicGapS, MUSIC_FADE_IN_S, MUSIC_CROSSFADE_S } from './mix.js';

export const MUSIC_STOP_FADE_S = 1;     // stop(): the track fades out over this long
export const MUSIC_OFF_FADE_S = 0.3;    // music switched off: quicker
const FORMATS = ['ogg', 'm4a'];

// io (from the engine): ctx, bus(name), muted, later, random, now, record(entry), drop(id, why), makeAudio() (an <audio>
// element, or null where there is none), url(base, file, formats) (the picked copy, resolved, or null).
export function createMusic(io, { enabled = true } = {}) {
  let on = !!enabled;
  let want = null;          // { place, files, mode, base, formats, last, done }
  let current = null;       // the track sounding now: { el, src, fade, url, file, halted, dead }
  let phase = 'idle';       // 'idle' | 'playing' | 'gap'
  let gapJob = null, gapMs = null, nextFadeS = MUSIC_FADE_IN_S, rate = 1;
  const alive = new Set(), leaving = new Set();

  const running = () => !!io.ctx && io.ctx.state === 'running';

  function dispose(t) {
    if (t.dead) return;
    t.dead = true; alive.delete(t); leaving.delete(t);
    t.el.onended = null; t.el.onerror = null;
    try { t.el.pause(); t.el.removeAttribute('src'); if (t.el.load) t.el.load(); } catch (_) { /* ignore */ }
    try { t.src.disconnect(); t.fade.disconnect(); } catch (_) { /* ignore */ }
  }
  function fadeOut(t, s) {
    if (current === t) current = null;
    if (t.dead) return;
    leaving.add(t);
    const c = io.ctx, g = t.fade.gain;
    try { const now = c.currentTime; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + s); } catch (_) { /* ignore */ }
    io.later(() => dispose(t), s * 1000 + 100);
  }
  function cancelGap() { if (gapJob !== null && io.later.cancel) io.later.cancel(gapJob); gapJob = null; gapMs = null; }

  // A track ended or failed: a playlist waits out a gap, a 'once' visit is over, a 'race' track that ended goes straight on.
  function afterTrack(finished = false) {
    if (!want) { phase = 'idle'; return; }
    if (want.mode === 'once') { want.done = true; phase = 'idle'; return; }
    if (want.mode === 'race' && finished) { phase = 'idle'; reconcile(); return; }
    phase = 'gap';
    gapMs = Math.round(musicGapS(io.random) * 1000);
    gapJob = io.later(() => { gapJob = null; gapMs = null; if (phase === 'gap') { phase = 'idle'; reconcile(); } }, gapMs);
  }
  function ended(t) {
    if (t.dead || t !== current) return;
    current = null; dispose(t); afterTrack(true);
  }
  function failed(t, why) {
    if (t.dead) return;
    io.drop('music:' + (want ? want.place : '?'), why);
    if (t === current) { current = null; dispose(t); afterTrack(); } else dispose(t);
  }

  function begin(fadeInS) {
    const w = want, c = io.ctx;
    const idx = w.mode === 'once' ? Math.min(w.files.length - 1, Math.floor(io.random() * w.files.length)) : nextTrackIndex(w.files.length, w.last, io.random);
    w.last = idx;
    const file = w.files[idx], url = io.url(w.base, file, w.formats);
    if (!url) { io.drop('music:' + w.place, 'no-format'); afterTrack(); return; }
    let el = null, src = null, fade = null;
    try {
      el = io.makeAudio();
      el.preload = 'auto'; el.loop = false; el.src = url; el.playbackRate = rate;
      src = c.createMediaElementSource(el);
      fade = c.createGain();
      const now = c.currentTime;
      fade.gain.value = 0; fade.gain.setValueAtTime(0, now); fade.gain.linearRampToValueAtTime(1, now + fadeInS);
      src.connect(fade); fade.connect(io.bus('music'));
    } catch (_) { io.drop('music:' + w.place, 'no-element'); afterTrack(); return; }
    const t = { el, src, fade, url, file, halted: false, dead: false };
    alive.add(t); current = t; phase = 'playing';
    el.onended = () => ended(t);
    el.onerror = () => failed(t, 'error');
    io.record({ id: 'music:' + w.place, take: idx, bus: 'music', t: Math.round(io.now()), kind: 'music', file });
    start(t);
  }
  // play() can be refused (no gesture yet) or interrupted by our own pause(); only a refusal is retried, on the next wake().
  function start(t) {
    let p = null;
    try { p = t.el.play(); } catch (_) { p = null; }
    if (p && p.catch) p.catch((err) => {
      if (t.dead) return;
      const name = err && err.name;
      if (name === 'AbortError') return;
      if (name === 'NotAllowedError') { if (current === t) { current = null; phase = 'idle'; } dispose(t); return; }
      failed(t, 'error');
    });
  }

  // Bring the sound in line with what is wanted now. Idempotent: the engine calls it on every wake.
  function reconcile() {
    if (!io.ctx || !want) return;
    if (!on) { cancelGap(); phase = 'idle'; if (current) fadeOut(current, MUSIC_OFF_FADE_S); return; }
    if (io.muted) { sleep(); return; }
    if (!running() || !io.makeAudio) return;
    if (current) { if (current.halted) { current.halted = false; start(current); } return; }
    if (phase === 'gap' || want.done) return;
    const s = nextFadeS; nextFadeS = MUSIC_FADE_IN_S;
    begin(s);
  }
  function sleep() {
    if (current && !current.halted) { current.halted = true; try { current.el.pause(); } catch (_) { /* ignore */ } }
  }

  function play(place, files, { mode = 'playlist', base = '', formats = FORMATS } = {}) {
    const list = (Array.isArray(files) ? files : [files]).filter((f) => typeof f === 'string' && f);
    if (!place || !list.length) return stop();
    if (want && want.place === place) return;
    const had = current;
    cancelGap(); phase = 'idle';
    if (had) fadeOut(had, MUSIC_CROSSFADE_S);
    want = { place, files: list, mode: mode === 'once' || mode === 'race' ? mode : 'playlist', base, formats, last: -1, done: false };
    nextFadeS = had ? MUSIC_CROSSFADE_S : MUSIC_FADE_IN_S;
    reconcile();
  }
  function stop(fadeS = MUSIC_STOP_FADE_S) {
    want = null; cancelGap(); phase = 'idle'; nextFadeS = MUSIC_FADE_IN_S;
    if (current) fadeOut(current, fadeS);
  }
  // The pace of the music (1 = as recorded; the pitch stays): a race's last lap plays quicker. Kept for the next track.
  function setRate(r) {
    rate = r > 0 ? r : 1;
    if (current) current.el.playbackRate = rate;
  }
  function setEnabled(v) {
    v = !!v;
    if (v === on) return;
    on = v;
    reconcile();
  }

  return {
    play, stop, setRate, setEnabled, enabled: () => on, wake: reconcile, sleep,
    // test hook: what a bot reads from window.__sound.music
    state: () => ({
      enabled: on, place: want ? want.place : null, mode: want ? want.mode : null, phase,
      playing: !!current && !current.halted, file: current ? current.file : null, url: current ? current.url : null,
      elements: alive.size, leaving: leaving.size, gapMs, rate, done: !!(want && want.done),
    }),
    active: () => (current ? [{ id: 'music:' + want.place, take: want.last, bus: 'music', kind: 'music' }] : []),
  };
}
