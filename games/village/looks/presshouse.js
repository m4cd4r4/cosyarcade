// The press house of Stable Isle in paper and card (pressed.js is its island). Outside it is a giant flower press: two boards of
// corrugated card, twigs for screws, a stack of torn sheets between them. Inside it is a room folded out of card with a woven paper
// floor, standing on the open pages of a flower book.
// The things keep pressprops.js's userData (lid, nuts, stand), so pressgame.js works them without knowing which look it is.
// pressed.js and this file use each other, so nothing here may touch pressed.js before a kind is asked for.
import * as THREE from '../../../vendor/three.module.js';
import { stuff, canvas, texture, paint, join, ball, turned, sausage } from '../../../shared/looks/stuff.js';
import { plant, foxed, wash } from '../../../shared/looks/pressed-art.js';
import { TAU, seeded } from '../../../shared/looks/maths.js';
import { PRESS_VIS as V, stockShelf } from '../pressprops.js';
import { HOUSE_VIS } from '../houseprops.js';
import { PRESS } from '../islands/press.js';
import { buildBoat } from '../dock.js';
import { kinds as isle, once, leaf3, stick, twine, cardMat, card, twig, petalMat, leafMat, foldBoat, PAPER } from './pressed.js';

const flat = { dark: 0 }, soft = { dark: 0.16, rise: 0.5 };
const C = { cream: '#fdf3dc', kraft: '#c99a64', kraft2: '#dcb27c', flute: '#a87a48', white: '#fffaf0', wall: '#a9d2c6', side: '#f5d3a6', deep: '#5fa39a', coral: '#e2705c', teal: '#3b8a8c', butter: '#f6dd8e' };
const PETALS = ['#e0527c', '#f58fb0', '#f6b73c', '#8d79d6', '#5b98ee', '#ee7d54'], LEAVES = ['#5a8f4d', '#8fb35a', '#3f7f6a', '#c9a04e', '#7aa8a0'];
const box = (w, h, d, hex, x = 0, y = 0, z = 0, o = flat) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex, o);
const cut = (shape, depth, hex, curve = 12) => paint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: curve }), hex, flat);   // from z 0 forward
const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const arch = (r, h) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI); s.closePath(); return s; };
const group = (...parts) => { const g = new THREE.Group(); for (const [key, make, mat] of parts) g.add(new THREE.Mesh(once('ph-' + key, make), mat)); return g; };

// a sheet torn by hand, lying flat with its top at y 0
function torn(w, d, t, hex, seed, rag = 0.05) {
  const q = seeded(seed), pts = [], run = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.22); for (let i = 0; i < n; i++) { const k = i / n; pts.push([x0 + (x1 - x0) * k + (q() - 0.5) * rag * 2, y0 + (y1 - y0) * k + (q() - 0.5) * rag * 2]); } };
  run(-w / 2, -d / 2, w / 2, -d / 2); run(w / 2, -d / 2, w / 2, d / 2); run(w / 2, d / 2, -w / 2, d / 2); run(-w / 2, d / 2, -w / 2, -d / 2);
  return cut(poly(pts), t, hex, 1).rotateX(-Math.PI / 2).translate(0, -t, 0);
}
// corrugated card: smooth sheets with a row of little tubes between them, each layer's tubes across the last one's. Its top at y 0
function corrugated(w, d, t, layers, hex, step = 0.17) {
  const h = t / layers, skin = h * 0.2, r = (h - skin) / 2, parts = [box(w, skin, d, hex, 0, -skin / 2, 0)];
  for (let l = 0; l < layers; l++) {
    const y = -skin - l * h - r, along = l % 2 ? w : d, over = l % 2 ? d : w, n = Math.round(over / step);
    parts.push(box(w - 0.12, 2 * r, d - 0.12, C.flute, 0, y, 0), box(w, skin, d, hex, 0, -(l + 1) * h - skin / 2 + (l === layers - 1 ? skin : 0), 0));
    for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(r, r, along - 0.02, 7).rotateX(Math.PI / 2); if (l % 2) g.rotateY(Math.PI / 2); const k = ((i + 0.5) / n - 0.5) * over; parts.push(paint(g.translate(l % 2 ? 0 : k, y, l % 2 ? k : 0), C.kraft2, flat)); }
  }
  return join(parts);
}
// flowers laid as a wheel, face up: rings of [how many, start, length, half width, shape, colours, height]
const wheel = (rings) => join(rings.flatMap(([n, r, L, W, shape, hexes, y], j) => Array.from({ length: n }, (_, i) => { const a = ((i + (j % 2) * 0.5) / n) * TAU; return paint(leaf3(L, W, shape, { cup: 0.12, curl: 0.03, nu: 2, nv: 5 }).translate(0, y, r).rotateY(a), hexes[i % hexes.length], flat); })));
// a pressed plant fixed flat to something: h high, its foot at 0
const flatPlant = (name, h) => { const g = once('ph-flat', () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)), m = new THREE.Mesh(g, cardMat(name)), a = plant(name, 1024); m.scale.set((h * a.width) / a.height, h, 1); return m; };
// a gumnut with two leaves for wings: what the child sees turning as the board goes down
function nut(s = 1) {
  const wing = (k) => paint(leaf3(0.44, 0.13, 'leaf', { cup: 0.2, curl: 0.25, nu: 2, nv: 5 }).rotateZ(0.5 * k).translate(0, 0.24, 0.14).rotateY(k * Math.PI / 2), k > 0 ? '#6aa04f' : '#8fb35a', flat);
  return join(paint(turned([[0.001, 0], [0.2, 0], [0.27, 0.1], [0.27, 0.2], [0.19, 0.3], [0.21, 0.35], [0.14, 0.35], [0.12, 0.28], [0.001, 0.28]], 16), (x, y) => (y > 0.27 ? '#8a5a34' : '#c98a4e'), flat), wing(1), wing(-1)).scale(s, s, s);
}

// ---------------------------------------------------------------- outside: the house is a flower press
const H = V.house, TOP = H.base + H.stack + H.lid;
function boards() {
  const parts = [corrugated(H.w + 0.9, H.d + 0.9, H.base, 2, C.kraft).translate(0, H.base, 0), corrugated(H.w + 0.9, H.d + 0.9, H.lid, 2, C.kraft2).translate(0, TOP, 0), torn(H.w + 0.2, H.d + 0.2, 0.03, C.cream, 77, 0.07).translate(0, TOP + 0.03, 0)];
  for (const [x, z] of corners()) parts.push(nut(1.5).rotateY(x * z).translate(x, TOP, z), twine(x, TOP + H.screw - 0.22, z, 0.21), twine(x, TOP + H.screw - 0.14, z, 0.205), twine(x, H.base + 0.12, z, 0.23));
  return join(parts);
}
const corners = () => [-1, 1].flatMap((x) => [-1, 1].map((z) => [(x * (H.w + 0.35)) / 2, (z * (H.d + 0.35)) / 2]));
const screws = () => join(corners().map(([x, z], i) => stick([[x, 0, z], [x + 0.03, (TOP + H.screw) * 0.5, z], [x - 0.02, TOP + H.screw, z]], 0.17, i % 2 ? '#9a6d46' : '#a97b52', { seg: 10 })));
function sheets() {
  const q = seeded(31), hues = [C.cream, '#f7d3dc', '#fbe9b4', '#d3e6c6', '#cfe2f5', C.white], t = H.stack / H.sheets, parts = [];
  for (let i = 0; i < H.sheets; i++) parts.push(torn(H.w + (q() - 0.5) * 0.22, H.d + (q() - 0.5) * 0.22, t * 0.86, hues[i % 6], 50 + i, 0.045).rotateY((q() - 0.5) * 0.03).translate((q() - 0.5) * 0.08, H.base + (i + 0.95) * t, (q() - 0.5) * 0.06));
  // the way in: a folded frame, a round-topped door a little open, a button for a knob and a step
  const D = H.door, r = D.w / 2, h = D.h - r, z = H.d / 2;
  parts.push(cut(arch(r + 0.24, h), 0.32, C.white, 18).translate(0, 0, z - 0.04), cut(arch(r + 0.08, h), 0.02, '#7a5236', 18).translate(0, 0, z + 0.285), cut(arch(r, h), 0.08, C.teal, 18).translate(r, 0, 0).rotateY(-0.16).translate(-r, 0, z + 0.3));
  parts.push(torn(D.w + 0.7, 0.9, 0.09, C.kraft2, 9, 0.04).translate(0, 0.1, z + 0.75), paint(ball(0.1).translate(r - 0.24, 1.0, z + 0.5), C.butter, flat));
  return join(parts);
}
// What was pressed looks out at the edges of the stack, each between two sheets
function peeping(leaves) {
  const q = seeded(leaves ? 5 : 15), t = H.stack / H.sheets, parts = [], hexes = leaves ? LEAVES : PETALS;
  for (let i = 0; i < 46; i++) {
    const side = (i * 5) % 4, row = 1 + ((i * 7) % (H.sheets - 1)), y = H.base + row * t + 0.01, k = (q() - 0.5) * 0.92, L = leaves ? 0.5 + q() * 0.3 : 0.4 + q() * 0.14;
    const [x, z, yaw] = [[k * H.w, H.d / 2 - 0.12, 0], [H.w / 2 - 0.12, k * H.d, Math.PI / 2], [k * H.w, -H.d / 2 + 0.12, Math.PI], [-H.w / 2 + 0.12, k * H.d, -Math.PI / 2]][side];
    if (side === 0 && Math.abs(x) < H.door.w / 2 + 0.4) continue;
    parts.push(paint(leaf3(L, L * (leaves ? 0.24 : 0.4), leaves ? 'leaf' : 'shell', { cup: 0.15, curl: -0.12, nu: 2, nv: 5 }).rotateX(0.25).rotateY(yaw + (q() - 0.5) * 0.9).translate(x, y, z), hexes[(q() * hexes.length) | 0], flat));
  }
  return parts;
}
const lidLeaves = () => wheel([[16, 0.95, 0.95, 0.24, 'leaf', LEAVES, 0.05]]).translate(0, TOP, 0), lidPetals = () => wheel([[14, 0.5, 0.75, 0.24, 'shell', ['#f58fb0', '#e0527c'], 0.1], [12, 0.12, 0.62, 0.18, 'petal', ['#f6b73c', '#fbd56a'], 0.15]]).translate(0, TOP, 0);
const doorFlower = (x, y, z, s) => join(paint(wheel([[11, 0.08, 0.3, 0.09, 'petal', ['#fff6e6', '#ffe9c9'], 0]]), '#fff3dc', flat), paint(ball(0.11, 1, 0.5, 1, 12, 6), '#f2a91f', flat)).scale(s, s, s).rotateX(Math.PI / 2).translate(x, y, z);
export function pressHouse() {
  const g = group(['boards', boards, card], ['screws', screws, twig], ['sheets', sheets, card], ['leaves', () => join(...peeping(true), lidLeaves()), leafMat], ['petals', () => join(...peeping(false), lidPetals()), petalMat], ['daisy', () => join(doorFlower(-0.02, 1.5, H.d / 2 + 0.52, 1), paint(ball(0.3, 1, 0.4, 1, 16, 8).translate(0, TOP + 0.17, 0), '#b8641c', flat)), card]);
  for (const [name, x, h, y] of [['pink', -1.72, 2.0, 0.55], ['fern', 1.76, 2.1, 0.5]]) { const m = flatPlant(name, h); m.position.set(x, y, H.d / 2 + 0.17); g.add(m); }
  return g;
}

// ---------------------------------------------------------------- the room
const LINING = ['#cfe8d4', '#a9d0ee', '#f9df9a', '#fbd3c4', '#fbd9b8', '#cde6cf', '#bfe3ea', '#fbe7a6'];   // behind each thing on the shelf, so that it stands out
function weave(R) { // strips over and under each other
  const parts = [], up = 0.017, strip = (len, across, hex, y) => { const n = Math.round(len * 4), g = new THREE.PlaneGeometry(len, 0.95, n, 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y(p.getX(i) + len / 2)); g.computeVertexNormals(); return paint(across ? g.rotateY(-Math.PI / 2) : g, hex, flat); };
  const w = R.x1 - R.x0, d = R.z1 - R.z0, A = ['#f6e3bd', '#f1d8a8', '#f8ead0'], B = ['#e6c08c', '#dfb37c', '#ebcb9c'];
  for (let j = 0; j < d; j++) parts.push(strip(w, false, A[j % 3], (u) => up * Math.cos(Math.PI * (u - 0.5 + j))).translate(0, 0, R.z0 + j + 0.5));
  for (let i = 0; i < w; i++) parts.push(strip(d, true, B[(i * 2) % 3], (u) => -up * Math.cos(Math.PI * (u - 0.5 + i))).translate(R.x0 + i + 0.5, 0, 0));
  return parts;
}
// a wall seen from the front, foot at 0, torn along the top with the white of the paper showing; a scalloped border along its foot
function wall(len, h, hex, border, seed) {
  const q = seeded(seed), n = Math.round(len / 0.24), rag = Array.from({ length: n + 1 }, () => (q() - 0.5) * 0.1), top = (up) => poly([[-len / 2, 0], [len / 2, 0], ...rag.map((r, i) => [(0.5 - i / n) * len, h + r + up * (0.7 + Math.sin(i * 1.3) * 0.3)])]);
  const hem = new THREE.Shape(), m = Math.round(len / 0.62), s = len / m; hem.moveTo(-len / 2, 0); hem.lineTo(len / 2, 0); hem.lineTo(len / 2, 0.62); for (let i = m - 1; i >= 0; i--) hem.absarc(-len / 2 + (i + 0.5) * s, 0.62, s / 2, 0, Math.PI); hem.closePath();
  return [cut(top(0.1), 0.2, C.white, 1).translate(0, 0, -0.35), cut(top(0), 0.15, hex, 1).translate(0, 0, -0.15), cut(hem, 0.05, border, 6)];
}
const mount = (w, h, x, y, z) => [box(w + 0.16, h + 0.16, 0.05, C.kraft, x, y, z), torn(w, h, 0.03, C.white, Math.round(x * 9 + w * 31), 0.03).rotateX(Math.PI / 2).translate(x, y, z + 0.06)];
const tape = (x, y, z, a, hex) => box(0.62, 0.2, 0.02, hex, 0, 0, 0).rotateZ(a).translate(x, y, z);
function shell(R) {
  const w = R.x1 - R.x0, d = R.z1 - R.z0, h = V.walls.h, t = V.walls.t, S = V.shelf, parts = [corrugated(w + t * 2, d + t * 2.4, 0.3, 2, C.kraft2, 0.24).translate(0, -0.03, 0), ...weave(R)];
  parts.push(...wall(w + 0.1, h, C.wall, C.deep, 3).map((g) => g.translate(0, 0, R.z0)));
  for (const s of [-1, 1]) parts.push(...wall(d, h, C.side, C.coral, 7 + s).map((g) => g.rotateY(-s * Math.PI / 2).translate((s * w) / 2, 0, 0)));
  // the pigeon holes: little card boxes glued side by side, each lined with its own paper
  for (const s of [-1, 1]) for (const [i, k] of [[0, 0], [1, 0], [2, 1], [3, 1]]) {
    const x = s * (S.x + (i % 2) * S.gap), y = S.y + k * S.rise, W = S.gap, T = S.rise, z = R.z0 + 0.33; parts.push(box(W - 0.02, T - 0.02, 0.05, LINING[(s < 0 ? 0 : 4) + i], x, y, R.z0 + 0.08));
    for (const e of [-1, 1]) parts.push(box(0.07, T, 0.62, C.kraft, x + (e * (W - 0.07)) / 2, y, z), box(W, 0.07, 0.62, C.kraft2, x, y + (e * (T - 0.07)) / 2, z), box(0.075, T, 0.02, C.white, x + (e * (W - 0.07)) / 2, y, z + 0.32), box(W, 0.075, 0.02, C.white, x, y + (e * (T - 0.07)) / 2, z + 0.32));
  }
  for (const x of [-6.9, 6.9]) parts.push(...mount(2.7, 2.9, x, 2.85, R.z0 + 0.04), tape(x - 1.1, 4.25, R.z0 + 0.14, 0.6, '#f58fb0'), tape(x + 1.1, 4.25, R.z0 + 0.14, -0.6, C.butter));
  for (const s of [-1, 1]) for (const z of [-2.5, 1.6]) parts.push(...[...mount(2.6, 2.9, z, 2.65, 0.04), tape(z, 4.12, 0.14, 0.08, s * z > 0 ? '#8ec9e6' : '#b9a3e8')].map((g) => g.rotateY(-s * Math.PI / 2).translate((s * w) / 2, 0, 0)));
  // low along the front, with a gap for the way out
  const gap = HOUSE_VIS.door.w / 2 + 0.25, L = w / 2 + t - gap; for (const s of [-1, 1]) parts.push(corrugated(L, 0.5, 0.36, 2, C.kraft2).translate(s * (gap + L / 2), 0.36, R.z1 + 0.22));
  return join(parts);
}
function sprigs(R) { // twigs on the low front edge, and one over the back wall
  const gap = HOUSE_VIS.door.w / 2 + 0.3, e = R.x1 + 0.3, out = []; for (const s of [-1, 1]) out.push(stick([[s * gap, 0.44, R.z1 + 0.22], [s * (gap + e) / 2, 0.48, R.z1 + 0.26], [s * e, 0.43, R.z1 + 0.2]], 0.13, '#b98a5c', { seg: 16 })); return join(out);
}
const sun = (list) => () => wheel(list).rotateX(Math.PI / 2).translate(0, 3.98, PRESS.shape.ROOM.z0 + 0.1);
export function pressShell() {
  const R = PRESS.shape.ROOM, g = group(['shell', () => shell(R), card], ['sprigs', () => sprigs(R), twig], ['sun-leaves', sun([[14, 0.36, 0.44, 0.12, 'leaf', LEAVES, 0]]), leafMat], ['sun-petals', sun([[12, 0.12, 0.46, 0.13, 'shell', ['#f58fb0', '#e0527c'], 0.05], [10, 0.02, 0.3, 0.08, 'petal', ['#fbd56a', '#f6b73c'], 0.09]]), petalMat]);
  const hang = (name, h, x, y, z, yaw) => { const m = flatPlant(name, h); m.position.set(x, y, z); m.rotation.y = yaw; g.add(m); }, e = R.x1 - 0.13;
  hang('flowering', 2.55, -6.9, 1.55, R.z0 + 0.14, 0); hang('wattle', 2.55, 6.9, 1.55, R.z0 + 0.14, 0);
  hang('silver', 2.5, -e, 1.38, 2.5 - 5, Math.PI / 2); hang('paw', 2.5, -e, 1.38, 1.6, Math.PI / 2); hang('banksia', 2.5, e, 1.38, -2.5, -Math.PI / 2); hang('blue', 2.2, e, 1.45, 1.6, -Math.PI / 2);
  return stockShelf(g);
}
function exitDoor() {
  const D = HOUSE_VIS.door, r = D.w / 2, h = D.h - r, frame = arch(r + 0.24, h), hole = new THREE.Path(); hole.moveTo(-r, 0); hole.lineTo(-r, h); hole.absarc(0, h, r, Math.PI, 0, true); hole.lineTo(r, 0); hole.closePath(); frame.holes.push(hole);
  return join(cut(frame, 0.3, C.white, 20).translate(0, 0, -0.15), cut(frame, 0.03, C.coral, 20).translate(0, 0, 0.15).scale(1, 0.985, 1), cut(arch(r - 0.06, h - 0.04), 0.1, C.teal, 18).translate(r - 0.06, 0, 0).rotateY(-1.15).translate(-r + 0.06, 0.02, 0), doorFlower(0, 0, 0, 1).translate(r * 0.9, 1.5, 0.12).rotateY(-1.15).translate(-r + 0.06, 0, 0));
}
const doorMat = () => paint(leaf3(2.0, 0.62, 'leaf', { cup: 0.05, curl: 0, nu: 4, nv: 10 }).rotateY(Math.PI / 2).translate(-1.0, 0.035, -0.85), '#7fa851', flat);

// ---------------------------------------------------------------- the press, and what the paper hangs on
const B = V.board, S = V.screw, bed = PRESS.press.bed;
const under = () => join(corrugated(B.w, B.d, 0.28, 2, C.kraft).translate(0, bed - 0.03, 0), torn(B.w - 0.5, B.d - 0.4, 0.03, C.white, 4, 0.04).translate(0, bed, 0), ...[C.cream, '#f7d3dc', '#d3e6c6', '#fbe9b4', '#cfe2f5'].map((hex, i) => torn(B.w * 0.8 + Math.sin(i * 4) * 0.08, B.d * 0.76, 0.074, hex, 90 + i, 0.03).translate(0, 0.08 + i * 0.083, 0)));
const posts = () => join([-1, 1].flatMap((x) => [-1, 1].map((z) => stick([[x * S.x, 0, z * S.z], [x * S.x + 0.02, S.h / 2, z * S.z], [x * S.x, S.h, z * S.z]], S.r, '#a97b52', { seg: 10 }))));
const top = () => join(corrugated(B.w, B.d, B.t, 2, C.kraft2), torn(B.w - 0.75, B.d - 0.55, 0.015, C.cream, 12, 0.04).translate(0, 0.012, 0));
const topLeaves = () => wheel([[14, 0.42, 0.42, 0.1, 'leaf', LEAVES, 0.02]]), topPetals = () => wheel([[12, 0.12, 0.42, 0.11, 'shell', ['#f58fb0', '#e0527c'], 0.03], [9, 0.01, 0.24, 0.07, 'petal', ['#fbd56a'], 0.045]]);
export function flowerPress() {
  const g = group(['under', under, card], ['posts', posts, twig]), lid = group(['top', top, card], ['top-leaves', topLeaves, leafMat], ['top-petals', topPetals, petalMat]), nuts = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const n = group(['nut', nut, card]); n.position.set(x * S.x, 0, z * S.z); lid.add(n); nuts.push(n); }
  g.add(lid); lid.position.y = PRESS.press.open; g.userData.lid = lid; g.userData.nuts = nuts; return g;
}
function table() { // a doily on a roll of card
  const T = V.table, n = 18, lace = new THREE.Shape(); for (let i = 0; i <= n * 6; i++) { const a = (i / (n * 6)) * TAU, r = T.r * (0.94 + 0.06 * Math.abs(Math.sin((a * n) / 2))); lace.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, p = new THREE.Path(); p.absarc(Math.cos(a) * T.r * 0.86, Math.sin(a) * T.r * 0.86, 0.045, 0, TAU, true); lace.holes.push(p); }
  const disc = (r, y, t, hex) => paint(new THREE.CylinderGeometry(r, r, t, 36).translate(0, y, 0), hex, flat);
  return join(cut(lace, 0.02, C.white, 6).rotateX(-Math.PI / 2).translate(0, T.h - 0.02, 0), disc(T.r * 0.8, T.h - 0.07, 0.1, C.coral), paint(new THREE.CylinderGeometry(0.26, 0.26, T.h - 0.1, 20).translate(0, (T.h - 0.1) / 2, 0), (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + y * 1.1) * 6) % 2 ? C.butter : C.cream), flat), disc(0.62, 0.05, 0.1, C.kraft), twine(0, 0.18, 0, 0.27), twine(0, 0.55, 0, 0.27));
}
export function pressModel() { const g = group(['table', table, card]); g.userData.stand = V.table.h; return g; }

export const kinds = { pressShell, exitDoor: () => group(['exit', exitDoor, card], ['mat', doorMat, leafMat]), flowerPress, pressModel };
// The boat and the stable of this island, small. The horse is the child's own, so it stays as pressgame.js makes it.
export const models = { sail: () => { const b = buildBoat(); foldBoat(b); return b; }, walls: () => isle.stable() };

// ---------------------------------------------------------------- where it stands: an open book with plants pressed in it, on sheets of blue
const PAGE = { w: 60, d: 42, y: 1.2, px: 34 };
function pages() {
  const P = PAGE, R = PRESS.shape.ROOM;
  return canvas(P.w * P.px, P.d * P.px, (c) => {
    const q = seeded(71); c.scale(P.px, P.px); foxed(c, q, P.w, P.d, 1); c.translate(P.w / 2, P.d / 2);
    for (const [x, z, rx, rz, hex] of [[-19, -8, 9, 7, '#8fb35a'], [18, -10, 9, 6, '#f0b8a0'], [-18, 11, 8, 6, '#f2cf7a'], [19, 9, 8, 7, '#8ec4cf'], [0, -15, 10, 4, '#c9b6e0'], [2, 14, 12, 4, '#b9cc6c']]) wash(c, q, x, z, rx, rz, hex, 0.035, 14);
    const gutter = c.createLinearGradient(-2.4, 0, 2.4, 0); [[0, 0], [0.42, 0.16], [0.5, 0.5], [0.58, 0.16], [1, 0]].forEach(([k, a]) => gutter.addColorStop(k, `rgba(110,74,34,${a})`)); c.fillStyle = gutter; c.fillRect(-2.4, -P.d / 2, 4.8, P.d);
    c.globalCompositeOperation = 'multiply';
    const lay = (name, x, z, a, h) => { const p = plant(name, 1024), w = (h * p.width) / p.height; c.save(); c.translate(x, z); c.rotate(a); c.globalAlpha = 0.16; c.drawImage(p, -w / 2 + 0.16, -h / 2 + 0.2, w, h); c.globalAlpha = 0.95; c.drawImage(p, -w / 2, -h / 2, w, h); c.restore(); };
    for (const [name, x, z, a, h] of [['fern', -14.4, -9.4, -0.5, 9], ['flowering', -22, -2, -0.35, 9], ['wattle', -14.6, 5.4, -0.12, 8], ['silver', 14.6, -8.6, 0.4, 9], ['banksia', 22.5, -1, 0.3, 8.5], ['paw', 13.8, 5.2, 0.2, 7.6], ['pink', -6.5, -12.4, 0.12, 7], ['blue', 7, -12.4, -0.1, 6.6], ['grass', -8, 10.6, 1.2, 5.4], ['white', 9, 10.8, -1.3, 5.6], ['fern', 22, 12, 2.3, 8], ['blue', -22, 12.5, -2.2, 6.5]]) lay(name, x, z, a, h);
    // the room's own shade, soft along its foot
    const X = R.x1 + 0.7, Z = R.z1 + 0.7; c.filter = 'blur(14px)'; c.globalAlpha = 0.34; c.fillStyle = '#7a5630'; c.fillRect(-X, -Z, X * 2, Z * 2); c.filter = 'none';
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  });
}
const STANDING = [['treePalm', -12.6, -9.6, 0.86, 0.3], ['treePalmTall', -5.4, -10.4, 0.92, -0.2], ['treePalm', 5.2, -10.6, 0.9, 0.1], ['treePalmTall', 12.8, -9.4, 0.84, -0.3], ['flowerRed', -12.4, 4.6, 1.1, 0.2], ['flowerPurple', 12.2, 5.4, 1.15, 0], ['grass', -11.8, 7.4, 0.95, 0.5], ['flowerYellow', 12.9, 1.6, 1.1, 0.4], ['grass', 11.6, 8.2, 0.9, 0]];
export function makeIsle() {
  const maps = [];
  function terrain() {
    const P = PAGE, g = new THREE.Group(), add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = cast; g.add(m); return m; };
    const map = texture(once('ph-pages', pages)); maps.push(map);
    add(new THREE.PlaneGeometry(P.w, P.d).rotateX(-Math.PI / 2).translate(0, P.y, 0), stuff({ map, roughness: 0.9, envMapIntensity: 0.25 }, { grain: PAPER, scale: 0.4, bump: 1.1, tone: 0.13, glow: 0.2 }), false);
    // the pages under these, a cover, a ribbon to mark the place, and the blue sheets all round
    const pile = [[0.0, C.white, -0.02], [0.3, '#f3e6c8', -0.16], [0.55, C.white, -0.3], [0.8, '#efdfbb', -0.44], [1.8, '#a8503f', -0.6]].map(([o, hex, y], i) => torn(P.w + o, P.d + o * 0.8, i === 4 ? 0.3 : 0.12, hex, 60 + i, i === 4 ? 0.01 : 0.05).translate(0, P.y + y, 0)); add(join(pile), card);
    add(paint(sausage([[1.2, P.y + 0.03, 4], [1.6, P.y + 0.03, 13], [0.7, P.y + 0.03, 18], [1.3, P.y + 0.02, 21], [1.6, P.y - 0.5, 22.4]], 0.32, 0.32, { seg: 40, round: 8 }).scale(1, 0.08, 1).translate(0, P.y * 0.92, 0), C.coral, flat), card);
    add(join([[78, 58, '#cfe6f7', 0.3, 1], [98, 76, '#9ccbee', 0.12, 2], [330, 300, '#6fb2ea', -0.06, 3]].map(([w, d, hex, y, s]) => torn(w, d, 0.1, hex, s, s === 3 ? 0 : 0.4).translate(0, y, 0))), card, false);
    return { group: g, foam: new THREE.Group() };
  }
  function planting(scene) { // a few of the plants have stood up, as they do outside
    const all = new THREE.Group(), y = PAGE.y; STANDING.forEach(([kind, x, z, s, a]) => { const g = isle[kind]({ x, z, a: 0 }); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = a; g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); all.add(g); });
    all.userData.step = (t) => all.children.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.012; }); scene.add(all); return all;
  }
  return { relief: () => 0, terrain, planting, free: () => { for (const m of maps) m.dispose(); } };
}
export { SKIN, LIGHT } from './pressed.js';
