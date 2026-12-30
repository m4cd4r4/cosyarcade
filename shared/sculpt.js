// Soft bodies made in code: lumps that melt into each other, as clay does under a thumb, then one closed skin over the lot.
// The cats (cats.js) and the horse (games/village/horse.js) are made with it, so a leg grows out of a body instead of being
// stuck on it. No three.js in here: sculpt() gives plain arrays, and shapeOf() hands them to whichever THREE the caller has.
//
// - sculpt(lumps, opts): { position, normal, color, index }. lumps, in order:
//     { e: [x, y, z], r: [rx, ry, rz], turn: [x, y, z] }   an egg (turn: radians, about its middle)
//     { a: [x, y, z], b: [x, y, z], r: [ra, rb] }          a limb, ra thick at a, rb at b
//     k: how softly it melts into what is there already (metres); cut: true scoops it out instead
//   opts.sharp: how many times the facets are halved where the colour changes, so a white sock has a clean edge
//   opts.cell: the size of a facet (metres); opts.paint(x, y, z, nx, ny, nz): the colour there, [r, g, b] from rgb()
// - rgb(hex), mixed(a, b, k), step(from, to, v), wobble(x, y, z): for painting a coat.
export const rgb = (hex) => { // a screen colour to the light it stands for (three.js lights in linear colour)
  const n = typeof hex === 'number' ? hex : parseInt(hex.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
};
export const mixed = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const step = (from, to, v) => { const k = Math.max(0, Math.min(1, (v - from) / (to - from))); return k * k * (3 - 2 * k); };
// A slow unevenness, -1 to 1: a coat's edge is never a ruled line.
export const wobble = (x, y, z) => (Math.sin(x * 9.1 + y * 5.3) + Math.sin(y * 11.7 - z * 7.9 + 1.3) + Math.sin(z * 13.3 + x * 6.1 + 2.1)) / 3;

// How far (x, y, z) is from a lump's skin: under 0 inside it.
function reader(l) {
  const { r } = l;
  if (l.a) {
    const [ax, ay, az] = l.a, bx = l.b[0] - ax, by = l.b[1] - ay, bz = l.b[2] - az, bb = bx * bx + by * by + bz * bz || 1e-9;
    return (x, y, z) => {
      const px = x - ax, py = y - ay, pz = z - az, h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / bb));
      const qx = px - bx * h, qy = py - by * h, qz = pz - bz * h; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (r[0] + (r[1] - r[0]) * h);
    };
  }
  const [ex, ey, ez] = l.e, [rx, ry, rz] = r, T = l.turn;
  let M = null;
  if (T) { // the lump turned: the point is turned back
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(T[0]), Math.sin(T[0]), Math.cos(T[1]), Math.sin(T[1]), Math.cos(T[2]), Math.sin(T[2])];
    M = [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy];
  }
  return (x, y, z) => {
    let px = x - ex, py = y - ey, pz = z - ez;
    if (M) { const ux = M[0] * px + M[1] * py + M[2] * pz, uy = M[3] * px + M[4] * py + M[5] * pz; pz = M[6] * px + M[7] * py + M[8] * pz; px = ux; py = uy; }
    px /= rx; py /= ry; pz /= rz; const a = Math.sqrt(px * px + py * py + pz * pz); px /= rx; py /= ry; pz /= rz; const b = Math.sqrt(px * px + py * py + pz * pz);
    return b < 1e-9 ? -Math.min(rx, ry, rz) : a * (a - 1) / b;
  };
}

// The whole sculpture's distance: each lump melted into the ones before it.
export function field(lumps) {
  const L = lumps.map((l) => ({ d: reader(l), k: l.k ?? 0.08, cut: !!l.cut }));
  return (x, y, z) => {
    let d = 1e3;
    for (const l of L) {
      const v = l.cut ? -l.d(x, y, z) : l.d(x, y, z), h = Math.max(0, l.k - Math.abs(d - v)) / l.k, s = h * h * l.k * 0.25;
      d = l.cut ? Math.max(d, v) + s : Math.min(d, v) - s;
    }
    return d;
  };
}

function bounds(lumps, pad) {
  const lo = [1e3, 1e3, 1e3], hi = [-1e3, -1e3, -1e3];
  for (const l of lumps) if (!l.cut) for (const [c, r] of l.a ? [[l.a, l.r[0]], [l.b, l.r[1]]] : [[l.e, l.turn ? Math.max(...l.r) : null]]) for (let i = 0; i < 3; i++) {
    const w = (r ?? l.r[i]) + pad; lo[i] = Math.min(lo[i], c[i] - w); hi[i] = Math.max(hi[i], c[i] + w);
  }
  return [lo, hi];
}

// Halve the facets that two colours meet on: a new point in the middle of each such edge, and each facet cut to suit (one, two
// or three of its edges), so neighbours always share their points.
function sharpen(pos, nor, col, index, paint, least) {
  const mids = new Map(), old = index.length;
  const mid = (a, b) => {
    const key = a < b ? a * 1e6 + b : b * 1e6 + a, had = mids.get(key); if (had !== undefined) return had;
    let m = -1, d = 0; for (let i = 0; i < 3; i++) d += Math.abs(col[a * 3 + i] - col[b * 3 + i]);
    if (d > least) {
      m = pos.length / 3; const p = [0, 1, 2].map((i) => (pos[a * 3 + i] + pos[b * 3 + i]) / 2), n = [0, 1, 2].map((i) => nor[a * 3 + i] + nor[b * 3 + i]), l = Math.hypot(...n) || 1;
      pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); col.push(...paint(...p, n[0] / l, n[1] / l, n[2] / l));
    }
    mids.set(key, m); return m;
  };
  const out = [];
  for (let t = 0; t < old; t += 3) {
    let a = index[t], b = index[t + 1], c = index[t + 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); const n = (ab >= 0) + (bc >= 0) + (ca >= 0);
    if (!n) { out.push(a, b, c); continue; }
    if (n === 3) { out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); continue; }
    while (n === 1 ? ab < 0 : ca >= 0) { [a, b, c] = [b, c, a]; [ab, bc, ca] = [bc, ca, ab]; }   // turned round so the cut edges come first
    if (n === 1) out.push(a, ab, c, ab, b, c); else out.push(ab, b, bc, a, ab, bc, a, bc, c);
  }
  index.length = 0; for (const i of out) index.push(i);
}

// The skin: one point in every cell the surface passes through, drawn onto the surface, joined to its neighbours.
// The same lumps painted another way (a horse's other coats) are only sculpted once.
const skins = new WeakMap();
// The skin alone, the slow part: skin() makes it, or gives the one that is there; takeSkin() puts in one made elsewhere (in a worker).
export function takeSkin(lumps, cell, S) { if (!skins.has(lumps)) skins.set(lumps, new Map()); const had = skins.get(lumps); if (!had.has(cell)) had.set(cell, S); }
export function skin(lumps, cell) { if (!skins.get(lumps)?.has(cell)) takeSkin(lumps, cell, skinOf(lumps, cell)); return skins.get(lumps).get(cell); }
export function sculpt(lumps, { cell = 0.04, paint = null, sharp = 2 } = {}) {
  const S = skin(lumps, cell), pos = S.pos.slice(), nor = S.nor.slice(), col = [], index = S.index.slice();
  if (paint) {
    for (let i = 0; i < pos.length; i += 3) { const c = paint(pos[i], pos[i + 1], pos[i + 2], nor[i], nor[i + 1], nor[i + 2]); col.push(c[0], c[1], c[2]); }
    for (let i = 0; i < sharp; i++) sharpen(pos, nor, col, index, paint, 0.16 + i * 0.2);
  }
  return { position: new Float32Array(pos), normal: new Float32Array(nor), color: paint ? new Float32Array(col) : null, index: pos.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index) };
}
function skinOf(lumps, cell) {
  const f = field(lumps), [lo, hi] = bounds(lumps, cell * 2.5), N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = N;
  const D = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
  // in blocks: one far from the skin (most of them) is all inside or all outside, so its middle speaks for it
  const Q = 4, reach = Q * cell * 0.87 * 1.7, near = [];
  for (let K = 0; K < nz; K += Q) for (let J = 0; J < ny; J += Q) for (let I = 0; I < nx; I += Q) {
    const m = f(lo[0] + (I + 1.5) * cell, lo[1] + (J + 1.5) * cell, lo[2] + (K + 1.5) * cell), far = Math.abs(m) > reach;
    if (!far) near.push([I, J, K]);
    for (let k = K; k < Math.min(nz, K + Q); k++) for (let j = J; j < Math.min(ny, J + Q); j++) for (let i = I; i < Math.min(nx, I + Q); i++) D[at(i, j, k)] = far ? m : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  }
  const id = new Int32Array(D.length).fill(-1), pos = [], nor = [], index = [];
  const slope = (x, y, z) => { const e = cell * 0.35, a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e), gx = a - b - c + d, gy = c + d - a - b, gz = b + d - a - c, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; return [gx / l, gy / l, gz / l]; };
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  const nearCells = (from, visit) => { for (const [I, J, K] of near) for (let k = Math.max(from, K); k < Math.min(nz - 1, K + Q); k++) for (let j = Math.max(from, J); j < Math.min(ny - 1, J + Q); j++) for (let i = Math.max(from, I); i < Math.min(nx - 1, I + Q); i++) visit(i, j, k); };
  nearCells(0, (i, j, k) => {
    let inside = 0;
    for (let q = 0; q < 8; q++) { c[q] = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) inside++; }
    if (inside === 0 || inside === 8) return;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) {
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    x = lo[0] + (i + x / n) * cell; y = lo[1] + (j + y / n) * cell; z = lo[2] + (k + z / n) * cell;
    let g = slope(x, y, z);
    for (let t = 0; t < 2; t++) { const d = Math.max(-cell, Math.min(cell, f(x, y, z))); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; g = slope(x, y, z); }
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(...g);
  });
  // a face across every grid line the surface crosses, wound so that it looks outwards
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) index.push(a, d, b, a, e, d); else index.push(a, b, d, a, d, e); };
  nearCells(1, (i, j, k) => {
    const here = D[at(i, j, k)] < 0;
    if (here !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !here);
    if (here !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !here);
    if (here !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !here);
  });
  for (let t = 0; t < index.length; t += 3) { // a facet folded over in a tight crease is turned to face outwards again
    const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    if ((uy * vz - uz * vy) * (nor[a] + nor[b] + nor[c]) + (uz * vx - ux * vz) * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + (ux * vy - uy * vx) * (nor[a + 2] + nor[b + 2] + nor[c + 2]) < 0) { index[t + 1] = c / 3; index[t + 2] = b / 3; }
  }
  return { pos, nor, index };
}

// The arrays as a three.js shape.
export function shapeOf(THREE, s) {
  const g = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'color']) if (s[n]) g.setAttribute(n, new THREE.BufferAttribute(s[n], 3));
  g.setIndex(new THREE.BufferAttribute(s.index, 1));
  return g;
}

// An eye: half a ball looking along +z, 1 across, painted in rings so every edge is a clean circle. rings: [share of a half turn, hex] outwards.
export function eyeball(rings, around = 28) {
  const position = [], normal = [], color = [], index = [];
  let from = 0;
  for (const [to, hex, hex2 = hex] of rings) {
    const A = rgb(hex), B = rgb(hex2), n = Math.max(1, Math.ceil((to - from) * 10)), base = position.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= around; i++) {
      const th = (from + (to - from) * j / n) * Math.PI, ph = i / around * Math.PI * 2, s = Math.sin(th), p = [Math.cos(ph) * s, Math.sin(ph) * s, Math.cos(th)];
      position.push(p[0] / 2, p[1] / 2, p[2] / 2); normal.push(...p); color.push(...mixed(B, A, (p[1] / (s || 1) + 1) / 2));   // hex2: the foot of the ring (an iris is lighter below)
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < around; i++) { const a = base + j * (around + 1) + i, b = a + around + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    from = to;
  }
  return { position: new Float32Array(position), normal: new Float32Array(normal), color: new Float32Array(color), index: new Uint16Array(index) };
}
