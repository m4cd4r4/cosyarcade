// The indoor playground on Games Isle: data only. A room behind a door, like the café (islands/cafe.js), so the same fields; the rules
// are whalesim.js, the show whalegame.js, the drawing whaleprops.js (looks/woodwhale.js in wood). Outside it is a pull-along wooden
// whale with a door in its side (islands/games.js `whale`); inside, the head is on the left and the blowhole is over the drum.
//   act 'slide' = up the steps and down the tongue; 'drum' = bounce on the belly; 'climb' = up the rib and out of the blowhole
//   Places are metres from the middle of the room, heights from its floor:
//   steps, tongue: the way up and the slide; off: where a slide ends; drum; rungs, hole: the ladder up the rib and the blowhole;
//   run: the marbles' way down the wall and into the cup under the blowhole; drops: where a thing carried in flies to
const ROOM = { x0: -10, x1: 10, z0: -5, z1: 5 };
const block = (group, x, z, r) => ({ kind: 'whaleBlock', group, x, z, r, solid: true });
const LAYOUT = [
  { kind: 'whaleShell', id: 'shell', x: 0, z: 0 },
  { kind: 'exitDoor', id: 'exit', act: 'exit', group: 'exit', x: 0, z: 4.8, r: 0.9, top: 2.9 },
  { kind: 'whaleTongue', id: 'tongue', act: 'slide', group: 'tongue', x: -3.7, z: -2.5, r: 0.95, solid: true, top: 3.2, ring: 1.3 },
  block('tongue', -5.4, -3.3, 0.9), block('tongue', -7, -2.3, 1), block('tongue', -7.9, -0.4, 1), block('tongue', -7.7, 1.5, 1),
  { kind: 'whaleDrum', id: 'drum', act: 'drum', group: 'drum', x: 1.4, z: -0.3, r: 1.6, solid: true, top: 1.3, ring: 2 },
  { kind: 'whaleLadder', id: 'ladder', act: 'climb', group: 'ladder', x: 6.7, z: -2.8, r: 0.8, solid: true, top: 2.9, ring: 1.2 },
];

export const WHALE = {
  id: 'whale',
  indoor: true,
  afloat: true,                                   // in wood it lies in the sea, not on a lawn
  out: { to: 'games' },
  shape: {
    ROOM,
    START: { x: 0, z: 2.6 },
    ISLAND_R: 26,
    WOBBLE: [[0.07, 3, 0.6], [0.04, 5, 1.9]],
    BEACH: 5,
    SPOT_GAP: 1.2,
    SPOT_CLEAR: 0.8,
  },
  layout: LAYOUT,
  steps: [[-3.7, 0, -1.2], [-3.7, 0.9, -2.0], [-3.7, 1.8, -2.7], [-3.7, 2.7, -3.4]],
  tongue: [[-3.7, 2.7, -3.4], [-5.0, 2.45, -3.45], [-6.5, 1.8, -2.8], [-7.6, 1.08, -1.4], [-7.95, 0.58, 0.2], [-7.7, 0.36, 1.6], [-7.0, 0.5, 2.7]],
  off: [-5.3, 0, 3.2],
  drum: { x: 1.4, y: 0.62, z: -0.3, r: 1.5 },
  rungs: [[6.7, 0, -2.0], [6.7, 0.9, -2.7], [6.55, 2.0, -3.05], [6.0, 3.2, -3.1], [5.0, 4.2, -2.8], [3.8, 4.55, -2.5]],
  hole: [3.2, 5.0, -2.5],
  run: [[0.1, 4.25, -4.4], [8.4, 3.6, -4.4], [8.8, 3.2, -4.4], [8.4, 2.95, -4.4], [0.4, 2.3, -4.4], [0, 1.95, -4.4], [0.4, 1.7, -4.4], [3.2, 1.25, -4.2], [3.2, 1.0, -2.5]],
  drops: { water: [-4.2, 3.75, -4.25], apple: [-1.6, 4.4, -3.2], ball: [0.1, 4.6, -4.4] },
  cam: { look: { x: 0, y: 1.9, z: -0.4 }, up: 15, back: 17, fitW: 22.5, fitD: 15, minD: 18, maxD: 33 },
};
