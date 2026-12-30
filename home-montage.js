// Home montage (mock, 2026-11-16): the sticker-cast stage. Every character is drawn by the game's own
// draw function onto an offscreen canvas, then given a white die-cut edge and a soft shadow, so the
// cat on the menu is the cat in the game. Four big tiles pick a game; the stage follows the pick.
import { drawHero } from './games/platformer/hero.js';
import { drawBoss } from './games/platformer/boss.js';
import { play, unlock } from './home-sounds.js';
import { Input } from './shared/input.js';
import { bindGameFocus } from './shared/world.js';
import * as art from './home-montage-art.js';
import { blank, bake } from './home-montage-sticker.js';
import { WORLDS, kartCat } from './home-montage-worlds.js';
import { drawPiece } from './games/chess/pieces.js';
import * as M from './home-motion.js';

export const TUNING = {
  designH: 900,        // sticker sizes below are px tall on a 900 px high screen
  edge: 5,             // white die-cut edge, px at designH
  fadeS: 0.4,          // backdrop cross-fade
  goMs: 430,           // press: wobble and sound play this long before the game opens
  // the 3D games' props show only while their game is picked; every other sticker stays full colour
  tallWorld: 0.7,      // tall screens: the backdrop fills this share of the height (anchored at the bottom), sky above
  ease: 9,             // how fast stickers follow (1/s)
  bob: 5,              // px of slow bobbing at designH
  lift: 0.1,           // the backdrop is raised this share of the screen, so its horizon clears the ground band
  bandL: 0.78, bandR: 0.62, // the ground band's top edge at the left and right, as a share of the height
};

const $ = (s) => document.querySelector(s);
const stage = $('#stage'), ctx = stage.getContext('2d');
const tiles = [...document.querySelectorAll('.tile')];
const hero = (id, extra = {}) => (c) => drawHero(c, id, { x: 0, y: 0, facing: 1, t: 0.4, vx: 0, vy: 0, onGround: true, scale: 1, ...extra });
const game = (fn) => (c) => { art.bind(c, 800, 450, 0.35); fn(c); };
const boss = (kind, extra) => (c) => drawBoss(c, { alive: true, kind, x: -20, y: -60, w: 40, h: 60, dir: 1, flash: 0, dazed: 0, t: 0.4, onGround: true, ...extra });

// The cast (2026-12-10: the big sticker crowd is gone, so the four cards are the only big things on the screen).
// g: whose cast ('*' = every game). h: height in px at designH. flip faces it left.
// cat: the two cats, die-cut stickers in front. x, y: where the feet stand, as shares of the screen; tx: x on a tall
//   screen (bottom right there, clear of the Home button at the bottom left).
// far: a few of Sky Hop's critters, small and flat (no white edge), standing far back on the ground band's top edge
//   at x (or flying at y, air), shown while Sky Hop is picked. Tall screens: the walkers stand at tx, left of the
//   band's high right end (which the 2 x 2 cards reach on a tablet), and the flier is left out (it would sit behind a card).
// tile: only painted on its game's tile, never on the stage.
const CAST = [
  { id: 'emu', g: 'skyhop', far: true, x: 0.72, tx: 0.3, h: 105, tilt: 2, flip: true, draw: boss('emu', { state: 'walk' }) },
  { id: 'quokka', g: 'skyhop', far: true, x: 0.84, tx: 0.42, h: 52, tilt: 3, draw: game(() => art.drawQuokka({ x: 0, y: 0, hop: 0, face: 1, smile: 0, gave: true })) },
  { id: 'magpie', g: 'skyhop', far: true, air: true, x: 0.62, y: 0.5, h: 38, tilt: 6, draw: game(() => art.drawMagpie({ x: 0, y: 0, facing: 1, state: 'swoop', t: 0.25, swoopS: 1 })) },
  { id: 'kart', g: 'kart', tile: true, h: 150, draw: (c) => kartCat(c, 'batman', '#8b5cf6', '#5b34c4') },
  { id: 'batman', g: '*', cat: true, x: 0.1, tx: 0.5, y: 0.93, h: 230, tilt: -9, draw: hero('batman', { onGround: false, vy: -360 }) },
  { id: 'roxy', g: '*', cat: true, x: 0.23, tx: 0.76, y: 0.99, h: 260, tilt: 5, draw: hero('roxy') },
].map((s, i) => ({ ...s, i, k: 1, a: 1, wob: 0 }));
CAST.sort((a, b) => !!a.cat - !!b.cat || (a.y || 0) - (b.y || 0));

// ---------------------------------------------------------------- view
let W = 0, H = 0, S = 1, tall = false, picked = 'skyhop', fade = 0, prev = null, t = 0;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = stage.width = Math.round(window.innerWidth * dpr); H = stage.height = Math.round(window.innerHeight * dpr);
  tall = W < H;
  // tall: by width, but never past what the height allows (a tablet held upright, a near-square window)
  S = tall ? Math.min(W / 620, H / 1100) : Math.min(H / TUNING.designH, W / 1440);
  for (const s of CAST) bake(s, s.h * S, s.far ? 0 : TUNING.edge * S);
  // tall: taller tile pictures (home-montage.css gives them the same aspect), so the 2 x 2 cards fill more of a phone
  for (const el of tiles) { el.querySelector('canvas').height = tall ? 320 : 230; paintTile(el); }
}
// The backdrop and the diagonal ground band for one game, filling a canvas w x h.
// The colour at the top of a world's sky, read once: tall screens show it above the backdrop.
const skyTop = {};
function topColour(id) {
  if (!skyTop[id]) {
    const c = blank(64, 450).getContext('2d', { willReadFrequently: true });
    WORLDS[id].draw(c, 64, 450, 0); c.globalAlpha = 1;
    const [r, g, b] = c.getImageData(32, 1, 1, 1).data;
    skyTop[id] = `rgb(${r},${g},${b})`;
  }
  return skyTop[id];
}
function drawWorld(c, w, h, id, time) {
  const world = WORLDS[id], k = (tall ? TUNING.tallWorld : 1) * h / 450;
  if (tall) { c.fillStyle = topColour(id); c.fillRect(0, 0, w, h); }
  c.save(); c.translate(0, h - 450 * k - TUNING.lift * h); c.scale(k, k); world.draw(c, w / k, 450, time); c.restore();
  c.globalAlpha = 1;
  const yl = TUNING.bandL * h, yr = TUNING.bandR * h;
  c.beginPath(); c.moveTo(-10, yl); c.quadraticCurveTo(w * 0.5, yl - (yl - yr) * 0.35, w + 10, yr); c.lineTo(w + 10, h + 10); c.lineTo(-10, h + 10); c.closePath();
  c.fillStyle = world.band[0]; c.fill();
  c.lineWidth = h * 0.022; c.strokeStyle = world.band[1]; c.stroke();
  c.lineWidth = h * 0.007; c.strokeStyle = '#fff'; c.stroke();
}
function paintTile(el) {
  const cv = el.querySelector('canvas'), c = cv.getContext('2d'), id = el.dataset.game;
  c.save(); c.translate(0, -cv.height * 0.12); c.scale(cv.height * 1.2 / 450, cv.height * 1.2 / 450);
  WORLDS[id].draw(c, cv.width / (cv.height * 1.2 / 450), 450, 0.3); c.restore();
  c.globalAlpha = 1;
  if (id === 'chess') { // a knight and a king stand on the tile (chess has no cat sticker of its own yet)
    drawPiece(c, 'N', cv.width * 0.4, cv.height * 0.93, cv.height * 0.68, { t: 1 });
    drawPiece(c, 'K', cv.width * 0.62, cv.height * 0.95, cv.height * 0.72, { t: 1, happy: 1 });
    return;
  }
  const star = CAST.find((s) => s.id === ({ skyhop: 'roxy', kart: 'kart', isle: 'batman' })[id]);
  const k = (cv.height * 0.8) / star.img.height;
  c.drawImage(star.img, cv.width * 0.5 - star.img.width * k / 2, cv.height * 0.14, star.img.width * k, star.img.height * k);
}

function pick(id, quiet) {
  if (id === picked) return;
  prev = prev || blank(W, H);
  if (prev.width !== W || prev.height !== H) { prev.width = W; prev.height = H; }
  drawWorld(prev.getContext('2d'), W, H, picked, t);
  picked = id; fade = 1;
  for (const el of tiles) {
    el.classList.toggle('on', el.dataset.game === id);
    el.toggleAttribute('data-pad-primary', el.dataset.game === id); // the pad starts from the picked tile, however it was picked
  }
  for (const s of CAST) if (s.g === id) s.wob = 0.6;
  if (!quiet) play('home.click');
}
let going = false;
function go(el) {
  if (going) return;
  going = true;
  unlock(); pick(el.dataset.game, true);
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  for (const s of CAST) if (s.g === picked || s.g === '*') s.wob = 1;
  play(({ skyhop: 'home.jump', kart: 'home.jump', isle: 'home.splash', chess: 'home.jump' })[picked]);
  play('home.collect', { delay: 0.07 });
  setTimeout(() => { location.href = el.href; }, TUNING.goMs);
}
window.addEventListener('pageshow', () => { going = false; }); // back from a game: the tiles work again

// ---------------------------------------------------------------- input: mouse, touch, keys, pad
for (const el of tiles) {
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(el.dataset.game); });
  el.addEventListener('focus', () => pick(el.dataset.game));
  el.addEventListener('click', (e) => { e.preventDefault(); go(el); });
  bindGameFocus(el, el.dataset.game);
}
window.addEventListener('pointerdown', unlock, { capture: true });
const STEP = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2, KeyA: -1, KeyD: 1, KeyW: -2, KeyS: 2 };
window.addEventListener('keydown', (e) => {
  unlock();
  const now = tiles.findIndex((el) => el.dataset.game === picked);
  if (e.code in STEP) {
    const by = tall ? STEP[e.code] : Math.sign(STEP[e.code]); // tall: two by two, so up and down move a row
    tiles[Math.max(0, Math.min(tiles.length - 1, now + by))].focus({ preventScroll: true });
    e.preventDefault();
  } else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); go(tiles[now]); }
  else if (e.code === 'Escape') { e.preventDefault(); home.click(); }
});
const home = $('#home'); // back to the poster; the pad's Select button presses it too
const pad = new Input({ home }); // the shared layer walks the tiles with the stick or d-pad and presses with A

// ---------------------------------------------------------------- frame
// reduced motion: a still picture (home-polish): the clock stands, a pick swaps the cast at once, nothing wobbles
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!still) t += dt;
  pad.poll();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawWorld(ctx, W, H, picked, t);
  if (still) fade = 0;
  if (fade > 0 && prev) { ctx.globalAlpha = fade; ctx.drawImage(prev, 0, 0); ctx.globalAlpha = 1; fade = Math.max(0, fade - dt / TUNING.fadeS); }
  const f = still ? 1 : Math.min(1, dt * TUNING.ease);
  for (const s of CAST) {
    if (s.tile || (tall && s.air)) continue;
    const mine = s.g === picked || s.g === '*';
    s.k += ((mine ? 1 : 0.6) - s.k) * f;
    s.a += ((mine ? 1 : 0) - s.a) * f;
    s.wob = still ? 0 : Math.max(0, s.wob - dt * 1.6);
    if (s.a < 0.02 || !s.img) continue;
    // a far critter stands on the ground band's top edge (the curve drawWorld draws), a little into the sand;
    // tall screens: the cats stand bottom right, under the tiles
    const u = tall && s.tx !== undefined ? s.tx : s.x;
    const yl = TUNING.bandL, yr = TUNING.bandR, edge = (1 - u) * (1 - u) * yl + 2 * u * (1 - u) * (yl - (yl - yr) * 0.35) + u * u * yr;
    const x = u * W;
    const y = (s.far ? (s.air ? s.y : edge + 0.012) : tall ? 0.62 + (s.y - 0.55) * 0.82 : s.y) * H;
    // home-polish (home-motion.js): fliers drift on uneven breaths; the cats hop now and then at uneven gaps (crouch,
    // stretch, land squashed). A pick or press springs the sticker with squash and stretch about its feet, volume
    // kept, instead of a plain swell.
    const ground = s.cat, h = ground ? M.hop(M.beat(t, 3.6, 0.7, s.i * 3)) : { lift: 0, sq: 0 };
    const bob = M.breathe(t * (s.air ? 1 : 0.6), s.i * 1.7) * TUNING.bob * S * (s.air ? 2 : 1) - h.lift * s.h * S * 0.12;
    const sq = M.squash((s.cat ? h.sq : 0) + Math.sin(s.wob * 22) * s.wob * 0.22);
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate((s.tilt + M.breathe(t * 0.4, s.i) * 1.5 + Math.sin(s.wob * 22 - 0.6) * s.wob * 8) * Math.PI / 180);
    ctx.scale(s.k * (s.flip ? -1 : 1) * sq.sx, s.k * sq.sy);
    ctx.globalAlpha = s.a;
    ctx.drawImage(s.img, -s.ax, -s.ay);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
tiles[0].classList.add('on');
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('test')) window.__montage = { pick, CAST, TUNING, state: () => ({ picked, fade, tall, W, H }) };
