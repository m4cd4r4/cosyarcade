// kart3d: the race simulation (docs/kart3d/PROJECT-PLAN.md, "K1a and K1b in detail" and "Builder's notes").
// Kinematic, no physics engine, no three.js, no DOM: a fixed 1/60 s step over a list of karts, each driven by a
// human input record or a bot brain, so a second human is one more entry in the list. Every number is in TUNING.
// Steering: steer +1 turns right as seen from behind the kart (three.js axes: a kart facing +z has +x on its left).
// K1a drives; K1b slides: hold slide while steering at speed and the kart hops, then slides round pointing inwards
// (heading is where it travels, slip how far its nose points in); letting go pays a boost by the sparks' tier.
// With steering help on, a turn held at speed starts an auto slide, which letting go of the turn ends.
// K2: karts bump with weight (both move, both lose a little speed; a bump never turns a kart); driving through a
// pickup stores a Bonk, the item button rolls it up the road, and the first kart ahead it reaches wobbles for 1 s
// (a third of its speed gone, no slide, never a spin), then is safe for 3 s; places are kept every step.
// K3b: the slipstream (every kart: 2 s in another kart's wake pays a short boost) and the rocket start (race.rocket: the
// page passes a fresh go press round Go; the race is not stepped before Go, so its time counts from Go).
// K3c: every fresh press of slide hops on the ground, driving straight included; the
// slide starts if the kart is at slide speed and steering past the threshold at the press or by the time the hop lands
// (so hop, then steer, slides). Otherwise it is just a hop. Top speed is 20% higher on every speed class.
// L1a: the road is the track's graph (graph.js). A kart's road position is k.r (its ribbon, 0 on the main loop), k.d
// along it, k.hint (a sample of it) and k.lat; walls are the edge of the union of slices at its level, pushed back
// before the ground test (spike lesson 3); laps and places come from the lap fraction p (k.progress); a set-back
// stands the kart on its last breadcrumb { r, d, lap }; k.routeLog keeps, per lap, the ribbons it drove on (off any
// shared mouth).
// L1b (falling): where a ribbon's samples are `open` (graph.js markOpen: a raised causeway, no
// walls) a kart whose centre goes past the edge has no road under it and falls (event `fall`, k.fall); at TUNING.catchDepth
// under the road it left (never lower than the island floor plus catchAbove) a cloud puff catches it (event `catch`,
// k.caught: held still, drawn in a puff), and TUNING.catchTime after the fall began it is set back on its last crumb
// (event `reset` with fall: true). The same catch is the safety net under every road; a track with no open sample never
// starts one, so Block Loop is as it was.
// L2 (plan, "L2 in detail"): the leap. A grounded kart whose road runs into a gap (graph.js markGap) leaves the lip with its
// lift solved for its own speed (Block Kart's rule): at least TUNING.gapMin (times the speed class), landing the track's
// gapPast metres past the far edge. While it is in the air no fall starts; under the landing road less catchDepth it falls.
// A fall not from an open edge (over a gap, over no road: the net) is set back after TUNING.netTime, one from an open
// shortcut edge after catchTime. A crumb is never over a gap: a set-back to one goes back to the lip.
// P1, an open road (graph.js: the main ribbon is not closed): one race from `startAt` to `finishAt` (metres along it, the
// track's own), no laps: every kart is on lap 1, `finish` is the frame its distance passes finishAt, places go by distance,
// each end of the road is a wall, and a finished kart drives itself to a parking place in the run-off.
// The fill (plan, "The fill: one last try"): on a track with one (Sky Islands) race.fill holds the coins, pads, bubbles and
// puddles, and power.js their rules. Here: the top speed they allow, Spring's jump (the hop button), Shield, and a kart
// already in the air at a gap's lip leaping it like any other. A track with no fill takes none of these paths.
import { buildGraph, query, ground, pushIn, capEnds, nearHit, progAt, pointOn, pAt, ahead, gapAt, rowAt, sepBy } from './graph.js';
import { seeded } from './rng.js';
import { POWER, emit, clearPower, openFill, tickFill, stepFill, speedOf, firePower, endPower } from './power.js';
import { openBird, stepBird } from './bird.js';
import { openHazards, stepHazards } from './hazards.js';
import { clearDrift, driftStart, driftStep, driftEnd } from './drift.js';
import { clearChain, stepChain } from './chain.js';
import { noFight, openFight, planFight, settleFight, hopsOver } from './fight.js';

export { seeded };

export const TUNING = {
  dt: 1 / 60,
  laps: 3,
  gravity: 30,
  kartRadius: 1.15,
  // speed (Block Kart's numbers as the starting point; K3c: top speed and accel 20% up from 25 and 15, which felt slow)
  topSpeed: 30, accel: 18, overspeedDecel: 14, coastDecel: 7, brake: 38,
  reverseTop: 6, reverseAccel: 10, stopSpeed: 0.1,
  speedClass: { slow: 0.8, fast: 1, super: 1.2 },
  // steering
  steerRate: 2.05, steerLowSpeedBase: 0.3, steerLowSpeedRange: 9, steerHighSpeedLoss: 0.28, steerAirShare: 0.4,
  // walls: a hit takes wallLoss of the speed times how square it is; a slow push nose-in stops the kart
  wallLoss: 1 / 3, wallLossHelp: 0.15, wallStopSpeed: 3, wallNoseIn: 0.5, helpInward: 0.15,
  // the ramp: off the ground only above this speed; with help the nose eases to the road line from this far before.
  // L2: off the ground only where the road falls airDrop metres under the throw in one step (a wall knock on a climb or a
  // descent was a one-step hop, and its hop sound, many times a lap; the ramp's lip and a real crest still throw a kart)
  airMinSpeed: 12, airCooldown: 0.3, airDrop: 0.05, approach: 25, approachAssist: 4, airAssist: 3,
  // stuck and wrong way (builder's notes)
  stuckSeconds: 3, stuckRate: 0.5, wrongCos: -0.3, wrongShow: 2, wrongReset: 5, wrongResetHelp: 2,
  // the grid, behind the start line: two abreast, every second row moved over so no kart hides the one in front
  gridBack: 10, gridRow: 7, gridLat: 4, gridStagger: 4,
  finishedDecel: 10,
  // an open road (P1): the start line and finish line a track without its own gets (metres in from each end); the least
  // run-off; a finished kart rolls at least this fast (m/s) to its parking place, three abreast (parkLat m apart at most),
  // rows parkRow m apart from parkEnd m short of the road's end, none nearer the finish than parkPast
  startAt: 60, runOff: 60, parkRoll: 8, parkLat: 4.4, parkRow: 6, parkEnd: 6, parkPast: 20,
  // the slide (K1b): starts with the slide button held, the stick past slideSteer, at slideMinShare of top speed
  slideSteer: 0.3, slideMinShare: 0.5, slideTurn: 0.9, slideTighten: 1, // turn rate (rad/s) with the stick centred;
                                                                          // the stick tightens it to double or widens it to none
  slideSlip: 0.38, slipEase: 9, hopTime: 0.24, hopHeight: 0.45,           // nose in (rad), and the hop on every press (K3c);
                                                                          // the slide can start until the hop lands
  blueAt: 1, orangeAt: 2, blueBoost: 0.6, orangeBoost: 1.3,               // spark tiers (s of sliding) and their boosts (s)
  boostShare: 1.5, boostAccel: 60,                                        // a boost pulls the kart to this share of top speed
  autoHold: 0.6, autoSteer: 0.5, autoMinShare: 0.7,                       // auto slide (steering help): a turn this hard, held this long,
  autoAhead: 10, autoAssist: 3,                                           // and its arc follows the road this far ahead (1/s)
  // bumps (K2): a kart's shape is an oval this long and wide (half sizes, m: the drawn kart is 4.3 by 2.9); restitution,
  // the share of speed each of two equal karts loses, the closing speed (m/s) that counts as a bump, how fast a sideways
  // shove fades (1/s), the squash drawn (s), and karts this far apart in height never touch
  bumpLong: 2.1, bumpWide: 1.4, bumpGive: 0.3, bumpLoss: 0.03, bumpMin: 2, pushFade: 6, squashTime: 0.25, bumpHigh: 1,
  // pickups and Bonk (builder's notes): a kart this close takes a pickup, which is back 4 s later; the ball rolls
  // ahead at 1.6 times its thrower's top speed for up to 120 m or 4 s, steering to the kart it chases
  pickupReach: 2.6, pickupBack: 4,
  ballShare: 1.6, ballRange: 120, ballLife: 4, ballStart: 2, ballReach: 1.8, ballRadius: 0.6, ballSteer: 3,
  wobbleTime: 1, wobbleLoss: 1 / 3, wobbleCap: 2 / 3, safeTime: 3, // a hit: 1 s of wobble at 2/3 of top speed at most
  // slipstream (K3b, Block Kart's numbers): another kart from two kart radii to slipRange m ahead, within slipLat m to
  // the side, headings within slipAngle rad and heights within slipDy m, both over slipMinSpeed m/s times the speed
  // class; the charge (k.wake) fills in slipCharge s in the wake and drains slipFade times as fast out of it; a full
  // charge pays a slipBoost s boost (the blue slide's)
  slipRange: 12, slipLat: 3, slipAngle: 0.5, slipDy: 1.6, slipMinSpeed: 10, slipCharge: 2, slipFade: 2, slipBoost: 0.6,
  // rocket start (K3b, Block Kart's window): a fresh go press from rocketEarly s before Go to rocketLate s after it,
  // once a race, pays a rocketBoost s boost; an earlier press is a normal start, never a stall
  rocketEarly: 0.3, rocketLate: 0.4, rocketBoost: 0.6,
  // the cloud catch (L1b): a kart past an open edge is caught this far under the road it left (m), but never lower than
  // catchAbove over the island floor (so a low causeway does not catch it under the island), and is set back on its
  // last crumb this long (s) after it left the edge (the plan's 1.5 to 2.5 s; with the restart from standing still the lap
  // is about 2.5 s slower; the aim is a fall that costs about 2 s)
  catchDepth: 1.5, catchAbove: 0.3, catchTime: 1.6,
  // put back after a fall, on a track that is `steady`: the kart lines itself up with the road at this rate for this long (s).
  // Without it the simulated children, still steering for what they saw a moment before, went straight over again: 9 falls in
  // 10 came within 2 s of being put back (Meadow Isle)
  steadyTime: 3, steadyAssist: 6,
  // L2: the leap's least speed off a gap's lip (m/s, times the speed class), and the net's set-back time (s; the L2 row's
  // "set back on the road within 1 s")
  gapMin: 14, netTime: 0.9,
};

// Rocket start window. rel = seconds from Go, negative before it.
export const rocketWindow = (rel, T = TUNING) => rel >= -T.rocketEarly - 1e-9 && rel <= T.rocketLate + 1e-9;

// The empty input record: a kart with nobody at the wheel (brain.js and game.js use it too).
export const NONE = Object.freeze({ steer: 0, go: false, brake: false, slide: false, item: false });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// The laps a track is raced over: an open road is driven once.
export const lapsOf = (track, T = TUNING) => (track.ribbons[0].closed ? track.laps ?? T.laps : 1);

// Stand a kart at d along ribbon r (the main loop unless given), lat across, at a speed, turned `turn` from the road
// line, with everything passing cleared (slide, hop, boost, wobble, shove, the stuck and wrong-way clocks). Its lap,
// place, item and safety are kept; its breadcrumb is where it now stands.
export function resetKart(race, k, d, lat = 0, speed = 0, turn = 0, r = 0) {
  const p = pointOn(race.graph.ribbons[r], d, lat);
  Object.assign(k, {
    x: p.x, z: p.z, y: race.track.heightAt(p.s.d, r), heading: turn ? wrap(p.h + turn) : p.h, speed, vy: 0,
    r, d: p.s.d, hint: p.i, lat, progress: p.s.p, air: false, landT: 0, boost: 0,
    slip: 0, hop: 0, hopT: 0, latch: false, pend: false, turnT: 0, turnDir: 0, stuckT: 0, wrongT: 0, crumb: { r, d: p.s.d, lap: k.lap },
    touch: false, wallT: 0, wobble: 0, px: 0, pz: 0, squash: 0, steer: 0, wake: 0, inWake: false, fall: null, caught: false, steadyT: 0, leap: null,
  });
  clearPower(k);
  clearDrift(k);
  clearChain(k);
  k.slide = { on: false, charge: 0, tier: 0, dir: 0, auto: false, score: 0 };
  return k;
}

// driver: { kind, brain?, autoGo?, help?, pace? (share of top speed, rivals), weight? (bumps; 1 is the player's) }
function newKart(race, i, driver) {
  const T = race.T, L = race.ribbon.length;
  // a rival with a start of its own stands that far past the line (the crowd strung out up the road, crowd.js); the rest share the grid
  const up = driver.start > 0, n = race.karts.filter((q) => !(q.driver.start > 0)).length, W = race.track.grid || T, row = Math.floor(n / 2);
  // an open road: the grid stands behind its start line, and a rival strung out up the road never starts near the finish
  const line = race.loop ? L : race.startAt;
  const d = up ? (race.loop ? driver.start : Math.min(race.startAt + driver.start, race.finishAt - race.T.runOff)) : line - T.gridBack - T.gridRow * row, lat = up ? driver.lat || 0 : (n % 2 ? 1 : -1) * W.gridLat + (row % 2) * W.gridStagger; // a narrower road brings its own grid (wake.js)
  const k = {
    i, driver, autoGo: !!driver.autoGo, help: !!driver.help, top: race.top * (driver.pace ? driver.pace * (race.track.pace ?? 1) : 1), weight: driver.weight || 1,
    lap: up || !race.loop ? 1 : 0, place: i + 1, resets: 0, finished: false, time: 0, item: null, itemLatch: false, safe: 0, rocket: false, routeLog: [],
    rival: !!driver.who, coins: 0, // the three rivals carry a name (brain.js field); a player, or a bot standing in for one, does not
    ...noFight(),
  };
  return resetKart(race, k, d, lat);
}

// How far a kart is into the race (m), from its lap fraction p: the places sort by it.
export const raceDist = (race, k) => (k.lap - 1) * race.ribbon.length + k.progress * race.ribbon.length;

export function createRace({ track, drivers, seed = 1, tuning = TUNING, speed = 'fast' }) {
  const race = {
    T: tuning, track, ribbon: track.ribbons[0], graph: track.graph || buildGraph({ main: track.ribbons[0], branches: [] }), time: 0, events: [], rand: seeded(seed), seed,
    top: tuning.topSpeed * (tuning.speedClass[speed] || 1), cls: tuning.speedClass[speed] || 1, speed,
  };
  const L = race.ribbon.length;
  Object.assign(race, { loop: race.ribbon.closed, laps: lapsOf(track, tuning), parked: 0 });
  race.startAt = race.loop ? 0 : track.startAt ?? tuning.startAt;
  race.finishAt = race.loop ? L : track.finishAt ?? L - tuning.runOff;
  if (!race.loop) { // said loudly: a grid off the road or a short run-off strands karts
    const deep = tuning.gridBack + tuning.gridRow * Math.floor((drivers.filter((q) => !(q.start > 0)).length - 1) / 2) + tuning.kartRadius;
    if (race.startAt < deep) throw new Error(`${track.name}: the grid needs ${deep.toFixed(0)} m of road behind startAt, not ${race.startAt}`);
    if (race.finishAt > L - tuning.runOff + 1e-6 || race.finishAt <= race.startAt) throw new Error(`${track.name}: finishAt ${race.finishAt} must be past startAt and ${tuning.runOff} m or more short of the road's end (${L.toFixed(0)} m)`);
  }
  // a track with `helpRails` (wake.js) walls those stretches of its open edges for a race with a player on Help: for every kart in it, as the walls are drawn
  race.railed = !!track.helpRails && drivers.some((q) => q.help);
  race.karts = [];
  drivers.forEach((drv, i) => race.karts.push(newKart(race, i, drv)));
  race.pickups = track.pickups.flat().map((q) => ({ x: q.x, z: q.z, d: q.d, y: q.y ?? track.heightAt(q.d, q.r || 0), away: 0 }));
  race.balls = [];
  race.fill = openFill(race);
  race.bird = openBird(race); // the giant magpie, on a track with one (wake.js)
  race.hazards = openHazards(race); // things to dodge, on a track that lists some (wake.js)
  race.fight = openFight(race); // rivals who take the player on, on a track with `fights` (wake.js)
  race.done = false;
  race.step = (inputs = []) => step(race, inputs);
  race.rocket = (k, rel) => rocket(race, k, rel);
  return race;
}

// A fresh go press by a human driver, rel seconds from Go (the page calls it; the race is not stepped before Go). In
// the window, once a race: a boost (it runs down from Go when pressed before it). Returns the `rocket` event (also
// pushed on race.events, which the next step clears), or null. Bot and rival brains never get one.
function rocket(race, k, rel) {
  const T = race.T;
  if (k.rocket || k.finished || k.driver.kind !== 'human' || !rocketWindow(rel, T)) return null;
  k.rocket = true; k.boost = Math.max(k.boost, T.rocketBoost);
  emit(race, k, 'rocket', { rel });
  return race.events[race.events.length - 1];
}

function step(race, inputs) {
  const T = race.T;
  race.events = [];
  race.time += T.dt;
  if (race.fill) tickFill(race);
  if (race.fight) planFight(race);
  let h = 0;
  for (const k of race.karts) {
    const inp = k.driver.kind === 'human' ? inputs[h++] || NONE : k.driver.brain.input(race, k);
    const use = k.finished ? NONE : inp || NONE;
    stepKart(race, k, use);
    useItem(race, k, use.item);
  }
  if (race.karts.length > 1) { bumps(race); wakes(race); }
  stepBalls(race);
  takePickups(race);
  if (race.fill) stepFill(race);
  if (race.bird) stepBird(race);
  if (race.hazards) stepHazards(race, (k) => { if (k.slide.on) endSlide(race, k, false); if (k.pu === 'zoom') endPower(race, k); });
  if (race.fight) settleFight(race);
  placeKarts(race);
  if (race.track.chain) stepChain(race); // near misses, slipstreams, jumps and drifts in a row
  race.done = race.karts.every((k) => k.finished);
  return race;
}

// The slide ends. pay: the boost of the tier reached (a boost earned during a boost keeps the longer of the two).
// The button must come up before the next slide starts, and an auto slide needs its turn held afresh.
function endSlide(race, k, pay) {
  const T = race.T, s = k.slide, paid = race.track.drift ? driftEnd(k, pay) : null, tier = s.tier, score = s.score;
  s.on = false; s.score = 0; s.charge = 0; s.tier = 0; s.auto = false;
  k.latch = true; k.pend = false; k.turnT = 0;
  const secs = paid ? paid.secs : pay ? [0, T.blueBoost, T.orangeBoost][tier] : 0;
  if (secs) { k.boost = Math.max(k.boost, secs); emit(race, k, 'boost', { secs, tier }); }
  emit(race, k, 'slide-end', paid ? { tier, paid: secs, score, links: k.links } : { tier, paid: secs });
}

// Start, charge and end the slide before the kart steers (the exits for walls and the air are where those happen).
// K3c: a fresh press of slide on the ground hops (event `hop`), whatever the steering and speed; the press stays
// pending (k.pend) while the button is held until the hop lands, and the slide starts on the first step in that
// window with the kart at slide speed and the stick past slideSteer. A held button gives one hop and at most one slide
// (k.latch: it must come up before the next press counts).
function slideStep(race, k, inp, steer) {
  const T = race.T, s = k.slide, dt = T.dt;
  if (!inp.slide) { k.latch = false; k.pend = false; }
  const held = Math.abs(steer) >= T.autoSteer ? Math.sign(steer) : 0;
  k.turnT = held && held === k.turnDir ? k.turnT + dt : held ? dt : 0;
  k.turnDir = held;
  if (s.on && (s.auto ? held !== s.dir : !inp.slide)) endSlide(race, k, true);
  else if (s.on && k.speed < T.slideMinShare * k.top) endSlide(race, k, false);
  else if (!s.on && !k.air && !k.finished) {
    if (inp.slide && !k.latch && k.pu === 'spring') { // Spring: the press is a high floaty jump, not a hop
      k.latch = true; k.air = true; k.landT = 0; k.airT = 0; k.spring = 'soft'; k.vy = POWER.springVy;
      emit(race, k, 'jump', { spring: true });
    } else if (inp.slide && !k.latch) { // a fresh press: the hop, every time
      k.latch = true; k.pend = true; k.hopT = T.hopTime;
      emit(race, k, 'hop');
    }
    const can = k.wobble <= 0; // no slide in a wobble
    const manual = can && inp.slide && k.pend && Math.abs(steer) >= T.slideSteer && k.speed >= T.slideMinShare * k.top;
    const auto = can && k.help && !inp.slide && held && k.turnT >= T.autoHold - 1e-9 && k.speed >= T.autoMinShare * k.top;
    if (manual || auto) {
      Object.assign(s, { on: true, charge: 0, tier: 0, dir: manual ? Math.sign(steer) : held, auto: !manual, score: 0 });
      if (race.track.drift) driftStart(k);
      if (auto) k.hopT = T.hopTime; // a button slide is already in the hop its press gave
      k.pend = false;
      emit(race, k, 'slide-start', { dir: s.dir, auto: s.auto });
    }
  }
  if (s.on) {
    s.charge += dt;
    const tier = race.track.drift ? driftStep(k, steer, race.top, race.graph.ribbons[k.r].samples[k.hint].hw - T.kartRadius - Math.abs(k.lat), dt)
      : Math.min(s.auto ? 1 : 2, s.charge >= T.orangeAt - 1e-9 ? 2 : s.charge >= T.blueAt - 1e-9 ? 1 : 0);
    if (tier > s.tier) emit(race, k, tier === 3 ? 'spark-purple' : tier === 2 ? 'spark-orange' : 'spark-blue');
    s.tier = tier;
  }
  k.hopT = Math.max(0, k.hopT - dt);
  if (k.hopT <= 0) k.pend = false; // the hop has landed: a press that did not slide was just a hop
  const f = 1 - k.hopT / T.hopTime;
  k.hop = k.hopT > 0 ? T.hopHeight * 4 * f * (1 - f) : 0;
  k.slip += ((s.on ? -s.dir * T.slideSlip : 0) - k.slip) * (1 - Math.exp(-T.slipEase * dt));
}

function setBack(race, k) {
  const fell = !!k.fall;
  k.fall = null; k.caught = false; k.leap = null;
  if (k.slide.on) endSlide(race, k, false);
  k.boost = 0; k.coinT = 0; k.spring = null;
  if (k.pu === 'zoom') endPower(race, k); // not straight off the same edge again
  const c = k.crumb, R = race.graph.ribbons[c.r], ga = gapAt(race.graph, c.r, Math.round(c.d / R.step));
  if (ga) c.d = R.samples[ga.lip].d - 2 * R.step; // never set back over a gap
  if (!race.loop) c.d = clamp(c.d, c.r ? 0 : race.T.kartRadius, R.length - (c.r ? 0 : race.T.kartRadius)); // never before the road or past it
  const p = pointOn(R, c.d, 0);
  k.x = p.x; k.z = p.z; k.heading = p.h; k.r = c.r; k.hint = p.i; k.d = c.d; k.lap = c.lap; k.lat = 0; k.progress = pAt(race.graph, c.r, c.d);
  k.y = race.track.heightAt(k.d, k.r); k.vy = 0; k.air = false; k.speed = 0;
  k.stuckT = 0; k.wrongT = 0; k.resets++;
  k.steadyT = fell && race.track.steady ? race.T.steadyTime : 0;
  emit(race, k, 'reset', fell ? { fall: true } : undefined);
}

function stepKart(race, k, inp) {
  const T = race.T, dt = T.dt, G = race.graph, L = race.ribbon.length;
  k.wobble = Math.max(0, k.wobble - dt); k.safe = Math.max(0, k.safe - dt); k.squash = Math.max(0, k.squash - dt); k.wallT = Math.max(0, k.wallT - dt);
  k.linkT = Math.max(0, k.linkT - dt); k.spinT = Math.max(0, k.spinT - dt); if (k.boost <= 0) k.boostShare = 0;
  if (k.fall) k.fall.t += dt;
  if (k.caught) { if (k.fall.t >= (k.fall.net ? T.netTime : T.catchTime) - 1e-9) setBack(race, k); return; } // held in the cloud puff, then set back
  const pw = race.fill ? speedOf(race, k) : null; // coins, Shield, a puddle, the rubber band; a boost or Zoom
  const top = (k.wobble > 0 ? k.top * T.wobbleCap : k.top) * (pw ? pw.cap : 1); // a wobbling kart is held to 2/3 of its top speed
  // speed
  const go = !k.finished && (inp.go || (k.autoGo && !inp.brake));
  if (k.finished) { if (race.loop) k.speed = Math.max(0, k.speed - T.finishedDecel * dt); else park(race, k); }
  else if (k.air) { /* no grip in the air: speed is kept */ }
  else if (pw && pw.fast && !inp.brake) { // a coin or Zoom running out eases the kart down, never a sudden stop
    const most = top * pw.fast;
    k.speed = k.speed > most ? Math.max(most, k.speed - T.overspeedDecel * dt) : Math.min(most, Math.max(k.speed, 0) + pw.accel * dt);
  } else if (k.boost > 0 && !inp.brake) k.speed = Math.min(top * T.boostShare, Math.max(k.speed, 0) + T.boostAccel * dt);
  else if (inp.brake) {
    if (k.speed > T.stopSpeed) k.speed = Math.max(0, k.speed - T.brake * dt);
    else k.speed = Math.max(-T.reverseTop * race.cls, k.speed - T.reverseAccel * race.cls * dt);
  } else if (go) {
    if (k.speed < 0) k.speed = Math.min(0, k.speed + T.brake * dt);
    else if (k.speed < top) k.speed = Math.min(top, k.speed + T.accel * race.cls * dt);
    else k.speed = Math.max(top, k.speed - T.overspeedDecel * dt);
  } else {
    const c = T.coastDecel * dt;
    k.speed = Math.abs(k.speed) <= c ? 0 : k.speed - Math.sign(k.speed) * c;
  }
  // steering: weaker when slow, a little weaker at top speed, weaker in the air; reversing steers the other way
  const v = Math.abs(k.speed);
  const low = T.steerLowSpeedBase + (1 - T.steerLowSpeedBase) * Math.min(1, v / T.steerLowSpeedRange);
  const high = 1 - T.steerHighSpeedLoss * Math.min(1, v / T.topSpeed);
  const steer = clamp(inp.steer || 0, -1, 1);
  k.steer = steer;
  k.boost = Math.max(0, k.boost - dt);
  slideStep(race, k, inp, steer);
  const sl = k.slide;
  if (sl.on && sl.auto) { const a = ahead(G, k.r, k.d, T.autoAhead), want = pointOn(G.ribbons[a.r], a.d).h; k.heading = wrap(k.heading + wrap(want - k.heading) * (1 - Math.exp(-T.autoAssist * dt))); }
  else if (sl.on) k.heading = wrap(k.heading - sl.dir * T.slideTurn * (1 + T.slideTighten * clamp(steer * sl.dir, -1, 1)) * low * dt);
  else if (k.leap) { /* a leap holds the heading it was thrown on */ }
  else if (v > 0.01) k.heading = wrap(k.heading - steer * T.steerRate * low * high * (k.air ? T.steerAirShare : 1) * Math.sign(k.speed) * dt);
  // steering help lines the kart up for the ramp (on a track that has one, on the main loop), and in the air
  let onRamp = false, toRamp = -1;
  if (race.track.ramp && race.track.rampMid != null && k.r === 0) {
    const half = race.track.ramp.length / 2, fromMid = sepBy(race.ribbon, race.track.rampMid, k.d);
    onRamp = Math.abs(fromMid) < half; toRamp = -fromMid - half;
  }
  if ((k.help || k.spring) && k.speed > 0 && !k.leap && ((toRamp > 0 && toRamp < T.approach) || onRamp || k.air)) {
    const roadH = G.ribbons[k.r].samples[k.hint].h, rate = k.spring ? POWER.springAssist : k.air ? T.airAssist : T.approachAssist;
    k.heading = wrap(k.heading + wrap(roadH - k.heading) * (1 - Math.exp(-rate * dt)));
  }
  if (k.steadyT > 0) {
    k.steadyT -= dt;
    if (k.speed > 0 && !k.leap) k.heading = wrap(k.heading + wrap(G.ribbons[k.r].samples[k.hint].h - k.heading) * (1 - Math.exp(-T.steadyAssist * dt)));
  }
  // move
  k.x += Math.sin(k.heading) * k.speed * dt + k.px * dt; // a bump's sideways shove rides on top, and fades
  k.z += Math.cos(k.heading) * k.speed * dt + k.pz * dt;
  if (k.px || k.pz) { const f = Math.exp(-T.pushFade * dt); k.px *= f; k.pz *= f; }
  const cap = !race.loop && capEnds(G, k.x, k.z, k.y, T.kartRadius); // the end of an open road stops it dead
  if (cap) { k.x += cap.dx; k.z += cap.dz; k.speed = 0; k.px = 0; k.pz = 0; }
  const prevP = k.progress;
  // walls before the ground test (spike lesson 3): the kart is pushed back inside the union of slices at its level,
  // then stands on the slice it is most inside (its own ribbon on a tie)
  let hits = query(G, k.x, k.z);
  const w = pushIn(G, hits, k.x, k.z, k.y, T.kartRadius, race.railed);
  if (w) { k.x += w.dx; k.z += w.dz; hits = w.hits; }
  const on = ground(G, hits, k.y, k.r), at = on ? on.hit : nearHit(G, k.r, k.x, k.z, k.hint);
  const wasR = k.r, wasI = k.hint;
  k.r = at.r; k.hint = at.i; k.d = at.d; k.lat = at.lat; k.progress = progAt(G, at);
  const roadH = G.ribbons[at.r].samples[at.i].h;
  // L2: the leap, off a gap's lip going forwards (from the lip's side), lift solved so this kart lands gapPast past the far edge
  // the fill: a kart in the air at the lip (a Spring jump, or thrown off a crest at speed) leaps from where it is
  if (G.gaps && !on && (!k.air || (race.fill && !k.leap)) && !k.fall && !k.finished && k.speed > 0) {
    const gh = hits.find((h) => h.gap && h.on), ga = gh && gapAt(G, gh.r, gh.i), S = ga && G.ribbons[ga.r].samples;
    if (ga && wasR === ga.r && wasI <= ga.lip && Math.cos(wrap(k.heading - S[gh.i].h)) > 0) {
      k.speed = Math.max(k.speed, T.gapMin * race.cls);
      // aimed: the kart is thrown at a point gapPast past the far edge, at its own side offset (kept 2 m inside the edge),
      // and holds that heading in the air, so a kart that leaves the lip at an angle still lands on the far road
      const hw = S[ga.land].hw, p = pointOn(G.ribbons[ga.r], S[ga.land].d + (race.track.gapPast ?? 6), clamp(k.lat, -(hw - 2), hw - 2));
      const dx = p.x - k.x, dz = p.z - k.z, t = Math.hypot(dx, dz) / k.speed, land = Math.min(S[ga.land].y, p.s.y);
      k.heading = Math.atan2(dx, dz);
      k.vy = (p.s.y - k.y + 0.5 * T.gravity * t * t) / t; k.leap = { r: ga.r, land, h: k.heading };
      if (!k.air) k.airT = 0;
      k.air = true; k.landT = 0; k.spring = k.spring || k.pu === 'spring' ? 'leap' : null;
      if (sl.on) endSlide(race, k, false);
      emit(race, k, 'jump', { gap: true, r: ga.r });
    }
  }
  if (k.leap && !on && k.air && k.y < k.leap.land - T.catchDepth) { // short of the far road, or off its side: the net
    k.fall = { t: 0, y0: k.leap.land, r: k.r, net: true }; k.leap = null;
    emit(race, k, 'fall', { r: k.r });
  }
  // L1b: past an open edge with no other road under it the kart falls: it leaves the ground at once and there is no road to
  // land on until it is over one again
  if (G.open && !on && !k.fall && !k.leap && !k.finished) {
    k.fall = { t: 0, y0: k.spring ? race.track.heightAt(k.d, k.r) : k.y, r: k.r, net: !(at.open && !at.gap) }; // off an open shortcut edge, or the net (gap, no road)
    if (!k.air) k.air = true;
    k.spring = null;
    if (sl.on) endSlide(race, k, false);
    emit(race, k, 'fall', { r: k.r });
  }
  // height: on the ground the kart follows the road; where the road falls away faster than a throw, it flies
  const g = (k.fall || k.leap) && !on ? -Infinity : race.track.heightAt(k.d, k.r), Gr = T.gravity * (k.spring === 'soft' ? POWER.springGravity : 1);
  if (!k.air) {
    const thrown = k.y + k.vy * dt - 0.5 * Gr * dt * dt;
    k.landT = (k.landT || 0) + dt;
    if (k.speed > T.airMinSpeed && k.landT > T.airCooldown && g < thrown - T.airDrop) { k.air = true; k.airT = 0; k.y = thrown; k.vy -= Gr * dt; emit(race, k, 'jump'); if (sl.on) endSlide(race, k, false); }
    else { k.vy = (g - k.y) / dt; k.y = g; }
  } else {
    k.y += k.vy * dt - 0.5 * Gr * dt * dt; k.vy -= Gr * dt; k.airT += dt;
    if (k.y <= g) {
      k.y = g; k.vy = 0; k.air = false; k.landT = 0; k.fall = null; k.leap = null; emit(race, k, 'land');
      if (k.spring && k.airT >= POWER.springMinAir) { k.boost = Math.max(k.boost, POWER.springBoost); emit(race, k, 'boost', { secs: POWER.springBoost, spring: true }); }
      k.spring = null;
    }
  }
  if (k.fall && !on && k.air) { // the cloud catch: under the road it left, over the island floor
    const floor = race.track.floorAt ? race.track.floorAt(k.x, k.z) : -Infinity, lim = Math.max(k.fall.y0 - T.catchDepth, floor + T.catchAbove);
    if (k.y <= lim) { k.y = lim; k.vy = 0; k.speed = 0; k.px = 0; k.pz = 0; k.caught = true; k.fall.caughtAt = k.fall.t; emit(race, k, 'catch', { x: k.x, y: k.y, z: k.z }); return; }
  }
  // walls: the kart was pushed back above; here the hit takes speed and turns it, in the air as well (the ramp has
  // side walls)
  k.touch = false;
  if (w) {
    k.touch = true; k.px = 0; k.pz = 0;
    const wallH = G.ribbons[w.hit.r].samples[w.hit.i].h, side = w.side;
    const rel = wrap(k.heading - wallH);
    const into = -Math.sin(rel) * Math.sign(k.speed) * side; // > 0: moving towards this wall
    const impact = Math.abs(Math.sin(rel));
    if (into > 0) {
      const before = Math.abs(k.speed), W = race.track.wall;
      // a wall hit mid-slide pays the tier reached; a scored drift is lost (steering help's own is not), and a brush of the wall let go
      if (sl.on && !(W && impact <= W.heard)) endSlide(race, k, !race.track.drift || sl.auto);
      if (W) { // Block Kart's edge (wake.js): no bounce. The kart slides along it and its nose is turned to the road over a few tenths
        const to = wrap((Math.cos(rel) > W.back ? wallH + (k.help ? side * T.helpInward : 0) : wallH + Math.PI) - k.heading);
        if (k.speed > 0) k.heading = wrap(k.heading + clamp(to, -W.turnMax, W.turnMax) * Math.min(1, W.turn * dt));
        k.speed *= Math.max(0, 1 - (W.drag + W.square * impact) * dt);
        if (!(k.wallT > 0) && impact > W.heard) emit(race, k, 'wall', { impact, lost: 0 }); // once a touch, not every step of it
        k.wallT = W.quiet;
      } else if (k.help && k.speed > 0) {
        k.heading = wrap(wallH + side * T.helpInward);
        k.speed *= 1 - T.wallLossHelp * impact;
      } else if (impact > T.wallNoseIn && before < T.wallStopSpeed) {
        k.speed = 0; // a slow push nose-in: the kart stops against the blocks
      } else {
        k.heading = wrap(wallH - rel); // bounce off, mirrored about the road line
        k.speed *= 1 - T.wallLoss * impact;
      }
      if (!W && before - Math.abs(k.speed) > 0.5) emit(race, k, 'wall', { impact, lost: before - Math.abs(k.speed) });
    }
  }
  // laps: p crossing the line forwards counts, crossing it backwards takes one back (an open road has no line to wrap at)
  if (race.loop) {
    if (prevP > 0.75 && k.progress < 0.25) k.lap++;
    else if (prevP < 0.25 && k.progress > 0.75) k.lap--;
  }
  // the route record: a ribbon counts once the kart is on it and on no other at its level (not where two share a mouth)
  const alone = !on || on.level.every((h) => h.r === k.r || !h.on);
  if (k.lap >= 1 && k.lap <= race.laps) { const log = (k.routeLog[k.lap - 1] ||= []); if (alone && !log.includes(k.r)) log.push(k.r); }
  const home = race.loop ? k.lap > race.laps : !k.fall && k.progress * L >= race.finishAt - 1e-9;
  if (!k.finished && home) {
    k.finished = true; k.lap = race.laps; k.time = race.time;
    if (!race.loop) k.park = race.parked++; // where it will come to rest, by the order home
    emit(race, k, 'finish', { time: race.time });
  } else if (k.lap > (k.lastLap || 0)) { k.lastLap = k.lap; if (k.lap > 1) emit(race, k, 'lap', { lap: k.lap }); }
  if (k.finished) return;
  // stuck nose-in, and the wrong way: set back on the road where it last went the right way
  const gain = (race.loop ? (((k.progress - prevP + 0.5) % 1) + 1) % 1 - 0.5 : k.progress - prevP) * L;
  k.stuckT = k.touch && gain < T.stuckRate * dt ? k.stuckT + dt : 0;
  const wrong = Math.cos(wrap(k.heading - roadH)) < T.wrongCos;
  const was = k.wrongT;
  k.wrongT = wrong ? k.wrongT + dt : 0;
  if (was < T.wrongShow && k.wrongT >= T.wrongShow) emit(race, k, 'wrong-way');
  if (k.stuckT >= T.stuckSeconds - 1e-9 || k.wrongT >= (k.help ? T.wrongResetHelp : T.wrongReset) - 1e-9) { setBack(race, k); return; }
  if (!k.air && k.stuckT === 0 && k.wrongT === 0) k.crumb = { r: k.r, d: k.d, lap: k.lap };
}

// A kart home on an open road drives itself: on along the road to its own parking place in the run-off, three abreast and
// the first home furthest on, so none stops at the line in the way of those behind, and none reaches the road's end.
function park(race, k) {
  const T = race.T, dt = T.dt, L = race.ribbon.length, s = race.graph.ribbons[k.r].samples[k.hint];
  const spot = Math.max(race.finishAt + T.parkPast, L - T.parkEnd - T.parkRow * Math.floor(k.park / 3)), rem = spot - k.progress * L;
  if (rem <= 0.3) k.speed = 0;
  else {
    const want = Math.sqrt(2 * T.finishedDecel * rem); // the speed that stops on the spot
    if (k.speed > want) k.speed = Math.max(0, k.speed - Math.max(T.finishedDecel, (k.speed * k.speed) / (2 * rem)) * dt);
    else k.speed = Math.max(k.speed, Math.min(want, T.parkRoll));
  }
  if (k.air || k.leap) return;
  const side = Math.min(T.parkLat, s.hw - T.kartRadius - 0.3), lat = ((k.park % 3) - 1) * side;
  const to = s.h - Math.atan((lat - k.lat) / 10); // + lat is to the right, and turning right lowers the heading
  k.heading = wrap(k.heading + wrap(to - k.heading) * Math.min(1, 6 * dt));
}

// The item button: a press (not a held button) with a Bonk stored rolls it up the road from the kart's nose; with a
// power-up stored it starts that (power.js).
function useItem(race, k, press) {
  const fire = press && !k.itemLatch && k.item && !k.finished;
  k.itemLatch = !!press;
  if (!fire) return;
  if (k.item !== 'bonk') { firePower(race, k); return; }
  k.item = null;
  rollBall(race, k);
}
export function rollBall(race, k) {
  const T = race.T, from = raceDist(race, k);
  race.balls.push({ by: k.i, from, dist: from + T.ballStart, lat: k.lat, speed: T.ballShare * k.top, t: 0, run: 0, x: k.x, z: k.z, y: k.y, d: k.d,
    r: k.r, bd: k.d + T.ballStart, lap: k.lap, p0: k.progress }); // r: the thrower's ribbon; bd: metres along it on a branch
  emit(race, k, 'fire');
}

// A hit: the wobble. A third of the speed goes, a slide ends with nothing, a boost is gone, and 3 s of safety.
function hit(race, k, by) {
  const T = race.T;
  if (k.slide.on) endSlide(race, k, false);
  if (k.pu === 'zoom') endPower(race, k);
  k.boost = 0; k.speed *= 1 - T.wobbleLoss; k.wobble = T.wobbleTime; k.safe = T.safeTime;
  emit(race, k, 'hit', { by });
}

// Bonk balls roll along the road towards the nearest kart ahead of them in the race (only karts that were ahead of
// the thrower count, so from first place a ball rolls away and pops). Contact wobbles a kart that is not safe.
// L1a: a ball rolls along the ribbon its thrower was on (b.r): on the main loop it stays on it past every turn-off; on a
// branch it runs to the branch's end and rejoins the main loop there. It steers to its target's lateral only when the
// target is on its ribbon (else it holds to the centre line), and hits by distance, so it reaches a kart on the other
// route only where the two roads meet.
function stepBalls(race) {
  const T = race.T, dt = T.dt, G = race.graph, L = race.ribbon.length;
  race.balls = race.balls.filter((b) => {
    b.t += dt; b.run += b.speed * dt;
    if (b.r) { // on a branch: b.dist is its race distance from the lap fraction (p past the line counts a lap more)
      const a = ahead(G, b.r, b.bd, b.speed * dt), p = pAt(G, a.r, a.d);
      b.dist = (b.lap - 1 + (race.loop && p < b.p0 ? 1 : 0)) * L + p * L;
      if (a.r) b.bd = a.d; else b.r = 0; // rejoined: on the main loop from here, as any ball
    } else b.dist += b.speed * dt;
    const front = race.karts.filter((k) => k.i !== b.by && k.i !== b.under && !k.finished && k.safe <= 0 && raceDist(race, k) > b.from);
    let chase = null, gap = Infinity;
    for (const k of front) { const g = raceDist(race, k) - b.dist; if (g > -T.ballReach && g < gap) { gap = g; chase = k; } }
    const R = b.r ? G.ribbons[b.r] : race.ribbon, along = b.r ? b.bd : b.dist, hw = pointOn(R, along).s.hw - T.ballRadius;
    b.lat = clamp(b.lat + ((chase && chase.r === b.r ? chase.lat : 0) - b.lat) * (1 - Math.exp(-T.ballSteer * dt)), -hw, hw);
    const p = pointOn(R, along, b.lat);
    // L2 (design decision 11): a ball never rolls across on air; it pops where its road turns into a gap
    if (p.s.gap || (!race.loop && !b.r && along > L)) { emit(race, race.karts[b.by], 'pop', { x: b.x, z: b.z }); return false; } // or at an open road's end
    b.x = p.x; b.z = p.z; b.d = p.s.d; b.y = race.track.heightAt(b.d, b.r);
    const met = front.find((k) => Math.hypot(k.x - b.x, k.z - b.z) < T.ballReach && Math.abs(k.y - b.y) <= T.bumpHigh); // L2: a deck apart
    if (met && met.pu === 'shield') { emit(race, met, 'pop', { x: b.x, z: b.z }); return false; } // it bursts on the Shield
    if (met && hopsOver(race, met)) { b.under = met.i; emit(race, met, 'dodged', { x: b.x, z: b.z }); return true; } // it rolls on, under the hop
    if (met) { hit(race, met, b.by); return false; }
    if (b.run >= T.ballRange - 1e-9 || b.t >= T.ballLife - 1e-9) { emit(race, race.karts[b.by], 'pop', { x: b.x, z: b.z }); return false; }
    return true;
  });
}

// A kart driving through a pickup stores a Bonk. One holding a Bonk already leaves the pickup for the next kart.
function takePickups(race) {
  const T = race.T;
  for (const p of race.pickups) {
    if (p.away > 0) { p.away = Math.max(0, p.away - T.dt); continue; }
    const k = race.karts.find((q) => !q.finished && !q.item && Math.hypot(q.x - p.x, q.z - p.z) < T.pickupReach && Math.abs(q.y - p.y) <= T.bumpHigh); // L2: a deck apart
    if (k) { k.item = 'bonk'; p.away = T.pickupBack; emit(race, k, 'pickup'); }
  }
}

// A kart's velocity on the ground: along its heading, plus any shove.
const vel = (k) => ({ x: Math.sin(k.heading) * k.speed + k.px, z: Math.cos(k.heading) * k.speed + k.pz });
// Give a kart a change of velocity: the part along its heading changes its speed, the rest is a sideways shove.
function shove(k, dx, dz) {
  const fx = Math.sin(k.heading), fz = Math.cos(k.heading), along = dx * fx + dz * fz;
  k.speed += along; k.px += dx - along * fx; k.pz += dz - along * fz;
}
// Keep a kart moved by a bump inside the walls (its d and lap are found on its next step, as for any move).
function keepIn(race, k) {
  const G = race.graph, hits = query(G, k.x, k.z), on = ground(G, hits, k.y, k.r);
  if (on && on.hit.r === k.r) k.hint = on.hit.i;
  const w = pushIn(G, hits, k.x, k.z, k.y, race.T.kartRadius);
  if (w) { k.x += w.dx; k.z += w.dz; }
  const cap = capEnds(G, k.x, k.z, k.y, race.T.kartRadius);
  if (cap) { k.x += cap.dx; k.z += cap.dz; }
}

// How far a kart's oval reaches in the direction (nx, nz).
function reach(T, k, nx, nz) {
  const c = nx * Math.sin(k.heading) + nz * Math.cos(k.heading);
  return (T.bumpLong * T.bumpWide) / Math.sqrt(T.bumpWide ** 2 * c * c + T.bumpLong ** 2 * (1 - c * c));
}

const heavy = (k) => k.weight * (k.pu === 'shield' ? POWER.shieldWeight : 1); // a Shield barely moves
// Bumps: two karts whose ovals overlap are pushed apart, the lighter further; if they were closing, they swap momentum
// along the line between them (with a little bounce) and each loses a little speed, the lighter more.
function bumps(race) {
  const T = race.T, K = race.karts;
  for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) {
    const A = K[a], B = K[b];
    if (A.caught || B.caught) continue; // a kart held in a puff is out of the race for a moment
    if (A.leap || B.leap) continue; // L2: a leap's lift is solved for its speed at the lip; a bump in flight would land it short
    let nx = B.x - A.x, nz = B.z - A.z;
    const dist = Math.hypot(nx, nz);
    if (dist >= 2 * T.bumpLong || dist < 1e-6 || Math.abs(A.y - B.y) > T.bumpHigh) continue;
    nx /= dist; nz /= dist;
    const R = reach(T, A, nx, nz) + reach(T, B, nx, nz);
    if (dist >= R) continue;
    const wa = heavy(A), wb = heavy(B), sa = wb / (wa + wb), sb = 1 - sa, over = R - dist; // sa: A's share of the push
    A.x -= nx * over * sa; A.z -= nz * over * sa; B.x += nx * over * sb; B.z += nz * over * sb;
    keepIn(race, A); keepIn(race, B);
    const va = vel(A), vb = vel(B), close = (va.x - vb.x) * nx + (va.z - vb.z) * nz;
    if (close <= 0) continue;
    const j = ((1 + T.bumpGive) * close) / (1 / wa + 1 / wb);
    shove(A, (-j / wa) * nx, (-j / wa) * nz); shove(B, (j / wb) * nx, (j / wb) * nz);
    A.speed *= 1 - 2 * T.bumpLoss * sa; B.speed *= 1 - 2 * T.bumpLoss * sb;
    if (close > T.bumpMin) { A.squash = B.squash = T.squashTime; emit(race, A, 'bump', { other: B.i, close }); }
  }
}

// Slipstream, every kart (rivals too): in another kart's wake the charge fills; out of it, it drains twice as fast. A
// full charge is a short boost. A kart in the air, wobbling or finished is out of any wake.
export function inWake(race, k) {
  const T = race.T, min = T.slipMinSpeed * race.cls;
  if (k.air || k.finished || k.wobble > 0 || k.speed <= min) return false;
  const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
  return race.karts.some((o) => {
    if (o === k || o.speed <= min) return false;
    const dx = o.x - k.x, dz = o.z - k.z, along = dx * sh + dz * ch;
    return along >= 2 * T.kartRadius && along <= T.slipRange && Math.abs(dx * ch - dz * sh) <= T.slipLat
      && Math.abs(o.y - k.y) <= T.slipDy && Math.abs(wrap(o.heading - k.heading)) <= T.slipAngle;
  });
}
function wakes(race) {
  const T = race.T;
  const behind = race.karts.map((k) => inWake(race, k)); // every kart judged before any boost is paid
  race.karts.forEach((k, n) => {
    k.inWake = behind[n];
    k.wake = behind[n] ? k.wake + T.dt : Math.max(0, k.wake - T.dt * T.slipFade);
    if (k.wake >= T.slipCharge - 1e-9) {
      k.wake = 0; k.boost = Math.max(k.boost, T.slipBoost);
      emit(race, k, 'slip');
    }
  });
}

// Places: finished karts by their time, then everyone else by how far into the race they are.
function placeKarts(race) {
  const by = (a, b) => (a.finished || b.finished ? (a.finished && b.finished ? a.time - b.time : a.finished ? -1 : 1) : raceDist(race, b) - raceDist(race, a));
  [...race.karts].sort(by).forEach((k, n) => { k.place = n + 1; });
}
