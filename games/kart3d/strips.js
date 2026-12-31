// kart3d: the road and the kerb as plain arrays (positions, uvs, triangles), built from the same ribbon samples and
// height profile the sim drives on (docs/kart3d/PROJECT-PLAN.md, "The track"). No three.js, so
// tests/kart3d-track.test.mjs samples the drawn ramp against the profile. block-loop.js turns them into meshes.
import { GRAPH, query, rowAt } from './graph.js';

// Every row of a strip: the distances along the lap from `from` to `to`, one per sample (the whole closed loop when
// from = 0 and to = the lap length, ending on the first sample again).
function rowsAlong(rb, from, to) {
  let i0 = Math.round(from / rb.step), i1 = Math.round(to / rb.step); const out = [];
  if (!rb.closed) { i0 = rowAt(rb, i0); i1 = rowAt(rb, i1); } // an open road: no further than its ends
  for (let i = i0; i <= i1; i++) out.push({ s: rb.samples[rowAt(rb, i)], d: i * rb.step });
  return out;
}
// A point `lat` metres right of the centre line at sample s, `y` up.
const side = (s, lat, y) => [s.x - Math.cos(s.h) * lat, y, s.z + Math.sin(s.h) * lat];

// Add a strip between two edges to `out`. edge(s) gives [a, b] points; v runs along the lap (d / repeat). With a on
// the driver's left and b on the right, the triangles face up (the road). The kerb is drawn two-sided.
function addStrip(out, rows, edge, repeat) {
  const base = out.position.length / 3;
  rows.forEach(({ s, d }, n) => {
    const [a, b] = edge(s);
    out.position.push(...a, ...b);
    out.uv.push(0, d / repeat, 1, d / repeat);
    if (n) { const i = base + (n - 1) * 2; out.index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  });
  return out;
}
const empty = () => ({ position: [], uv: [], index: [] });

// The road surface, wall to wall (or `inset` metres in from each wall), `lift` metres over the height profile.
export function roadStrip(track, { lift = 0.03, repeat = 26, from = 0, to = track.length, inset = 0 } = {}) {
  const rb = track.ribbons[0];
  return addStrip(empty(), rowsAlong(rb, from, to), (s) => { const w = s.hw - inset; return [side(s, -w, s.y + lift), side(s, w, s.y + lift)]; }, repeat);
}

// The kerb along both edges, merged: a low wall `height` over the road and `width` wide, whose outer face reaches the
// ground, so on the ramp it is the ramp's side wall. Three faces a side: inner, top, outer (drawn two-sided).
export function kerbStrip(track, { width = 1.2, height = 0.5, repeat = 4 } = {}) {
  const rb = track.ribbons[0], rows = rowsAlong(rb, 0, track.length), out = empty();
  for (const k of [-1, 1]) {
    const lat = (s, m) => k * (s.hw + m), top = (s) => s.y + height;
    addStrip(out, rows, (s) => [side(s, lat(s, 0), top(s)), side(s, lat(s, 0), s.y)], repeat);          // inner face
    addStrip(out, rows, (s) => [side(s, lat(s, width), top(s)), side(s, lat(s, 0), top(s))], repeat);  // top
    addStrip(out, rows, (s) => [side(s, lat(s, width), 0), side(s, lat(s, width), top(s))], repeat);    // outer face
  }
  return out;
}

// ---------------------------------------------------------------- L1b: the road graph drawn (sky-road.js)
// One road mesh for the whole graph, from the same samples the sim drives on. A branch's quads are cut against the main road's
// quads wherever the two overlap (the fork mouth, spike lesson 6), so no two road triangles cover the same ground: each
// branch quad keeps only the pieces outside every earlier ribbon's quads. Every vertex sits `lift` over its own ribbon's height.
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); // in the (x, z) plane
// The part of convex polygon P (as [x, z] points) on one side of the line a to b: keep the points where
// side * cross(a, b, p) >= 0. Sutherland-Hodgman against one half plane.
function clipSide(P, a, b, side) {
  const out = [], f = (p) => side * cross(a, b, p);
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp > 0 && fq < 0) || (fp < 0 && fq > 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
// P minus convex polygon C (both counter-clockwise in the sense of `area` > 0): the pieces of P outside C, convex, disjoint.
function minus(P, C) {
  const pieces = [];
  let rest = P;
  for (let i = 0; i < C.length && rest.length >= 3; i++) {
    const a = C[i], b = C[(i + 1) % C.length];
    const out = clipSide(rest, a, b, -1); // C is counter-clockwise: its inside is cross >= 0
    if (out.length >= 3 && Math.abs(area(out)) > 1e-9) pieces.push(out);
    rest = clipSide(rest, a, b, 1);
  }
  return pieces;
}
const bounds = (P) => [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))];
const apart = (a, b) => a[1] < b[0] || b[1] < a[0] || a[3] < b[2] || b[3] < a[2];
const quadOf = (R, i, j) => { const a = R.samples[i], b = R.samples[j], w = (s, k) => [s.x - Math.cos(s.h) * k * s.hw, s.z + Math.sin(s.h) * k * s.hw]; return [w(a, -1), w(a, 1), w(b, 1), w(b, -1)]; };

// The part of convex polygon P inside convex quad Q ([x, z] points, either way round).
function clipTo(P, Q) {
  const sg = Math.sign(area(Q)) || 1; let out = P;
  for (let k = 0; k < 4 && out.length; k++) {
    const a = Q[k], b = Q[(k + 1) % 4], side = (p) => sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), from = out; out = [];
    from.forEach((p, i) => { const n = from[(i + 1) % from.length], s = side(p), t = side(n); if (s >= 0) out.push(p); if ((s > 0 && t < 0) || (s < 0 && t > 0)) { const f = s / (s - t); out.push([p[0] + (n[0] - p[0]) * f, p[1] + (n[1] - p[1]) * f]); } });
  }
  return out;
}

// The road's arrays ({ position, uv, index }) for every ribbon of graph G. Ribbon 0 (closed) is drawn whole; each later
// ribbon is cut against the quads already drawn (cut: false draws every quad whole, which the tests use to see that their overlap
// check can fail). `lift` over the ribbon's height, v along the ribbon in `repeat` metres.
// cols: strips across the road. On a tight, wide bend a quad is a wedge, and lines painted down one strip come out saw-toothed.
export function graphRoad(G, { lift = 0.03, repeat = 26, cut = true, cols = 1 } = {}) {
  const out = empty(), drawn = []; // drawn: [{ box, poly (counter-clockwise) }] of every quad of an earlier ribbon
  const push = (P, R, i) => { // a convex piece of ribbon R's quad i..i+1, as up-facing triangles (a fan)
    const S = R.samples, s = S[i], t = S[R.closed ? (i + 1) % S.length : Math.min(S.length - 1, i + 1)];
    const sh = Math.sin(s.h), ch = Math.cos(s.h), th = Math.sin(t.h), tc = Math.cos(t.h);
    const base = out.position.length / 3;
    for (const [x, z] of P) {
      // L2: u by the point's distances to the quad's near and far edge lines (across the road at s and at t), so two quads
      // agree on their shared edge; projecting on s's heading alone left cracks on climbing bends (the island showed through)
      const dx = x - s.x, dz = z - s.z, dn = dx * sh + dz * ch, df = (t.x - x) * th + (t.z - z) * tc;
      const u = dn + df > 1e-9 ? Math.max(0, Math.min(1, dn / (dn + df))) : 0;
      // across: from each end's own centre line and half width, so the painted edge line runs true where the road widens or bends
      const lat = (-dx * ch + dz * sh) * (1 - u) + (-(x - t.x) * tc + (z - t.z) * th) * u, hw = s.hw + (t.hw - s.hw) * u;
      out.position.push(x, s.y + (t.y - s.y) * u + lift, z);
      out.uv.push((lat + hw) / (2 * hw), (s.d + u * R.step) / repeat);
    }
    for (let k = 1; k + 1 < P.length; k++) out.index.push(base, base + k, base + k + 1);
  };
  const faceUp = (P) => (area(P) < 0 ? P : [...P].reverse()); // the road's triangles face up when their (x, z) cross is negative
  for (const R of G.ribbons) {
    const n = R.closed ? R.samples.length : R.samples.length - 1, mine = [];
    for (let i = 0; i < n; i++) {
      if (R.samples[i].gap || R.samples[(i + 1) % R.samples.length].gap) continue; // L2: a gap is a hole in the road
      const q = quadOf(R, i, (i + 1) % R.samples.length); // left, right, right ahead, left ahead
      const poly = area(q) > 0 ? q : [...q].reverse(), box = bounds(poly);
      let pieces = [poly];
      for (const e of cut ? drawn : []) { if (apart(box, e.box)) continue; pieces = pieces.flatMap((p) => minus(p, e.poly)); if (!pieces.length) break; }
      if (cols > 1) {
        const at = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], cell = (c) => { const a = c / cols, b = (c + 1) / cols; return [at(q[0], q[1], a), at(q[0], q[1], b), at(q[3], q[2], b), at(q[3], q[2], a)]; };
        pieces = pieces.flatMap((p) => Array.from({ length: cols }, (_, c) => (p === poly ? cell(c) : clipTo(p, cell(c)))));
      }
      for (const p of pieces) if (p.length > 2 && Math.abs(area(p)) > 1e-6) push(faceUp(p), R, i);
      mine.push({ box, poly });
    }
    drawn.push(...mine);
  }
  return out;
}

// Is ribbon r's sample i walled on `side` (-1 left, 1 right) in graph G? Not where the sample is open (a causeway) and not where
// the edge point lies inside another ribbon's slice at the same level (a fork mouth: the two roads are one). railed: as if its
// railed samples were not open.
export function walledAt(G, r, i, side, railed = false) {
  const s = G.ribbons[r].samples[i];
  if ((s.open && !(railed && s.rail)) || s.gap) return false;
  const x = s.x - Math.cos(s.h) * side * s.hw, z = s.z + Math.sin(s.h) * side * s.hw;
  return !query(G, x, z).some((h) => h.r !== r && Math.abs(h.y - s.y) <= GRAPH.levelDy && Math.abs(h.lat) < h.hw - 0.3);
}

// The edges only a railed race walls (sim.js race.railed): the railed stretches, and where one runs up to a walled edge, one
// sample of that, so the two meet.
export function railAt(G, r, i, side) {
  const S = G.ribbons[r].samples, rail = (j) => !!S[j] && !!S[j].rail;
  return (rail(i) || (!S[i].open && (rail(i - 1) || rail(i + 1)))) && walledAt(G, r, i, side, true);
}

// The kerbs of graph G: along every walled edge (or where `at` says: railAt), a low wall `height` over the road and `width` wide, in runs, three
// faces a side (inner, top, outer down to the sample's `base`, or `floor` where it has none), as kerbStrip draws Block Loop's.
export function graphKerb(G, { width = 1.2, height = 0.5, repeat = 4, floor = 0, at = walledAt } = {}) {
  const out = empty();
  for (const R of G.ribbons) for (const k of [-1, 1]) {
    const n = R.samples.length, runs = [];
    let run = null;
    for (let i = 0; i < n; i++) {
      if (at(G, R.id, i, k)) { if (!run) runs.push((run = [])); run.push({ s: R.samples[i], d: R.samples[i].d }); } else run = null;
    }
    if (R.closed && runs.length > 1 && at(G, R.id, 0, k) && at(G, R.id, n - 1, k)) runs[0] = [...runs.pop(), ...runs[0]]; // the run over the seam
    for (const rows of runs) {
      if (rows.length < 2) continue;
      const lat = (s, m) => k * (s.hw + m), top = (s) => s.y + height;
      addStrip(out, rows, (s) => [side(s, lat(s, 0), top(s)), side(s, lat(s, 0), s.y)], repeat);
      addStrip(out, rows, (s) => [side(s, lat(s, width), top(s)), side(s, lat(s, 0), top(s))], repeat);
      addStrip(out, rows, (s) => [side(s, lat(s, width), s.base ?? floor), side(s, lat(s, width), top(s))], repeat);
    }
  }
  return out;
}

// The edges of an open causeway: a plank strip `plank` wide along each open edge (a hair over the road), and a wall from the
// edge down to the sample's `base` (or `floor`) that flares `flare` metres outward as it falls, so a chase camera above and
// behind sees it.
export function graphSkirt(G, { floor = 0, plank = 1, flare = 1.5 } = {}) {
  const out = empty();
  for (const R of G.ribbons) for (const k of [-1, 1]) {
    const runs = [];
    let run = null;
    for (const s of R.samples) { if (s.open) { if (!run) runs.push((run = [])); run.push({ s, d: s.d }); } else run = null; }
    for (const rows of runs) {
      if (rows.length < 2) continue;
      addStrip(out, rows, (s) => [side(s, k * (s.hw - plank), s.y + 0.04), side(s, k * s.hw, s.y + 0.04)], 4);
      addStrip(out, rows, (s) => [side(s, k * (s.hw + flare), s.base ?? floor), side(s, k * s.hw, s.y + 0.04)], 4);
    }
  }
  return out;
}

// Runs of consecutive samples of ribbon R for which keep(s) holds, as rows for addStrip (a closed ribbon's run over the seam
// joined).
function runsOf(R, keep) {
  const runs = [];
  let run = null;
  for (const s of R.samples) { if (keep(s)) { if (!run) runs.push((run = [])); run.push({ s, d: s.d }); } else run = null; }
  if (R.closed && runs.length > 1 && keep(R.samples[0]) && keep(R.samples[R.samples.length - 1])) runs[0] = [...runs.pop(), ...runs[0]];
  return runs.filter((rows) => rows.length >= 2);
}

// L2: a bridge's deck from below: along every run of `bridge` samples (off every island, not over a gap), the underside at
// the sample's `base` (facing down) and its two sides from the road's edge down to it, so a deck has thickness.
export function graphDeck(G, { repeat = 8 } = {}) {
  const out = empty();
  for (const R of G.ribbons) for (const rows of runsOf(R, (s) => s.bridge && !s.gap)) {
    addStrip(out, rows, (s) => [side(s, s.hw, s.base), side(s, -s.hw, s.base)], repeat); // b on the left: faces down
    for (const k of [-1, 1]) addStrip(out, rows, (s) => [side(s, k * s.hw, s.y), side(s, k * s.hw, s.base)], repeat);
  }
  return out;
}

// L2: the last `len` metres of road before each gap's lip, `lift` over the road, v along the road in `repeat` metres (a
// chevron texture repeats on it), so a child sees the jump coming.
export function lipStrip(G, { len = 6, lift = 0.05, repeat = 3 } = {}) {
  const out = empty();
  for (const g of G.gaps || []) {
    const R = G.ribbons[g.r], lip = R.samples[g.lip].d;
    addStrip(out, rowsAlong(R, lip - len, lip), (s) => [side(s, -s.hw, s.y + lift), side(s, s.hw, s.y + lift)], repeat);
  }
  return out;
}
