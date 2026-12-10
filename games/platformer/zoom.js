// Sky Hop zoom pad (polish round, 2026-11-18; 'z' in the level strings). A glowing pad sunk in the ground with arrows
// that point the way it pushes. A cat that runs (or lands) on it is shot forward fast with a little hop, even with no
// jump pressed, and keeps that speed for TUNING.zoomS: enough to fly over a gap a plain running jump cannot clear.
// Pure logic: game.js draws it, tests/skyhop-zoom.test.mjs proves the gap.
import { TUNING } from './hero.js';

// x, y: the top-left of the 'z' tile (the walking row); the pad's top is the ground's top under it.
export function newZoom(x, y, dir = 1, tu = TUNING) {
  return { x, y: y + tu.tile, w: tu.zoomTiles * tu.tile, dir, cool: 0, glow: 0 };
}

// True when the cat stands on the pad: feet on the ground line, its body over the pad (a few px in from each end).
export function onZoom(z, p) {
  return p.onGround && Math.abs(p.y + p.h - z.y) < 1 && p.x + p.w > z.x + 4 && p.x < z.x + z.w - 4;
}

// Fire the pad: the forward speed, the hop, and how long the zoom lasts. Returns true when it fired.
export function zoomCat(z, p, tu = TUNING) {
  if (z.cool > 0 || !onZoom(z, p)) return false;
  z.cool = tu.zoomCool; z.glow = 1;
  p.zoom = tu.zoomS; p.zoomDir = z.dir;
  p.vx = z.dir * tu.zoomV;
  p.vy = tu.zoomHopV; p.onGround = false; p.riding = null;
  p.boost = true; // the hop flies full height without the jump button, like a trampoline
  return true;
}

export function stepZoom(z, dt) {
  if (z.cool > 0) z.cool -= dt;
  if (z.glow > 0) z.glow = Math.max(0, z.glow - dt * 2.5);
}

// The run target while zooming: the pad's push, whatever is held (a knock or a landing in water ends it in game.js).
export const zoomTarget = (p, tu = TUNING) => ((p.zoom || 0) > 0 ? (p.zoomDir || 1) * tu.zoomV : null);
export function tickZoom(p, dt) { if ((p.zoom || 0) > 0) p.zoom = Math.max(0, p.zoom - dt); }
export function zoomOff(p) { p.zoom = 0; }
