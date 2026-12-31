// kart3d P4b (docs/kart3d/PROJECT-PLAN.md, "P4b: the auto pick"): on first play the game times its own scene and picks
// the richest start-screen look that holds the frame rate. This is the pure part: no three.js and no DOM, so node --test
// proves it (tests/kart3d-auto.test.mjs). game.js feeds it frame times and applies what it answers.
//
// The steps: the ceiling (frames with nothing drawn, shared/quality.js's method), then the richest look first, each
// applied, left to settle, then timed. A look holds when its average fps reaches needFor(ceiling) (look.js, P3's bar).
// The first look that holds is the pick; Normal (full-painted) is never timed, it is the floor.
import { needFor, MIN_CEILING, GAME_LOOK, isGameLook } from './look.js';
import { TUNING } from '../../shared/quality.js';

// order: richest first. settleS: seconds a look is drawn before it is timed (its shaders compile, its shadow map is
// made). timeS: seconds it is timed. restarts: long frames (a hidden tab, a pause, a lock) allowed for the whole pick
// before it gives up. version: kept with a pick on the device; a change to these numbers or the scene bumps it, and
// a kept pick with another version is timed again.
export const AUTO = { order: ['top-sky', 'top-bloom', 'top-shadow'], settleS: 1, timeS: 2, restarts: 3, version: 1 };
// The device key for a pick made with nobody picked (every other device key is ltw.*; profiles.js KEY).
export const AUTO_KEY = 'ltw.kart3d.autoLook';
// A pick is saved only from a ceiling of at least MIN_CEILING frames a second (look.js; a laptop on battery reads under it).
export { MIN_CEILING };

// A kept device value `{ look, v }` that still counts: this version, one of the four looks. Else null (time again).
export const keptLook = (kept) => (kept && kept.v === AUTO.version && isGameLook(kept.look) ? kept.look : null);

// What to do next. ceiling: frames a second with nothing drawn (null while not yet timed out by restarts). tried:
// [{ id, fps, frames, error }] in the order timed. restarts: long frames seen so far in this pick.
// Returns { next: id, tried } (the look to time next) or { pick, saved, reason, tried }, reason one of held,
// none-held, low-ceiling, gave-up. Each returned tried entry carries `held`.
export function autoNext({ ceiling, tried = [], restarts = 0 }) {
  const need = ceiling > 0 ? needFor(ceiling) : Infinity;
  const marked = tried.map((t) => ({ ...t, held: !t.error && typeof t.fps === 'number' && t.fps >= need }));
  const done = (pick, saved, reason) => ({ pick, saved, reason, tried: marked });
  if (restarts > AUTO.restarts) return done(GAME_LOOK, false, 'gave-up');
  if (!(ceiling >= MIN_CEILING)) return done(GAME_LOOK, false, 'low-ceiling');
  const held = marked.find((t) => t.held);
  if (held) return done(held.id, true, 'held');
  const next = AUTO.order.find((id) => !marked.some((t) => t.id === id));
  if (next) return { next, tried: marked };
  return done(GAME_LOOK, true, 'none-held');
}

// The ceiling's frames: TUNING.calibrate of them, the refresh read at TUNING.quantile (shared/quality.js, as Sky Hop 3D).
// frame(dt) returns null until done, then { ceiling } (frames a second); a frame longer than TUNING.pauseS returns
// { restart: true } and the count starts again.
export class CeilingTimer {
  constructor(tuning = TUNING) { this.T = tuning; this.sample = []; }
  frame(dt) {
    if (!(dt > 0)) return null;
    if (dt > this.T.pauseS) { this.sample = []; return { restart: true }; }
    this.sample.push(dt);
    if (this.sample.length < this.T.calibrate) return null;
    const refresh = [...this.sample].sort((a, b) => a - b)[Math.floor(this.sample.length * this.T.quantile)];
    return { ceiling: 1 / refresh };
  }
}

// One look's timing: settleS seconds not counted, then timeS seconds counted. frame(dt) returns null until done, then
// { fps, frames } (frames over the timed seconds). A frame longer than pauseS while timing returns { restart: true } and
// the settle runs again (it counts against AUTO.restarts). The first one during a look's settle runs the settle again
// and is not counted: the first frames of a new look are where its shaders compile, which can take a slow machine past
// pauseS. Every later one during the settle counts too, so a machine that never settles still gives up.
export class LookTimer {
  constructor({ settleS = AUTO.settleS, timeS = AUTO.timeS, pauseS = TUNING.pauseS } = {}) {
    this.settleS = settleS; this.timeS = timeS; this.pauseS = pauseS; this.free = 1; this.again();
  }
  again() { this.wait = this.settleS; this.t = 0; this.n = 0; }
  // true once the settle is over and frames count
  get timing() { return this.wait <= 0; }
  frame(dt) {
    if (!(dt > 0)) return null;
    if (dt > this.pauseS) { const counted = this.timing || this.free-- <= 0; this.again(); return counted ? { restart: true } : null; }
    if (this.wait > 0) { this.wait -= dt; return null; }
    this.t += dt; this.n++;
    return this.t >= this.timeS - 1e-9 ? { fps: this.n / this.t, frames: this.n } : null;
  }
}

// ?autofake=<ceiling>,<top-sky fps>,<top-bloom fps>,<top-shadow fps>[,<long frames>] (test seam, ?test=1&autolook=1
// only): the frame times the pick's timers are fed in place of the real ones. Null when the value does not parse.
export function parseFake(text) {
  if (!text) return null;
  const n = text.split(',').map(Number);
  if (n.length < 4 || n.slice(0, 4).some((x) => !(x > 0))) return null;
  return { ceiling: n[0], fps: Object.fromEntries(AUTO.order.map((id, i) => [id, n[i + 1]])), long: Math.max(0, n[4] | 0) };
}
