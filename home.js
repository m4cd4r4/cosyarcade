// The child's side of the home page (index.html, over the picture home-wood.js draws; and home-old.html): first-run parent
// setup, who's playing, the child's strip (name, stars, time, cats, stickers, colours), the lock screen,
// and the grown-ups' panel behind the key (held for 3 seconds, shared/gate.js). The games are on the Games page.
import * as profiles from './shared/profiles.js';
import * as clock from './shared/clock.js';
import { SHELF, onShelf } from './shared/stickers.js';
import { Input } from './shared/input.js';
import { CATS, PLAYABLE_IDS, catFor, catName, drawCat2D } from './shared/cats.js';
import { COLOURS, MAX_PLAYERS, landing } from './shared/setup.js';
import { createSetup } from './setup.js';
import * as voice from './shared/voice.js';
import { createHold } from './shared/gate.js';
import { createPanel } from './panel.js';
import { muteButton } from './shared/mute.js';
import { music, setEffectsVolume, setMusicVolume } from './shared/sound/index.js';
import * as homeSound from './home-sounds.js';
import * as M from './home-motion.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // reduced motion: the cats stand still

export const TUNING = {
  COLOURS,
  PICKED_KEY: 'ltw.picked', // sessionStorage: the picker shows once per kiosk window
  HAPPY_MS: 1600,         // a tapped cat smiles and hops this long
};

const $ = (id) => document.getElementById(id);
const store = (() => { try { return window.localStorage; } catch (_) { return null; } })();
const session = (() => { try { return window.sessionStorage; } catch (_) { return null; } })();
const OVERLAYS = ['locked', 'setup', 'panel', 'stickers', 'colours', 'cats'];

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

// ---------------------------------------------------------------- screens
function show(screen) {
  // Nobody is set up yet (a fresh browser, or the last player was removed): the parent setup comes first.
  if (profiles.list(store).length === 0) {
    $('who').hidden = true; $('hub').hidden = true;
    if (setup.mode !== 'wizard') setup.startWizard();
    return;
  }
  $('who').hidden = screen !== 'who';
  $('hub').hidden = screen !== 'hub';
  if (screen === 'who') OVERLAYS.forEach((id) => { $(id).hidden = true; });
  if (screen === 'who') { drawWho(); voice.say('pick.who'); } else { drawHub(); hubVoice(); }
}
// The hub's greeting once it shows: "Pick a game!", then the minutes (first hub of the day only).
function hubVoice() {
  const p = profiles.current(store);
  if (!p || !$('locked').hidden) return;
  voice.say('hub.pick', { queue: true });
  const c = clock.get(p.id, store);
  if (c.on) voice.sayMinutes(clock.minutesLeft(c), { queue: true, capKey: p.id });
}
function open(id) { OVERLAYS.forEach((o) => { $(o).hidden = o !== id; }); }
// The parent setup (setup.js): first-run wizard, and add/edit/remove from the grown-ups' panel.
const setup = createSetup({
  root: $('setup'), store,
  hooks: {
    open: () => open('setup'),
    // quick: the welcome screen's Start, which opens the Games page (the poster Start's own link) with setup still up,
    // so the poster never shows in between (home-rulings, 2026-12-07, "Go straight to Games")
    done: (made, quick) => {
      const to = landing(made.length, quick);
      if (to !== 'who') { profiles.setCurrent(made[0].id, store); try { session && session.setItem(TUNING.PICKED_KEY, '1'); } catch (_) { /* ignore */ } }
      if (to === 'games') { location.href = $('start').href; return; }
      $('setup').hidden = true;
      show(to);
    },
    panelBack: () => { if (profiles.list(store).length === 0) { $('setup').hidden = true; show('who'); } else openPanel(); },
  },
});
function close(id) { $(id).hidden = true; if (screen() === 'hub') drawHub(); }
const screen = () => (!$('who').hidden ? 'who' : 'hub');

// ---------------------------------------------------------------- who's playing
function drawWho() {
  const box = $('who-cards'); box.textContent = '';
  profiles.list(store).forEach((p, i) => {
    // The child's own cat in the circle, not the name's first letter: "Player 1" and "Player 2" both drew "P", and a
    // child who cannot read could tell them apart only by colour (UX audit 2026-12-06, finding 4).
    const face = el('canvas', { class: 'face-cat', width: '256', height: '256', 'data-cat': catFor(p) });
    paintCat(face, catFor(p), performance.now(), 4.0);
    const btn = el('button', { type: 'button', class: 'who-card', 'data-child': p.id, style: `--c:${p.colour}`, onclick: () => pick(p.id) },
      el('span', { class: 'face' }, face),
      el('span', { class: 'who-name', text: p.name }));
    if (i === 0) btn.setAttribute('data-pad-primary', '');
    box.appendChild(btn);
  });
}
function pick(id) {
  profiles.setCurrent(id, store);
  voice.sayNamed('pick.hi', profiles.current(store).name);
  try { session && session.setItem(TUNING.PICKED_KEY, '1'); } catch (_) { /* ignore */ }
  show('hub');
}

// ---------------------------------------------------------------- hub
function drawHub() {
  const p = profiles.current(store);
  if (!p) { show('who'); return; }
  const c = clock.get(p.id, store);
  document.body.style.setProperty('--me', p.colour);
  $('me-name').textContent = p.name;
  $('me-stars').textContent = String(p.stars);
  $('me-mins').textContent = String(clock.minutesLeft(c));
  $('me-time').classList.toggle('warn', c.phase !== 'open');
  $('me-time').hidden = !c.on; // no clock chip until a parent turns the play clock on
  $('sticker-count').textContent = String(onShelf(p.stickers).length);
  if (c.phase === 'finishing') clock.put(p.id, clock.levelDone(c), store); // back home after time ran out
  const locked = c.phase === 'locked' || c.phase === 'finishing';
  const wasShown = !$('locked').hidden;
  if (locked && $('panel').hidden) open('locked');
  if (locked && !wasShown && !$('locked').hidden) voice.say('lock.done');
  if (!locked && !$('locked').hidden) $('locked').hidden = true;
}

// ---------------------------------------------------------------- colours
function drawSwatches() {
  const p = profiles.current(store);
  const box = $('swatches'); box.textContent = '';
  TUNING.COLOURS.forEach((col, i) => {
    const nm = voice.COLOUR_NAMES[i];
    box.appendChild(el('button', {
      type: 'button', class: 'swatch' + (p && p.colour === col ? ' on' : ''), style: `background:${col}`,
      'aria-label': nm[0].toUpperCase() + nm.slice(1), 'data-colour': col,
      onclick: () => { voice.say('colour.' + nm); setColour(col); drawSwatches(); },
    }));
  });
}
function setColour(col) {
  profiles.update((s) => { const p = s.current && s.profiles[s.current]; if (p) p.colour = col; }, store);
  drawHub();
}

// ---------------------------------------------------------------- stickers
function drawShelf() {
  const p = profiles.current(store);
  const have = new Set(p ? p.stickers : []);
  const box = $('shelf'); box.textContent = '';
  SHELF.forEach((s) => {
    box.appendChild(el('div', { class: 'sticker' + (have.has(s.id) ? ' got' : ''), 'data-sticker': s.id, 'aria-label': have.has(s.id) ? 'Sticker' : 'Not yet' },
      el('span', { text: s.art })));
    const tile = box.lastChild;
    tile.addEventListener('click', () => voice.say(have.has(s.id) ? 'sticker.' + s.id : 'shelf.notyet'));
  });
}

// ---------------------------------------------------------------- cats
// The hub button shows the child's own cat; the cats' room shows both. Tapping a cat makes it
// this child's hero in every game (crown on it) and it purrs and hops.
const happy = {};
function drawRoom() {
  const p = profiles.current(store);
  const mine = catFor(p);
  const box = $('cat-room'); box.textContent = '';
  PLAYABLE_IDS.forEach((id) => {
    const card = el('button', { type: 'button', class: 'cat-card' + (id === mine ? ' on' : ''), 'data-cat': id, 'aria-label': id === mine ? catName(p) : CATS[id].name,
      onclick: () => pickCat(id) },
      el('span', { class: 'crown', text: '👑' }), el('canvas', { width: '340', height: '340' }));
    if (id === mine) card.setAttribute('data-pad-primary', '');
    box.appendChild(card);
  });
}
function pickCat(id) {
  const before = catFor(profiles.current(store));
  profiles.setCat(id, store);
  voice.say('cat.' + id);
  if (id !== before) voice.say('room.chosen.' + id, { queue: true });
  happy[id] = performance.now();
  purr();
  document.querySelectorAll('.cat-card').forEach((c) => c.classList.toggle('on', c.dataset.cat === id));
}
// A soft purr: a synth cue on the page's sound engine (home-sounds.js), so it obeys mute. The tap is a gesture.
function purr() { homeSound.unlock(); homeSound.play('home.purr'); }
function paintCat(canvas, id, now, size) {
  const c = canvas.getContext('2d');
  const W = canvas.width;
  c.clearRect(0, 0, W, W);
  const since = happy[id] ? now - happy[id] : Infinity;
  const isHappy = since < TUNING.HAPPY_MS;
  // home-polish (home-motion.js): two hops, each a crouch, a stretched spring, a squashed landing; the tail lands a
  // beat late; blinks at uneven gaps. Reduced motion: a still cat (no hop, the clock stands).
  const t = still ? 0 : now / 1000, seed = id === 'roxy' ? 1.9 : 0;
  const u = isHappy && !still ? (since % (TUNING.HAPPY_MS / 2)) / (TUNING.HAPPY_MS / 2) : -1, h = M.hop(u), sq = M.squash(h.sq);
  const hop = h.lift * W * 0.08;
  // cushion
  c.fillStyle = '#ff8fb1'; c.strokeStyle = '#a8456a'; c.lineWidth = W * 0.015;
  c.beginPath(); c.ellipse(W / 2, W * 0.86, W * 0.36, W * 0.08, 0, 0, 7); c.fill(); c.stroke();
  c.save();
  c.translate(W / 2 - W * 0.02, W * 0.86 - hop); c.scale(sq.sx, sq.sy);
  drawCat2D(c, id, { t, scale: size, onGround: M.hop(u - 0.1).lift < 0.05, happy: isHappy, blink: M.blink(t, seed) });
  c.restore();
  if (isHappy) {
    const rise = still ? 0 : since;
    c.font = `${Math.round(W * 0.12)}px sans-serif`; c.textAlign = 'center';
    c.globalAlpha = 1 - since / TUNING.HAPPY_MS;
    c.fillText('❤️', W * 0.7, W * 0.25 - rise / 30);
    c.fillText('❤️', W * 0.3, W * 0.32 - rise / 40);
    c.globalAlpha = 1;
  }
}
function animateCats(now) {
  if (!$('cats').hidden) document.querySelectorAll('.cat-card').forEach((card) => paintCat(card.querySelector('canvas'), card.dataset.cat, now, 5.2));
  else if (!$('hub').hidden) paintCat($('host'), catFor(profiles.current(store)), now, 2.0);
}

// ---------------------------------------------------------------- the grown-ups' key
// Held for 3 seconds (a finger, Enter or Space, or the pad's A on the focused key); a tap does nothing.
// The key fills with a ring only after a moment, so a quick tap shows nothing to chase.
let padKey = false;
const hold = createHold();
const KEYS = [$('parent'), $('locked-parent')];
KEYS.forEach((k) => {
  k.addEventListener('pointerdown', (e) => { hold.press('pointer'); try { k.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => k.addEventListener(t, () => hold.release('pointer')));
  k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) hold.press('key'); } });
  k.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') hold.release('key'); });
  k.addEventListener('blur', () => hold.release('key'));
  k.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a touch screen opens no menu
  k.addEventListener('click', () => { if (pad.now.a) padKey = true; }); // the pad's A "clicks" the key: hold while A stays down
});
function stepKey() {
  if (!pad.now.a) padKey = false; // pad.held() reads false here: the menu marks a clicking A as used
  hold[padKey ? 'press' : 'release']('pad');
  const r = hold.ring();
  KEYS.forEach((k) => { k.style.setProperty('--hold', r.toFixed(3)); k.classList.toggle('holding', r > 0); });
  if (hold.done()) { padKey = false; openPanel(); }
}

// ---------------------------------------------------------------- grown-ups' panel (panel.js)
const panel = createPanel({ box: $('panel-rows'), store, onEdit: (id) => setup.openEditor(id) });
function openPanel() { panel.draw(); $('panel-add').hidden = profiles.list(store).length >= MAX_PLAYERS; open('panel'); }

// ---------------------------------------------------------------- wiring
// A locked child cannot open "who's playing?": the lock screen has no 👥,
// and the pad's Select (which clicks #switch) does nothing while it shows. It offers only the key:
// a grown-up holds it, then switches player from the panel. (Until the v1.0.0 audit it also offered
// a tile per sibling with time left, and a locked child tapped it and played on as that sibling.)
$('switch').addEventListener('click', () => { if ($('locked').hidden && $('setup').hidden) show('who'); }); // pad Select must not close an open setup form
$('panel-switch').addEventListener('click', () => show('who'));
$('panel-add').addEventListener('click', () => setup.openEditor(null));
$('panel-done').addEventListener('click', () => { close('panel'); drawHub(); });
$('open-stickers').addEventListener('click', () => { drawShelf(); open('stickers'); voice.say('shelf.open'); });
$('stickers-close').addEventListener('click', () => close('stickers'));
$('open-colours').addEventListener('click', () => { drawSwatches(); open('colours'); });
$('colours-close').addEventListener('click', () => close('colours'));
$('open-cats').addEventListener('click', () => { drawRoom(); open('cats'); voice.say('room.open'); });
$('cats-close').addEventListener('click', () => close('cats'));
// The Sound button for the device: the same icon, in the same corner, as every game's top bar (shared/mute.js). A tap
// opens Mute, Sound Effects and Music. Mute silences the voice and the poster's own sounds (Start, the cats, the R2f
// intro); the panels' moments read it from the engine as they play (home-start.js).
$('hub-right').prepend(muteButton({
  storage: store,
  onChange: (m) => { voice.setSfxMuted(m); homeSound.setMuted(m); },
  onEffects: (p) => { setEffectsVolume(p); voice.setVolume(p); },
  onMusicOn: (on) => music.setEnabled(on),
  onMusic: (p) => setMusicVolume(p),
  className: 'round ltw-mute',
}));
// The home page's track (home-sounds.js): asked for now, heard from the first tap that wakes the sound, once per visit.
homeSound.startMusic();
// Coming back to this page (browser back cache) re-reads stars and time.
window.addEventListener('pageshow', () => { if (screen() === 'hub') drawHub(); });

// Menu focus lines: the pad focuses a button, or the mouse hovers it. (The game tiles' lines are bound on the Games page.)
voice.bindFocus($('open-cats'), 'btn.cats');
voice.bindFocus($('open-stickers'), 'btn.stickers');
voice.bindFocus($('open-colours'), 'btn.colours');
voice.bindFocus($('switch'), 'btn.switch');
voice.bindFocus($('parent'), 'btn.key');

const picked = (() => { try { return session && session.getItem(TUNING.PICKED_KEY); } catch (_) { return null; } })();
show(picked && profiles.current(store) ? 'hub' : 'who');

// Gamepad: menus everywhere on this page; the Select button opens "who's playing?".
// An open overlay takes the pad, else who's playing (which sits under them), else the poster's Start and the child's strip.
const firstOpen = (sel) => [...document.querySelectorAll(sel)].find((s) => !s.hidden) || null;
const pad = new Input({ home: $('switch'), getMenu: () => firstOpen('section.overlay:not(#who)') || (!$('who').hidden ? $('who') : $('home-menu')) });
(function loop(now) { pad.poll(); stepKey(); animateCats(now || performance.now()); requestAnimationFrame(loop); })();

if (new URLSearchParams(location.search).has('test')) window.__home = { show, open, drawHub, TUNING };
