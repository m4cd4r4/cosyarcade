// Fremantle port pieces (Perth island, level 15). Pure logic, no drawing: game.js draws them,
// tests/skyhop-fremantle.test.mjs proves the rules.
//  - Crane container ('y'): a shipping container hanging from a dockside crane at the near side of a gap. When the cat
//    stands on it, the crane swings it across to the far side and stops there; once the cat has stepped off, the empty
//    container swings back for another go (a missed jump means waiting for it).
import { TUNING } from './hero.js';

// A container whose top-left sits at (x, y) at the near side. range: px to the far side (to the right).
export function newCrane(x, y, range, tu = TUNING) {
  return { kind: 'crane', crane: true, x0: x, y0: y, x, y, w: tu.craneTiles * tu.tile, h: 14, range, k: 0, state: 'wait', off: 0, dx: 0, dy: 0 };
}

const ease = (k) => k * k * (3 - 2 * k); // slow away, slow to a stop

// One step. riding: the cat is standing on it this step.
export function stepCrane(c, riding, dt, tu = TUNING) {
  const px = c.x;
  if (c.state === 'wait' && riding) c.state = 'go';
  if (c.state === 'go') { c.k = Math.min(1, c.k + dt / tu.craneCarryS); if (c.k === 1) { c.state = 'far'; c.off = 0; } }
  else if (c.state === 'far') { c.off = riding ? 0 : c.off + dt; if (c.off >= tu.craneOffS) c.state = 'back'; }
  else if (c.state === 'back') { c.k = Math.max(0, c.k - dt / tu.craneBackS); if (c.k === 0) c.state = 'wait'; }
  c.x = c.x0 + c.range * ease(c.k);
  c.dx = c.x - px; c.dy = 0;
  return c;
}

// How far (px, to the right) a carrying crane will move in the next s seconds; 0 unless it is carrying. A gull perched
// on the jib aims its swoop by this, so riding along is no escape from it (the chips are).
export function craneLead(c, s, tu = TUNING) {
  if (c.state !== 'go') return 0;
  return c.range * (ease(Math.min(1, c.k + s / tu.craneCarryS)) - ease(c.k));
}

// Keep a riding cat on the roof while the crane swings it across (a cat that holds right must not walk off into the
// harbour). Waiting at either side, it may step off. p: the cat's box. Returns true when it held the cat.
export function keepOnRoof(c, p) {
  if (c.state !== 'go') return false;
  const lo = c.x, hi = c.x + c.w - p.w;
  if (p.x < lo) { p.x = lo; if (p.vx < 0) p.vx = 0; return true; }
  if (p.x > hi) { p.x = hi; if (p.vx > 0) p.vx = 0; return true; }
  return false;
}
