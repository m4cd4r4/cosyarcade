// kart3d: the land under the Perth city road (docs/kart3d/perth/PLAN.md): how high it is, where the river and the parks are, and
// how far a spot is from the road. From the baked map (perth-map.js) and the road as built (perth.js).
// Pure: no three.js, no DOM.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
export const LAND = {
  bed: -4,                   // the river's bed (m); its surface is at 0
  low: 1.4,                  // dry land is never lower
  under: 0.5,                // the land lies this far under a road that runs on it
  cut: { deep: 11, half: 11, bank: 8, long: 150 }, // the freeway's cutting under the big leap: this far under the landing, this wide each side, its banks, its length each way
  flat: 14, blend: 40,        // it is flat this far past the road's edge, and has its own shape again this much further out
};

export const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const boxed = (rings) => { const xs = rings.flat().map((p) => p[0]), zs = rings.flat().map((p) => p[1]); return { rings, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; };
const within = (a, x, z) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1 && a.rings.reduce((c, r) => c !== inRing(r, x, z), false);

export function perthGround(map, G) {
  const M = map.ground, lakes = map.water.map(boxed), greens = map.parks.map(boxed), CELL = 20, cells = new Map(), key = (a, b) => a * 9973 + b;
  // every fourth metre of every road, by square, for the nearest one to a spot
  G.ribbons.forEach((R) => R.samples.forEach((s, i) => { if (i % 4) return; const k = key(Math.floor(s.x / CELL), Math.floor(s.z / CELL)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({ s, R, i }); }));
  // { edge: metres past that road's edge (under 0 on it), s: its sample, R, i }, or null further off than `reach`
  function near(x, z, reach = 60) {
    const n = Math.ceil(reach / CELL), a = Math.floor(x / CELL), b = Math.floor(z / CELL); let best = null;
    for (let p = -n; p <= n; p++) for (let q = -n; q <= n; q++) for (const c of cells.get(key(a + p, b + q)) || []) { const edge = Math.hypot(c.s.x - x, c.s.z - z) - c.s.hw; if (edge < reach && (!best || edge < best.edge)) best = { edge, ...c }; }
    return best;
  }
  // the freeway: straight across the road's first leap, { x, z, y, ax, az (the way it runs), long }
  const leap = (G.gaps || []).find((g) => g.r === 0), S0 = G.main.samples, a0 = leap && S0[leap.lip], b0 = leap && S0[leap.land], K = LAND.cut;
  const freeway = leap ? { x: (a0.x + b0.x) / 2, z: (a0.z + b0.z) / 2, y: b0.y - K.deep, ax: Math.cos(b0.h), az: -Math.sin(b0.h), long: K.long } : null;
  const water = (x, z) => lakes.some((l) => within(l, x, z));
  function bare(x, z) { // the land's own height, with no road
    const c = clamp((x - M.x0) / M.cell, 0, M.nx - 1.001), r = clamp((z - M.z0) / M.cell, 0, M.nz - 1.001), i = Math.floor(r), j = Math.floor(c), u = r - i, v = c - j, Y = (a, b) => M.y[a * M.nx + b];
    return Math.max(LAND.low, (Y(i, j) * (1 - v) + Y(i, j + 1) * v) * (1 - u) + (Y(i + 1, j) * (1 - v) + Y(i + 1, j + 1) * v) * u);
  }
  // The land as drawn and stood on: the river's bed, else its own height, brought level with a road that lies on it.
  function at(x, z) {
    const h = level(x, z); if (!freeway) return h;
    const dx = x - freeway.x, dz = z - freeway.z, off = Math.abs(dx * freeway.az - dz * freeway.ax), past = Math.abs(dx * freeway.ax + dz * freeway.az) - freeway.long;
    return off > K.half + K.bank || past > 0 ? h : Math.min(h, freeway.y + ease(clamp((off - K.half) / K.bank, 0, 1)) * Math.max(0, h - freeway.y));
  }
  // a road's height there; in a leap, the lower of its two ends
  const low = (n) => { const g = n.s.gap && G.gaps.find((q) => q.r === n.R.id && n.i > q.lip && n.i < q.land); return g ? Math.min(n.s.y, n.R.samples[g.land].y) : n.s.y; };
  function level(x, z) {
    if (water(x, z)) return LAND.bed;
    const h = bare(x, z), n = near(x, z); if (!n || n.s.bridge) return n && n.edge < 6 ? Math.min(h, low(n) - 3) : h;
    const f = 1 - ease(clamp((n.edge - LAND.flat) / LAND.blend, 0, 1));
    return h * (1 - f) + (n.s.y - LAND.under) * f;
  }
  // Where grass grows: the map's parks, the hill, and the gardens round the foot of the public stairs.
  const steps = (G.ribbons.find((R) => R.name === 'steps') || { samples: [] }).samples.filter((_, i) => i % 12 === 0);
  const green = (x, z) => greens.some((g) => within(g, x, z)) || bare(x, z) > 40 || steps.some((s) => Math.hypot(s.x - x, s.z - z) < 75);
  return { at, bare, near, water, freeway, garden: green, park: (x, z) => greens.some((g) => within(g, x, z)) };
}
