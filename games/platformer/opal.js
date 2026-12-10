// Opal (Sky Hop wave 3 step 9): the super item, separate from the 1-up. For TUNING.opalS (10 s) the cat
// shimmers: nothing hurts it, critters it touches are knocked out, it runs 50% faster, and falling into a
// pit throws it back up out of the pit (the rescue jump). Short on purpose, so it cannot carry a level.
// Pure logic, no drawing: game.js draws it, tests/skyhop-opal.test.mjs proves the numbers.
import { TUNING } from './hero.js';

export function newOpal(x, y, ph = 0) { return { x, y, got: false, ph }; }

// The cat touches the opal: it lights for opalS seconds (a second opal starts the clock again).
export function takeOpal(o, p, tu = TUNING) {
  if (o.got) return false;
  o.got = true;
  p.opal = tu.opalS;
  return true;
}

export const opalOn = (p) => (p.opal || 0) > 0;

// Counts the opal down. Returns true on the step it runs out.
export function tickOpal(p, dt) {
  if (!opalOn(p)) return false;
  p.opal = Math.max(0, p.opal - dt);
  return p.opal === 0;
}

// Run speed (px/s): 50% faster while the opal is lit.
export const runSpeed = (p, tu = TUNING) => tu.run * (opalOn(p) ? tu.opalRun : 1);

// The rescue jump: a lit cat falling below the ground line (floorY, the top of the ground in px) by
// opalRescueDepth is thrown back up, high enough to land on the ground beside the pit. Returns true when used.
export function opalRescue(p, floorY, tu = TUNING) {
  if (!opalOn(p) || p.vy <= 0 || p.y + p.h < floorY + tu.opalRescueDepth) return false;
  p.vy = tu.opalRescueV;
  p.jumpsUsed = 1;
  p.boost = true; // full height without the jump button, like a spring
  return true;
}

// Falling out of the level or starting again from a checkpoint: the opal goes out.
export function opalOff(p) { p.opal = 0; }
