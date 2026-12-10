// Rope swing (Sky Hop wave 3 step 8): a rope hung from a gum branch over a pit too wide to jump. It swings
// on its own like a pendulum. A cat in the air that touches the grab handle at its tip holds on; a jump
// press lets go, flinging the cat with the rope's own swing. Let go as the rope rises to the right and the
// cat lands on the far side.
// Pure logic, no drawing: game.js draws it, tests/skyhop-rope.test.mjs proves the timing.
import { TUNING } from './hero.js';

// r: { px, py } = where the rope is tied (world px), ph = phase offset, w0 = swing speed (rad/s, ramp applied).
export function newRope(px, py, ph, diff = 1, tu = TUNING) {
  const d = Math.max(1, Math.min(5, diff)) - 1;
  return { px, py, ph, w0: tu.ropeSwing * tu.diffRope[d], len: tu.ropeLen, a: 0, va: 0, x: px, y: py + tu.ropeLen, vx: 0, vy: 0, cool: 0 };
}

// Swing phase in [0, 2pi): 0 = passing the bottom heading right, pi = passing the bottom heading left.
export function ropePhase(r, t) {
  const p = (r.w0 * t + r.ph) % (2 * Math.PI);
  return p < 0 ? p + 2 * Math.PI : p;
}

// Moves the rope to time t: a = angle (rad, 0 = straight down, + = swung right), va = its rate,
// x, y = the tip (the handle), vx, vy = the tip's velocity (px/s).
export function updateRope(r, t, tu = TUNING) {
  const ph = ropePhase(r, t);
  const amp = r.amp ?? tu.ropeAmp; // a cave's reeling root sways less (cave.js)
  r.a = amp * Math.sin(ph);
  r.va = amp * r.w0 * Math.cos(ph);
  r.x = r.px + Math.sin(r.a) * r.len;
  r.y = r.py + Math.cos(r.a) * r.len;
  r.vx = Math.cos(r.a) * r.len * r.va;
  r.vy = -Math.sin(r.a) * r.len * r.va;
  return r;
}

// The handle a cat can catch: centred on the tip, reaching a little above it and further below.
export function grabBox(r, tu = TUNING) {
  return { x: r.x - tu.ropeGrabW / 2, y: r.y - 10, w: tu.ropeGrabW, h: tu.ropeGrabH };
}

// True when a cat in the air touches the handle (never a cat standing on the ground).
export function canGrab(r, p, tu = TUNING) {
  if (r.cool > 0 || r.dead || p.onGround) return false; // dead: a cave's grey root that has snapped
  const b = grabBox(r, tu);
  return p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y;
}

// Holding on: the cat hangs under the tip by its paws and moves with it.
export function hangRope(r, p, tu = TUNING) {
  p.x = r.x - p.w / 2;
  p.y = r.y - tu.ropeHangY;
  p.vx = r.vx;
  p.vy = r.vy;
}

// Letting go: the cat keeps the rope's swing, plus a hop up. The same rope cannot catch it again at once.
export function releaseRope(r, p, tu = TUNING) {
  p.vx = r.vx;
  p.vy = Math.min(r.vy, 0) + tu.ropeJumpV;
  r.cool = tu.ropeRegrab;
}
