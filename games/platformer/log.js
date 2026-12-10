// Swinging log (Sky Hop wave 3 step 5): a log hung on two equal ropes from a gum branch. Both ropes
// swing together, so the log stays level while it sweeps across the path like a pendulum. Low in the
// middle of the swing (it hits a cat walking under it), high at both ends (the cat runs under).
// Pure logic, no drawing: game.js draws it, tests/skyhop-log.test.mjs proves the timing.
import { TUNING } from './hero.js';

// lg: { px, py } = branch centre (world px), ph = phase offset, w0 = swing speed (rad/s, ramp applied).
export function newLog(px, py, ph, diff = 1, tu = TUNING) {
  const d = Math.max(1, Math.min(5, diff)) - 1;
  return { px, py, ph, w0: tu.logSwing * tu.diffLog[d], a: 0, x: 0, y: 0, w: tu.logW, h: tu.logH };
}

// Swing phase in [0, 2pi): 0 = passing the bottom heading right, pi = passing the bottom heading left.
export function logPhase(lg, t) {
  const p = (lg.w0 * t + lg.ph) % (2 * Math.PI);
  return p < 0 ? p + 2 * Math.PI : p;
}

// Moves the log to time t: a = rope angle (rad, 0 = straight down); x, y, w, h = the log's hit box.
export function updateLog(lg, t, tu = TUNING) {
  lg.a = tu.logAmp * Math.sin(logPhase(lg, t));
  lg.x = lg.px + Math.sin(lg.a) * tu.logRope - lg.w / 2;
  lg.y = lg.py + Math.cos(lg.a) * tu.logRope;
  return lg;
}

// What touching the log does to the cat: 'bounce' when landing on top, 'hurt' from the side or below.
export function touchLog(lg, p, tu = TUNING) {
  if (!(p.x < lg.x + lg.w && p.x + p.w > lg.x && p.y < lg.y + lg.h && p.y + p.h > lg.y)) return null;
  return p.vy > 0 && p.y + p.h - lg.y < tu.logTopDepth ? 'bounce' : 'hurt';
}
