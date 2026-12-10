// In-game layer for Cosy Arcade, shared by every game page:
// - the top bar on the right: sound on or off (shared/mute.js), a small clock while the play clock is on (a red wedge
//   for the time left, ringed in the child's colour; a tap shows the time pill under it for a few seconds), and pause
//   (games not in the release keep the older bar at the top middle: see mountWorld)
// - pause overlay (resume / home); keys P or Escape, or the pad's Start button, also pause; a game may hand it a panel
//   for grown-ups (`world.setPausePanel(() => node)`), rebuilt each time the pause screen opens
// - the 2-minute warning, then "finish this level", then the lock overlay
// - stars and stickers for the current child at each level or race end
//
// A game calls `const world = mountWorld({ game, pad })` once, `if (world.frame(active)) skip` in
// its frame loop (true = paused or locked: do not advance the game), and
// `world.levelDone({ stars, sticker })` when a level or race ends.
// With no child picked (a game opened directly), the layer stays out of the way.

import * as profiles from './profiles.js';
import * as clock from './clock.js';
import { byId } from './stickers.js';
import { say, setSfxMuted, setVolume as voiceSetVolume } from './voice.js';
import { muteButton } from './mute.js';
import * as sound from './sound/index.js';
import { houseSvg } from './home-icon.js';
import { omImg, OM } from './openmoji.js';

export const TUNING = {
  SAVE_EVERY_MS: 1000,  // how often the clock is written while playing
  MAX_FRAME_MS: 1000,   // a longer gap (laptop asleep, tab hidden) counts as this much at most
  WARN_SHOW_MS: 4500,   // how long the big 2-minute banner stays up
  TOAST_MS: 2200,
  EXPAND_MS: 4000,      // how long a tap on the small clock shows the time pill and the pause button
};

const CSS = `
.ltw-bar{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:900;display:flex;gap:10px;align-items:center;font-family:"Trebuchet MS",Arial,sans-serif}
.ltw-pill{display:flex;align-items:center;gap:8px;height:64px;padding:0 18px 0 12px;border-radius:32px;background:#1b2a49;color:#fff;font-size:30px;font-weight:bold;box-shadow:0 4px 0 rgba(0,0,0,.3);border:5px solid var(--ltw-c,#fff)}
.ltw-pill .ltw-track{width:70px;height:14px;border-radius:7px;background:rgba(255,255,255,.2);overflow:hidden}
.ltw-pill .ltw-fill{height:100%;background:var(--ltw-c,#fff);border-radius:7px}
.ltw-pill.warn{animation:ltw-pulse 1s infinite;background:#e8590c}
@media (max-width:560px){.ltw-bar{left:auto;right:8px;top:86px;transform:none;gap:8px}.ltw-pill{gap:6px;padding:0 12px 0 8px;font-size:26px}.ltw-pill .ltw-track{width:36px}}   /* a phone held upright: a slimmer bar on a second row at the right, clear of the buttons along the top */
@keyframes ltw-pulse{50%{transform:scale(1.08)}}
.ltw-clock{position:relative;width:64px;height:64px;padding:0;border-radius:50%;border:5px solid var(--ltw-c,#fff);background:conic-gradient(#e03131 0deg var(--ltw-a,360deg),#fff var(--ltw-a,360deg) 360deg);box-shadow:0 4px 0 rgba(0,0,0,.3);cursor:pointer;display:flex;align-items:center;justify-content:center;font:bold 30px/1 "Trebuchet MS",Arial,sans-serif;color:#1b2a49}
.ltw-clock::before{content:"";position:absolute;left:50%;top:6px;width:4px;height:21px;margin-left:-2px;border-radius:2px;background:#1b2a49;transform-origin:50% 100%;transform:rotate(var(--ltw-a,360deg))}
.ltw-clock.done::before{display:none}
.ltw-clock::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#1b2a49}
.ltw-clock .ltw-flag{position:relative;z-index:1;display:none}
.ltw-clock.done .ltw-flag{display:block}
.ltw-clock.done::after{display:none}
.ltw-clock.warn{animation:ltw-pulse 1s infinite}
.ltw-pill{cursor:pointer}
.ltw-bar:not(.open) .ltw-pill,.ltw-bar:not(.open) .ltw-pause-btn,.ltw-bar.open .ltw-clock{display:none}
.ltw-bar.ltw-right{left:auto;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));transform:none}
.ltw-bar.ltw-right .ltw-pill{position:absolute;top:calc(100% + 10px);right:0}
.ltw-bar.ltw-right .ltw-pause-btn{display:inline-block}
.ltw-bar.ltw-right .ltw-clock{display:flex}
.ltw-bar.noclock .ltw-clock,.ltw-bar.noclock .ltw-pill{display:none}.ltw-bar.noclock .ltw-pause-btn{display:inline-block}.ltw-btn{min-width:64px;height:64px;border-radius:32px;border:0;background:#fff;color:#1b2a49;font-size:30px;font-weight:bold;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.3);font-family:inherit;padding:0 14px}
section.overlay.ltw-ov{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;background:rgba(15,25,50,.82);color:#fff;font-family:"Trebuchet MS",Arial,sans-serif;text-align:center;margin:0;padding:16px;border:0;border-radius:0;max-width:none;width:auto;height:auto;transform:none}
section.overlay.ltw-ov[hidden]{display:none}
section.overlay.ltw-pause{overflow-y:auto;justify-content:safe center}
.ltw-panel{flex:none;width:min(560px,100%);box-sizing:border-box;background:#fff;color:#1b2a49;border-radius:20px;padding:14px 20px;text-align:left;font:18px/1.45 "Trebuchet MS",Arial,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.3)}
section.overlay.ltw-lock{background:#141c38}
.ltw-ov .ltw-big{font-size:120px;line-height:1}
.ltw-ov .ltw-title{font-size:48px;font-weight:bold;margin:0}
.ltw-ov .ltw-row{display:flex;gap:24px}
.ltw-ov .ltw-btn{min-width:140px;height:120px;border-radius:30px;font-size:60px}
.ltw-banner{position:fixed;top:90px;left:50%;transform:translateX(-50%);z-index:950;background:#e8590c;color:#fff;font:bold 54px "Trebuchet MS",Arial,sans-serif;padding:14px 34px;border-radius:30px;box-shadow:0 6px 0 rgba(0,0,0,.3);pointer-events:none}
.ltw-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:950;background:#fff;color:#1b2a49;font:bold 40px "Trebuchet MS",Arial,sans-serif;padding:12px 30px;border-radius:30px;box-shadow:0 6px 0 rgba(0,0,0,.3);pointer-events:none}
`;

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

// The clock's soft two-note chime (warning, last one, locked), synthesised on the page's sound engine
// (shared/sound/). It is on the ui bus, so it sounds over a paused game, and like every cue it is silent when muted.
function chimeSynth(ctx, out, { t }) {
  const oscs = [659, 523].map((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.35;
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(1, s + 0.04); g.gain.exponentialRampToValueAtTime(0.004, s + 0.9);
    o.connect(g).connect(out); o.start(s); o.stop(s + 1);
    return o;
  });
  return { stop: (when) => oscs.forEach((o) => { try { o.stop(when); } catch (_) { /* ignore */ } }) };
}
sound.useBank({ cues: { 'world.chime': { bus: 'ui', gain: 0.3, gapMs: 600, max: 1, dur: 1.4, synth: chimeSynth } } });
function chime() {
  sound.unlock(); // the clock moves only while a child plays, so a tap or key has already happened
  sound.play('world.chime');
}

// Menu focus line for one of the Games page's tiles (the pad focuses it, or the mouse hovers it; touch hover is ignored).
// Ramp Crash's line stays in the table for when the game comes back (it is retired, docs/cast/PROJECT-PLAN.md).
export function bindGameFocus(tile, game) {
  const LINES = { skyhop: 'game.skyhop', kart: 'game.kart', ramp: 'game.ramp' }, speak = () => say(LINES[game]);
  if (!LINES[game]) return;
  tile.addEventListener('focus', speak);
  tile.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') speak(); });
}

// onMute(muted): the game's own effects follow the device's mute (shared/mute.js). A game that passes it gets the
// top bar on the right (mute, clock, pause), and the mute shows even with no child picked; one without it keeps the
// older clock bar at the top middle (the games not in the release, which have their own sound button).
export function mountWorld({ game, pad = null, storage, onMute = null } = {}) {
  const store = storage || (() => { try { return window.localStorage; } catch (_) { return null; } })();
  const child = store ? profiles.current(store) : null;
  const inert = { child: null, paused: false, frame: () => false, levelDone: () => null, pause() {}, resume() {}, setPausePanel() {} };
  const right = typeof onMute === 'function';
  // The Sound button and its menu (Mute, Sound Effects, Music). The Sound Effects slider reaches the engine's effect
  // buses and the voice (its clips are <audio>, outside the engine); the Music slider, the music bus only.
  const muteBtn = right ? muteButton({
    storage: store,
    onChange: (m) => { setSfxMuted(m); sound.setMuted(m); onMute(m); },
    onEffects: (p) => { sound.setEffectsVolume(p); voiceSetVolume(p); },
    onMusicOn: (on) => sound.music.setEnabled(on),
    onMusic: (p) => sound.setMusicVolume(p),
  }) : null;
  const buttons = [muteBtn].filter(Boolean);
  if (!child) {
    if (muteBtn) { document.head.appendChild(el('style', { text: CSS })); document.body.prepend(el('div', { class: 'ltw-bar ltw-right' }, ...buttons)); }
    return inert;
  }

  document.head.appendChild(el('style', { text: CSS }));
  const fill = el('div', { class: 'ltw-fill' });
  const mins = el('span', { class: 'ltw-mins' });
  const pill = el('div', { class: 'ltw-pill', 'aria-label': 'Time left' }, el('span', { text: '⏰' }), mins, el('div', { class: 'ltw-track' }, fill));
  const pauseBtn = el('button', { type: 'button', class: 'ltw-btn ltw-pause-btn', 'aria-label': 'Pause', text: '⏸' });
  // Folded (the default): only the small clock. Open: the pill and the pause button, for openT more ms.
  const clockBtn = el('button', { type: 'button', class: 'ltw-clock', 'aria-label': 'Time left' }, el('span', { class: 'ltw-flag', text: '🏁' }));
  const bar = el('div', { class: 'ltw-bar' + (right ? ' ltw-right' : '') }, ...buttons, clockBtn, pill, pauseBtn);
  bar.style.setProperty('--ltw-c', child.colour);

  const resumeBtn = el('button', { type: 'button', class: 'ltw-btn', 'aria-label': 'Play', 'data-pad-primary': '', text: '▶' });
  const homeBtn = el('button', { type: 'button', class: 'ltw-btn', 'aria-label': 'Home' });
  homeBtn.innerHTML = houseSvg(60); // the same house as every game's Home button (shared/home-icon.js)
  const pauseOv = el('section', { class: 'overlay ltw-ov ltw-pause', hidden: '' },
    el('div', { class: 'ltw-big', text: '⏸' }), el('div', { class: 'ltw-row' }, resumeBtn, homeBtn));
  const lockHome = el('button', { type: 'button', class: 'ltw-btn', 'aria-label': 'Home', 'data-pad-primary': '' });
  lockHome.innerHTML = houseSvg(60);
  const lockMoon = el('div', { class: 'ltw-big' });
  lockMoon.innerHTML = omImg(OM.moon, '1.3em');
  const lockOv = el('section', { class: 'overlay ltw-ov ltw-lock', hidden: '' },
    lockMoon, el('p', { class: 'ltw-title', text: 'All done!' }), el('div', { class: 'ltw-row' }, lockHome));
  // Prepended, so the pad's menu navigation finds these before any game screen underneath.
  document.body.prepend(lockOv, pauseOv, bar);

  const goHome = () => { save(); location.href = new URL('../index.html', import.meta.url).href; };
  homeBtn.addEventListener('click', goHome);
  lockHome.addEventListener('click', goHome);

  let c = clock.get(child.id, store);
  let paused = false, lastT = performance.now(), sinceSave = 0, warnShown = c.phase !== 'open';
  let banner = null, bannerT = 0, toastEl = null, toastT = 0, openT = 0;
  let panelFn = null, panelEl = null;

  function save() { clock.put(child.id, c, store); sinceSave = 0; }
  // The game's panel for grown-ups under the pause buttons: built fresh each time the pause screen opens, so it is never stale.
  function renderPanel() {
    if (panelEl) { panelEl.remove(); panelEl = null; }
    let node = null;
    try { node = panelFn ? panelFn() : null; } catch (err) { console.error('pause panel', err); }
    if (node) { panelEl = el('div', { class: 'ltw-panel' }, node); pauseOv.append(panelEl); }
  }
  // Opens the bar for ms (0 folds it back to the small clock). Aged in step(), by the game's frame time.
  function setOpen(ms) { openT = Math.max(0, ms); bar.classList.toggle('open', openT > 0); }
  function setPaused(v) {
    if (c.phase === 'locked') v = false;
    if (v && !paused) { say('pause.on'); renderPanel(); }
    paused = v; pauseOv.hidden = !v;
    sound.pauseGame(v); // the game and ambience buses fade down; ui sounds still play
    if (v) setOpen(0); // back from the pause screen to the small clock
  }
  pauseBtn.addEventListener('click', () => setPaused(true));
  clockBtn.addEventListener('click', () => setOpen(TUNING.EXPAND_MS));
  pill.addEventListener('click', () => setOpen(0));
  resumeBtn.addEventListener('click', () => setPaused(false));
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); setPaused(!paused); }
  });
  window.addEventListener('pagehide', save);

  function toast(text) {
    if (toastEl) toastEl.remove();
    toastEl = el('div', { class: 'ltw-toast', text }); document.body.appendChild(toastEl); toastT = TUNING.TOAST_MS;
  }

  function draw() {
    const m = clock.minutesLeft(c);
    mins.textContent = String(m);
    const total = Math.max(1, c.dailyMin * 60000);
    const frac = Math.max(0, Math.min(1, c.leftMs / total)), warn = c.phase === 'warn' || c.phase === 'finishing';
    fill.style.width = frac * 100 + '%';
    clockBtn.style.setProperty('--ltw-a', (frac * 360).toFixed(1) + 'deg');
    clockBtn.setAttribute('aria-label', 'Time left: ' + m + (m === 1 ? ' minute' : ' minutes'));
    pill.classList.toggle('warn', warn);
    clockBtn.classList.toggle('warn', warn);
    clockBtn.classList.toggle('done', c.phase === 'finishing');
    if (c.phase === 'finishing') mins.textContent = '🏁';
    const locked = c.phase === 'locked';
    bar.classList.toggle('noclock', !c.on); // clock off: only the pause button
    lockOv.hidden = !locked;
    if (locked) { pauseOv.hidden = true; paused = false; }
    sound.pauseGame(paused || locked); // locked: the game and ambience stay down
    bar.hidden = locked;
  }

  // wait: the lock line follows the game's own end-of-level lines instead of cutting them off.
  function apply(next, wait = false) {
    const before = c.phase;
    c = next;
    if (c.phase !== before) {
      save();
      if (c.phase === 'warn' && !warnShown) {
        warnShown = true; chime();
        banner = el('div', { class: 'ltw-banner', text: '⏰ 2' }); document.body.appendChild(banner); bannerT = TUNING.WARN_SHOW_MS;
        setOpen(TUNING.WARN_SHOW_MS);
        say('clock.warn');
      }
      if (c.phase === 'finishing') { chime(); toast('🏁 Last one!'); say('clock.last'); }
      if (c.phase === 'locked') { chime(); say('lock.done', { queue: wait }); }
    }
    draw();
  }

  function step(ms, active) {
    // Age the banner and toast first, so one shown by this step keeps its full time.
    if (banner) { bannerT -= ms; if (bannerT <= 0) { banner.remove(); banner = null; } }
    if (toastEl) { toastT -= ms; if (toastT <= 0) { toastEl.remove(); toastEl = null; } }
    if (openT > 0) setOpen(openT - ms);
    apply(clock.tick(c, ms, active, paused));
    sinceSave += ms;
    if (sinceSave >= TUNING.SAVE_EVERY_MS) save();
  }

  draw();
  if (c.phase === 'locked') say('lock.done'); // a locked child opened a game directly
  const api = {
    child,
    get paused() { return paused; },
    get locked() { return c.phase === 'locked'; },
    pause: () => setPaused(true),
    resume: () => setPaused(false),
    // fn() returns a DOM node (or null) shown under the pause buttons; called each time the pause screen opens.
    setPausePanel(fn) { panelFn = typeof fn === 'function' ? fn : null; },
    // Call once per frame. active = the child is in a level or race (not a menu or results card).
    // Returns true when the game must not advance (paused or locked).
    frame(active) {
      const now = performance.now();
      const ms = Math.min(TUNING.MAX_FRAME_MS, Math.max(0, now - lastT));
      lastT = now;
      if (pad && pad.pressed('start') && c.phase !== 'locked') { pad.use('start'); setPaused(!paused); }
      step(ms, active);
      return paused || c.phase === 'locked';
    },
    // A level or race ended. stars: 1-3; sticker: an id from stickers.js. Locks if time is up.
    levelDone({ stars = 0, sticker = null } = {}) {
      if (stars > 0) { profiles.addStars(stars, store); say('stars.' + Math.min(3, Math.max(1, Math.floor(stars))), { queue: true }); }
      const had = sticker ? (profiles.current(store)?.stickers || []).includes(sticker) : true;
      if (sticker && byId(sticker)) profiles.addSticker(sticker, store);
      if (!had && byId(sticker)) { toast(byId(sticker).art + ' New!'); say('sticker.new', { queue: true }); say('sticker.' + sticker, { queue: true }); }
      apply(clock.levelDone(c), true);
      return c.phase;
    },
  };
  if (new URLSearchParams(location.search).has('test')) {
    // defineProperties, not Object.assign: assign would copy the clock getter once as a snapshot.
    window.__world = Object.defineProperties(Object.create(api), {
      clock: { get: () => ({ ...c }) },
      open: { get: () => openT > 0 },
      advance: { value: (ms, active = true) => { step(ms, active); return { ...c }; } },
    });
  }
  return api;
}
