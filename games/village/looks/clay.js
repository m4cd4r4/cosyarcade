// Home Isle moulded in clay: thumbprints in everything, rolled snakes for the edges, a marbled sea, flowers that open as the
// cat comes near and lean out of its way. game.js hands it the scene; the rules of the game know nothing of it.
//   SKIN, LIGHT        what every small thing drawn elsewhere wears (dress.js), and the island's air and sun
//   kinds[kind](p)     the big things of the island, moulded here in place of the pack models
//   store, HERE, parts what the worker sends ahead (maker.js): the moulds, the kinds only the game can make, the dock's shapes
//   terrain, relief    the ground, its paths and its mounds; step, draw, size, quality: each frame
import * as THREE from '../../../vendor/three.module.js';
import { stuff, canvas, texture, lumpy, paint, blend, join, ball, sausage, turned, pat, place } from '../../../shared/looks/stuff.js';
import { K, G, clay, slab, pressed, tuft } from '../../../shared/looks/clay.js';
import { TAU, mix, smooth, spring, seeded } from '../../../shared/looks/maths.js';
import { buildDock, buildBoat, DOCK_VIS } from '../dock.js';
import { puffBox } from './dress.js';
import { keeper } from './kit.js';

export const SKIN = { grain: G, scale: 0.6, bump: 1.5, tone: 0.22, glow: 0.42, fuzz: 0.06, rough: 0.5, env: 0.5, rimEnv: 0.75, soft: true };
export const LIGHT = { air: '#ffcf9c', fog: [62, 175], sun: '#ffdcaa', sky: '#ffffff', ground: '#9cc4e0' };
const GRASS_Y = 1.2, SAND_Y = 1.0, MID = { x: 0, z: 0 };   // MID: where the still camera of the house looks
const C = { sand: ['#f6d9a2', '#eabf86', '#fbe9c4'], path: ['#f2c98d', '#e4ab72', '#fbe2b4'], lip: '#4d8d45', soil: '#b9573f' };

// ---------------------------------------------------------------- the big things, each moulded once and shared
const solid = clay(), fine = clay({}, { scale: 0.7, bump: 1.6 }), shiny = clay({ roughness: 0.35, envMapIntensity: 0.9 }, { scale: 0.8, bump: 1.2 });
export const store = new Map(), mould = (key, make) => { if (!store.has(key)) store.set(key, make()); return store.get(key); };
const thing = (key, make, s = 1, mat = solid) => { const g = new THREE.Group(), m = new THREE.Mesh(mould(key, make), mat); m.scale.setScalar(s); g.add(m); return g; };
const T = { apple: ['#2f8a4c', '#4fae4e', '#93c94c'], orange: ['#3f8f3a', '#86b83c', '#d8d24a'], pear: ['#5d9a48', '#94bd52', '#dfe07c'], gum: ['#2c8478', '#55ab8c', '#a9d08a'], pine: ['#1f6f66', '#2f8f74', '#67b78a'] };

function roundTree(seed, tones, { r = 1.3, trunk = 1.5, knobs = 6, squash = 0.86 } = {}) {
  const q = seeded(seed), parts = [], leaf = ball(0.27, 0.95, 0.26, 1.15, 6, 4), cy = trunk + r * 0.72, lean = (q() - 0.5) * 0.3;
  parts.push(paint(lumpy(sausage([[0, -0.15, 0], [lean * 0.4, 0.7, 0.04], [lean, trunk + 0.5, 0]], 0.33, 0.2, { round: 11, seg: 9 }), 0.07, 2, seed), (x, y) => blend('#f3cfae', '#c97f62', Math.sin(y * 5 + x * 7) * 0.5 + 0.35), { rise: 0.8 }));
  const lumps = [[0, cy, 0, r], ...Array.from({ length: knobs }, (_, i) => { const a = (i / knobs) * TAU + seed; return [Math.cos(a) * r * 0.72, cy + (i % 2 ? 0.34 : -0.3) * r, Math.sin(a) * r * 0.72, r * (0.44 + q() * 0.14)]; })];
  lumps.forEach(([x, y, z, k], n) => {
    parts.push(paint(lumpy(ball(k * 0.92, 1, squash, 1, 13, 9), 0.12, 2, seed + n).translate(x, y, z), tones[0], { dark: 0.45, rise: k }));
    parts.push(...pressed(leaf, Math.round((n ? 60 : 46) * k * k) + 10, k * 0.94, { sy: squash, from: n ? -0.6 : -0.75, lean: 0.12 + Math.PI / 2, seed: seed + n * 7, hex: (c, h) => blend(blend(tones[0], tones[1], c() * 0.7 + 0.3), tones[2], h * 0.5 + c() * 0.35) }).map((g) => g.translate(x, y, z)));
  });
  return join(parts);
}
function pine() { // stacked frilled pats, small to the top
  const parts = [paint(sausage([[0, -0.1, 0], [0.04, 2.2, 0], [0, 4.6, 0]], 0.26, 0.1, { round: 9, seg: 8 }), '#b8755a')];
  for (let i = 0; i < 7; i++) parts.push(paint(slab(1.55 - i * 0.2, 1.5 - i * 0.2, 1.15 + i * 0.56, 0.34, i, { wob: 0.05, frill: 0.05, rings: 3, n: 40 }), blend(blend(T.pine[0], T.pine[1], (i % 3) / 2), T.pine[2], i / 8), { dark: 0.4, rise: 0.3 }));
  parts.push(paint(ball(0.2, 1, 1.2, 1, 10, 8).translate(0, 5.0, 0), T.pine[2], { dark: 0 }));
  return join(parts);
}
function palm(tall) {
  const h = tall ? 4.4 : 3.4, at = (u) => [Math.sin(u * 1.3) * 0.75, h * u, 0], parts = [];
  const beads = tall ? 17 : 14; for (let i = 0; i < beads; i++) { const [x, y] = at(i / (beads - 1)); parts.push(paint(lumpy(ball(0.32 - (i / beads) * 0.11, 1, 0.8, 1, 11, 7), 0.05, 3, i).translate(x, y, 0), i % 2 ? '#d99a6c' : '#c07d57', { dark: 0.2, rise: 0.2 })); }
  const [tx, ty] = at(1);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2, L = 1.75 + (i % 2) * 0.3; const g = paint(lumpy(sausage([[0, 0, 0], [0, 0.5, L * 0.4], [0, 0.28, L * 0.8], [0, -0.45, L * 1.1]], 0.3, 0.1, { seg: 10, round: 7 }).scale(1, 0.42, 1), 0.05, 3, i), (x, y, z) => blend(i % 2 ? '#2f9a6a' : '#57b45a', '#d2dc5a', z / L / 1.6), { dark: 0 }); parts.push(g.scale(1, 1, 1).rotateY(a).translate(tx, ty + 0.12, 0)); }
  for (let i = 0; i < 3; i++) parts.push(paint(ball(0.2, 1, 1, 1, 10, 7).translate(tx + Math.cos(i * 2.1) * 0.27, ty - 0.12, Math.sin(i * 2.1) * 0.27), '#8a4e36', { dark: 0 }));
  return join(parts);
}
const rock = (seed, r, tall) => paint(lumpy(join(lumpy(ball(r, 1.08, tall ? 1.5 : 0.72, 0.95, 18, 12), 0.35 * r, 1.4 / r, seed).translate(0, tall ? r : r * 0.4, 0), lumpy(ball(r * 0.55, 1, 0.75, 1, 14, 9), 0.2 * r, 2 / r, seed + 1).translate(r * 0.85, r * 0.2, r * 0.45)), 0.03, 3), (x, y, z) => blend('#8a7cb6', '#cfc1de', 0.35 + 0.4 * Math.sin(y * 4 / r + x * 2 + z) + y * 0.15), { dark: 0.4, rise: r * 0.7 });
function bush(seed, r) {
  const parts = [], leaf = ball(0.2, 0.9, 0.3, 1.25, 6, 4), q = seeded(seed);
  for (const [x, z, k] of [[0, 0, r * 0.82], [-r * 0.62, 0.15, r * 0.56], [r * 0.6, 0.2, r * 0.6]]) {
    parts.push(paint(ball(k * 0.93, 1, 0.9, 1, 12, 8).translate(x, k * 0.62, z), '#2c7d5e', { dark: 0.4, rise: k }), ...pressed(leaf, Math.round(62 * k * k) + 12, k * 0.95, { sy: 0.9, from: -0.35, lean: 0.15 + Math.PI / 2, seed: seed + x, hex: (c, h) => blend('#2f8a62', '#b4d457', h * 0.45 + c() * 0.45) }).map((g) => g.translate(x, k * 0.62, z)));
    for (let i = 0; i < 7; i++) { const a = q() * TAU, y = 0.1 + q() * 0.75, s = Math.sqrt(1 - y * y); parts.push(paint(ball(0.12, 1, 0.8, 1, 7, 5).translate(x + Math.cos(a) * s * k, k * 0.62 + y * k * 0.92, z + Math.sin(a) * s * k), i % 3 ? K.pink : '#ffd9e6', { dark: 0 })); }
  }
  return join(parts);
}
// flowers light enough to plant by the hundred, foot at 0
const stalk = (h, bend = 0.05, hex = '#4e9a4d') => paint(sausage([[0, 0, 0], [bend, h * 0.5, 0], [0, h, 0.05]], 0.06, 0.05, { seg: 4, round: 5 }), hex, { dark: 0 });
const face = (g, h) => g.rotateX(0.75).translate(0, h, 0.08);
const daisyLeafs = (h) => [1.2, 4.1].map((a) => paint(ball(0.2, 0.55, 0.18, 1.3, 6, 4).rotateX(-0.5).translate(0, h * 0.22, 0.2).rotateY(a), '#6fb352', { dark: 0 }));
const fan = (x, y, n, wide, long) => Array.from({ length: n }, (_, i) => { const a = mix(-wide, wide, i / (n - 1)), u = Math.sin(a), v = Math.cos(a); return [[x, y, 0], [x + u * long * 0.62, y + v * long * 0.45, 0.03], [x + u * long * 0.95, y + v * long + long * 0.18, 0.08]]; });
const PAW_FINGERS = [...fan(0, 1.0, 5, 1.2, 0.36), ...fan(0.24, 0.72, 3, 0.8, 0.25)];
export const FLOWERS = {
  daisy: { stem: () => join(stalk(0.85), ...daisyLeafs(0.85), face(join(paint(ball(0.17, 1, 0.65, 1, 9, 6).translate(0, 0.07, 0), K.mustard, { dark: 0 }), ...Array.from({ length: 6 }, (_, i) => paint(ball(0.045, 1, 1, 1, 5, 3).translate(Math.cos(i * 1.05) * 0.09, 0.16, Math.sin(i * 1.05) * 0.09), '#f08a24', { dark: 0 }))), 0.87)), head: () => face(join(Array.from({ length: 9 }, (_, i) => paint(ball(0.19, 0.62, 0.24, 1.15, 7, 4).rotateX(-0.12).translate(0, 0, 0.29).rotateY((i / 9) * TAU), '#ffffff', { dark: 0 }))), 0.87) },
  tulip: { stem: () => join(stalk(0.75, 0.03), ...daisyLeafs(1.1)), head: () => join(Array.from({ length: 5 }, (_, i) => paint(ball(0.17, 0.85, 1.35, 0.5, 7, 5).rotateX(0.16).translate(0, 0.92, 0.1).rotateY((i / 5) * TAU), (x, y) => blend('#c9b8b8', '#ffffff', (y - 0.72) / 0.3), { dark: 0 }))) },
  paw: { stem: () => join(stalk(1.02, 0.08, '#a3263a'), paint(sausage([[0.04, 0.42, 0], [0.16, 0.56, 0.03], [0.24, 0.72, 0.05]], 0.045, 0.045, { seg: 4, round: 5 }), '#a3263a', { dark: 0 }), ...daisyLeafs(1.3), ...PAW_FINGERS.map(([, , [x, y, z]]) => paint(ball(0.085, 1, 0.85, 1, 7, 5).translate(x, y + 0.02, z), '#b4d83c', { dark: 0 }))), head: () => join(PAW_FINGERS.map((pts) => paint(sausage(pts, 0.07, 0.095, { seg: 4, round: 6 }), (x, y) => blend('#c9c0c0', '#ffffff', (y - 0.8) * 2), { dark: 0 }))) },
  puff: { stem: () => join(stalk(0.95, -0.05, '#7d8f45'), ...daisyLeafs(0.9)), head: () => join(Array.from({ length: 11 }, (_, i) => paint(ball(0.13 - (i % 3) * 0.015, 1, 1, 1, 7, 5), i % 3 ? '#ffffff' : '#f1e6d8', { dark: 0 }).translate(Math.cos(i * 2.4) * (0.25 - i * 0.016), 0.55 + i * 0.062, Math.sin(i * 2.4) * (0.25 - i * 0.016)))) },
};
const tinted = (g, hex) => { const c = new THREE.Color(hex), a = g.attributes.color, q = g.clone(); for (let i = 0; i < a.count; i++) q.attributes.color.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b); return q; };
const flower = (kind, hex) => () => join(FLOWERS[kind].stem(), tinted(FLOWERS[kind].head(), hex));
const mushroom = () => join(paint(lumpy(turned([[0.001, 0], [0.17, 0.02], [0.13, 0.3], [0.12, 0.5]], 12), 0.03, 4), '#ffeed8'), paint(lumpy(turned([[0.001, 0.42], [0.36, 0.42], [0.42, 0.52], [0.33, 0.72], [0.16, 0.84], [0.001, 0.87]], 18), 0.03, 3), K.coral, { dark: 0.2, rise: 0.3 }), ...[[0, 0.86, 0.02], [0.2, 0.76, 0.14], [-0.21, 0.74, 0.13], [0.03, 0.72, 0.28], [0.25, 0.68, -0.13]].map(([x, y, z]) => paint(ball(0.065, 1, 0.6, 1, 7, 5).translate(x, y, z), '#fff6e6', { dark: 0 })));

const roll = (pts, r, hex, o = {}) => paint(lumpy(sausage(pts, r, r, { seg: 12, round: 9, knobs: 0.14, ...o }), 0.04, 2.5, pts[0][0]), hex, { dark: 0.2, rise: 0.3 });
const hoop = (r, y, t, hex, n = 24, squash = 1) => roll(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r * squash]; }), t, hex, { seg: n + 6, round: 8 });
function cottage() {
  const W = 5.2, D = 4, H = 2.6, parts = [], q = seeded(21), z = D / 2;
  parts.push(paint(puffBox({ width: W, height: H + 0.3, depth: D }).translate(0, H / 2 - 0.05, 0), (x, y, u) => blend('#ffe3bd', '#f7bf93', 0.3 + 0.3 * Math.sin(x * 1.3 + y * 2.1) + 0.2 * Math.sin(u * 3)), { dark: 0.3, rise: 0.7 }));
  for (const [a, b] of [[[-W / 2, z + 0.03], [W / 2, z + 0.03]], [[-W / 2 - 0.03, -z], [-W / 2 - 0.03, z]], [[W / 2 + 0.03, -z], [W / 2 + 0.03, z]]]) parts.push(roll([[a[0], 0.14, a[1]], [(a[0] + b[0]) / 2, 0.16, (a[1] + b[1]) / 2], [b[0], 0.14, b[1]]], 0.2, '#b9739e'));
  // the gable ends, then scalloped tiles pressed on in rows from the eaves up
  const peak = 2.15, over = 0.55, gable = new THREE.Shape(); gable.moveTo(-z, 0); gable.lineTo(z, 0); gable.lineTo(0, peak); gable.closePath();
  parts.push(paint(lumpy(new THREE.ExtrudeGeometry(gable, { depth: W - 0.1, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-W / 2 + 0.05, H - 0.05, 0), 0.05, 2), '#ffdcae', { dark: 0 }));
  const tile = ball(0.42, 1, 0.3, 1.1, 8, 5), slope = Math.atan2(peak, z), rows = 7;
  for (const s of [1, -1]) for (let r = 0; r < rows; r++) for (let i = 0; i < 9 + (r % 2); i++) { const k = r / (rows - 1), x = (i - (8 + (r % 2)) / 2) * 0.68, y = mix(H - 0.22, H + peak + 0.02, k), u = s * mix(z + over * 0.72, 0.1, k); parts.push(paint(tile.clone().rotateZ((q() - 0.5) * 0.16).rotateX(s * slope * 0.82).translate(x + (q() - 0.5) * 0.05, y + 0.1, u), blend(blend('#e2513f', '#ff8a55', q()), '#c23a5a', q() * 0.4), { dark: 0 })); }
  parts.push(roll([[-3.2, H + peak + 0.2, 0], [0, H + peak + 0.13, 0], [3.2, H + peak + 0.2, 0]], 0.24, K.mustard));
  for (let i = 0; i < 5; i++) parts.push(paint(lumpy(ball(0.42, 1, 0.5, 1, 12, 7), 0.06, 3, i).translate(1.5 + (i % 2) * 0.04, H + 1.15 + i * 0.34, -0.55), i % 2 ? '#8f6bb3' : '#b48bd0', { dark: 0 }));
  // a round-topped door, its frame a rolled snake
  const arch = (w, h, y0, t) => Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (i - 3) / 8; return i < 3 ? [w, mix(y0, h, i / 3), t] : i > 11 ? [-w, mix(h, y0, (i - 11) / 3), t] : [Math.cos(a) * w, h + Math.sin(a) * w, t]; });
  const door = new THREE.Shape(); door.moveTo(-0.6, 0); door.lineTo(0.6, 0); door.lineTo(0.6, 1.35); door.absarc(0, 1.35, 0.6, 0, Math.PI); door.closePath();
  parts.push(paint(lumpy(new THREE.ExtrudeGeometry(door, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 10 }), 0.03, 3).translate(0, 0.08, z), '#2b6fd0', { dark: 0.15, rise: 0.4 }), roll(arch(0.68, 1.42, 0.05, z + 0.12), 0.12, K.mustard, { seg: 34 }));
  for (const x of [-0.28, 0, 0.28]) parts.push(paint(sausage([[x, 0.2, z + 0.22], [x, 1.0, z + 0.24], [x, 1.55, z + 0.22]], 0.035, 0.035, { seg: 4, round: 5 }), '#1c4f9e', { dark: 0 }));
  parts.push(paint(ball(0.1, 1, 1, 1, 9, 7).translate(0.4, 0.95, z + 0.28), '#ffd23c', { dark: 0 }), paint(slab(1.15, 0.62, 0.16, 0.24, 4, { rings: 3, n: 40 }).translate(0, 0, z + 0.75), '#c9b2dc', { dark: 0.2, rise: 0.15 }));
  for (const x of [-1.72, 1.72]) {
    parts.push(paint(ball(0.52, 1, 1, 0.16, 18, 12).translate(x, 1.62, z + 0.03), '#ffe58c', { dark: 0 }), roll(Array.from({ length: 19 }, (_, i) => [x + Math.cos((i / 18) * TAU) * 0.55, 1.62 + Math.sin((i / 18) * TAU) * 0.55, z + 0.1]), 0.1, K.teal, { seg: 26 }), roll([[x - 0.5, 1.62, z + 0.13], [x, 1.62, z + 0.16], [x + 0.5, 1.62, z + 0.13]], 0.05, K.teal), roll([[x, 1.12, z + 0.13], [x, 1.62, z + 0.16], [x, 2.1, z + 0.13]], 0.05, K.teal), roll([[x - 0.6, 0.92, z + 0.25], [x, 0.9, z + 0.28], [x + 0.6, 0.92, z + 0.25]], 0.17, '#c96a48'));
    for (let i = 0; i < 6; i++) parts.push(paint(ball(0.15, 1, 0.85, 1, 8, 6).translate(x - 0.52 + i * 0.21, 1.12 + (i % 2) * 0.08, z + 0.3), [K.pink, '#fff4e6', K.mustard][i % 3], { dark: 0 }));
  }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = s * (0.95 + (i >> 1) * 0.32), k = 0.24 + q() * 0.13; parts.push(paint(ball(k, 1, 0.9, 1, 9, 6).translate(x, k * 0.6, z + 0.36 + q() * 0.12), blend('#3a9360', '#b7d458', q()), { dark: 0.3, rise: 0.3 }), paint(ball(0.09, 1, 1, 1, 6, 4).translate(x, k * 1.4, z + 0.46), i % 3 ? '#fff4e6' : K.coral, { dark: 0 })); }
  return join(parts);
}
function bedFrame(p) {
  const parts = [paint(puffBox({ width: p.w + 0.2, height: 0.24, depth: p.d + 0.2 }).translate(0, 0.08, 0), '#5a3226', { dark: 0 })], x = p.w / 2 + 0.17, z = p.d / 2 + 0.17;
  for (const [r, y, hex] of [[0.21, 0.16, '#c96a48'], [0.17, 0.44, '#e89562']]) for (const s of [-1, 1]) parts.push(roll([[-x, y, s * z], [0, y + 0.02, s * z], [x, y, s * z]], r, hex), roll([[s * x, y, -z], [s * x, y + 0.02, 0], [s * x, y, z]], r, hex));
  for (const a of [-1, 1]) for (const b of [-1, 1]) parts.push(paint(lumpy(ball(0.31, 1, 1.15, 1, 12, 9), 0.05, 3, a + b).translate(a * x, 0.36, b * z), K.mustard, { dark: 0.2, rise: 0.4 }));
  return join(parts);
}
function pot() {
  const parts = [paint(turned([[0.001, 0.04], [0.42, 0.04], [0.56, 0.5]], 18), '#8a4a34', { dark: 0 })];
  for (let i = 0; i < 5; i++) parts.push(hoop(0.46 + i * 0.035, 0.08 + i * 0.13, 0.085, i % 2 ? '#e0925c' : '#c8744a'));
  parts.push(roll(Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * Math.PI) * 0.58, 0.62 + Math.sin((i / 10) * Math.PI) * 0.62, 0]), 0.07, '#c8744a', { seg: 20 }));
  return join(parts);
}
// an outline for pat() from a rule that says what is inside (the middle must be)
const round = (inside) => (a) => { let lo = 0, hi = 6; for (let i = 0; i < 18; i++) { const r = (lo + hi) / 2; if (inside(Math.cos(a) * r, Math.sin(a) * r)) lo = r; else hi = r; } return lo; };
const boatShape = (w, len) => round((x, z) => { const u = -z / (len / 2); return Math.abs(u) < 1 && Math.abs(x) < (w / 2) * (u > 0.1 ? Math.cos(((u - 0.1) / 0.9) * Math.PI / 2) ** 0.75 : u < -0.7 ? Math.sqrt(1 - ((-u - 0.7) / 0.42) ** 2) : 1); });
export function mouldBoat(boat) { // its parts keep their own colours: a boat-paint present recolours the hull
  const B = DOCK_VIS.boat, [hull, trim, deck, , sail] = boat.children, h = B.h, rim = boatShape(B.w, B.len), tw = B.len * 0.4, th = B.mastH * 0.74;
  const set = (m, key, make) => { m.geometry.dispose(); m.geometry = mould(key, make); };
  set(hull, 'boat-hull', () => lumpy(pat(rim, [[0.01, h - 0.16], [0.6, h - 0.16], [0.9, h - 0.12], [0.98, h], [1.02, h * 0.86], [1.03, h * 0.6], [0.97, h * 0.3], [0.84, h * 0.08], [0.6, 0], [0.01, 0]], 64), 0.09, 1.5, 3));
  set(trim, 'boat-trim', () => lumpy(sausage(Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * TAU, r = rim(a); return [Math.cos(a) * r, h + 0.03, Math.sin(a) * r]; }), 0.15, 0.15, { seg: 70, round: 8, knobs: 0.12 }), 0.04, 2.5));
  set(deck, 'boat-deck', () => lumpy(pat(rim, [[0.01, h + 0.06], [0.5, h + 0.05], [0.93, h + 0.03], [0.95, h - 0.05]], 48), 0.04, 2));
  set(sail, 'boat-sail', () => lumpy(pat(round((x, z) => { const u = -(x - tw / 3) / tw, v = (-z + th / 3) / th; return u > 0 && v > 0 && u + v < 1; }), [[0.01, 0.17], [0.4, 0.15], [0.75, 0.1], [0.93, 0.05], [1, 0], [0.93, -0.05], [0.75, -0.1], [0.4, -0.15], [0.01, -0.17]], 60).rotateX(Math.PI / 2).translate(-tw / 3, th / 3, 0), 0.05, 1.5));
}
const planks = () => mould('planks', () => { // the walkway's planks as rolled logs
  const D = DOCK_VIS.planks, parts = [], n = 13;
  for (let i = 0; i < n; i++) { const z = D.from + ((i + 0.5) / n) * D.len; parts.push(roll([[-D.w / 2 - 0.05, D.lift - 0.1, z], [0, D.lift - 0.13, z], [D.w / 2 + 0.05, D.lift - 0.1, z]], 0.24, ['#e7a868', '#d08a52', '#f0c083'][i % 3], { seg: 8, round: 8 })); }
  for (const s of [-1, 1]) for (const k of [0.04, 0.5, 0.97]) { const z = D.from + k * D.len; parts.push(roll([[s * 1.45, -1.8, z], [s * 1.45, 0, z], [s * 1.45, 0.95, z]], 0.2, '#a8623f', { seg: 8 }), paint(ball(0.26, 1, 0.8, 1, 10, 7).translate(s * 1.45, 1.0, z), K.coral, { dark: 0 })); }
  return join(parts);
});
function dockOf(p) { // the sign is softened as it is
  const g = buildDock(p); mouldBoat(g.userData.boat);
  g.children[0].children[0].geometry = planks(); g.children[0].children[0].material = solid;
  return g;
}
export const HERE = ['dock'], parts = () => { planks(); mouldBoat(buildBoat()); };   // the dock's sign needs a page
export { roll, hoop, solid, fine, shiny };   // for the inside of the house (clayhouse.js, clayup.js)
const PAW = '#ee3b4a';
export const kinds = {
  treeOak: (p) => thing('apple', () => roundTree(3, T.apple), p.s * 0.68), treeFat: (p) => thing(p.fruit ? 'orange' : 'gum', () => roundTree(p.fruit ? 8 : 14, p.fruit ? T.orange : T.gum, { r: 1.4, trunk: 1.2, knobs: 7 }), p.s * 0.7),
  treeDefault: (p) => thing(p.fruit ? 'pear' : 'gum2', () => roundTree(p.fruit ? 5 : 11, p.fruit ? T.pear : T.gum, { r: 1.15, trunk: 1.7, squash: 1.12, knobs: 5 }), p.s * 0.74),
  treePine: (p) => thing('pine', pine, p.s * 0.62), treePalm: (p) => thing('palm', () => palm(false), p.s * 0.62), treePalmTall: (p) => thing('palmTall', () => palm(true), p.s * 0.66),
  rockLargeA: () => thing('rockA', () => rock(2, 1.55)), rockLargeC: () => thing('rockC', () => rock(5, 1.5)), rockTall: () => thing('rockTall', () => rock(7, 1.15, true)), rockSmall: () => thing('rockSmall', () => rock(9, 0.62)),
  bush: () => thing('bush', () => bush(4, 0.8), 1, fine), bushLarge: () => thing('bushLarge', () => bush(6, 1.1), 1, fine),
  flowerRed: () => thing('paw', flower('paw', PAW), 1.35, fine), flowerYellow: () => thing('puff', flower('puff', '#ffc92e'), 1.35, fine), flowerPurple: () => thing('daisyV', flower('daisy', '#b48cf0'), 1.45, fine),
  mushroom: () => thing('mushroom', mushroom, 1.25, shiny), grass: () => thing('tuft', tuft, 2.1, fine),
  house: () => thing('house', cottage), bed: (p) => thing('bed', () => bedFrame(p)), basket: () => thing('pot', pot), dock: dockOf,
};

// ---------------------------------------------------------------- the island itself
// keep(key, make): each painting, shape and planting list is taken from what the worker sent, or made on the spot
export function makeIsle({ data, edge, beach, keep = keeper() }) {
  const ways = (data.paths || []).map(({ to, w, bend = 0 }) => { const [a, b] = [to[0], to[to.length - 1]], pts = to.length > 2 ? to : [a, [(a[0] + b[0]) / 2 + (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend], b]; const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))); return { w, pts: c.getSpacedPoints(Math.ceil(c.getLength() / 0.5)) }; });
  // the house is a room standing on its lawn: how far outside its walls a spot is (nothing grows or swells inside)
  const R = data.shape.ROOM, offRoom = (x, z) => (R ? Math.hypot(Math.max(R.x0 - x, 0, x - R.x1), Math.max(R.z0 - z, 0, z - R.z1)) : 1e9);
  const toWay = (x, z) => (R ? offRoom(x, z) : ways.reduce((m, y) => Math.min(m, y.pts.reduce((k, p) => Math.min(k, Math.hypot(p.x - x, p.z - z)), 1e9) - y.w), 1e9));
  const spots = [...data.layout.filter((p) => p.act || p.solid).map((p) => [p.x, p.z, (p.r || 1) + (p.kind === 'house' ? 1 : 0)]), [data.shape.START.x, data.shape.START.z, 2.5], ...Object.values(data.presents || {}).map((p) => [p.x, p.z, p.r || 1])];
  const inland = (x, z) => edge(Math.atan2(z, x)) - beach - Math.hypot(x, z);
  const relief = (x, z) => { // low mounds, only where nobody has to stand
    const m = Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.19 - 0.6) + 0.5 * Math.sin(x * 0.12 - z * 0.31 + 2); if (m <= 0) return 0;
    let k = smooth(1.5, 6, inland(x, z)) * smooth(1.5, 6, offRoom(x, z)); if (k > 0) for (const [sx, sz, r] of spots) { k *= smooth(r + 0.8, r + 5, Math.hypot(x - sx, z - sz)); if (k < 0.01) return 0; }
    return m * k * 0.95;
  };

  const maps = []; let waves = null;
  function terrain() {
    const g = new THREE.Group(), N = 200, S = 100, px = 2048 / S;
    const map = texture(keep('ground', () => canvas(2048, 2048, (c) => {
      const q = seeded(31); c.scale(px, px); c.translate(S / 2, S / 2); c.fillStyle = '#86bf52'; c.fillRect(-S / 2, -S / 2, S, S); c.lineCap = c.lineJoin = 'round';
      for (let i = 0; i < 150; i++) { let x = (q() - 0.5) * 90, y = (q() - 0.5) * 90, a = q() * TAU; const bend = (q() - 0.5) * 0.16; c.globalAlpha = 0.3; c.strokeStyle = ['#6aab4a', '#a9cf5c', '#5c9f52', '#c2d968', '#7dbb4e'][i % 5]; c.lineWidth = 0.8 + q() * 2.6; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 16; k++) { x += Math.cos(a) * 1.3; y += Math.sin(a) * 1.3; a += bend + (q() - 0.5) * 0.3; c.lineTo(x, y); } c.stroke(); }
      const shade = (x, z, r, k) => { const s = c.createRadialGradient(x, z, 0, x, z, r); s.addColorStop(0, `rgba(24,58,40,${k})`); s.addColorStop(0.45, `rgba(24,58,40,${k * 0.75})`); s.addColorStop(1, 'rgba(24,58,40,0)'); c.globalAlpha = 1; c.fillStyle = s; c.fillRect(x - r, z - r, r * 2, r * 2); };
      const draw = (w, hex, a) => { c.globalAlpha = a; c.strokeStyle = hex; for (const y of ways) { c.lineWidth = (y.w + w) * 2; c.beginPath(); y.pts.forEach((p, i) => { const u = Math.sin(i * 0.9) * 0.1, v = Math.cos(i * 0.7) * 0.1; if (i) c.lineTo(p.x + u, p.z + v); else c.moveTo(p.x + u, p.z + v); }); c.stroke(); } };
      draw(0.32, '#4f8f45', 0.55); draw(0.08, C.path[1], 1); draw(-0.08, C.path[0], 1);
      for (const y of ways) for (const p of y.pts) for (let i = 0; i < 4; i++) { c.globalAlpha = 0.5; c.fillStyle = C.path[1 + (i % 2)]; c.beginPath(); c.ellipse(p.x + (q() - 0.5) * y.w * 1.6, p.z + (q() - 0.5) * y.w * 1.6, 0.05 + q() * 0.2, 0.04 + q() * 0.1, q() * 3, 0, TAU); c.fill(); }
      for (const p of data.layout) if (p.solid || p.kind === 'bed') shade(p.x, p.z, p.kind === 'house' ? 5.4 : p.kind === 'bed' ? 4.3 : (p.r || 1) * 2.3, p.kind.startsWith('tree') ? 0.42 : 0.36);
      if (R) { c.fillStyle = '#183a28'; c.globalAlpha = 0.07; for (let i = 0; i < 9; i++) { const o = 0.4 + i * 0.28; c.beginPath(); c.roundRect(R.x0 - o, R.z0 - o, R.x1 - R.x0 + o * 2, R.z1 - R.z0 + o * 2, o); c.fill(); } }
      c.globalAlpha = 1;
    })));
    // a round pat of clay: rings out to the edge, then rolled under
    const pat = (R, top, lift, rows, hex, uv) => {
      const pos = [], idx = [], t = []; const put = (a, r, y) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, y, z); t.push(x / S + 0.5, 0.5 - z / S); };
      const roll = 7, all = rows + roll; for (let j = 0; j <= all; j++) for (let i = 0; i < N; i++) { const a = (i / N) * TAU, r = R(a); if (j <= rows) { const k = Math.max(0.002, j / rows) * (r - 0.3); put(a, k, top + lift(Math.cos(a) * k, Math.sin(a) * k)); } else { const b = ((j - rows) / roll) * Math.PI * 0.72; put(a, r - 0.3 + Math.sin(b) * 0.36, top - 0.34 + Math.cos(b) * 0.34 - (j === all ? 0.7 : 0)); } }
      for (let j = 0; j < all; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); if (uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); q.computeVertexNormals(); return hex ? paint(q, hex, { dark: 0 }) : q;
    };
    const frill = (a) => Math.sin(a * 41 + Math.sin(a * 9) * 1.6) * 0.09 + Math.sin(a * 17) * 0.13;
    const lawn = new THREE.Mesh(keep('lawn', () => pat((a) => edge(a) - beach + frill(a), GRASS_Y, relief, 84, null, true)), stuff({ map, roughness: 0.62, envMapIntensity: 0.4 }, { grain: G, scale: 0.3, bump: 2.1, tone: 0.24, glow: 0.4 }));
    const sand = new THREE.Mesh(keep('sand', () => pat((a) => edge(a) + frill(a + 1) * 0.8, SAND_Y, (x, z) => 0.05 * Math.sin(x * 1.1 + Math.sin(z)) * smooth(0, 2, -inland(x, z)) - 0.05, 60, (x, y, z) => blend(blend(C.sand[0], C.sand[1], 0.5 + 0.5 * Math.sin(Math.hypot(x, z) * 1.6 + Math.sin(Math.atan2(z, x) * 7) * 1.4)), C.sand[2], y < 0.8 ? 0 : 0.35 * (0.5 + 0.5 * Math.sin(x * 0.7 - z * 0.9))))), clay({}, { scale: 0.3, bump: 2 }));
    lawn.receiveShadow = sand.receiveShadow = true; g.add(sand, lawn);

    // the sea runs round the island in marbled bands; white rolls of foam at the edge
    waves = texture(keep('waves', () => canvas(1024, 512, (c, w, h) => { const q = seeded(9); c.fillStyle = K.water[1]; c.fillRect(0, 0, w, h); c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const y = q() * h, a = 5 + q() * 15, p = q() * TAU, f = 1 + (i % 3), thin = i % 8 === 0; c.strokeStyle = thin ? '#eafcff' : [K.water[0], '#2b8ed0', '#3fa9d6', '#5cc4dc', '#1f6fc0'][i % 5]; c.globalAlpha = 0.85; c.lineWidth = thin ? 3 + q() * 4 : 10 + q() * 24; for (const o of [-h, 0, h]) { c.beginPath(); for (let x = -20; x <= w + 20; x += 16) c.lineTo(x, y + o + Math.sin((x / w) * TAU * f + p) * a + Math.sin((x / w) * TAU * 4 + p * 2) * a * 0.35); c.stroke(); } } })), true);
    const water = new THREE.Mesh(keep('water', () => {
    const pos = [], uv = [], idx = [], M = 160, rows = 26; for (let j = 0; j <= rows; j++) for (let i = 0; i <= M; i++) { const a = (i / M) * TAU, d = -2.5 + 150 * (j / rows) ** 2.1, r = edge(a) + d; pos.push(Math.cos(a) * r, 0.1 * Math.sin(a * 23 + j) * Math.min(1, j / 3), Math.sin(a) * r); uv.push((i / M) * 9, Math.log(1 + d / 14) * 0.95); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i; idx.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); w.setIndex(idx); w.computeVertexNormals(); return w;
    }), stuff({ map: waves, roughness: 0.28, envMapIntensity: 0.8 }, { grain: G, scale: 0.22, bump: 1.2, tone: 0.12, glow: 0.3 })); water.receiveShadow = true; g.add(water);
    const foam = new THREE.Group(), ring = (off, t, gaps, hex) => { const m = new THREE.Mesh(keep('foam' + off, () => { const parts = []; for (let k = 0; k < gaps; k++) { const a0 = (k / gaps) * TAU, span = (TAU / gaps) * (gaps > 1 ? 0.62 : 1), n = Math.ceil(span * 30); parts.push(paint(sausage(Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (i / n) * span, r = edge(a) + off + 0.35 * Math.sin(a * 19 + off); return [Math.cos(a) * r, 0.05, Math.sin(a) * r]; }), t, t, { seg: n * 2, round: 6, knobs: 0.5, seed: k + off }), hex, { dark: 0 })); } return join(parts); }), fine); m.receiveShadow = true; foam.add(m); };
    ring(0.75, 0.24, 1, '#ffffff'); ring(3.4, 0.17, 11, '#e6fbff'); ring(7.5, 0.14, 9, '#c4eef8'); g.add(foam);
    maps.push(map, waves); g.add(horizon());
    return { group: g, foam };
  }
  // far off to the north: small islands and banks of cloud, so the sea has an end
  function horizon() {
    const shape = () => { const parts = [], isle = (x, z, r, top, bits) => { parts.push(paint(slab(r * 1.25, r * 0.8, 0.9, 1.6, x, { rings: 4, n: 40 }).translate(x, 0, z), C.sand[0], { dark: 0 }), paint(lumpy(ball(r, 1.05, top, 0.62, 22, 12), 0.9, 0.35, x).translate(x, 0.6, z), (u, y) => blend('#4f9a52', '#c3d765', y / (r * top)), { dark: 0.3, rise: 2 })); bits.forEach(([a, h, hex]) => parts.push(paint(ball(h * 0.62, 1, 1.2, 1, 12, 9).translate(x + a * r, r * top * 0.75 + h * 0.8, z + 1), hex, { dark: 0.3, rise: h }))); };
    isle(-46, -86, 13, 0.36, [[-0.4, 3.4, K.pink], [0.1, 4.4, K.coral], [0.55, 2.8, K.mustard]]); isle(6, -104, 15, 0.42, [[-0.5, 3.6, T.gum[1]], [0, 5, T.pine[1]], [0.45, 3.8, T.gum[2]]]); isle(54, -88, 12, 0.3, [[-0.3, 3.4, '#8f6bb3'], [0.3, 4.2, K.teal]]);
    for (const [x, y, s] of [[-78, 7, 2.3], [-24, 9, 2.6], [32, 8, 2.4], [84, 7, 2.5]]) for (const [a, b, r] of [[0, 0, 4], [-4.6, -1, 2.9], [4.7, -0.8, 3.1], [2.4, 2, 2.6], [-2.2, 1.8, 2.4], [8, -1.6, 1.9]]) parts.push(paint(lumpy(ball(r * s, 1, 0.8, 0.5, 14, 9), 0.6, 0.4, a + x).translate(x + a * s, y + b * s, -128), '#fff1df', { dark: 0.12, rise: 6 }));
    return join(parts); };
    const m = new THREE.Mesh(keep('horizon', shape), clay({}, { scale: 0.1, bump: 1.4 })); m.material.fog = true; return m;
  }

  // ---------------------------------------------------------------- planting: drifts of one flower beside the paths, tufts, edging stones
  const PETALS = ['daisy', 'tulip', 'paw', 'puff'];
  const plan = () => {
    const q = seeded(77), free = (x, z, room) => inland(x, z) > 1.2 && offRoom(x, z) > room + 0.7 && !(R && Math.abs(x) < 2.4 && z > 0) && spots.every(([sx, sz, r]) => Math.hypot(sx - x, sz - z) > r + room), beds = [], items = { daisy: [], tulip: [], paw: [], puff: [] };
    const HUES = { daisy: [K.pink, '#fff4e6', '#ff8cc0'], tulip: [K.coral, '#ffb52e', '#f0559a'], paw: [PAW, '#ff7a3c', PAW], puff: ['#ffcf2e', '#ffe57a', '#c79bf2'] }, names = PETALS;
    for (let tries = 0; beds.length < 52 && tries < 3000; tries++) { const x = (q() - 0.5) * 90, z = (q() - 0.5) * 90, d = toWay(x, z); if (d < 1.1 || d > 5.5 || !free(x, z, 1.6) || beds.some(([a, b]) => Math.hypot(a - x, b - z) < 5)) continue; beds.push([x, z]); }
    beds.forEach(([x, z], b) => { const kind = names[b % 4], other = names[(b + 1) % 4], n = 9 + ((q() * 5) | 0); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 0.5 * Math.sqrt(i) * (0.95 + q() * 0.35), u = x + Math.cos(a) * r * 1.25, v = z + Math.sin(a) * r; if (toWay(u, v) < 0.3 || !free(u, v, 0.5)) continue; const k = i > n - 4 ? other : kind; items[k].push({ x: u, z: v, y: GRASS_Y + relief(u, v) - 0.03, s: 0.85 + q() * 0.4, yaw: (q() - 0.5) * 1.1, hex: HUES[k][(b + (i % 5 === 0 ? 1 : 0)) % 3], open: -1, seed: q() * 9 }); } });
    const tufts = []; for (let i = 0; tufts.length < 275 && i < 2800; i++) { const x = (q() - 0.5) * 92, z = (q() - 0.5) * 92; if (toWay(x, z) > 0.25 && free(x, z, 0.35)) tufts.push({ x, z, y: GRASS_Y + relief(x, z) - 0.02, s: 0.9 + q() * 0.8, yaw: q() * TAU, open: 0, seed: q() * 9 }); }
    const kerb = []; for (const y of ways) y.pts.forEach((p, i) => { if (i % 2 || !i) return; const o = y.pts[i - 1], dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) { const off = y.w + 0.28 + q() * 0.1, x = p.x - (dz / l) * off * s, z = p.z + (dx / l) * off * s; if (toWay(x, z) > 0.18 && free(x, z, 0.1) && q() < 0.8) kerb.push({ x, z, y: GRASS_Y + relief(x, z), s: 0.7 + q() * 0.75, yaw: q() * TAU, open: 0, seed: 0, hex: ['#efe0ef', '#c3b1dc', '#ffd8bd', '#a99acb'][(q() * 4) | 0] }); } });
    return { items, tufts, kerb };
  };
  function planting(scene) {
    const { items, tufts, kerb } = keep('plan', plan);
    const group = new THREE.Group(), swarms = [], add = (geo, mat, list, { cast = true, tint = false, still = false } = {}) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; if (tint) im.setColorAt(0, new THREE.Color('#fff')); group.add(im); swarms.push({ im, list, tint, still }); };
    for (const k of PETALS) { add(keep('stem-' + k, FLOWERS[k].stem), fine, items[k]); add(keep('head-' + k, FLOWERS[k].head), fine, items[k], { tint: true }); }
    add(keep('tufts', tuft), fine, tufts, { cast: false }); add(keep('kerb', () => paint(lumpy(ball(0.24, 1.1, 0.72, 0.9, 9, 6), 0.05, 5), '#ffffff', { dark: 0.3, rise: 0.2 })), fine, kerb, { cast: false, tint: true, still: true });
    scene.add(group);
    const col = new THREE.Color(), m = new THREE.Matrix4();
    // only what is near enough to be in the picture is drawn; a flower the cat passes opens and stays open, and leans away from it
    group.userData.step = (t, cat, tall) => { waves.offset.y = Math.floor(t * 10) * 0.0016; const back = tall ? 48 : 40, side = tall && !R ? 16 : 27, eye = R ? MID : cat, front = R ? 18 : 11; for (const s of swarms) { let n = 0; for (const p of s.list) { const ex = p.x - eye.x, ez = p.z - eye.z; if (ex < -side || ex > side || ez < -back || ez > front) continue; const dx = p.x - cat.x, dz = p.z - cat.z, d = Math.hypot(dx, dz); let k = 1, lean = 0; if (!s.still) { if (p.open < 0 && (R || d < 5.5)) p.open = t + d * 0.05; k = p.open < 0 ? 0.62 : mix(0.62, 1, spring((t - p.open) / 0.9)); lean = d < 1.5 ? (1 - d / 1.5) * 0.85 : 0; } place(p.x, p.y, p.z, { yaw: p.yaw, pitch: (lean * dz) / (d || 1), roll: (-lean * dx) / (d || 1) + (s.still ? 0 : Math.sin(t * 1.7 + p.seed) * 0.05), s: p.s * (0.8 + 0.2 * k), sy: p.s * k * (1 - lean * 0.25) }, m); s.im.setMatrixAt(n, m); if (s.tint) s.im.setColorAt(n, col.set(p.hex)); n++; } s.im.count = n; s.im.visible = n > 0; s.im.instanceMatrix.needsUpdate = true; if (s.tint) s.im.instanceColor.needsUpdate = true; } };
    return group;
  }
  // the ground's two painted pictures and every flower's shape are made anew for each visit, so they go with it
  const free = (group) => { for (const m of maps) { m.dispose(); if (m.image.close) m.image.close(); } group.traverse((o) => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); };
  return { relief, terrain, planting, free };
}
