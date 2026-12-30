// The wooden look: painted toys. Colours, two finishes (painted, and bare under a thin coat of oil), and the shapes a toy maker has:
// boards sawn to an outline with their layers showing, turned pegs, beads, blocks and dowels. Drawn in code, no files. Used by
// Pebble Isle's Games Isle.
import * as THREE from '../../vendor/three.module.js';
import { toCreasedNormals } from '../../vendor/BufferGeometryUtils.js';
import { stuff, woodGrain, blend } from './stuff.js';
import { TAU } from './maths.js';

export const P = {
  red: '#e0483a', orange: '#f08533', yellow: '#f7c53d', lime: '#a9c94a', green: '#58ab55', pine: '#2f8465', teal: '#2fa39b', sky: '#7cc6e6', blue: '#3b80cf', navy: '#28467f', violet: '#8a6bc4', pink: '#f193ab', cream: '#fdf1d8', white: '#fffaf0', ink: '#3b2c2a',
  birch: '#f0d2a0', beech: '#dfae72', oak: '#c78d50', walnut: '#8a5836',
};
export const RAINBOW = [P.red, P.orange, P.yellow, P.green, P.sky, P.blue, P.violet];
export const G = woodGrain();
export const coat = (o = {}, g = {}) => stuff({ vertexColors: true, roughness: 0.4, envMapIntensity: 0.6, ...o }, { grain: G, scale: 0.42, bump: 0.45, tone: 0.2, glow: 0.22, fuzz: 0.08, ...g });
export const bare = (o = {}, g = {}) => coat({ roughness: 0.58, envMapIntensity: 0.42, ...o }, { tone: 0.42, bump: 0.7, ...g });

const C = new THREE.Color();
// Colour laid on whole faces, so a painted line has a sharp edge: hex, or (x, y, z, nx, ny, nz) => hex, asked at the middle of each.
// Then the light: smooth round a curve, sharp over a corner.
export function faces(g, hex, crease = 0.6) {
  const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (n !== 'position') q.deleteAttribute(n);
  const p = q.attributes.position, a = new Float32Array(p.count * 3), v = [0, 1, 2].map(() => new THREE.Vector3()), m = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
  q.clearGroups();
  for (let i = 0; i < p.count; i += 3) {
    v.forEach((k, j) => k.fromBufferAttribute(p, i + j)); m.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3); u.subVectors(v[1], v[0]).cross(w.subVectors(v[2], v[0])).normalize();
    C.set(typeof hex === 'function' ? hex(m.x, m.y, m.z, u.x, u.y, u.z) : hex); for (let j = 0; j < 3; j++) a.set([C.r, C.g, C.b], (i + j) * 3);
  }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return toCreasedNormals(q, crease);
}

// A skin over rows of points: rows[i][j], seen from the side where j runs right as i runs away. hex: (i, j) => colour of that patch.
// uv: metres across a picture that lies on it from above.
export function quads(rows, hex, { crease = 0.6, uv = 0 } = {}) {
  const pos = [], col = [], map = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) {
    const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j], d = rows[i + 1][j + 1]; C.set(hex(i, j));
    for (const p of [a, b, c, b, d, c]) { pos.push(...p); col.push(C.r, C.g, C.b); if (uv) map.push(p[0] / uv + 0.5, 0.5 - p[2] / uv); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(map, 2));
  return toCreasedNormals(g, crease);
}

export const shapeOf = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
export const plate = (w, h, r = 0.08) => {
  const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x * 0.98, y * 0.98);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -TAU / 4, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, TAU / 4); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, TAU / 4, TAU / 2); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, TAU / 2, TAU * 0.75);
  return s;
};
export const starOf = (n, r, k = 0.48) => shapeOf(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + TAU / 4, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; }));
export const disc = (r) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU); return s; };
// The layers of plywood on a sawn edge: how far through the board (0 to 1) to a colour.
export const ply = (k, layers = 5) => (Math.floor(Math.min(0.999, Math.max(0, k)) * layers) % 2 ? '#c08a52' : '#f3d9ab');
// A board sawn to a shape, this thick, lying in x and y with its front at +z. layers: show the plywood on its edge; without, the edge
// is painted too, a shade darker. back: another colour behind.
export function sawn(shape, thick = 0.12, hex = P.cream, { layers = 0, soft = 0.02, curve = 10, edge = null, back = null } = {}) {
  const side = edge || (typeof hex === 'function' ? P.beech : blend(hex, P.ink, 0.18));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, thick - soft * 2), steps: Math.max(1, layers), bevelEnabled: soft > 0, bevelSize: soft, bevelOffset: -soft, bevelThickness: soft, bevelSegments: 1, curveSegments: curve }).translate(0, 0, -thick / 2 + soft);
  return faces(g, (x, y, z, nx, ny, nz) => (Math.abs(nz) < 0.35 ? (layers ? ply(z / thick + 0.5, layers) : side) : back && nz < 0 ? back : typeof hex === 'function' ? hex(x, y, z, nx, ny, nz) : hex));
}
// A block with its corners taken off. Its middle is at 0.
export const block = (w, h, d, hex, r = 0.05) => sawn(plate(w, h, r), d, hex, { soft: Math.min(r, d * 0.3), curve: 3, edge: typeof hex === 'function' ? null : hex });
// Turned on a lathe: [radius, height] from the foot up. hex may be a rule on the height: give the outline a point where a colour ends.
export const turn = (pts, hex, n = 24, crease = 0.6) => faces(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), n), hex, crease);
export const bead = (r, hex, { flat = 0.86, n = 18, m = 9 } = {}) => turn(Array.from({ length: m + 1 }, (_, i) => { const a = (i / m) * Math.PI; return [Math.sin(a) ** 0.82 * r, -Math.cos(a) * r * flat]; }), hex, n, 1.2);
// A ring for a stacking tower: fat, round on the outside, its foot at 0.
export const ring = (r, h, hex, n = 26) => turn([[0.0005, 0], ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI; return [r - h / 2 + Math.cos(a) * h * 0.5, h / 2 + Math.sin(a) * h * 0.5]; }), [0.0005, h]], hex, n, 0.9);
// A cone with a rounded foot; bands: painted stripes, [from, to, hex] as shares of its height.
export function cone(r, h, hex, bands = [], n = 26) {
  const at = (k) => [r * (1 - k) + r * 0.06, h * (0.06 + 0.94 * k)], cuts = [...new Set([0, 1, ...bands.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
  return turn([[0, 0], [r * 0.92, 0], ...cuts.map(at), [0, h * 1.01]], (x, y) => { const k = (y / h - 0.06) / 0.94, b = bands.find(([a, c]) => k > a && k < c); return b ? b[2] : hex; }, n);
}
export const cup = (r0, r1, h, hex, n = 20) => turn([[0, 0], [r0 * 0.92, 0], [r0, h * 0.06], [r1, h * 0.94], [r1 * 0.94, h], [0, h]], hex, n);   // a tapered plug: foot, top, height

const up = new THREE.Vector3(0, 1, 0);
export function dowel(from, to, r = 0.05, hex = P.beech, n = 10, r1 = r) { // a round stick from one place to another
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a), l = d.length(), e = Math.min(r * 0.35, r1 * 0.35, l * 0.2);
  return turn([[0, 0], [r - e, 0], [r, e], [r1, l - e], [r1 - e, l], [0, l]], hex, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())).translate(a.x, a.y, a.z);
}
// Bent in steam: a round rod along points.
export function bent(pts, r, hex, { seg = 16, round = 8, closed = false } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), parts = [faces(new THREE.TubeGeometry(c, seg, r, round, closed), hex, 1)];
  if (!closed) for (const u of [0, 1]) { const p = c.getPointAt(u); parts.push(faces(new THREE.SphereGeometry(r, round, 5).translate(p.x, p.y, p.z), hex, 1.4)); }
  return parts;
}
// The heads of pegs, sunk in a board that lies flat: what holds it down.
export const studs = (spots, r = 0.07, hex = P.walnut) => spots.map(([x, y, z]) => turn([[r, -0.02], [r, 0.012], [r * 0.7, 0.03], [0, 0.034]], hex, 10).translate(x, y, z));
