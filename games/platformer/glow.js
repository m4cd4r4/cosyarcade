// Glow-worms (Sky Hop wave 3 step 10): the night level. Colonies of glow-worms hang on silk threads under clouds.
// Asleep they glow faintly; when the cat comes near they light up bright, so the next cloud shows before the cat
// has to jump to it. Woken ones keep glowing, so the way back stays lit. They never hurt and are never knocked out.
// Pure logic, no drawing: game.js draws the dark and the light, tests/skyhop-glow.test.mjs proves the lead.
import { TUNING } from './hero.js';

// x, y = the middle of the colony (the tile under the cloud it hangs from).
export function newGlow(x, y, ph = 0) { return { x, y, ph, lit: TUNING.glowRest, woke: false, t: 0 }; }

// Counts a colony on. cx, cy = the cat's middle. Returns true the moment it first wakes (for the twinkle sound).
export function stepGlow(g, cx, cy, dt, tu = TUNING) {
  g.t += dt;
  const near = Math.abs(cx - g.x) <= tu.glowRange && Math.abs(cy - g.y) <= tu.glowReachY;
  const first = near && !g.woke;
  if (near) g.woke = true;
  const target = near ? 1 : g.woke ? tu.glowStay : tu.glowRest;
  const rate = target > g.lit ? tu.glowRise : tu.glowFade;
  const d = target - g.lit;
  g.lit += Math.sign(d) * Math.min(Math.abs(d), rate * dt);
  return first;
}

// The light radius a colony throws now.
export const glowRadius = (g, tu = TUNING) => tu.glowLightR * g.lit;

// How lit a point is, 0..1: the brightest of the colonies' soft circles (full at the middle, none at the edge).
export function lightAt(glows, x, y, tu = TUNING) {
  let best = 0;
  for (const g of glows) {
    const r = glowRadius(g, tu);
    if (r <= 0) continue;
    const k = 1 - Math.hypot(x - g.x, y - g.y) / r;
    if (k > 0) best = Math.max(best, Math.min(1, k * 1.6) * g.lit);
  }
  return best;
}
