// kart3d: risk pays (docs/kart3d/PROJECT-PLAN.md, slice A2): the race keeps finding the player something
// more to do. One chain a player. A link is a near miss (past a thing to dodge, or overtaking a kart, by a
// whisker), a slipstream, a long jump, a drift that paid, a duel won or a hop over a Bonk (fight.js). From the second one every link pays a boost at once, longer and
// stronger as the chain grows. A knock, a Bonk, a fall or a set-back ends it, and so does a while with no new link. Only on a
// track with `chain` (wake.js); rivals have none.
// It reads the step's own events, so sim.js, drift.js and power.js keep their rules; one call at the end of sim.js step().
// Pure: no three.js, no DOM.
import { emit } from './power.js';
import { closeness } from './hazards.js';

export const CHAIN = {
  near: 1.3, minShare: 0.5,             // a near miss: this close to being hit (m), at this share of top speed or more
  air: 0.5,                             // a jump this long adds a link (s)
  wait: 10,                             // seconds a chain lasts with no new link at Fast (longer at Slow, shorter at Super: the same road)
  best: 8,                              // the link that pays the most
  secs: [0.7, 1.3], share: [1.45, 1.65], // the boost of link 2 and of link `best`: seconds, and the share of top speed it pulls to; under a purple drift's
  tiers: [2, 4, 7],                     // blue, orange and purple on screen from these many links (chain-badge.js)
};

// What the nth link pays.
export function payLink(n, C = CHAIN) {
  if (n < 2) return { secs: 0, share: 0 };
  const u = Math.min(1, (n - 2) / (C.best - 2)), mix = ([a, b]) => a + (b - a) * u;
  return { secs: mix(C.secs), share: mix(C.share) };
}

// chain: its links; chainT, chainOf: seconds left on its clock, and what the clock started at; near: the thing being passed.
export const clearChain = (k) => Object.assign(k, { chain: 0, chainT: 0, chainOf: 0, chainWhy: null, near: null, passing: {} });

// Has the kart just gone past something close by, unhurt? k.near follows the one it is beside: the closest it came, and
// whether it was hit there, or still safe from a hit before it.
function nearMiss(race, k, C) {
  let beside = false;
  for (const h of race.hazards || []) {
    const gap = closeness(race, h, k);
    if (gap === null) continue;
    beside = true;
    if (!k.near || k.near.spot !== h.spot) k.near = { spot: h.spot, gap: Infinity, lost: false };
    k.near.gap = Math.min(k.near.gap, gap);
    if (k.safe > 0 || k.speed < C.minShare * race.top || (h.pins && race.events.some((e) => e.type === 'skittle' && e.kart === k.i))) k.near.lost = true;
  }
  if (beside || !k.near) return false;
  const was = k.near; k.near = null;
  return !was.lost && was.gap <= C.near;
}

// Has it just overtaken somebody by a whisker, without a bump? k.passing follows each kart it is beside. Returns how many.
function closePasses(race, k, C) {
  const T = race.T, sh = Math.sin(k.heading), ch = Math.cos(k.heading); let n = 0;
  for (const o of race.karts) {
    if (o === k) continue;
    const dx = o.x - k.x, dz = o.z - k.z, along = dx * sh + dz * ch, side = Math.abs(dx * ch - dz * sh), was = k.passing[o.i];
    if (o.finished || o.caught || Math.abs(along) > 2 * T.bumpLong || side > 2 * T.bumpWide + 3 * C.near || Math.abs(o.y - k.y) > T.bumpHigh) {
      delete k.passing[o.i];
      if (was && was.ahead && along < 0 && !was.lost && was.gap <= C.near) n++;
      continue;
    }
    const p = was || (k.passing[o.i] = { ahead: along > 0, gap: Infinity, lost: false });
    p.gap = Math.min(p.gap, side - 2 * T.bumpWide);
    if (k.safe > 0 || k.speed < C.minShare * race.top || race.events.some((e) => e.type === 'bump' && ((e.kart === k.i && e.other === o.i) || (e.kart === o.i && e.other === k.i)))) p.lost = true;
  }
  return n;
}

const ENDS = new Set(['knock', 'hit', 'fall', 'reset']);
function end(race, k, why) {
  const n = k.chain;
  k.chain = 0; k.chainT = 0; k.chainOf = 0;
  if (n) emit(race, k, 'chain-end', { n, why });
}
function link(race, k, why, C) {
  k.chainT = k.chainOf = C.wait / race.cls;
  const again = why === 'drift' && k.chainWhy === 'drift' && k.chain > 0; // a drift straight after a drift keeps the chain going, no more: drift.js pays those in its own way
  k.chainWhy = why;
  if (again) return;
  const n = ++k.chain, pay = payLink(n, C);
  if (pay.secs) { // the better of this boost and one already running, in length and in strength
    k.boostShare = Math.max(k.boost > 0 ? k.boostShare || race.T.boostShare : 0, pay.share);
    k.boost = Math.max(k.boost, pay.secs);
  }
  emit(race, k, n > 1 ? 'chain' : 'chain-start', { n, why, ...pay });
}
// What an event of its own adds a link for, or null.
const linkFor = (e, k, C) => (e.type === 'slip' ? 'slip' : e.type === 'land' && k.airT >= C.air ? 'jump' : e.type === 'slide-end' && e.paid ? 'drift' : e.type === 'beat' ? 'beat' : e.type === 'dodged' ? 'near' : null);

export function stepChain(race, C = CHAIN) {
  for (const k of race.karts) {
    if (k.rival) continue;
    if (k.finished) { clearChain(k); continue; }
    const mine = race.events.filter((e) => e.kart === k.i), over = mine.find((e) => ENDS.has(e.type)), near = nearMiss(race, k, C), passes = closePasses(race, k, C);
    if (over) { end(race, k, over.type); continue; }
    if (near || passes) emit(race, k, 'near');
    const why = [near && 'near', ...Array(passes).fill('pass'), ...mine.map((e) => linkFor(e, k, C))].filter(Boolean);
    for (const w of why) link(race, k, w, C);
    if (why.length || !k.chain || k.slide.on || k.air) continue; // the clock stands still in a drift and in the air
    k.chainT -= race.T.dt;
    if (k.chainT <= 0) end(race, k, 'time');
  }
}
