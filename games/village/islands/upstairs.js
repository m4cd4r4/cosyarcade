// Upstairs in the house on Home Isle: data only (phase 3b). Like the house, a scene the island loader builds: the
// stairs in the kitchen load it, the stairwell up here goes back down. A cutaway with its own fixed camera, every room
// on this floor in view: the living room on the left, the laundry in the middle, the bathroom on the right (over the
// kitchen, where the stairs come up). Each room opens at its hearts (sim.js TUNING.HOUSE.ROOM_HEARTS, housesim.js).
// A back row of rooms on the ground floor was tried first and was too small on screen (PROJECT-PLAN.md, phase 3b).
// layout fields as islands/home.js; act 'down' = the stairwell back to the ground floor.

const ROOM = { x0: -12, x1: 12, z0: -5.5, z1: 5.5 };
const POST_R = 0.32, STEP = 0.55;
// The part walls between the rooms: from the back wall to z1, open at the front so the cat walks round their ends.
const PARTS = [{ x: -4, z0: ROOM.z0, z1: 0.5 }, { x: 4, z0: ROOM.z0, z1: 0.5 }];
const ROOMS = [{ id: 'living', x0: -12, x1: -4 }, { id: 'laundry', x0: -4, x1: 4 }, { id: 'bath', x0: 4, x1: 12 }];
const posts = () => {
  const out = [];
  for (const P of PARTS) for (let z = P.z0 + POST_R; z <= P.z1 + 1e-6; z += STEP) out.push({ kind: 'post', x: P.x, z: +z.toFixed(2), r: POST_R, solid: true });
  return out;
};

// Where the stairs come up: over the ground floor's stairs (islands/house.js STAIRS).
export const WELL = { x: 10.9, z: 1.4 };
// A low baby gate across the open front of a room that is still locked: it carries its part wall on from z0 to the
// front of the floor. Its posts are solid only while the room is locked (housesim.js gateSolids), so they are not in
// the layout; the gate's thing is (act 'gate': a press shows the hearts the room opens at, as the boat does).
const GATES = [{ room: 'laundry', x: 4, z0: 0.5, z1: ROOM.z1 }, { room: 'living', x: -4, z0: 0.5, z1: ROOM.z1 }];
const LAYOUT = [
  { kind: 'upShell', id: 'upShell', x: 0, z: 0 },                  // floor, walls, windows, part walls (drawn only)
  ...posts(),
  { kind: 'stairsDown', id: 'down', act: 'down', group: 'stairs', x: WELL.x, z: WELL.z, r: 1.2, solid: true, top: 1.2 },
  ...GATES.map((g) => ({ kind: 'gate', id: 'gate-' + g.room, act: 'gate', room: g.room, group: 'gate-' + g.room, x: g.x, z: 3.0, r: 0.6, top: 1.3 })),
  // the bathroom: the bath along the back wall (two more solids so its long ends are walked round), the basin with its mirror
  { kind: 'bath', id: 'bath', act: 'bath', group: 'bath', x: 9.6, z: -4.6, r: 1.1, solid: true, top: 1.3, ring: 1.6 },
  { kind: 'post', group: 'bath', x: 8.8, z: -4.6, r: 0.7, solid: true },
  { kind: 'post', group: 'bath', x: 10.4, z: -4.6, r: 0.7, solid: true },
  { kind: 'basin', id: 'basin', act: 'teeth', group: 'basin', x: 5.9, z: -4.8, r: 0.7, solid: true, top: 2.1 },
  // the laundry: the washing machine against the back wall with the basket beside it (a press at either loads the washer),
  // the airer out in the room where hung things are in view
  { kind: 'washer', id: 'washer', act: 'washer', group: 'washer', x: -1.6, z: -4.4, r: 1.15, solid: true, top: 2.2, ring: 1.6 },
  { kind: 'hamper', id: 'hamper', act: 'washer', group: 'washer', x: 0.35, z: -4.6, r: 0.75, solid: true, top: 1.5 },
  { kind: 'airer', id: 'airer', act: 'airer', group: 'airer', x: 1.7, z: -1.6, r: 1.1, solid: true, top: 2.7, ring: 1.6 },
  // the living room: the sofa along the back wall (two more solids for its long ends), the coffee table with the jigsaw out
  // in the room on its rug, with room to stand between them
  { kind: 'sofa', id: 'sofa', act: 'nap', group: 'sofa', x: -8.2, z: -4.35, r: 1.1, solid: true, top: 2.0, ring: 2.2 },
  { kind: 'post', group: 'sofa', x: -10.0, z: -4.45, r: 0.95, solid: true },
  { kind: 'post', group: 'sofa', x: -6.4, z: -4.45, r: 0.95, solid: true },
  { kind: 'coffeeTable', id: 'jigsaw', act: 'jigsaw', group: 'jigsaw', x: -8.2, z: 0.6, r: 1.55, solid: true, top: 1.1, ring: 2.0 },
  // the living room's furniture chest (phase 5): the same bag as the bedroom's chest, so a piece never has to be carried upstairs
  { kind: 'chest', id: 'chest-up', act: 'chest', group: 'chest', x: -11.3, z: -1.5, r: 0.55, solid: true, top: 1.3 },
];
// The living room's floor squares for furniture (phase 5): as the ground floor's (islands/house.js DECOR), along the front.
const DECOR = [{ id: 'l1', room: 'living', x: -10.75, z: 4.0 }, { id: 'l2', room: 'living', x: -7.75, z: 4.5 }];

export const UPSTAIRS = {
  id: 'upstairs',
  indoor: true,
  shape: {
    ROOM,
    START: { x: 8.4, z: 2.8 },     // at the top of the stairs, beside the stairwell
    ISLAND_R: 26,
    WOBBLE: [[0.07, 3, 0.6], [0.04, 5, 1.9]],
    BEACH: 5,
    SPOT_GAP: 1.2,
    SPOT_CLEAR: 0.8,
  },
  layout: LAYOUT,
  decor: DECOR,
  parts: PARTS,
  rooms: ROOMS,
  gates: GATES,
  cam: { look: { x: 0, y: 1.2, z: 0.4 }, up: 15, back: 17, fitW: 26.5, fitD: 15, minD: 20, maxD: 34 },
};
