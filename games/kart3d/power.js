// kart3d: the rules of the fill (docs/kart3d/PROJECT-PLAN.md, "The fill: one last try"): coins, boost pads, bubbles and the five
// power-ups, and the rubber band. Copied and adapted from Block Kart (games/kart/sim.js; nothing is imported from it).
// sim.js calls in here only for a race whose track has a fill (race.fill), so Block Loop runs as it always has.
// Pure: no three.js, no DOM. Bubble rolls draw from a random stream of their own, never from race.rand or a brain's.
//   Coins are the players' only (k.rival false): each lifts top speed for a moment, every 7th pays a boost by itself, and
//   all are back when a player starts a new lap. A big coin counts as POWER.big, and only a Magnet pulls one in. Pads and bubbles are for every kart. A bubble shows what it holds: a
//   player gets that, a rival rolls its own (never Magnet). One slot (k.item) is shared with Bonk; k.pu is the one running.
import { seeded } from './rng.js';
import { pointOn, heightOn, sepBy } from './graph.js';

export const POWER = {
  coinMul: 1.1, coinTime: 0.6, coinMax: 1.2,     // a coin's lift in top speed, how long (s), and the most it adds up to
  coinRadius: 3.6, coinDy: 3, kartMid: 0.8,       // a coin is taken this close (m); a kart's middle over its feet
  coinPull: 8, coinPullSpeed: 26,                 // a coin this close slides to the kart (m, m/s), so a wobbly line still gets it
  bonusEvery: 7, bonusBoost: 0.8, bonusShare: 0,  // every 7th coin (what filled Block Kart's boost bar) pays this boost (s; the share of top speed it pulls to, 0 for sim.js's)
  big: 10,                                        // what a big coin counts as (wake.js lays them)
  padBoost: 1, padFresh: 0.3,                   // a pad's boost (s); heard again only when less than padFresh was left
  bubbleRadius: 3.4, bubbleDy: 2.6, bubbleBack: 7, // a bubble is taken this close (m) and is back after this long (s)
  bubbleReroll: 4, bubbleLock: 50,                // its power-up changes every 4 s while every player is 50 m or more away
  time: { spring: 5, shield: 6, zoom: 3, magnet: 5, puddle: 1.4 }, // seconds each runs (Puddle: how long its picture shows)
  zoomMul: 1.8, zoomAccel: 60, shieldMul: 1.08, shieldWeight: 4,
  springVy: 13.8, springGravity: 0.7, springBoost: 0.8, springMinAir: 0.35, springAssist: 3.2, // the jump: m/s up, softer gravity, the
                                                  // boost for landing one this long (s), the nose eased to the road line (1/s)
  magnetRadius: 15, magnetDy: 6, magnetSpeed: 48,
  puddleBack: 3.4, puddleRadius: 2.6, puddleLife: 14, puddleMax: 8, puddleDy: 1.5,
  slowTime: 1, slowMul: 0.5, slowHit: 0.8,        // a puddle: half of top speed for 1 s, and a fifth of the speed at once
  // who gets what: the back of the field leans to Zoom, the front to Magnet and Puddle
  weight: { spring: 1, shield: 1, zoomBase: 0.6, zoomBack: 2.4, magnetBase: 0.4, magnetFront: 1.8, puddleBase: 0.3, puddleFront: 1.2, puddleLast: 0.05 },
  // the rubber band: metres of gap to the best placed player before it starts, metres over which it grows, the most either way
  band: { pace: 1.1, start: 10, span: 200, slow: 0.22, fast: 0.25 },
};
export const POWERUPS = ['spring', 'shield', 'zoom', 'magnet', 'puddle'];

// Every sim event is made here (sim.js and this file both use it); tests/kart3d-sounds.test.mjs reads every call.
export const emit = (race, k, type, extra) => race.events.push({ type, kart: k.i, ...extra });

export function puWeights(place, n, canCoin = true, W = POWER.weight) {
  const back = n > 1 ? (place - 1) / (n - 1) : 0.5; // 0 the leader, 1 the last
  return {
    spring: W.spring, shield: W.shield, zoom: W.zoomBase + W.zoomBack * back,
    magnet: canCoin ? W.magnetBase + W.magnetFront * (1 - back) : 0,
    puddle: place >= n && n > 1 ? W.puddleLast : W.puddleBase + W.puddleFront * (1 - back),
  };
}
// r in [0, 1): walk the weights.
export function pickPowerup(w, r) {
  let x = r * POWERUPS.reduce((a, p) => a + w[p], 0);
  for (const p of POWERUPS) { x -= w[p]; if (x < 0 && w[p] > 0) return p; }
  return POWERUPS.find((p) => w[p] > 0);
}

// A kart with nothing running. The coins it has counted are kept.
export const clearPower = (k) => Object.assign(k, { pu: null, puT: 0, puAge: 0, coinT: 0, slowT: 0, spring: null, airT: 0 });

// The race's own copy of the track's fill, or null for a track with none.
export function openFill(race) {
  const F = race.track.fill;
  if (!F) return null;
  const f = { pads: F.pads, puddles: [], lap: 1, P: { ...POWER, ...race.track.rules }, rand: seeded((Math.imul(race.seed >>> 0, 0x9e3779b1) ^ 0x2c1b3c6d) >>> 0),
    coins: F.coins.map((c) => ({ x: c.x, y: c.y, z: c.z, home: c, got: !!c.bird })), // the magpie's coins are off the road until it drops them (bird.js)
    bubbles: F.bubbles.map((b) => ({ x: b.x, y: b.y, z: b.z, away: 0, age: 1, pu: null, rollT: 0 })) };
  for (const b of f.bubbles) roll(race, f, b);
  return f;
}
const players = (race) => race.karts.filter((k) => !k.rival);
const lead = (race) => players(race).reduce((a, k) => (!a || k.place < a.place ? k : a), null);
function roll(race, f, b) {
  const p = lead(race);
  b.pu = pickPowerup(puWeights(p ? p.place : 1, race.karts.length, !!p), f.rand());
  b.rollT = POWER.bubbleReroll;
}

// Before the karts move: every clock.
export function tickFill(race) {
  const f = race.fill, dt = race.T.dt, us = players(race);
  for (const k of race.karts) {
    k.coinT = Math.max(0, k.coinT - dt); k.slowT = Math.max(0, k.slowT - dt);
    if (k.pu) { k.puAge += dt; k.puT -= dt; if (k.puT <= 0 || k.finished) endPower(race, k); }
  }
  for (const b of f.bubbles) {
    b.age += dt; b.rollT -= dt;
    if (b.away > 0) { b.away = Math.max(0, b.away - dt); if (b.away > 0) continue; b.age = 0; roll(race, f, b); }
    else if (b.rollT <= 0 && us.every((k) => Math.hypot(b.x - k.x, b.z - k.z) > POWER.bubbleLock)) roll(race, f, b);
  }
  f.puddles = f.puddles.filter((p) => (p.life -= dt) > 0);
}
export function endPower(race, k) { emit(race, k, 'power-end', { pu: k.pu }); k.pu = null; k.puT = 0; }

// The share of its own top speed a kart may reach now, and what a boost or Zoom pulls it to (0 for neither).
export function speedOf(race, k) {
  const zoom = k.pu === 'zoom';
  return {
    cap: (k.coinT > 0 ? race.fill.P.coinMul : 1) * (k.pu === 'shield' ? POWER.shieldMul : 1) * (k.slowT > 0 ? POWER.slowMul : 1) * (k.duel ? k.push : band(race, k) * k.push), // k.push: a rival in a fight, or paying one back (fight.js)
    fast: Math.max(k.boost > 0 ? k.boostShare || race.T.boostShare : 0, zoom ? POWER.zoomMul : 0), accel: zoom ? POWER.zoomAccel : race.T.boostAccel,
  };
}
// Block Kart's rubber band: a rival well ahead of the best placed player eases off, one well behind finds a little more.
export function band(race, k) {
  if (!k.rival) return 1;
  const p = lead(race), B = race.track.band ? race.track.band[race.speed] : POWER.band; // a track may bring its own, by speed (wake.js)
  if (!p || p.finished) return B.pace;
  const d = (k.lap - p.lap + k.progress - p.progress) * race.ribbon.length;
  if (d > B.start) return B.pace * (1 - Math.min(B.slow, (d - B.start) / B.span));
  if (d < -B.start) return B.pace * (1 + Math.min(B.fast, (-d - B.start) / B.span));
  return B.pace;
}

// The item button with a power-up held. Kept for later (false) while the kart is falling, or for a Puddle over a gap.
export function firePower(race, k) {
  const pu = k.item;
  if (k.fall || (pu === 'puddle' && k.leap)) return false;
  k.item = null; k.pu = pu; k.puT = POWER.time[pu]; k.puAge = 0;
  if (pu === 'puddle') dropPuddle(race, k);
  emit(race, k, 'power', { pu });
  return true;
}
function dropPuddle(race, k) {
  const R = race.graph.ribbons[k.r], d = k.d - POWER.puddleBack, on = R.closed || d >= 0 ? d : 0, p = pointOn(R, on, k.lat);
  const P = race.fill.puddles;
  P.push({ x: p.x, z: p.z, y: heightOn(R, on), h: p.h, slope: Math.atan2(heightOn(R, on + 1) - heightOn(R, on - 1), 2), by: k.i, life: POWER.puddleLife });
  if (P.length > POWER.puddleMax) P.shift();
}

// After the karts have moved: what each one drives over or through.
export function stepFill(race) {
  const f = race.fill;
  for (const k of race.karts) {
    if (k.finished || k.caught) continue;
    if (!k.air) { pads(race, k, f); puddles(race, k, f); }
    if (!k.item) bubbles(race, k, f);
    if (!k.rival) coins(race, k, f);
  }
}
function pads(race, k, f) {
  for (const p of f.pads) {
    if ((p.r || 0) !== k.r) continue; // each on its own road: a side way's pad is at that way's metres
    const along = sepBy(race.graph.ribbons[k.r], p.d, k.d);
    if (Math.abs(along) > p.half || Math.abs(k.lat - p.lat) > p.hw || Math.abs(k.y - p.y) > POWER.puddleDy) continue;
    if (k.boost < POWER.padFresh) emit(race, k, 'pad');
    k.boost = Math.max(k.boost, POWER.padBoost);
  }
}
function puddles(race, k, f) {
  if (k.slowT > 0 || k.pu === 'shield') return;
  const p = f.puddles.find((q) => q.by !== k.i && Math.hypot(q.x - k.x, q.z - k.z) < POWER.puddleRadius && Math.abs(q.y - k.y) < POWER.puddleDy);
  if (!p) return;
  k.slowT = POWER.slowTime; k.speed *= POWER.slowHit;
  emit(race, k, 'splash', { x: p.x, y: p.y, z: p.z });
}
function bubbles(race, k, f) {
  const b = f.bubbles.find((q) => !(q.away > 0) && Math.hypot(q.x - k.x, q.z - k.z) < POWER.bubbleRadius && Math.abs(q.y - k.y - 1) < POWER.bubbleDy);
  if (!b) return;
  k.item = k.rival ? pickPowerup(puWeights(k.place, race.karts.length, false), f.rand()) : b.pu;
  b.away = POWER.bubbleBack;
  emit(race, k, 'bubble', { pu: k.item, x: b.x, y: b.y, z: b.z });
}
function coins(race, k, f) {
  const P = f.P, dt = race.T.dt; // a track may bring its own numbers for the coins (wake.js)
  if (k.lap > f.lap) { f.lap = k.lap; for (const c of f.coins) { c.got = !!c.home.bird; c.x = c.home.x; c.y = c.home.y; c.z = c.home.z; } } // a new lap
  const mag = k.pu === 'magnet', reach = mag ? P.magnetRadius : P.coinPull, step = (mag ? P.magnetSpeed : P.coinPullSpeed) * dt;
  for (const c of f.coins) {
    if (c.got) continue;
    const dx = k.x - c.x, dy = k.y + P.kartMid - c.y, dz = k.z - c.z, d = Math.hypot(dx, dy, dz), big = !!c.home.big;
    if (d >= (big && !mag ? P.coinRadius + P.coinDy : reach) || Math.abs(dy) >= P.magnetDy) continue;
    if (Math.hypot(dx, dz) < P.coinRadius && Math.abs(dy) < P.coinDy) {
      const paid = Math.floor(k.coins / P.bonusEvery);
      c.got = true; k.coins += big ? P.big : 1; k.coinT = Math.min(P.coinMax, k.coinT + P.coinTime);
      const full = Math.floor(k.coins / P.bonusEvery) > paid;
      if (full) { if (k.boost <= 0) k.boostShare = P.bonusShare; k.boost = Math.max(k.boost, P.bonusBoost); }
      if (big) emit(race, k, 'coin-big', { x: c.x, y: c.y, z: c.z });
      else emit(race, k, full ? 'coin-bonus' : 'coin', { x: c.x, y: c.y, z: c.z });
      continue;
    }
    if (big && !mag) continue; // it has to be driven for
    const m = Math.min(1, step / d);
    c.x += dx * m; c.y += dy * m; c.z += dz * m;
  }
}
