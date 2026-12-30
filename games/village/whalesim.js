// Pebble Isle - the whale's rules (Games Isle's indoor playground; the room is islands/whale.js, the show whalegame.js). Pure: tested.
// By its door stand a pump, a crate of apples and a ball box. What the cat carries in changes the room until the next sleep: water makes
// the tongue a flume, an apple makes the whale giggle, a ball starts the marble run. All three can be in at once.
//   state.whale = { paw: what the cat carries ('water', 'apple', 'ball') or null, in: { thing: the day it was carried in },
//                   paid: the last day a ride gave a heart }
import { TUNING } from './sim.js';

const W = (T) => (T || TUNING).WHALE;
export const holds = (state, k) => state.whale.in[k] === state.day;            // is it in the whale today?

// At the pump, the crate or the box: the thing goes in the paw; the same one again goes back; another takes its place.
export function pick(state, k, T = TUNING) {
  if (!W(T).THINGS.includes(k)) return null;
  state.whale.paw = state.whale.paw === k ? null : k;
  return state.whale.paw;
}
// Through the door: what the paw holds is the whale's until the next sleep. Returns it, or null.
export function bring(state) {
  const k = state.whale.paw; if (!k) return null;
  state.whale.paw = null; state.whale.in[k] = state.day;
  return k;
}
// A ride is over: the first of the day gives a heart.
export function rode(state, T = TUNING) {
  if (state.whale.paid === state.day) return 0;
  state.whale.paid = state.day; state.hearts += W(T).HEARTS;
  return W(T).HEARTS;
}

// The drum: a press while the cat is in the air makes the next bounce higher; none makes it lower, and from the lowest it hops off.
export class Bounce {
  constructor(level = 1, T = TUNING) { this.W = W(T); this.level = level; this.t = 0; this.pressed = false; this.best = level; }
  get height() { return this.W.BOUNCE[this.level - 1]; }
  get ms() { return 2000 * Math.sqrt((2 * this.height) / this.W.GRAVITY); }
  get y() { const k = Math.min(1, this.t / this.ms); return 4 * this.height * k * (1 - k); }
  // -> null in the air, or on landing { level, out }: the new level, or out: the cat hops off
  step(dtMs, pressed) {
    if (pressed) this.pressed = true;
    this.t += dtMs;
    if (this.t < this.ms) return null;
    const level = this.pressed ? Math.min(this.W.BOUNCE.length, this.level + 1) : this.level - 1;
    this.t = 0; this.pressed = false;
    if (level < 1) return { level: 0, out: true };
    this.level = level; this.best = Math.max(this.best, level);
    return { level, out: false };
  }
}

// A smooth way through points, k 0 to 1 along it (each stretch between two points takes as long as it is).
export function along(pts, k) {
  const n = pts.length - 1, len = []; let all = 0;
  for (let i = 0; i < n; i++) all += len[i] = Math.hypot(...pts[i + 1].map((v, j) => v - pts[i][j]));
  let i = 0, d = Math.min(1, Math.max(0, k)) * all; while (i < n - 1 && d > len[i]) d -= len[i++];
  const u = Math.min(1, d / (len[i] || 1)), a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(n, i + 2)];
  return b.map((p, j) => 0.5 * (2 * p + (c[j] - a[j]) * u + (2 * a[j] - 5 * p + 4 * c[j] - e[j]) * u * u + (3 * p - a[j] - 3 * c[j] + e[j]) * u ** 3));
}
// A ride is a list of legs, one after another: { way: points, ms, ease: 'in' faster and faster, 'out' slower and slower, arc: how high
// it jumps over the way, face: which way the cat looks (else where it goes), lean: it tips with the slope }.
export class Track {
  constructor(legs) { this.legs = legs; this.i = 0; this.t = 0; this.yaw = 0; this.done = false; }
  get leg() { return this.legs[Math.min(this.i, this.legs.length - 1)]; }
  // -> { x, y, z, yaw, tip, began: the leg that began in this step, or null }
  step(dtMs) {
    const was = this.i, first = this.t === 0 && this.i === 0; this.t += dtMs;
    while (this.i < this.legs.length && this.t >= this.legs[this.i].ms) { this.t -= this.legs[this.i].ms; this.i++; }
    if (this.i >= this.legs.length) this.done = true;
    const L = this.leg, k = this.done ? 1 : this.t / L.ms, e = L.ease === 'in' ? k * k : L.ease === 'out' ? 1 - (1 - k) ** 2 : k;
    const [x, y, z] = along(L.way, e), [x0, y0, z0] = along(L.way, Math.max(0, e - 0.04)), [x1, y1, z1] = along(L.way, Math.min(1, e + 0.04)), flat = Math.hypot(x1 - x0, z1 - z0);
    if (L.face !== undefined) this.yaw = L.face; else if (flat > 0.02) this.yaw = Math.atan2(x1 - x0, z1 - z0);
    return { x, y: y + (L.arc || 0) * 4 * k * (1 - k), z, yaw: this.yaw, tip: L.lean ? Math.atan2(y0 - y1, flat || 1) : 0, began: first || (this.i !== was && !this.done) ? L : null };
  }
}
