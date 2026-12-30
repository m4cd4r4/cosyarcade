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
  { kind: 'dock', id: 'dock', act: 'boat', to: 'home', x: 0, z: 27.4, r: 1.2, top: 2.4 },
  // the plaza: flat paving, walked over
  { kind: 'plaza', x: 0, z: 0, r: 6.8 },
  // the four stations
  { kind: 'pairsTable', id: 'pairs', act: 'pairs', group: 'pairs', x: -10.8, z: 0.5, r: 1.6, solid: true },
  { kind: 'sortStand', id: 'sort', act: 'sort', group: 'sort', x: 10.8, z: 0.5, r: 1.7, solid: true },
  { kind: 'pebblePath', id: 'pattern', act: 'pattern', group: 'pattern', x: 0, z: -11.2, r: 1.8, solid: true },
  { kind: 'pier', id: 'fish', act: 'fish', group: 'fish', x: 30.9, z: 6, r: 1.2 },
  // the indoor playground: a wooden whale, its door facing the viewer (the room inside is islands/whale.js), and by it what the cat
  // can carry in (whalesim.js): water from the pump, an apple, a ball.
  { kind: 'whale', id: 'whale', group: 'whale', x: -15.3, z: -8.8, r: 2.4, solid: true },
  { kind: 'whaleBlock', group: 'whale', x: -17.8, z: -8.8, r: 1.6, solid: true },
  { kind: 'whaleBlock', group: 'whale', x: -12.6, z: -8.8, r: 1.6, solid: true },
  { kind: 'whaleDoor', id: 'whale-door', act: 'door', to: 'whale', group: 'whale', x: -15.3, z: -5.6, r: 0.9, top: 2.5 },
  { kind: 'whalePump', id: 'pump', act: 'carry', gives: 'water', group: 'whale', x: -21.4, z: -5.4, r: 0.8, solid: true },
  { kind: 'whaleCrate', id: 'crate', act: 'carry', gives: 'apple', group: 'whale', x: -23, z: -1.8, r: 0.8, solid: true },
  { kind: 'whaleBox', id: 'ballbox', act: 'carry', gives: 'ball', group: 'whale', x: -20, z: 0.8, r: 0.8, solid: true },
  // the arcade machine at the end of the track: into its screen, and every island is made of squares (arcadegame.js)
  { kind: 'arcade', id: 'arcade', act: 'arcade', group: 'arcade', x: 16, z: -10, r: 1.4, solid: true },
  // trees round the edge, well clear of every station
  { kind: 'treeOak', x: -21.5, z: -17, r: 1.1, s: 2.2, a: 0.9, solid: true },
  { kind: 'treeFat', x: 15.5, z: -21.5, r: 1.1, s: 2.1, a: 2.2, solid: true },
  { kind: 'treePine', x: -9, z: -25, r: 1.0, s: 2.3, a: 0.4, solid: true },
  { kind: 'treePine', x: 25.5, z: -11, r: 1.0, s: 2.0, a: 1.4, solid: true },
  { kind: 'treePalm', x: -23.5, z: 12, r: 0.8, s: 2.4, a: 1.6, solid: true },
  { kind: 'treePalmTall', x: -26, z: -6.5, r: 0.8, s: 2.2, a: 0.3, solid: true },
  { kind: 'bushLarge', x: -27, z: 1.5, r: 1.0, s: 2.0, a: 1.2, solid: true },
  { kind: 'bush', x: 23, z: -5, r: 0.7, s: 2.0, a: 2.6, solid: true },
  { kind: 'rockSmall', x: 11.5, z: 21.5, r: 0.6, s: 2.0, a: 0.7, solid: true },
  // flowers and grass: walk straight through them
  { kind: 'flowerRed', x: -6, z: 11.5, s: 2.2, a: 0.3 },
  { kind: 'flowerYellow', x: 6, z: 12, s: 2.2, a: 1.4 },
  { kind: 'flowerPurple', x: -17, z: 7.5, s: 2.2, a: 2.2 },
  { kind: 'flowerYellow', x: 17, z: 9.5, s: 2.2, a: 0.8 },
  { kind: 'flowerRed', x: 7.5, z: -17, s: 2.2, a: 2.9 },
  { kind: 'flowerPurple', x: -7.5, z: -17, s: 2.2, a: 1.0 },
  { kind: 'grass', x: -6, z: -20, s: 2.4, a: 0.0 },
  { kind: 'grass', x: 16, z: -3, s: 2.4, a: 1.2 },
  { kind: 'grass', x: -14, z: 18, s: 2.4, a: 2.4 },
  { kind: 'mushroom', x: 5, z: 19, s: 2.2, a: 0.5 },
];

export const GAMES_ISLE = {
  id: 'games',
  shape: {
    ISLAND_R: 33,          // island radius before the wobble, world units
    WOBBLE: [[0.05, 2, 0.9], [0.04, 5, 1.1]],   // a little wider east to west, room for the pier off the east beach
    BEACH: 5,              // sand ring width inside the edge
    START: { x: 0, z: 21 }, // where the cat steps off the boat: just up the beach from the dock, out of its reach
  },
  layout: LAYOUT,
  // drawn by looks/wood.js, nothing solid. paths: toy train track, from the dock to the plaza and on to every station
  paths: [{ to: [[0, 28.2], [0, 17], [0, 7]], w: 1.05 }, { to: [[-6.4, 2.6], [-10.8, 4.2], [-14.9, 1.2], [-15.3, -4.7]], w: 0.95 }, { to: [[6.4, 2.6], [10.8, 4.2], [20, 4.4], [31, 6]], w: 0.95 },
    { to: [[0, -6.8], [0, -9.2]], w: 0.95 }, { to: [[4.9, -4.8], [10, -6.6], [16, -7.4]], w: 0.95 }],
  // hills of stacked plywood, walked over: x, z, how far out, how many sheets
  hills: [[-21.5, -17.5, 5.6, 3], [15.5, -22, 5.8, 3], [-9, -25.4, 4.2, 2], [25, -11.5, 4.4, 2], [-23.5, 12.5, 4.6, 2], [-26, -6.8, 3.2, 1]],
};
