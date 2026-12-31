// The wooden Games page (home-wood-games.html, plan docs/home/PROJECT-PLAN.md, G1): which card is picked, what a press does,
// the sounds, keys, pad and frame loop. The cards are real links laid over the drawn ones, so they work before the picture
// is up, and still work, as plain cards, if it never comes (no WebGL). The picture is home-wood-games-scene.js.
//   ?pick=isle   start on that game      ?t=3   freeze at 3 s (frame checks)      ?test=1   window.__games, for the bots
import * as G from './home-wood-games-plan.js';
import { play, unlock, isMuted } from './home-sounds.js';
import { Input } from './shared/input.js';
import { say, setSfxMuted } from './shared/voice.js';
import { watch } from './home-wood-quality.js';

export const TUNING = {
  swipePx: 40,     // a finger or the mouse moved sideways this far turns the ring
  turnMs: 500,     // the ring is on its way this long: a click on a card then is a second tap at a card that has moved on
  goMs: 600,       // a press on a card: the cats cheer this long before the game opens
  stepS: 1 / 60,   // a frozen frame is reached in steps this long
  maxDtS: 0.05,    // a slow frame moves things no further than this
  stillS: 3,       // reduced motion: how long the picture is let settle before its one frame
};
const NAME_LINE = { skyhop: 'game.skyhop', kart: 'game.kart' }; // the names with a recorded voice
const GO_SOUND = { skyhop: 'home.jump', kart: 'home.jump', kart3d: 'home.jump', isle: 'home.splash', chess: 'home.jump' };

const $ = (s) => document.querySelector(s), body = document.body, canvas = $('#world'), home = $('#home'), tiles0 = [...document.querySelectorAll('.tile')], turns = [...document.querySelectorAll('.turn')];
const query = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches, at = query.has('t') ? Number(query.get('t')) : NaN, frozen = Number.isFinite(at);
const store = (() => { try { return window.localStorage; } catch (_) { return null; } })(), level = watch({ store, query, screenDpr: devicePixelRatio || 1, moves: !still && !frozen }); // how finely the picture is drawn
// a mouse, a trackpad or a pen: a computer, which has the keys Kart 3D needs. ?drive=0 or 1 says so instead, for the bots
const drives = query.has('drive') ? query.get('drive') === '1' : matchMedia('(any-pointer: fine)').matches, GAMES = G.gamesFor(drives);
const tiles = tiles0.filter((el) => GAMES.includes(el.dataset.game) || void el.remove());
let L = null, scene = null, picked = GAMES[0], going = false, turnedAt = -1e9, stale = true, t = 0, frames = 0;
const ptr = { x: 0, y: 0, on: false, moved: -99, down: false }; // the pointer in shares of the screen, -1..1, y up

function place() { // the links over the drawn cards, for the card that is in front now
  const B = G.boxes(L, GAMES.indexOf(picked)), put = (el, b) => { el.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`; };
  put(home, B.home); tiles.forEach((el, i) => put(el, B.cards[i])); turns.forEach((el, i) => put(el, B.turns[i]));
}
function layout() {
  L = G.layout(innerWidth, innerHeight, GAMES.length); place(); if (scene) scene.layout(L); stale = true; level.rest();
}

// ---------------------------------------------------------------- picking and opening
function show(id) { for (const el of tiles) { const on = el.dataset.game === id; el.classList.toggle('on', on); el.toggleAttribute('data-pad-primary', on); } } // the pad starts from the picked card, however it was picked
function pick(id, quiet, by) { // by: the way round, -1 or 1, when the child asked for one
  if (id === picked || going) return;
  picked = id; turnedAt = performance.now(); show(id); place(); follow(); if (scene) { scene.pick(id, by); if (still) { scene.settle(); stale = true; } }
  if (!quiet) { play('home.click'); if (NAME_LINE[id]) say(NAME_LINE[id]); }
}
// focus goes with the ring, so Enter and the pad's A open the card in front, and a window that comes back does not turn to an old one
function follow() {
  const el = tiles[GAMES.indexOf(picked)], held = (x) => x === home || tiles.includes(x);
  if (held(pad.focused)) { if (pad.focused !== el) pad.focus(el); } else if (held(document.activeElement)) el.focus({ preventScroll: true });
}
const turn = (by) => pick(GAMES[G.next(GAMES.indexOf(picked), by, GAMES.length)], false, by);
function go(el) {
  if (going) return;
  unlock(); pick(el.dataset.game, true); going = true; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  if (scene && !still) scene.cheer(); // a still picture's clock stands still, so a cheer would never end
  play(GO_SOUND[picked]); play('home.collect', { delay: 0.07 });
  setTimeout(() => { location.href = el.href; }, TUNING.goMs);
}
addEventListener('pageshow', () => { going = false; tiles.forEach((el) => el.classList.remove('go')); if (scene) scene.calm(); }); // back from a game: the cards work again

// ---------------------------------------------------------------- mouse, touch, keys, pad
for (const el of tiles) {
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && el.dataset.game !== picked && scene && !still) scene.nudge(el.dataset.game); });
  el.addEventListener('mousedown', (e) => e.preventDefault()); // no focus and no link drag: the press decides at its end
  el.addEventListener('focus', () => pick(el.dataset.game));
  el.addEventListener('click', (e) => { e.preventDefault(); if (dragged(e) || (e.detail > 0 && performance.now() - turnedAt < TUNING.turnMs)) return; if (el.dataset.game === picked) go(el); else pick(el.dataset.game); }); // the one in front opens, another comes to the front
}
turns.forEach((el, i) => el.addEventListener('click', (e) => { if (!dragged(e)) turn(i ? 1 : -1); }));
const from = new Map(); let swiped = false; // where each finger went down. A swipe turns the ring by one, and is not also a press
const dragged = (e) => swiped && e.detail > 0; // the click that ends a swipe. The pad's own clicks have detail 0, and count
const point = (e) => Object.assign(ptr, { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2, on: true, moved: t });
addEventListener('pointerdown', (e) => {
  unlock(); point(e); ptr.down = true; swiped = false; if (!e.target.closest('#home, .turn')) from.set(e.pointerId, [e.clientX, e.clientY]); if (!scene || e.target.closest('a, .turn')) return;
  const id = scene.under(ptr); if (id) { if (!still) scene.hop(id); play('home.purr'); }
}, true);
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || ptr.down) point(e); });
const lift = (e) => { ptr.down = false; if (e.pointerType === 'touch') ptr.on = false; };
addEventListener('pointerup', (e) => { unlock(); lift(e); const [x, y] = from.get(e.pointerId) || [e.clientX, e.clientY], dx = e.clientX - x; from.delete(e.pointerId); if (Math.abs(dx) > TUNING.swipePx && Math.abs(dx) > Math.abs(e.clientY - y)) { swiped = true; turn(dx < 0 ? 1 : -1); } }, true); // a finger's lift, not its press, is what lets a browser start sound
addEventListener('touchend', unlock, true);
addEventListener('pointercancel', (e) => { lift(e); from.delete(e.pointerId); });
document.documentElement.addEventListener('pointerleave', () => { ptr.on = false; });
addEventListener('keydown', (e) => {
  unlock(); const now = GAMES.indexOf(picked);
  if (G.steps(e.code)) { e.preventDefault(); if (!e.repeat) turn(G.steps(e.code)); }
  else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (e.repeat) return; if (document.activeElement === home) home.click(); else go(tiles[now]); }
  else if (e.code === 'Escape') { e.preventDefault(); home.click(); }
});
const pad = new Input({ home }); // the shared layer walks the cards with the stick or d-pad, presses with A, and Select goes home

// ---------------------------------------------------------------- frames
const api = { pick, frame(dt) { t += dt; scene.step(dt, t, ptr); scene.draw(); frames++; } };
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); pad.poll();
  const took = (now - last) / 1000, dt = Math.min(TUNING.maxDtS, took); last = now;
  if (!scene || !level.ready()) return level.wait(took); // the picture is loading: a good time to time the screen
  const next = level.frame(took, frames > 0 && !going); if (next) { scene.quality(next); stale = true; }
  if (!stale && (still || frozen)) return;
  const first = !frames; stale = false; if (still || frozen) { scene.step(0, t); scene.draw(); frames++; } else api.frame(first ? 0 : dt); // the first frame is slow: it builds the paints
  canvas.style.cursor = ptr.on && scene.under(ptr) ? 'pointer' : ''; if (first) body.classList.add('drawn');
}

setSfxMuted(isMuted()); // the names keep quiet with the rest
const asked = query.get('pick'); if (GAMES.includes(asked)) picked = asked;
show(picked); layout(); addEventListener('resize', layout); requestAnimationFrame(loop);
import('./home-wood-games-scene.js').then(({ gamesScene }) => {
  const s = gamesScene(canvas, GAMES); s.quality(level.now()); s.layout(L); s.pick(picked); if (still) s.settle();
  if (frozen || still) for (let n = Math.round((frozen ? at : TUNING.stillS) / TUNING.stepS), i = 1; i <= n; i++) { t = i * TUNING.stepS; s.step(TUNING.stepS, t); } // walked to in small steps, so every spring is where it should be
  if (still) s.settle(); // no hop caught half way
  canvas.addEventListener('webglcontextlost', () => body.classList.remove('drawn')); // plain cards again
  canvas.addEventListener('webglcontextrestored', () => { stale = true; body.classList.add('drawn'); });
  scene = s; scene.layout(L); stale = true;
}).catch((e) => console.warn('games: no picture on this device, the cards still work.', e));

if (query.get('test') === '1') window.__games = Object.assign(api, {
  state: () => ({ picked, t, frames, quality: level.now().id, levels: level.log.slice(), still, frozen, going, kind: L.kind, drawn: body.classList.contains('drawn'), boxes: G.boxes(L, GAMES.indexOf(picked)), ...(scene ? { ...scene.state(), calls: scene.info.render.calls, triangles: scene.info.render.triangles } : {}) }),
});
