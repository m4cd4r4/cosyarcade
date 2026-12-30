// The café on Critter Village: data only. A room behind a door, like the house (islands/house.js), so the same fields; the rules are
// cafesim.js, the show cafegame.js, the drawing cafeprops.js (looks/feltcafe.js in felt). The building outside is a giant teapot
// (islands/village.js `cafe`).
//   out: where the front door leads: the island, whose prop with act 'door' the cat comes out of
//   act 'pot' = drop something in the pot, or stir it; 'feed' = give the dish to whoever sits at that table (`seat`: 0, 1, 2 for the
//   guests, 'cat' for the cat's own table); slots = where the burp bubbles come to rest under the ceiling
const ROOM = { x0: -9, x1: 9, z0: -5, z1: 5 };

const table = (id, seat, x, z) => ({ kind: 'cafeTable', id, act: 'feed', seat, group: id, x, z, r: 1.15, solid: true, top: 1.6, ring: 1.6 });
const LAYOUT = [
  { kind: 'cafeShell', id: 'shell', x: 0, z: 0 },
  { kind: 'exitDoor', id: 'exit', act: 'exit', group: 'exit', x: 0, z: 4.8, r: 0.9, top: 2.9 },
  { kind: 'cafePot', id: 'pot', act: 'pot', group: 'pot', x: 0, z: -2.7, r: 1.35, solid: true, top: 2.7, ring: 1.8 },
  { kind: 'cafeShelf', id: 'larder', group: 'pot', x: -3.1, z: -4.3, r: 0.7, solid: true },
  table('table-a', 0, -6.3, -0.4),
  table('table-b', 1, 6.3, -0.4),
  table('table-c', 2, 5.4, 3.3),
  table('table-cat', 'cat', -5.4, 3.3),
];

// Two rows of six, high in the room: the back row over the wall, the front row just below it on screen.
const SLOTS = Array.from({ length: 12 }, (_, i) => ({ x: -6.9 + (i % 6) * 2.76 + (i > 5 ? 0.7 : 0) - 0.35, y: i > 5 ? 3.75 : 4.5, z: i > 5 ? -3.3 : -4.1 }));

export const CAFE = {
  id: 'cafe',
  indoor: true,
  out: { to: 'village' },
  shape: {
    ROOM,
    START: { x: 0, z: 1.8 },
    ISLAND_R: 26,
    WOBBLE: [[0.07, 3, 0.6], [0.04, 5, 1.9]],
    BEACH: 5,
    SPOT_GAP: 1.2,
    SPOT_CLEAR: 0.8,
  },
  layout: LAYOUT,
  slots: SLOTS,
  cam: { look: { x: 0, y: 1.6, z: -0.2 }, up: 15, back: 17, fitW: 20.5, fitD: 14.5, minD: 18, maxD: 32 },
};
