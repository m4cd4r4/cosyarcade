// Home Isle: data only (phase 0). The island loader (games/village/game.js loadIsland) builds a
// scene from this and disposes it again, so later islands are more files like this one.
// shape = the island outline and start point (merged over sim.js TUNING for this island);
// layout = hand-placed props (see sim.js for the fields).
// Hand-placed props. solid ones block walking; r is the blocking radius.
// kind = the model to show (see game.js MODELS); s = scale; a = yaw.
// act = what the action button does here ('shake' a fruit tree, 'door' to sleep, 'basket' to empty the pocket, 'plant' a garden square, 'boat' to sail to the island in `to`); fruit = what it grows; id names it in the save.

// Garden beds (phase 1): each is a block of soil squares, COLS across and ROWS deep, SQUARE units wide.
// A square is a prop of its own (kind 'soil', act 'plant'); its id is stable and names it in the save:
// bed letter + number, counting along the rows from the back left (a1 a2 a3 / a4 a5 a6). The wooden
// frame (kind 'bed') is only drawn, never walked into: the cat walks over soil.
// ROW_PITCH is wider than a square, so the plants in the back row are not hidden behind the front row from the camera.
const GARDEN = { SQUARE: 1.6, ROW_PITCH: 2.2, COLS: 3, ROWS: 2, BEDS: [{ id: 'a', x: 6, z: 1 }, { id: 'b', x: 6, z: 7.7 }] };
function bedProps({ SQUARE, ROW_PITCH, COLS, ROWS, BEDS }) {
  const out = [];
  for (const b of BEDS) {
    out.push({ kind: 'bed', id: 'bed-' + b.id, bed: b.id, x: b.x, z: b.z, w: COLS * SQUARE, d: (ROWS - 1) * ROW_PITCH + SQUARE });
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        out.push({ kind: 'soil', id: b.id + (r * COLS + c + 1), bed: b.id, group: 'garden', act: 'plant', x: b.x + (c - (COLS - 1) / 2) * SQUARE, z: b.z + (r - (ROWS - 1) / 2) * ROW_PITCH, r: SQUARE / 2, ring: 0.95 });
      }
    }
  }
  return out;
}

// Built to the spacious rule (sim.js spaciousFaults, tested): the house with its door and basket is one
// group, the two beds another next to it, and every fruit tree stands alone with open grass all round.
const LAYOUT = [
  // trees, a wide ring of fruit trees inland and palms near the beach
  { kind: 'treeOak', x: -24, z: -6, id: 't1', act: 'shake', fruit: 'apple', r: 1.1, s: 2.2, a: 0.3, solid: true },
  { kind: 'treeOak', x: 19, z: -8, id: 't2', act: 'shake', fruit: 'apple', r: 1.1, s: 2.4, a: 1.2, solid: true },
  { kind: 'treeFat', x: -6, z: -21, r: 1.1, s: 2.2, a: 2.0, solid: true },
  { kind: 'treeFat', x: 22, z: 13, id: 't3', act: 'shake', fruit: 'orange', r: 1.1, s: 2.0, a: 0.8, solid: true },
  { kind: 'treeDefault', x: -21, z: 9, r: 1.0, s: 2.2, a: 2.6, solid: true },
  { kind: 'treeDefault', x: -1, z: -9, id: 't4', act: 'shake', fruit: 'pear', r: 1.0, s: 2.0, a: 1.7, solid: true },
  { kind: 'treePine', x: -12, z: -29, r: 1.0, s: 2.4, a: 0.1, solid: true },
  { kind: 'treePine', x: 9, z: -30, r: 1.0, s: 2.2, a: 2.2, solid: true },
  { kind: 'treePalm', x: -30, z: 13, r: 0.8, s: 2.4, a: 0.5, solid: true },
  { kind: 'treePalm', x: 29, z: 17, r: 0.8, s: 2.4, a: 2.9, solid: true },
  { kind: 'treePalmTall', x: 32, z: -7, r: 0.8, s: 2.2, a: 1.1, solid: true },
  { kind: 'treePalmTall', x: -31, z: -11, r: 0.8, s: 2.2, a: 4.0, solid: true },
  // the house (code-drawn): a solid shell, the door spot in front of it, and the basket by the door
  { kind: 'house', id: 'house', group: 'home', x: -8, z: 2, r: 3.2, solid: true },
  { kind: 'door', id: 'door', group: 'home', act: 'door', x: -8, z: 4.6, r: 0.9, top: 2.6 },
  { kind: 'basket', id: 'basket', group: 'home', act: 'basket', x: -4.3, z: 4.5, r: 0.55, solid: true },
  // today's jobs' sign (phase 7), on the door's other side from the basket: the action opens the day's board on screen
  { kind: 'jobSign', id: 'jobs', group: 'home', act: 'jobs', x: -11.5, z: 7.5, r: 0.5, solid: true, top: 2.4 },
  // garden beds, next to the house across open grass (squares are walked over, not into)
  ...bedProps(GARDEN),
  // the dock on the south beach, straight down from the start point (drawn in code, runs out to sea along +z); its boat sails to `to`
  { kind: 'dock', id: 'dock', act: 'boat', to: 'stable', x: 0, z: 35.5, r: 1.2, top: 2.4 },
  // the second dock (phase 5), further west along the same beach: its boat sails to Critter Village. Each dock goes to one
  // island, so the child picks by walking to it; the sign at each dock's foot shows where it goes (dock.js)
  { kind: 'dock', id: 'dock-village', act: 'boat', to: 'village', x: -15, z: 35, r: 1.2, top: 2.4 },
  // the third dock (phase 6), as far east as the second is west: its boat sails to Games Isle
  { kind: 'dock', id: 'dock-games', act: 'boat', to: 'games', x: 15, z: 35, r: 1.2, top: 2.4 },
  // rocks
  { kind: 'rockLargeA', x: -25, z: -20, r: 1.6, s: 2.0, a: 0.4, solid: true },
  { kind: 'rockLargeC', x: 20, z: -20, r: 1.6, s: 2.0, a: 2.1, solid: true },
  { kind: 'rockTall', x: 0, z: -35, r: 1.2, s: 2.0, a: 0.9, solid: true },
  { kind: 'rockSmall', x: -9, z: 22, r: 0.6, s: 2.0, a: 1.4, solid: true },
  { kind: 'rockSmall', x: 13, z: 25, r: 0.6, s: 2.0, a: 3.1, solid: true },
  // bushes
  { kind: 'bushLarge', x: -16, z: 6, r: 1.0, s: 2.0, a: 0.2, solid: true },
  { kind: 'bushLarge', x: 27, z: -14, r: 1.0, s: 2.0, a: 1.9, solid: true },
  { kind: 'bush', x: 15, z: 17, r: 0.7, s: 2.0, a: 0.7, solid: true },
  { kind: 'bush', x: -17, z: -4, r: 0.7, s: 2.0, a: 2.4, solid: true },
  // flowers, grass and mushrooms: walk straight through them
  { kind: 'flowerRed', x: -11, z: 11, s: 2.2, a: 0.0 },
  { kind: 'flowerYellow', x: 1, z: 5, s: 2.2, a: 1.0 },
  { kind: 'flowerPurple', x: -9, z: -13, s: 2.2, a: 2.0 },
  { kind: 'flowerYellow', x: 14, z: -3, s: 2.2, a: 0.5 },
  { kind: 'flowerRed', x: 14, z: 13, s: 2.2, a: 1.5 },
  { kind: 'flowerPurple', x: -15, z: 16, s: 2.2, a: 2.5 },
  { kind: 'flowerRed', x: 8, z: -19, s: 2.2, a: 3.0 },
  { kind: 'flowerYellow', x: -24, z: -12, s: 2.2, a: 0.3 },
  { kind: 'flowerPurple', x: 25, z: 2, s: 2.2, a: 1.2 },
  { kind: 'flowerRed', x: -3, z: 22, s: 2.2, a: 2.1 },
  { kind: 'mushroom', x: -14, z: -23, s: 2.2, a: 0.0 },
  { kind: 'mushroom', x: 18, z: -21, s: 2.2, a: 1.0 },
  { kind: 'grass', x: -4, z: -5, s: 2.4, a: 0.0 },
  { kind: 'grass', x: 5, z: -13, s: 2.4, a: 1.0 },
  { kind: 'grass', x: -17, z: 21, s: 2.4, a: 2.0 },
  { kind: 'grass', x: 23, z: 15, s: 2.4, a: 3.0 },
  { kind: 'grass', x: -27, z: 3, s: 2.4, a: 0.6 },
  { kind: 'grass', x: 6, z: 17, s: 2.4, a: 1.8 },
];

// Today's jobs' presents (phase 7, slice 2; presentgame.js builds them, only once the save says so). box: where a finished
// board's wrapped box waits, by the house door (group home: clear of the door, the basket and the sign); windmill: the
// garden's windmill gift, between the beds and the playground (walked through, like a flower); swing and slide: the first big
// present, a playground by the garden (one group, solid, each an action spot). Kept to the spacious rule like LAYOUT (tested).
const PRESENTS = {
  box: { id: 'present', group: 'home', x: -7.4, z: 8.4, r: 0.6 },
  windmill: { x: 10.6, z: 4.3 },
  swing: { kind: 'swing', id: 'swing', group: 'play', act: 'swing', x: 15.5, z: 1.5, r: 1.5, solid: true, top: 3.3 },
  slide: { kind: 'slide', id: 'slide', group: 'play', act: 'slide', x: 15.5, z: 8, r: 1.4, solid: true, top: 2.4 },
};

// The bugs' perches (phase 8; booksim.js draws which bugs sit where): existing flowers and small rocks, each well clear of every
// action spot and out of reach of the start point (the spacious rule's perch check, tested). prop = what the perch is, which says
// which bugs sit on it (sim.js TUNING.BOOK.BUGS): ladybird and butterfly on a flower, the snail on a rock.
const PERCHES = [
  { x: -9, z: -13, prop: 'flower' }, { x: -15, z: 16, prop: 'flower' }, { x: 8, z: -19, prop: 'flower' }, { x: 25, z: 2, prop: 'flower' },
  { x: -3, z: 22, prop: 'flower' }, { x: -9, z: 22, prop: 'rock' }, { x: 13, z: 25, prop: 'rock' },
];

export const HOME = {
  id: 'home',
  presents: PRESENTS,
  perches: PERCHES,
  shape: {
    ISLAND_R: 42,          // island radius before the wobble, world units (30 until phase 2: about double the area)
    WOBBLE: [[0.07, 3, 0.6], [0.04, 5, 1.9]], // edge = R * (1 + sum a * sin(k * angle + phase))
    BEACH: 6,              // sand ring width inside the edge
    START: { x: 0, z: 10 }, // where the cat starts, on open grass in front of the house and garden
  },
  layout: LAYOUT,
  garden: GARDEN,
};
