// The guide's sound page: one tile per sound, built from the games' own banks, so a tap plays what the game plays
// (a random take, never the same one twice in a row, with the bank's pitch and volume spread). Plays through its own
// copy of the shared engine (shared/sound/engine.js), whose one AudioContext is made on the first tap; the device's
// sound button (ltw.mute) is respected. No outside requests: the banks, the takes and THIRD-PARTY.md are same-origin.
//
// Under ?test=1, window.__guide = { plays, contexts, credits } for tests/release-smoke.mjs.
import { createEngine } from '../../shared/sound/engine.js';
import { isMuted as storedMute, setMuted as storeMute, KEY as MUTE_KEY } from '../../shared/mute.js';
import { LABELS, TEXT } from './labels.js';
import { parseCredits, creditFor } from './credits.js';

// A bank's base is relative to its own game page, which sits beside the bank file: resolve it against that file.
const game = (key, bank, file) => ({ key, bank, base: new URL(bank.base, new URL(file, import.meta.url)).href });
// Each bank loads on its own, so one missing from an export leaves the other sections working.
const BANKS = [['home', '../../home-sounds.js'], ['sky', '../../games/platformer/sounds.js'], ['kart', '../../games/kart/sounds.js'],
  ['isle', '../../games/village/sounds.js'], ['chess', '../../games/chess/sounds.js']];
const loaded = await Promise.allSettled(BANKS.map(([, file]) => import(file)));
const GAMES = BANKS.flatMap(([key, file], i) => (loaded[i].status === 'fulfilled' ? [game(key, loaded[i].value.bank, file)] : []));

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter((k) => k != null)); return n; };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const store = (() => { try { return window.localStorage; } catch (_) { return null; } })();
const test = new URLSearchParams(location.search).has('test');

// ---------------------------------------------------------------- the engine, with a tap on its output
let contexts = 0, scope = null;
function makeContext() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  contexts++;
  // The engine ends its graph at ctx.destination; give it an analyser there instead, which passes the sound on.
  scope = ctx.createAnalyser();
  scope.fftSize = 2048;
  scope.connect(ctx.destination);
  Object.defineProperty(ctx, 'destination', { value: scope });
  return ctx;
}
let probe = null;
const engine = createEngine({
  makeContext,
  fetch: (url) => fetch(url),
  now: () => performance.now(),
  later: Object.assign((fn, ms) => setTimeout(fn, ms), { cancel: (id) => clearTimeout(id) }),
  pageUrl: document.baseURI,
  canPlay: (type) => { probe = probe || document.createElement('audio'); return probe.canPlayType ? probe.canPlayType(type) : ''; },
  muted: storedMute(store),
  test: false,
});

// Each sound is registered (and its takes fetched) on its first tap only, so the page downloads what is played.
const ready = new Map();
function want(g, id) {
  if (!ready.has(id)) {
    const part = g.bank.cues && g.bank.cues[id] ? { cues: { [id]: g.bank.cues[id] } } : { beds: { [id]: g.bank.beds[id] } };
    ready.set(id, engine.useBank({ base: g.base, formats: g.bank.formats, ...part }));
  }
  return ready.get(id);
}

// ---------------------------------------------------------------- credits
let credits = [];
const creditsReady = fetch(new URL('../../THIRD-PARTY.md', import.meta.url))
  .then((r) => (r.ok ? r.text() : ''))
  .then((md) => { credits = parseCredits(md); }, () => { credits = []; });
const takesOf = (g, id) => {
  const cue = (g.bank.cues && g.bank.cues[id]) || null;
  if (cue) return (cue.files || []).map((f) => (f && typeof f === 'object' ? f.file : f));
  const bed = g.bank.beds && g.bank.beds[id];
  return bed ? [bed.file] : [];
};
const urlOf = (g, file) => new URL(file, g.base).href;

// ---------------------------------------------------------------- now playing
const bar = {};
function nowPlaying(g, id, take) {
  const label = LABELS[id];
  const files = takesOf(g, id);
  bar.name.textContent = label.name;
  bar.where.textContent = files.length > 1 ? TEXT.take(take + 1, files.length) : '';
  const c = files.length ? creditFor(credits, urlOf(g, files[take] || files[0])) : null;
  bar.credit.textContent = files.length ? (c ? TEXT.credit(c) : '') : TEXT.madeInCode;
}
function say(text) { bar.name.textContent = text; bar.where.textContent = ''; bar.credit.textContent = ''; }

let drawing = false;
const tiles = new Map();   // id -> tile
function frame() {
  const live = engine.active();
  for (const [id, t] of tiles) t.classList.toggle('on', live.some((a) => a.id === id));
  draw(live.length > 0);
  // a place or the engine run starts a moment after the tap: keep drawing while one is switched on
  if (live.length || bedOn || engineRun) requestAnimationFrame(frame); else { drawing = false; draw(false); }
}
function wake() { if (!drawing) { drawing = true; requestAnimationFrame(frame); } }

let wave = null, lastLevel = 0;
function draw(on) {
  const cv = bar.wave, w = cv.clientWidth, h = cv.clientHeight, dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const ink = getComputedStyle(cv).color;
  c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 3; c.lineJoin = 'round'; c.setLineDash([]);
  if (!on || !scope) { c.lineWidth = 1.5; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(6, h / 2); c.lineTo(w - 6, h / 2); c.stroke(); return; }
  wave = wave || new Float32Array(scope.fftSize);
  scope.getFloatTimeDomainData(wave);
  let peak = 0;
  for (const v of wave) if (Math.abs(v) > peak) peak = Math.abs(v);
  if (still.matches) {
    // reduced motion: a level bar, filled from the left by the peak of what is sounding (-66 to -6 dBFS: the games
    // mix low, and a bed sits near -60), falling back slowly so it reads as a level, not a flicker
    const db = 20 * Math.log10(peak || 1e-6);
    const level = Math.max(lastLevel * 0.94, Math.max(0, Math.min(1, (db + 66) / 60)));
    lastLevel = level;
    c.fillRect(6, h / 2 - 8, (w - 12) * level, 16);
    return;
  }
  // the trace is scaled to fill the box, so a quiet bed reads as well as a loud chime (but silence stays flat)
  const gain = Math.min(40, 0.85 / Math.max(peak, 0.002));
  c.beginPath();
  const n = wave.length;
  for (let x = 0; x <= w; x++) {
    const v = wave[Math.min(n - 1, Math.floor((x / w) * n))];
    const y = h / 2 - Math.max(-1, Math.min(1, v * gain)) * (h / 2 - 3);
    x ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.stroke();
}

// ---------------------------------------------------------------- taps
const plays = [];
let bedOn = null, engineRun = null;
async function tap(g, id, tile) {
  engine.unlock();
  if (engine.isMuted()) { say(TEXT.muted); return; }
  tile.classList.add('wait');
  await Promise.all([want(g, id), creditsReady]);
  tile.classList.remove('wait');
  const cue = g.bank.cues && g.bank.cues[id];
  if (!cue) return toggleBed(g, id);
  if (cue.synth && !cue.dur) return runLoop(g, id);   // a synth with no `dur` is a loop (the engine contract)
  const h = engine.play(id);
  if (!h) return;
  const v = engine.active().filter((a) => a.id === id && a.kind === 'one-shot').pop();
  const take = v ? v.take : 0;
  plays.push({ id, take });
  nowPlaying(g, id, take);
  wake();
}
function toggleBed(g, id) {
  bedOn = bedOn === id ? null : id;
  engine.ambience(bedOn ? [{ bed: bedOn }] : []);
  if (bedOn) { plays.push({ id, take: 0 }); nowPlaying(g, id, 0); } else say(TEXT.idle);
  setTimeout(wake, 50);
}
// Block Kart's engine hum follows the kart's speed: a short run that speeds up, then fades.
function runLoop(g, id) {
  if (engineRun) return;
  const h = engine.loop(id, { rate: 0.8 });
  plays.push({ id, take: 0 });
  nowPlaying(g, id, 0);
  const t0 = performance.now();
  engineRun = { h, t: setInterval(() => {
    const p = (performance.now() - t0) / 3000;
    if (p >= 1) { stopRun(400); return; }
    h.set({ rate: 0.8 + 1.4 * p });
  }, 50) };
  setTimeout(wake, 50);
}
function stopRun(fade) { if (!engineRun) return; clearInterval(engineRun.t); engineRun.h.stop(fade); engineRun = null; }

// ---------------------------------------------------------------- the page
function tile(g, id) {
  const label = LABELS[id];
  const t = el('button', { type: 'button', className: 'cue' + (g.bank.beds && g.bank.beds[id] ? ' bed' : '') },
    el('i', { className: 'ic' }), el('span', {}, el('b', { textContent: label.name }), el('span', { textContent: label.when })));
  t.setAttribute('aria-label', `${label.name}. ${label.when}`);
  t.addEventListener('click', () => tap(g, id, t));
  tiles.set(id, t);
  return t;
}
function section(g) {
  const box = $(`.cues[data-game="${g.key}"]`);
  if (!box) return;
  const ids = [...Object.keys(g.bank.cues || {}), ...Object.keys(g.bank.beds || {})].filter((id) => LABELS[id] && !LABELS[id].skip);
  const groups = new Map();
  for (const id of ids) { const k = LABELS[id].group; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(id); }
  box.replaceChildren(...[...groups].map(([name, list]) => el('div', { className: 'group' },
    el('h3', { textContent: name }), el('div', { className: 'tiles' }, list.map((id) => tile(g, id))))));
  // who made this game's sounds: each pack its takes come from, as THIRD-PARTY.md lists it
  creditsReady.then(() => {
    const list = $(`.who[data-game="${g.key}"]`);
    if (!list) return;
    const packs = new Set();
    for (const id of ids) for (const f of takesOf(g, id)) { const c = creditFor(credits, urlOf(g, f)); if (c) packs.add(c); }
    list.replaceChildren(...[...packs].sort((a, b) => a.name.localeCompare(b.name)).map((c) => el('li', {},
      el('b', { textContent: c.name }), ` ${TEXT.by} ${c.author}, `,
      el('a', { href: new URL('../../' + c.dir + 'License.txt', import.meta.url).href, textContent: c.licence }))));
  });
}

function muteButton() {
  const b = bar.mute;
  // aria-pressed = sound off, as the games' own mute button (shared/mute.js) has it
  const sync = () => { const m = engine.isMuted(); b.setAttribute('aria-pressed', String(m)); b.textContent = m ? TEXT.soundOff : TEXT.soundOn; };
  b.addEventListener('click', () => {
    const m = !engine.isMuted();
    storeMute(m, store);
    engine.setMuted(m);
    if (m) { bedOn = null; stopRun(0); engine.ambience([]); say(TEXT.muted); } else { engine.unlock(); say(TEXT.idle); }
    sync();
  });
  // the same device setting as the games: follow a change made in another tab
  addEventListener('storage', (e) => { if (e.key === MUTE_KEY) { engine.setMuted(storedMute(store)); sync(); } });
  sync();
}

bar.wave = $('#np-wave'); bar.name = $('#np-name'); bar.where = $('#np-where'); bar.credit = $('#np-credit'); bar.mute = $('#np-mute');
for (const g of GAMES) section(g);
muteButton();
say(engine.isMuted() ? TEXT.muted : TEXT.idle);
draw(false);
addEventListener('resize', () => { if (!drawing) draw(false); });
document.documentElement.classList.add('js');

if (test) {
  window.__guide = Object.defineProperties({}, {
    plays: { get: () => plays },
    contexts: { get: () => contexts },
    credits: { get: () => credits.length },
    level: { get: () => lastLevel },
    drawing: { get: () => drawing },
    active: { value: () => engine.active() },
    ids: { value: () => [...tiles.keys()] },
  });
}
