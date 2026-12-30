// Stable Isle: data only (phase 2). Reached by the boat from Home Isle's dock once the child has enough
// hearts (sim.js TUNING.ISLAND_HEARTS). Same fields as islands/home.js: shape = outline and start point,
// layout = hand-placed props. Built to the spacious rule from the start (sim.js spaciousFaults, tested).
// act 'boat' = the dock: the action there sails to the island named in `to`. act 'hay' = the hay store: the
// cat takes hay in its paw. act 'trough' = the trough: the cat fills it with a bucket.
// The horse is not in the layout: it wanders the paddock (sim.js) and is a target of its own.

// The paddock: a round yard in the middle of the island. A fence runs round its north side in two arcs with
// the stable between them, so the stable's doorway opens into the yard; the south side is open, a wide way in.
// Each post is a solid prop of its own (the cat cannot squeeze between two); the 'fence' prop only draws them.
// RUNS: [from, to, posts], angles in degrees (0 = east, 90 = south, towards the viewer).
// aside: where the horse stands while the stall is dirty (phase 4), the yard's east side: clear of the piles at the
// stable door, the barrow, the trough and the wash tub, and beside the piles rather than in front of them (the camera
// looks north at the door from the south, so a horse south of the piles would stand between them and the camera).
// face: the heading it turns to while it waits there (0 = towards the viewer), so its head is not over the piles.
const PADDOCK = { x: 0, z: 0, r: 6.5, POST_R: 0.3, RUNS: [[160, 245, 7], [295, 380, 7]], aside: { x: 3.2, z: -1.0, r: 0.4, face: 0 } };
function paddockProps({ x, z, r, POST_R, RUNS }) {
  const runs = RUNS.map(([from, to, n]) => Array.from({ length: n }, (_, i) => {
    const a = (from + (to - from) * i / (n - 1)) * Math.PI / 180;
    return { x: +(Math.cos(a) * r).toFixed(2), z: +(Math.sin(a) * r).toFixed(2) };
  }));
  return [
    { kind: 'paddock', id: 'paddock', group: 'paddock', x, z, r },
    { kind: 'fence', id: 'fence', group: 'paddock', x, z, runs },
    ...runs.flat().map((p) => ({ kind: 'fencePost', group: 'paddock', x: x + p.x, z: z + p.z, r: POST_R, solid: true })),
    // the bunting (phase 4): along the fence, post to post, and across the stable's front (z -7.0, its 6.2 wide face)
    // under the eaves; drawn only once the child has chosen a colour at the stall board (boardgame.js)
    { kind: 'bunting', id: 'bunting', group: 'paddock', x, z, runs, barn: { x: 0, z: -7.0 - z, w: 6.2 } },
  ];
}

// The trail (phase 4, ridesim.js): the horse is ridden out of the yard's open south side, round the island anticlockwise
// seen from above, north at the top (east, behind the stable, west) and back in. points: the path's control points, a smooth curve through
// them; it starts and ends in the middle of the yard, so the ride begins and ends there. logs: where its TRAIL_LOGS
// small logs lie across it, each where the camera sees the horse cross the screen or come towards it, never walk away
// from it: just out of the yard to the south-east (a side view), behind the stable (the camera swings west) and on the
// west side (the horse comes down towards the camera). It keeps the horse's whole body clear of every
// solid (the hay store, the stable, the fence, the trees), and swings wide behind the stable so the camera, which
// follows from the south, is over the stable there rather than looking across its roof. width: the dirt path drawn under it.
const TRAIL = {
  width: 2.2,
  points: [
    { x: 0, z: 2.5 }, { x: 0, z: 11 }, { x: 6.5, z: 13.5 }, { x: 11.8, z: 9 }, { x: 14.6, z: 2 }, { x: 14.6, z: -7 }, { x: 10.7, z: -18.5 },
    { x: 0, z: -23.5 }, { x: -10.7, z: -18.5 }, { x: -14.6, z: -7 }, { x: -14.6, z: 2 }, { x: -11.8, z: 9 }, { x: -6.5, z: 13.5 }, { x: 0, z: 11 }, { x: 0, z: 2.5 },
  ],
  logs: [{ x: 6.5, z: 13.5, a: -1.38 }, { x: 0, z: -23.5, a: Math.PI / 2 }, { x: -14.6, z: -2.5, a: 0 }],   // a: the log lies across the trail
};

// The old logs (phase 8, slice 2): where each lies and its turn (a: radians, about the vertical).
const OLD_LOGS = [{ x: -5, z: 19.6, a: 0.25 }, { x: 10, z: 20.4, a: -0.35 }];

const LAYOUT = [
  // the dock on the south beach, where the boat from Home Isle ties up (drawn in code, runs out to sea along +z)
  { kind: 'dock', id: 'dock', act: 'boat', to: 'home', x: 0, z: 32.3, r: 1.2, top: 2.4 },
  // the paddock with its fence, the stable at its back and the trough on its front rim: one group
  ...paddockProps(PADDOCK),
  { kind: 'stable', id: 'stable', group: 'paddock', x: 0, z: -9.2, r: 3.5, solid: true },
  { kind: 'trough', id: 'trough', act: 'trough', group: 'paddock', x: -4.98, z: 4.18, r: 1.0, a: -0.87, solid: true },
  // phase 4: the wash tub opposite the trough (act 'sponge': the sponge into the paw), the straw bed at the stable
  // door with the three piles the hay makes (act 'muck', p.pile = the pile's id), and the wheelbarrow they go into
  // (act 'barrow': with every pile in, fresh straw is spread). Piles and barrow are walked over, never blocked.
  { kind: 'washTub', id: 'tub', act: 'sponge', group: 'paddock', x: 4.98, z: 4.18, r: 0.8, solid: true },
  { kind: 'strawBed', id: 'strawBed', group: 'paddock', x: 0, z: -5.6 },
  { kind: 'muckPile', id: 'pile-0', act: 'muck', pile: 0, group: 'paddock', x: -1.4, z: -5.0, r: 0.6, top: 1.1 },
  { kind: 'muckPile', id: 'pile-1', act: 'muck', pile: 1, group: 'paddock', x: 0.1, z: -5.4, r: 0.6, top: 1.1 },
  { kind: 'muckPile', id: 'pile-2', act: 'muck', pile: 2, group: 'paddock', x: 1.6, z: -5.0, r: 0.6, top: 1.1 },
  { kind: 'barrow', id: 'barrow', act: 'barrow', group: 'paddock', x: -3.7, z: -4.2, r: 0.8, a: 0.75, top: 1.4 },
  // the saddle stand (act 'saddle', phase 4): on the yard's west rim between two fence posts, out of the horse's way,
  // clear of the piles and the barrow so it is never a near target with them. The saddle on it goes into the paw.
  { kind: 'saddleStand', id: 'stand', act: 'saddle', group: 'paddock', x: -5.59, z: -1.54, r: 0.5, a: 1.3, top: 2.0, solid: true },
  // the stall board (act 'board', phase 4): the saddle stand's mirror on the yard's east rim, turned a little to face the
  // camera, its rosettes in a 3 by 3 grid; Action there chooses the yard's bunting (from 3 rosettes), before that the
  // bubble shows the rosettes it opens at. Clear of the piles, the barrow and the tub, beside the horse's aside spot.
  { kind: 'stallBoard', id: 'board', act: 'board', group: 'paddock', x: 5.59, z: -1.54, r: 0.6, a: -0.3, top: 3.0, solid: true },
  // the hay store, on its own across open grass
  { kind: 'hayStore', id: 'hay', act: 'hay', group: 'hay', x: 19, z: 10.5, r: 1.7, solid: true },
  // the press house on the south-west lawn: a giant flower press, its door facing the viewer (the room inside is islands/press.js)
  { kind: 'pressHouse', id: 'press-house', group: 'press', x: -20.5, z: 10.5, r: 3.1, solid: true },
  { kind: 'pressDoor', id: 'press-door', act: 'door', to: 'press', group: 'press', x: -20.5, z: 14.2, r: 0.9, top: 2.5 },
  // palms and rocks round the shore, well clear of the dock
  { kind: 'treePalm', x: -13.5, z: 27, r: 0.8, s: 2.4, a: 0.5, solid: true },
  // the tall silver tree stands on the north-east shore: by the hay store it hid the cat from the camera
  { kind: 'treePalmTall', x: 28, z: -11.5, r: 0.8, s: 2.2, a: 2.9, solid: true },
  { kind: 'treePalm', x: 29, z: 5, r: 0.8, s: 2.4, a: 1.1, solid: true },
  { kind: 'treePalmTall', x: -29.5, z: -6, r: 0.8, s: 2.2, a: 4.0, solid: true },
  { kind: 'treePine', x: -16.5, z: -24.5, r: 1.0, s: 2.4, a: 0.1, solid: true },
  { kind: 'treePine', x: 15.5, z: -25.5, r: 1.0, s: 2.2, a: 2.2, solid: true },
  { kind: 'rockLargeA', x: 25.5, z: -15.5, r: 1.6, s: 2.0, a: 0.4, solid: true },
  { kind: 'rockSmall', x: -29, z: 12, r: 0.6, s: 2.0, a: 1.4, solid: true },
  // the trail (phase 4): the dirt path and its logs, both walked over (the horse jumps the logs, the cat steps over them)
  { kind: 'trail', id: 'trail', x: 0, z: 0, points: TRAIL.points, width: TRAIL.width },
  ...TRAIL.logs.map((p, i) => ({ kind: 'trailLog', id: 'log-' + i, x: p.x, z: p.z, a: p.a })),
  // flowers and grass: walk straight through them
  { kind: 'flowerYellow', x: 5, z: 18.6, s: 2.2, a: 0.0 },
  { kind: 'flowerRed', x: -8.5, z: 17, s: 2.2, a: 1.0 },
  { kind: 'flowerPurple', x: 22, z: 15, s: 2.2, a: 2.0 },
  { kind: 'flowerYellow', x: -21, z: -14, s: 2.2, a: 0.5 },
  { kind: 'grass', x: 20, z: -16, s: 2.4, a: 0.0 },   // moved off the trail (phase 4)
  { kind: 'grass', x: -12, z: 22, s: 2.4, a: 1.0 },
  { kind: 'grass', x: 22.5, z: -3.5, s: 2.4, a: 2.0 },
  { kind: 'grass', x: -26, z: 3, s: 2.4, a: 3.0 },
  // two old logs on the south lawn (phase 8, slice 2): a beetle's perches, away from the paddock group and off the trail;
  // solid (the cat walks round them, as round the snail's rock), drawn in code (stableprops.js buildOldLog)
  ...OLD_LOGS.map((p, i) => ({ kind: 'oldLog', id: 'oldLog-' + i, x: p.x, z: p.z, r: 1.0, a: p.a, solid: true })),
];

// The bugs' perches (phase 8, slice 2; booksim.js draws which bugs sit where): two flowers by the beach, a grass on the west lawn and the two
// old logs, each well clear of every action spot and out of reach of the start point (sim.js spaciousFaults, tested). The
// grasshopper sits on a flower or the grass, the beetle on a log (sim.js TUNING.BOOK.BUGS), so at most one beetle is ever out.
const PERCHES = [
  // (the plan's grass at (-10, 19) sits just north of the palm at (-11, 23), which hid the bug and the cat from the camera: the grass
  // at (-21, 5) instead, out in the open on the west lawn)
  { x: 5, z: 18.6, prop: 'flower' }, { x: -8.5, z: 17, prop: 'flower' }, { x: -26, z: 3, prop: 'grass' },
  ...OLD_LOGS.map((p) => ({ x: p.x, z: p.z, a: p.a, prop: 'log' })),   // a: the log's turn (the beetle sits along it)
];

export const STABLE = {
  id: 'stable',
  shape: {
    ISLAND_R: 37,          // island radius before the wobble, world units
    WOBBLE: [[0.06, 2, 1.1], [0.05, 4, 0.3]], // a longer, bean-like outline, unlike Home Isle's
    BEACH: 5,              // sand ring width inside the edge
    START: { x: 0, z: 25.7 }, // where the cat steps off the boat: just up the beach from the dock, out of its reach, near enough that the boat is still in the picture
  },
  layout: LAYOUT,
  perches: PERCHES,
  paddock: PADDOCK,
  trail: TRAIL,
};
