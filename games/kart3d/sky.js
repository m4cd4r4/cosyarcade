// kart3d: Sky Islands (docs/kart3d/PROJECT-PLAN.md, "Sky Islands", "L1a and L1b in detail" and "L2 in detail").
// L2: the whole Island Ring lap, plain. Layout A's safe way (docs/kart3d/sky-islands/layouts.js, "A  Island Ring", paper
// metres [x, y south, height], scaled by `scale`; paper y is race z): Meadow Isle and the start, the bridge up to Rocky
// Peaks and round the peak, the Long Bridge down to Block Works, then a spiral round
// Cloud Top: the approach runs low down its west side, climbs round the south, reaches 26 m on the east, and leaves the
// island on a deck that passes 11 m over the approach and ends in the Big Drop's lip; the Big Drop lands back towards
// Meadow Isle and the line. Three shortcuts, each a raised causeway with open edges: Hedge Cut (as L1b built it), Gap Jump
// (off Rocky Peaks over open sky, with its own gap) and Spinner Yard (across Block Works). Plain: no scenery (L5).
// No three.js and no DOM. The def is graph.js's: `{ main: { points, hw }, branches: [{ id, from, to, points, hw }] }`,
// points [x, z, y]; heights are then written per sample from each ribbon's control heights (a monotone cubic over the
// distance, so a climb never overshoots and a crest stays smooth), and the gaps are marked.
import { buildRibbon, buildGraph, markOpen, markGap, heightOn, pointOn } from './graph.js';
import { buildFill } from './sky-fill.js';

export const SKY = {
  scale: 0.57,        // layout A's paper-to-race scale (half widths and heights are not scaled); tuned to a 55 to 65 s lap
  mainHw: 13,         // the safe way, 26 m wide
  hedgeHw: 6,         // Hedge Cut, 12 m wide
  gapHw: 6,           // Gap Jump, 12 m wide
  spinHw: 7,          // Spinner Yard, 14 m wide
  hedgeUp: 2,         // a causeway's top, over its island (Hedge Cut and Spinner Yard)
  hedgeFlat: 24,      // metres of a causeway at the main road's height at each end (the shared mouth, where the two roads
                      // overlap and must be one height), then it rises
  hedgeRise: 45,      // metres over which it climbs (and, at the other end, falls) the 2 m
  hedgeMinRise: 38, hedgeTop: 3, // L2: a causeway too short for two full climbs climbs faster (never under hedgeMinRise),
                      // keeping hedgeTop metres of top each side of its middle: Hedge Cut is 134 m at scale 0.57
  openAbove: 0.25,    // from this height over the main road's line up, a causeway has no walls
  gapPast: 6,         // the leap lands a kart this many metres past a gap's far edge (sim.js reads it from the track)
  deck: 1.5,          // a bridge's deck depth: its underside, which the camera stays under (graph.js roofOver)
  pickupLat: [-7.5, -2.5, 2.5, 7.5],
};

// Layout A's areas (paper ellipses [x, y south, rx, ry]) and their heights; Cloud Top's is moved and sized for the spiral so
// no road passes under it.
export const ISLANDS = [
  { area: 'meadow', name: 'Meadow Isle', h: 0, blobs: [[-300, 230, 120, 95], [-200, 300, 100, 55]] },
  { area: 'rocks', name: 'Rocky Peaks', h: 12, blobs: [[-262, -190, 100, 92], [-185, -255, 70, 45]] },
  { area: 'blocks', name: 'Block Works', h: 14, blobs: [[285, -165, 105, 95]] },
  { area: 'clouds', name: 'Cloud Top', h: 26, blobs: [[318, 245, 62, 58]] },
];

// The safe way (paper [x, y south, height]). Indices named in MAIN_AT.
const MAIN = [
  [-170, 320, 0], [-280, 315, 0], [-370, 260, 0], [-400, 170, 0], [-360, 95, 0],         // 0-4 Meadow Isle: start, the wide sweep
  [-330, 25, 4], [-330, -45, 9],                                                              // 5-6 the bridge up to the rocks
  [-360, -130, 12], [-330, -230, 16], [-250, -285, 20], [-175, -262, 22], [-110, -266, 22],  // 7-11 Rocky Peaks, round the peak,
  // then a short left kink (9 to 11) before Gap Jump's mouth: a kart nobody steers rides the outside wall of the last bend,
  // so the kink puts it on the right wall when the mouth opens on the left (design decision 7, the mouth guides it home)
  [-45, -210, 21], [40, -140, 17], [130, -170, 14],                                          // 12-14 the Long Bridge, down
  [200, -240, 14], [290, -265, 14], [370, -210, 14], [380, -120, 14], [320, -55, 14],        // 15-19 Block Works, the outside
  [240, 15, 14], [175, 85, 14.5], [150, 165, 15], [160, 255, 17],                            // 20-23 the approach, low, under the deck
  [215, 325, 20.5], [305, 350, 24], [385, 305, 26], [405, 225, 26],                          // 24-27 round Cloud Top's south, climbing
  [365, 160, 26], [280, 140, 26], [200, 150, 26], [140, 160, 26], [100, 165, 26],            // 28-32 its north edge, the deck, 32 the lip
  [40, 170, 10], [-10, 230, 6], [-80, 300, 1.5],                                             // 33 the landing (the Big Drop), back to the line
];
const MAIN_AT = { hedgeFrom: 1, hedgeTo: 4, gapFrom: 10, gapTo: 15, spinFrom: 15, spinTo: 19, crossUnder: 22, crossOver: 31, lip: 32, land: 33 };
const HEDGE = [[-300, 250, 0], [-320, 175, 0]];                                              // Hedge Cut's middle (its ends are on MAIN)
// Gap Jump's middle: 1 the lip, 2 the landing. It turns off to the left where the safe way runs straight on (a kart with
// nobody steering stays on the safe way, spike lesson 7), and rejoins along the safe way's line past Block Works' corner.
const GAPJUMP = [[-105, -300, 22], [-40, -293, 22], [2, -290, 16.5], [110, -262, 14], [180, -255, 14]];
const SPIN = [[305, -190, 14], [322, -120, 14]];                                             // Spinner Yard's middle
const GAP_REJOIN_AFTER = 25;   // metres past MAIN 15 where Gap Jump rejoins
const SPIN_AFTER_GAP = 30;     // metres from Gap Jump's rejoin to Spinner Yard's turn-off (no rejoin inside a mouth)
const PICKUPS = [[-330, 285], [-245, -290], [348, 300], [-65, 296]]; // layout A's rows, the third moved onto the spiral

// A level's own road: everything above that is not a number in SKY. buildSky takes another one of the same shape (wake.js).
export const LAYOUT = { name: 'Sky Islands', main: MAIN, at: MAIN_AT, hedge: HEDGE, gapjump: GAPJUMP, spin: SPIN, pickups: PICKUPS, islands: ISLANDS,
  gapRejoinAfter: GAP_REJOIN_AFTER, spinAfterGap: SPIN_AFTER_GAP, places: { sweep: 3, rocks: 9, blocks: 17, clouds: 27 }, fill: undefined };

const paper = (T, [x, y, h]) => [x * T.scale, y * T.scale, h];
const nearest = (R, x, z) => R.samples.reduce((b, s) => (Math.hypot(s.x - x, s.z - z) < Math.hypot(b.x - x, b.z - z) ? s : b));
const smooth = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };

// A causeway's height over the main road's line at d metres along it (length `len`): level for `hedgeFlat`, a smooth climb
// over `hedgeRise`, the top, and the same back down.
export function hedgeHeight(T, d, len) {
  const rise = Math.max(T.hedgeMinRise, Math.min(T.hedgeRise, (len - 2 * T.hedgeFlat) / 2 - T.hedgeTop));
  return T.hedgeUp * Math.min(smooth((d - T.hedgeFlat) / rise), smooth((len - T.hedgeFlat - d) / rise));
}

// A monotone cubic (Fritsch-Carlson) through knots [[d, h]...] with d rising: no overshoot between knots.
export function monotone(K) {
  const n = K.length, dx = [], m = [], t = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { dx.push(K[i + 1][0] - K[i][0]); m.push((K[i + 1][1] - K[i][1]) / (dx[i] || 1)); }
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  t[0] = n > 1 ? m[0] : 0; t[n - 1] = n > 1 ? m[n - 2] : 0;
  return (d) => {
    if (d <= K[0][0]) return K[0][1];
    if (d >= K[n - 1][0]) return K[n - 1][1];
    let i = 0; while (i < n - 2 && d > K[i + 1][0]) i++;
    const h = dx[i], u = (d - K[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * t[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * t[i + 1];
  };
}

// Heights along a ribbon from its control points' heights at their distances, a separate curve each side of a gap (cut at
// the knot index `cut`: the lip is knot cut, the landing cut + 1).
function heights(R, knots, cut = -1) {
  const pieces = cut < 0 ? [knots] : [knots.slice(0, cut + 1), knots.slice(cut + 1)];
  const curves = pieces.map((K) => ({ lo: K[0][0], hi: K[K.length - 1][0], f: monotone(K) }));
  for (const s of R.samples) {
    const c = curves.find((q) => s.d <= q.hi + 1e-9) || curves[curves.length - 1];
    if (cut >= 0 && s.d > curves[0].hi && s.d < curves[1].lo) { const u = (s.d - curves[0].hi) / (curves[1].lo - curves[0].hi); s.y = knots[cut][1] + (knots[cut + 1][1] - knots[cut][1]) * u; continue; }
    s.y = c.f(s.d);
  }
}

// The def (graph.js's shape) and the distances the build needs.
export function skyDef(T = SKY, { wide = [], main: MAIN, at: MAIN_AT, hedge: HEDGE, gapjump: GAPJUMP, spin: SPIN, gapRejoinAfter, spinAfterGap } = LAYOUT) {
  const main = MAIN.map((p) => paper(T, p).slice(0, 2).concat(0));
  const probe = buildRibbon(main, T.mainHw, true);
  const at = MAIN.map(([x, y]) => nearest(probe, x * T.scale, y * T.scale).d);
  const flat = (P) => P.map((p) => paper(T, p).slice(0, 2).concat(0));
  const gapTo = at[MAIN_AT.gapTo] + gapRejoinAfter, spinFrom = gapTo + spinAfterGap;
  const branches = [
    { id: 'hedge', from: at[MAIN_AT.hedgeFrom], to: at[MAIN_AT.hedgeTo], points: flat(HEDGE), hw: T.hedgeHw },
    { id: 'gapjump', from: at[MAIN_AT.gapFrom], to: gapTo, points: flat(GAPJUMP), hw: T.gapHw },
    { id: 'spinners', from: spinFrom, to: at[MAIN_AT.spinTo], points: flat(SPIN), hw: T.spinHw },
  ];
  // wide: [from, to, half width] stretches of the safe way (metres along it), eased in and out over T.widen metres
  const hw = wide.length ? (u) => Math.max(...wide.map(([a, b, w]) => { const d = u * probe.length; return T.mainHw + (w - T.mainHw) * Math.min(smooth((d - a) / T.widen), smooth((b - d) / T.widen)); })) : T.mainHw;
  return { def: { main: { points: main, hw }, branches }, at };
}

// Is (x, z) inside one of an island's blobs (race metres)?
const inBlob = (T, isl, x, z) => isl.blobs.some(([bx, by, rx, ry]) => ((x - bx * T.scale) / (rx * T.scale)) ** 2 + ((z - by * T.scale) / (ry * T.scale)) ** 2 <= 1);
// The island under (x, z), or null over open sky.
export const islandAt = (T, x, z, islands = ISLANDS) => islands.find((isl) => inBlob(T, isl, x, z)) || null;

// The Sky Islands track object (track.js's shape).
export function buildSky(T = SKY, Y = LAYOUT) {
  const { main: MAIN, at: MAIN_AT, gapjump: GAPJUMP, pickups: PICKUPS, islands } = Y;
  const { def, at } = skyDef(T, Y), G = buildGraph(def), R0 = G.ribbons[0], [, RH, RG, RS] = G.ribbons;
  // the safe way's heights, cut at the Big Drop (the lap starts at 0 m, so the last knot is the start again at the loop's end)
  const mk = MAIN.map((p, n) => [at[n], p[2]]).concat([[R0.length, MAIN[0][2]]]);
  heights(R0, mk, MAIN_AT.lip);
  // a causeway: the main road's line under it (its two ends' heights, a straight line between), plus the hedge profile
  const causeway = (R) => {
    const y0 = R0.samples[R.from].y, y1 = R0.samples[R.to].y;
    for (const s of R.samples) { const u = s.d / R.length; s.base0 = y0 + (y1 - y0) * u; s.y = s.base0 + hedgeHeight(T, s.d, R.length); }
  };
  causeway(RH); causeway(RS);
  // Gap Jump: its own control heights, cut at its lip; open over open sky from the end of its mouth
  const gp = [R0.samples[RG.from], ...GAPJUMP.map(([x, y]) => nearest(RG, x * T.scale, y * T.scale)), RG.samples[RG.samples.length - 1]];
  const gk = [[0, R0.samples[RG.from].y], ...GAPJUMP.map((p, n) => [gp[n + 1].d, p[2]]), [RG.length, R0.samples[RG.to].y]];
  heights(RG, gk, 2);
  markOpen(G, 1, (s) => s.y > s.base0 + T.openAbove);
  markOpen(G, 3, (s) => s.y > s.base0 + T.openAbove);
  for (const s of RG.samples) s.open = s.d > T.hedgeFlat && s.d < RG.length - T.hedgeFlat;
  G.open = true;
  markGap(G, 0, at[MAIN_AT.lip], at[MAIN_AT.land]);
  markGap(G, 2, gk[2][0], gk[3][0]);
  // every sample's base (where its sides reach down to) and whether it is a bridge (off every island)
  for (const R of G.ribbons) for (const s of R.samples) {
    const isl = islandAt(T, s.x, s.z, islands);
    s.bridge = !isl; s.base = isl ? isl.h : s.y - T.deck;
  }
  const row = (x, z) => {
    const s = nearest(R0, x, z);
    return T.pickupLat.map((lat) => ({ x: s.x - Math.cos(s.h) * lat, z: s.z + Math.sin(s.h) * lat, y: s.y, d: s.d, r: 0 }));
  };
  const gapOf = (r) => G.gaps.find((g) => g.r === r);
  const fork = G.forks[0];
  const track = {
    name: Y.name, draw: 'sky-road.js', ribbons: G.ribbons, graph: G, length: G.length, pieces: {},
    pickups: PICKUPS.map(([x, y]) => row(x * T.scale, y * T.scale)),
    places: {
      grid: { r: 0, d: 0 }, fork: { r: 0, d: R0.samples[fork.from].d }, hedge: { r: 1, d: RH.length / 2 },
      sweep: { r: 0, d: at[Y.places.sweep] }, gapjump: { r: 0, d: R0.samples[G.forks[1].from].d }, spinners: { r: 0, d: R0.samples[G.forks[2].from].d },
      rocks: { r: 0, d: at[Y.places.rocks] }, blocks: { r: 0, d: at[Y.places.blocks] }, clouds: { r: 0, d: at[Y.places.clouds] },
      crossUnder: { r: 0, d: at[MAIN_AT.crossUnder] }, crossOver: { r: 0, d: at[MAIN_AT.crossOver] },
      bigDrop: { r: 0, d: R0.samples[gapOf(0).lip].d }, gapLip: { r: 2, d: RG.samples[gapOf(2).lip].d },
    },
    heightAt: (d, r = 0) => heightOn(G.ribbons[r], d),
    floorAt: (x, z) => { const isl = islandAt(T, x, z, islands); return isl ? isl.h : -Infinity; }, // the cloud catch stays above an island top
    islands: islands.map((isl) => ({ ...isl, blobs: isl.blobs.map(([x, y, rx, ry]) => [x * T.scale, y * T.scale, rx * T.scale, ry * T.scale]) })),
    hedge: { len: RH.length, from: R0.samples[fork.from].d, to: R0.samples[fork.to].d },
    gapPast: T.gapPast, deck: T.deck,
  };
  track.fill = buildFill(track, Y.fill); // the coins, boost pads and bubbles (sky-fill.js)
  return track;
}

// An island's outline (race [x, z]) for one blob, one point every `step` radians.
export function blobOutline([x, z, rx, rz], n = 48) {
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * rx, z + Math.sin(a) * rz]; });
}
export { pointOn };
