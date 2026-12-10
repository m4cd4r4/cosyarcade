// Sky Hop rewards (polish round, 2026-11-18): the 1-3 stars per level and the island trophies.
// Pure rules, no DOM: game.js shows them on the end card and the map, tests/skyhop-reward.test.mjs proves them.
import { LEVELS } from './levels.js';
import { COMING } from './map.js';

// The end card's stars, from the share of the level's gumnuts picked up (unchanged from finishLevel).
export function starsFor(collected, total) {
  const share = total ? collected / total : 1;
  return share >= 0.9 ? 3 : share >= 0.5 ? 2 : 1;
}

// Best stars kept per level: a worse run never lowers them.
export const bestStars = (prev, n) => Math.max(0, Math.min(3, Math.max(prev | 0, n | 0)));

export const TROPHIES = ['bronze', 'silver', 'gold']; // worst to best
export const TROPHY_NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
const rank = (t) => TROPHIES.indexOf(t);

// The level indexes on an island, in play order.
export const islandLevels = (id, levels = LEVELS) => levels.map((l, i) => (l.island === id ? i : -1)).filter((i) => i >= 0);

// An island can earn a trophy only once all its levels exist: it has its boss, and no locked stop still waits on it
// (Perth earned its chance once the black swan boss was built, 2026-11-22).
export function islandComplete(id, levels = LEVELS, coming = COMING) {
  const ids = islandLevels(id, levels);
  return ids.length > 0 && ids.some((i) => levels[i].boss) && !coming.some((c) => c.island === id);
}

// The trophy for an island from the best stars per level (level index -> 1-3), or null while any level there is
// unfinished: Gold if every level has 3 stars, Silver if every level has 2 or more, else Bronze.
export function islandTrophy(id, stars, levels = LEVELS, coming = COMING) {
  if (!islandComplete(id, levels, coming)) return null;
  const s = islandLevels(id, levels).map((i) => (stars && stars[i]) | 0);
  if (s.some((n) => n < 1)) return null;
  if (s.every((n) => n >= 3)) return 'gold';
  if (s.every((n) => n >= 2)) return 'silver';
  return 'bronze';
}

// The better of two trophies (null = none yet).
export const betterTrophy = (a, b) => (rank(b) > rank(a) ? b : a || null);

// After a level finish: the child's trophies with this island's best kept. earned is the trophy to show on the card
// when this finish earned or upgraded one, else null.
export function awardTrophy(trophies, id, stars, levels = LEVELS, coming = COMING) {
  const had = (trophies && trophies[id]) || null;
  const now = islandTrophy(id, stars, levels, coming);
  const best = betterTrophy(had, now);
  return { trophies: best ? { ...(trophies || {}), [id]: best } : { ...(trophies || {}) }, earned: best && best !== had ? best : null };
}

// Saves keep stars, gold and best by level index. The Pirate Ship (2026-11-29) went in at index 14, so a save from
// before it (no layout, or layout 1) has every level from Fremantle on one place too early: move those up one, and
// keep the same levels open. layout: 2 marks a save as moved, so it happens once.
export const PIRATE_AT = 14;
export function insertPirateShip(d, at = PIRATE_AT) {
  if ((d.layout | 0) >= 2) return d;
  const up = (o) => {
    if (!o || typeof o !== 'object') return o;
    const out = {};
    for (const [k, v] of Object.entries(o)) out[+k >= at ? +k + 1 : k] = v;
    return out;
  };
  return { ...d, stars: up(d.stars), gold: up(d.gold), best: up(d.best), unlocked: (d.unlocked | 0) > at ? (d.unlocked | 0) + 1 : d.unlocked, layout: 2 };
}
