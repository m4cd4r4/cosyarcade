// Pebble Isle - the trail ride (phase 4): pure logic, no DOM, no three.js, so node --test can prove it.
// Its numbers are sim.js TUNING.HORSE; the trail is islands/stable.js `trail`; how it looks is ridegame.js.
//
// Riding opens at RIDE_BOND (3 bond hearts) once the horse wears its saddle. Action at the horse (after the day's
// brush: groom, then ride) mounts, and the horse walks a looped trail round Stable Isle by itself: on rails, no
// steering for a 4-year-old. One press trots, another walks. At each of the trail's TRAIL_LOGS logs a press inside
// the jump window (wider for the younger children, JUMP_WINDOW_BY_LEVEL) jumps it; no press and the horse slows and
// steps over it. Never a fall, never a fail, nothing lost. The loop ends back in the yard: the first ride of a day
// gives a rosette, a heart and a star; another ride that day is a ride for its own sake.
import { TUNING, BUNTING, bump } from './sim.js';

export const rideOpen = (state, T = TUNING) => !!state.horse.coat && !!state.horse.saddle && state.horse.bond >= T.HORSE.RIDE_BOND;
// The jump window by the child's level: how far before a log (world units along the trail) a press jumps it.
export const jumpWindow = (level, T = TUNING) => T.HORSE.JUMP_WINDOW_BY_LEVEL[level] ?? T.HORSE.JUMP_WINDOW_DEFAULT;
export const rodeToday = (state) => state.horse.rosetteDay === state.day;

// The loop's end. The first ride of a day: a rosette (kept for the stall board), RIDE_HEARTS hearts and a star.
// Returns { rosette, hearts, stars, rosettes }; a second ride the same day gives nothing more, and owes nothing.
export function finishRide(state, T = TUNING) {
  bump(state, 'ride');                                // every ride round the loop counts for today's jobs (phase 7)
  if (rodeToday(state)) return { rosette: false, hearts: 0, stars: 0, rosettes: state.horse.rosettes };
  state.horse.rosetteDay = state.day;
  state.horse.rosettes += 1;
  state.hearts += T.HORSE.RIDE_HEARTS;
  return { rosette: true, hearts: T.HORSE.RIDE_HEARTS, stars: 1, rosettes: state.horse.rosettes };
}

// The yard's bunting (phase 4): every ROSETTES_PER_BUNTING rosettes open the next of BUNTING, in order. Rosettes only go
// up, so a colour once open stays open. The child picks one of those open at the stall board, and can change it any time.
export const buntingOpen = (state, T = TUNING) => BUNTING.slice(0, Math.floor(state.horse.rosettes / T.HORSE.ROSETTES_PER_BUNTING));
// Returns true when the bunting was set: a colour that is open.
export function chooseBunting(state, id, T = TUNING) {
  if (!buntingOpen(state, T).includes(id)) return false;
  state.horse.bunting = id;
  return true;
}

// A smooth path through control points (Catmull-Rom, through every point), as a polyline about `step` apart.
export function trailPath(pts, step = 0.4) {
  const out = [{ x: pts[0].x, z: pts[0].z }];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z) / step));
    for (let k = 1; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  return out;
}

// One ride: from where the horse stands (`from`), into the trail's first point, round the loop, back into the yard.
// trail = { points: [{ x, z }], logs: [{ x, z }] }. s = distance ridden along the path. Each log: { at (its distance
// along the path), x, z, how: null (still ahead) | 'jump' | 'step', from, to (a jump's take-off and landing) }.
// heading: radians about y, 0 = facing +z, as Horse.heading.
export class Ride {
  constructor({ from, trail, tuning = TUNING, window = tuning.HORSE.JUMP_WINDOW_DEFAULT }) {
    this.T = tuning; this.win = window;
    this.path = trailPath([from, ...trail.points]);
    this.cum = [0];
    for (let i = 1; i < this.path.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(this.path[i].x - this.path[i - 1].x, this.path[i].z - this.path[i - 1].z));
    this.len = this.cum[this.cum.length - 1];
    this.logs = trail.logs.map((p) => ({ at: this.nearest(p), x: p.x, z: p.z, how: null, from: 0, to: 0 })).sort((a, b) => a.at - b.at);
    this.s = 0; this.seg = 0;
    this.gait = 'walk';
    this.speed = 0;
    this.done = false;
  }

  // The distance along the path of the point on it nearest p.
  nearest(p) {
    let best = 0, bd = Infinity;
    this.path.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = i; } });
    return this.cum[best];
  }

  // The next log not yet jumped or stepped over, and whether a press now would jump it.
  get next() { return this.logs.find((l) => !l.how) || null; }
  inWindow(l = this.next) { return !!l && !l.how && this.s >= l.at - this.win && this.s <= l.at + this.T.HORSE.JUMP_LATE; }
  get jumping() { return this.logs.some((l) => l.how === 'jump' && this.s >= l.from && this.s < l.to); }

  // The one button. In a log's window: jump it ('jump'); anywhere else: trot or walk ('trot' | 'walk').
  press() {
    if (this.done) return 'none';
    const H = this.T.HORSE, l = this.next;
    if (this.inWindow(l)) {
      l.how = 'jump';
      l.from = Math.max(this.s, l.at - H.JUMP_TAKEOFF);     // an early press waits for the take-off; a late one leaps at once
      l.to = l.at + H.JUMP_TAKEOFF;
      return 'jump';
    }
    this.gait = this.gait === 'walk' ? 'trot' : 'walk';
    return this.gait;
  }

  // dt seconds. Returns { stepped: a log it has just stepped over, landed: a log it has just jumped, finished }.
  step(dt) {
    const out = { stepped: null, landed: null, finished: false };
    if (this.done) return out;
    const H = this.T.HORSE, l = this.next, s0 = this.s;
    let v = this.gait === 'trot' ? H.TROT_SPEED : H.RIDE_SPEED;
    if (l && Math.abs(this.s - l.at) < H.STEP_ZONE) v = Math.min(v, H.STEP_SPEED);   // a log ahead and no jump: it slows to step over
    this.s = Math.min(this.len, this.s + v * dt);
    this.speed = (this.s - s0) / (dt || 1);
    for (const g of this.logs) {
      if (!g.how && this.s > g.at + H.JUMP_LATE) { g.how = 'step'; out.stepped = g; }
      if (g.how === 'jump' && s0 < g.to && this.s >= g.to) out.landed = g;
    }
    if (this.s >= this.len) { this.done = true; out.finished = true; this.speed = 0; }
    return out;
  }

  // How high the horse is off the trail: a jump's arc, or a little lift of the legs stepping over.
  get lift() {
    const H = this.T.HORSE, s = this.s;
    let h = 0;
    for (const g of this.logs) {
      if (g.how === 'jump') { if (s >= g.from && s < g.to) h = Math.max(h, H.JUMP_H * Math.sin(Math.PI * (s - g.from) / (g.to - g.from))); }
      else if (Math.abs(s - g.at) < H.STEP_ZONE) h = Math.max(h, H.STEP_H * Math.cos(Math.PI / 2 * (s - g.at) / H.STEP_ZONE));
    }
    return h;
  }

  // Where the horse is at distance s (default: now): { x, z, heading }.
  at(s = this.s) {
    const c = this.cum;
    let i = s >= c[this.seg] ? this.seg : 0;
    while (i < c.length - 2 && c[i + 1] <= s) i++;
    if (s === this.s) this.seg = i;
    const a = this.path[i], b = this.path[i + 1] || a, L = c[i + 1] - c[i] || 1, k = Math.max(0, Math.min(1, (s - c[i]) / L));
    let dx = b.x - a.x, dz = b.z - a.z;
    for (let j = i + 1; !dx && !dz && j < this.path.length - 1; j++) { dx = this.path[j + 1].x - this.path[j].x; dz = this.path[j + 1].z - this.path[j].z; }   // a zero-length piece (the horse stood on the first point): face along the next
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, heading: Math.atan2(dx, dz) };
  }
}
