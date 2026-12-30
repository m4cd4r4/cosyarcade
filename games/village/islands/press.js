// The press house on Stable Isle: data only. A room behind a door, like the café (islands/cafe.js), so the same fields; the rules are
// presssim.js, the show pressgame.js, the drawing pressprops.js (looks/presshouse.js in paper). Outside it is a giant flower press
// (islands/stable.js `pressHouse`).
//   act 'press' = lay a thing on the bed, or jump on it; 'hang' = put the sheet on this model (`place`: sail, blanket, walls)
//   Places are metres from the middle of the room, heights from its floor:
//   press.beds: where the two things lie, from the press's middle; bed: how high; top: how high the board's top is before a jump and
//   after each one; open: where it waits while things are laid in; hop: where the cat lands when it is done
const ROOM = { x0: -9, x1: 9, z0: -5, z1: 5 };
const model = (id, place, x, z, r = 1.3) => ({ kind: 'pressModel', id, act: 'hang', place, group: id, x, z, r, solid: true, top: 2.6, ring: 1.7 });
const LAYOUT = [
  { kind: 'pressShell', id: 'shell', x: 0, z: 0 },
  { kind: 'exitDoor', id: 'exit', act: 'exit', group: 'exit', x: 0, z: 4.8, r: 0.9, top: 2.9 },
  { kind: 'flowerPress', id: 'press', act: 'press', group: 'press', x: 0, z: -1.7, r: 1.75, solid: true, top: 3.2, ring: 2.2 },
  model('model-boat', 'sail', -6.2, -1.6),
  model('model-horse', 'blanket', 6.2, -1.6),
  model('model-stable', 'walls', 5.6, 2.9, 1.2),
];

export const PRESS = {
  id: 'press',
  indoor: true,
  out: { to: 'stable' },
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
  press: { beds: [[-0.62, 0.05], [0.62, -0.05]], bed: 0.72, open: 3.0, top: [1.75, 1.42, 1.16, 0.98], hop: [2.6, -0.2] },
  cam: { look: { x: 0, y: 1.6, z: -0.2 }, up: 15, back: 17, fitW: 20.5, fitD: 14.5, minD: 18, maxD: 32 },
};
