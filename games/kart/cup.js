// Block Kart - Trophy race (round 3): the three tracks in a row, points after each race, a trophy at the end.
// Pure logic (no DOM), so tests run it in node. Points per place: TUNING.cupPoints in sim.js.
import { TUNING } from './sim.js';

export const TROPHIES = ['gold', 'silver', 'bronze'];
export const TROPHY_NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
const RANK = { gold: 3, silver: 2, bronze: 1 };

// A new cup over the given track indexes (the menu passes all three, in menu order).
export function newCup(tracks) {
  return { tracks: [...tracks], round: 0, totals: {}, last: {}, lastPlace: {} };
}

// Finishing order of a race: the karts over the line in the order they crossed it, then the rest by how far they got.
export function raceOrder(race) {
  const rest = race.karts.filter((k) => !k.finished).sort((a, b) => b.prog - a.prog);
  return [...race.order, ...rest];
}

// Hand out this race's points (order = raceOrder) and move the cup on a round.
export function award(cup, order) {
  order.forEach((k, i) => {
    const pts = TUNING.cupPoints[i] || 0;
    cup.totals[k.id] = (cup.totals[k.id] || 0) + pts;
    cup.last[k.id] = pts;
    cup.lastPlace[k.id] = i + 1;
  });
  cup.round++;
  return cup;
}

export const cupDone = (cup) => cup.round >= cup.tracks.length;

// Everyone by total points, most first; a tie goes to the better place in the latest race.
export function standings(cup, karts) {
  return [...karts].sort((a, b) => (cup.totals[b.id] || 0) - (cup.totals[a.id] || 0) || (cup.lastPlace[a.id] || 99) - (cup.lastPlace[b.id] || 99));
}

// The trophy for a final place: gold, silver, bronze for the top three, null for any other place.
export const trophyFor = (place) => TROPHIES[place - 1] || null;

// The better of two trophies (either may be null or undefined): what the profile keeps.
export function betterTrophy(a, b) {
  return (RANK[b] || 0) > (RANK[a] || 0) ? b : (a || null);
}
