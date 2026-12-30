// Critter Village out of a sewing box: a quilt for a lawn, pom-pom trees, a knitted tea cosy for every critter's home, cotton reels
// for their porches, and a sea of scalloped felt that rolls in one sheet over the next.
//   SKIN, LIGHT        what every small thing drawn elsewhere wears (dress.js), and the island's air and sun
//   kinds[kind](p)     the big things of the island, sewn here in place of the pack models and villageprops.js
//   store, HERE, parts what the worker sends ahead (maker.js): shapes, the kinds only the game can make, the dock's and the stall's
//   makeIsle           the quilt, its ribbons and rug, the sea, the planting
import * as THREE from '../../../vendor/three.module.js';
import { canvas, texture, lumpy, paint, blend, join, ball, sausage, turned } from '../../../shared/looks/stuff.js';
import { F, W, felt, knit, cut, shapeOf, heart, stitch, sew, pompom, yarn, button, reel, needle, around } from '../../../shared/looks/felt.js';
import { TAU, mix, smooth, seeded } from '../../../shared/looks/maths.js';
import { buildDock, buildBoat, DOCK_VIS } from '../dock.js';
import { pictureDisc, SWAP_VIS } from '../villageprops.js';
import { dress } from './dress.js';
import { mouldBoat } from './clay.js';
import { keeper } from './kit.js';
import { teapot } from './feltcafe.js';
import { plan as planOf, grow } from './plant.js';

export const SKIN = { grain: W, scale: 0.8, bump: 1.4, tone: 0.28, glow: 0.3, fuzz: 0.34, rough: 0.95, env: 0.24, rimEnv: 0.3, soft: true, fur: true };
export const LIGHT = { air: '#dcd3f2', fog: [66, 185], sun: '#ffe2bf', sky: '#fffaf5', ground: '#b8a6c8' };
const GRASS_Y = 1.2, SAND_Y = 1.0, flat = { dark: 0 };

// ---------------------------------------------------------------- the big things, each sewn once and shared
export const wool = felt(), knitted = knit(), fine = felt({}, { scale: 1.3, bump: 1.2 });
export const store = new Map();
export const once = (key, make) => { if (!store.has(key)) store.set(key, make()); return store.get(key); };
const mesh = (key, make, mat = wool) => new THREE.Mesh(once(key, make), mat);
export const thing = (key, make, s = 1, mat = wool) => { const g = new THREE.Group(), m = mesh(key, make, mat); m.scale.setScalar(s); g.add(m); return g; };
export const TONES = {
  leaf: ['#5f8f4c', '#7fae55', '#9cc866', '#c3dd7f'], gold: ['#c98a2e', '#eeb445', '#f7cc64', '#ffe08c'], blush: ['#c45f78', '#ec8c98', '#f6abb0', '#ffd0cb'], teal: ['#2f7f7c', '#46a39c', '#6cc0b2', '#a5dcc9'], grape: ['#6a4780', '#8f6cae', '#b094cf', '#d5c0ea'],
};

// a trunk wound with thread, a big pom-pom on top and small ones beside it
function pomTree(seed, tones, thread, { r = 1.18, trunk = 1.55 } = {}) {
  const q = seeded(seed), parts = [], lean = (q() - 0.5) * 0.24;
  for (let i = 0; i < 15; i++) { const y = i * 0.13, x = lean * (y / 2) ** 1.5; parts.push(paint(ball(0.27 - i * 0.006, 1, 0.34, 1, 14, 6).translate(x, y, 0), thread[i % 6 < 3 ? 0 : 1], { dark: 0.1, rise: 0.4 })); }
  for (const [a, k, y] of [[0.4, 0.62, -0.42], [2.5, 0.7, -0.22], [4.4, 0.56, -0.5]]) parts.push(...pompom(r * k, tones, seed + a * 10).map((g) => g.translate(lean + Math.cos(a) * r * 0.86, trunk + r * 0.72 + y, Math.sin(a) * r * 0.7)));
  parts.push(...pompom(r, tones, seed).map((g) => g.translate(lean, trunk + r * 0.95, 0)));
  return join(parts);
}
// felt cones with a pinked hem, sewn one into the next
function pine() {
  const parts = [paint(sausage([[0, -0.1, 0], [0, 1.2, 0]], 0.24, 0.2, { round: 9, seg: 4 }), F.brown)], greens = ['#2f7f6b', '#3f9678', '#5aac86', '#7cc398'];
  for (let i = 0; i < 4; i++) {
    const r = 1.5 - i * 0.3, h = 1.7 - i * 0.18, y = 0.85 + i * 0.92, teeth = 16 - i * 2, n = teeth * 2, pos = [], idx = [];
    for (const [k, t, zig] of [[0.02, 1, 0], [0.35, 0.72, 0], [0.7, 0.36, 0], [1, 0.04, 0.17], [0.97, -0.02, 0.17], [0.66, 0.26, 0]]) for (let j = 0; j < n; j++) { const a = (j / n) * TAU + i * 0.3, u = r * k * (1 + 0.03 * Math.sin(a * 3 + i)); pos.push(Math.cos(a) * u, y + h * t - (j % 2 ? zig : 0), Math.sin(a) * u); }
    for (let k = 0; k < 5; k++) for (let j = 0; j < n; j++) { const a = k * n + j, b = k * n + ((j + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    parts.push(paint(g, (x, u) => blend(greens[i], F.ink, 0.3 * Math.max(0, 1 - (u - y) / 0.7)), flat), ...sew(around(24, r * 0.86, y + h * 0.17, (a) => a), { closed: true, step: 0.34, long: 0.55, r: 0.032 }));
    for (let b = 0; b < 3; b++) { const a = b * 2.1 + i * 0.8 + 0.4; parts.push(...button(0.15, [F.coral, F.ochre, F.sky, F.rose][(b + i) % 4]).map((k) => k.rotateX(Math.PI / 2 - 0.65).translate(0, y + h * 0.42, r * 0.6).rotateY(a))); }
  }
  parts.push(...pompom(0.3, TONES.gold, 5).map((g) => g.translate(0, 5.35, 0)));
  return join(parts);
}
// a stuffed trunk with sewn rings, long felt leaves with a stitched rib
function palm(tall) {
  const h = tall ? 4.3 : 3.3, at = (u) => [Math.sin(u * 1.2) * 0.7, h * u, 0], parts = [], [tx, ty] = at(1);
  parts.push(paint(lumpy(sausage(Array.from({ length: 7 }, (_, i) => at(i / 6)), 0.34, 0.2, { seg: 18, round: 12 }), 0.04, 2), (x, y) => (Math.sin(y * 6.6) > 0 ? '#d9a878' : '#c99266'), { dark: 0.25, rise: 0.7 }));
  for (let i = 1; i < 6; i++) { const [x, y] = at(i / 6.3); parts.push(...sew(around(14, 0.36 - i * 0.022, 0).map(([a, b, c]) => [a + x, b + y, c]), { closed: true, step: 0.22, long: 0.6, r: 0.026 })); }
  const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.bezierCurveTo(0.42, 0.35, 0.46, 1.5, 0, 2.15); leaf.bezierCurveTo(-0.46, 1.5, -0.42, 0.35, 0, 0);
  const bend = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const l = p.getY(i), t = p.getZ(i), w = p.getX(i); p.setXYZ(i, w, 0.62 * Math.sin(l * 1.35) - 0.28 * l * l * 0.55 + t - Math.abs(w) * 0.35, l * 0.92); } g.computeVertexNormals(); return g; };
  for (let i = 0; i < 9; i++) { const c = i % 2 ? '#4fa06a' : '#79bd6b', s = 0.95 + (i % 3) * 0.1; parts.push(...[cut(leaf, 0.09, c, { amp: 0.03, curve: 14 }), ...sew([[0, 0.15, 0.06], [0, 1.9, 0.06]], { step: 0.24, long: 0.6, r: 0.03 })].map((g) => bend(g).scale(s, s, s).rotateY((i / 9) * TAU + 0.2).translate(tx, ty + 0.05, 0))); }
  for (let i = 0; i < 3; i++) parts.push(...yarn(0.2, '#a8694a', '#7a4632', i, 5).map((g) => g.translate(tx + Math.cos(i * 2.1) * 0.28, ty - 0.36, Math.sin(i * 2.1) * 0.28)));
  return join(parts);
}
const bush = (r, tones, seed) => () => {
  const parts = [...pompom(r, tones, seed).map((g) => g.translate(0, r * 0.72, 0)), ...pompom(r * 0.66, tones, seed + 1).map((g) => g.translate(-r * 0.95, r * 0.46, r * 0.25)), ...pompom(r * 0.7, tones, seed + 2).map((g) => g.translate(r * 0.92, r * 0.5, r * 0.2))];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.25 + (i % 4) * 0.2, k = Math.sqrt(1 - y * y) * r * 1.06; parts.push(...button(0.12, [F.coral, F.cream, F.ochre][i % 3]).map((g) => g.rotateX(Math.PI / 2 - y).translate(0, 0, k).rotateY(a).translate(0, r * 0.72 + y * r, 0))); }
  return join(parts);
};
const pebble = () => join(...yarn(0.62, '#a79bd0', '#7a6da8', 3), ...[[0.5, 0.35], [-0.35, 0.6]].map(([a, b]) => needle(1.5, F.coral, 0.045).map((g) => g.rotateZ(a).rotateX(-b).translate(0, 0.45, 0))).flat(), paint(sausage([[0.5, 0.1, 0.3], [0.9, 0.05, 0.6], [1.2, 0.05, 0.3], [1.6, 0.05, 0.55]], 0.06, 0.05, { seg: 14, round: 6 }), '#a79bd0', flat));

// ---------------------------------------------------------------- flowers, light enough to plant by the hundred, foot at 0
const stalk = (h, bend = 0.05) => paint(sausage([[0, 0, 0], [bend, h * 0.5, 0], [0, h, 0.05]], 0.05, 0.045, { seg: 4, round: 5 }), '#5f9a55', flat);
const petals = (n, r, len, wide) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, m = (a + b) / 2, p = (t, k) => [Math.cos(t) * k, Math.sin(t) * k]; if (!i) s.moveTo(...p(a, r)); s.bezierCurveTo(...p(a + (m - a) * (1 - wide), len), ...p(b - (b - m) * (1 - wide), len), ...p(b, r)); } return s; };
const leaves = (h) => [1.1, 4.0].map((a) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.16, 0.22, 0, 0.5); s.quadraticCurveTo(-0.16, 0.22, 0, 0); return cut(s, 0.05, '#79b062', { curve: 4, amp: 0, soft: 0.015 }).rotateX(0.95).translate(0, h * 0.2, 0).rotateY(a); });
const face = (g, h) => g.rotateX(-0.55).translate(0, h, 0.07);
export const FLOWERS = {
  daisy: { stem: () => join(stalk(0.85), ...leaves(0.9), ...button(0.15, F.ochre).map((g) => face(g.rotateX(Math.PI / 2).translate(0, 0, 0.06), 0.9))), head: () => face(cut(petals(7, 0.12, 0.52, 0.5), 0.07, '#ffffff', { curve: 4, amp: 0.02, soft: 0.02 }), 0.9) },
  rosette: { stem: () => join(stalk(0.72, 0.03), ...leaves(1.1), face(paint(ball(0.1, 1, 1, 0.7, 8, 6).translate(0, 0, 0.17), F.cream, flat), 0.78)), head: () => face(join(cut(petals(6, 0.2, 0.5, 0.75), 0.06, '#d8d0d0', { curve: 3, amp: 0.02, soft: 0.02 }), cut(petals(6, 0.13, 0.34, 0.75), 0.06, '#ffffff', { curve: 3, amp: 0.02, soft: 0.02 }).rotateZ(0.5).translate(0, 0, 0.07)), 0.78) },
  pom: { stem: () => join(stalk(0.95, -0.05), ...leaves(0.95)), head: () => join(pompom(0.27, ['#cfc4c4', '#ffffff', '#f3eaea', '#ffffff'], 4, { thick: 0.72 }).filter((_, i) => i % 2 === 0 || i === 0).map((g) => g.translate(0, 1.08, 0.03))) },
};
const tinted = (g, hex) => { const c = new THREE.Color(hex), a = g.attributes.color, q = g.clone(); for (let i = 0; i < a.count; i++) q.attributes.color.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b); return q; };
const flower = (kind, hex) => () => join(FLOWERS[kind].stem(), tinted(FLOWERS[kind].head(), hex));
const tuft = () => join(Array.from({ length: 6 }, (_, i) => { const s = new THREE.Shape(), a = i * 1.05; s.moveTo(-0.07, 0); s.quadraticCurveTo(-0.05, 0.3, 0.02, 0.46 + (i % 3) * 0.08); s.quadraticCurveTo(0.08, 0.25, 0.07, 0); s.closePath(); return cut(s, 0.045, i % 2 ? '#7fb35a' : '#a6cc6e', { curve: 3, amp: 0, soft: 0.012 }).rotateX(0.18 + (i % 2) * 0.2).translate(0, 0, 0.07).rotateY(a); }));
// a pincushion on a stalk, its pins still in it
const toadstool = () => join(paint(lumpy(turned([[0.001, 0], [0.19, 0.02], [0.14, 0.3], [0.13, 0.5]], 14), 0.02, 4), F.cream), paint(lumpy(turned([[0.001, 0.4], [0.4, 0.42], [0.47, 0.55], [0.36, 0.78], [0.17, 0.9], [0.001, 0.93]], 22), 0.03, 3), F.berry, { dark: 0.2, rise: 0.3 }),
  ...sew(around(16, 0.45, 0.47), { closed: true, step: 0.2, long: 0.55, r: 0.022 }), ...[[0.2, 0.3, F.ochre], [1.7, 0.45, F.sky], [3.1, 0.2, F.cream], [4.4, 0.42, F.lilac], [5.4, 0.12, F.coral]].flatMap(([a, t, hex]) => [paint(sausage([[0, 0.7, 0], [0, 1.2, 0]], 0.012, 0.012, { seg: 1, round: 4 }), '#cfd3dc', flat), paint(ball(0.06, 1, 1, 1, 8, 6).translate(0, 1.22, 0), hex, flat)].map((g) => g.translate(0, -0.2, 0).rotateX(t).translate(0, 0.2, 0).rotateY(a))));

// ---------------------------------------------------------------- the homes: a knitted tea cosy each, its own colours and its own hat
export const COSY = {
  quokka: { main: F.coral, band: F.cream, dark: '#c95a48', top: 'pom' }, kookaburra: { main: '#5b93c9', band: '#f6e3bb', dark: F.navy, top: 'flaps' }, emu: { main: '#86ad5c', band: F.ochre, dark: '#4f7d4a', top: 'nightcap' },
  kangaroo: { main: F.ochre, band: F.brown, dark: '#b9812c', top: 'pom' }, magpie: { main: '#4b4a5e', band: F.cream, dark: '#2f2e3d', top: 'flaps' }, goanna: { main: F.teal, band: '#f4cf7a', dark: '#2f7f7c', top: 'nightcap' }, swan: { main: F.lilac, band: F.berry, dark: F.plum, top: 'pom' },
};
const SIDE = [[1.72, 0], [1.86, 0.25], [1.92, 0.8], [1.86, 1.4], [1.66, 1.95], [1.3, 2.42], [0.8, 2.78], [0.3, 2.95], [0.001, 2.98]];
const sideAt = (y) => { for (let i = 1; i < SIDE.length; i++) if (y <= SIDE[i][1]) return mix(SIDE[i - 1][0], SIDE[i][0], (y - SIDE[i - 1][1]) / (SIDE[i][1] - SIDE[i - 1][1])); return 0; };
function cosyKnit(id) { // what is knitted: the walls in rows of colour, a ribbed hem, the hat's flaps or its long tip
  const C = COSY[id] || COSY.quokka, line = new THREE.SplineCurve(SIDE.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(34).map((p) => [Math.max(0.001, p.x), p.y]);
  const row = (x, y, z) => { const n = Math.floor(y / 0.2), a = Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 44); if (n === 7) return a % 2 ? C.band : C.main; if (n === 8) return C.band; if (n === 9) return a % 4 < 2 ? C.dark : C.band; if (n === 10) return C.band; if (n === 2) return C.dark; return C.main; };
  const parts = [paint(turned(line, 88), row, { dark: 0.25, rise: 0.5 }), ...Array.from({ length: 34 }, (_, i) => paint(sausage([[1.74, 0, 0], [1.92, 0.2, 0], [1.88, 0.42, 0]], 0.105, 0.09, { seg: 4, round: 6 }), i % 2 ? C.band : C.dark, { dark: 0.2, rise: 0.3 }).rotateY((i / 34) * TAU))];
  if (C.top === 'nightcap') parts.push(paint(lumpy(sausage([[0, 2.55, 0], [0.12, 3.25, 0], [0.62, 3.85, 0.1], [1.35, 3.7, 0.25], [1.72, 3.05, 0.35]], 0.72, 0.16, { seg: 26, round: 14 }), 0.05, 2), (x, y, z) => (Math.sin((x * 1.5 + y) * 5.2) > 0 ? C.main : C.band), flat));
  if (C.top === 'flaps') for (const s of [-1, 1]) parts.push(paint(lumpy(ball(0.62, 0.3, 1.05, 0.8, 14, 10), 0.03, 3).rotateZ(s * 0.2).translate(s * 1.98, 1.15, 0), C.dark, flat));
  return join(parts);
}
function cosyFelt(id) { // what is felt: door, windows, stitches, chimney, the hat's pom-pom
  const C = COSY[id] || COSY.quokka, parts = [], z = 1.86, d = new THREE.Shape(); d.moveTo(-0.56, 0); d.lineTo(0.56, 0); d.lineTo(0.56, 0.95); d.absarc(0, 0.95, 0.56, 0, Math.PI); d.closePath();
  const rim = new THREE.Shape(); rim.moveTo(-0.72, 0); rim.lineTo(0.72, 0); rim.lineTo(0.72, 0.95); rim.absarc(0, 0.95, 0.72, 0, Math.PI); rim.closePath();
  const arch = (r) => Array.from({ length: 17 }, (_, i) => (i < 4 ? [r, 0.1 + i * 0.21] : i > 12 ? [-r, 0.95 - (i - 12) * 0.21] : [Math.cos(((i - 4) / 8) * Math.PI) * r, 0.95 + Math.sin(((i - 4) / 8) * Math.PI) * r]));
  parts.push(cut(rim, 0.3, C.band).translate(0, 0.04, z), cut(d, 0.3, F.brown).translate(0, 0.05, z + 0.09), ...sew(arch(0.64).map(([x, y]) => [x, y + 0.04, z + 0.17]), { step: 0.2, long: 0.6, r: 0.03, hex: C.dark }), ...button(0.14, F.ochre).map((g) => g.rotateX(Math.PI / 2).translate(0.34, 0.72, z + 0.22)));
  parts.push(cut(heart(0.17), 0.08, F.rose).translate(0, 1.14, z + 0.27));
  for (const s of [-1, 1]) { // round windows with a cross of thread
    const y = 1.12, a = s * 0.78, out = [paint(ball(0.4, 1, 1, 0.2, 18, 10), C.band, flat), paint(ball(0.3, 1, 1, 0.2, 16, 9).translate(0, 0, 0.045), '#ffe9a8', flat), stitch([-0.3, 0, 0.11], [0.3, 0, 0.11], 0.035, C.dark), stitch([0, -0.3, 0.11], [0, 0.3, 0.11], 0.035, C.dark), ...sew(around(14, 0.35, 0).map(([p, , q]) => [p, q, 0.085]), { closed: true, step: 0.17, long: 0.6, r: 0.022, hex: C.dark })];
    parts.push(...out.map((g) => g.translate(0, y, sideAt(y) + 0.02).rotateY(a)));
  }
  // a thimble for a chimney
  parts.push(...[paint(turned([[0.3, 0], [0.27, 0.42], [0.2, 0.58], [0.001, 0.62]], 18), (x, y, u) => (y > 0.1 && Math.sin(y * 44) * Math.sin(Math.atan2(u, x) * 16) > 0.45 ? '#8e98ad' : '#ccd3e0'), flat), paint(new THREE.TorusGeometry(0.31, 0.045, 6, 20).rotateX(Math.PI / 2), '#e6eaf2', flat)].map((g) => g.rotateZ(0.55).translate(-1.15, 2.45, -0.45)));
  if (C.top !== 'nightcap') parts.push(...pompom(0.52, [C.dark, C.band, C.band, '#ffffff'], 7).map((g) => g.translate(0, 3.25, 0))); else parts.push(...pompom(0.3, [C.dark, C.band, C.band, '#ffffff'], 7).map((g) => g.translate(1.76, 2.8, 0.36)));
  if (C.top === 'flaps') for (const s of [-1, 1]) for (const k of [-0.12, 0, 0.12]) parts.push(paint(sausage([[s * 2.05, 0.6, k], [s * 2.12, 0.25, k * 1.6], [s * 2.1, 0.02, k * 2.2]], 0.055, 0.045, { seg: 5, round: 5 }), C.band, flat));
  parts.push(paint(lumpy(ball(0.95, 1, 0.12, 0.55, 20, 8), 0.02, 3).translate(0, 0.05, z + 0.45), C.dark, flat), ...sew(around(16, 0.8, 0.13).map(([x, y, u]) => [x, y, u * 0.55 + z + 0.45]), { closed: true, step: 0.25, long: 0.55, r: 0.026 }));
  return join(parts);
}
// where someone is still to move in: a round of felt pinned down, knitting needles for a fence with yarn between, a heart on a stick
function plotOf(id) {
  const C = COSY[id] || COSY.quokka, parts = [paint(lumpy(ball(1.65, 1, 0.06, 1, 30, 8), 0.03, 2).translate(0, 0.05, 0), C.main, flat), ...sew(around(30, 1.42, 0.14), { closed: true, step: 0.36, long: 0.55 })], posts = around(9, 1.62, 0);
  posts.forEach(([x, , z], i) => { parts.push(...needle(0.72, [C.band, C.dark][i % 2], 0.05).map((g) => g.translate(x, 0, z))); const [u, , v] = posts[(i + 1) % 9]; if (Math.abs(i - 1.8) > 0.9) parts.push(paint(sausage([[x, 0.55, z], [(x + u) / 2, 0.38, (z + v) / 2], [u, 0.55, v]], 0.04, 0.04, { seg: 8, round: 5 }), F.cream, flat)); });
  const line = heart(0.5).getPoints(10).map((p) => [p.x * 0.84, p.y * 0.84 + 1.72, 0.09]);
  parts.push(...needle(1.35, F.cream, 0.06), cut(heart(0.5), 0.16, F.coral, { amp: 0.04 }).translate(0, 1.72, 0), ...sew(line, { step: 0.16, long: 0.55, r: 0.024 }));
  return join(parts);
}
function hutOf(p) {
  const id = p.resident, g = new THREE.Group(), hut = new THREE.Group(), plot = new THREE.Group();
  hut.add(mesh('cosy-' + id, () => cosyKnit(id), knitted), mesh('cosyfelt-' + id, () => cosyFelt(id))); plot.add(mesh('plot-' + id, () => plotOf(id)));
  g.add(hut, plot); g.userData.hut = hut; g.userData.plot = plot;
  return g;
}
const porch = (p) => thing('reel-' + p.resident, () => join(...reel(0.95, 0.8, (COSY[p.resident] || COSY.quokka).main)));

// ---------------------------------------------------------------- the pond: satin in a ring of stuffed pebbles, button lily pads, bulrushes
const satin = felt({ transparent: true, opacity: 0.86, roughness: 0.22, envMapIntensity: 0.9 }, { scale: 0.3, bump: 0.35, tone: 0.06, fuzz: 0.2, glow: 0.4 });
function pondOf(p) { // its foot is the bottom of the hollow, half a unit down
  const g = new THREE.Group(), r = p.r, top = 0.38;
  const water = mesh('pond-water', () => { const w = new THREE.CircleGeometry(r + 0.15, 56, 0, TAU).rotateX(-Math.PI / 2).translate(0, top, 0); return paint(w, (x, y, z) => blend('#4fa9d8', '#a9e2ee', smooth(0.45, 1, Math.hypot(x, z) / r)), flat); }, satin);
  const edge = mesh('pond-edge', () => {
    const q = seeded(12), parts = [], hues = ['#b9a7d8', '#8f9ecb', '#e6d7ea', '#a7c4d8', '#d8c3d6'];
    for (let i = 0; i < 25; i++) { const a = (i / 25) * TAU, s = 0.38 + q() * 0.16, x = Math.cos(a) * (r + 0.22), z = Math.sin(a) * (r + 0.22); parts.push(paint(lumpy(ball(s, 1.12, 0.62, 0.95, 14, 9), 0.05, 2, i), hues[i % 5], { dark: 0.2, rise: 0.3 }).rotateY(-a + q()).translate(x, top + 0.06, z)); if (i % 3 === 0) parts.push(...sew(around(9, s * 0.72, 0.24).map(([u, v, w]) => [x + u, top + v + 0.06, z + w]), { closed: true, step: 0.2, long: 0.55, r: 0.022 })); }
    for (const [k, y] of [[0.42, 0.014], [0.68, 0.014], [0.88, 0.014]]) parts.push(...sew(around(Math.round(26 * k) + 8, r * k, top + y), { closed: true, step: 0.4, long: 0.45, r: 0.026, hex: '#eefaff' }));
    for (const [a, k, s, hex] of [[2.3, 0.62, 0.46, '#5f9f58'], [3.0, 0.74, 0.34, '#7db665'], [5.6, 0.66, 0.42, '#6aa95c']]) { const x = Math.cos(a) * r * k, z = Math.sin(a) * r * k; parts.push(...button(s, hex).map((b) => b.translate(x, top + 0.03, z))); if (s > 0.4) parts.push(...pompom(0.17, ['#f7a1b8', '#ffd0dc', '#fff', '#ffe9a8'], a).map((b) => b.translate(x, top + 0.24, z))); }
    for (let i = 0; i < 8; i++) { const a = -2.5 + i * 0.27 + (i > 3 ? 0.35 : 0), x = Math.cos(a) * (r + 0.72), z = Math.sin(a) * (r + 0.6), h = 1.5 + q() * 0.9, l = (q() - 0.5) * 0.4; parts.push(paint(sausage([[x, 0.2, z], [x + l * 0.4, h * 0.6, z], [x + l, h, z]], 0.045, 0.035, { seg: 6, round: 5 }), '#5a9a52', flat), paint(lumpy(ball(0.13, 1, 2.3, 1, 10, 9), 0.03, 4, i).translate(x + l, h + 0.24, z), F.brown, { dark: 0.15, rise: 0.3 })); }
    return join(parts);
  });
  g.add(water, edge); water.renderOrder = 1;
  return g;
}

// ---------------------------------------------------------------- the swap stall: a counter of patches, a scalloped awning, needles for posts
const stallBody = () => { // its own sizes: SWAP_VIS, where the buddy cat stands
  const C = SWAP_VIS.counter, A = SWAP_VIS.awning, parts = [], hues = [F.coral, F.sage, F.ochre, F.sky, F.rose, F.lilac], q = new THREE.BoxGeometry(C.w, C.h, C.d, 12, 5, 5);
  parts.push(paint(lumpy(q, 0.05, 2), (x, y) => hues[(Math.floor((x + C.w / 2) / 0.62) + (y > 0 ? 2 : 0) + 12) % 6], { dark: 0.2, rise: 0.4 }).translate(0, C.h / 2, 0));
  for (let i = 1; i < 5; i++) parts.push(...sew([[-C.w / 2 + i * 0.62, 0.08, C.d / 2 + 0.05], [-C.w / 2 + i * 0.62, C.h - 0.04, C.d / 2 + 0.05]], { step: 0.2, long: 0.6, r: 0.028 }));
  parts.push(...sew([[-C.w / 2 + 0.05, C.h / 2, C.d / 2 + 0.06], [C.w / 2 - 0.05, C.h / 2, C.d / 2 + 0.06]], { step: 0.22, long: 0.6, r: 0.028 }), paint(lumpy(new THREE.BoxGeometry(C.w + 0.3, 0.16, C.d + 0.3, 8, 1, 3), 0.04, 2).translate(0, C.h + 0.05, 0), F.cream, flat));
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const h = A.y - z * Math.sin(A.tilt) * A.d * 0.5; parts.push(...needle(h - 0.1, F.berry, 0.085).map((g) => g.translate(x * (A.w / 2 - 0.15), 0, z * (A.d / 2 - 0.15)))); }
  const w = A.w / A.stripes, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, -0.24); s.absarc(0, -0.24, w / 2, Math.PI, TAU); s.lineTo(w / 2, 0); s.closePath();
  for (let i = 0; i < A.stripes; i++) { const x = -A.w / 2 + w * (i + 0.5), hex = i % 2 ? F.cream : F.teal; for (const g of [paint(lumpy(new THREE.BoxGeometry(w, 0.1, A.d, 2, 1, 6), 0.03, 2), hex, flat).translate(x, 0.05 * Math.cos(i), 0), cut(s, 0.08, hex).translate(x, 0, A.d / 2), ...sew([[x - w * 0.36, -0.22, A.d / 2 + 0.05], [x, -0.42, A.d / 2 + 0.05], [x + w * 0.36, -0.22, A.d / 2 + 0.05]], { step: 0.14, long: 0.55, r: 0.022, hex: i % 2 ? F.teal : F.cream })]) parts.push(g.rotateX(A.tilt).translate(0, A.y, 0)); }
  parts.push(...yarn(0.24, F.rose, F.berry, 2, 10).map((g) => g.translate(-1.2, C.h + 0.13, 0.12)), ...reel(0.17, 0.36, F.teal).map((g) => g.translate(1.28, C.h + 0.13, 0.1)), paint(sausage([[0, A.y, -0.2], [0, A.y + 0.7, -0.2]], 0.05, 0.05, { seg: 2, round: 6 }), F.wood[1], flat));
  return join(parts);
};
function stallOf() {
  const S = SWAP_VIS, g = thing('stall', stallBody), sign = pictureDisc(S.sign.pic, S.sign.r);
  sign.position.set(0, S.sign.y, -0.15); g.add(dress(sign));
  return g;
}

// ---------------------------------------------------------------- the dock: lolly sticks laid on cotton reels; the boat has a stitched rim
const stick = (w, d) => { const s = new THREE.Shape(), r = d / 2; s.moveTo(-w / 2 + r, -r); s.lineTo(w / 2 - r, -r); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2); s.lineTo(-w / 2 + r, r); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5); return s; };
const planks = () => once('planks', () => {
  const D = DOCK_VIS.planks, parts = [], n = 11, step = D.len / n;
  for (let i = 0; i < n; i++) { const z = D.from + (i + 0.5) * step; parts.push(cut(stick(D.w + 0.35, step * 0.9), 0.17, ['#f0cf9c', '#e3b981', '#f6dbb0'][i % 3], { curve: 6 }).rotateX(-Math.PI / 2).rotateY((i % 3 - 1) * 0.025).translate((i % 2) * 0.06, D.lift, z)); }
  for (const s of [-1, 1]) for (const [k, hex] of [[0.04, F.coral], [0.5, F.teal], [0.97, F.ochre]]) parts.push(...reel(0.27, 0.62, hex).map((g) => g.translate(s * 1.5, D.lift + 0.02, D.from + k * D.len)), paint(sausage([[s * 1.5, -1.8, D.from + k * D.len], [s * 1.5, D.lift + 0.05, D.from + k * D.len]], 0.15, 0.15, { seg: 2, round: 8 }), F.wood[1], flat));
  return join(parts);
});
export function sewBoat(boat) { // the clay boat's shape in felt, with a blanket stitch round the rim and a patch on the sail
  mouldBoat(boat);
  const B = DOCK_VIS.boat, rim = mesh('boat-stitch', () => {
    const p = boat.children[1].geometry.attributes.position, far = new Float32Array(36), parts = []; for (let i = 0; i < p.count; i++) { const a = Math.round(((Math.atan2(p.getZ(i), p.getX(i)) + TAU) / TAU) * 36) % 36; far[a] = Math.max(far[a], Math.hypot(p.getX(i), p.getZ(i))); }
    far.forEach((r, i) => { const a = (i / 36) * TAU, c = Math.cos(a), s = Math.sin(a); if (r) parts.push(stitch([c * (r + 0.02), B.h + 0.08, s * (r + 0.02)], [c * r * 0.97, B.h - 0.24, s * r * 0.97], 0.032, F.berry)); }); return join(parts);
  });
  boat.add(rim); return boat;
}
function dockOf(p) {
  const g = buildDock(p); sewBoat(g.userData.boat);
  g.children[0].children[0].geometry = planks(); g.children[0].children[0].material = wool;
  return g;
}

export const HERE = ['dock', 'swapStall', 'cafe'], parts = () => { planks(); once('stall', stallBody); };
export const kinds = {
  treeOak: (p) => thing('pomleaf', () => pomTree(3, TONES.leaf, [F.coral, F.cream]), p.s * 0.72), treeFat: (p) => thing('pomblush', () => pomTree(8, TONES.blush, [F.teal, F.cream], { r: 1.25, trunk: 1.35 }), p.s * 0.74), treeDefault: (p) => thing('pomgold', () => pomTree(5, TONES.gold, [F.plum, F.oat], { r: 1.1, trunk: 1.7 }), p.s * 0.74),
  treePine: (p) => thing('pine', pine, p.s * 0.6), treePalm: (p) => thing('palm', () => palm(false), p.s * 0.64), treePalmTall: (p) => thing('palmTall', () => palm(true), p.s * 0.66),
  bushLarge: () => thing('bushLarge', bush(1.1, TONES.teal, 4)), bush: () => thing('bush', bush(0.8, TONES.grape, 9)), rockSmall: () => thing('yarn', pebble),
  flowerRed: () => thing('rosette', flower('rosette', '#f2705f'), 1.35, fine), flowerYellow: () => thing('pomflower', flower('pom', '#ffc944'), 1.35, fine), flowerPurple: () => thing('daisy', flower('daisy', '#b79be6'), 1.45, fine),
  mushroom: () => thing('toadstool', toadstool, 1.3), grass: () => thing('tuft', tuft, 2.1, fine),
  hut: hutOf, pond: pondOf, cafe: () => teapot(), resident: porch, swapStall: stallOf, dock: dockOf,
};

// ---------------------------------------------------------------- the island itself
const CELL = 5.4, TURN = 0.21;                                       // the quilt's squares, and how far they are turned
const square = (x, z) => [(x * Math.cos(TURN) + z * Math.sin(TURN)) / CELL, (-x * Math.sin(TURN) + z * Math.cos(TURN)) / CELL];
const RUG = 3.7;                                                    // the round rug where the ribbons meet
// how far out each sheet of the sea begins, how high it lies, its colour
const SEA = [[-1.1, 0, '#eefaff'], [0.5, 0.05, '#a9dfe4'], [3.4, 0.11, '#7fcbd8'], [7.2, 0.17, '#5cb0cb'], [12, 0.22, '#4a97c2'], [18, 0.3, '#3f7db3'], [27, 0.42, '#38659f'], [41, 0.58, '#334f8a'], [64, 0.8, '#2f4178']];
// keep(key, make): each painting, shape and planting list is taken from what the worker sent, or made on the spot
export function makeIsle({ data, edge, beach, keep = keeper() }) {
  const ways = (data.paths || []).map(({ to, w, bend = 0 }) => { const a = to[0], b = to[to.length - 1], pts = to.length > 2 ? to : [a, [(a[0] + b[0]) / 2 + (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend], b], c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))); return { w, pts: c.getSpacedPoints(Math.ceil(c.getLength() / 0.45)) }; });
  const size = data.shape.ISLAND_R, big = size / 36, flats = data.layout.filter((p) => p.kind === 'bed' || p.kind === 'house').map((p) => [p.x, p.z, p.w ? Math.hypot(p.w, p.d) / 2 : p.r]);   // Critter Village is 36; a garden and a house stand on ground that is not stuffed
  const rug = data.rug || [data.shape.START.x, data.shape.START.z], pool = data.layout.find((p) => p.kind === 'pond'), toPool = (x, z) => (pool ? Math.hypot(x - pool.x, z - pool.z) - pool.r : 99);
  const toWay = (x, z) => ways.reduce((m, y) => Math.min(m, y.pts.reduce((k, p) => Math.min(k, Math.hypot(p.x - x, p.z - z)), 1e9) - y.w), Math.hypot(x - rug[0], z - rug[1]) - RUG);
  const spots = [...data.layout.filter((p) => p.act || p.solid).map((p) => [p.x, p.z, p.r || 1]), [data.shape.START.x, data.shape.START.z, 2.5], ...(pool ? [[pool.x, pool.z, pool.r + 0.6]] : [])];
  const inland = (x, z) => edge(Math.atan2(z, x)) - beach - Math.hypot(x, z);
  const relief = (x, z) => { const [u, v] = square(x, z), k = Math.abs(Math.sin(u * Math.PI) * Math.sin(v * Math.PI)); return 0.24 * Math.min(1, k * 2.2) ** 0.5 * smooth(0.2, 2.2, inland(x, z)) * smooth(-0.3, 1.3, toWay(x, z)) * smooth(0, 1.4, toPool(x, z)) * flats.reduce((m, [a, b, r]) => m * smooth(r + 0.2, r + 1.6, Math.hypot(x - a, z - b)), 1) - 0.5 * smooth(0.1, -1.1, toPool(x, z)); };   // each square is stuffed a little

  const maps = [], sheets = [];
  function terrain() {
    const g = new THREE.Group(), n = 240, S = big > 1 ? 104 : 80, px = 2048 / S, squares = Math.ceil((S * 0.6) / CELL), long = S * 0.625;
    const map = texture(keep('quilt', () => canvas(2048, 2048, (c) => {
      const q = seeded(23), BASE = ['#8db764', '#9dc472', '#82ad5e', '#a8cc80', '#94bf6b'], GAY = ['#c8d89a', '#e9d08a', '#e6b3a4', '#b5d0b4']; c.scale(px, px); c.translate(S / 2, S / 2); c.lineCap = 'round';
      c.save(); c.rotate(TURN);
      for (let i = -squares; i < squares; i++) for (let j = -squares; j < squares; j++) {
        const x = i * CELL, z = j * CELL, bright = (i * 7 + j * 3 + 160) % 5 === 0, hex = bright ? GAY[(q() * 4) | 0] : BASE[(q() * 5) | 0], ink = blend(hex, bright ? '#ffffff' : '#f4f7d0', 0.4), css = '#' + ink.toString(16).padStart(6, '0'), kind = (q() * 5) | 0;
        c.globalAlpha = 1; c.fillStyle = hex; c.fillRect(x, z, CELL, CELL); c.save(); c.beginPath(); c.rect(x, z, CELL, CELL); c.clip(); c.fillStyle = c.strokeStyle = css; c.globalAlpha = 0.6;
        if (kind === 0) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { c.beginPath(); c.arc(x + (a + 0.5 + (b % 2) * 0.5) * 0.9, z + (b + 0.5) * 0.9, 0.13, 0, TAU); c.fill(); }   // spots
        if (kind === 1) for (let a = 0; a < 12; a++) { c.globalAlpha = 0.22; if (a % 2) { c.fillRect(x + a * 0.45, z, 0.45, CELL); c.fillRect(x, z + a * 0.45, CELL, 0.45); } }   // checks
        if (kind === 2) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const u = x + (a + 0.5) * 1.35, v = z + (b + 0.5) * 1.35; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(u + Math.cos(k * 1.257) * 0.14, v + Math.sin(k * 1.257) * 0.14, 0.09, 0, TAU); c.fill(); } }   // sprigs
        if (kind === 3) { c.globalAlpha = 0.28; c.lineWidth = 0.22; for (let a = -8; a < 9; a++) { c.beginPath(); c.moveTo(x + a * 0.75, z); c.lineTo(x + a * 0.75 + CELL, z + CELL); c.stroke(); } }   // stripes on the cross
        c.restore();
      }
      for (let i = -squares; i <= squares; i++) for (const turn of [0, 1]) { // the seams: a dark fold, then thread either side
        const line = (o) => { c.beginPath(); if (turn) { c.moveTo(-long, i * CELL + o); c.lineTo(long, i * CELL + o); } else { c.moveTo(i * CELL + o, -long); c.lineTo(i * CELL + o, long); } c.stroke(); };
        c.setLineDash([]); c.globalAlpha = 0.2; c.strokeStyle = '#33502c'; c.lineWidth = 0.55; line(0); c.globalAlpha = 0.5; c.lineWidth = 0.1; line(0); c.globalAlpha = 0.95; c.strokeStyle = '#fff8e4'; c.lineWidth = 0.085; c.setLineDash([0.3, 0.24]); line(-0.26);
      }
      c.restore(); c.setLineDash([]);
      const shade = (x, z, r, k) => { const s = c.createRadialGradient(x, z, 0, x, z, r); s.addColorStop(0, `rgba(46,40,66,${k})`); s.addColorStop(0.5, `rgba(46,40,66,${k * 0.7})`); s.addColorStop(1, 'rgba(46,40,66,0)'); c.globalAlpha = 1; c.fillStyle = s; c.fillRect(x - r, z - r, r * 2, r * 2); };
      const line = (y, o) => { c.beginPath(); y.pts.forEach((p, i) => { const a = y.pts[Math.max(0, i - 1)], b = y.pts[Math.min(y.pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, x = p.x - ((b.z - a.z) / l) * o, z = p.z + ((b.x - a.x) / l) * o; if (i) c.lineTo(x, z); else c.moveTo(x, z); }); c.stroke(); };
      c.lineCap = 'butt'; c.lineJoin = 'round';                            // ribbons: a soft shadow, the ribbon, a woven stripe and stitches along both edges
      for (const y of ways) { c.globalAlpha = 0.22; c.strokeStyle = '#2f4a2c'; c.lineWidth = y.w * 2 + 0.4; line(y, 0); } c.globalAlpha = 1;
      for (const y of ways) { c.strokeStyle = '#f8e6c4'; c.lineWidth = y.w * 2; line(y, 0); }
      for (const y of ways) { c.strokeStyle = '#f0a58c'; c.lineWidth = 0.32; line(y, 0); c.lineWidth = 0.1; c.strokeStyle = '#f6cdb6'; for (const o of [-0.42, 0.42]) line(y, o); c.setLineDash([0.28, 0.2]); c.strokeStyle = '#c8506d'; c.lineWidth = 0.09; for (const o of [-1, 1]) line(y, o * (y.w - 0.17)); c.setLineDash([]); }
      const [rx, rz] = rug, HUE = ['#c8506d', '#fdf3df', '#efbd57', '#46a39c', '#fdf3df', '#f27f60', '#bfa9de', '#fdf3df'];                     // the rug: a braid coiled round and round
      shade(rx, rz, RUG * 1.35, 0.5); for (let r = RUG, k = 0; r > 0; r -= 0.3, k++) { c.fillStyle = HUE[(k >> 1) % 8]; c.beginPath(); c.arc(rx, rz, r, 0, TAU); c.fill(); c.globalAlpha = 0.2; c.strokeStyle = '#3a2a40'; c.lineWidth = 0.07; const m = Math.round(r * 17); for (let i = 0; i < m; i++) { const a = (i / m) * TAU; c.beginPath(); c.moveTo(rx + Math.cos(a) * r, rz + Math.sin(a) * r); c.lineTo(rx + Math.cos(a + 0.12 / r) * (r - 0.29), rz + Math.sin(a + 0.12 / r) * (r - 0.29)); c.stroke(); } c.beginPath(); c.arc(rx, rz, r, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      for (const p of data.layout) if (p.solid) shade(p.x, p.z, (p.r || 1) * (p.kind === 'hut' || p.kind === 'house' ? 1.7 : 2.3), 0.34);
    })));
    // a round of cloth: rings out to the edge, then turned under
    const round = (R, top, lift, rows, hex, uv) => {
      const pos = [], idx = [], t = [], put = (a, r, y) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, y, z); t.push(x / S + 0.5, 0.5 - z / S); }, all = rows + 5;
      for (let j = 0; j <= all; j++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = R(a); if (j <= rows) { const k = Math.max(0.002, j / rows) * (r - 0.16); put(a, k, top + lift(Math.cos(a) * k, Math.sin(a) * k)); } else { const b = ((j - rows) / 5) * Math.PI * 0.6; put(a, r - 0.16 + Math.sin(b) * 0.18, top - 0.17 + Math.cos(b) * 0.17 - (j === all ? 0.75 : 0)); } }
      for (let j = 0; j < all; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); if (uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); q.computeVertexNormals(); return hex ? paint(q, hex, flat) : q;
    };
    const scallop = (a, k, d) => Math.abs(Math.sin(a * k)) * d, lawnR = (a) => edge(a) - beach + scallop(a, 24, 0.42) - 0.2;
    const lawn = new THREE.Mesh(keep('lawn', () => round(lawnR, GRASS_Y, relief, 96, null, true)), felt({ map, vertexColors: false }, { scale: 0.42, bump: 1.7, tone: 0.24, fuzz: 0.1 }));
    const linen = new THREE.Mesh(keep('linen', () => round((a) => edge(a), SAND_Y, () => -0.04, 40, (x, y, z) => blend(blend('#f6e4c0', '#ecd2a4', 0.5 + 0.5 * Math.sin(Math.hypot(x, z) * 5.2)), '#fff3da', 0.35 + 0.35 * Math.sin(Math.atan2(z, x) * 90)))), felt({}, { scale: 0.42, bump: 1.5, fuzz: 0.12 }));
    lawn.receiveShadow = linen.receiveShadow = true; g.add(linen, lawn);
    g.add(new THREE.Mesh(keep('hems', () => join(...sew(Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * TAU, r = lawnR(a) - 0.5; return [Math.cos(a) * r, GRASS_Y + 0.02, Math.sin(a) * r]; }), { closed: true, step: 0.62, long: 0.55, r: 0.055 }),
      ...Array.from({ length: Math.round(170 * big) }, (_, i) => { const a = (i / Math.round(170 * big)) * TAU, r = edge(a), c = Math.cos(a), s = Math.sin(a); return stitch([c * (r - 0.75), SAND_Y - 0.01, s * (r - 0.75)], [c * (r + 0.03), SAND_Y - 0.1, s * (r + 0.03)], 0.06, F.coral); }))), wool));

    // the sea: sheets of felt, each with a scalloped, stitched edge lying over the one nearer the shore
    SEA.forEach(([off, y, hex], k) => {
      const next = SEA[k + 1] ? SEA[k + 1][0] + 2.4 : 160, waves = Math.round((size - 6 + off) * 1.35 / (1 + Math.max(0, off) * 0.03)), deep = 0.5 + Math.max(0, off) * 0.045, R = (a) => edge(a) + off + deep * (1 - Math.abs(Math.sin(a * waves * 0.5)));
      const m = new THREE.Mesh(keep('sea' + k, () => {
        const M = waves * 8, pos = [], idx = [], rings = [[0, -0.12, -0.02], [0, -0.03, -0.05], [0, 0, 0], [0.12, 0.012, 0.2], [0.5, 0, 0], [1, -0.02, 0]];
        for (const [u, dy, d] of rings) for (let i = 0; i < M; i++) { const a = (i / M) * TAU, r = mix(R(a) + d, edge(a) + next, u); pos.push(Math.cos(a) * r, y + dy, Math.sin(a) * r); }
        for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < M; i++) { const a = j * M + i, b = j * M + ((i + 1) % M); idx.push(a, b, a + M, b, b + M, a + M); }
        const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setIndex(idx); s.computeVertexNormals(); paint(s, hex, flat); if (k > 6) return s;
        const line = Array.from({ length: waves * 6 }, (_, i) => { const a = (i / (waves * 6)) * TAU, r = R(a) + 0.3 + off * 0.012; return [Math.cos(a) * r, y + 0.03, Math.sin(a) * r]; }), out = []; for (let i = 0; i < line.length; i += 2) out.push(stitch(line[i], line[(i + 1) % line.length], 0.045 + off * 0.0025, k ? '#f2fbff' : '#8fd0d8'));
        return join(s, ...out);
      }), wool);
      m.receiveShadow = true; m.userData.k = k; sheets.push(m); g.add(m);
    });
    maps.push(map); g.add(horizon());
    return { group: g, foam: new THREE.Group() };
  }
  // far off: stuffed hills with pom-poms on them, and clouds of cotton wool hung on threads
  function horizon() {
    const shape = () => {
      const parts = [], hill = (x, z, r, top, hex, bits) => { parts.push(paint(lumpy(ball(r, 1.05, top, 0.6, 30, 14), 0.5, 0.3, x).translate(x, 0.5, z), (u, y) => blend(hex, '#fff6d8', y / (r * top) * 0.35), { dark: 0.25, rise: 2 }), ...sew(Array.from({ length: 13 }, (_, i) => { const b = (i / 12 - 0.5) * 2.6; return [x + Math.sin(b) * r * 1.02, 0.7 + Math.cos(b) * r * top * 0.72, z + r * 0.42]; }), { step: 2, long: 0.55, r: 0.17 })); bits.forEach(([a, h, t]) => parts.push(...pompom(h, TONES[t], a * 9 + 20, { thick: 1.6 }).filter((_, i) => i === 0 || i % 3 === 0).map((p) => p.translate(x + a * r, r * top * 0.85 + h * 0.7, z)))); };
      hill(-46, -88, 14, 0.42, '#c79ccf', [[-0.4, 2.6, 'blush'], [0.25, 3.2, 'grape']]); hill(6, -106, 17, 0.44, '#8dbb7a', [[-0.45, 3, 'leaf'], [0.05, 3.8, 'gold'], [0.5, 2.8, 'teal']]); hill(56, -90, 13, 0.4, '#e8a08c', [[-0.3, 2.7, 'gold'], [0.35, 3.1, 'blush']]);
      for (const [x, y, s] of [[-78, 17, 2.3], [-26, 22, 2.5], [34, 19, 2.3], [86, 17, 2.5]]) { for (const [a, b, r] of [[0, 0, 4], [-4.6, -1, 2.9], [4.7, -0.8, 3.1], [2.4, 2, 2.6], [-2.2, 1.8, 2.4]]) parts.push(paint(lumpy(ball(r * s, 1, 0.8, 0.5, 18, 11), 1.1, 0.55, a + x).translate(x + a * s, y + b * s, -128), '#fffaf4', { dark: 0.14, rise: 6 })); parts.push(paint(sausage([[x, y + 6, -128], [x, y + 90, -128]], 0.16, 0.16, { seg: 1, round: 4 }), '#fff6e6', flat)); }
      return join(parts);
    };
    const m = new THREE.Mesh(keep('horizon', shape), felt({}, { scale: 0.12, bump: 1.3, fuzz: 0.12 })); m.material.fog = true; return m;
  }

  // ---------------------------------------------------------------- planting: flowers beside the ribbons, felt grass, a line of buttons for a kerb
  const NAMES = Object.keys(FLOWERS), HUES = { daisy: ['#fff7ea', F.sky, '#ffd9e0'], rosette: ['#f2705f', '#f7a1a8', '#c8506d'], pom: ['#ffc944', '#f4a3b4', '#c3a9ea'] };
  const plan = () => {
    const indoors = data.shape.ROOM, outOf = (x, z, room) => !indoors || x < indoors.x0 - 1 - room || x > indoors.x1 + 1 + room || z < indoors.z0 - 1 - room || z > indoors.z1 + 1 + room;
    const free = (x, z, room) => inland(x, z) > 1.1 && outOf(x, z, room) && spots.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + room);
    return planOf({ names: NAMES, hues: HUES, ways, toWay, free, ground: (x, z) => GRASS_Y + relief(x, z) - 0.03, kerbHues: [F.coral, F.ochre, F.sky, F.cream, F.lilac, F.rose] });
  };
  function planting(scene) {
    const { items, tufts, kerb } = keep('plan', plan);
    const group = grow([...NAMES.flatMap((k) => [{ geo: keep('stem-' + k, FLOWERS[k].stem), mat: fine, list: items[k] }, { geo: keep('head-' + k, FLOWERS[k].head), mat: fine, list: items[k], tint: true }]),
      { geo: keep('tufts', tuft), mat: fine, list: tufts, cast: false }, { geo: keep('kerb', () => join(...button(0.27, '#ffffff'))), mat: fine, list: kerb, cast: false, tint: true, still: true }]), plants = group.userData.step;
    scene.add(group);
    group.userData.step = (t, cat, tall) => {
      for (const s of sheets) { const k = s.userData.k; s.rotation.y = Math.sin(t * 0.42 - k * 0.75) * 0.028 / (1 + k * 0.12); s.position.y = Math.sin(t * 0.84 - k * 0.75) * 0.035; }   // the sheets slide to and fro, one after the other
      plants(t, cat, tall);
    };
    return group;
  }
  const free = (group) => { for (const m of maps) { m.dispose(); if (m.image.close) m.image.close(); } group.traverse((o) => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); };
  return { relief, terrain, planting, free };
}
