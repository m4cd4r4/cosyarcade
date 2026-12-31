// kart3d: Block Loop, the slice's one track (docs/kart3d/PROJECT-PLAN.md, "The slice" and "K1a and K1b in detail").
// No three.js and no DOM, so the sim and its Node tests import it. A track is a list of ribbons; ribbon 0 is the
// closed main loop. Every sample carries its position, heading, half width, height and lap progress.
// Axes as three.js: y up, the ground is x and z. A heading h points along (sin h, cos h).
// L1a: the track also carries its road graph (graph.js), here one ribbon; the sim reads ground and walls from it.
import { buildGraph, crPoint, pointOn } from './graph.js';

export const TRACK = {
  lapLength: 1100,  // metres; the control points are scaled to this (a good lap at Fast is 40 to 50 s)
  width: 26,        // the whole road, wall to wall
  spacing: 1,       // metres between samples
  sub: 40,          // curve points per control segment before resampling
  ramp: { height: 2.5, length: 40, up: 0.4 }, // on solid road: a rise that steepens to a lip, then a smooth fall. Fast karts
                                              // fly off the lip, slow ones roll over it
  pickupLat: [-7.5, -2.5, 2.5, 7.5], // the four pickups in a row, metres from the centre line
};

// The loop as drawn on paper (metres before scaling). Index 1 is the start line, heading +z.
const CP = [
  [0, -40], [0, 0], [0, 80], [0, 160],                         // 0..3 start straight under the finish gantry
  [8, 205], [30, 232], [60, 236], [85, 215], [92, 180],         // 3..8 the wide hairpin
  [94, 140], [110, 100], [94, 60], [110, 20], [100, -15],      // 8..13 the S-bend through three arches
  [100, -45],                                                   // 14 first pickup row
  [100, -80], [100, -120], [100, -160],                         // 15..17 the ramp straight
  [90, -210], [55, -240], [15, -230], [-5, -190], [-5, -110],   // 17..22 the long sweeping bend back
];

// The ramp's height at distance d along the lap. The rise is concave (it steepens, so nothing leaves the ground on
// the way up) to a lip `up` of the way along; the fall starts level and eases down to the road.
function rampHeight(d, mid, R, L) {
  let x = d - mid; if (x > L / 2) x -= L; if (x < -L / 2) x += L;
  x += R.length / 2;
  if (x <= 0 || x >= R.length) return 0;
  const lip = R.length * R.up;
  if (x <= lip) return R.height * (x / lip) ** 2;
  const f = (x - lip) / (R.length - lip);
  return R.height * (1 - f * f * (3 - 2 * f));
}

export function buildBlockLoop(T = TRACK) {
  const n = CP.length;
  // a dense line starting at the start line (control point 1), and the raw distance of each control point
  const dense = [], cpAt = new Array(n).fill(0);
  for (let s = 0; s < n; s++) {
    const i = (1 + s) % n;
    const p0 = CP[(i - 1 + n) % n], p1 = CP[i], p2 = CP[(i + 1) % n], p3 = CP[(i + 2) % n];
    for (let k = 0; k < T.sub; k++) dense.push(crPoint(p0, p1, p2, p3, k / T.sub));
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const raw = cum[dense.length], scale = T.lapLength / raw;
  for (let s = 0; s < n; s++) cpAt[(1 + s) % n] = cum[s * T.sub] * scale;
  // resample every `spacing` metres along the scaled line
  const L = T.lapLength, N = Math.round(L / T.spacing), step = L / N;
  const pts = [];
  let j = 0;
  for (let i = 0; i < N; i++) {
    const want = (i * step) / scale;
    while (cum[j + 1] < want) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length], f = (want - cum[j]) / (cum[j + 1] - cum[j] || 1);
    pts.push([(a[0] + (b[0] - a[0]) * f) * scale, (a[1] + (b[1] - a[1]) * f) * scale]);
  }
  // the pieces, by the distance of their control points
  const span = (a, b) => [cpAt[a], cpAt[b]];
  const rampMid = (cpAt[15] + cpAt[17]) / 2;
  const pieces = {
    start: [cpAt[22] - L, cpAt[3]], hairpin: span(3, 8), sbend: span(8, 13), pickups1: [cpAt[13], cpAt[15]],
    ramp: [rampMid - T.ramp.length / 2, rampMid + T.ramp.length / 2], sweep: span(17, 22),
  };
  const samples = pts.map((p, i) => {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    const d = i * step;
    return { x: p[0], z: p[1], h: Math.atan2(b[0] - a[0], b[1] - a[1]), hw: T.width / 2, y: rampHeight(d, rampMid, T.ramp, L), d, p: d / L };
  });
  const ribbon = { id: 0, closed: true, length: L, step, samples };
  const at = (d) => samples[((Math.round(d / step) % N) + N) % N];
  const row = (d) => { const s = at(d); return T.pickupLat.map((lat) => ({ x: s.x - Math.cos(s.h) * lat, z: s.z + Math.sin(s.h) * lat, y: s.y, d: s.d })); };
  const sb = pieces.sbend, sw = pieces.sweep;
  return {
    name: 'Block Loop', draw: 'block-loop.js', ribbons: [ribbon], graph: buildGraph({ main: ribbon, branches: [] }), length: L, pieces, rampMid, ramp: T.ramp,
    arches: [0.25, 0.5, 0.75].map((f) => sb[0] + (sb[1] - sb[0]) * f),
    pickups: [row(cpAt[14]), row(sw[0] + (sw[1] - sw[0]) * 0.55)],
    places: {
      grid: 0, hairpin: (pieces.hairpin[0] + pieces.hairpin[1]) / 2,
      arches: (sb[0] + sb[1]) / 2, ramp: rampMid,
    },
    heightAt: (d, r = 0) => (r === 0 ? rampHeight(d, rampMid, T.ramp, L) : 0), // the road's height at d along ribbon r (only 0 here)
  };
}

// Where a point is on a ribbon: the nearest sample (searched around `hint`, or everywhere without one), the
// distance along the lap, and the signed lateral offset (positive = right of the centre line seen from behind).
export function locate(ribbon, x, z, hint = -1, win = 14) {
  const S = ribbon.samples, N = S.length;
  let best = -1, bd = Infinity;
  const look = (i) => { const s = S[i], q = (s.x - x) ** 2 + (s.z - z) ** 2; if (q < bd) { bd = q; best = i; } };
  if (hint < 0) for (let i = 0; i < N; i++) look(i);
  else for (let k = -win; k <= win; k++) look((((hint + k) % N) + N) % N);
  const s = S[best], dx = x - s.x, dz = z - s.z;
  const along = dx * Math.sin(s.h) + dz * Math.cos(s.h);
  const lat = -dx * Math.cos(s.h) + dz * Math.sin(s.h);
  const L = ribbon.length;
  return { i: best, s, d: (((s.d + along) % L) + L) % L, lat };
}

// The point on the ribbon at distance d and lateral offset lat (graph.js's pointOn: the drawn road and the sim's
// road are one computation).
export const pointAt = (ribbon, d, lat = 0) => pointOn(ribbon, d, lat);
