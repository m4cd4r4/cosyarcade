// The house on Home Isle: data only (phase 3). Not an island but a scene the island loader builds the same way:
// the door on Home Isle loads it, its own front door goes back out. A cutaway dollhouse (ruling 2026-11-22): the
// front wall is cut away, every room is in view and the camera is fixed (game.js aims it from `cam`).
// shape = merged over sim.js TUNING like an island's; ROOM makes the floor a rectangle (sim.js settle), and the
// spacious numbers are a room's, not an island's (furniture sits closer than fruit trees).
// layout fields as islands/home.js; act 'exit' = the front door out, 'bed' = make it, then sleep; 'lamp',
// 'story' (the bookshelf), 'pyjamas' (the wardrobe) = the bedtime routine; 'bin' = a toy tub of one colour;
// 'cook' = the stove; 'eat' = the table; 'wash' = the sink; 'broom' = take the broom, or put it back (pawsgame.js); 'book' = the
// picture book on its stand (phase 8, bookui.js). Toys on the floor are things of their own (game.js).
//
// Rooms: the bedroom on the left (x < 0), the kitchen on the right, a part wall between them from the back to
// PART_Z, open at the front so the cat walks round its end. Bathroom, laundry and living room come in phase 3b.

const ROOM = { x0: -12, x1: 12, z0: -5.5, z1: 5.5 };
const PART = { x: 0, z0: ROOM.z0, z1: 0.5, POST_R: 0.32, STEP: 0.55 };   // the part wall: its line, how far it runs, its posts
const partPosts = () => {
  const out = [];
  for (let z = PART.z0 + PART.POST_R; z <= PART.z1 + 1e-6; z += PART.STEP) out.push({ kind: 'post', x: PART.x, z: +z.toFixed(2), r: PART.POST_R, solid: true });
  return out;
};

// The toy tubs, one per colour (BIN_COLOURS order); a younger child's toys use only the first two.
export const BIN_COLOURS = ['red', 'blue', 'yellow'];
const LAYOUT = [
  { kind: 'shell', id: 'shell', x: 0, z: 0 },                       // floor, walls, windows, part wall (drawn only)
  ...partPosts(),
  { kind: 'exitDoor', id: 'exit', act: 'exit', group: 'exit', x: 0, z: 5.3, r: 0.9, top: 2.9 },
  // the bedroom: the bed with the lamp and bookshelf along the back wall, the wardrobe in the corner (the bedtime group)
  { kind: 'catBed', id: 'bed', act: 'bed', group: 'bedtime', x: -7.5, z: -2.7, r: 1.5, solid: true, top: 1.5, ring: 2.0 },
  { kind: 'post', group: 'bedtime', x: -7.5, z: -4.3, r: 1.3, solid: true },   // the head of the bed (a second solid, so the long bed is walked round)
  { kind: 'lamp', id: 'lamp', act: 'lamp', group: 'bedtime', x: -4.6, z: -4.8, r: 0.5, solid: true, top: 2.3 },
  { kind: 'bookshelf', id: 'books', act: 'story', group: 'bedtime', x: -2.2, z: -4.6, r: 0.9, solid: true, top: 2.9 },
  { kind: 'wardrobe', id: 'wardrobe', act: 'pyjamas', group: 'bedtime', x: -10.9, z: -3.9, r: 1.0, solid: true, top: 3.3 },
  { kind: 'rug', x: -6, z: 1.6 },
  // the furniture chest at the front of the bedroom (phase 5): the pieces bought at Critter Village's swap stall, to place on
  // the floor squares below. Low, so it hides nothing from the camera, and open on every side (by the wardrobe it shut the
  // wardrobe off: the cat reaches that from the south).
  { kind: 'chest', id: 'chest', act: 'chest', group: 'chest', x: -6.5, z: 4.5, r: 0.55, solid: true, top: 1.3 },
  // the toy tubs down the left wall
  ...BIN_COLOURS.map((c, i) => ({ kind: 'bin', id: 'bin-' + c, act: 'bin', colour: c, group: 'toys', x: -10.9, z: 0.6 + i * 1.6, r: 0.6, solid: true, top: 1.2 })),
  // the kitchen: the stove with its counter (the chopping board), the sink with its rack, the table
  { kind: 'stove', id: 'stove', act: 'cook', group: 'cook', x: 3.6, z: -4.6, r: 1.0, solid: true, top: 2.0 },
  { kind: 'counter', group: 'cook', x: 6.3, z: -4.7, r: 0.9, solid: true },
  { kind: 'sink', id: 'sink', act: 'wash', group: 'wash', x: 9.5, z: -4.6, r: 1.0, solid: true, top: 1.9 },
  { kind: 'rack', group: 'wash', x: 11.3, z: -4.7, r: 0.6, solid: true },
  { kind: 'table', id: 'table', act: 'eat', group: 'table', x: 6, z: 1.3, r: 1.3, solid: true, top: 1.7, ring: 1.9 },
  // the stairs up (phase 3b), along the kitchen's right wall; they open with the first upstairs room (housesim.js canClimb)
  { kind: 'stairs', id: 'stairs', act: 'stairs', group: 'stairs', x: 10.9, z: 1.4, r: 1.0, solid: true, top: 2.4 },
  // the broom (phase 3b) on its hook in the kitchen's front-left corner, by the front door: it sweeps muddy paw prints away
  { kind: 'broom', id: 'broom', act: 'broom', group: 'broom', x: 2.7, z: 4.4, r: 0.5, solid: true, top: 2.9 },
  // the picture book on its stand (phase 8): at the kitchen's front, between the broom and the corner, low so it hides nothing
  { kind: 'bookStand', id: 'book', act: 'book', group: 'book', x: 5.4, z: 4.5, r: 0.5, solid: true, top: 1.6 },
];

// Where tipped-out toys land: open floor in the bedroom, clear of the furniture and of each other (tested).
const TOY_SPOTS = [
  { x: -8.6, z: 0.9 }, { x: -6.3, z: 2.9 }, { x: -4.4, z: 0.6 }, { x: -2.6, z: 3.3 },
  { x: -8.0, z: 4.0 }, { x: -5.6, z: -0.6 }, { x: -2.3, z: 1.1 }, { x: -4.8, z: 4.4 },
];

// The floor squares a piece of furniture can stand on (phase 5, decorating): open floor in the bedroom and the kitchen, each
// with room for the cat to walk between it and every other solid, clear of the doors, the stairs, the bed's ring and the toys'
// floor spots, so a room full of furniture never shuts anything off (tested). One piece a square.
const DECOR = [
  { id: 'b1', room: 'bedroom', x: -7.5, z: 2.0 }, { id: 'b2', room: 'bedroom', x: -4.5, z: 2.5 }, { id: 'b3', room: 'bedroom', x: -3.25, z: -1.25 },
  { id: 'k1', room: 'kitchen', x: 2.75, z: -1.25 }, { id: 'k2', room: 'kitchen', x: 8.75, z: -1.25 }, { id: 'k3', room: 'kitchen', x: 8.75, z: 4.25 },
];

export const HOUSE = {
  id: 'house',
  indoor: true,
  shape: {
    ROOM,
    START: { x: 0, z: 2.0 },       // inside the front door, between the two rooms, clear of the door frame on screen
    ISLAND_R: 26,                  // the island drawn round the house (seen past the cut-away front)
    WOBBLE: [[0.07, 3, 0.6], [0.04, 5, 1.9]],
    BEACH: 5,
    SPOT_GAP: 1.2,                 // a room's spacious numbers (sim.js spaciousFaults): furniture of different jobs keeps this apart, edge to edge
    SPOT_CLEAR: 0.8,               // and plain furniture (the part wall) this far from every job
  },
  layout: LAYOUT,
  toySpots: TOY_SPOTS,
  decor: DECOR,
  part: PART,
  // The fixed camera: it looks at `look` along a slope of `up` over `back`, from as far as it needs to fit `fitW` across
  // (and `fitD` deep), never nearer than minD; a tall screen keeps maxD and pans along x after the cat instead.
  cam: { look: { x: 0, y: 1.2, z: 0.4 }, up: 15, back: 17, fitW: 26.5, fitD: 15, minD: 20, maxD: 34 },
};
