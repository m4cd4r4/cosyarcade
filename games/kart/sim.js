// Block Kart - race simulation (no DOM, no rendering). Arcade kinematics:
// own velocity/steering plus a ground lookup against the track samples.
// Every gameplay number lives here, so retuning never means hunting through logic.
export const TUNING = {
  laps: 3,
  gravity: 30,
  topSpeed: 25,
  kartRadius: 1.15,
  // speed
  boostMul: 1.55, coinMul: 1.18,
  brake: 38, accel: 15, boostAccel: 40, overspeedDecel: 14, coastDecel: 7,
  hitSlowSpeed: 6, hitSlowRamp: 40,     // after a bonk: speed cap 6 + (1 - hitCD) * 40 while hitCD > 0.6
  // steering
  steerRate: 2.05, steerAirShare: 0.4, steerLowSpeedBase: 0.3, steerLowSpeedRange: 9, steerHighSpeedLoss: 0.28,
  // hop and jump
  hopVy: 9.5, hopCooldown: 0.35,
  gapMinSpeed: 18, gapAirMul: 1.3, gapVyMin: 7, gapVyMax: 15, gapEdgeSlack: 1.5,
  fallDepth: 7, fallSeconds: 0.85, respawnSpeed: 8,
  // walls and assists (a kart that never steers still finishes)
  wallMargin: 1.0, wallDrag: 1.4, wallTurn: 4, wallTurnMax: 0.5,
  airHeadingAssist: 3.2,                // per second, nose eases to the road line while airborne
  approachLook: 20, approachHeadingAssist: 3.2, approachPull: 1.6, // samples before a ramp / per second
  // computer drivers (round 2: seven of them, spread so the pack has a front, a middle and a back)
  aiSkill: [0.89, 0.92, 0.85, 0.94, 0.81, 0.87, 0.83], // Quokka, Toad, Kooka, Emu, Goanna, Magpie, Bee
  // boost bar (round 2): full at the start of every lap, each coin tops it up, hold Up (Shift with Auto go off) to spend it
  barSeconds: 3,                        // a full bar is this many seconds of boost
  barCoin: 0.15,                        // each coin adds this share of a full bar (capped at full)
  barMul: 1.55, barAccel: 40,           // speed while spending it: the boost pad's boostMul and boostAccel
  aiBarStraight: 0.3, aiBarLook: 20, aiBarLead: 30, // computer karts spend it on a straight (turn over 20 samples), never when this many m ahead of the player
  doubleTap: 0.35,                      // a second Jump press within this many seconds fires the held power-up
  aiSteerGain: 2.4, aiLookBase: 5, aiLookSpeed: 0.3, aiLaneWobble: 2.0, aiLaneMaxShare: 0.55,
  aiCurveSlow: 0.3, aiCurveGain: 0.45,
  aiMistakeCap: 0.55, aiMistakeSeconds: 0.7, aiMistakeSwerve: 0.35, aiHopChance: 0.6,
  // rubber band: metres gap before it starts, divisor, max slow-down, max speed-up
  rubberStart: 20, rubberSpan: 380, rubberSlowMax: 0.22, rubberFastMax: 0.2, rubberAfterFinish: 0.95,
  // power-up bubbles (wave K1): Spring, Shield, Zoom, Magnet, Puddle
  bubbleRespawn: 7, bubbleReroll: 4, bubbleLock: 50, // round 2: a bubble shows its power-up; re-rolled every 4 s while the player is 50 m+ away
  bubbleRadius: 3.4, bubbleDy: 2.6,   // pickup radius m, height window m (float height: HOVER in track.js); bubbleRespawn = seconds to come back
  // hold and fire (K1b): a bubble stores one power-up, the big button fires it. Computer karts fire on a simple rule.
  aiHoldMin: 0.9, aiHoldMax: 3.2, aiHoldCap: 7,         // seconds a computer kart waits before it may fire, and the longest it holds
  aiZoomStraight: 0.3, aiPuddleBehind: 16, aiPuddleLat: 6, aiShieldNear: 7, aiSpringLook: 26, // zoom on a straight (turn angle over 40 m: the loops are all gentle bends), puddle when a kart is this close behind, spring before a ramp (samples)
  // coins (K1b): a wide pickup so a child's wobbly line still gets them
  coinRadius: 3.6, coinDy: 3, coinKartY: 0.8, coinPullRadius: 8, coinPullSpeed: 26,
  puTime: { spring: 5, shield: 6, zoom: 3, magnet: 5, puddle: 1.4 },      // seconds each runs (Puddle: only how long its icon shows)
  springHopMul: 1.45, springJumpMul: 1.25, springGravMul: 0.7,            // floaty: bigger launch, softer gravity
  springLandBoost: 0.8, springLandMinAir: 0.35,                           // small boost after a real jump (s of boost, s of air needed)
  shieldSpeedMul: 1.08, shieldNudgeRadius: 3.4, shieldNudgeSpeed: 5,      // shield pushes a rival aside at m/s, never a hit
  zoomMul: 1.8, zoomAccel: 60,                                            // boost pad is boostMul 1.55 for 1.5 s
  magnetRadius: 15, magnetDy: 6, magnetSpeed: 48,                         // coins this close fly to the kart
  puddleDrop: 3.4, puddleRadius: 2.6, puddleLife: 14, puddleMax: 8,       // dropped this far behind
  puddleSlowT: 1.0, puddleSlowMul: 0.5, puddleHitSpeedMul: 0.8,           // a rival driving through: speed cap x0.5 for 1 s
  puddleDy: 1.5, bubbleKartY: 1, magnetKartY: 0.8, shieldNudgeDy: 1.6,    // height windows / kart centre offsets, metres
  // weights for the random pick: back of the pack leans to Zoom, the leader to Magnet; nobody behind = no Puddle
  puWeight: { spring: 1, shield: 1, zoomBase: 0.6, zoomBack: 2.4, magnetBase: 0.4, magnetFront: 1.8, puddleBase: 0.3, puddleFront: 1.2, puddleLast: 0.05 },
  // round 3 (2026-11-18): the speed picker scales every kart's top speed and acceleration, the player's and the computer karts'
  speedClass: { slow: 0.8, fast: 1, super: 1.2 },                         // menu: Slow / Fast (today's speeds, the default) / Super fast
  // slipstream: close behind another kart, roughly straight behind, both going the same way, for slipCharge s = a short boost
  slipRange: 12, slipLat: 3, slipAngle: 0.5, slipDy: 1.6, slipMinSpeed: 10, // m ahead (from 2 kart radii), m to the side, rad of heading, m of height, m/s (both karts, x the speed class)
  slipCharge: 2, slipFade: 2, slipBoost: 1.2,                             // s to charge, charge lost per s out of the wake, boost s at the boost pad's speed
  // rocket start: a go press from rocketEarly s before Go to rocketLate s after it; any earlier press is a normal start, never a stall
  rocketEarly: 0.3, rocketLate: 0.4, rocketBoost: 1.0,
  // Trophy race: points for 1st..8th after each of the three races
  cupPoints: [10, 8, 6, 5, 4, 3, 2, 1],
};
export const SPEEDS = ['slow', 'fast', 'super'];
// Rocket start window (round 3). rel = seconds from Go, negative before it.
export const rocketWindow = (rel) => rel >= -TUNING.rocketEarly && rel <= TUNING.rocketLate;
export const POWERUPS = ['spring', 'shield', 'zoom', 'magnet', 'puddle'];
export const POWERUP_NAMES = { spring: 'Spring', shield: 'Shield', zoom: 'Zoom', magnet: 'Magnet', puddle: 'Puddle' };

// Pick weights for a kart in `place` of `n`. canCoin false (a computer kart: coins are the player's) = no Magnet.
export function puWeights(place, n, canCoin = true) {
  const W = TUNING.puWeight;
  const back = n > 1 ? (place - 1) / (n - 1) : 0.5; // 0 leader .. 1 last
  return {
    spring: W.spring,
    shield: W.shield,
    zoom: W.zoomBase + W.zoomBack * back,
    magnet: canCoin ? W.magnetBase + W.magnetFront * (1 - back) : 0,
    puddle: place >= n && n > 1 ? W.puddleLast : W.puddleBase + W.puddleFront * (1 - back),
  };
}
// r in [0,1): walk the weights.
export function pickPowerup(w, r) {
  let total = 0;
  for (const p of POWERUPS) total += w[p];
  let x = r * total;
  for (const p of POWERUPS) { x -= w[p]; if (x < 0 && w[p] > 0) return p; }
  return POWERUPS.find((p) => w[p] > 0);
}
export const LAPS = TUNING.laps;
const G = TUNING.gravity;
const TOP = TUNING.topSpeed;
const KART_R = TUNING.kartRadius;

const wrapN = (i, n) => ((i % n) + n) % n;
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const KART_COLORS = [
  { name: 'Red', hex: '#ff3b3b' },
  { name: 'Blue', hex: '#2f7bff' },
  { name: 'Green', hex: '#2ecc40' },
  { name: 'Yellow', hex: '#ffd21f' },
  { name: 'Purple', hex: '#a35bff' },
  { name: 'Orange', hex: '#ff8a1f' },
];
// Rivals only (round 2: seven computer karts need seven colours besides the player's): never a swatch on the menu.
export const RIVAL_EXTRA_COLORS = ['#ff6ec7', '#14c7ff'];

const AI_NAMES = [
  { name: 'Quokka', critter: 'quokka', skill: TUNING.aiSkill[0], lane: -4 },
  { name: 'Toad', critter: 'cane-toad', skill: TUNING.aiSkill[1], lane: 4 },
  { name: 'Kooka', critter: 'kookaburra', skill: TUNING.aiSkill[2], lane: 0 },
  { name: 'Emu', critter: 'emu', skill: TUNING.aiSkill[3], lane: -2 },
  { name: 'Goanna', critter: 'goanna', skill: TUNING.aiSkill[4], lane: 2 },
  { name: 'Magpie', critter: 'magpie', skill: TUNING.aiSkill[5], lane: -5 },
  { name: 'Bee', critter: 'bee', skill: TUNING.aiSkill[6], lane: 5 },
];
// Starting grid: [kart id, lateral m, metres behind the line]. The player starts mid-pack in the middle of row 2 with the
// lane behind it clear, so no kart sits between the chase camera and the player at the start.
export const GRID = [[0, -3.5, 8], [1, 3.5, 8], [3, -6.5, 17], [2, 0, 17], [4, 6.5, 17], [5, -6.5, 26], [6, 6.5, 26], [7, 0, 36]];

// Double tap (round 2): call press(t) on every Jump press; true when it is the second press within TUNING.doubleTap s.
// A third quick press starts a new pair (it never fires twice in a row).
export function makeDoubleTap(win = TUNING.doubleTap) {
  let last = -1e9;
  return {
    press(t) { if (t - last <= win) { last = -1e9; return true; } last = t; return false; },
    reset() { last = -1e9; },
  };
}

// Boost bar (round 2), pure helpers the races share. k.bar is 0..1 of a full bar.
export function barRefill(k) { if (k.lap > k.barLap) { k.bar = 1; k.barLap = k.lap; } }
export function barCoin(k) { k.bar = Math.min(1, k.bar + TUNING.barCoin); }
// Spend for one step when asked and there is some left. Returns true while boosting.
export function barSpend(k, dt, want) {
  k.barOn = !!want && k.bar > 0 && !k.falling && !k.finished;
  if (k.barOn) k.bar = Math.max(0, k.bar - dt / TUNING.barSeconds);
  return k.barOn;
}

export class Race {
  constructor(track, playerColor, opts = {}) {
    this.T = track;
    this.rng = opts.rng || Math.random; // tests pass a seeded one
    this.speedName = TUNING.speedClass[opts.speed] ? opts.speed : 'fast'; // round 3: the menu's speed picker
    this.speedMul = TUNING.speedClass[this.speedName];
    this.puddles = [];
    this.bubbles = (track.bubbles || []).map((b) => ({ ...b, ready: true, respawnT: 0, age: 0, pu: null, rollT: 0 }));
    // round 2: each bubble shows the power-up it holds (rolled for the player, so the rubber band still leans), on its own
    // random stream so the karts' route choices stay the same as before
    this.bubRng = opts.bubRng || ((seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; })(99);
    this.clock = 0;
    this.time = 0;
    this.state = 'countdown'; // countdown | racing
    this.events = [];
    this.order = [];
    const pool = [...KART_COLORS.map((c) => c.hex).filter((h) => h !== playerColor), ...RIVAL_EXTRA_COLORS];
    const mk = (id, name, color, critter, isPlayer, skill, lane) => ({
      id, name, color, critter, isPlayer, skill, lane,
      x: 0, y: 0, z: 0, heading: 0, speed: 0, vy: 0, grounded: true,
      boostT: 0, coinT: 0, hitCD: 0, hopCD: 0, spin: 0, fallT: 0, falling: false,
      idx: 0, idxF: 0, prog: 0, cp: 0, cpProg: 0, finished: false, finishT: 0, auto: !isPlayer,
      steerVis: 0, shadowY: null, phase: Math.random() * 6, mistakeT: 0, nextMistake: 5 + Math.random() * 8,
      lastHopSp: -1, cap: 1, place: 1, lap: 1, coins: 0, onRoad: true,
      pu: null, puT: 0, puAge: 0, hold: null, holdT: 0, holdWait: 0, slowT: 0, airT: 0, got:{ spring: 0, shield: 0, zoom: 0, magnet: 0, puddle: 0 },
      bar: 1, barLap: 1, barOn: false, slipT: 0, slipOn: false, rocket: false,
    });
    // kart 2 is the player (GRID puts it on row 2); the seven rivals take the other ids in AI_NAMES order
    this.karts = [];
    let a = 0;
    for (let id = 0; id < AI_NAMES.length + 1; id++) {
      if (id === 2) { this.karts.push(mk(2, 'You', playerColor, null, true, 1, 0)); continue; }
      const A = AI_NAMES[a];
      this.karts.push(mk(id, A.name, pool[a], A.critter, false, A.skill, A.lane));
      a++;
    }
    this.player = this.karts[2];
    this.spinners = track.spinners.map((s) => ({ ...s, ang: 0, cx: track.s.cx[s.i], cy: track.s.h[s.i], cz: track.s.cz[s.i], L: track.s.hw[s.i] * 0.95 }));
    this.coins = track.coins.map((c) => ({ ...c, home: { x: c.x, y: c.y, z: c.z }, got: false }));
    this.reset();
  }

  reset() {
    const T = this.T, S = T.s, N = T.N;
    this.time = 0; this.state = 'countdown'; this.order = []; this.events = [];
    this.coins.forEach((c) => { c.got = false; c.x = c.home.x; c.y = c.home.y; c.z = c.home.z; });
    this.bubbles.forEach((b) => { b.ready = true; b.respawnT = 0; b.age = 0; b.pu = null; b.rollT = 0; });
    this.puddles.length = 0;
    for (const [ki, lat, back] of GRID) {
      const k = this.karts[ki];
      const i = wrapN(-Math.round(back / T.ds), N);
      k.x = S.cx[i] + S.rx[i] * lat; k.z = S.cz[i] + S.rz[i] * lat; k.y = S.h[i];
      k.heading = Math.atan2(S.tx[i], S.tz[i]);
      k.speed = 0; k.vy = 0; k.grounded = true; k.falling = false; k.fallT = 0;
      k.boostT = 0; k.coinT = 0; k.hitCD = 0; k.spin = 0; k.hopCD = 0; k.mistakeT = 0;
      k.idx = i; k.idxF = i; k.prog = -Math.round(back / T.ds); k.cp = 0; k.cpProg = 0;
      k.finished = false; k.finishT = 0; k.auto = !k.isPlayer; k.coins = 0; k.lap = 1; k.cap = 1;
      k.nextMistake = 5 + Math.random() * 8; k.lastHopSp = -1;
      k.pu = null; k.puT = 0; k.puAge = 0; k.hold = null; k.holdT = 0; k.holdWait = 0; k.slowT = 0; k.airT = 0;
      k.bar = 1; k.barLap = 1; k.barOn = false; k.slipT = 0; k.slipOn = false; k.rocket = false;
      for (const p of POWERUPS) k.got[p] = 0;
    }
    for (const b of this.bubbles) this.rollBubble(b, 0); // shown from the countdown on
  }

  go() { this.state = 'racing'; this.time = 0; }

  // ---- ground lookup ------------------------------------------------------
  surf(k, x, z) {
    const T = this.T, S = T.s, N = T.N;
    let best = k.idx, bd = 1e12;
    for (let o = -22; o <= 22; o++) {
      const i = wrapN(k.idx + o, N);
      const dx = x - S.cx[i], dz = z - S.cz[i];
      const d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = i; }
    }
    const i = best;
    const dx = x - S.cx[i], dz = z - S.cz[i];
    const s = dx * S.tx[i] + dz * S.tz[i];
    const lat = dx * S.rx[i] + dz * S.rz[i];
    const f = clamp(s / T.ds, -1, 1);
    const j = wrapN(i + (f >= 0 ? 1 : -1), N);
    let y = S.h[i];
    if (S.solid[j] || !S.solid[i]) y = S.h[i] + (S.h[j] - S.h[i]) * Math.abs(f);
    const on = !!S.solid[i] && Math.abs(lat) <= S.hw[i] + 0.25;
    return { i, idxF: i + f, lat, y, base: S.h[i], on };
  }

  // ---- AI -----------------------------------------------------------------
  aiInput(k, dt) {
    const T = this.T, S = T.s, N = T.N;
    const look = Math.floor(TUNING.aiLookBase + k.speed * TUNING.aiLookSpeed);
    const ti = wrapN(k.idx + look, N);
    let lane = k.lane + Math.sin(this.clock * 0.6 + k.phase) * TUNING.aiLaneWobble;
    const maxL = S.hw[ti] * TUNING.aiLaneMaxShare;
    lane = clamp(lane, -maxL, maxL);
    if (S.bridge[ti] || S.ramp[ti] || S.gapLen[ti] > 0 || S.landing[ti]) lane = 0;
    for (let o = 0; o < look + 4; o++) { const j = wrapN(k.idx + o, N); if (S.ramp[j] || S.gapLen[j] > 0) lane = 0; }
    const tx = S.cx[ti] + S.rx[ti] * lane, tz = S.cz[ti] + S.rz[ti] * lane;
    const want = Math.atan2(tx - k.x, tz - k.z);
    let diff = wrapA(want - k.heading);
    if (k.mistakeT > 0) diff += Math.sin(this.clock * 9 + k.phase) * TUNING.aiMistakeSwerve;
    const steer = clamp(-diff * TUNING.aiSteerGain, -1, 1);
    // corner slow-down
    const t2 = wrapN(k.idx + look * 2, N);
    const kappa = Math.abs(wrapA(Math.atan2(S.tx[t2], S.tz[t2]) - Math.atan2(S.tx[k.idx], S.tz[k.idx])));
    const curve = 1 - Math.min(TUNING.aiCurveSlow, kappa * TUNING.aiCurveGain);
    // rubber band against the player
    const d = (k.prog - this.player.prog) * T.ds;
    let rub = 1;
    if (d > TUNING.rubberStart) rub = 1 - Math.min(TUNING.rubberSlowMax, (d - TUNING.rubberStart) / TUNING.rubberSpan);
    else if (d < -TUNING.rubberStart) rub = 1 + Math.min(TUNING.rubberFastMax, (-d - TUNING.rubberStart) / TUNING.rubberSpan);
    if (this.player.finished) rub = Math.max(rub, TUNING.rubberAfterFinish);
    k.mistakeT = Math.max(0, k.mistakeT - dt);
    k.nextMistake -= dt;
    if (k.nextMistake <= 0) { k.mistakeT = TUNING.aiMistakeSeconds; k.nextMistake = 7 + Math.random() * 9; }
    k.cap = k.skill * rub * curve * (k.mistakeT > 0 ? TUNING.aiMistakeCap : 1);
    // hop spinners (sometimes)
    let hop = false;
    for (let si = 0; si < this.spinners.length; si++) {
      const sp = this.spinners[si];
      const ahead = wrapN(sp.i - k.idx, N);
      if (ahead >= 4 && ahead <= 6 && k.lastHopSp !== si) {
        k.lastHopSp = si;
        if (Math.random() < TUNING.aiHopChance) hop = true;
      }
      if (ahead > 20 && ahead < N / 2 && k.lastHopSp === si) k.lastHopSp = -1;
    }
    // boost bar: spend it on a straight with no ramp or gap ahead, unless well ahead of the player (invisible rubber band)
    let boost = false;
    if (k.bar > 0 && d < TUNING.aiBarLead && k.mistakeT <= 0) {
      const tb = wrapN(k.idx + TUNING.aiBarLook, N);
      const turn = Math.abs(wrapA(Math.atan2(S.tx[tb], S.tz[tb]) - Math.atan2(S.tx[k.idx], S.tz[k.idx])));
      boost = turn < TUNING.aiBarStraight;
      for (let o = 0; boost && o <= 30; o++) { const j = wrapN(k.idx + o, N); if (S.ramp[j] || S.gapLen[j] > 0 || S.bridge[j]) boost = false; }
    }
    return { steer, thr: 1, brake: 0, hop, boost };
  }

  // ---- main step ----------------------------------------------------------
  update(dt, playerInput) {
    dt = Math.min(dt, 0.05);
    this.clock += dt;
    for (const sp of this.spinners) sp.ang = this.clock * sp.speed + sp.phase;
    if (this.state !== 'racing') return;
    this.time += dt;
    for (const b of this.bubbles) {
      b.age += dt;
      if (!b.ready) { b.respawnT -= dt; if (b.respawnT <= 0) { b.ready = true; b.age = 0; b.pu = null; } }
      if (b.ready) this.rollBubble(b, dt);
    }
    for (let i = this.puddles.length - 1; i >= 0; i--) { const p = this.puddles[i]; p.life -= dt; if (p.life <= 0) this.puddles.splice(i, 1); }
    for (const k of this.karts) {
      let inp;
      if (k.auto) { inp = this.aiInput(k, dt); this.aiUse(k, dt); }
      else {
        inp = playerInput;
        if (inp.fire && k.hold && !k.falling) this.fire(k); // the big button
      }
      this.stepKart(k, dt, inp);
      this.slipStep(k, dt);
    }
    this.collide(dt);
    this.rank();
  }

  // Speed for one step: throttle, brake, boost pads, Zoom, the boost bar, coins, Shield, puddles. Both races share it.
  speedStep(k, dt, inp) {
    const zoom = k.pu === 'zoom', shield = k.pu === 'shield';
    const bar = barSpend(k, dt, inp.boost && (inp.thr > 0 || k.speed > 1) && !inp.brake);
    const base = k.isPlayer && !k.auto ? 1 : k.cap;
    const fastMul = Math.max(k.boostT > 0 ? TUNING.boostMul : 1, bar ? TUNING.barMul : 1, zoom ? TUNING.zoomMul : 1);
    const cap = TOP * this.speedMul * fastMul * (k.coinT > 0 ? TUNING.coinMul : 1) * (shield ? TUNING.shieldSpeedMul : 1) * (k.slowT > 0 ? TUNING.puddleSlowMul : 1) * base;
    if (inp.brake) k.speed = Math.max(0, k.speed - TUNING.brake * dt);
    else if (inp.thr > 0) {
      if (k.speed < cap) k.speed = Math.min(cap, k.speed + (zoom ? TUNING.zoomAccel : k.boostT > 0 ? TUNING.boostAccel : bar ? TUNING.barAccel : TUNING.accel) * this.speedMul * dt);
      else k.speed = Math.max(cap, k.speed - TUNING.overspeedDecel * dt);
    } else k.speed = Math.max(0, k.speed - TUNING.coastDecel * dt);
  }

  stepKart(k, dt, inp) {
    const T = this.T, S = T.s, N = T.N;
    if (k.falling) {
      k.vy -= G * dt; k.y += k.vy * dt; k.fallT -= dt;
      if (k.fallT <= 0) this.respawn(k);
      return;
    }
    k.boostT = Math.max(0, k.boostT - dt);
    k.coinT = Math.max(0, k.coinT - dt);
    k.slowT = Math.max(0, k.slowT - dt);
    if (k.pu) {
      k.puAge += dt; k.puT -= dt;
      if (k.puT <= 0) { this.events.push({ t: 'puEnd', k, pu: k.pu }); k.pu = null; k.puT = 0; }
    }
    const spring = k.pu === 'spring', shield = k.pu === 'shield', zoom = k.pu === 'zoom';
    k.hitCD = Math.max(0, k.hitCD - dt);
    k.hopCD = Math.max(0, k.hopCD - dt);
    if (k.spin > 0) k.spin = Math.max(0, k.spin - dt * 1.6);

    // speed
    this.speedStep(k, dt, inp);
    if (k.hitCD > 0.6) k.speed = Math.min(k.speed, TUNING.hitSlowSpeed + (1 - k.hitCD) * TUNING.hitSlowRamp);

    // steering
    const sr = (k.grounded ? 1 : TUNING.steerAirShare) * TUNING.steerRate * Math.min(1, TUNING.steerLowSpeedBase + k.speed / TUNING.steerLowSpeedRange) * (1 - TUNING.steerHighSpeedLoss * Math.min(1, k.speed / TOP));
    k.heading -= inp.steer * sr * dt;
    k.steerVis += (inp.steer - k.steerVis) * Math.min(1, dt * 8);
    k.x += Math.sin(k.heading) * k.speed * dt;
    k.z += Math.cos(k.heading) * k.speed * dt;

    // hop
    if (inp.hop && k.grounded && k.hopCD <= 0) {
      k.vy = TUNING.hopVy * (spring ? TUNING.springHopMul : 1); k.grounded = false; k.hopCD = TUNING.hopCooldown; this.events.push({ t: 'hop', k });
    }

    const prevY = k.y;
    const q = this.surf(k, k.x, k.z);
    k.shadowY = q.on ? q.y : null;
    if (k.grounded) {
      if (q.on) {
        k.y = q.y; k.vy = 0;
      } else if (S.gapLen[q.i] > 0 && Math.abs(q.lat) <= S.hw[q.i] + TUNING.gapEdgeSlack) {
        k.speed = Math.max(k.speed, TUNING.gapMinSpeed);
        const air = (S.gapLen[q.i] / k.speed) * TUNING.gapAirMul;
        k.vy = clamp(G * air * 0.5, TUNING.gapVyMin, TUNING.gapVyMax) * (spring ? TUNING.springJumpMul : 1);
        k.grounded = false;
        this.events.push({ t: 'jump', k });
      } else {
        k.grounded = false; k.vy = Math.min(k.vy, 0);
      }
    }
    if (!k.grounded) {
      // Heading assist in the air: steer the nose along the road so a jump lands on it.
      const th = Math.atan2(S.tx[q.i], S.tz[q.i]);
      k.heading += wrapA(th - k.heading) * Math.min(1, TUNING.airHeadingAssist * dt);
      k.vy -= G * (spring ? TUNING.springGravMul : 1) * dt;
      k.y += k.vy * dt;
      k.airT += dt;
      if (q.on && k.vy <= 0 && k.y <= q.y && prevY >= q.y - 1.3) {
        k.y = q.y; k.vy = 0; k.grounded = true;
        if (spring && k.airT >= TUNING.springLandMinAir) k.boostT = Math.max(k.boostT, TUNING.springLandBoost);
        this.events.push({ t: 'land', k });
      }
    }
    if (k.grounded) k.airT = 0;
    k.onRoad = q.on;

    // Jump approach assist: from 20 samples before a ramp until the gap, ease the nose
    // and the kart towards the road line, so a kart that never steers still clears the jump.
    if (k.grounded && q.on) {
      let near = false;
      for (let o = 0; o <= TUNING.approachLook; o++) { const j = wrapN(q.i + o, N); if (S.ramp[j] || S.gapLen[j] > 0) { near = true; break; } }
      if (near || S.ramp[q.i]) {
        const th = Math.atan2(S.tx[q.i], S.tz[q.i]);
        k.heading += wrapA(th - k.heading) * Math.min(1, TUNING.approachHeadingAssist * dt);
        const pull = Math.min(1, TUNING.approachPull * dt) * q.lat;
        k.x -= S.rx[q.i] * pull; k.z -= S.rz[q.i] * pull;
      }
    }

    // walls: slide along the edge (bridges too, so a sloppy steerer is never dropped)
    if (T.walls && k.grounded && q.on) {
      const lim = S.hw[q.i] - TUNING.wallMargin;
      if (Math.abs(q.lat) > lim) {
        const ex = Math.abs(q.lat) - lim, sg = Math.sign(q.lat);
        k.x -= S.rx[q.i] * sg * ex; k.z -= S.rz[q.i] * sg * ex;
        k.speed *= 1 - TUNING.wallDrag * dt;
        const th = Math.atan2(S.tx[q.i], S.tz[q.i]);
        k.heading += clamp(wrapA(th - k.heading), -TUNING.wallTurnMax, TUNING.wallTurnMax) * Math.min(1, TUNING.wallTurn * dt);
      }
    }

    // progress
    let dI = q.idxF - k.idxF;
    if (dI > N / 2) dI -= N; else if (dI < -N / 2) dI += N;
    k.prog += dI; k.idxF = q.idxF; k.idx = q.i;
    k.lap = clamp(Math.floor(k.prog / N) + 1, 1, LAPS);
    barRefill(k); // a new lap: the boost bar is full again

    // checkpoints (grounded, on road)
    if (k.grounded && q.on) {
      const pm = wrapN(k.prog, N);
      for (const c of T.cps) {
        if (pm >= c && pm < c + 8 && k.cp !== c) {
          k.cp = c; k.cpProg = Math.floor(k.prog - pm) + c;
          if (k.isPlayer) this.events.push({ t: 'cp', k });
        }
      }
    }

    // boost pads
    if (k.grounded) {
      for (const p of T.pads) {
        const di = Math.abs(wrapN(q.i - p.i + N / 2, N) - N / 2);
        if (di <= 3 && Math.abs(q.lat - p.lane) < p.hw) {
          if (k.boostT < 0.3) this.events.push({ t: 'boost', k });
          k.boostT = 1.5;
        }
      }
    }

    // puddles: a mild 1 s slow-down; the dropper and a Shield drive through
    if (k.grounded && k.slowT <= 0 && !shield) {
      const r2 = TUNING.puddleRadius * TUNING.puddleRadius;
      for (const p of this.puddles) {
        if (p.owner === k.id) continue;
        const dx = k.x - p.x, dz = k.z - p.z;
        if (dx * dx + dz * dz < r2 && Math.abs(k.y - p.y) < TUNING.puddleDy) {
          k.slowT = TUNING.puddleSlowT; k.speed *= TUNING.puddleHitSpeedMul;
          this.events.push({ t: 'splash', k, p });
          break;
        }
      }
    }

    // power-up bubbles: drive through one and it is stored (one at a time). Holding one already: the bubble is left alone
    if (!k.falling && !k.hold) {
      const r2 = TUNING.bubbleRadius * TUNING.bubbleRadius;
      for (const b of this.bubbles) {
        if (!b.ready) continue;
        const dx = b.x - k.x, dz = b.z - k.z;
        if (dx * dx + dz * dz < r2 && Math.abs(b.y - (k.y + TUNING.bubbleKartY)) < TUNING.bubbleDy) {
          b.ready = false; b.respawnT = TUNING.bubbleRespawn;
          this.store(k, this.bubbleGives(k, b), b);
          break;
        }
      }
    }

    // Magnet: coins close by fly to the kart (the player's coins only)
    // K1b: with no Magnet, coins still slide towards the kart from a short way off (coinPullRadius), so a wobbly line gets them
    if (k.isPlayer && !k.finished && (k.pu === 'magnet' || TUNING.coinPullRadius > 0)) {
      const mg = k.pu === 'magnet';
      const R = mg ? TUNING.magnetRadius : TUNING.coinPullRadius, step = (mg ? TUNING.magnetSpeed : TUNING.coinPullSpeed) * dt;
      for (const c of this.coins) {
        if (c.got) continue;
        const dx = k.x - c.x, dz = k.z - c.z, dy = k.y + TUNING.magnetKartY - c.y;
        const d = Math.hypot(dx, dz, dy);
        if (d < R && Math.abs(dy) < TUNING.magnetDy && d > 0.01) {
          const m = Math.min(1, step / d);
          c.x += dx * m; c.y += dy * m; c.z += dz * m;
        }
      }
    }

    // spinners (a Shield goes through)
    if (k.hitCD <= 0 && !shield) {
      for (const sp of this.spinners) {
        const rx = k.x - sp.cx, rz = k.z - sp.cz;
        if (rx * rx + rz * rz > (sp.L + 2) * (sp.L + 2)) continue;
        const dx = Math.cos(sp.ang), dz = Math.sin(sp.ang);
        const along = rx * dx + rz * dz, perp = -rx * dz + rz * dx;
        if (Math.abs(perp) < 1.5 && Math.abs(along) < sp.L && k.y - sp.cy < 1.25) {
          k.hitCD = 1.0; k.spin = 1; k.speed = Math.min(k.speed, 5); k.vy = 6.5; k.grounded = false;
          const sg = perp >= 0 ? 1 : -1;
          k.x += -dz * sg * 1.2; k.z += dx * sg * 1.2;
          this.events.push({ t: 'bonk', k });
        }
      }
    }

    // coins (player only)
    if (k.isPlayer) {
      for (const c of this.coins) {
        if (c.got) continue;
        const dx = c.x - k.x, dz = c.z - k.z, dy = c.y - k.y - TUNING.coinKartY;
        if (dx * dx + dz * dz < TUNING.coinRadius * TUNING.coinRadius && Math.abs(dy) < TUNING.coinDy) {
          c.got = true; k.coins++; k.coinT = Math.min(1.6, k.coinT + 0.7); barCoin(k);
          this.events.push({ t: 'coin', c, k });
        }
      }
    }

    // fall into the void
    if (k.y < q.base - TUNING.fallDepth) {
      k.falling = true; k.fallT = TUNING.fallSeconds; k.speed = 0;
      this.events.push({ t: 'fall', k });
    }

    // finish
    if (!k.finished && k.prog >= LAPS * N) {
      k.finished = true; k.finishT = this.time; k.auto = true; this.order.push(k);
      this.events.push({ t: 'finish', k });
    }
  }

  // ---- slipstream and rocket start (round 3) --------------------------------
  // Close behind another kart (within slipRange m ahead, slipLat m to the side, heading within slipAngle, both moving):
  // the charge grows; out of the wake it drains. A full charge is a short boost at the boost pad's speed.
  slipStep(k, dt) {
    const U = TUNING, min = U.slipMinSpeed * this.speedMul;
    let behind = false;
    if (k.grounded && !k.falling && k.speed > min) {
      const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
      for (const o of this.karts) {
        if (o === k || o.falling || o.speed < min * 0.5) continue;
        const dx = o.x - k.x, dz = o.z - k.z, along = dx * sh + dz * ch;
        if (along < KART_R * 2 || along > U.slipRange) continue;
        if (Math.abs(dx * ch - dz * sh) > U.slipLat || Math.abs(o.y - k.y) > U.slipDy) continue;
        if (Math.abs(wrapA(o.heading - k.heading)) > U.slipAngle) continue;
        behind = true; break;
      }
    }
    k.slipOn = behind;
    k.slipT = behind ? k.slipT + dt : Math.max(0, k.slipT - dt * U.slipFade);
    if (k.slipT >= U.slipCharge) {
      k.slipT = 0; k.boostT = Math.max(k.boostT, U.slipBoost);
      this.events.push({ t: 'slip', k });
    }
  }

  // A go press, rel seconds from Go (negative before it). In the window: a rocket start (once). Earlier: nothing at all,
  // so the kart starts like any other (ages 4-6: no stall for pressing too soon). Returns true for a rocket start.
  startPress(k, rel) {
    if (k.rocket || k.falling || !rocketWindow(rel)) return false;
    k.rocket = true; k.boostT = Math.max(k.boostT, TUNING.rocketBoost);
    this.events.push({ t: 'rocket', k });
    return true;
  }

  // ---- power-ups ----------------------------------------------------------
  choose(k) {
    const n = this.karts.length;
    return pickPowerup(puWeights(k.place, n, k.isPlayer), this.rng());
  }

  // What a bubble holds (round 2: shown inside it). Rolled from the player's own weights, so the back of the pack still
  // sees more Zoom; re-rolled every bubbleReroll s while the player is far away, fixed once the player is close.
  rollBubble(b, dt) {
    const p = this.player;
    b.rollT -= dt;
    const far = Math.hypot(b.x - p.x, b.z - p.z) > TUNING.bubbleLock;
    if (!b.pu || (far && b.rollT <= 0)) { b.pu = pickPowerup(puWeights(p.place, this.karts.length, true), this.bubRng()); b.rollT = TUNING.bubbleReroll; }
  }

  // The player gets exactly what the bubble shows; a computer kart rolls its own (it never gets Magnet).
  bubbleGives(k, b) { return k.isPlayer && b && b.pu ? b.pu : this.choose(k); }

  // A bubble hands the kart one power-up to hold. b = the bubble it came from (null when forced by a test).
  store(k, pu, b = null) {
    k.hold = pu; k.holdT = 0; k.holdWait = TUNING.aiHoldMin + this.rng() * (TUNING.aiHoldMax - TUNING.aiHoldMin);
    this.events.push({ t: 'pickup', k, b, pu });
  }

  // The big button: start the held power-up.
  fire(k) {
    const pu = k.hold;
    if (!pu) return false;
    k.hold = null; k.holdT = 0;
    this.give(k, pu);
    return true;
  }

  // Start a power-up on a kart at once (fire() and tests use this).
  give(k, pu) {
    k.pu = pu; k.puT = TUNING.puTime[pu]; k.puAge = 0; k.got[pu]++;
    if (pu === 'puddle') this.dropPuddle(k);
    this.events.push({ t: 'fire', k, pu });
  }

  // Computer karts fire what they hold on a simple rule: Zoom on a straight, Puddle with a kart close behind,
  // Spring before a ramp, Shield with a kart alongside or a spinner ahead. Any of them after aiHoldCap seconds.
  aiUse(k, dt) {
    if (!k.hold || k.finished || k.falling) return;
    k.holdT += dt;
    if (k.holdT < k.holdWait) return;
    const T = this.T, S = T.s, N = T.N;
    let go = k.holdT >= TUNING.aiHoldCap;
    if (!go && k.grounded) {
      const ahead = (n, f) => { for (let o = 0; o <= n; o++) if (f(wrapN(k.idx + o, N))) return true; return false; };
      switch (k.hold) {
        case 'zoom': {
          const t2 = wrapN(k.idx + 20, N);
          const turn = Math.abs(wrapA(Math.atan2(S.tx[t2], S.tz[t2]) - Math.atan2(S.tx[k.idx], S.tz[k.idx])));
          go = turn < TUNING.aiZoomStraight && !ahead(30, (j) => S.ramp[j] || S.gapLen[j] > 0 || S.bridge[j] || this.spinners.some((sp) => sp.i === j));
          break;
        }
        case 'spring': go = ahead(TUNING.aiSpringLook, (j) => S.ramp[j] || S.gapLen[j] > 0) && !S.ramp[k.idx]; break;
        case 'puddle': {
          const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
          go = this.karts.some((o) => {
            if (o === k || o.finished || o.falling) return false;
            const dx = o.x - k.x, dz = o.z - k.z, along = dx * sh + dz * ch, lat = dx * ch - dz * sh;
            return along < -2 && along > -TUNING.aiPuddleBehind && Math.abs(lat) < TUNING.aiPuddleLat;
          });
          break;
        }
        case 'shield':
          go = this.karts.some((o) => o !== k && !o.falling && Math.hypot(o.x - k.x, o.z - k.z) < TUNING.aiShieldNear)
            || ahead(20, (j) => this.spinners.some((sp) => sp.i === j));
          break;
        default: go = true; // Magnet: computer karts never get one, but never hold it forever
      }
    }
    if (go) this.fire(k);
  }

  dropPuddle(k) {
    const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
    const p = { x: k.x - sh * TUNING.puddleDrop, z: k.z - ch * TUNING.puddleDrop, y: k.grounded ? k.y : (k.shadowY ?? k.y), owner: k.id, life: TUNING.puddleLife, born: this.clock };
    this.puddles.push(p);
    if (this.puddles.length > TUNING.puddleMax) this.puddles.shift();
    this.events.push({ t: 'puddle', k, p });
  }

  respawn(k) {
    const T = this.T, S = T.s;
    const i = k.cp;
    k.falling = false; k.x = S.cx[i]; k.z = S.cz[i]; k.y = S.h[i] + 0.2; k.vy = 0; k.grounded = true;
    k.heading = Math.atan2(S.tx[i], S.tz[i]); k.speed = TUNING.respawnSpeed; k.idx = i; k.idxF = i; k.prog = k.cpProg;
    k.boostT = 0; k.hitCD = 0.5; k.slowT = 0; k.airT = 0;
    this.events.push({ t: 'respawn', k });
  }

  collide(dt = 0) {
    const ks = this.karts;
    // a Shield gently shoves a kart that is close alongside it, sideways, never a hit
    for (const A of ks) {
      if (A.pu !== 'shield' || A.falling) continue;
      for (const B of ks) {
        if (B === A || B.pu === 'shield' || B.falling) continue;
        const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
        if (d < TUNING.shieldNudgeRadius && d > 0.01 && Math.abs(A.y - B.y) < TUNING.shieldNudgeDy) {
          const s = TUNING.shieldNudgeSpeed * dt * (1 - d / TUNING.shieldNudgeRadius);
          B.x += (dx / d) * s; B.z += (dz / d) * s;
        }
      }
    }
    for (let a = 0; a < ks.length; a++) {
      for (let b = a + 1; b < ks.length; b++) {
        const A = ks[a], B = ks[b];
        if (A.falling || B.falling) continue;
        const dx = B.x - A.x, dz = B.z - A.z;
        const d2 = dx * dx + dz * dz, min = KART_R * 2;
        if (d2 < min * min && Math.abs(A.y - B.y) < 1.6) {
          const d = Math.sqrt(d2) || 0.01, push = (min - d) * 0.5;
          const nx = dx / d, nz = dz / d;
          // a Shield is not moved: the other kart is pushed the whole way
          const aS = A.pu === 'shield', bS = B.pu === 'shield';
          const pa = aS && !bS ? 0 : bS && !aS ? 2 : 1, pb = 2 - pa;
          A.x -= nx * push * pa; A.z -= nz * push * pa; B.x += nx * push * pb; B.z += nz * push * pb;
        }
      }
    }
  }

  rank() {
    const sorted = [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishT - b.finishT;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.prog - a.prog;
    });
    sorted.forEach((k, i) => { k.place = i + 1; });
    return sorted;
  }
}
