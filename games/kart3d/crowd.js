// kart3d: the crowd (docs/kart3d/PROJECT-PLAN.md, slice C1), so that there is nearly always
// another driver in view. Eleven rivals, strung out up the road from the start with
// the quickest furthest ahead, so the player starts last and has somebody to catch all race.
// One field cannot suit everybody: a crowd quick enough to stay with a good drifter leaves a child at the back. So the field
// has a LEVEL, which moves between races by how the last one went, never during one: the rubber
// band is kept small so the race is fair, and a rival never slows or speeds up more than it did because of who is winning now.
// Pure: no three.js, no DOM, nothing random. tests/kart3d-crowd.test.mjs.

// Each with its own habits, as wake.js RIVALS (slide.start: how sharp a bend it drifts, rad; share: how often it takes a
// shortcut; every: seconds between slips). In starting order: the first is beside the player on the grid, the last furthest up
// the road. coat: its kart's colour. The other cat is near the front, so the child sees a face it knows to chase.
const who = (id, coat, weight, share, start, every, hold = 1) => ({ who: id, coat, weight, share, slide: { start, hold }, rival: { every } });
export const CAST = [
  who('quokka', '#ffb703', 0.85, 0.8, 0.75, [5, 9]),
  who('cane-toad', '#fb8500', 1.3, 0.3, 0.9, [6, 10]),
  who('emu', '#8ac926', 1.2, 0.15, 0.9, [14, 24]),
  who('bee', '#ffe14d', 0.7, 0.6, 0.6, [5, 9]),
  who('goanna', '#2a9d8f', 1.1, 0.5, 0.7, [9, 15]),
  who('kookaburra', '#4cc9f0', 0.8, 0.4, 0.75, [7, 12]),
  who('quokka', '#c77dff', 0.85, 0.7, 0.75, [6, 11]),
  who('magpie', '#e0e1dd', 0.8, 0.5, 0.6, [8, 14]),
  who('emu', '#ef476f', 1.2, 0.2, 0.9, [12, 20]),
  who('kookaburra', '#06d6a0', 0.8, 0.5, 0.7, [8, 14]),
  who('cat', null, 1, 0.45, 0.5, [8, 14], 2),
];

export const CROWD = {
  gap: 60, side: 2.6,           // metres between one rival and the next up the road, on alternate sides of it
  pace: 0.53, step: 0.015,      // the slowest rival's top speed at level 0, as a share of the player's, and how much quicker each next one is
  level: 0.04, most: 13,        // what a level adds to every pace; the highest
  first: { slow: 6, fast: 5.5, super: 3 }, // the level of a child's first race at each speed: near the front, and not a gift
  // how a result moves the level: a win by at least so many seconds, or this place or worse. A win moves it less than a loss,
  // so it settles where the player wins rather more than half its races
  won: [[0, 0.3], [2, 0.6], [6, 1.5]], lost: [[2, 0.5], [4, 1], [7, 2]],
};

const held = (level, C) => Math.max(0, Math.min(C.most, level));
// The level a race at this speed is run at: the one kept from the last race, or the first.
export const levelAt = (kept, speed, C = CROWD) => held(Number.isFinite(kept) ? kept : C.first[speed] ?? C.first.fast, C);
const step = (list, x) => list.reduce((by, [from, d]) => (x >= from ? d : by), 0);

// The rivals for a race at a level, in the order brain.js field() takes them.
export function crowd(level, C = CROWD, cast = CAST) {
  const base = C.pace + C.level * held(level, C);
  return cast.map((r, n) => ({ ...r, pace: base + C.step * n, ...(n ? { start: C.gap * n, lat: n % 2 ? C.side : -C.side } : {}) }));
}

// The level of the next race. place: where the player came; lead: seconds it won by (only read for a win).
export function nextLevel(level, place, lead = 0, C = CROWD) {
  return held(held(level, C) + (place === 1 ? step(C.won, lead) : -step(C.lost, place)), C);
}
