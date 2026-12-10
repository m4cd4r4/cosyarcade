// Cottesloe Beach pieces (Perth island, level 13): the swim rings, the sharks along the net and the dolphin.
// Pure logic, no drawing: game.js draws them (and hero.js the dolphin suit), tests/skyhop-cottesloe.test.mjs proves the rules.
//  - Ring ('i'): a big inflatable swim ring floating on the sea, 2 tiles wide. Stand on it like a cloud; it bobs
//    gently. A miss is a swim, never a hurt.
//  - Shark ('s'): cruises to and fro along the shark net, under the water. Avoid only: it is never stomped, and a
//    touch costs a heart. It stays deep enough that a cat standing on a ring is never touched.
//  - Dolphin ('d'): a special item like the kangaroo coin (not a 1-up). The cat becomes a dolphin until hurt: it swims
//    fast, and every jump is a high backflip. A knock takes the dolphin suit instead of a heart.
import { TUNING } from './hero.js';

// ---- rings
// A ring whose left end sits on the water at (x, surfY). ph: phase of its bob. drift: true for a ring ('I') that
// drifts to and fro on the current (the mix section: a mistimed hop drops the cat in by the shark).
export function newRing(x, surfY, ph = 0, tu = TUNING, drift = false) {
  const y0 = surfY - tu.ringLift;
  return { kind: 'ring', ring: true, x0: x, y0, x, y: y0, w: tu.ringTiles * tu.tile, h: 14, ph, drift: drift ? tu.ringDrift : 0, dx: 0, dy: 0 };
}

// Its height on the water at time t (s).
export const ringY = (r, t, tu = TUNING) => r.y0 + Math.sin(t * tu.ringBobRate + r.ph) * tu.ringBob;
// Its left end at time t (s): still for a plain ring, swaying ringDrift px either side for a drifting one.
export const ringX = (r, t, tu = TUNING) => r.x0 + Math.sin(t * tu.ringDriftRate + r.ph) * (r.drift || 0);

export function stepRing(r, t, tu = TUNING) {
  const px = r.x, py = r.y;
  r.x = ringX(r, t, tu);
  r.y = ringY(r, t, tu);
  r.dx = r.x - px; r.dy = r.y - py; // a cat standing on it is carried along
  return r;
}

// ---- sharks
// A shark cruising between x0 and x1 (px, the water it may use) along a net line surfY + sharkDepth under the top.
// spd: the difficulty ramp's critter speed.
export function newShark(x, surfY, x0, x1, spd = 1, ph = 0, tu = TUNING) {
  return { x, y: surfY + tu.sharkDepth, surf: surfY, x0, x1, w: tu.sharkW, h: tu.sharkH, dir: 1, spd, t: ph, turn: 0 };
}

export function stepShark(s, dt, tu = TUNING) {
  s.t += dt;
  if (s.turn > 0) s.turn = Math.max(0, s.turn - dt); // a slow turn at each end of the net
  else s.x += s.dir * tu.sharkSpeed * s.spd * dt;
  if (s.x + s.w > s.x1) { s.x = s.x1 - s.w; s.dir = -1; s.turn = tu.sharkTurnS; }
  if (s.x < s.x0) { s.x = s.x0; s.dir = 1; s.turn = tu.sharkTurnS; }
  s.y = s.surf + tu.sharkDepth + Math.sin(s.t * tu.sharkSwayRate) * tu.sharkSway;
  return s;
}

// The shark's body (px). A touch costs a heart; the fin above the water is only drawn, it never touches.
export const sharkBox = (s) => ({ x: s.x + 4, y: s.y, w: s.w - 8, h: s.h });

export const sharkTouches = (s, p) => {
  const b = sharkBox(s);
  return p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y;
};

// ---- leaping shark ('j', the mix section: a leaping shark at one gap)
// A shark waiting under one gap between two still rings. Every leapRestS + leapS seconds it leaps out across the gap in
// a slow arc and dives back under, like the swinging log: hop while it is under. cx: the gap's middle (px).
export function newLeaper(cx, surfY, ph = 0) { return { cx, surf: surfY, ph, up: false, u: 0, x: cx, y: surfY, ang: 0 }; }

export function stepLeaper(s, t, tu = TUNING) {
  const per = tu.leapRestS + tu.leapS, k = (((t + s.ph) % per) + per) % per;
  s.up = k >= tu.leapRestS;
  s.u = s.up ? (k - tu.leapRestS) / tu.leapS : 0;
  const u = s.u;
  s.x = s.cx + (u - 0.5) * 2 * tu.leapSpan; // left to right across the gap
  s.y = s.surf + tu.sharkDepth - (tu.sharkDepth + tu.leapH) * Math.sin(Math.PI * u); // centre: up out of the water and back
  s.ang = -Math.cos(Math.PI * u) * 0.9; // nose up on the way out, nose down on the way back in
  return s;
}

// Only its middle touches (leapBoxW x leapBoxH round its centre), so a cat waiting on a ring at the gap's edge is never
// touched; a cat in the gap while the shark is out is.
export const leaperBox = (s, tu = TUNING) => ({ x: s.x - tu.leapBoxW / 2, y: s.y - tu.leapBoxH / 2, w: tu.leapBoxW, h: tu.leapBoxH });

export const leaperTouches = (s, p, tu = TUNING) => {
  if (!s.up) return false;
  const b = leaperBox(s, tu);
  return p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y;
};

// ---- dolphin
export function newDolphinItem(x, y, ph = 0) { return { x, y, got: false, ph }; }

// The cat touches the item: it becomes a dolphin (and stops being a kangaroo). Returns true if this is a new pick-up.
export function takeDolphin(c, p) {
  if (c.got) return false;
  c.got = true;
  p.dolphin = true;
  p.roo = false;
  return true;
}

// A knock while a dolphin: the suit comes off and the heart is kept. Returns true when the suit took the hit.
export function dolphinTakesHit(p) {
  if (!p.dolphin) return false;
  p.dolphin = false;
  p.flip = 0;
  return true;
}

// Falling off the level or starting again from a checkpoint: back to a plain cat.
export function dolphinOff(p) { p.dolphin = false; p.flip = 0; }

// A dolphin jump or leap out of the water: high, with a backflip (p.flip counts down the turn, drawn by hero.js).
export function dolphinJump(p, fromWater, tu = TUNING) {
  p.vy = fromWater ? tu.dolLeapV : tu.dolJumpV;
  p.flip = tu.dolFlipS;
}

// How far round the backflip is, 0 to 1 (0 = not flipping).
export const flipK = (p, tu = TUNING) => (p.flip > 0 ? 1 - p.flip / tu.dolFlipS : 0);

export function tickFlip(p, dt) { if (p.flip > 0) p.flip = Math.max(0, p.flip - dt); }

// Swim speed as a share of the run speed: much faster as a dolphin.
export const swimShare = (p, tu = TUNING) => (p.dolphin ? tu.dolSwimRun : tu.swimRun);
