// kart3d: the road graph (docs/kart3d/PROJECT-PLAN.md, "L1a and L1b in detail"). Copied and adapted from Block Kart's
// games/kart/graph.js (nothing is imported from games/kart/). No three.js and no DOM, so the sim and Node import it.
// A track is a set of ribbons: ribbon 0 is the main road, a closed loop or (def.main.open) a road with two ends; ribbons 1..n are branches that leave the main loop at
// one sample and rejoin it further on. Ribbons are kart3d's: `{ id, closed, length, step, samples, from, to }`, samples
// `{ x, z, y, h, hw, d, p }` 1 m apart (heading h points along (sin h, cos h); d metres along its own ribbon; p the lap
// fraction, 0 to 1 on the main loop, a branch's p linear from its turn-off's to its rejoin's).
// L2: a sample may be a `gap` (markGap): no road and no wall, a jump's hole; roofOver is the camera's ceiling test.
// L1b: a sample may be `open` (markOpen): its edge has no wall, a raised causeway's. A kart whose centre leaves an open
// slice has no ground under it (ground skips it) and is not pushed back (pushIn leaves it): it falls (sim.js).
// An open main road (P1): nothing that adds metres to d wraps, it stops at the ends (atD, rowAt, aheadBy, sepBy below
// wrap or not by the ribbon), p runs 0 to 1 and never folds, and capEnds is the wall across each end.
// The driving surface is the UNION of every ribbon's slices. A spatial hash finds every slice under a point; height
// picks the one a kart stands on. Lateral is kart3d's sign (locate in track.js): positive to the kart's right.

export const GRAPH = {
  step: 1,          // metres between samples
  sub: 40,          // curve points per control segment before resampling
  cell: 8,          // spatial hash cell, metres (the search reach is set from the widest half width)
  sliceSlack: 0.5,  // metres a point may sit beyond a slice's half length and still belong to it (the outside of a bend)
  edgeSlack: 5,     // a slice is a candidate up to this far outside its half width (walls need it)
  onSlack: 0.25,    // a hit this far past the half width still counts as on the road
  stepUp: 1.3,      // a surface this far above the feet still counts as ground
  levelDy: 1.0,     // two surfaces within this height are the same level (a fork mouth)
  passGap: 24,      // samples apart on one ribbon = a different pass (a figure-8 crossing)
  joinLook: 80,     // metres of branch searched for each main sample across a fork mouth
  joinShare: 1.0,   // a main sample is in the mouth while the branch's centre line is within this share of the main road's
                    // half width of it (still on the shared road, so a kart there can still turn onto the branch)
  endDeep: 6,       // an open road's end holds a point this far past it, and this far over or under it (capEnds)
  endHigh: 8,
  stay: 0.15,       // at a fork mouth a kart keeps its own ribbon unless another is this much better inside (share of half
                    // width): k.r does not flicker where two ribbons part
};

const mod = (i, n) => ((i % n) + n) % n;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Along a ribbon, round a loop or stopped at an open road's ends. rowAt: sample i; atD: distance d.
export const rowAt = (R, i) => (R.closed ? mod(i, R.samples.length) : clamp(i, 0, R.samples.length - 1));
export const atD = (R, d) => (R.closed ? mod(d, R.length) : clamp(d, 0, R.length));
// Metres forward from `from` to `to` (on an open road under 0: `to` is behind), and the short way between them, signed.
export const aheadBy = (R, from, to) => (R.closed ? mod(to - from, R.length) : to - from);
export const sepBy = (R, from, to) => (R.closed ? mod(to - from + R.length / 2, R.length) - R.length / 2 : to - from);
// A lap fraction: folded into 0 to 1 round a loop, held there on an open road (where 1 is the far end, not the start).
const fold = (G, p) => (G.main.closed ? mod(p, 1) : clamp(p, 0, 1));

// Centripetal Catmull-Rom between p1 and p2 at t in 0..1, over [x, z] or [x, z, y] (knots spaced by the ground
// distance). track.js builds Block Loop with it too.
export function crPoint(p0, p1, p2, p3, t) {
  const tj = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5) || 1e-6;
  const t0 = 0, t1 = t0 + tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const lerp = (a, b, ta, tb) => a.map((_, k) => ((tb - u) * a[k] + (u - ta) * b[k]) / (tb - ta));
  const a1 = lerp(p0, p1, t0, t1), a2 = lerp(p1, p2, t1, t2), a3 = lerp(p2, p3, t2, t3);
  const b1 = lerp(a1, a2, t0, t2), b2 = lerp(a2, a3, t1, t3);
  return lerp(b1, b2, t1, t2);
}

// A ribbon through points [x, z, y] (y defaults to 0), resampled every GRAPH.step metres along the ground. hw: a number
// or (u) => half width, u 0 to 1 along the ribbon. An open ribbon keeps both end points (its ends are extended
// straight, as three.js's CatmullRomCurve3 does). p is left 0 here: buildGraph sets it.
export function buildRibbon(points, hw, closed) {
  const P = points.map((q) => [q[0], q[1], q[2] || 0]), n = P.length;
  const ext = (a, b) => a.map((v, k) => 2 * v - b[k]);
  const get = (i) => (closed ? P[mod(i, n)] : i < 0 ? ext(P[0], P[1]) : i >= n ? ext(P[n - 1], P[n - 2]) : P[i]);
  const dense = [], segs = closed ? n : n - 1;
  for (let s = 0; s < segs; s++) for (let k = 0; k < GRAPH.sub; k++) dense.push(crPoint(get(s - 1), get(s), get(s + 1), get(s + 2), k / GRAPH.sub));
  if (!closed) dense.push(P[n - 1]);
  const M = dense.length, last = closed ? M : M - 1, cum = [0];
  for (let i = 1; i <= last; i++) { const a = dense[i - 1], b = dense[i % M]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const length = cum[last], N = Math.max(4, Math.round(length / GRAPH.step)), step = length / N, count = closed ? N : N + 1;
  const pts = [];
  for (let i = 0, j = 0; i < count; i++) {
    const want = i * step;
    while (j < last - 1 && cum[j + 1] < want) j++;
    const a = dense[j], b = dense[(j + 1) % M], f = (want - cum[j]) / (cum[j + 1] - cum[j] || 1);
    pts.push(a.map((v, k) => v + (b[k] - v) * f));
  }
  const samples = pts.map((q, i) => {
    const a = pts[closed ? mod(i - 1, count) : Math.max(0, i - 1)], b = pts[closed ? mod(i + 1, count) : Math.min(count - 1, i + 1)];
    return { x: q[0], z: q[1], y: q[2], h: Math.atan2(b[0] - a[0], b[1] - a[1]), hw: typeof hw === 'function' ? hw(i / (count - 1)) : hw, d: i * step, p: 0 };
  });
  return { id: 0, closed, length, step, samples, from: null, to: null };
}

// def: { main, branches: [{ id, from, to, points, hw }] }. main is { points, hw } (a closed loop), { points, hw, open: true }
// (a road with a start and an end) or a ribbon already built (Block Loop passes its own, so its samples do not move). from
// and to are metres along the main road, from < to; a
// branch's points are its middle only, its ends are the main samples at from and to.
export function buildGraph(def) {
  const main = def.main.samples ? def.main : buildRibbon(def.main.points, def.main.hw, !def.main.open);
  const N = main.samples.length;
  if (!def.main.samples) for (const s of main.samples) s.p = s.d / main.length;
  const ribbons = [main], forks = [];
  for (const b of def.branches || []) {
    const r = ribbons.length, i0 = rowAt(main, Math.round(b.from / main.step)), i1 = rowAt(main, Math.round(b.to / main.step));
    const end = (i) => { const s = main.samples[i]; return [s.x, s.z, s.y]; };
    const R = buildRibbon([end(i0), ...b.points, end(i1)], b.hw, false);
    Object.assign(R, { id: r, name: b.id, from: i0, to: i1 });
    const p0 = main.samples[i0].p, p1 = main.samples[i1].p, span = main.closed ? mod(p1 - p0, 1) || 1 : p1 - p0, last = R.samples.length - 1;
    R.samples.forEach((s, i) => { s.p = main.closed ? mod(p0 + (span * i) / last, 1) : p0 + (span * i) / last; });
    // the shared mouth (spike lesson 2): main samples past the turn-off with the branch's centre line still on the
    // main road, each mapped to its nearest branch sample
    const join = [], look = Math.round(GRAPH.joinLook / R.step);
    for (let k = 0, bi = 0; k < N / 2 && (main.closed || i0 + k < N); k++) {
      const m = main.samples[mod(i0 + k, N)];
      let bd = Infinity;
      for (let c = bi; c < Math.min(R.samples.length, bi + look); c++) { const e = Math.hypot(R.samples[c].x - m.x, R.samples[c].z - m.z); if (e < bd) { bd = e; bi = c; } }
      if (bd > m.hw * GRAPH.joinShare) break;
      join.push(bi);
    }
    forks.push({ r, id: b.id, from: i0, to: i1, lead: Math.max(0, join.length - 1), join });
    ribbons.push(R);
  }
  // spatial hash: cell -> packed (ribbon << 16 | sample); the heading's sine and cosine kept per sample
  const C = GRAPH.cell, hash = new Map(), sin = [], cos = [];
  let widest = 0;
  ribbons.forEach((R, r) => {
    sin.push(Float64Array.from(R.samples, (s) => Math.sin(s.h))); cos.push(Float64Array.from(R.samples, (s) => Math.cos(s.h)));
    R.samples.forEach((s, i) => {
      widest = Math.max(widest, s.hw);
      const key = cellKey(Math.floor(s.x / C), Math.floor(s.z / C));
      let a = hash.get(key); if (!a) hash.set(key, (a = []));
      a.push((r << 16) | i);
    });
  });
  const reach = Math.ceil((widest + GRAPH.edgeSlack + GRAPH.step) / C);
  return { def, ribbons, main, forks, hash, sin, cos, reach, N, step: main.step, length: main.length, open: false };
}

// Mark the samples of ribbon r that are open (no walls, a fall past the edge): test(sample) -> true. Sets G.open when
// any ribbon has one, which is what switches the sim's falling on (a track with none behaves as before).
export function markOpen(G, r, test) {
  for (const s of G.ribbons[r].samples) s.open = !!test(s);
  G.open = G.ribbons.some((R) => R.samples.some((s) => s.open));
  return G;
}
// Rail the open samples of the stretches [[r, from m, to m], ...]: where a race with a player on Help has a wall (sim.js
// race.railed; pushIn below, strips.js railAt). The rest of the open edge stays open in every race.
export function markRails(G, stretches) {
  for (const R of G.ribbons) for (const s of R.samples) s.rail = !!s.open && stretches.some(([r, a, b]) => r === R.id && s.d >= a && s.d <= b);
  return G;
}
const cellKey = (a, b) => a * 100003 + b;

// L2: mark the samples of ribbon r strictly between d0 (the lip) and d1 (the landing) as a gap: no road to stand on and no
// wall, while the ribbon runs on through it (d, p, laps and places are unchanged). Records { r, lip, land, len, drop } in
// G.gaps (sample indices, metres) and switches falling on (G.open), since a kart that misses the far side must be caught.
export function markGap(G, r, d0, d1) {
  const R = G.ribbons[r], S = R.samples, on = (d) => (R.closed ? Math.round(d / R.step) : rowAt(R, Math.round(d / R.step))), lip = on(d0), land = on(d1);
  for (let i = lip + 1; i < land; i++) { S[i].gap = true; S[i].open = false; S[i].y = S[lip].y; } // level with the lip, so the
  // road does not fall away before it (the leap, not a crest's drop, is what leaves the lip)
  (G.gaps ||= []).push({ r, lip, land, len: S[land].d - S[lip].d, drop: S[lip].y - S[land].y });
  G.open = true;
  return G;
}
// The gap of ribbon r that sample i lies in (lip < i < land), or null.
export const gapAt = (G, r, i) => (G.gaps || []).find((g) => g.r === r && i > g.lip && i < g.land) || null;

// L2: the camera's ceiling (the spike's roofOver, games/kart/graph-world.js, cut to the graph): the lowest road underside
// over (x, z) that is more than 1 m above y, the road less `depth` (its deck), or null when there is none.
export function roofOver(G, x, z, y, depth = 1.5) {
  let c = null;
  for (const h of query(G, x, z)) { if (!h.on || h.gap) continue; const under = h.y - depth; if (under > y + 1 && (c === null || under < c)) c = under; }
  return c;
}

// The slice of ribbon r's sample i seen from (x, z): { r, i, f, s, lat, y, hw, on, d, q }. s is metres along the
// sample's heading, f = s / step, lat metres to the right, y the road height between samples, d the distance along
// that ribbon at the point, q the squared distance to the sample.
export function hitAt(G, r, i, x, z) {
  const R = G.ribbons[r], S = R.samples, n = S.length, m = S[i];
  const dx = x - m.x, dz = z - m.z, sh = G.sin[r][i], ch = G.cos[r][i];
  const s = dx * sh + dz * ch, lat = -dx * ch + dz * sh;
  const f = Math.max(-1, Math.min(1, s / R.step));
  const j = R.closed ? mod(i + (f >= 0 ? 1 : -1), n) : Math.max(0, Math.min(n - 1, i + (f >= 0 ? 1 : -1)));
  const y = S[j].gap && !m.gap ? m.y : m.y + (S[j].y - m.y) * Math.abs(f); // L2: no slope towards a gap's lip level
  const d = R.closed ? mod(m.d + s, R.length) : G.main.closed ? m.d + s : clamp(m.d + s, 0, R.length);
  return { r, i, f, s, lat, y, hw: m.hw, on: Math.abs(lat) <= m.hw + GRAPH.onSlack, open: !!m.open, rail: !!m.rail, gap: !!m.gap, d, q: dx * dx + dz * dz };
}

// Every ribbon slice under (x, z), one per ribbon pass. Within a pass the slice kept is the sample nearest the point
// (as locate in track.js picks it).
export function query(G, x, z) {
  const T = GRAPH, C = T.cell, cx = Math.floor(x / C), cz = Math.floor(z / C), out = [];
  for (let a = -G.reach; a <= G.reach; a++) for (let b = -G.reach; b <= G.reach; b++) {
    const list = G.hash.get(cellKey(cx + a, cz + b));
    if (!list) continue;
    for (const code of list) {
      const r = code >> 16, i = code & 0xffff, R = G.ribbons[r], m = R.samples[i];
      const dx = x - m.x, dz = z - m.z, sh = G.sin[r][i], ch = G.cos[r][i];
      if (Math.abs(dx * sh + dz * ch) > R.step * 0.5 + T.sliceSlack) continue;
      if (Math.abs(-dx * ch + dz * sh) > m.hw + T.edgeSlack) continue;
      const q = dx * dx + dz * dz;
      let dup = -1;
      for (let k = 0; k < out.length; k++) {
        const o = out[k];
        if (o.r !== r) continue;
        let gap = Math.abs(o.i - i); if (R.closed) gap = Math.min(gap, R.samples.length - gap);
        if (gap < T.passGap) { dup = k; break; }
      }
      if (dup >= 0 && out[dup].q <= q) continue;
      const hit = hitAt(G, r, i, x, z);
      if (dup >= 0) out[dup] = hit; else out.push(hit);
    }
  }
  return out;
}

// No slice under the point (off every road, past edgeSlack): the nearest sample of ribbon r around `hint`.
export function nearHit(G, r, x, z, hint, win = 14) {
  const S = G.ribbons[r].samples, n = S.length, closed = G.ribbons[r].closed;
  let best = Math.max(0, Math.min(n - 1, hint)), bd = Infinity;
  for (let k = -win; k <= win; k++) {
    const i = closed ? mod(hint + k, n) : hint + k;
    if (i < 0 || i >= n) continue;
    const q = (S[i].x - x) ** 2 + (S[i].z - z) ** 2;
    if (q < bd) { bd = q; best = i; }
  }
  return hitAt(G, r, best, x, z);
}

// Walls: the edge of the union of slices at the kart's level (the highest surface at or below ky + stepUp, and every
// slice within levelDy of it), open where two ribbons overlap. A kart whose centre is inside no slice by `margin` is
// pushed back across the edge it is least past (along that slice's lateral). Returns null when inside, else
// { hit, side, dx, dz, hits }: the slice pushed against (its lat now side * (hw - margin)), the push, and every hit
// seen from the pushed point. railed: a railed stretch of open edge (markRails) holds the kart too
// (sim.js race.railed); a gap never does.
export function pushIn(G, hits, x, z, ky, margin, railed = false) {
  const under = hits.filter((h) => h.y <= ky + GRAPH.stepUp);
  if (!under.length) return null;
  const top = Math.max(...under.map((h) => h.y));
  let w = null, ex = Infinity;
  for (const h of under) {
    if (h.y < top - GRAPH.levelDy) continue;
    const e = Math.abs(h.lat) - (h.hw - margin);
    if (e <= 0) return null;
    if (e < ex) { ex = e; w = h; }
  }
  if ((w.open && !(railed && w.rail)) || w.gap) return null; // the nearest edge is an open causeway's or a gap's: no wall, the kart goes over it
  const side = Math.sign(w.lat), dx = G.cos[w.r][w.i] * side * ex, dz = -G.sin[w.r][w.i] * side * ex;
  const moved = hits.map((h) => (h === w ? { ...h, lat: side * (h.hw - margin), on: true } : hitAt(G, h.r, h.i, x + dx, z + dz)));
  return { hit: moved[hits.indexOf(w)], side, dx, dz, hits: moved };
}

// The two ends of an open main road are walls across it: a point less than `margin` inside an end (or a little past it) is
// pushed back in. Returns { dx, dz }, or null (always null on a loop). Height keeps another stretch passing over out of it.
export function capEnds(G, x, z, y, margin) {
  const R = G.main;
  if (R.closed) return null;
  for (const [i, way] of [[0, 1], [R.samples.length - 1, -1]]) {
    const m = R.samples[i], dx = x - m.x, dz = z - m.z, sh = G.sin[0][i], ch = G.cos[0][i];
    const inside = way * (dx * sh + dz * ch), lat = -dx * ch + dz * sh;
    if (inside >= margin || inside < -GRAPH.endDeep || Math.abs(lat) > m.hw + GRAPH.edgeSlack || Math.abs(y - m.y) > GRAPH.endHigh) continue;
    return { dx: sh * way * (margin - inside), dz: ch * way * (margin - inside) };
  }
  return null;
}

// The surface a kart with feet at ky stands on: the highest hit at or below ky + stepUp. Hits on one level (a fork
// mouth) prefer one on the road, then the one the kart is most inside, ties to its own ribbon (preferR), which also
// keeps a margin (GRAPH.stay) so the kart does not flicker between two ribbons as they part. Returns { hit, level }
// (level: every hit at that height) or null.
export function ground(G, hits, ky, preferR = 0) {
  let best = null;
  const score = (q) => (q.on ? 4 : 0) - Math.abs(q.lat) / q.hw - (q.r === preferR ? 0 : GRAPH.stay);
  for (const h of hits) {
    if (h.y > ky + GRAPH.stepUp || (h.open && !h.on) || h.gap) continue; // past an open edge, or over a gap, there is no road
    if (!best || h.y > best.y + GRAPH.levelDy) { best = h; continue; }
    if (h.y < best.y - GRAPH.levelDy) continue;
    const a = score(h), b = score(best);
    if (a > b + 1e-9 || (Math.abs(a - b) <= 1e-9 && h.r === preferR && best.r !== preferR)) best = h;
  }
  if (!best) return null;
  return { hit: best, level: hits.filter((h) => Math.abs(h.y - best.y) <= GRAPH.levelDy) };
}

// The point on ribbon R at distance d and lateral lat (track.js's pointAt on a closed ribbon; an open one clamps).
export function pointOn(R, d, lat = 0) {
  const N = R.samples.length, k = Math.round(d / R.step), i = R.closed ? mod(k, N) : Math.max(0, Math.min(N - 1, k)), s = R.samples[i];
  return { x: s.x - Math.cos(s.h) * lat, z: s.z + Math.sin(s.h) * lat, h: s.h, i, s };
}

// Lap progress (0 to 1) at distance d along ribbon r (on the main road d / length).
export function pAt(G, r, d) {
  const R = G.ribbons[r];
  if (R.closed) return mod(d / R.length, 1);
  if (r === 0) return clamp(d / R.length, 0, 1);
  const S = R.samples, i = Math.max(0, Math.min(S.length - 2, Math.floor(d / R.step)));
  let dp = S[i + 1].p - S[i].p; if (G.main.closed && dp < -0.5) dp += 1;
  return fold(G, S[i].p + dp * (d / R.step - i));
}

// Where m metres further along the road from d on ribbon r is: the main loop stays on the main loop (d is left
// unwrapped, pointOn wraps it); a branch runs to its end and rejoins the main loop there. With a route, choice(fork)
// -> true takes that branch: asked only for the nearest turn-off within m ahead, or for the fork whose mouth the kart
// is in (spike lesson 2: from main sample k past the turn-off, the branch at join[k]), so a track with no fork never
// asks it. A kart that has drifted onto a branch in its mouth without choosing it is led back to the main road.
export function ahead(G, r, d, m, choice = null) {
  if (r === 0) {
    if (choice && G.forks.length) {
      const R0 = G.main, i = rowAt(R0, Math.round(d / G.step));
      let near = null, gap = Infinity;
      for (const f of G.forks) {
        const k = R0.closed ? mod(i - f.from, G.N) : i - f.from;
        if (k >= 0 && k <= f.lead) { if (choice(f)) return ahead(G, f.r, f.join[k] * G.ribbons[f.r].step, m, choice); continue; }
        const to = aheadBy(R0, d, R0.samples[f.from].d);
        if (to >= 0 && to <= m && to < gap) { near = f; gap = to; }
      }
      if (near && choice(near)) return ahead(G, near.r, 0, m - gap, choice);
    }
    return { r: 0, d: G.main.closed ? d + m : clamp(d + m, 0, G.length) };
  }
  const R = G.ribbons[r];
  if (choice) {
    const f = G.forks.find((q) => q.r === r), i = Math.round(d / R.step);
    if (i <= f.join[f.lead] && !choice(f)) return ahead(G, 0, G.main.samples[rowAt(G.main, f.from + Math.max(0, f.join.findIndex((j) => j >= i)))].d, m, choice);
  }
  if (d + m <= R.length) return { r, d: d + m };
  return choice ? ahead(G, 0, G.main.samples[R.to].d, d + m - R.length, choice) : ahead(G, 0, G.main.samples[R.to].d, d + m - R.length);
}

// Lap progress (0 to 1) at a hit, between samples.
export function progAt(G, h) {
  const S = G.ribbons[h.r].samples, n = S.length, closed = G.ribbons[h.r].closed;
  const j = closed ? mod(h.i + 1, n) : Math.min(n - 1, h.i + 1), k = closed ? h.i : Math.min(h.i, n - 2);
  let dp = S[j].p - S[k].p; if (G.main.closed && dp < -0.5) dp += 1;
  return fold(G, S[h.i].p + dp * h.f);
}

// The road height at d along ribbon R, between samples (a closed ribbon wraps, an open one clamps).
export function heightOn(R, d) {
  const S = R.samples, n = S.length, u = d / R.step;
  // L2: between a gap sample and road, the road's own height (the gap's samples sit at the lip's level, and sloping from
  // them to the landing made a ramp in the air in the last metre before the far road)
  const mix = (a, b, f) => (a.gap !== b.gap ? (a.gap ? b.y : a.y) : a.y + (b.y - a.y) * f);
  if (R.closed) { const i = Math.floor(u); return mix(S[mod(i, n)], S[mod(i + 1, n)], u - i); }
  const i = Math.max(0, Math.min(n - 2, Math.floor(u))), f = Math.max(0, Math.min(1, u - i));
  return mix(S[i], S[i + 1], f);
}

// A track object from a def (the plan's shape; no ramp, no pieces, no pickups unless `extra` brings them): the graph,
// and heightAt from the samples' y. The fork fixture uses it; L1b's sky.js can.
export function graphTrack(name, def, extra = {}) {
  const graph = buildGraph(def);
  return { name, ribbons: graph.ribbons, graph, length: graph.length, pieces: {}, pickups: [], places: {}, heightAt: (d, r = 0) => heightOn(graph.ribbons[r], d), ...extra };
}

// Spike lesson 4, checked on every ribbon: half width changes at most widthRate m a metre, and half width stays under
// bendShare times the bend radius (curvature from the heading change between neighbouring samples). Returns the worst
// of each ({ rate, share }, share = half width / radius) and every sample that breaks either ({ r, i, rate, share }).
export const RULE = { widthRate: 0.5, bendShare: 0.8 };
export function defRule(G, T = RULE) {
  let rate = 0, share = 0;
  const bad = [];
  for (const R of G.ribbons) {
    const S = R.samples, n = S.length;
    for (let i = 0; i < (R.closed ? n : n - 1); i++) {
      const a = S[i], b = S[(i + 1) % n], dh = Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h));
      const w = Math.abs(b.hw - a.hw) / R.step, s = (Math.max(a.hw, b.hw) * Math.abs(dh)) / R.step;
      rate = Math.max(rate, w); share = Math.max(share, s);
      if (w > T.widthRate || s >= T.bendShare) bad.push({ r: R.id, i, rate: w, share: s });
    }
  }
  return { rate, share, bad };
}
