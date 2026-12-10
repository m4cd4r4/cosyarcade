// Block Kart - road graph (Cottesloe phase 1 spike, docs/kart/COTTESLOE-DESIGN.md).
// A track is a set of ribbons: ribbon 0 is the closed main loop, every other ribbon is a
// branch that leaves the main loop at one point and rejoins it further on. Each ribbon is the
// same kind of sample ring track.js builds (centre, tangent, lateral, half width, height), so
// wide areas are just a big half width and a deck is a ribbon (or a pass of the same ribbon)
// that is higher where it crosses another one.
//
// The driving surface is the UNION of all ribbons. A spatial hash finds every ribbon slice
// under a point; height decides which one a kart is on (the highest one at or below its feet
// plus a small step). Walls only stop a kart that leaves the union at its own level, so where
// two ribbons overlap (a fork mouth, a merge) the road is open.
//
// Progress: every sample carries p, its position in main-loop samples. A branch's p runs
// linearly from the main sample where it leaves to the one where it rejoins, so lap progress,
// place and wrong-way work the same on every route.
import * as THREE from '../../vendor/three.module.js';

export const GRAPH_TUNING = {
  ds: 2,              // metres between samples
  cell: 16,           // spatial hash cell, metres
  reach: 2,           // cells searched each way (covers half widths up to cell * reach)
  stepUp: 1.3,        // a surface this far above the feet still counts as ground (ramps)
  sliceSlack: 0.7,    // metres a point may sit beyond a slice's half length and still belong to it
  edgeSlack: 5,       // a slice is a candidate up to this far outside its half width (walls need it)
  levelDy: 1.0,       // two surfaces within this height are the same level (a fork mouth)
  passGap: 12,        // samples apart on one ribbon = a different pass (a figure-8 crossing)
};

const wrap = (i, n) => ((i % n) + n) % n;

// pts: [[x, y, z], ...]; hw: number or (u, x, z, y) => half width; closed: loop or open line.
// opts (the real tracks; the spike passes none): { flatH: true } = the curve is laid out flat and the
// heights are interpolated linearly between the control points along the arc, then smoothed, so a ramp
// never overshoots. A control point with a 4th element { edge: true } is a drop: past it the height
// jumps straight to the next point's (a seawall jump). Every ribbon gets solid (1 = road you can stand
// on; 0 = a jump gap, ground skips it), phys (1 = a real raised road with walls; 0 = paint on the sand),
// launch (the kicker before an edge or a gap) and gapLen (metres to the far side).
export function buildRibbon(pts, hw, closed, opts = null) {
  if (opts && opts.flatH) return buildFlatRibbon(pts, hw, closed, opts);
  const V = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(V, closed, 'centripetal');
  curve.arcLengthDivisions = 4000;
  const len = curve.getLength();
  const N = Math.max(4, Math.round(len / GRAPH_TUNING.ds));
  const ds = len / N;
  const P = curve.getSpacedPoints(N); // N+1 points
  const n = closed ? N : N + 1;       // an open ribbon keeps both end points
  const R = {
    closed, N: n, ds, len,
    cx: new Float32Array(n), h: new Float32Array(n), cz: new Float32Array(n),
    tx: new Float32Array(n), tz: new Float32Array(n), rx: new Float32Array(n), rz: new Float32Array(n),
    hw: new Float32Array(n), p: new Float32Array(n),
  };
  for (let i = 0; i < n; i++) { R.cx[i] = P[i].x; R.h[i] = P[i].y; R.cz[i] = P[i].z; }
  for (let i = 0; i < n; i++) {
    const a = closed ? wrap(i - 1, n) : Math.max(0, i - 1), b = closed ? wrap(i + 1, n) : Math.min(n - 1, i + 1);
    let dx = R.cx[b] - R.cx[a], dz = R.cz[b] - R.cz[a];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    R.tx[i] = dx; R.tz[i] = dz; R.rx[i] = dz; R.rz[i] = -dx; // same lateral basis as track.js
    R.hw[i] = typeof hw === 'function' ? hw(i / (n - 1), R.cx[i], R.cz[i], R.h[i]) : hw;
  }
  return R;
}

function buildFlatRibbon(pts, hw, closed, opts) {
  const V = pts.map((p) => new THREE.Vector3(p[0], 0, p[2]));
  const curve = new THREE.CatmullRomCurve3(V, closed, 'centripetal');
  const DIV = 4000;
  curve.arcLengthDivisions = DIV;
  const lens = curve.getLengths(DIV), len = lens[DIV];
  const N = Math.max(4, Math.round(len / GRAPH_TUNING.ds));
  const ds = len / N;
  const P = curve.getSpacedPoints(N);
  const n = closed ? N : N + 1;
  const R = {
    closed, N: n, ds, len,
    cx: new Float32Array(n), h: new Float32Array(n), cz: new Float32Array(n),
    tx: new Float32Array(n), tz: new Float32Array(n), rx: new Float32Array(n), rz: new Float32Array(n),
    hw: new Float32Array(n), p: new Float32Array(n),
    solid: new Uint8Array(n).fill(1), phys: new Uint8Array(n), launch: new Uint8Array(n), gapLen: new Float32Array(n),
    edgeAt: new Uint8Array(n),
  };
  // arc position (metres) of every control point
  const segs = closed ? pts.length : pts.length - 1, at = [];
  for (let k = 0; k <= segs; k++) at.push(lens[Math.round((k / segs) * DIV)]);
  const hOf = (k) => pts[k % pts.length][1];
  for (let i = 0; i < n; i++) {
    R.cx[i] = P[i].x; R.cz[i] = P[i].z;
    const s = i * ds;
    let k = 0; while (k < segs - 1 && s > at[k + 1]) k++;
    const u = Math.max(0, Math.min(1, (s - at[k]) / Math.max(1e-6, at[k + 1] - at[k])));
    const edge = pts[k][3] && pts[k][3].edge;
    R.h[i] = edge ? hOf(k + 1) : hOf(k) + (hOf(k + 1) - hOf(k)) * u;
    if (edge) R.edgeAt[i] = 1;
  }
  // smooth the heights (a moving average), never across an edge
  const sm = opts.smooth ?? 6, h0 = Float32Array.from(R.h);
  for (let i = 0; i < n; i++) {
    let a = 0, c = 0;
    for (let o = -sm; o <= sm; o++) {
      let j = i + o;
      if (closed) j = wrap(j, n); else if (j < 0 || j >= n) continue;
      if (R.edgeAt[j] !== R.edgeAt[i]) continue;
      a += h0[j]; c++;
    }
    R.h[i] = a / c;
  }
  for (let i = 0; i < n; i++) {
    const a = closed ? wrap(i - 1, n) : Math.max(0, i - 1), b = closed ? wrap(i + 1, n) : Math.min(n - 1, i + 1);
    let dx = R.cx[b] - R.cx[a], dz = R.cz[b] - R.cz[a];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    R.tx[i] = dx; R.tz[i] = dz; R.rx[i] = dz; R.rz[i] = -dx;
    R.hw[i] = typeof hw === 'function' ? hw(i / (n - 1), R.cx[i], R.cz[i], R.h[i]) : hw;
    R.phys[i] = R.h[i] > (opts.paintBelow ?? 0.2) ? 1 : 0;
  }
  // a drop edge: the last few road samples before it are the kicker
  for (let i = 1; i < n; i++) if (R.edgeAt[i] && !R.edgeAt[i - 1]) for (let k = 1; k <= 3 && i - k >= 0; k++) R.launch[i - k] = 1;
  // jump gaps over water: [from, to] fractions of the ribbon; ramp kicker of opts.kick metres before
  for (const [g0, g1] of opts.gaps || []) {
    const a = Math.round(g0 * (n - 1)), b = Math.round(g1 * (n - 1)), kick = Math.round((opts.kick || 12) / ds);
    for (let i = a; i <= b; i++) { R.solid[i] = 0; R.gapLen[i] = (b - a + 1) * ds; }
    for (let k = 1; k <= kick; k++) { const i = a - kick - 1 + k; if (i >= 0) { R.h[i] += (opts.rise || 1.5) * (k / kick); R.launch[i] = 1; } }
  }
  return R;
}

// def: { main: { points, hw }, branches: [{ id, from, to, points, hw }] }. from/to are main-loop
// fractions; a branch's own points are its middle only, its ends are taken from the main loop.
export function buildGraph(def) {
  const main = buildRibbon(def.main.points, def.main.hw, true, def.main.opts);
  main.id = 'main'; main.kind = def.main.kind || 'road';
  for (let i = 0; i < main.N; i++) main.p[i] = i;
  const ribbons = [main];
  const forks = [];
  for (const b of def.branches || []) {
    const i0 = wrap(Math.round(b.from * main.N), main.N), i1 = wrap(Math.round(b.to * main.N), main.N);
        const at = (i) => { const j = wrap(i, main.N); return [main.cx[j], main.h[j], main.cz[j]]; };
    const pts = [at(i0), ...b.points, at(i1)]; // the branch's own first points should ease off the main line
    const R = buildRibbon(pts, b.hw, false, b.opts);
    R.id = b.id; R.kind = b.kind || 'road';
    let span = i1 - i0; if (span <= 0) span += main.N;
    for (let i = 0; i < R.N; i++) R.p[i] = i0 + span * (i / (R.N - 1));
    R.from = i0; R.to = i1;
    // the shared mouth: main samples past the turn-off whose centre is still well inside the branch
    const join = [];
    for (let d = 0, bi = 0; d < main.N / 2; d++) {
      const j = wrap(i0 + d, main.N);
      let bd = 1e9;
      for (let c = bi; c < Math.min(R.N, bi + 40); c++) { const e = Math.hypot(R.cx[c] - main.cx[j], R.cz[c] - main.cz[j]); if (e < bd) { bd = e; bi = c; } }
      if (bd > R.hw[bi] * 0.6) break;
      join.push(bi);
    }
    forks.push({ r: ribbons.length, id: b.id, from: i0, to: i1, lead: Math.max(0, join.length - 1), join });
    ribbons.push(R);
  }
  // spatial hash: cell -> packed (ribbon << 16 | sample)
  const C = GRAPH_TUNING.cell, hash = new Map();
  ribbons.forEach((R, r) => {
    for (let i = 0; i < R.N; i++) {
      const key = Math.floor(R.cx[i] / C) * 65536 + Math.floor(R.cz[i] / C);
      let a = hash.get(key); if (!a) hash.set(key, (a = []));
      a.push((r << 16) | i);
    }
  });
  const G = { def, ribbons, main, forks, hash, N: main.N, ds: main.ds, len: main.len };
  return G;
}

// Every ribbon slice under (x, z): [{ r, i, f, s, lat, y, hw, on }]. One per ribbon pass.
export function query(G, x, z) {
  const T = GRAPH_TUNING, C = T.cell, cx = Math.floor(x / C), cz = Math.floor(z / C);
  const out = [];
  for (let a = -T.reach; a <= T.reach; a++) {
    for (let b = -T.reach; b <= T.reach; b++) {
      const list = G.hash.get((cx + a) * 65536 + (cz + b));
      if (!list) continue;
      for (const code of list) {
        const r = code >> 16, i = code & 0xffff, R = G.ribbons[r];
        if (R.solid && !R.solid[i]) continue; // a jump gap: nothing to stand on
        const dx = x - R.cx[i], dz = z - R.cz[i];
        const s = dx * R.tx[i] + dz * R.tz[i];
        if (Math.abs(s) > R.ds * 0.5 + T.sliceSlack) continue;
        const lat = dx * R.rx[i] + dz * R.rz[i];
        if (Math.abs(lat) > R.hw[i] + T.edgeSlack) continue;
        // one hit per ribbon pass: keep the slice nearest along the road
        let dup = -1;
        for (let k = 0; k < out.length; k++) {
          const o = out[k];
          if (o.r !== r) continue;
          let d = Math.abs(o.i - i); if (R.closed) d = Math.min(d, R.N - d);
          if (d < T.passGap) { dup = k; break; }
        }
        if (dup >= 0 && Math.abs(out[dup].s) <= Math.abs(s)) continue;
        const f = Math.max(-1, Math.min(1, s / R.ds));
        const j = R.closed ? wrap(i + (f >= 0 ? 1 : -1), R.N) : Math.max(0, Math.min(R.N - 1, i + (f >= 0 ? 1 : -1)));
        const y = R.h[i] + (R.h[j] - R.h[i]) * Math.abs(f);
        const hit = { r, i, f, s, lat, y, hw: R.hw[i], on: Math.abs(lat) <= R.hw[i] + 0.25 };
        if (dup >= 0) out[dup] = hit; else out.push(hit);
      }
    }
  }
  return out;
}

// The surface a kart with feet at height ky stands on: the highest hit at or below ky + stepUp.
// Ties (a fork mouth: two ribbons at the same height) prefer a hit that is on the road, then
// the kart's own ribbon, then the one it is most inside. Returns { hit, level } or null.
export function ground(G, hits, ky, preferR = 0) {
  let best = null;
  for (const h of hits) {
    if (h.y > ky + GRAPH_TUNING.stepUp) continue;
    if (!best) { best = h; continue; }
    if (h.y > best.y + GRAPH_TUNING.levelDy) { best = h; continue; }
    if (h.y < best.y - GRAPH_TUNING.levelDy) continue;
    const score = (q) => (q.on ? 4 : 0) + (q.r === preferR ? 1 : 0) - Math.abs(q.lat) / q.hw;
    if (score(h) > score(best)) best = h;
  }
  if (!best) return null;
  const level = hits.filter((h) => Math.abs(h.y - best.y) <= GRAPH_TUNING.levelDy);
  return { hit: best, level };
}

// The lowest surface above height y (a deck over the kart): its height, or null. For the camera.
export function ceiling(G, x, z, y) {
  let c = null;
  for (const h of query(G, x, z)) if (h.on && h.y > y + 2 && (c === null || h.y < c)) c = h.y;
  return c;
}

// Progress (main samples) at a hit, between samples.
export function progAt(G, h) {
  const R = G.ribbons[h.r];
  const j = R.closed ? wrap(h.i + 1, R.N) : Math.min(R.N - 1, h.i + 1);
  let dp = R.p[j] - R.p[h.i]; if (dp < -G.N / 2) dp += G.N;
  return R.p[h.i] + dp * h.f;
}

// The next sample along a route. choice(fork) -> true to take that branch.
export function next(G, r, i, choice) {
  const R = G.ribbons[r];
  if (r === 0) {
    // a kart still on the shared lead-in past the turn-off can still take the branch
    for (const f of G.forks) { const d = wrap(i - f.from, G.N); if (d <= f.lead && choice(f)) return [f.r, Math.min(G.ribbons[f.r].N - 1, f.join[d] + 1)]; }
    return [0, wrap(i + 1, R.N)];
  }
  if (i + 1 < R.N) return [r, i + 1];
  return [0, wrap(R.to + 1, G.N)];
}
export function walk(G, r, i, n, choice) {
  for (let k = 0; k < n; k++) [r, i] = next(G, r, i, choice);
  return [r, i];
}
// Is a fork's turn-off within n samples ahead on the main loop?
export function forkAhead(G, r, i, n) {
  if (r !== 0) return null;
  for (const f of G.forks) { const d = wrap(f.from - i, G.N); if (d <= n) return f; }
  return null;
}
