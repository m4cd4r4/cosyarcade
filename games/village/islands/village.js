// Critter Village: data only (phase 5). Reached by the boat from Home Isle's second dock (`dock-village`) once the
// child has enough hearts (sim.js TUNING.ISLAND_HEARTS.village). Same fields as islands/home.js: shape = outline and
// start point, layout = hand-placed props. Built to the spacious rule from the start (sim.js spaciousFaults, tested).
//
// The residents are the shared cast in 3D (shared/cast build3D), moving in one at a time (TUNING.VILLAGE.RESIDENTS).
// Each has a home: kind 'hut' (solid; drawn as a hut once its critter lives here, a little fenced plot before that) and
// the critter standing at its door, kind 'resident' with act 'critter' and `resident` = its cast id (a target only
// once it has moved in; villagegame.js hides it before). Both share the critter's group, so they sit together.
// The camera looks north from the south, so every critter stands on the south side of its hut, facing the viewer.
// They stand round the rug like chairs round a table: the first two nearest the dock, the last ones out at the sides.
const HUTS = [
  { resident: 'quokka', x: -8.5, z: 1.5 },
  { resident: 'kookaburra', x: 8.5, z: 1.5 },
  { resident: 'emu', x: 0, z: -11 },
  { resident: 'kangaroo', x: -14, z: -9 },
  { resident: 'magpie', x: 14, z: -9 },
  { resident: 'goanna', x: -22.5, z: -1.5 },
  { resident: 'swan', x: 22.5, z: -2 },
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
  { kind: 'dock', id: 'dock', act: 'boat', to: 'home', x: 0, z: 29.6, r: 1.2, top: 2.4 },
  ...homes(),
  // the swap stall (slice 2): a counter under a striped awning, the buddy cat behind it; things for furniture
  { kind: 'swapStall', id: 'swap', act: 'swap', x: 14.5, z: 11.5, r: 1.6, solid: true },
  // the café: a giant teapot, its door facing the viewer (the room inside is islands/cafe.js)
  { kind: 'cafe', id: 'cafe', group: 'cafe', x: -15, z: 11.5, r: 2.7, solid: true },
  { kind: 'cafeDoor', id: 'cafe-door', act: 'door', to: 'cafe', group: 'cafe', x: -15, z: 14.6, r: 0.9, top: 2.5 },
  // the swan's pond: the cat wades through it and comes out wet
  { kind: 'pond', id: 'pond', x: 23.5, z: 8.2, r: 3.1, s: 1, a: 0 },
  // trees round the edge, well clear of every home
  { kind: 'treeOak', x: -26, z: -12.5, r: 1.1, s: 2.2, a: 0.4, solid: true },
  { kind: 'treeFat', x: 26.5, z: -12, r: 1.1, s: 2.1, a: 1.7, solid: true },
  { kind: 'treePine', x: -7, z: -24, r: 1.0, s: 2.3, a: 0.2, solid: true },
  { kind: 'treePine', x: 8, z: -26, r: 1.0, s: 2.2, a: 2.6, solid: true },
  { kind: 'treeOak', x: -19, z: -23, r: 1.1, s: 2.0, a: 2.0, solid: true },
  { kind: 'treeFat', x: 20, z: -20, r: 1.1, s: 2.2, a: 0.8, solid: true },
  { kind: 'treePalm', x: -28, z: -4, r: 0.8, s: 2.4, a: 0.9, solid: true },
  { kind: 'treePalmTall', x: 28.5, z: -3, r: 0.8, s: 2.2, a: 2.3, solid: true },
  { kind: 'bushLarge', x: -27, z: 14, r: 1.0, s: 2.0, a: 0.6, solid: true },
  { kind: 'bush', x: 30, z: 3, r: 0.7, s: 2.0, a: 1.9, solid: true },
  { kind: 'rockSmall', x: -11, z: 24, r: 0.6, s: 2.0, a: 1.1, solid: true },
  // flowers and grass: walk straight through them
  { kind: 'flowerRed', x: -5, z: 10.5, s: 2.2, a: 0.3 },
  { kind: 'flowerYellow', x: 5.5, z: 12, s: 2.2, a: 1.4 },
  { kind: 'flowerPurple', x: -16, z: 6.5, s: 2.2, a: 2.2 },
  { kind: 'flowerYellow', x: 17, z: 5, s: 2.2, a: 0.8 },
  { kind: 'flowerRed', x: 7, z: -14, s: 2.2, a: 2.9 },
  { kind: 'grass', x: -7, z: -14, s: 2.4, a: 0.0 },
  { kind: 'grass', x: 7, z: -7, s: 2.4, a: 1.2 },
  { kind: 'grass', x: -10, z: 19, s: 2.4, a: 2.4 },
  { kind: 'mushroom', x: 4, z: 18, s: 2.2, a: 0.5 },
];

// The bugs' perches (phase 8, slice 2; booksim.js draws which bugs sit where): three of the flowers, each well clear of every
// home, the swap stall and the dock, and out of reach of the start point (sim.js spaciousFaults, tested). The dragonfly sits on a
// flower (sim.js TUNING.BOOK.BUGS), so two are out at most.
const PERCHES = [{ x: -5, z: 10.5, prop: 'flower' }, { x: 5.5, z: 12, prop: 'flower' }, { x: -16, z: 6.5, prop: 'flower' }];

// The story's places (storygame.js): the Queen of Feltland on the rug, and by the dock when she would like to sail home.
const STORY = { queen: { x: 0, z: 2 }, dock: { x: 6.5, z: 23.5 }, toDock: [{ x: 2.6, z: 7 }, { x: 3, z: 19 }, { x: 6.5, z: 23.5 }] };

export const VILLAGE = {
  id: 'village',
  story: STORY,
  shape: {
    ISLAND_R: 36,          // island radius before the wobble, world units
    WOBBLE: [[0.05, 3, 0.2], [0.04, 5, 2.4]], // a rounder outline than Stable Isle's bean
    BEACH: 5,              // sand ring width inside the edge
    START: { x: 0, z: 23 }, // where the cat steps off the boat: just up the beach from the dock, out of its reach
  },
  layout: LAYOUT,
  perches: PERCHES,
  huts: HUTS,
  // ribbons laid from the dock to every door and to the stall, meeting at a round rug (drawn by looks/felt.js; nothing solid)
  paths: [{ to: [[0, 30], [0, 4]], w: 1.35 }, { to: [[0, 2], [-8.5, 6.6]], w: 1.05, bend: -0.12 }, { to: [[0, 2], [8.5, 6.6]], w: 1.05, bend: 0.12 }, { to: [[0, 2], [0, -6]], w: 1.05, bend: 0.06 },
    { to: [[0, 0], [-14, -4]], w: 0.95, bend: 0.16 }, { to: [[0, 0], [14, -4]], w: 0.95, bend: -0.16 }, { to: [[-8.5, 6.6], [-22.5, 3.6]], w: 0.95, bend: -0.08 }, { to: [[8.5, 6.6], [22.5, 3.2]], w: 0.95, bend: 0.08 },
    { to: [[0, 8], [8, 13], [14.5, 14.5]], w: 1.05 }, { to: [[0, 10], [-8, 15], [-15, 15.2]], w: 1.05 }],
  rug: [0, 2],
};
