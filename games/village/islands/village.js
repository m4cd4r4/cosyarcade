// Critter Village: data only (phase 5). Reached by the boat from Home Isle's second dock (`dock-village`) once the
// child has enough hearts (sim.js TUNING.ISLAND_HEARTS.village). Same fields as islands/home.js: shape = outline and
// start point, layout = hand-placed props. Built to the spacious rule from the start (sim.js spaciousFaults, tested).
//
// The residents are the shared cast in 3D (shared/cast build3D), moving in one at a time (TUNING.VILLAGE.RESIDENTS).
// Each has a home: kind 'hut' (solid; drawn as a hut once its critter lives here, a little fenced plot before that) and
// the critter standing at its door, kind 'resident' with act 'critter' and `resident` = its cast id (a target only
// once it has moved in; villagegame.js hides it before). Both share the critter's group, so they sit together.
// The camera looks north from the south, so every critter stands on the south side of its hut, facing the viewer.
const HUTS = [
  { resident: 'quokka', x: -9, z: -2 },
  { resident: 'kookaburra', x: 9, z: -2 },
  { resident: 'emu', x: 0, z: -13 },
];
const HUT_R = 2.0, DOOR = 3.3, STAND = 2.9;   // the hut's blocking radius; the critter stands this far in front of its centre (on its porch); a tap walks the cat to
// STAND from it, not right up to it: the camera looks north over the cat, so a cat at the critter's feet would hide it.
// STAND + ARRIVE (a walk may stop that short) stays within REACH, or the press on arrival would not reach (tested).
function homes() {
  return HUTS.flatMap((h) => [
    { kind: 'hut', id: 'hut-' + h.resident, resident: h.resident, group: h.resident, x: h.x, z: h.z, r: HUT_R, solid: true },
    { kind: 'resident', id: h.resident, act: 'critter', resident: h.resident, group: h.resident, x: h.x, z: h.z + DOOR, r: 0.95, stand: STAND },
  ]);
}

const LAYOUT = [
  // the dock on the south beach, where the boat from Home Isle ties up (drawn in code, runs out to sea along +z)
  { kind: 'dock', id: 'dock', act: 'boat', to: 'home', x: 0, z: 24, r: 1.2, top: 2.4 },
  ...homes(),
  // the swap stall (slice 2): a counter under a striped awning, the buddy cat behind it; things for furniture
  { kind: 'swapStall', id: 'swap', act: 'swap', x: 13, z: 9, r: 1.6, solid: true },
  // trees round the edge, well clear of every home
  { kind: 'treeOak', x: -20, z: -12, r: 1.1, s: 2.2, a: 0.4, solid: true },
  { kind: 'treeFat', x: 20, z: -13, r: 1.1, s: 2.1, a: 1.7, solid: true },
  { kind: 'treePine', x: -6, z: -24, r: 1.0, s: 2.3, a: 0.2, solid: true },
  { kind: 'treePine', x: 10, z: -24, r: 1.0, s: 2.2, a: 2.6, solid: true },
  { kind: 'treePalm', x: -19, z: 14, r: 0.8, s: 2.4, a: 0.9, solid: true },
  { kind: 'treePalmTall', x: 20, z: 13, r: 0.8, s: 2.2, a: 2.3, solid: true },
  { kind: 'bushLarge', x: -24, z: 2, r: 1.0, s: 2.0, a: 0.6, solid: true },
  { kind: 'bush', x: 24, z: 1, r: 0.7, s: 2.0, a: 1.9, solid: true },
  { kind: 'rockSmall', x: -11, z: 19, r: 0.6, s: 2.0, a: 1.1, solid: true },
  // flowers and grass: walk straight through them
  { kind: 'flowerRed', x: -4, z: 9, s: 2.2, a: 0.3 },
  { kind: 'flowerYellow', x: 5, z: 10, s: 2.2, a: 1.4 },
  { kind: 'flowerPurple', x: -15, z: 5, s: 2.2, a: 2.2 },
  { kind: 'flowerYellow', x: 15, z: 6, s: 2.2, a: 0.8 },
  { kind: 'flowerRed', x: 7, z: -9, s: 2.2, a: 2.9 },
  { kind: 'grass', x: -6, z: -9, s: 2.4, a: 0.0 },
  { kind: 'grass', x: 14, z: -8, s: 2.4, a: 1.2 },
  { kind: 'grass', x: -14, z: 12, s: 2.4, a: 2.4 },
  { kind: 'mushroom', x: 3, z: 15, s: 2.2, a: 0.5 },
];

// The bugs' perches (phase 8, slice 2; booksim.js draws which bugs sit where): three of the flowers, each well clear of every
// home, the swap stall and the dock, and out of reach of the start point (sim.js spaciousFaults, tested). The dragonfly sits on a
// flower (sim.js TUNING.BOOK.BUGS), so two are out at most.
const PERCHES = [{ x: -4, z: 9, prop: 'flower' }, { x: 5, z: 10, prop: 'flower' }, { x: -15, z: 5, prop: 'flower' }];

export const VILLAGE = {
  id: 'village',
  shape: {
    ISLAND_R: 30,          // island radius before the wobble, world units
    WOBBLE: [[0.05, 3, 0.2], [0.04, 5, 2.4]], // a rounder outline than Stable Isle's bean
    BEACH: 5,              // sand ring width inside the edge
    START: { x: 0, z: 18.5 }, // where the cat steps off the boat: just up the beach from the dock, out of its reach
  },
  layout: LAYOUT,
  perches: PERCHES,
  huts: HUTS,
};
