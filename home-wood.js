// The wooden homepage (index.html, plan docs/home/PROJECT-PLAN.md): what a press does, the sounds, the once-a-day
// opening, and the frame loop. The picture is home-wood-scene.js, loaded after Start is in place, so Start works before
// the first picture is up, and still works if it never comes (no WebGL). home.js, loaded beside this, owns everything
// about the children: who's playing, setup, the lock, the grown-ups' key, stars, stickers, colours, the cats' room, the pad.
//   ?intro   play the opening again      ?t=1.4   freeze at 1.4 s (frame checks)      ?test=1   window.__wood, for the bots
import * as W from './home-wood-plan.js';
import { play, isMuted, unlock } from './home-sounds.js';
import * as first from './home-wood-first.js';
import { watch } from './home-wood-quality.js';
import * as skyhopAudio from './games/platformer/audio.js';
import * as chessAudio from './games/chess/audio.js';
import * as villageAudio from './games/village/audio.js';
import { GameAudio } from './games/kart/audio.js';

export const TUNING = {
  goMs: 600,       // a press on Start: the cats cheer this long before the Games page opens
  pickMs: 1350,    // a press on a picture: its moment plays this long before its game opens
  liftMs: 80,      // "who's playing?" comes this long after a finger leaves a picture, so the lift never lands on a child's card
  stepS: 1 / 60,   // a frozen frame is reached in steps this long
  maxDtS: 0.05,    // a slow frame moves things no further than this
  stillS: 3,       // reduced motion: how long the picture is let settle before its one frame
};

// a tapped picture plays its own game's sound, through that game's module (all of them play on the page's one engine)
let kartAudio = null;
const MOMENT_SOUND = {
  skyhop: () => skyhopAudio.sfx.ropeLetGo(),
  kart: () => { kartAudio = kartAudio || new GameAudio(); kartAudio.hop(); },
  isle: () => villageAudio.sfx.neigh(),
  chess: () => chessAudio.sfx.hop(),
};

const $ = (s) => document.querySelector(s), body = document.body, canvas = $('#world'), start = $('#start'), title = $('.poster-title'), strip = $('.hub-top'), pills = $('.hub-bottom'), newcomer = $('#newcomer');
const store = (() => { try { return window.localStorage; } catch (_) { return null; } })(), query = new URLSearchParams(location.search);
const s0 = W.startState({ store, query, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches });
let clock = s0.clock, t = 0, marked = !s0.plays, L = null, scene = null, stale = true, going = false, frames = 0;
const level = watch({ store, query, screenDpr: devicePixelRatio || 1, moves: !s0.still && !s0.frozen }); // how finely the picture is drawn
const heard = [], played = [], ptr = { x: 0, y: 0, on: false, moved: -99, down: false }; // the pointer in shares of the screen, -1..1, y up
const covered = () => !!$('section.overlay:not([hidden])'); // a screen of home.js's is over the picture: it has the keys and the pointer
const inOpening = () => !s0.frozen && clock < W.T.settle;

// ---------------------------------------------------------------- places: round the child's strip as it is now
function layout() {
  const o = {};
  if (strip.offsetHeight) {
    const r = $('#hub-right'), kids = [...strip.children].filter((e) => e !== r && e.offsetWidth).map((e) => e.getBoundingClientRect().right);
    o.top = strip.getBoundingClientRect().bottom; o.low = pills.getBoundingClientRect().top; o.lowRight = pills.lastElementChild.getBoundingClientRect().right; o.left = Math.max(0, ...kids); o.right = r.getBoundingClientRect().left;
  }
  if (newcomer.offsetHeight) { const r = newcomer.getBoundingClientRect(); o.low = r.top; o.lowRight = r.right; }
  L = W.layout(innerWidth, innerHeight, o);
  const { start: s, title: h } = W.boxes(L), rows = new Set(L.title.map(([, , y]) => y)).size;
  start.style.cssText = `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px`;
  title.style.cssText = `left:${h.x + h.w / 2}px;top:${h.y}px;font-size:${(h.h / rows) * 0.82}px`; title.classList.toggle('rows', rows > 1);
  if (scene) scene.layout(L); stale = true; level.rest();
}

// ---------------------------------------------------------------- presses
const GAMES = start.getAttribute('href');
let then = null; // a press asked "who's playing?": what the child's card goes on to do
// "Who's playing?" once the finger is up. A finger the browser takes away asks nothing, and leaves nothing for a later card to open.
function askOnLift(next) {
  const up = (e) => { for (const n of ['pointerup', 'pointercancel']) removeEventListener(n, up); if (e.type === 'pointerup') setTimeout(() => { if (!covered()) { then = next; first.ask(); } }, TUNING.liftMs); };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
}
// pic: a picture's id, whose game opens; none: Start, which opens the Games page
function go(pic = null) {
  if (going || covered()) return;
  if (first.state() === 'ask') { unlock(); const next = () => go(pic); if (pic) askOnLift(next); else { then = next; first.ask(); } return; }
  if (pic) { if (!s0.still) scene.moment(pic); played.push(pic); MOMENT_SOUND[pic](); start.href = W.GAME[pic]; } // a still picture: its sound only
  else {
    unlock(); start.classList.remove('go'); void start.offsetWidth; start.classList.add('go');
    if (scene && !s0.still) scene.cheer(); // a still picture's clock stands still, so a cheer would never end
    play('home.jump'); play('home.collect', { delay: 0.07 });
  }
  going = true; // a new visitor's Player 1 is made by setup's own Start, which opens whatever this page's Start points at
  setTimeout(() => { if (first.state() === 'new' && first.begin()) { going = false; start.setAttribute('href', GAMES); return; } location.href = start.href; }, pic && !s0.still ? TUNING.pickMs : TUNING.goMs);
}
// home.js has picked the child by now. A locked child's lock covers the page, and go() stops there.
$('#who-cards').addEventListener('click', (e) => { if (then && e.target.closest('.who-card')) { const next = then; then = null; next(); } });
addEventListener('pageshow', () => { going = false; start.setAttribute('href', GAMES); start.classList.remove('go'); });
start.addEventListener('click', (e) => { e.preventDefault(); go(); });

const at = (e) => Object.assign(ptr, { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2, on: true, moved: t });
// Any press during the opening ends it and does nothing else, except on Start or the child's strip, whose press goes through.
function press(e) {
  unlock(); if (covered()) return; ptr.moved = t; // the cats stop what they are up to
  const skipped = inOpening(); if (skipped) clock = W.skip(clock);
  if (e.type !== 'pointerdown') return;
  at(e); ptr.down = true;
  if (skipped || !scene || e.target.closest('button, a')) return;
  const o = scene.under(ptr);
  if (o === 'batman' || o === 'roxy') { scene.hop(o); play('home.purr'); } else if (W.PICS.includes(o)) go(o); else scene.greet(ptr);
}
addEventListener('pointerdown', press, true);
addEventListener('keydown', press, true);
addEventListener('focusin', () => { ptr.moved = t; }); // the pad moves from button to button with no key press
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || ptr.down) at(e); });
const lift = (e) => { ptr.down = false; if (e.pointerType === 'touch') ptr.on = false; };
addEventListener('pointerup', (e) => { unlock(); lift(e); }, true); // a finger's lift, not its press, is what lets a browser start sound
addEventListener('touchend', unlock, true);
addEventListener('pointercancel', lift);
document.documentElement.addEventListener('pointerleave', () => { ptr.on = false; });
addEventListener('keydown', (e) => {
  if (covered()) return;
  const on = document.activeElement; // a focused button of the child's own (switch, key, cats...) takes Space and Enter itself
  if (on && on !== body && on !== start && /^(BUTTON|A|INPUT)$/.test(on.tagName)) return;
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); go(); } // not a held key: it may have been closing a screen
});

// ---------------------------------------------------------------- frames
const api = { frame(dt) {
  if (!covered()) {
    if (!marked) { W.markPlayed(store); marked = true; } // played today, from the first frame the child can see
    const was = clock; clock += dt; t += dt;
    for (const n of W.cues(was, clock)) { heard.push(n); play('home.' + n); }
  }
  scene.step(dt, clock, t, ptr); scene.draw(); frames++;
} };
// While a screen covers the picture nothing is drawn and the opening waits. A still picture is drawn only when its place
// changes. One frame is always drawn after a resize, so the canvas is never left blank.
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const took = (now - last) / 1000, dt = Math.min(TUNING.maxDtS, took); last = now;
  if (!scene || !level.ready()) return level.wait(took); // the picture is loading: a good time to time the screen
  const next = level.frame(took, frames > 0 && !covered() && !inOpening() && !going); if (next) { scene.quality(next); stale = true; }
  if (!stale && (covered() || s0.still || s0.frozen)) return;
  const first = !frames; stale = false;
  if (s0.still || s0.frozen) { scene.step(0, clock, t); scene.draw(); frames++; } else api.frame(first ? 0 : dt); // the first frame is slow (it builds the paints): the opening starts after it
  canvas.style.cursor = ptr.on && scene.under(ptr) ? 'pointer' : '';
  if (first) body.classList.add('drawn');
}
// the still picture, and a frozen one, are walked to in small steps so every spring is where it should be
function walkTo(end) { for (let n = Math.round(end / TUNING.stepS), i = 1; i <= n; i++) { t = i * TUNING.stepS; scene.step(TUNING.stepS, s0.frozen ? t : clock, t); } }

layout();
addEventListener('resize', layout);
const seen = new ResizeObserver(layout); [strip, ...strip.children, pills, newcomer].forEach((e) => seen.observe(e));

// The opening needs sound before the first press. The arcade's own window allows that (launch/start.cmd); an ordinary
// browser says no, and its first press switches the sound on. A silent sample asks which.
if (s0.plays && !isMuted()) { const a = new Audio('assets/third_party/oga-cc0-sounds/87-clickety-clips/click16.ogg'); a.volume = 0; a.play().then(unlock, () => {}); }

requestAnimationFrame(loop);
import('./home-wood-scene.js').then(({ woodScene }) => {
  scene = woodScene(canvas); scene.quality(level.now()); scene.layout(L);
  if (!s0.plays && !s0.frozen) scene.settle();
  if (s0.frozen) walkTo(clock); if (s0.still) walkTo(TUNING.stillS);
  canvas.addEventListener('webglcontextlost', () => body.classList.remove('drawn')); // plain Start and title again
  canvas.addEventListener('webglcontextrestored', () => { stale = true; body.classList.add('drawn'); });
}).catch((e) => console.warn('home: no picture on this device, Start still works.', e));

if (query.get('test') === '1') window.__wood = Object.assign(api, {
  paws: () => scene.paws(),
  state: () => ({ clock, t, frames, frozen: s0.frozen, still: s0.still, plays: s0.plays, settled: clock >= W.T.settle, drawn: body.classList.contains('drawn'), heard: heard.slice(), played: played.slice(), muted: isMuted(), quality: level.now().id, levels: level.log.slice(),
    kind: L.kind, boxes: W.boxes(L), ...(scene ? { ...scene.state(), calls: scene.info.render.calls, triangles: scene.info.render.triangles } : {}) }),
});
