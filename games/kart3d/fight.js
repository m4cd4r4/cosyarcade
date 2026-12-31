// kart3d: rivals who fight (docs/kart3d/PROJECT-PLAN.md, slice A3), so the crowd is something to race
// against and not only to pass. The rival nearest the player takes it on for a few seconds, a
// DUEL: it races it for a pad or a line of coins, blocks it, and leans on it. The player can steer into it as it swings in, or
// run into it: it wobbles, drops the coins it took, and the duel is won (a link in the chain, chain.js).
// Fair: a duel starts because the two are close, never because of who is winning, and the ground a
// rival gains by driving faster in one it pays back afterwards. No leaning at Slow, on a player with steering help on, near a
// gap or a thing to dodge, or on a branch (their edges are open).
// Also here: how often rivals may roll a Bonk at a player, and the hop that lets one roll under it.
// Only on a track with `fights` (wake.js). planFight runs before the karts move (brain.js drives to duel.line, power.js speedOf
// holds the kart to k.push), settleFight after them. Pure: no three.js, no DOM, nothing random.
import { pointOn, heightOn, sepBy } from './graph.js';
import { emit, band } from './power.js';

export const FIGHT = {
  near: [-14, 22], far: 34,             // metres from the player (under 0: behind it) at which a rival takes it on, and gives up
  apart: 0.4,                           // seconds on two different roads that end one
  first: 3,                             // seconds into the race before the first one
  // by speed: duels at once, seconds between them, the longest one (s), how long a block lasts (s), how late it follows the
  // player's line (s), its top speed in one (share of the player's), and the most leans in one
  speeds: {
    slow: { most: 1, rest: 8, last: 5, hold: 1, lag: 0.6, fast: 0.95, leans: 0 },
    fast: { most: 1, rest: 4, last: 8, hold: 1.5, lag: 0.4, fast: 1.05, leans: 2 },
    super: { most: 2, rest: 2.5, last: 9, hold: 1.5, lag: 0.3, fast: 1.1, leans: 3 },
  },
  least: 0.7, keep: 1.2,                // it never waits below this share of the player's top speed; how hard it holds its place beside or ahead (1/s)
  block: { from: 4, at: 8 },            // it blocks from this far ahead (m), and keeps about this far ahead while it does
  beside: { side: 4.2, long: 1.2 },     // metres to the side it drives beside the player, for at most this long before the next move (s)
  lean: { along: 3.5, side: 8, wind: 0.5, swing: 0.9, out: 4.8, through: 1.5, push: 3, off: 0.12, clear: 45 }, // close enough to lean (m); seconds of the
                                        // warning and of the swing; how far out it goes first and how far past the player's line it aims (m); the push (m/s); seconds it leans on after it lands; metres of road that must be clear
  prize: { from: 8, to: 55, most: 2, ahead: 5 }, // a pad or coin this far ahead of both is raced for, at most so many times a duel, trying to be this far in front (m)
  carry: 5, take: 2.6,                  // coins a rival carries at most; it takes one this close (m)
  meet: { steer: 0.3, close: 4, behind: 2.5, after: 1 }, // what wins a duel: steering this hard into it, or running into it at this closing speed (m/s) from this
                                        // far behind (m); not for so many seconds after its lean landed, when anybody steers back to their line
  beaten: { wobble: 0.8, speed: 0.8 },  // seconds of wobble, and the speed it keeps
  spill: { first: 16, step: 4.5, wave: 1.6, fly: 0.45, up: 1.3, arc: 2.5 }, // where its coins land: metres ahead of the player, apart, and to the side; seconds in the air; metres over the road, and of the throw
  tired: 0.9,                           // a rival with ground to pay back drives at this share of its own speed
  ball: { rest: 8, reach: 60, hop: 0.5 }, // seconds between Bonks rolled at one player; how far ahead one is aimed (m); a hop this fresh lets one roll under (s)
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// A kart with nobody to fight (sim.js newKart).
export const noFight = () => ({ duel: null, push: 1, owed: 0, purse: [], hopped: Infinity });

// Metres from b forward to a along the road they share (under 0: a is behind).
export function gapTo(race, a, b) {
  return sepBy(race.graph.ribbons[b.r], b.d, a.d ?? a);
}
// Which side of b a is on: 1 its right, -1 its left.
export const sideOf = (a, b) => (Math.sin(b.heading) * (a.z - b.z) - Math.cos(b.heading) * (a.x - b.x) >= 0 ? 1 : -1);

export function openFight(race) {
  if (!race.track.fights || !race.fill) return null;
  return { S: FIGHT.speeds[race.speed] || FIGHT.speeds.fast, foes: race.karts.filter((k) => !k.rival).map((k) => ({ i: k.i, rest: FIGHT.first, ball: 0, last: -1 })), flying: [], lap: race.fill.lap };
}

const up = (k) => !k.finished && !k.fall && !k.caught && !k.leap;
const fit = (k) => up(k) && k.rival && !k.duel && k.owed <= 0 && k.wobble <= 0;
const open = (race, p) => up(p) && p.lap >= 1 && p.safe <= 0 && p.wobble <= 0 && p.speed > 0.5 * race.top;

// Is the road ahead of the player clear enough to be leaned on: the main road, with no gap and nothing to dodge coming up?
function clearRoad(race, p) {
  if (p.r !== 0 || p.air) return false;
  const far = FIGHT.lean.clear;
  for (let m = 0; m <= far; m += 5) { const s = pointOn(race.graph.main, p.d + m).s; if (s.gap || s.open) return false; }
  return !(race.hazards || []).some((h) => { const m = gapTo(race, h.d, p); return m > -4 && m < far; });
}
// race.fight.unseen: the page says a kart beside the player is off its screen (an upright phone, the view from the seat).
const mayLean = (race, k, p, S) => k.duel.leans < S.leans && !race.fight.unseen && !p.help && p.safe <= 0 && p.wobble <= 0 && clearRoad(race, p);

// The nearest thing worth racing for that is ahead of both: { d, lat }, or null.
function prize(race, k, p) {
  const P = FIGHT.prize, fill = race.fill;
  let best = null, near = P.to;
  const ask = (q, r) => {
    if (r !== k.r) return;
    const m = gapTo(race, q.d, k);
    if (m > P.from && m < near && gapTo(race, q.d, p) > P.from) { near = m; best = { d: q.d, lat: q.lat }; }
  };
  for (const q of fill.pads) ask(q, q.r || 0);
  if (k.purse.length < FIGHT.carry) for (const c of fill.coins) if (!c.got && !c.home.big && !c.home.bird && !c.fly) ask(c.home, c.home.r || 0);
  return best;
}

function move(k, name) { Object.assign(k.duel, { move: name, moveT: 0, goal: null, tell: 0 }); }
function next(race, k, p, S, along) {
  const D = k.duel, was = D.move;
  if (was !== 'lean' && Math.abs(along) < FIGHT.lean.along && Math.abs(k.lat - p.lat) < FIGHT.lean.side && mayLean(race, k, p, S)) {
    move(k, 'lean'); D.leans++; D.side = sideOf(k, p); emit(race, k, 'duel', { move: 'lean', foe: p.i }); return;
  }
  const goal = D.raced < FIGHT.prize.most ? prize(race, k, p) : null;
  if (goal) { move(k, 'race'); D.goal = goal; D.raced++; emit(race, k, 'duel', { move: 'race', foe: p.i }); return; }
  if (along > FIGHT.block.from && !D.blocked) { move(k, 'block'); D.blocked = true; emit(race, k, 'duel', { move: 'block', foe: p.i }); return; }
  move(k, 'beside'); D.side = sideOf(k, p);
}

function begin(race, k, p) {
  k.duel = { foe: p.i, t: 0, gained: 0, sees: p.lat, line: k.lat, side: 1, blocked: false, raced: 0, leans: 0, landed: false, landedAt: -9, apart: 0, move: 'beside', moveT: Infinity, goal: null, tell: 0 };
}
function over(race, k) {
  const f = race.fight, p = f.foes.find((q) => q.i === k.duel.foe);
  p.rest = f.S.rest; p.last = k.i;
  k.owed = Math.max(0, k.duel.gained); k.duel = null; k.push = 1;
}

// One rival's duel, a step on: which move, the line it drives (duel.line) and its speed (k.push, a share of its own top speed).
function duel(race, k, S) {
  const D = k.duel, p = race.karts[D.foe], dt = race.T.dt, F = FIGHT, along = gapTo(race, k, p);
  D.t += dt; D.moveT += dt;
  D.apart = k.r === p.r ? 0 : D.apart + dt; // where two roads share a mouth a kart is on one or the other: only a real parting counts
  if (k.boost <= 0 && k.pu !== 'zoom') D.gained += (k.speed - k.top * band(race, k)) * dt; // a pad or a power-up is its own to keep
  if (!up(k) || !up(p) || k.wobble > 0 || D.apart > F.apart || (!D.apart && Math.abs(along) > F.far) || D.t > S.last) { over(race, k); return; }
  if (D.apart) return;
  D.sees += (p.lat - D.sees) * (1 - Math.exp(-dt / S.lag));
  const ends = D.move === 'race' ? gapTo(race, D.goal.d, k) < 1 : D.move === 'block' ? D.moveT > S.hold || along < 2
    : D.move === 'lean' ? D.moveT > F.lean.wind + F.lean.swing || (D.landed && D.t - D.landedAt > F.lean.off) || Math.abs(along) > 2 * F.lean.along : D.moveT > F.beside.long || Math.abs(along) < 1.5;
  if (ends) { D.landed = false; next(race, k, p, S, along); }
  let at = 0; D.tell = 0;
  if (D.move === 'race') { D.line = D.goal.lat; at = F.prize.ahead; }
  else if (D.move === 'block') { D.line = D.sees; at = F.block.at; }
  else if (D.move === 'beside') D.line = p.lat + D.side * F.beside.side;
  else if (D.moveT < F.lean.wind) { D.line = p.lat + D.side * F.lean.out; D.tell = D.side; }
  else if (mayLean(race, { duel: { leans: 0 } }, p, S)) D.line = p.lat - D.side * F.lean.through; // the swing
  else D.line = p.lat + D.side * F.beside.side; // something came up: called off
  k.push = clamp(p.speed + F.keep * (at - along), F.least * race.top, S.fast * race.top) / k.top;
}

export function planFight(race) {
  const f = race.fight, dt = race.T.dt, S = f.S;
  for (const k of race.karts) {
    k.hopped += dt;
    if (!k.rival) continue;
    if (k.duel) duel(race, k, S);
    else if (k.owed > 0) { k.push = FIGHT.tired; k.owed -= (1 - FIGHT.tired) * k.top * dt; } else k.push = 1;
  }
  for (const q of f.foes) {
    q.rest -= dt; q.ball -= dt;
    const p = race.karts[q.i];
    if (q.rest > 0 || !open(race, p) || race.karts.filter((k) => k.duel && k.duel.foe === p.i).length >= S.most) continue;
    const near = race.karts.filter((k) => fit(k) && k.r === p.r).map((k) => [k, gapTo(race, k, p)]).filter(([, m]) => m > FIGHT.near[0] && m < FIGHT.near[1]);
    const pick = near.sort((a, b) => (a[0].i === q.last) - (b[0].i === q.last) || Math.abs(a[1]) - Math.abs(b[1]))[0]; // a new face if there is one
    if (pick) { begin(race, pick[0], p); if (S.most > 1) q.rest = S.rest / 2; }
  }
}

// The kart a Bonk rolled now would chase first, if it is a player some rival has rolled one at lately: then it waits.
export function mayRoll(race, k, far) {
  const ahead = race.karts.filter((q) => q !== k && !q.finished && q.safe <= 0).map((q) => [q, far(q) - far(k)]).filter(([, m]) => m > 0 && m <= FIGHT.ball.reach).sort((a, b) => a[1] - b[1])[0];
  const foe = ahead && race.fight.foes.find((q) => q.i === ahead[0].i);
  return foe ? foe.ball <= 0 : true;
}
// A ball reaching a player who has just hopped rolls under it.
export const hopsOver = (race, k) => !!race.fight && !k.rival && k.hopped <= FIGHT.ball.hop;

// The coins a rival carried fly on to the road: in front of the player who beat it, or where it was when a Bonk hit it.
function spill(race, k, p, first = FIGHT.spill.first) {
  const S = FIGHT.spill, R = race.graph.ribbons[p.r];
  k.purse.splice(0).forEach((c, i) => {
    const d = p.d + first + i * S.step, q = !R.closed && d > R.length ? null : pointOn(R, d, clamp(p.lat + Math.sin(i * 1.7) * S.wave, -4, 4));
    if (!q || q.s.gap) return; // back on its own spot next lap
    Object.assign(c, { got: false, x: k.x, y: k.y + 2, z: k.z, fly: { t: 0, from: [k.x, k.y + 2, k.z], to: [q.x, heightOn(R, q.s.d) + S.up, q.z] } });
    race.fight.flying.push(c);
  });
}

export function settleFight(race) {
  const f = race.fight, F = FIGHT, S = F.spill;
  if (f.lap !== race.fill.lap) { // the player's new lap: every coin is back on its own spot (power.js)
    f.lap = race.fill.lap; f.flying = [];
    for (const c of race.fill.coins) c.fly = null;
    for (const k of race.karts) k.purse = [];
  }
  f.flying = f.flying.filter((c) => {
    if (c.got || !c.fly) { c.fly = null; return false; }
    const u = Math.min(1, (c.fly.t += race.T.dt) / S.fly), mix = (n) => c.fly.from[n] + (c.fly.to[n] - c.fly.from[n]) * u;
    c.x = mix(0); c.y = mix(1) + S.arc * 4 * u * (1 - u); c.z = mix(2);
    if (u === 1) c.fly = null;
    return u < 1;
  });
  for (const e of [...race.events]) {
    if (e.type === 'hop') race.karts[e.kart].hopped = 0;
    if (e.type === 'fire' && race.karts[e.kart].rival) for (const q of f.foes) if (inFront(race, race.karts[e.kart], race.karts[q.i])) q.ball = F.ball.rest;
    if (e.type === 'hit' && race.karts[e.kart].purse.length && !race.karts[e.by].rival) spill(race, race.karts[e.kart], race.karts[e.kart], 0);
    if (e.type !== 'bump') continue;
    const a = race.karts[e.kart], b = race.karts[e.other], k = a.duel ? a : b.duel ? b : null, p = k && (k === a ? b : a);
    if (!k || k.duel.foe !== p.i) continue;
    const D = k.duel, side = sideOf(k, p), rams = gapTo(race, k, p) > F.meet.behind && e.close > F.meet.close;
    if (D.t - D.landedAt > F.meet.after && (rams || p.steer * side > F.meet.steer)) {
      emit(race, p, 'beat', { by: k.i, coins: k.purse.length, x: k.x, y: k.y, z: k.z });
      k.speed *= F.beaten.speed; k.wobble = F.beaten.wobble; k.safe = race.T.safeTime; spill(race, k, p); over(race, k);
    } else if (D.move === 'lean' && D.moveT >= F.lean.wind && !D.landed) {
      D.landed = true; D.landedAt = D.t;
      p.px += Math.cos(p.heading) * side * F.lean.push; p.pz -= Math.sin(p.heading) * side * F.lean.push; // away from it: its right is (-cos, sin)
      emit(race, p, 'lean', { by: k.i });
    }
  }
  for (const k of race.karts) {
    if (!k.duel || k.air || k.purse.length >= F.carry) continue;
    for (const c of race.fill.coins) {
      if (c.got || c.fly || c.home.big || c.home.bird || Math.hypot(c.x - k.x, c.z - k.z) > F.take || Math.abs(c.y - k.y - 0.8) > 3) continue;
      c.got = true; k.purse.push(c); emit(race, k, 'snatch', { x: c.x, y: c.y, z: c.z });
      if (k.purse.length >= F.carry) break;
    }
  }
}
// How a rival in a duel is drawn: turn, which way its driver looks (rad, + is to its left): back over its shoulder in a block, across
// at the player beside it; tip, how far its kart leans (rad, + to its right): away before a lean, then into it.
export const SHOW = { back: 2.2, across: 0.9, away: 0.24, into: 0.16, ease: 9 };
export function showOf(race, k, V = SHOW) {
  const D = k.duel;
  if (!D) return null;
  const p = race.karts[D.foe], to = -sideOf(p, k); // the player is on its left (1) or its right (-1)
  if (D.move === 'lean') return { turn: to * V.across, tip: D.tell ? D.side * V.away : -D.side * V.into };
  return { turn: D.move === 'block' ? to * V.back : D.move === 'beside' ? to * V.across : 0, tip: 0 };
}

// Is the player on this rival's road, in front of it, within a ball's aim?
const inFront = (race, k, p) => { const m = k.r === p.r ? gapTo(race, p, k) : -1; return m > 0 && m <= FIGHT.ball.reach; };
