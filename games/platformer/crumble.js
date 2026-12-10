// Crumbly red-dirt ledges (Sky Hop wave 3 step 6). A '%' tile (tile value 3) holds the cat like a cloud
// (stand on it, jump up through it). The moment the cat lands on one it starts to shake; after
// TUNING.crumbleDelay (shorter on harder levels) it drops away, and TUNING.crumbleBack later it comes
// back, unless the cat is in its spot. A cat that keeps running is always across before a tile drops.
// Pure logic: game.js draws it, tests/skyhop-crumble.test.mjs proves the timing.
import { TUNING } from './hero.js';

export const CRUMB = 3; // tile value

export function newCrumbs(tiles, diff = 1, tu = TUNING) {
  const d = Math.max(1, Math.min(5, diff)) - 1;
  const list = [];
  tiles.forEach((v, i) => { if (v === CRUMB) list.push({ i, shake: -1, gone: 0 }); });
  return { list, at: new Map(list.map((c) => [c.i, c])), delay: tu.crumbleDelay * tu.diffCrumble[d] };
}

// The cat is standing on tile index i: start its shake (once).
export function touchCrumb(C, i) {
  const c = C.at.get(i);
  if (c && c.shake < 0 && c.gone <= 0) c.shake = 0;
}

// Advance every ledge tile by dt. blocked(i) = the cat is in that tile's spot (it waits to come back).
// Returns the tile indices that dropped this step.
export function stepCrumbs(C, tiles, dt, blocked = () => false, tu = TUNING) {
  const fell = [];
  for (const c of C.list) {
    if (c.shake >= 0) {
      c.shake += dt;
      if (c.shake >= C.delay) { c.shake = -1; c.gone = tu.crumbleBack; tiles[c.i] = 0; fell.push(c.i); }
    } else if (c.gone > 0) {
      c.gone -= dt;
      if (c.gone <= 0) {
        if (blocked(c.i)) c.gone = 0.1;
        else { c.gone = 0; tiles[c.i] = CRUMB; }
      }
    }
  }
  return fell;
}

// Back to whole ledges (a respawn at a checkpoint).
export function resetCrumbs(C, tiles) {
  for (const c of C.list) { c.shake = -1; c.gone = 0; tiles[c.i] = CRUMB; }
}
