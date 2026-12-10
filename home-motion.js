// Character motion for the home pages (home-polish, 2026-12-07): squash and stretch that keeps a body's volume, a hop
// with a crouch before it and a settle after it, and an idle (blinks, glances, breathing) at uneven gaps so it never
// reads as a loop. Pure functions of time: a ?t= frame is the same picture every time. Used by the poster's cats and
// panels (home-intro-cats.js, home-intro-panels.js), the Games page stage (home-montage.js) and the home strip cat
// (home.js).

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// v > 0 stretches (taller, thinner), v < 0 squashes (lower, wider); sx * sy * sz = 1 always
export function squash(v) {
  const sy = 1 + v, side = 1 / Math.sqrt(sy);
  return { sx: side, sy, sz: side };
}

export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

// A hop, u 0..1 through it: lift 0..1 (a share of its height) and sq (for squash). It crouches on the ground first and
// springs up stretched, rises and falls as a thrown ball does, squashes as it lands and wobbles back up before it rests.
export const HOP = { crouch: 0.16, land: 0.78 };
export function hop(u) {
  if (!(u > 0 && u < 1)) return { lift: 0, sq: 0 };
  const { crouch: c, land: L } = HOP;
  if (u < c) { // down into the crouch, then straightening fast into the stretch it leaves with
    const x = u / c;
    return { lift: 0, sq: x < 0.65 ? -0.2 * smooth(x / 0.65) : -0.2 + 0.36 * smooth((x - 0.65) / 0.35) };
  }
  if (u < L) {
    const a = (u - c) / (L - c);
    return { lift: 4 * a * (1 - a), sq: a < 0.4 ? 0.16 * (1 - a / 0.4) : a > 0.75 ? 0.08 * (a - 0.75) / 0.25 : 0 };
  }
  const b = (u - L) / (1 - L);
  return { lift: 0, sq: -0.18 * Math.exp(-3 * b) * Math.cos(2.5 * Math.PI * b) * (1 - b) };
}

// a steady 0..1 for whole number n and a seed (a hash, not a random: the same frame every time)
export const hash = (n, seed = 0) => { const x = Math.sin(n * 127.1 + seed * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
// 0 at a and b, 1 between, eased over f at each side
const bump = (x, a, b, f) => smooth((x - a) / f) * smooth((b - x) / f);

// The eyelids, 0 open to 1 shut, at time t. One blink in each 3.2 s window, somewhere in it, so the gaps run from about
// half a second to six; one window in four blinks twice.
const BLINK = { win: 3.2, shut: 0.14 };
export function blink(t, seed = 0) {
  const { win, shut } = BLINK, k = Math.floor(t / win);
  let v = 0;
  for (let j = k - 1; j <= k; j++) {
    const at = j * win + 0.2 + hash(j, seed) * (win - 0.6), twice = hash(j + 0.5, seed) < 0.25;
    for (const s of twice ? [at, at + 0.3] : [at]) { const d = t - s; if (d > 0 && d < shut) v = Math.max(v, Math.sin((Math.PI * d) / shut)); }
  }
  return v;
}

// A glance aside, { yaw, pitch } in radians (0, 0: at the child), at time t: in most 5.5 s windows the head turns to
// one side for 1 to 2.6 s, easing in and out, then comes back to the child.
const GLANCE = { win: 5.5, ease: 0.45 };
export function glance(t, seed = 0) {
  const { win, ease } = GLANCE, k = Math.floor(t / win);
  for (let j = k - 1; j <= k; j++) {
    if (hash(j + 0.25, seed) > 0.75) continue; // one window in four, no glance: a pause
    const dur = 1 + hash(j + 0.75, seed) * 1.6, at = j * win + 0.3 + hash(j, seed) * (win - dur - 0.6);
    if (t < at || t > at + dur) continue;
    const e = bump(t, at, at + dur, ease), side = hash(j + 0.4, seed) < 0.5 ? -1 : 1;
    return { yaw: e * side * (0.25 + 0.2 * hash(j + 0.6, seed)), pitch: e * (hash(j + 0.9, seed) * 0.2 - 0.08) };
  }
  return { yaw: 0, pitch: 0 };
}

// Ease out past the mark and back (about 10% over), for a piece that lands or swings into place
export function overshoot(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const c = 1.70158, v = u - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
}

// A body breathing at rest, -1..1: two slow waves that drift in and out of step, so the rise and its size change from
// breath to breath and never lock into one loop
export const breathe = (t, seed = 0) => Math.sin(t * 2.1 + seed) * (0.65 + 0.35 * Math.sin(t * 0.37 + seed * 2.3));

// Once in each window of win s, at an uneven time inside it, an event dur s long: u 0..1 through it, -1 between.
// Each event ends inside its own window, so two never overlap.
export function beat(t, win, dur, seed = 0) {
  const j = Math.floor(t / win), at = j * win + 0.05 + hash(j, seed + 7) * (win - dur - 0.1), u = (t - at) / dur;
  return u >= 0 && u < 1 ? u : -1;
}
