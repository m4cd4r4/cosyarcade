// The reef that becomes an island: data only (audit item 18; docs/village/PROJECT-PLAN.md "The reef that becomes an island").
// The rules are reefsim.js. It is smaller than the other islands, and its corals are the child's own, so they are not in the layout.
//
// spots = where a coral can stand, in the order the reef fills them: each next one is the free spot furthest from those already
// taken, so 25 pieces are spread over the whole island and never a clump. An id is the spot's place on the grid, so it names it in
// the save whatever the order is.
const SHAPE = {
  ISLAND_R: 25,                               // island radius before the wobble, world units
  WOBBLE: [[0.05, 2, 0.9], [0.04, 3, 0.4]],
  BEACH: 5,                                   // sand ring width inside the edge
  START: { x: 0, z: 13 },                     // where the cat steps off the boat
};
const DOCK = { x: 0, z: 19.2, r: 1.2 };
// Where the Makers' gifts stand once their chapter is done (story/): kept free, and never marked while empty.
export const GIFTS = { bed: { x: -10.5, z: 4, r: 1.6 }, slide: { x: 11, z: 1, r: 1.6 }, window: { x: -1, z: -13, r: 1.6 } };

const GRID = { PITCH: 4.4, R: 0.8, SHORE: 4.6, GAP: 5, STEP_OFF: 4.4 };   // between spots; a coral's radius; from the water's edge; open ground to a gift or the dock (sim.js SPOT_GAP); round where the cat lands
const edge = (a) => SHAPE.ISLAND_R * SHAPE.WOBBLE.reduce((k, [s, n, p]) => k + s * Math.sin(n * a + p), 1);
function spotsOf({ PITCH, R, SHORE, GAP, STEP_OFF }) {
  const free = [], far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  for (let j = -7; j <= 7; j++) {
    for (let i = -7; i <= 7; i++) {
      const p = { id: `${i}:${j}`, x: +((i + (j & 1) / 2) * PITCH).toFixed(2), z: +(j * PITCH * Math.sqrt(3) / 2).toFixed(2), r: R };
      if (Math.hypot(p.x, p.z) > edge(Math.atan2(p.z, p.x)) - SHORE || far(p, SHAPE.START) < STEP_OFF) continue;
      if ([DOCK, ...Object.values(GIFTS)].some((q) => far(p, q) < q.r + R + GAP)) continue;
      free.push(p);
    }
  }
  const out = [free.splice(free.reduce((b, p, i) => (Math.hypot(p.x, p.z) < Math.hypot(free[b].x, free[b].z) ? i : b), 0), 1)[0]];
  while (free.length) {
    const room = (p) => Math.min(...out.map((q) => far(p, q)));
    out.push(free.splice(free.reduce((b, p, i) => (room(p) > room(free[b]) + 1e-6 ? i : b), 0), 1)[0]);
  }
  return out;
}

const LAYOUT = [
  // the dock on the south beach, where the boat from Home Isle ties up
  { kind: 'dock', id: 'dock', act: 'boat', to: 'home', ...DOCK, top: 2.4 },
  // the Queen's gift, once her chapter is done: a bed for two cats
  { kind: 'queenBed', id: 'queen-bed', act: 'nap', needs: 'queen', ...GIFTS.bed, solid: true, top: 1.6 },
];

export const REEF = { id: 'reef', sand: true, layout: LAYOUT, shape: SHAPE, dock: DOCK, gifts: GIFTS, spots: spotsOf(GRID), beach: [[-5.2, 18.5], [5.2, 18.5], [-9, 18.7], [9, 18.7]] };   // beach: where new corals wait, by the dock
