// Pebble Isle - the corals drawn in code (rules: reefsim.js), in plain shapes: seven of them, by what was done, and nine models, because
// bubbles and wings come both in clay (round) and in paper (folded). Each is one mesh standing on y = 0, about 1.7 tall, painted in
// greys that its colour then tints, so one model serves all six colours. A game with looks has looks/coral.js's.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { cartoon, disposeOwned } from '../../shared/toon.js';

export const CORAL_VIS = {
  tints: [0xff8f7d, 0xffc94f, 0x6fd6a6, 0x74bdf5, 0xb596f2, 0xff86bd],   // coral, honey, mint, sky, lilac, rose: TUNING.REEF.COLOURS of them, one for each note
  foot: 0.62,                                                            // how dark it is at the bottom; its tips keep the whole colour
  tall: 1.7,
};
const TAU = Math.PI * 2, V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const ball = (r, x, y, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z);
const folded = (r, x, y, z = 0) => new THREE.IcosahedronGeometry(r, 1).rotateZ(x * 2).translate(x, y, z);      // a ball folded out of paper
const stalk = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r, 10);
const ring = (r, tube, y) => new THREE.TorusGeometry(r, tube, 12, 26).rotateX(Math.PI / 2).translate(0, y, 0);

// ---------------------------------------------------------------- the shapes: each a list of parts
function buds() { // round buds on bending stalks, a tall one in the middle
  const one = (a, out, h, r) => { const x = Math.sin(a) * out, z = Math.cos(a) * out; return [stalk([V3(x * 0.15, 0, z * 0.15), V3(x * 0.45, h * 0.5, z * 0.45), V3(x, h, z)], 0.12), ball(r, x, h + r * 0.4, z)]; };
  return [...one(0, 0, 1.3, 0.3), ...Array.from({ length: 6 }, (_, i) => one((i / 6) * TAU + 0.4, 0.62 + (i % 2) * 0.1, 0.62 + (i % 3) * 0.2, 0.2 + (i % 2) * 0.05)).flat()];
}
function cups() { // cups standing in one another, a little crooked, and a small one beside them
  const cup = (s, x, y, z, roll) => new THREE.LatheGeometry([[0.001, 0], [0.17, 0], [0.19, 0.14], [0.4, 0.4], [0.53, 0.66], [0.5, 0.71], [0.44, 0.66], [0.3, 0.42], [0.001, 0.3]].map(([r, h]) => new THREE.Vector2(r, h)), 26).scale(s, s, s).rotateZ(roll).translate(x, y, z);
  return [cup(1.3, 0, 0, 0, 0.04), cup(1.05, -0.03, 0.55, 0, -0.14), cup(0.82, 0.08, 1.02, 0, 0.16), cup(0.6, 0.72, 0, 0.3, -0.18)];
}
export const BUBBLES = [[0.52, 0, 0.48], [0.36, -0.55, 0.34, 0.12], [0.4, 0.54, 0.38, 0.08], [0.32, 0.05, 0.3, 0.5], [0.4, 0.1, 1.06, 0.04], [0.28, -0.36, 0.92, 0.14], [0.25, 0.5, 0.94, -0.04], [0.22, -0.06, 1.5, 0.02]];   // [size, x, y, z]
const bubbles = (one) => BUBBLES.map((b) => one(...b));
function arch() { // horseshoes: a big one standing on its ends, two small ones leaning by it
  const shoe = (s, x, z, yaw, lean) => {
    const at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r], n = 26, end = 2.45, o = Array.from({ length: n + 1 }, (_, i) => at(0.86, -end + (i / n) * end * 2)), inn = Array.from({ length: n + 1 }, (_, i) => at(0.5, end - (i / n) * end * 2));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...o, ...inn].map(([u, v]) => new THREE.Vector2(u, v))), { depth: 0.3, bevelEnabled: false });
    return g.translate(0, -Math.cos(end) * 0.86, -0.15).scale(s, s, s).rotateX(lean).rotateY(yaw).translate(x, 0, z);
  };
  return [shoe(1.1, 0, -0.1, 0, 0), shoe(0.56, -0.56, 0.42, 0.55, -0.16), shoe(0.46, 0.52, 0.46, -0.6, -0.16)];
}
function pair() { // two friends who lean on each other
  const one = (h, r, x, roll) => [new THREE.CapsuleGeometry(r * 0.78, h, 8, 18).translate(0, h / 2 + r * 0.5, 0), ball(r, 0, h + r * 1.05, 0)].map((g) => g.rotateZ(roll).translate(x, 0, 0));
  return [...one(0.95, 0.42, -0.5, -0.2), ...one(0.66, 0.36, 0.52, 0.3), ball(0.62, 0, 0.02, 0, 1.25, 0.3, 0.8)];
}
const tower = () => [ring(0.5, 0.2, 0.2), ball(0.38, 0, 0.62), ring(0.36, 0.16, 0.98), ball(0.27, 0, 1.28), ball(0.15, 0, 1.6)];
const wingStem = () => stalk([V3(0, 0), V3(0.03, 0.55), V3(0, 1.25)], 0.12);
const wings = () => [wingStem(), ball(0.17, 0, 1.38), ...[-1, 1].flatMap((s) => [
  new THREE.SphereGeometry(1, 20, 14).scale(0.52, 0.4, 0.13).rotateZ(s * 0.62).translate(s * 0.52, 1.18, 0), new THREE.SphereGeometry(1, 18, 12).scale(0.36, 0.3, 0.12).rotateZ(-s * 0.35).translate(s * 0.42, 0.58, 0.03)])];
function fans() { // the same wings folded out of paper: pleats that turn this way and that
  const pleat = (len, wide, a, tip, y) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(wide / 2, len * 0.9), new THREE.Vector2(0, len), new THREE.Vector2(-wide / 2, len * 0.9)]), { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025).rotateY(tip).rotateZ(-a).translate(0, y, 0);
  const fan = (s, n, from, to, len, y) => Array.from({ length: n }, (_, i) => pleat(len, len * 0.36, s * (from + ((to - from) * i) / (n - 1)), i % 2 ? 0.5 : -0.5, y));
  return [wingStem(), folded(0.18, 0, 1.36), ...[-1, 1].flatMap((s) => [...fan(s, 6, 0.42, 1.62, 1.08, 0.72), ...fan(s, 4, 1.35, 2.0, 0.66, 0.62)])];
}
const MODELS = { buds, cups, 'bubbles-clay': () => bubbles(ball), 'bubbles-paper': () => bubbles(folded), arch, pair, tower, 'wings-clay': wings, 'wings-paper': fans };

export const coralParts = (s, m) => (MODELS[s] || MODELS[s + '-' + m])();
// A look brings corals of its own (looks/coral.js): { build(piece, tint), bed(parent) }.
let look = null;
export const setCorals = (l) => { look = l; };
function coralGeometry(s, m) {
  const parts = coralParts(s, m).map((g) => { const f = g.index ? g.toNonIndexed() : g; if (f !== g) g.dispose(); return f; }), g = mergeGeometries(parts), p = g.attributes.position, c = new Float32Array(p.count * 3);
  parts.forEach((x) => x.dispose());
  for (let i = 0; i < p.count; i++) c.fill(CORAL_VIS.foot + (1 - CORAL_VIS.foot) * Math.min(1, Math.max(0, p.getY(i) / (CORAL_VIS.tall * 0.75))), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
// One piece of coral: { s, m, c } as the rules have it.
export function buildCoral(piece, tint = null) {
  if (look) return look.build(piece, tint);
  const { s, m, c } = piece;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(coralGeometry(s, m), new THREE.MeshLambertMaterial({ color: tint ?? CORAL_VIS.tints[c], vertexColors: true })));
  return cartoon(g);
}
// The corals that stand on the island: add() gives back what to move, turn and stretch; draw() shows it, once a frame.
export function coralBed(parent) {
  if (look) return look.bed(parent);
  const all = new Set(), bed = {
    add(piece, tint) { const m = buildCoral(piece, tint); m.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.castShadow = true; o.receiveShadow = true; } }); parent.add(m); all.add(m); return m; },
    remove(m) { all.delete(m); m.removeFromParent(); disposeOwned(m); },
    draw() {}, clear() { for (const m of [...all]) bed.remove(m); },
  };
  return bed;
}
// How a played coral moves, k from 0 to 1, each shape in its own way: turned by r about each axis, stretched by s. Still at both ends.
export function coralMove(s, k, big = 1) {
  const fade = big * (1 - k) ** 1.4 * Math.min(1, k * 12), w = (n) => Math.sin(k * n * TAU) * fade, out = { rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 };
  if (s === 'buds') { out.rz = w(3) * 0.3; out.rx = w(2) * 0.12; }                                        // nods on its stalks
  else if (s === 'cups') { out.rz = w(6) * 0.13; out.ry = w(3) * 0.5; }                                   // rattles
  else if (s === 'bubbles') { const b = w(3.5) * 0.28; out.sy = 1 + b; out.sx = out.sz = 1 - b * 0.6; }   // wobbles, tall and wide
  else if (s === 'arch') out.rx = w(3) * 0.38;                                                            // rocks to and fro
  else if (s === 'pair') { out.rz = w(4) * 0.2; out.sy = 1 + Math.abs(w(4)) * 0.16; }                     // the two dance
  else if (s === 'tower') { out.sy = 1 + w(2.5) * 0.34; out.ry = w(1.5) * 1.1; }                          // springs up and spins
  else if (s === 'wings') { out.sx = 1 - Math.abs(w(4)) * 0.6; out.rx = w(2) * 0.1; }                     // flaps
  return out;
}
// The Queen's gift on the reef's island: a low round bed for two cats, a shell at its head with her crown on it.
export function buildQueenBed() {
  const g = new THREE.Group(), add = (geo, c) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); g.add(m); return m; };
  add(new THREE.CylinderGeometry(1.5, 1.4, 0.34, 40).translate(0, 0.17, 0), 0x9a78d8);
  add(new THREE.TorusGeometry(1.32, 0.25, 14, 44).rotateX(Math.PI / 2).translate(0, 0.42, 0), 0xc9aef5);
  add(new THREE.SphereGeometry(1.2, 32, 14, 0, TAU, 0, Math.PI / 2).scale(1, 0.18, 1).translate(0, 0.34, 0), 0xf58cb8);
  for (const s of [-1, 1]) add(ball(0.42, s * 0.5, 0.62, -0.72, 1.05, 0.5, 0.7), 0xfff3e0);
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, l = 1.55 - Math.abs(i - 3) * 0.1; add(new THREE.CapsuleGeometry(0.2, l - 0.4, 6, 14).scale(1, 1, 0.7).translate(0, l / 2, 0).rotateZ(-a).translate(0, 0.4, -1.3), i % 2 ? 0xffd9e8 : 0xffb3d1); }   // the shell's ribs
  add(new THREE.CylinderGeometry(0.27, 0.23, 0.18, 20).translate(0, 2.14, -1.3), 0xffc94f);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; add(ball(0.075, Math.sin(a) * 0.25, 2.29, -1.3 + Math.cos(a) * 0.25), 0xffe08a); }
  return cartoon(g);
}
