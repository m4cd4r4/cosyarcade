// The poster home screen, the old homepage (home-old.html): a console-style home screen in the
// spirit of a movie poster, the cats more 3D, one Start that opens the Games page. Composition only
// from a reference; every character and backdrop is our own, drawn in code.
// home.js (loaded beside this) owns everything about the children: first-run setup, who's playing, the lock
// screen, the parent key, stars, time, stickers, colours and the cats' room, and the gamepad layer.
// Layers: #world (2D) and the cats' own 3D canvas, both drawn by home-start.js (storyboard B "burst, then greet",
// R2f, 2026-12-05: the page tears open, the cats jump out, four torn panels, one per game); then the Start button
// and the title (DOM). The old picture (Cottesloe, the emu and the 3D critters) retired with R2f-8.
import { play, unlock } from './home-sounds.js';
import { startHome } from './home-start.js';

export const TUNING = {
  goMs: 430,          // a press: wobble and sound play this long before the Games page opens
};

const $ = (s) => document.querySelector(s);
const world = $('#world');
const start = $('#start');

// ---------------------------------------------------------------- view
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  world.width = Math.round(innerWidth * dpr); world.height = Math.round(innerHeight * dpr);
}

// ---------------------------------------------------------------- the title: one colour per letter, our palette
// Always "Cosy Arcade" (Vikunja 4335, 2026-12-06): the game's name never changes; a child's name belongs to the
// greeting and their history, never the title. It was "<names> World" once a child was set up.
const COLOURS = ['#ff6b4a', '#2bb3c0', '#ffc928', '#8a5cf6', '#ff5fa2', '#3fbf5a'];
const store = (() => { try { return window.localStorage; } catch (_) { return null; } })();
const heading = $('.poster-title'), rows = [...heading.querySelectorAll('.row')];
const TITLE = ['Cosy', 'Arcade'];
function drawTitle() {
  const lines = TITLE;
  let n = 0;
  rows.forEach((row, i) => {
    row.textContent = '';
    for (const ch of lines[i]) {
      if (ch === ' ') { row.append(' '); continue; }
      const l = document.createElement('span');
      l.className = 'l'; l.textContent = ch;
      l.style.color = COLOURS[n++ % COLOURS.length]; l.style.transform = `rotate(${((n * 37) % 9) - 4}deg)`;
      row.append(l);
    }
  });
  heading.setAttribute('aria-label', lines.join(' '));
}
drawTitle();

// ---------------------------------------------------------------- input: one press to play
// Anything of home.js's on top of the poster (who's playing, the lock, the parent key, setup, the panel, stickers,
// colours, the cats' room) owns the keyboard and the pointer: the poster must not start a game behind it.
const covered = () => !!document.querySelector('section.overlay:not([hidden])');
let going = false;
function go() {
  if (going || covered()) return;
  going = true;
  unlock();
  start.classList.remove('go'); void start.offsetWidth; start.classList.add('go');
  home.hop();
  play('home.jump'); play('home.collect', { delay: 0.07 });
  setTimeout(() => { location.href = start.href; }, TUNING.goMs);
}
window.addEventListener('pageshow', () => { going = false; start.classList.remove('go'); });
start.addEventListener('click', (e) => { e.preventDefault(); go(); });
// a press on the picture is home-start.js's: it skips the intro, hops a cat or plays a panel's moment
window.addEventListener('keydown', (e) => {
  if (covered()) return;
  unlock();
  const on = document.activeElement; // a focused button of the child's own (switch, key, cats...) takes Space and Enter itself
  if (on && on !== document.body && on !== start && /^(BUTTON|A|INPUT)$/.test(on.tagName)) return;
  // a held key repeats: Enter held on a home.js screen would otherwise open a game once that screen closes
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); go(); }
});
// The gamepad: home.js's shared input layer focuses the Start button and presses it with A.

// ---------------------------------------------------------------- frame
// home.js's screens (who's playing, the lock, the parent key, setup...) are opaque and fill the window, so while
// one is up the poster is not drawn at all: the first screen a child sees is "who's playing?", and the poster
// behind it cost 415 draw calls and 620 canvas calls a frame (perf audit, 2026-11-19). The picture's clock stops
// with it (home-start.js), so the intro waits for the child. One frame is always drawn first, and one after a
// resize, so the canvases are never left blank.
let last = performance.now(), stale = true;
resize();
const home = startHome({ canvas: world, covered, store });
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!stale && covered()) return;
  stale = false;
  home.frame(dt);
}
window.addEventListener('resize', () => { resize(); stale = true; home.resize(); });
requestAnimationFrame(frame);
