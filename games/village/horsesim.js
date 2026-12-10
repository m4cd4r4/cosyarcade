// Pebble Isle - the horse's pure logic (phase 2). No DOM, no three.js, so node --test can prove it.
// Its numbers are sim.js TUNING.HORSE; how it looks is horse.js.
import { TUNING, CARES, SADDLES, bump } from './sim.js';
import { rideOpen } from './ridesim.js';
export { CARES, SADDLES };

// ------------------------------------------------------------------ care and bond --
// Four ways to look after the horse: hay, a treat (a carrot or an apple), water, a brush. Each gives hearts and
// bond the first time it is done in a day (a day = one sleep, never the clock), so nothing is farmed and nothing
// is owed: state.horse.care[kind] is the day it was last done, and sleeping leaves the horse exactly as it is.
// Bond only ever goes up, to a full meter. The horse is never hungry, thirsty, dirty or sad, however long the
// child is away. CARES (sim.js): 'hay', 'treat', 'water', 'brush'.
export const careDone = (state, kind) => state.horse.care[kind] === state.day;
export const bondMax = (T = TUNING) => T.HORSE.BOND_HEARTS * T.HORSE.BOND_PER_HEART;
export const bondHearts = (state, T = TUNING) => Math.floor(state.horse.bond / T.HORSE.BOND_PER_HEART);
// Returns { ok: true, hearts, bond } (the hearts given, the bond now) or { ok: false } when it is already done today.
export function care(state, kind, T = TUNING) {
  if (!CARES.includes(kind) || careDone(state, kind)) return { ok: false };
  state.horse.care[kind] = state.day;
  bump(state, 'horse-' + kind);
  state.horse.bond = Math.min(bondMax(T), state.horse.bond + T.HORSE.BOND_PER_CARE);
  state.hearts += T.HORSE.HEART_PER_CARE;
  if (kind === 'hay' && !state.horse.stall.dirty) state.horse.stall = { dirty: true, piles: [...Array(T.HORSE.MUCK_PILES).keys()] };   // the hay makes the mess the muck-out clears
  return { ok: true, hearts: T.HORSE.HEART_PER_CARE, bond: state.horse.bond };
}

// Mucking out (phase 4). Mess from play only: the hay given makes MUCK_PILES dirty piles in front of the stable
// (care, above), and nothing else does; they stay exactly as left through any number of nights. state.horse.stall =
// { dirty, piles: [pile ids still there] }. A press at a pile shovels it into the barrow: { ok, left } or { ok: false }.
export function shovel(state, id) {
  const st = state.horse.stall;
  if (!st.dirty || !st.piles.includes(id)) return { ok: false };
  st.piles = st.piles.filter((p) => p !== id);
  return { ok: true, left: st.piles.length };
}
// Every pile in the barrow: fresh straw is spread and the stall is clean. The care pays once a day (hearts 0 after
// that). Returns { ok: true, hearts, bond } or { ok: false } while there is nothing to muck out or piles are left.
export function spreadStraw(state, T = TUNING) {
  const st = state.horse.stall;
  if (!st.dirty || st.piles.length) return { ok: false };
  state.horse.stall = { dirty: false, piles: [] };
  const r = care(state, 'muck', T);
  return { ok: true, hearts: r.ok ? r.hearts : 0, bond: state.horse.bond };
}

// The saddle (phase 4). The saddle stand opens once the bond reaches SADDLE_BOND (bond only goes up, so it never
// closes again) and the horse has no saddle yet; the child chooses one of SADDLES once, and the horse wears it from
// then on. Returns true when the saddle was set.
export const saddleOpen = (state, T = TUNING) => !!state.horse.coat && !state.horse.saddle && state.horse.bond >= T.HORSE.SADDLE_BOND;
export function chooseSaddle(state, id, T = TUNING) {
  if (!saddleOpen(state, T) || !SADDLES.includes(id)) return false;
  state.horse.saddle = id;
  return true;
}

// A treat: the first carrot or apple in the pocket. One a day; a second is not taken, so nothing is wasted.
export const treatIn = (state, T = TUNING) => (state.pocket.find((s) => T.HORSE.TREATS.includes(s.k)) || {}).k ?? null;
// Returns { ok: true, kind, hearts, bond }, or { ok: false, why: 'none' | 'done' } with the pocket untouched.
export function giveTreat(state, T = TUNING) {
  const kind = treatIn(state, T);
  if (!kind) return { ok: false, why: 'none' };
  const r = care(state, 'treat', T);
  if (!r.ok) return { ok: false, why: 'done' };
  const i = state.pocket.findIndex((s) => s.k === kind);               // one from the first slot of that kind; an emptied slot goes
  state.pocket = state.pocket.map((s, j) => (j === i ? { ...s, n: s.n - 1 } : s)).filter((s) => s.n > 0);
  return { ok: true, kind, hearts: r.hearts, bond: r.bond };
}

// What the action button does at the horse: one button, the right thing. holding = what is in the cat's paw
// ('hay' from the hay store, 'sponge' from the wash tub, 'rinse' = the rinse bucket once the soap is scrubbed in,
// 'saddle' from the saddle stand, or null). The coat picker comes first; when every care is done today the horse still gets a nuzzle, never a
// refusal (or, saddled, a ride: phase 4). Washing needs the sponge fetched, so with empty paws it is never the next thing in the way (phase 4).
export function horseAction(state, holding, T = TUNING) {
  if (!state.horse.coat) return 'coat';
  if (holding === 'saddle' && !state.horse.saddle) return 'saddle';     // the saddle carried over from the stand (phase 4): the colour picker
  if (holding === 'hay' && !careDone(state, 'hay')) return 'hay';
  if (holding === 'sponge' && !careDone(state, 'wash')) return 'wash';
  if (holding === 'rinse' && !careDone(state, 'wash')) return 'rinse';
  if (treatIn(state, T) && !careDone(state, 'treat')) return 'treat';
  if (!careDone(state, 'brush')) return 'brush';
  // the day's brush done (groom, then ride): with the saddle on, a press rides once the bond reaches RIDE_BOND, and
  // before that shows the bond hearts riding opens at (ridesim.js). With no saddle yet the horse gets a nuzzle.
  if (state.horse.saddle) return rideOpen(state, T) ? 'ride' : 'rideLocked';
  return 'nuzzle';
}

// Brushing: PATCHES dusty patches on the horse, the brush over one of them. Holding the action cleans the patch
// under the brush in BRUSH_S; held on over a clean patch for BRUSH_GLIDE_S, the brush glides on to the next dusty
// one, so a child who only holds the button still finishes. Letting go loses nothing: a patch never gets dirtier.
// clean[i]: 0 (dusty) to 1 (sparkling). The care itself (hearts, bond) is given by care(state, 'brush') when done.
// opts (the sink's dishes use the same scrub): patches, cleanS, glideS in place of HORSE.PATCHES, BRUSH_S, BRUSH_GLIDE_S.
export class Brushing {
  constructor(tuning = TUNING, { patches = tuning.HORSE.PATCHES, cleanS = tuning.HORSE.BRUSH_S, glideS = tuning.HORSE.BRUSH_GLIDE_S } = {}) {
    this.T = tuning;
    this.cleanS = cleanS; this.glideS = glideS;
    this.clean = Array(patches).fill(0);
    this.at = 0;
    this.lingerS = 0;
  }

  get done() { return this.clean.every((c) => c >= 1); }

  // To the next dusty patch that way (d = 1 or -1), round the end; stays put when there is none.
  move(d) {
    const n = this.clean.length;
    for (let i = 1; i <= n; i++) {
      const j = ((this.at + d * i) % n + n) % n;
      if (this.clean[j] < 1) { this.at = j; this.lingerS = 0; return; }
    }
  }

  // The brush is put on patch i (a finger on it).
  moveTo(i) { if (Number.isInteger(i) && i >= 0 && i < this.clean.length && i !== this.at) { this.at = i; this.lingerS = 0; } }

  // dt seconds, held = the action is down. Returns { sparkled: the patch that just came clean or null, finished: true on the step the last one did }.
  step(dt, held) {
    const out = { sparkled: null, finished: false };
    if (!held || this.done) return out;
    if (this.clean[this.at] < 1) {
      this.clean[this.at] = Math.min(1, this.clean[this.at] + dt / this.cleanS);
      if (this.clean[this.at] >= 1) { out.sparkled = this.at; out.finished = this.done; this.lingerS = 0; }
    } else if ((this.lingerS += dt) >= this.glideS) this.move(1);
    return out;
  }
}

// Washing (phase 4): WASH_PATCHES soapy patches scrubbed with the sponge, by the brush's rules (hold to scrub, a held
// sponge moves on, letting go loses nothing). The care itself is given by care(state, 'wash') once the rinse is tipped.
export const soaping = (T = TUNING) => new Brushing(T, { patches: T.HORSE.WASH_PATCHES, cleanS: T.HORSE.WASH_S, glideS: T.HORSE.BRUSH_GLIDE_S });

// The horse in its paddock ({ x, z, r }, islands/stable.js). It ambles to a point in the yard, stands a
// while, and picks another; with the cat close by it stops and turns to the child. It reads no clock but
// the dt it is stepped with, and nothing about it changes while the child is away.
// heading: radians about y, 0 = facing +z (towards the viewer), as Walker.heading. rnd: 0..1, for tests.
export class Horse {
  constructor({ paddock, tuning = TUNING, rnd = Math.random, x = paddock.x, z = paddock.z } = {}) {
    this.T = tuning; this.P = paddock; this.rnd = rnd;
    this.x = x; this.z = z;
    this.heading = 0;
    this.speed = 0;          // units per second this step
    this.walked = 0;         // total distance, for the stride
    this.goal = null;        // { x, z } it is walking to, or null while it stands
    this.restS = this.pause();
    this.greeting = false;   // the cat is close: standing, turned to it
    this.called = null;      // { x, z } of the trough it has been called to, until it has drunk
    this.drinkS = 0;         // seconds of drinking left
    this.aside = false;      // set by the game while the stall is dirty (phase 4): it keeps to paddock.aside, clear of the piles
  }

  // Inside the paddock's aside spot ({ x, z, r } from its centre), where it stands while the stall is mucked out.
  inAside(x, z) {
    const A = this.P.aside;
    return !A || Math.hypot(x - (this.P.x + A.x), z - (this.P.z + A.z)) <= A.r + this.T.HORSE.ARRIVE;
  }
  get leaving() { return this.aside && !!this.P.aside && !this.called && !this.inAside(this.x, this.z); }

  // Called to the trough ({ x, z, r }) once it is filled: it walks to the near side of it, turns its nose to the
  // water and drinks for DRINK_S, then goes back to wandering. Only a show: the care was given when the bucket tipped.
  callTo(p) {
    const H = this.T.HORSE, dx = this.P.x - p.x, dz = this.P.z - p.z, d = Math.hypot(dx, dz) || 1, gap = (p.r || 0) + H.R + H.CALL_GAP;
    this.goal = { x: p.x + dx / d * gap, z: p.z + dz / d * gap };
    this.called = { x: p.x, z: p.z };
    this.drinkS = 0;
  }
  get drinking() { return this.drinkS > 0; }

  pause() { const [a, b] = this.T.HORSE.REST_S; return a + (b - a) * this.rnd(); }

  // Somewhere in the yard its whole body fits (even over the disc; a straight walk between two such points stays in it).
  pick() {
    if (this.aside && this.P.aside) {                   // the stall is being mucked out: only the far side of the yard
      const A = this.P.aside, r = A.r * Math.sqrt(this.rnd()), a = this.rnd() * Math.PI * 2;
      return { x: this.P.x + A.x + Math.cos(a) * r, z: this.P.z + A.z + Math.sin(a) * r };
    }
    const r = (this.P.r - this.T.HORSE.RIM) * Math.sqrt(this.rnd()), a = this.rnd() * Math.PI * 2;
    return { x: this.P.x + Math.cos(a) * r, z: this.P.z + Math.sin(a) * r };
  }

  turn(goal, dt) {
    let d = goal - this.heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const max = this.T.HORSE.TURN_RATE * dt;
    this.heading += Math.abs(d) < max ? d : Math.sign(d) * max;
    if (this.heading > Math.PI) this.heading -= Math.PI * 2;
    if (this.heading < -Math.PI) this.heading += Math.PI * 2;
  }

  // dt seconds; cat = { x, z } or null (not on this island).
  step(dt, cat = null) {
    const H = this.T.HORSE;
    this.speed = 0;
    if (this.drinkS > 0) {                              // head down at the trough: it drinks on, whoever comes to watch
      this.greeting = false;
      if ((this.drinkS -= dt) <= 0) { this.drinkS = 0; this.called = null; this.restS = this.pause(); }
      return;
    }
    // the stall dirty: it heads off to the aside spot at once, wherever it was going, and does not stop to greet on the way
    if (this.aside && this.P.aside && !this.called) {
      const g = this.goal || this;
      if (!this.inAside(g.x, g.z)) this.goal = this.pick();
    }
    // called to the trough it goes to the water first: the child who filled it is standing right there, and waits to see it drink
    this.greeting = !this.called && !this.leaving && !!cat && Math.hypot(cat.x - this.x, cat.z - this.z) <= H.NEAR;
    if (this.greeting) { this.turn(Math.atan2(cat.x - this.x, cat.z - this.z), dt); return; }
    if (!this.goal && this.called) {                    // at the trough: nose to the water, then drink
      const want = Math.atan2(this.called.x - this.x, this.called.z - this.z);
      this.turn(want, dt);
      if (Math.abs(Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading))) < 0.01) this.drinkS = H.DRINK_S;
      return;
    }
    if (!this.goal) {
      if (this.aside && this.P.aside) this.turn(this.P.aside.face ?? 0, dt);   // waiting aside it faces the viewer, its head clear of the piles behind it
      this.restS -= dt; if (this.restS <= 0) this.goal = this.pick(); return;
    }
    const dx = this.goal.x - this.x, dz = this.goal.z - this.z, d = Math.hypot(dx, dz);
    if (d <= H.ARRIVE) { this.goal = null; this.restS = this.pause(); return; }
    const want = Math.atan2(dx, dz);
    this.turn(want, dt);
    let off = want - this.heading;
    while (off > Math.PI) off -= Math.PI * 2;
    while (off < -Math.PI) off += Math.PI * 2;
    if (Math.abs(off) > H.FACE) return;                 // it turns on the spot first: a horse does not walk sideways
    const len = Math.min(d, H.SPEED * dt);
    this.x += dx / d * len; this.z += dz / d * len;
    this.speed = len / dt; this.walked += len;
  }
}
