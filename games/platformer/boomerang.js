// Boomerang (Sky Hop wave 3 step 9): a plain wooden toy boomerang. Picked up in a level; while the cat has it,
// a throw sends it out ahead in a low arc. It knocks out critters and grabs gumnuts it passes, then flies
// back to the cat and is caught, ready to throw again. A knock loses it.
// Pure logic, no drawing: game.js draws it, tests/skyhop-boomerang.test.mjs proves the flight.
import { TUNING } from './hero.js';

export function newBoomItem(x, y, ph = 0) { return { x, y, got: false, ph }; }

export function takeBoom(item, p) {
  if (item.got) return false;
  item.got = true;
  p.boom = true;
  return true;
}

// The cat can throw when it has the boomerang and it is not already flying.
export const canThrow = (p, fly) => !!p.boom && !fly;

// A new flight from the cat's middle, the way it faces.
export function throwBoom(p) {
  const x = p.x + p.w / 2, y = p.y + p.h / 2;
  return { x0: x, y0: y, x, y, dir: p.facing || 1, t: 0, back: false, spin: 0 };
}

// Moves the boomerang. cx, cy = the cat's middle. Out: eases out to boomRange ahead, rising boomArc and
// dropping back to the throw height. Back: flies straight at the cat. Returns true when caught.
export function stepBoom(f, cx, cy, dt, tu = TUNING) {
  f.t += dt;
  f.spin += dt * tu.boomSpin;
  if (f.t >= tu.boomMaxS) return true; // never lost in the sky: it is back in the cat's paws
  if (!f.back) {
    const u = Math.min(1, f.t / tu.boomOutS);
    f.x = f.x0 + f.dir * tu.boomRange * Math.sin((u * Math.PI) / 2);
    f.y = f.y0 - tu.boomArc * Math.sin(u * Math.PI);
    if (u >= 1) f.back = true;
    return false;
  }
  const dx = cx - f.x, dy = cy - f.y, d = Math.hypot(dx, dy), s = tu.boomBackV * dt;
  if (d <= Math.max(tu.boomCatch, s)) return true;
  f.x += (dx / d) * s;
  f.y += (dy / d) * s;
  return false;
}

// True when the boomerang touches a box {x, y, w, h}.
export function boomHits(f, b, tu = TUNING) {
  const r = tu.boomR;
  return f.x + r > b.x && f.x - r < b.x + b.w && f.y + r > b.y && f.y - r < b.y + b.h;
}

// A knock or a fall: the boomerang is gone.
export function loseBoom(p) { p.boom = false; }
