// Rottnest Island pieces (Perth island, level 12): the ferry, the quokkas and the salt lake.
// Pure logic, no drawing: game.js draws them, tests/skyhop-rottnest.test.mjs proves the rules.
//  - Ferry ('f'): a wide boat over sea water. It waits at the left jetty, sails across, waits at the right
//    jetty, sails back. While it sails the cat stays on deck (a rail at each end); at a jetty it walks off.
//    A jump off the side lands in the water: a swim, never a hurt.
//  - Quokka ('q'): a friendly critter that hops to and fro on the grass. Never hurts, never stomped (the cat
//    passes in front of it). The first time the cat reaches it, it stops, smiles for a selfie (a camera
//    flash) and gives a gumnut.
//  - Salt lake ('l'): very salty water. The cat floats at the top instead of sinking, paddles slowly, and
//    a jump press while floating jumps straight out.
import { TUNING } from './hero.js';

// ---- ferry
// Where the ferry is along its trip, 0 (left jetty) to 1 (right jetty), at time t (s). spd: the difficulty
// ramp's platform speed (it shortens the sail, never the wait at the jetty).
export function ferryK(t, spd = 1, tu = TUNING) {
  const dwell = tu.ferryDwellS, sail = tu.ferrySailS / spd, cycle = 2 * (dwell + sail);
  const u = ((t % cycle) + cycle) % cycle;
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  if (u < dwell) return 0;
  if (u < dwell + sail) return ease((u - dwell) / sail);
  if (u < 2 * dwell + sail) return 1;
  return 1 - ease((u - 2 * dwell - sail) / sail);
}

// A ferry whose deck's left end sits at (x, y) at the left jetty. range: px it sails to the right jetty.
export function newFerry(x, y, range, spd = 1, tu = TUNING) {
  return { kind: 'ferry', ferry: true, x0: x, y0: y, x, y, w: tu.ferryTiles * tu.tile, h: 14, range, spd, k: 0, dx: 0, dy: 0 };
}

export function stepFerry(f, t, tu = TUNING) {
  const px = f.x;
  f.k = ferryK(t, f.spd, tu);
  f.x = f.x0 + f.range * f.k;
  f.dx = f.x - px; f.dy = 0;
  return f;
}

// At a jetty (waiting, not sailing).
export const docked = (f) => f.k === 0 || f.k === 1;

// Keep a riding cat on the deck: a rail on each end that faces the sea. At the left jetty the cat may walk off
// to the left, at the right jetty to the right; while it sails, both rails hold. p: the cat's box.
export function keepOnDeck(f, p) {
  const lo = f.x, hi = f.x + f.w - p.w;
  if (f.k !== 0 && p.x < lo) { p.x = lo; if (p.vx < 0) p.vx = 0; return true; }
  if (f.k !== 1 && p.x > hi) { p.x = hi; if (p.vx > 0) p.vx = 0; return true; }
  return false;
}

// The gate at the end of the left jetty: shut while the ferry is away, so a cat that just holds right waits for it
// instead of walking into the sea. Only a cat walking on the jetty is held (a jump clears the gate).
export function jettyGate(f, p, tu = TUNING) {
  if (f.k === 0 || !p.onGround || p.riding) return false;
  const edge = f.x0 - tu.ferryGateGap;
  if (p.x + p.w > edge && p.x < edge && Math.abs(p.y + p.h - f.y0) < 1) { p.x = edge - p.w; if (p.vx > 0) p.vx = 0; return true; }
  return false;
}

// ---- quokka
// A quokka standing on the ground at (x, y) = bottom middle. It hops up to quokkaRange px either side.
export function newQuokka(x, y, ph = 0, tu = TUNING) {
  return { x, y, x0: x, hop: 0, dir: ph % 2 < 1 ? 1 : -1, t: ph, face: 1, smile: 0, wave: 0, gave: false, w: tu.quokkaW, h: tu.quokkaH };
}

// One step. cx, cy: the middle of the cat. Returns 'selfie' the moment the cat first reaches it.
export function stepQuokka(q, cx, cy, dt, tu = TUNING) {
  q.t += dt;
  if (q.smile > 0) { // stood still, smiling at the cat
    q.smile = Math.max(0, q.smile - dt);
    q.hop = Math.max(0, q.hop - dt * 60);
    q.face = cx < q.x ? -1 : 1;
    return null;
  }
  // the cat is near and it still has its gumnut: it stands and waves
  const near = !q.gave && Math.hypot(cx - q.x, cy - (q.y - q.h / 2)) < tu.quokkaWaveR;
  q.wave = near ? q.wave + dt : 0;
  // hop: a little arc every quokkaHopS, moving quokkaHopPx along it; turn at the end of its patch
  const k = (q.t % tu.quokkaHopS) / tu.quokkaHopS;
  q.hop = Math.sin(Math.PI * Math.min(1, k * 2)) * tu.quokkaHopH * (k < 0.5 ? 1 : 0);
  if (k < 0.5) q.x += q.dir * (tu.quokkaHopPx / (tu.quokkaHopS * 0.5)) * dt;
  if (q.x > q.x0 + tu.quokkaRange) { q.x = q.x0 + tu.quokkaRange; q.dir = -1; }
  if (q.x < q.x0 - tu.quokkaRange) { q.x = q.x0 - tu.quokkaRange; q.dir = 1; }
  q.face = q.dir;
  if (!q.gave && Math.abs(cx - q.x) < tu.quokkaMeetR && Math.abs(cy - (q.y - q.h / 2)) < tu.quokkaMeetR) {
    q.gave = true;
    q.smile = tu.quokkaSmileS;
    q.face = cx < q.x ? -1 : 1;
    return 'selfie';
  }
  return null;
}

// ---- salt lake
// One step of floating. held: the jump button is down. surfY: the water's top (px) over the cat.
// Returns 'jump' when the cat jumps out. The cat bobs with its middle just under the surface.
export function floatStep(p, held, surfY, dt, tu = TUNING) {
  const want = surfY + tu.saltFloatDepth - p.h / 2; // the cat's top when floating
  if (p.dip > 0) { p.dip -= dt; held = false; } // just splashed in: it bobs up first, whatever the button
  if (held &&Math.abs(p.y - want) < tu.saltJumpBand) {
    p.vy = tu.saltJumpV;
    p.jumpsUsed = 1; // Batman keeps their air jump
    p.boost = true;
    return 'jump';
  }
  const bob = Math.sin(p.t * 3) * tu.saltBob;
  const vWant = (want + bob - p.y) * tu.saltPull;
  const k = Math.min(1, tu.saltEase * dt);
  p.vy += (vWant - p.vy) * k;
  return null;
}
