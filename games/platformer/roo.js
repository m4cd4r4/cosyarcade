// Kangaroo coin (Sky Hop wave 3 step 9): picking it up dresses the cat as a kangaroo. A kangaroo's ground
// jump goes much higher (TUNING.rooJumpV, about 6.5 tiles against a plain 3.5). It lasts until the cat is
// hurt: a knock takes the kangaroo suit off instead of a heart. A fall off the level
// costs a heart as usual and the suit as well.
// Pure logic, no drawing: hero.js draws the suit, tests/skyhop-roo.test.mjs proves the numbers.
import { TUNING } from './hero.js';

export function newRooCoin(x, y, ph = 0) { return { x, y, got: false, ph }; }

// The cat touches the coin: it becomes a kangaroo. Returns true if this is a new pick-up.
export function takeRooCoin(c, p) {
  if (c.got) return false;
  c.got = true;
  p.roo = true;
  return true;
}

// Speed of a ground jump (or coyote jump): higher as a kangaroo.
export function groundJumpV(p, tu = TUNING) { return p.roo ? tu.rooJumpV : tu.jumpV; }

// A knock while a kangaroo: the suit comes off and the heart is kept. Returns true when the suit took the hit.
export function rooTakesHit(p) {
  if (!p.roo) return false;
  p.roo = false;
  return true;
}

// Falling off the level or starting again from a checkpoint: back to a plain cat.
export function rooOff(p) { p.roo = false; }

// Height of a full jump (px) from a launch speed, under the game's gravity.
export const jumpHeight = (v, tu = TUNING) => (v * v) / (2 * tu.gravity);
