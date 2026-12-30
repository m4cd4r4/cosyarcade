// The clay look: colours, the clay itself, a studio light, and shapes moulded by hand (trees, flowers, grass). Drawn in
// code, no files. Used by Pebble Isle's Home Isle and the Sky Hop 3D looks page.
import * as THREE from '../../vendor/three.module.js';
import { stuff, clayGrain, lumpy, paint, blend, join, ball, sausage, pat } from './stuff.js';
import { TAU, mix, smooth, seeded } from './maths.js';

export const K = {
  wall: ['#ffb27d', '#ffd884', '#f9a98f'], grass: ['#8fc257', '#5f9f4e', '#b9d468'], sand: '#f3d7a2', soil: ['#d9694a', '#f2c879', '#a94f4d'],
  water: ['#1b5fb0', '#2b8ed0', '#5cc4dc', '#dff7f2', '#143f86'], stone: ['#8f86b5', '#7c74a8', '#a396bd'], boab: ['#a8705a', '#dba684'],
  leaf: ['#2f8a6a', '#4da65b', '#8dbb49'], coral: '#f2664f', cream: '#fff0d8', mustard: '#f5b52e', pink: '#f0559a', teal: '#2aa39a', plum: '#7a4a9e',
  hills: ['#8a5fc0', '#c274bd', '#5a7fcb', '#e5809e'], city: ['#a98be0', '#7f97e6', '#f09bb8', '#c4c6f4'],
};
export const G = clayGrain();
export const clay = (o = {}, g = {}) => stuff({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.42, ...o }, { grain: G, scale: 0.42, bump: 2.3, tone: 0.24, glow: 0.42, ...g });

// ---------------------------------------------------------------- the light: a big soft window, a warm key, a cool fill
export function room(renderer, scene) { // what shiny clay reflects
  const room = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.background = new THREE.Color('#b8a4a8').multiplyScalar(0.55);
  box(9, 6, -7, 8, 6, '#fff3dc', 5); box(5, 9, 10, 4, 3, '#ffd2b0', 1.6); box(12, 12, 0, -8, 0, '#d99a72', 0.8); box(10, 4, 0, 6, -9, '#c8b6ff', 1.6);
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(room, 0.03).texture; p.dispose();
}
export function studio(renderer, scene) {
  room(renderer, scene);
  scene.add(new THREE.HemisphereLight('#ffe9d2', '#a0607e', 0.38));
  const sun = new THREE.DirectionalLight('#ffdcaa', 3.5); sun.position.set(-11, 17, 12); sun.castShadow = true;
  const c = sun.shadow.camera; c.left = -16; c.right = 16; c.top = 12; c.bottom = -10; c.near = 2; c.far = 48;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3.2; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);
}

// ---------------------------------------------------------------- shapes
// n copies of a small piece pressed onto a ball, tips pointing down and out
export function pressed(geo, n, r, { sy = 1, from = -0.6, seed = 1, lean = 0.5, hex }) {
  const q = seeded(seed), out = [];
  for (let i = 0; i < n; i++) {
    const y = mix(from, 1, (i + 0.5) / n), a = i * 2.39996 + q() * 0.5, k = Math.sqrt(1 - y * y), s = 0.85 + q() * 0.4;
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), new THREE.Vector3(Math.cos(a) * k, y, Math.sin(a) * k), new THREE.Vector3(0, 1, 0.001));
    out.push(paint(geo.clone().rotateX(lean).scale(s, s, s).applyMatrix4(m).translate(Math.cos(a) * k * r, y * r * sy, Math.sin(a) * k * r), hex(q, y), { dark: 0 }));
  }
  return out;
}
export const outline = (rx, rz, wob, seed, frill = 0) => (a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), e = 2.7; return (1 / ((c / rx) ** e + (s / rz) ** e) ** (1 / e)) * (1 + wob * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2.3) * 0.4) + frill * Math.sin(a * 23 + seed + Math.sin(a * 7) * 1.5)); };
export const slab = (rx, rz, top, thick, seed, { wob = 0.03, frill = 0, amp = 0.05, rings = 7, n = 80 } = {}) => {
  const q = Math.min(thick * 0.5, 0.22), prof = [];
  for (let i = 0; i < rings; i++) prof.push([(i / rings) * 0.985, top]);
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; prof.push([1, top - q + Math.cos(a) * q, (Math.sin(a) - 1) * q]); }
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; prof.push([1, top - thick + q - Math.sin(a) * q, (Math.cos(a) - 1) * q]); }
  return lumpy(pat(outline(rx, rz, wob, seed, frill), prof, n), amp, 1.1, seed);
};

export function gumTree(seed, tones) {
  const q = seeded(seed), parts = [], leaf = ball(0.25, 0.95, 0.26, 1.2, 9, 6);
  const lean = (q() - 0.5) * 0.5, tips = [[lean, 2.5, 0, 0.95], [lean - 0.85, 1.95, 0.15, 0.66], [lean + 0.8, 2.05, -0.1, 0.7]];
  parts.push(paint(lumpy(sausage([[0, -0.1, 0], [lean * 0.3, 0.8, 0.05], [lean, 2.2, 0]], 0.27, 0.13, { round: 12 }), 0.05, 2, seed), (x, y) => blend('#f6dcc6', '#e59f86', Math.sin(y * 5 + x * 6) * 0.5 + 0.3), { rise: 0.9 }));
  for (const [x, y, z] of tips.slice(1)) parts.push(paint(sausage([[lean * 0.45, 1.15, 0], [mix(lean * 0.45, x, 0.6), 1.5, z], [x, y, z]], 0.13, 0.08), '#efc3a8', { dark: 0 }));
  for (const [x, y, z, r] of tips) {
    parts.push(paint(lumpy(ball(r * 0.92, 1, 0.82, 1, 16, 11), 0.12, 2.2, seed + x).translate(x, y, z), tones[0], { dark: 0.45, rise: r }));
    parts.push(...pressed(leaf, Math.round(86 * r * r) + 14, r * 0.93, { sy: 0.82, from: -0.8, lean: 0.12 + Math.PI / 2, seed: seed + y * 9, hex: (c, h) => blend(blend(tones[0], tones[1], c() * 0.7 + 0.3), tones[2], h * 0.55 + c() * 0.35) }).map((g) => g.translate(x, y, z)));
  }
  return join(parts);
}

// ---------------------------------------------------------------- flowers and grass, foot at 0, about 1.2 to 1.8 tall
const head = (g) => g.rotateX(0.95).translate(0, 1.12, 0.1);
export const daisyStem = () => join(paint(sausage([[0, 0, 0], [0.05, 0.6, -0.03], [0, 1.1, 0.06]], 0.065, 0.055), '#4e9a4d'), paint(ball(0.22, 0.7, 0.18, 1.5, 9, 6).rotateX(-0.5).translate(0.12, 0.3, 0.16), '#6fb352', { dark: 0 }), head(join(paint(ball(0.2, 1, 0.6, 1, 14, 9).translate(0, 0.08, 0), K.mustard, { dark: 0 }), ...Array.from({ length: 14 }, (_, i) => paint(ball(0.05, 1, 1, 1, 6, 4).translate(Math.cos(i * 2.4) * 0.045 * Math.sqrt(i), 0.19 - i * 0.004, Math.sin(i * 2.4) * 0.045 * Math.sqrt(i)), '#f08a24', { dark: 0 })))));
export const daisyPetals = () => head(join(...[[11, 0.36, 0.02, 0.3], [9, 0.25, 0.09, 0.55]].flatMap(([n, r, y, up], w) => Array.from({ length: n }, (_, i) => paint(ball(0.2, 0.58, 0.2, 1.25, 10, 6).rotateX(-up).translate(0, y, r).rotateY((i / n) * TAU + w * 0.2), '#ffffff', { dark: 0 })))));
const claw = (x, y, z, yaw, s) => paint(sausage([[0, 0, 0], [0, 0.16, 0.12], [0, 0.3, 0.32], [0, 0.29, 0.5]], 0.085, 0.07, { seg: 10, round: 8 }).scale(s, s, s), (a, b, c) => blend('#d92f3e', '#a8cf3f', smooth(0.16, 0.42, c / s)), { dark: 0 }).rotateY(yaw).translate(x, y, z);
export const kangarooPaw = () => join(paint(sausage([[0, 0, 0], [0.06, 0.8, 0], [0, 1.6, 0.05]], 0.075, 0.055), '#a3263a'), ...[[0.03, 0.95, 0, 1.4], [0.03, 1.1, 0, -1.5], [0.02, 1.25, 0.02, 0.7], [0.02, 1.38, 0.03, -0.7], [0, 1.52, 0.04, 0.1], [0, 1.6, 0.04, 2.6]].map(([x, y, z, a], i) => claw(x, y, z, a, 1.15 - i * 0.05)), ...[0.9, 2.5, 4.2].map((a) => paint(ball(0.3, 0.3, 0.14, 1.6, 9, 6).rotateX(-0.75).translate(0, 0.3, 0.26).rotateY(a), '#5fae55', { dark: 0 })));
export function banksia() {
  const cone = [paint(sausage([[0, 0, 0], [0, 0.6, 0]], 0.09, 0.08), '#8a5a3c'), paint(ball(0.29, 1, 1.75, 1, 14, 12).translate(0, 1.0, 0), '#d9771c', { dark: 0 })];
  for (let i = 0; i < 104; i++) { const v = (i + 0.5) / 104, y = 1 - v * 2, r = Math.sqrt(1 - y * y) * 0.31, a = i * 2.39996; cone.push(paint(ball(0.062, 1, 1, 1, 6, 4).translate(Math.cos(a) * r, 1.0 + y * 0.52, Math.sin(a) * r), blend('#f58a1f', '#ffe26a', v < 0.5 ? 1 - v * 2 : 0), { dark: 0 })); }
  for (let i = 0; i < 8; i++) cone.push(paint(ball(0.36, 0.26, 0.12, 1.5, 10, 6).rotateX(-0.42).translate(0, 0.52, 0.5).rotateY(i * TAU / 8), blend('#3f8f62', '#9cc65a', (i % 3) / 2), { dark: 0 }));
  return join(cone);
}
export const wattle = () => join(paint(sausage([[0, 0, 0], [0.1, 0.7, 0], [-0.04, 1.35, 0.05]], 0.07, 0.04), '#7d8f45'), ...Array.from({ length: 22 }, (_, i) => paint(lumpy(ball(0.125 - (i % 3) * 0.018, 1, 1, 1, 9, 7), 0.03, 6, i), i % 4 ? '#ffce2e' : '#ffe57a', { dark: 0 }).translate(Math.cos(i * 2.4) * (0.34 - i * 0.012), 0.5 + i * 0.045, Math.sin(i * 2.4) * (0.34 - i * 0.012))));
export const tuft = () => join(Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6, d = 0.14 + (i % 2) * 0.06; return paint(sausage([[Math.cos(a) * 0.05, -0.03, Math.sin(a) * 0.05], [Math.cos(a) * d * 0.7, 0.18, Math.sin(a) * d * 0.7], [Math.cos(a) * d * 1.5, 0.3 + (i % 3) * 0.07, Math.sin(a) * d * 1.5]], 0.055, 0.02, { seg: 6, round: 6 }), blend('#4f9a45', '#c5dc62', (i % 3) / 2.4), { rise: 0.2 }); }));
