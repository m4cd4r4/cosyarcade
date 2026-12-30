// Pebble Isle - the arcade machine on Games Isle in play (drawn by arcadeprops.js; in wood: looks/woodarcade.js).
//   Action: the cat jumps into the screen, the picture breaks into big squares, and it hops back out into a world of pixels
//   (shared/looks/pixels.js). Every island is drawn so until the cat goes through the screen again, sleeps, or the page is loaded
//   anew: it is never saved, so nobody can be left in it. No heart, no words.
import { Pixels } from '../../shared/looks/pixels.js';
import { CATS } from '../../shared/cats.js';
import { ARCADE_VIS, SPRITE, drawScreen } from './arcadeprops.js';

const INK = '#1b2a49', svg = (s) => `<svg viewBox="0 0 40 40" width="52" height="52" aria-hidden="true">${s}</svg>`;
const squares = (rows, s, x, y, hues) => rows.flatMap((r, j) => [...r].map((k, i) => (hues[k] ? `<rect x="${x + i * s}" y="${y + j * s}" width="${s + 0.2}" height="${s + 0.2}" fill="${hues[k]}"/>` : ''))).join('');
export const ARCADE_PLAY = {
  icons: {
    into: svg(`<rect x="1.5" y="3.5" width="37" height="33" rx="5" fill="#231f45" stroke="${INK}" stroke-width="2.5"/>` + squares(SPRITE.face, 4, 6, 8, { a: '#f2963a', e: '#14122b', n: '#ee86a8' })),
    out: svg(`<path d="M7 20 L8 5 L17 11 M33 20 L32 5 L23 11" fill="#f2963a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="20" cy="22" rx="15" ry="13" fill="#f2963a" stroke="${INK}" stroke-width="2.5"/><circle cx="14" cy="20" r="2.4" fill="${INK}"/><circle cx="26" cy="20" r="2.4" fill="${INK}"/><path d="M18 25 L22 25 L20 27.4 Z" fill="#ee86a8"/><path d="M15.5 29 Q18 31 20 28.5 Q22 31 24.5 29" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`),
  },
  stand: 2.7,                                               // how far in front of the machine the cat takes off and lands
  crouch: 170, leap: { ms: 520, up: 0.8, small: 0.14 }, land: { ms: 560, up: 0.9 }, rest: 160,
  blocks: [2, 4, 8, 16, 16, 8, 4, 2], blockMs: 85, turn: 4,  // the squares grow and shrink again; at `turn` the world changes
  fps: 8, near: 26,                                         // the picture on the screen, drawn only while the cat is this near
};
const P = ARCADE_PLAY, ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;

export function makeArcade(ctx) {
  let pixels = null, on = false, show = null, n = -1, block = 1;
  const prop = () => ctx.props.find((q) => q.p.kind === 'arcade'), size = { w: 4, h: 4 };
  const lens = () => { if (!pixels) { pixels = new Pixels(ctx.renderer); pixels.size(size.w, size.h); } return pixels; };
  const TOTAL = P.blocks.length * P.blockMs;

  function act(t) {
    if (t.act !== 'arcade') return false;
    const w = ctx.walker, p = t.q.p; ctx.halt(); lens();
    show = { t: 0, from: { x: w.x, z: w.z }, to: { x: p.x, z: p.z + P.stand }, p, base: ctx.groundY(p.x, p.z), was: on, step: -1, leapt: false, out: false };
    ctx.sfx.pop(); return true;
  }
  const stop = () => { if (show) { show = null; ctx.cat.scale.setScalar(1); ctx.cat.visible = true; } block = 1; };
  // After the walker has placed the cat.
  function placeCat(dtMs) {
    if (!show) return;
    const s = show, cat = ctx.cat, w = ctx.walker, S = ARCADE_VIS.screen, L = P.leap, sx = s.p.x, sy = s.base + S.y - 0.5, sz = s.p.z + S.z + 0.25; s.t += dtMs;
    let t = s.t; const ground = ctx.groundY(s.to.x, s.to.z);
    if (t < P.crouch) { const k = ease(t / P.crouch); w.x = lerp(s.from.x, s.to.x, k); w.z = lerp(s.from.z, s.to.z, k); w.heading = Math.PI; cat.position.set(w.x, ctx.groundY(w.x, w.z), w.z); cat.rotation.y = Math.PI; return; }
    w.x = s.to.x; w.z = s.to.z; t -= P.crouch;
    if (t < L.ms) { // up and into the screen, smaller and smaller
      if (!s.leapt) { s.leapt = true; ctx.sfx.leap(); }
      const k = t / L.ms; cat.position.set(sx, lerp(ground, sy, k) + Math.sin(Math.PI * k) * L.up, lerp(s.to.z, sz, k)); cat.rotation.y = Math.PI; cat.scale.setScalar(lerp(1, L.small, ease(Math.max(0, (k - 0.35) / 0.65)))); return;
    }
    t -= L.ms;
    if (t < TOTAL) {
      const i = Math.floor(t / P.blockMs); cat.visible = false;
      if (i !== s.step) { s.step = i; if (i % 2 === 0 || i === P.turn) ctx.sfx.pixel(s.was ? P.blocks.length - i : i); if (i >= P.turn) on = !s.was; block = P.blocks[i]; }
      return;
    }
    t -= TOTAL; on = !s.was; block = 1; cat.visible = true;
    if (t < P.land.ms) { // out again, its face to the viewer
      if (!s.out) { s.out = true; ctx.sfx.hop(); }
      const k = t / P.land.ms; cat.position.set(sx, lerp(sy, ground, k * k) + Math.sin(Math.PI * k) * P.land.up, lerp(sz, s.to.z, k)); cat.rotation.y = 0; w.heading = 0; cat.scale.setScalar(lerp(L.small, 1, ease(Math.min(1, k / 0.6)))); return;
    }
    w.heading = 0; cat.rotation.y = 0; cat.scale.setScalar(1); if (t > P.land.ms + P.rest) stop();
  }
  // The picture on its screen.
  function outside(t) {
    const q = prop(); if (!q) return;
    if (Math.hypot(q.p.x - ctx.walker.x, q.p.z - ctx.walker.z) > P.near) return;
    const k = Math.floor(t * P.fps); if (k === n) return; n = k;
    drawScreen(q.owned.userData.arcade.screen, k, on, CATS[ctx.catId()].coat);
  }
  return {
    act, placeCat, outside,
    placed: () => { stop(); n = -1; },                      // another island, or this one anew: the world stays as it was
    wake: () => { stop(); on = false; },                    // a sleep: the morning is smooth again
    icon: (t) => (t.act === 'arcade' ? (on ? P.icons.out : P.icons.into) : ''),
    size: (w, h) => { size.w = w; size.h = h; if (pixels) pixels.size(w, h); },
    // Draws the frame in squares and says so; false: the picture is the lens's to draw. far: metres to the cat, or 0.
    draw(scene, camera, far) { if (!on && block === 1) return null; const p = lens(); p.block = block; return p.draw(scene, camera, block === 1 ? far : 0); },
    get busy() { return !!show; },
    get test() { return { on, busy: !!show, block, square: pixels ? pixels.square : 0, w: pixels ? pixels.w : 0, h: pixels ? pixels.h : 0 }; },
  };
}

