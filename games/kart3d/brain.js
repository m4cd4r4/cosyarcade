// kart3d: the computer drivers' brains. Shipped code, not test code: the Node facts drive with them, and K2's
// rivals are these brains with seeded mistakes. A brain returns one input record a step, as a human's keys do.
//   good:   steers for a point ahead on the centre line, holds accelerate. With { slides: true } it also slides the
//           hairpin and the S-bend: it holds slide into a bend, steers the arc with the same aim, and lets go when
//           the bend ends or the sparks turn orange (then slides again if the bend goes on).
//   sloppy: a child's driving: late (it acts on what it saw a moment ago), a dead zone before it steers, a line
//           that drifts across the road, and now and then it lets go of accelerate.
//   zero:   touches nothing (the 4-year-old with auto go and steering help on).
//   rival:  K2's computer drivers: the sliding good brain on a line of its own that wanders across the road, with a
//           seeded mistake every so often (it lets go of accelerate, runs wide, or misses a slide), firing Bonk when a
//           kart is within 60 m ahead. Good and sloppy fire a stored Bonk 1.2 s after taking it, as a child would.
// L1a: every brain reads the road ahead along its route on the graph (graph.js `ahead` and `pointOn` from k.r and k.d).
// makeBrain(kind, { route }) fixes it: 'main', 'short' (every branch) or 'alternate' (the branches on even laps).
// With no route a rival draws once per fork per lap from a route stream of its own (separate from its mistakes, and
// drawn only on reaching a fork, so a track with no fork makes no draw); good and sloppy take the main road.
import { ahead as along, pointOn, aheadBy } from './graph.js';
import { seeded, NONE, raceDist } from './sim.js';
import { around } from './hazards.js';
import { mayRoll } from './fight.js';

export const BRAIN = {
  lookBase: 6, lookSpeed: 0.35, gain: 2.5,  // metres ahead, plus this many per m/s; steer per radian of error
  sloppy: {
    delay: 0.25, deadZone: 0.12, gain: 1.6, // seconds late, radians ignored, weaker hands
    drift: 5, driftMin: 2, driftMax: 4,     // the line wanders this many metres either side, changing every 2 to 4 s
    liftEvery: 6, liftFor: 0.3,             // about every 6 s it lets go of accelerate for 0.3 s
    see: { lead: false, look: 1.2 },        // things to dodge: seen late, and steered round where they are, not where they will be
  },
  slide: {
    pieces: ['hairpin', 'sbend'],           // where it slides
    ahead: 30, start: 0.35, end: 0.05,      // the bend over the next 30 m (rad) to start a slide, and to keep one going
    minShare: 0.8,                          // of top speed
    hold: 2,                                // the sparks' tier at which it lets go
  },
  quick: { lookBase: 4, lookSpeed: 0.2 },   // a rival leaning on the player (fight.js) steers for a nearer point, so it swings
  fireAfter: 1.2,                           // good and sloppy: seconds from taking a Bonk to firing it
  dodge: { ahead: 14, side: 3.2, by: 4.5 }, // sloppy and rival: a kart this close ahead and this near its line moves the
                                            // line this far to the roomier side
  rival: {
    line: 4, lineMin: 3, lineMax: 6,        // its line wanders this many metres either side, changing every 3 to 6 s
    every: [6, 12], last: [0.6, 1.2],       // a mistake every 6 to 12 s, lasting 0.6 to 1.2 s
    wide: 9,                                // a wide mistake aims this far off the centre line, on the outside of the bend
    fireAhead: 60, fireWait: 0.4,           // fires when a kart is this close ahead on the road, once it has held it this long
    // the fill's power-ups (Block Kart's rules): held at least `hold`, at most holdMax (s); Zoom on a straight with no open
    // edge or gap ahead, Spring before a gap, Puddle with a kart close behind, Shield with a kart or a ball close (m)
    hold: [0.9, 3.2], holdMax: 7, straight: 0.3, zoomLook: 40, zoomClear: 170, springLook: 52, behind: 16, beside: 6, near: 7, ball: 30,
  },
};
// The three rivals (the other cat, Quokka, Emu): their top speeds 11 to 13% under the player's (they slide, so over a
// race they come within about 2% of a player who does not), and their weight in a bump (the player's is 1).
export const RIVALS = [
  { who: 'cat', pace: 0.88, weight: 1 },
  { who: 'quokka', pace: 0.87, weight: 0.85 },
  { who: 'emu', pace: 0.89, weight: 1.2 },
];
// Route choice (L1a): a rival with no route takes each branch on about half its laps (Block Kart's aiSideShare).
export const ROUTE = { share: 0.5 };
// A race's driver list: the three rivals on the front of the grid, then the player(s) behind them.
// rivals: a track's own (wake.js), each with its habits on top: { slide, rival } over B's, and share, how often it takes a branch.
export function field(humans, { seed = 1, rivals = RIVALS } = {}, B = BRAIN) {
  const own = (r) => ({ ...B, slide: { ...B.slide, ...r.slide }, rival: { ...B.rival, ...r.rival }, share: r.share });
  return [...rivals.map((r, n) => ({ kind: 'bot', who: r.who, pace: r.pace, weight: r.weight, start: r.start, lat: r.lat, brain: makeBrain('rival', { seed: seed * 7 + n }, own(r)) })), ...humans];
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// The point on the kart's route m metres on (choice(fork) -> true takes that branch; none keeps to the main road).
const routeAt = (race, k, m, choice = null) => { const a = along(race.graph, k.r, k.d, m, choice); return pointOn(race.graph.ribbons[a.r], a.d); };

// The steering that aims a kart at a point `ahead` metres along its route, `lat` metres off the centre line (held a
// kart's radius inside that ribbon's edge, so a wide line on a narrow branch stays on it).
export function aim(race, k, lat = 0, B = BRAIN, choice = null) {
  const ahead = B.lookBase + B.lookSpeed * Math.abs(k.speed), a = along(race.graph, k.r, k.d, ahead, choice), R = race.graph.ribbons[a.r];
  const hw = pointOn(R, a.d).s.hw - race.T.kartRadius;
  const p = pointOn(R, a.d, clamp(lat, -hw, hw));
  return wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.heading); // positive: the target is to the left
}

// The line to drive: `lat`, unless a kart ahead on the same ribbon sits on it, then moved to the roomier side of that
// kart (no random). but: a kart it does not mind (the one it is fighting, fight.js).
export function dodge(race, k, lat, B = BRAIN, but = -1) {
  const D = B.dodge, hw = race.graph.ribbons[k.r].samples[k.hint].hw - race.T.kartRadius;
  for (const q of race.karts) {
    const ahead = aheadBy(race.ribbon, k.d, q.d);
    if (q === k || q.i === but || q.r !== k.r || ahead < 0 || ahead > D.ahead || Math.abs(q.lat - lat) > D.side) continue;
    const to = q.lat > 0 ? q.lat - D.by : q.lat + D.by; // pass on the side with more road
    return Math.max(-hw, Math.min(hw, to));
  }
  return lat;
}

// How far the road turns over the next `ahead` metres of the kart's route (rad, positive bends left).
export function bend(race, k, ahead, choice = null) {
  return wrap(routeAt(race, k, ahead, choice).h - pointOn(race.graph.ribbons[k.r], k.d).h);
}

// Slides start only in the track's slide pieces (distances on the main loop); a track without them gets no slides.
export function slider(B) {
  const S = B.slide;
  let wasOn = false;
  const inPiece = (race, k) => k.r === 0 && (!!race.track.drift || S.pieces.some((n) => { const p = race.track.pieces[n]; return p && k.d > p[0] && k.d < p[1]; })); // where drifts are scored, any bend sharp enough
  return (race, k, out, choice = null) => {
    const on = k.slide.on, ended = wasOn && !on;
    wasOn = on;
    if (ended) return out; // the button comes up for a step, so the next slide can start
    const b = bend(race, k, S.ahead, choice);
    if (on) return -b * k.slide.dir > S.end && k.slide.tier < S.hold ? { ...out, slide: true } : out;
    // K3c: a press is used up by its hop, so the brain presses only where a slide can start (not in the air or a wobble)
    if (inPiece(race, k) && Math.abs(b) > S.start && k.speed > S.minShare * race.top && !k.air && k.wobble <= 0) return { ...out, slide: true, steer: -Math.sign(b) };
    return out;
  };
}

// A child's thumb on the item button: down once a Bonk has been held fireAfter seconds.
function thumb(B) {
  let held = 0;
  return (race, k) => { held = k.item ? held + race.T.dt : 0; return held >= B.fireAfter - 1e-9; };
}

// The route: choose(k) is the choice(fork) for the kart's lap, true to take that fork's branch. 'main', 'short' and
// 'alternate' are fixed; with no route each fork is drawn once a lap from `rand`, the first time it is asked.
export function router(route, rand, share = ROUTE.share) {
  const drawn = new Map();
  return (k) => (f) => {
    if (route === 'main') return false;
    if (route === 'short') return true;
    if (route === 'alternate') return k.lap % 2 === 0;
    const key = `${k.lap}:${f.id}`;
    if (!drawn.has(key)) drawn.set(key, rand() < share);
    return drawn.get(key);
  };
}
// A brain's route stream seed, from its own seed (never the mistake stream's).
const routeSeed = (seed) => (Math.imul(seed >>> 0, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;

// Would a rival start the power-up it holds now? late: it has held it as long as it will.
export function wants(race, k, choice, R, late) {
  const sees = (m, f) => { for (let s = 5; s <= m; s += 5) if (f(routeAt(race, k, s, choice).s)) return true; return false; };
  const sh = Math.sin(k.heading), ch = Math.cos(k.heading), others = race.karts.filter((q) => q !== k && !q.finished);
  if (k.item === 'zoom') return !sees(R.zoomClear, (s) => s.open || s.gap) && (late || Math.abs(bend(race, k, R.zoomLook, choice)) < R.straight);
  if (late) return true;
  if (k.item === 'spring') return sees(R.springLook, (s) => s.gap);
  if (k.item === 'puddle') return others.some((q) => { const dx = q.x - k.x, dz = q.z - k.z, along = dx * sh + dz * ch; return along < -2 && along > -R.behind && Math.abs(dx * ch - dz * sh) < R.beside; });
  return others.some((q) => Math.hypot(q.x - k.x, q.z - k.z) < R.near) || race.balls.some((b) => b.by !== k.i && Math.hypot(b.x - k.x, b.z - k.z) < R.ball);
}

function rival(seed, B, route, routeRand) {
  const R = B.rival, rand = seeded(seed), slide = slider(B), span = ([a, b]) => a + rand() * (b - a);
  const choose = router(route, routeRand || seeded(routeSeed(seed)), B.share);
  const sharp = { ...B, ...B.quick };
  let line = 0, lineT = 0, next = span(R.every), kind = null, left = 0, held = 0, wait = 0;
  return {
    kind: 'rival',
    input(race, k) {
      const dt = race.T.dt, choice = k.duel ? (f) => race.karts[k.duel.foe].r === f.r : choose(k); // in a fight it takes the road the player is on
      const wide = race.track.lines ?? 1; // a narrower road's lines wander less (wake.js)
      if ((lineT -= dt) <= 0) { line = (rand() * 2 - 1) * R.line * wide; lineT = R.lineMin + rand() * (R.lineMax - R.lineMin); }
      if (!kind && (next -= dt) <= 0) { kind = ['lift', 'wide', 'noslide'][Math.floor(rand() * 3)]; left = span(R.last); }
      if (kind && (left -= dt) <= 0) { kind = null; next = span(R.every); }
      const duel = k.duel; // it has taken a player on: fight.js says where to drive, and it makes no mistakes and no slides
      const lat = duel ? around(race, k, dodge(race, k, duel.line, B, duel.foe)) : kind === 'wide' ? -Math.sign(bend(race, k, 30, choice) || 1) * R.wide * wide : around(race, k, dodge(race, k, line, B)); // wide: the outside of the bend, and it forgets to look for things to dodge
      let out = slide(race, k, { ...NONE, go: duel || kind !== 'lift', steer: clamp(-aim(race, k, lat, duel && duel.move === 'lean' ? sharp : B, choice) * B.gain, -1, 1) }, choice);
      if (duel || (kind && !k.slide.on)) out = { ...out, slide: false };
      held = k.item ? held + dt : 0;
      if (k.item && k.item !== 'bonk') {
        if (held <= dt) wait = span(R.hold);
        return { ...out, item: held >= wait && wants(race, k, choice, R, held >= R.holdMax) };
      }
      const me = raceDist(race, k);
      const target = held >= R.fireWait && race.karts.some((q) => q !== k && !q.finished && raceDist(race, q) - me > 0 && raceDist(race, q) - me <= R.fireAhead);
      return { ...out, item: target && (!race.fight || mayRoll(race, k, (q) => raceDist(race, q))) };
    },
  };
}

// route: 'main', 'short' or 'alternate' (a rival with none draws its own; good and sloppy take 'main'). routeRand
// replaces a rival's route stream (the tests count its draws).
export function makeBrain(kind, { seed = 1, slides = false, route, routeRand } = {}, B = BRAIN) {
  if (route !== undefined && !['main', 'short', 'alternate'].includes(route)) throw new Error(`no route called ${route}`);
  if (kind === 'zero') return { kind, input: () => NONE };
  if (kind === 'rival') return rival(seed, B, route, routeRand);
  const choose = router(route || 'main');
  if (kind === 'good') {
    const slide = slides ? slider(B) : null, fire = thumb(B);
    return { kind, input: (race, k) => { const choice = choose(k), out = { ...NONE, go: true, steer: clamp(-aim(race, k, around(race, k, 0), B, choice) * B.gain, -1, 1), item: fire(race, k) }; return slide ? slide(race, k, out, choice) : out; } };
  }
  if (kind !== 'sloppy') throw new Error(`no brain called ${kind}`);
  const S = B.sloppy, rand = seeded(seed), past = [], fire = thumb(B);
  let line = 0, lineT = 0, liftT = S.liftEvery * rand(), lifting = 0;
  return {
    kind,
    input(race, k) {
      const dt = race.T.dt;
      if ((lineT -= dt) <= 0) { line = (rand() * 2 - 1) * S.drift * (race.track.lines ?? 1); lineT = S.driftMin + rand() * (S.driftMax - S.driftMin); }
      if ((liftT -= dt) <= 0) { lifting = S.liftFor; liftT = S.liftEvery * (0.5 + rand()); }
      if (lifting > 0) lifting -= dt;
      past.push(aim(race, k, around(race, k, dodge(race, k, line, B), S.see), B, choose(k)));
      const err = past.length > S.delay / dt ? past.shift() : past[0];
      const steer = Math.abs(err) < S.deadZone ? 0 : clamp(-err * S.gain, -1, 1);
      return { ...NONE, go: lifting <= 0, steer, item: fire(race, k) };
    },
  };
}
