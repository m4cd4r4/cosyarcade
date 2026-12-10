// Kookaburra (Sky Hop wave 3 step 10): a friendly bird on a gum limb. When the cat comes near it laughs and
// drops gumnuts, one at a time, that fall to the ground in front of it and wait there to be picked up.
// It never hurts the cat and is never knocked out. Pure logic, no drawing: game.js draws it,
// tests/skyhop-kooka.test.mjs proves every drop lands where the cat can reach it.
import { TUNING } from './hero.js';

// x, y = where the bird sits on the limb (its feet).
export function newKooka(x, y, ph = 0) { return { x, y, ph, dropped: 0, cool: 0, laugh: 0, t: 0 }; }

// Counts the kookaburra on. cx = the cat's middle. Returns the spot a new gumnut starts from, or null.
// It drops TUNING.kookaDrops gumnuts in all, kookaGap s apart, at kookaSpread px from its own x in turn.
export function stepKooka(k, cx, dt, tu = TUNING) {
  k.t += dt;
  if (k.laugh > 0) k.laugh = Math.max(0, k.laugh - dt);
  if (k.cool > 0) { k.cool -= dt; return null; }
  if (k.dropped >= tu.kookaDrops || Math.abs(cx - k.x) > tu.kookaRange) return null;
  const off = tu.kookaSpread[k.dropped % tu.kookaSpread.length];
  k.dropped++;
  k.cool = tu.kookaGap;
  k.laugh = tu.kookaLaughS;
  return { x: k.x + off, y: k.y - 8 };
}

export const laughing = (k) => k.laugh > 0;

// A dropped gumnut: falls, bounces once, then rests on the first solid top below it.
// floorAt(x, y) = the y of the first top at or below y under x (Infinity over a pit).
export function newDrop(x, y) { return { x, y, vy: 0, bounced: false, landed: false }; }

export function stepDrop(d, dt, floorAt, tu = TUNING) {
  if (d.landed) return;
  d.vy = Math.min(tu.maxFall, d.vy + tu.kookaNutG * dt);
  const ny = d.y + d.vy * dt, fy = floorAt(d.x, d.y + tu.kookaNutR) - tu.kookaNutR;
  if (ny < fy) { d.y = ny; return; }
  d.y = fy;
  if (!d.bounced && d.vy > 120) { d.vy = -d.vy * tu.kookaBounce; d.bounced = true; } else { d.vy = 0; d.landed = true; }
}
