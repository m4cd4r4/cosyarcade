// Games Isle: data only (phase 6). Reached by the boat from Home Isle's third dock (`dock-games`) once the child has
// enough hearts (sim.js TUNING.ISLAND_HEARTS.games). Same fields as islands/home.js: shape = outline and start point,
// layout = hand-placed props. Built to the spacious rule from the start (sim.js spaciousFaults, tested).
//
// A paved plaza in the middle with four stations round it, each a thing the child walks up to (gamesprops.js draws
// them): the pairs table under a striped umbrella (west), the sorting stand with three baskets (east), the pebble path
// (north) and the fishing pier off the east beach. Each station is its own group, so the spacious rule keeps open grass
// between them. Slice 1 built the pairs game, slice 2 sorting, slice 3 the pebble path's pattern copy, slice 4 fishing
// from the pier (Action at its foot: the cat trots out to the end).
// The camera looks north from the south, so every station shows its front (+z) to the viewer.
const LAYOUT = [
  // the dock on the south beach, where the boat from Home Isle ties up (drawn in code, runs out to sea along +z)
  { kind: 'dock', id: 'dock', act: 'boat', to: 'home', x: 0, z: 22.5, r: 1.2, top: 2.4 },
  // the plaza: flat paving, walked over
  { kind: 'plaza', x: 0, z: 0, r: 6.2 },
  // the four stations
  { kind: 'pairsTable', id: 'pairs', act: 'pairs', group: 'pairs', x: -9, z: 0.5, r: 1.6, solid: true },
  { kind: 'sortStand', id: 'sort', act: 'sort', group: 'sort', x: 9, z: 0.5, r: 1.7, solid: true },
  { kind: 'pebblePath', id: 'pattern', act: 'pattern', group: 'pattern', x: 0, z: -9.5, r: 1.8, solid: true },
  { kind: 'pier', id: 'fish', act: 'fish', group: 'fish', x: 25, z: -4, r: 1.2 },
  // trees round the edge, well clear of every station
  { kind: 'treeOak', x: -19, z: -12, r: 1.1, s: 2.2, a: 0.9, solid: true },
  { kind: 'treeFat', x: 13, z: -18, r: 1.1, s: 2.1, a: 2.2, solid: true },
  { kind: 'treePine', x: -8, z: -22, r: 1.0, s: 2.3, a: 0.4, solid: true },
  { kind: 'treePalm', x: -20, z: 11, r: 0.8, s: 2.4, a: 1.6, solid: true },
  { kind: 'treePalmTall', x: 18, z: 13, r: 0.8, s: 2.2, a: 0.3, solid: true },
  { kind: 'bushLarge', x: -24, z: -1, r: 1.0, s: 2.0, a: 1.2, solid: true },
  { kind: 'bush', x: 17, z: -9, r: 0.7, s: 2.0, a: 2.6, solid: true },
  { kind: 'rockSmall', x: 10, z: 18, r: 0.6, s: 2.0, a: 0.7, solid: true },
  // flowers and grass: walk straight through them
  { kind: 'flowerRed', x: -5, z: 9, s: 2.2, a: 0.3 },
  { kind: 'flowerYellow', x: 5, z: 9.5, s: 2.2, a: 1.4 },
  { kind: 'flowerPurple', x: -14, z: 6, s: 2.2, a: 2.2 },
  { kind: 'flowerYellow', x: 14, z: 6, s: 2.2, a: 0.8 },
  { kind: 'flowerRed', x: 7, z: -14, s: 2.2, a: 2.9 },
  { kind: 'flowerPurple', x: -12, z: -7, s: 2.2, a: 1.0 },
  { kind: 'grass', x: -6, z: -14, s: 2.4, a: 0.0 },
  { kind: 'grass', x: 13, z: -5, s: 2.4, a: 1.2 },
  { kind: 'grass', x: -12, z: 15, s: 2.4, a: 2.4 },
  { kind: 'mushroom', x: 4, z: 15, s: 2.2, a: 0.5 },
];

export const GAMES_ISLE = {
  id: 'games',
  shape: {
    ISLAND_R: 28,          // island radius before the wobble, world units
    WOBBLE: [[0.05, 2, 0.9], [0.04, 5, 1.1]],   // a little wider east to west, room for the pier off the east beach
    BEACH: 5,              // sand ring width inside the edge
    START: { x: 0, z: 17 }, // where the cat steps off the boat: just up the beach from the dock, out of its reach
  },
  layout: LAYOUT,
};
