// The wooden homepage's stuff: painted wood with a grain, and the shapes its pieces are cut from (index.html, plan
// docs/home/PROJECT-PLAN.md). The grain is Kart 3D's wood look (games/kart3d/wake-style.js), copied here because that
// file brings nine other Kart 3D files with it and none of them ship. Everything is drawn in code, no files.
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { hash } from './home-wood-plan.js';

export { THREE, mergeGeometries, hash };
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const span = (t, a, b) => clamp((t - a) / (b - a)); // how far t is from a to b, 0..1
export const back = (u) => { u = clamp(u); const c = 1.9, v = u - 1; return u <= 0 ? 0 : 1 + (c + 1) * v * v * v + c * v * v; };

export class Spring { // a value that chases its goal, overshoots a little and settles
  constructor(k = 160, c = 12, x = 0) { this.k = k; this.c = c; this.x = x; this.v = 0; this.goal = x; }
  step(dt) { this.v += ((this.goal - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; }
  kick(v) { this.v += v; }
  set(x) { this.x = this.goal = x; this.v = 0; }
}

// ---------------------------------------------------------------- the paints
export const P = {
  ink: '#2c3f68', cream: '#fff4dd', white: '#fffaf0', red: '#d8593f', yellow: '#f0b02e', teal: '#2f8f8b', navy: '#3d5a94', kart: '#e8533f',
  sky: '#7cc9de', sky2: '#70c0d8', hills: ['#b5d873', '#86c25a', '#5ea64b'], brown: '#b9773f', brown2: '#9a5e2e', beech: '#eac68d',
  sand: '#f2d49a', sea: ['#7fc6de', '#4fa3cf', '#3d86ba'], ray: '#ffe07a', sunny: '#f7b52c', green: '#4fb944',
};
const TH = 0.13, BEVEL = 0.028; // a piece's thickness, and its rounded edge
export const THICK = TH;

const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const colourPicture = (w, h, draw) => { const t = picture(w, h, draw); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let grainMap = null;
function grain() { // long grain lines, closing on themselves top to bottom
  if (grainMap) return grainMap;
  let n = 0; const R = (a = 1, b = 0) => b + hash(n++, 21) * (a - b);
  grainMap = picture(256, 256, (c) => {
    c.fillStyle = '#8a8a8a'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const x = R(256), k = R(7, 1), p = R(TAU), v = R() < 0.7 ? 60 : 190; c.strokeStyle = `rgba(${v},${v},${v},${R(0.4, 0.1)})`; c.lineWidth = R(2.4, 0.6);
      for (const ox of [0, -256, 256]) { c.beginPath(); for (let y = 0; y <= 256; y += 8) c.lineTo(x + ox + Math.sin((y / 256) * TAU + p) * k, y); c.stroke(); }
    }
  });
  grainMap.colorSpace = THREE.NoColorSpace; grainMap.anisotropy = 4; return grainMap;
}
// the grain over a material, laid on from the shape's own three sides
function wooden(mat, amt = 0.2, scale = 0.5) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGrain: { value: grain() }, uGrainK: { value: new THREE.Vector2(scale, amt) } });
    sh.vertexShader = 'varying vec3 vGp, vGn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vGn = normal;');
    sh.fragmentShader = 'varying vec3 vGp, vGn; uniform sampler2D uGrain; uniform vec2 uGrainK;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 w = pow(abs(normalize(vGn)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 p = vGp * uGrainK.x;
          float g = texture2D(uGrain, p.zy).r * w.x + texture2D(uGrain, p.xz).r * w.y + texture2D(uGrain, p.xy).r * w.z;
          diffuseColor.rgb *= 1.0 + (g - 0.5) * 2.0 * uGrainK.y; }`);
  };
  mat.customProgramCacheKey = () => 'home-wood';
  return mat;
}
// one paint per colour; id keeps a paint apart that will be changed (a picture on it, a glow); two: seen from behind too
const made = new Map(), plain = new Map(); // plain: a paint that never changes, and whether it is seen from behind
export function paint(hex, { id = '', two = false } = {}) {
  const key = `${hex}|${id}|${two}`;
  if (!made.has(key)) { const m = wooden(new THREE.MeshLambertMaterial({ color: hex, side: two ? THREE.DoubleSide : THREE.FrontSide })); made.set(key, m); if (!id) plain.set(m, two); }
  return made.get(key);
}
const mixed = [false, true].map((two) => wooden(new THREE.MeshLambertMaterial({ vertexColors: true, side: two ? THREE.DoubleSide : THREE.FrontSide }))); // every plain paint in one: each piece brings its own colour
export const glow = (mesh, k) => { mesh.material = wooden(mesh.material.clone()); mesh.material.emissive.copy(mesh.material.color); mesh.material.emissiveIntensity = k; return mesh; };

// ---------------------------------------------------------------- pieces
export const group = (p, x = 0, y = 0, z = 0, live = false) => { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.live = live; p.add(g); return g; };
export const put = (parent, geo, mat, x = 0, y = 0, z = 0, s = 1) => {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? paint(mat) : mat); m.position.set(x, y, z); if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
};
const V2 = (x, y) => new THREE.Vector2(x, y);
export const shapeOf = (pts) => new THREE.Shape(pts.map(([a, b]) => V2(a, b)));
// one cut piece standing up in x and y, its back at z. k: times the usual thickness
export function piece(parent, shape, hex, x = 0, y = 0, z = 0, k = 1) {
  const s = Array.isArray(shape) ? shapeOf(shape) : shape, b = BEVEL * Math.min(1, k);
  return put(parent, new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, TH * k - b), bevelEnabled: true, bevelSize: b * 0.6, bevelOffset: -b * 0.6, bevelThickness: b, bevelSegments: 2, curveSegments: 14 }), hex, x, y, z);
}
export const flat = (mesh) => { mesh.receiveShadow = mesh.castShadow = false; return mesh; }; // a piece too far back for shadows
export const pole = (r0, r1, h, y = 0, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, y + h / 2, 0);
export const turned = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), n);
export const ball = (r, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b);

// ---------------------------------------------------------------- outlines
const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(n).slice(0, -1).map((p) => [p.x, p.y]);
export const smoothly = (pts, n = 60) => curve(pts, n);
export const disc = (rx, ry = rx, n = 40) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * rx, Math.sin((i / n) * TAU) * ry]);
export const rect = (w, h, x = 0, y = 0) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
export const cloudy = (s = 1) => [[-1.07, 0], ...Array.from({ length: 28 }, (_, i) => { const a = Math.PI * (1 - i / 27), k = 1 + 0.17 * Math.abs(Math.sin(a * 2)); return [Math.cos(a) * 1.05 * k, Math.sin(a) * 0.6 * k]; }), [1.07, 0]].map(([x, y]) => [x * s, y * s]);
export const withHole = (outer, inner) => { const s = shapeOf(outer); s.holes.push(new THREE.Path(inner.map(([a, b]) => V2(a, b)))); return s; };
// a rectangle with a hand-carved edge; wave 0 for a straight one
export function carved(w, h, seed, { inward = 1, wave = 0.055 } = {}) {
  const out = [], step = 0.42, sides = [[-w / 2, -h / 2, 1, 0, w], [w / 2, -h / 2, 0, 1, h], [w / 2, h / 2, -1, 0, w], [-w / 2, h / 2, 0, -1, h]]; let n = 0;
  if (!wave) return sides.map(([x, y]) => [x, y]);
  for (const [x, y, dx, dy, len] of sides) {
    const c = Math.max(2, Math.round(len / step));
    for (let i = 0; i < c; i++, n++) { const u = i / c, j = i ? (n % 2 ? 1 : -1) * wave * (0.6 + hash(n, seed) * 0.6) : 0; out.push([x + dx * len * u - dy * j * inward, y + dy * len * u + dx * j * inward]); }
  }
  return curve(out, out.length * 5);
}

// Some pieces of a group in as few draws as can be: all the plain paints in one, any other paint in one of its own
function merge(g, pieces) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), sets = new Map();
  for (const o of pieces) { const k = [plain.has(o.material) ? plain.get(o.material) : o.material.uuid, o.castShadow, o.receiveShadow].join(); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); }
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const mat = list[0].material, mix = list.some((o) => o.material !== mat);
    // a sculpted piece (the horse) brings its own painted coat, and has no uv: the coat stays, and uv is kept only when every piece has it
    const keep = ['position', 'normal', ...(list.every((o) => o.geometry.attributes.uv) ? ['uv'] : []), ...(mat.vertexColors && !mix ? ['color'] : [])];
    const geos = list.map((o) => {
      const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), { r, g: gr, b } = o.material.color; for (const k of Object.keys(q.attributes)) if (!keep.includes(k)) q.deleteAttribute(k); q.clearGroups();
      if (mix) { const c = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = gr; c[i + 2] = b; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      return q.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    });
    const one = new THREE.Mesh(mergeGeometries(geos), mix ? mixed[+plain.get(mat)] : mat); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; g.add(one);
    list.forEach((o) => { if (o.children.length) o.geometry = new THREE.BufferGeometry(); else o.removeFromParent(); });
  }
  return g;
}
const still = (o) => o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material);
// Every still piece of a group. Pieces that move are kept in their own groups (marked userData.live) and left alone.
export function bake(g) {
  const all = [], walk = (o) => { if (o.userData.live) return; if (still(o)) all.push(o); o.children.forEach(walk); };
  g.children.forEach(walk); return merge(g, all);
}
// A thing whose groups move, each on its own: the pieces of each group, group by group. moves: pieces that move by themselves
export function join(thing, moves = []) {
  const groups = []; thing.traverse((o) => { if (!o.isMesh) groups.push(o); });
  for (const g of groups) merge(g, g.children.filter((o) => still(o) && !o.children.length && !moves.includes(o)));
  return thing;
}
