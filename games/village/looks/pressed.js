// Stable Isle out of a flower press: a torn cream page washed with green, lying on more sheets in a sea of blue petals. The trees
// are giant pressed plants standing up on card feet; the small ones lie flat on the page until the cat comes near, then fold up.
//   SKIN, LIGHT        what every small thing drawn elsewhere wears (dress.js), and the island's air and sun
//   kinds[kind](p)     the big things of the island, made here in place of the pack models and stableprops.js
//   store, HERE, parts what the worker sends ahead (maker.js): shapes and plant paintings, the kinds only the game can make, the dock's
//   makeIsle           the page, the petals, the planting. The ground is flat (relief 0): a page is
import * as THREE from '../../../vendor/three.module.js';
import { stuff, canvas, texture, paperGrain, barkGrain, lumpy, paint, blend, join, ball, sausage, pat, place } from '../../../shared/looks/stuff.js';
import { SHAPE, blade, plant, petalSkin, leafSkin, ringSkin, wheels, wash, foxed, windowLeaves } from '../../../shared/looks/pressed-art.js';
import { TAU, mix, clamp, smooth, spring, seeded } from '../../../shared/looks/maths.js';
import { buildDock, buildBoat, DOCK_VIS } from '../dock.js';
import { STABLE_VIS, buildTrailLog, buildOldLog } from '../stableprops.js';
import { trailPath } from '../ridesim.js';
import { horseSkins, takeHorse } from '../horse-model.js';
import { waterReady } from '../../../shared/watercolour.js';
import { keeper } from './kit.js';
import { pressHouse } from './presshouse.js';                // it builds with this file, so it is used only inside kinds

const PAPER = paperGrain(), BARK = barkGrain();
export const SKIN = { grain: PAPER, scale: 0.7, bump: 0.9, tone: 0.14, glow: 0.3, fuzz: 0.12, rough: 0.85, env: 0.3, rimEnv: 0.35, soft: false, water: true };
export const LIGHT = { air: '#efe6cc', fog: [58, 150], sun: '#ffedd2', sky: '#fff3dd', ground: '#c9b48e' };
const GRASS_Y = 1.2, SAND_Y = 1.0;

// ---------------------------------------------------------------- what it is made of
const card = stuff({ vertexColors: true, roughness: 0.88, envMapIntensity: 0.3 }, { grain: PAPER, scale: 0.5, bump: 1.1, tone: 0.16, glow: 0.28 });
const twig = stuff({ vertexColors: true, roughness: 0.8, envMapIntensity: 0.3 }, { grain: BARK, scale: 0.9, bump: 2.4, tone: 0.34, glow: 0.2 });
const skinned = (art, o = {}) => stuff({ map: texture(art), vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.3, ...o }, { grain: PAPER, scale: 0.6, bump: 0.7, tone: 0.12, glow: 0.45, through: 0.5 });
const petalMat = skinned(petalSkin()), leafMat = skinned(leafSkin());
// one real leaf or petal: lies flat with its foot at 0, points along +z, L long, W half as wide as it gets
function leaf3(L, W, shape = 'leaf', { cup = 0.3, curl = 0.12, nu = 4, nv = 6, tip = 1 } = {}) { // tip over 1: more points near the end, for a round one
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = 1 - (1 - j / nv) ** tip, u = i / nu, k = u * 2 - 1, w = Math.max(0.03, SHAPE[shape](v)) * W; pos.push(k * w, cup * w * k * k + curl * L * v * v, v * L); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const flat = { dark: 0 };

// ---------------------------------------------------------------- standing cards
export const store = new Map(), once = (key, make) => { if (!store.has(key)) store.set(key, make()); return store.get(key); };
const pair = (a, b, make) => { if (!store.has(a) || !store.has(b)) { const [x, y] = make(); store.set(a, x); store.set(b, y); } return [store.get(a), store.get(b)]; };
const art = (name) => once('art-' + name, () => plant(name, 1024));
const cardMats = new Map();
function cardMat(name) { // a painted plant, cut out round its edge
  if (!cardMats.has(name)) cardMats.set(name, stuff({ map: texture(art(name)), alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.25 }, { grain: PAPER, scale: 0.5, bump: 0.6, tone: 0.1, glow: 0.35, through: 0.6 }));
  return cardMats.get(name);
}
const wide = (name) => art(name).width / 1024;
function sheet(name, H, { bow = 0.1, nx = 6, ny = 6, lean = 0.05 } = {}) { // foot at 0, a little bowed, as pressed paper is
  const w = H * wide(name), g = new THREE.PlaneGeometry(w, H, nx, ny).translate(0, H / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / H; p.setZ(i, -bow * H * (4 * x * x) * 0.5 - lean * H * y * y); }
  g.computeVertexNormals(); return g;
}
const group = (...parts) => { const g = new THREE.Group(); for (const [key, make, mat, set] of parts) { const m = new THREE.Mesh(once(key, make), mat); if (set) set(m); g.add(m); } return g; };
// the card foot a tree stands in: two half rounds slotted across each other
function foot() {
  const half = (r, h) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.quadraticCurveTo(r * 0.8, h, 0.16, h); s.lineTo(-0.16, h); s.quadraticCurveTo(-r * 0.8, h, -r, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.045); };
  const bits = [paint(half(1.0, 0.72).rotateY(0.5), '#d9b27c', { dark: 0.2, rise: 0.4 }), paint(half(0.85, 0.66).rotateY(-0.95), '#c79c64', { dark: 0.2, rise: 0.4 })];
  return join(bits.map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
}
function tree(name, H, p, extra = []) {
  const all = new THREE.Group(), g = group([`t-${name}`, () => sheet(name, 1, { bow: 0.13 }), cardMat(name), (m) => m.scale.setScalar(H)], ...extra.map(([other, k, yaw, x, z]) => [`t-${other}`, () => sheet(other, 1, { bow: 0.13 }), cardMat(other), (m) => { m.scale.setScalar(H * k); m.rotation.y = yaw; m.position.set(x, 0, z); }]), ['foot', foot, card]);
  g.rotation.y = -(p.a || 0) + 0.12; all.add(g); return all;     // the layout's turn is undone: a card is made to be seen from the south
}
const TREES = {
  treePalm: (p) => (p.x < 0 ? tree('fern', 6.6, p, [['fern', 0.74, 0.75, 0.3, -0.3], ['fern', 0.62, -0.85, -0.35, -0.2]]) : tree('flowering', 6.6, p, [['flowering', 0.72, 0.95, 0.2, -0.35]])),
  treePalmTall: (p) => (p.x < 0 ? tree('wattle', 6.8, p, [['wattle', 0.7, 0.95, 0.2, -0.35]]) : tree('silver', 7.2, p, [['silver', 0.72, -0.95, -0.2, -0.35]])),
  treePine: (p) => (p.x < 0 ? tree('banksia', 6.4, p, [['banksia', 0.66, 0.95, 0.6, -0.4]]) : tree('fern', 7.2, p, [['fern', 0.7, 0.8, 0.3, -0.3], ['fern', 0.6, -0.8, -0.35, -0.2]])),
};
const clump = (name, H, second = 0.8) => (p) => { const all = new THREE.Group(), g = group([`c-${name}`, () => sheet(name, 1, { nx: 3, ny: 4 }), cardMat(name), (m) => { m.scale.setScalar(H); m.position.z = -0.12; }], [`c-${name}`, null, cardMat(name), (m) => { m.scale.setScalar(H * second); m.rotation.y = 0.9; m.position.set(0.25, 0, -0.3); }]); g.rotation.y = -(p.a || 0); all.add(g); return all; };

// ---------------------------------------------------------------- twigs, crumpled paper
const stick = (pts, r, hex = '#a57a52', o = {}) => paint(lumpy(sausage(pts, r, r * 0.86, { seg: 8, round: 7, knobs: 0.22, seed: Math.round(pts[0][0] * 7 + pts[0][2] * 13), ...o }), r * 0.25, 3, pts[0][0]), (x, y, z) => blend(hex, '#6b4a32', 0.32 + 0.32 * Math.sin(y * 6 + x * 3 + z * 2)), { dark: 0.15, rise: 0.3 });
const twine = (x, y, z, r, hex = '#efe0bb') => paint(new THREE.TorusGeometry(r, 0.035, 5, 12).rotateX(Math.PI / 2).translate(x, y, z), hex, flat);
function crumple(seed, r, squash) { // a ball of paper: flat facets, sharp creases
  const q = seeded(seed), g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, v = new THREE.Vector3(), push = new Map();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const key = v.toArray().map((n) => n.toFixed(2)).join(); if (!push.has(key)) push.set(key, 0.78 + q() * 0.3); const k = push.get(key) * (1 + 0.16 * Math.sin(v.x * 2.2 / r + seed) * Math.cos(v.z * 1.9 / r)); p.setXYZ(i, v.x * k * 1.1, Math.max(-0.1, (v.y * k + r * 0.55) * squash), v.z * k); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.computeVertexNormals();
  return paint(g, (x, y) => blend('#c9b9c9', '#f6ecdf', 0.25 + (y / r) * 0.55), { dark: 0.3, rise: r * 0.6 });
}

// ---------------------------------------------------------------- the stable: card walls under red petals, a roof of gum leaves
function barnWalls() {
  const B = STABLE_VIS.barn, side = (B.w - B.doorW) / 2, box = (w, h, d, hex, x, y, z) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex, { dark: 0.15, rise: 0.8 }), z = B.d / 2, parts = [];
  parts.push(box(B.w, B.h, 0.16, '#d9503c', 0, B.h / 2, -z + 0.08), box(B.w - 0.4, 0.1, B.d - 0.4, '#f0cf6a', 0, 0.05, 0), box(B.w - 0.4, B.h - 0.1, 0.1, '#4a2b22', 0, B.h / 2, -z + 0.25));
  for (const s of [-1, 1]) parts.push(box(0.16, B.h, B.d, '#c94634', s * (B.w / 2 - 0.08), B.h / 2, 0), box(side, B.h, 0.16, '#c94634', s * (B.doorW / 2 + side / 2), B.h / 2, z - 0.08));
  parts.push(box(B.doorW, B.h - B.doorH, 0.16, '#c94634', 0, (B.doorH + B.h) / 2, z - 0.08));
  for (const s of [-1, 1]) { const gable = new THREE.Shape([new THREE.Vector2(-B.w / 2, 0), new THREE.Vector2(B.w / 2, 0), new THREE.Vector2(0, B.roofH * 0.93)]); parts.push(paint(new THREE.ExtrudeGeometry(gable, { depth: 0.12, bevelEnabled: false }).translate(0, B.h, s * (z - 0.06) - 0.06), '#f7ead0', flat)); }
  for (const s of [-1, 1]) { const L = Math.hypot(B.w / 2 + B.over, B.roofH), a = Math.atan2(B.roofH, B.w / 2 + B.over); parts.push(paint(new THREE.BoxGeometry(L + 0.1, 0.12, B.d + B.over * 2).rotateZ(-s * a).translate(s * (B.w / 2 + B.over) / 2, B.h + B.roofH / 2 + 0.03, 0), '#8f6a45', flat)); }
  return join(parts.map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
}
function barnTwigs() {
  const B = STABLE_VIS.barn, z = B.d / 2 + 0.06, w = B.doorW / 2 + 0.1, parts = [stick([[-w, 0, z], [-w - 0.02, 1.2, z], [-w, B.doorH + 0.1, z]], 0.13, '#efe0c4'), stick([[w, 0, z], [w + 0.02, 1.2, z], [w, B.doorH + 0.1, z]], 0.13, '#efe0c4'), stick([[-w - 0.25, B.doorH + 0.12, z + 0.04], [0, B.doorH + 0.16, z + 0.05], [w + 0.25, B.doorH + 0.12, z + 0.04]], 0.14, '#efe0c4')];
  const x = B.w / 2 + B.over + 0.05, f = B.d / 2 + B.over + 0.03; for (const s of [-1, 1]) parts.push(stick([[s * x, B.h - 0.05, f], [s * x * 0.5, B.h + B.roofH * 0.5, f], [-s * 0.18, B.h + B.roofH + 0.14, f]], 0.13, '#b98a5c'));
  for (const s of [-1, 1]) parts.push(stick([[s * (B.w / 2 + 0.02), 0, z - 0.04], [s * (B.w / 2 + 0.02), B.h * 0.5, z - 0.03], [s * (B.w / 2 + 0.02), B.h, z - 0.04]], 0.12, '#b98a5c'));
  return join(parts);
}
function barnPetals() {
  const B = STABLE_VIS.barn, q = seeded(12), one = leaf3(0.62, 0.25, 'petal', { cup: 0.35, curl: 0.16, nu: 3, nv: 4 }).rotateX(Math.PI / 2), parts = [], hue = () => blend(blend('#c22b30', '#f0563f', q()), '#ff9a7a', q() * 0.35);
  const rows = 8, wall = (n, x0, w, y0, h, put) => { const m = Math.round(h / (B.h / rows)); for (let r = 0; r < m; r++) for (let i = 0; i <= n; i++) { const x = x0 + ((i + (r % 2) * 0.5) / n) * w; if (x > x0 + w + 0.02) continue; parts.push(put(paint(one.clone().rotateZ((q() - 0.5) * 0.2), hue(), flat), x, y0 + ((r + 1) / m) * h + 0.06, 0.02 + r * 0.012)); } };
  const side = (B.w - B.doorW) / 2, z = B.d / 2;
  for (const s of [-1, 1]) wall(5, s > 0 ? B.doorW / 2 + 0.15 : -B.w / 2, side - 0.15, 0.1, B.h - 0.1, (g, x, y, o) => g.translate(x, y, z + o));
  for (const s of [-1, 1]) wall(12, -z, B.d, 0.1, B.h - 0.1, (g, x, y, o) => g.rotateY(s * Math.PI / 2).translate(s * (B.w / 2 + o), y, x));
  return join(parts);
}
function barnLeaves() { // from the eaves up, each row over the last
  const B = STABLE_VIS.barn, q = seeded(19), X = B.w / 2 + B.over, L = Math.hypot(X, B.roofH), a = Math.atan2(B.roofH, X), one = leaf3(1.05, 0.33, 'leaf', { cup: 0.25, curl: 0.05, nu: 2, nv: 5 }), parts = [], deep = B.d + B.over * 2, hue = () => blend(blend('#a9713a', '#d9a950', q()), pickOf(q, ['#7f9a55', '#c4623a', '#e8c878']), q() * 0.6);
  for (const s of [-1, 1]) for (let r = 0; r < 6; r++) for (let i = 0; i <= 11; i++) { const d = L * (1 - (r + 1.05) / 6.05), z = ((i + (r % 2) * 0.5) / 11.5 - 0.5) * deep; parts.push(paint(one.clone().rotateY((q() - 0.5) * 0.25).rotateX(0.07).rotateY(s * Math.PI / 2).rotateZ(-s * a).translate(s * Math.cos(a) * d, B.h + B.roofH - Math.sin(a) * d + 0.13, z), hue(), flat)); }
  return join(parts);
}
const pickOf = (q, list) => list[(q() * list.length) | 0];
let wheelMat = null;
function stable() {
  const B = STABLE_VIS.barn, g = group(['walls', barnWalls, card], ['twigs', barnTwigs, twig], ['petals', barnPetals, petalMat], ['leaves', barnLeaves, leafMat]);
  wheelMat ||= skinned(once('wheels', () => wheels([['#3f7f86', ['#f3dfa0', '#e8b84e', '#c9772c'], ['#fbe3ea', '#ee86ad', '#c9447a'], ['#fff5da', '#ffe08a', '#f0a03a']]], 512)), { vertexColors: false, side: THREE.FrontSide });
  const disc = once('wheel', () => { const d = new THREE.CircleGeometry(0.72, 40), u = d.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.48 + 0.01, u.getY(i) * 0.48 + 0.51); return d; });
  const m = new THREE.Mesh(disc, wheelMat); m.position.set(0, B.h + 0.72, B.d / 2 + 0.09); g.add(m);
  const rim = new THREE.Mesh(once('wheelrim', () => stick(Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * TAU) * 0.76, Math.sin((i / 24) * TAU) * 0.76, 0]), 0.075, '#c99a68', { seg: 32 })), twig); rim.position.copy(m.position); g.add(rim);
  g.userData.petals = g.children[2];                          // put away when the walls are papered (pressprops.js wallsOn)
  return g;
}
function fence(p) { // there is one fence, so one pair of shapes
  const [posts, ties] = pair('fence', 'fence-ties', () => fenceShapes(p)), g = new THREE.Group(); g.add(new THREE.Mesh(posts, twig), new THREE.Mesh(ties, card)); return g;
}
function fenceShapes(p) {
  const F = STABLE_VIS.fence, parts = [], ties = [];
  for (const run of p.runs) run.forEach((a, i) => {
    parts.push(stick([[a.x, -0.05, a.z], [a.x + 0.03, F.postH * 0.5, a.z], [a.x - 0.01, F.postH + 0.12, a.z]], 0.15, '#b98d63', { seg: 6 })); const b = run[i + 1];
    for (const y of F.rails) { ties.push(twine(a.x, y, a.z, 0.19), twine(a.x, y + 0.07, a.z, 0.185)); if (b) parts.push(stick([[a.x, y, a.z], [(a.x + b.x) / 2, y + (i % 2 ? 0.05 : -0.04), (a.z + b.z) / 2], [b.x, y + 0.02, b.z]], 0.09, i % 2 ? '#c9a077' : '#a87f58', { seg: 6 })); }
  });
  return [join(parts), join(ties)];
}

// ---------------------------------------------------------------- the dock: a raft of twigs, and a folded paper boat
export function foldBoat(boat) { // its parts keep their own colours: a boat-paint present recolours the hull
  const B = DOCK_VIS.boat, [hull, trim, deck] = boat.children, n = 10, set = (m, key, make) => { m.geometry.dispose(); m.geometry = once(key, make); m.material.side = THREE.DoubleSide; m.material.needsUpdate = true; };
  const half = (s) => (B.w / 2) * 1.08 * (1 - Math.abs(s) ** 3.2), rim = (s) => B.h * 0.92 + 0.5 * s * s, keel = (s) => 0.02 + 0.3 * s ** 4;
  const strips = (rows) => { const pos = []; for (let i = 0; i < n; i++) { const s0 = (i / n) * 2 - 1, s1 = ((i + 1) / n) * 2 - 1; for (let k = 0; k < rows.length - 1; k++) { const P = [[rows[k], s0], [rows[k], s1], [rows[k + 1], s0], [rows[k + 1], s1]].map(([f, s]) => { const [x, y] = f(s); return [x, y, s * B.len * 0.54]; }); for (const j of [0, 1, 2, 2, 1, 3]) pos.push(...P[j]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
  const side = (k, m) => (s) => [half(s) * k, mix(keel(s), rim(s), m)];
  set(hull, 'boat-hull', () => strips([side(1, 1), side(0.62, 0.32), side(0.3, 0), side(-0.3, 0), side(-0.62, 0.32), side(-1, 1)]));
  set(trim, 'boat-trim', () => join(...[-1, 1].map((k) => strips([(s) => [half(s) * k * 1.04, rim(s) + 0.02], (s) => [half(s) * k * 0.97, rim(s) - 0.2]])).flat()));
  set(deck, 'boat-deck', () => strips([(s) => [half(s) * 0.66, mix(keel(s), rim(s), 0.5)], (s) => [-half(s) * 0.66, mix(keel(s), rim(s), 0.5)]]));
}
const planks = () => pair('planks', 'plank-ties', () => {
  const D = DOCK_VIS.planks, parts = [], ties = [], n = 17;
  for (let i = 0; i < n; i++) { const z = D.from + ((i + 0.5) / n) * D.len, k = Math.sin(i * 5.1) * 0.12; parts.push(stick([[-D.w / 2 - 0.12 + k, D.lift - 0.08, z], [0, D.lift - 0.1, z + 0.02], [D.w / 2 + 0.12 + k, D.lift - 0.08, z]], 0.18, ['#c79a6c', '#a87a50', '#d8b283'][i % 3], { seg: 8 })); for (const s of [-1, 1]) ties.push(paint(new THREE.TorusGeometry(0.2, 0.03, 4, 10).rotateY(Math.PI / 2).translate(s * 1.05, D.lift - 0.08, z), '#f3e6c6', flat)); }
  for (const s of [-1, 1]) for (const k of [0.04, 0.5, 0.97]) { const z = D.from + k * D.len; parts.push(stick([[s * 1.45, -1.8, z], [s * 1.45, 0, z], [s * 1.45, 1.0, z]], 0.17, '#8d6745')); ties.push(twine(s * 1.45, 0.72, z, 0.2), twine(s * 1.45, 0.8, z, 0.2)); }
  return [join(parts), join(ties)];
});
export const HERE = ['dock', 'trailLog', 'oldLog'], parts = () => { planks(); foldBoat(buildBoat()); for (const [k, v] of horseSkins()) once(k, () => v); };   // the dock's sign needs a page; the logs are small
// Before the boat gets here, a little a frame (ahead.js): the horse, and the washes the cat and the horse will be painted with.
export function* before({ cat, horse }) { takeHorse((k) => store.get(k)); const h = horse(); yield; yield* waterReady(THREE, h); yield* waterReady(THREE, cat()); }
function dockOf(p) {
  const g = buildDock(p), walk = g.children[0], [wood, ties] = planks(); foldBoat(g.userData.boat);
  walk.children[0].geometry = wood; walk.children[0].material = twig; walk.add(new THREE.Mesh(ties, card));
  return g;
}
export { leaf3, skinned, card, PAPER };   // for the open sea (pressedvoyage.js)
export { twig, petalMat, leafMat, cardMat, stick, twine };   // and with those, for the press house (presshouse.js)
const barked = (build) => (p) => { const g = build(p); g.traverse((o) => { if (o.isMesh && o.material.userData.u) { const m = o.material; m.userData.own = true; m.userData.u.uGrain.value = BARK; m.userData.u.uG.value.set(0.9, 2, 0.3, 0); } }); return g; };

export const kinds = {
  ...TREES, stable, pressHouse: () => pressHouse(), fence, dock: dockOf, trailLog: barked(buildTrailLog), oldLog: barked(buildOldLog),
  paddock: () => new THREE.Group(), trail: () => new THREE.Group(),                  // both are painted on the page
  rockLargeA: () => group(['rockA', () => crumple(3, 1.6, 0.8), card]), rockSmall: () => group(['rockS', () => crumple(8, 0.66, 0.85), card]),
  flowerYellow: clump('wattle', 1.9), flowerRed: clump('paw', 1.95), flowerPurple: clump('blue', 1.6), grass: clump('grass', 1.75),
};

// ---------------------------------------------------------------- the island itself
// keep(key, make): each painting, shape and planting list is taken from what the worker sent, or made on the spot
export function makeIsle({ data, edge, beach, keep = keeper() }) {
  const way = trailPath(data.trail.points, 0.5), quayZ = data.layout.find((p) => p.kind === 'dock').z - 0.5, walk = Array.from({ length: Math.round((quayZ - data.trail.points[1].z - 1) * 2) + 1 }, (_, i) => ({ x: Math.sin(i * 0.35) * 0.35, z: quayZ - i * 0.5 })), Y = data.paddock;
  const toWay = (x, z) => Math.min(way.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.z - z)), 1e9) - data.trail.width / 2, walk.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.z - z)), 1e9) - 0.9, Math.hypot(x - Y.x, z - Y.z) - Y.r - 0.7);
  const spots = [...data.layout.filter((p) => (p.act || p.solid) && p.kind !== 'fencePost').map((p) => [p.x, p.z, p.r || 1]), ...data.perches.map((p) => [p.x, p.z, 0.8]), [data.shape.START.x, data.shape.START.z, 2]];
  const inland = (x, z) => edge(Math.atan2(z, x)) - beach - Math.hypot(x, z), free = (x, z, room) => inland(x, z) > room && spots.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + room);
  const maps = []; let sea = null;

  const S = 92;
  function paintPage() {
    const N = 3072, px = N / S;
    return canvas(N, N, (c) => {
      const q = seeded(41); c.scale(px, px); foxed(c, q, S, S, 1); c.translate(S / 2, S / 2); c.lineCap = c.lineJoin = 'round';
      const shore = (off, rag) => { const s = q() * 9, p = new Path2D(); for (let i = 0; i <= 200; i++) { const a = (i / 200) * TAU, r = edge(a) - beach + off + rag * (Math.sin(a * 13 + s) * 0.5 + Math.sin(a * 29 + s * 2) * 0.35 + Math.sin(a * 61 + s) * 0.15); p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; };
      // the lawn: washes laid one over another, darker where the wet edge dried
      for (let i = 0; i < 9; i++) { c.globalAlpha = 0.11; c.fillStyle = ['#8fb35a', '#a8c063', '#7fa866'][i % 3]; c.fill(shore(0.2 - i * 0.13, 1.1)); }
      c.save(); c.clip(shore(0.1, 0.4));
      for (let i = 0; i < 60; i++) { const a = q() * TAU, d = Math.sqrt(q()) * 31, r = 2.4 + q() * 5; wash(c, q, Math.cos(a) * d, Math.sin(a) * d, r, r * (0.6 + q() * 0.5), ['#7aa851', '#b9cc6c', '#5f9a63', '#d6d684', '#8cb878'][i % 5], 0.028, 12); }
      c.restore(); c.globalAlpha = 0.2; c.strokeStyle = '#5b7d3c'; c.lineWidth = 0.09; c.stroke(shore(0.15, 1.1));
      // faint prints left by plants that were pressed here
      const names = ['fern', 'silver', 'wattle', 'flowering', 'banksia', 'fern', 'paw']; c.globalCompositeOperation = 'multiply';
      for (let i = 0, n = 0; n < 30 && i < 500; i++) { const x = (q() - 0.5) * 67, z = (q() - 0.5) * 67; if (toWay(x, z) < 1.6 || inland(x, z) < -1.5) continue; const p = plant(names[n % 7], 1024), h = 3.6 + q() * 2.6; c.save(); c.translate(x, z); c.rotate((q() - 0.5) * 2.4); c.globalAlpha = 0.2; c.drawImage(p, (-h * p.width) / p.height / 2, -h / 2, (h * p.width) / p.height, h); c.restore(); n++; }
      c.globalCompositeOperation = 'source-over';
      // the trail and the footpath: bare paper stained with tea, a line of laid leaves down each side
      const run = (pts, w, hex, a, j = 0) => { c.globalAlpha = a; c.strokeStyle = hex; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => c.lineTo(p.x + Math.sin(i * 0.8 + j) * 0.09, p.z + Math.cos(i * 0.6 + j) * 0.09)); c.stroke(); };
      const yard = (k, hex, a) => { c.globalAlpha = a; c.fillStyle = hex; const p = new Path2D(); for (let i = 0; i <= 90; i++) { const t = (i / 90) * TAU, r = Y.r + k + Math.sin(t * 9 + k * 7) * 0.08 + Math.sin(t * 17 + k * 3) * 0.05; p.lineTo(Y.x + Math.cos(t) * r, Y.z + Math.sin(t) * r); } c.fill(p); };
      const W = data.trail.width; for (const [pts, w] of [[walk, 1.7], [way, W]]) { run(pts, w + 0.25, '#fbf0d6', 0.75); }
      yard(0.25, '#fbf0d6', 0.8); for (let i = 0; i < 4; i++) { for (const [pts, w] of [[walk, 1.7], [way, W]]) run(pts, w * (1 - i * 0.12), ['#e0b479', '#d9a766', '#ecc68f', '#d4a05f'][i], 0.26, i * 2); yard(0.1 - i * 0.25, ['#e3ba80', '#dcab6a', '#efcd99', '#d9a766'][i], 0.26); }
      for (let i = 0; i < 26; i++) { const a = q() * TAU, d = Math.sqrt(q()) * (Y.r - 1), r = 0.6 + q() * 1.4; wash(c, q, Y.x + Math.cos(a) * d, Y.z + Math.sin(a) * d, r, r * 0.7, i % 2 ? '#c98f4e' : '#f6deb0', 0.03, 10); }
      const LAID = [['#5a7d43', '#93ad57', '#cfcf7e'], ['#8d5b33', '#c78d4b', '#e8c27c'], ['#3f6f56', '#76a274', '#b9cb94'], ['#a8442f', '#d67a4a', '#efbf7a']];
      const small = (x, z, o) => { c.save(); c.translate(x, z); c.scale(1 / px, 1 / px); blade(c, q, { ...o, L: o.L * px, W: o.W * px }); c.restore(); };   // blade thinks in pixels
      const lay = (x, z, a, s, L) => small(x, z, { a, L, W: L * 0.23, bend: s * 0.35, col: LAID[(q() * 4) | 0], n: 6, spots: 3 });
      const inYard = (x, z) => Math.hypot(x - Y.x, z - Y.z) < Y.r + 0.5;
      for (const [pts, w] of [[way, W], [walk, 1.7]]) for (let i = 1; i < pts.length; i++) { const o = pts[i - 1], p = pts[i], dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) for (const k of [0, 0.5]) { const x = o.x + dx * k - (dz / l) * s * (w / 2 + 0.12), z = o.z + dz * k + (dx / l) * s * (w / 2 + 0.12); if (inYard(x, z) || way.some((u) => Math.hypot(u.x - x, u.z - z) < W / 2 - 0.05) || walk.some((u) => Math.hypot(u.x - x, u.z - z) < 0.75)) continue; lay(x, z, Math.atan2(dx, -dz) + s * (0.35 + q() * 0.4), s, 0.5 + q() * 0.2); } }
      for (let i = 0; i < 118; i++) { const t = (i / 118) * TAU, x = Y.x + Math.cos(t) * (Y.r + 0.35), z = Y.z + Math.sin(t) * (Y.r + 0.35); if (way.some((u) => Math.hypot(u.x - x, u.z - z) < W / 2)) continue; for (const s of [-1, 1]) lay(x, z, t + Math.PI + s * 0.6 + (q() - 0.5) * 0.3, s, 0.62 + q() * 0.22); if (i % 9 === 4) for (let k = 0; k < 9; k++) small(x, z, { a: (k / 9) * TAU, L: 0.3, W: 0.085, shape: 'petal', col: i % 2 ? ['#fbe3ea', '#f08fb4', '#d84f86'] : ['#e8f1ff', '#4f8be6', '#2450b8'], veins: 'fan', n: 2, spots: 1 }); }
      const shade = (x, z, r, k) => { const s = c.createRadialGradient(x, z, 0, x, z, r); s.addColorStop(0, `rgba(74,54,30,${k})`); s.addColorStop(0.5, `rgba(74,54,30,${k * 0.6})`); s.addColorStop(1, 'rgba(74,54,30,0)'); c.globalAlpha = 1; c.fillStyle = s; c.fillRect(x - r, z - r, r * 2, r * 2); };
      for (const p of data.layout) if (p.solid && p.kind !== 'fencePost') shade(p.x, p.z, p.kind === 'stable' ? 5 : (p.r || 1) * 1.9, 0.3);
      // leaves at the window: small and soft, a few sprays of their shade painted on the page
      const spray = canvas(512, 512, (d) => { d.filter = 'blur(5px)'; d.drawImage(windowLeaves(512), 0, 0); });
      c.globalCompositeOperation = 'multiply'; for (const [x, z, a, s] of [[-19, 3, 0.3, 11], [18, 15, 2.2, 12], [-13, -15, 4.1, 11], [20, -10, 5.2, 11], [2, 23, 1.2, 10], [0, -1, 3.3, 10]]) { c.save(); c.translate(x, z); c.rotate(a); c.globalAlpha = 0.16; c.drawImage(spray, -s / 2, -s / 2, s, s); c.restore(); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    });
  }

  // a sheet torn by hand: rows out to a ragged edge that lifts here and there
  const rag = (a, s) => Math.sin(a * 31 + s) * 0.12 + Math.sin(a * 67 + s * 3) * 0.08 + Math.sin(a * 13 + s * 5) * 0.2;
  function torn(from, off, y, seed, lift, S = 0) {
    const N = 260, rows = 12, pos = [], uv = [], idx = [];
    for (let j = 0; j <= rows + 1; j++) for (let i = 0; i < N; i++) { const a = (i / N) * TAU, R = edge(a) + off + rag(a, seed), k = Math.min(1, j / rows), r = mix(from(a), R, k ** 0.7), up = lift * Math.max(0, Math.sin(a * 5 + seed) * 0.6 + Math.sin(a * 11 + seed * 2) * 0.4) * smooth(R - 2, R, r); const x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, (typeof y === 'function' ? y(x, z) : y) + up - (j > rows ? 0.07 : 0), z); if (S) uv.push(x / S + 0.5, 0.5 - z / S); }
    for (let j = 0; j <= rows; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); if (S) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  let shorePetals = null;
  function terrain() {
    const g = new THREE.Group(), map = texture(keep('page', paintPage)), add = (geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = cast; g.add(m); return m; };
    const height = (x, z) => { const t = clamp((-inland(x, z) + 0.6) / 1.2); return GRASS_Y + (SAND_Y - GRASS_Y) * t; };
    add(keep('sheet', () => torn(() => 0.01, -0.12, height, 1, 0.42, S)), stuff({ map, roughness: 0.9, envMapIntensity: 0.25, side: THREE.DoubleSide }, { grain: PAPER, scale: 0.4, bump: 1.1, tone: 0.13, glow: 0.2 }), true);
    const ring = (a) => edge(a) - 4; add(keep('under', () => paint(torn(ring, 0.18, 0.9, 2, 0.28), '#fffaf0', flat)), card, true);
    [['#e3c79a', 0.55, 0.76, 0.12], ['#c3d2ae', 1.0, 0.63, 0.05], ['#9cc4dc', 1.5, 0.1, 0.03]].forEach(([hex, off, y, up], i) => add(keep('under' + i, () => paint(torn(ring, off, y, 4 + i * 3, up), hex, flat)), card, true));
    // the sea: a picture of round petals lying over each other, that melts into a plain blue wash with the distance (veil)
    sea = texture(keep('sea', () => canvas(1024, 1024, (c, w, h) => {
      const q = seeded(23), cols = 8, rows = 11, B = [['#2f7fd8', '#4f9fec', '#a4d3fb'], ['#2a74d2', '#4596e8', '#93c8f8'], ['#3a8ae0', '#62aef0', '#b6defc'], ['#2f86d6', '#58b0ec', '#aadcf8'], ['#3f7ede', '#6a9ff0', '#b4d0fc']]; c.fillStyle = '#2f7cd2'; c.fillRect(0, 0, w, h);
      const all = []; for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) all.push([((i + (r % 2) * 0.5) / cols) * w + (q() - 0.5) * 22, (r / rows) * h + (q() - 0.5) * 14, (q() - 0.5) * 0.4, B[(q() * 5) | 0], q() * 1e4, 0.94 + q() * 0.2]);
      for (let o = -2; o <= 1; o++) for (const [x, y, a, col, s, k] of all) for (const dx of [-w, 0, w]) if (x + dx > -140 && x + dx < w + 140 && y + o * h > -20 && y + o * h < h + 230) blade(c, seeded(s | 0), { x: x + dx, y: y + o * h + 60, a, L: 225 * k, W: 88 * k, shape: 'shell', col, veins: 'fan', n: 4, spots: 0, rim: 0.13, vein: '#e2f1ff' });
    })), true);
    const M = 160, rows = 26, w = keep('water', () => {
    const pos = [], uv = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= M; i++) { const a = (i / M) * TAU, d = -2.5 + 150 * (j / rows) ** 2.1, r = edge(a) + d; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push((i / M) * 14, Math.log(1 + (d + 2.5) / 14) * 2); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i; idx.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); w.setIndex(idx); w.computeVertexNormals(); return w;
    });
    add(w, stuff({ map: sea, roughness: 0.7, envMapIntensity: 0.35 }, { grain: PAPER, scale: 0.3, bump: 0.8, tone: 0.1, glow: 0.3 }));
    // the veil: clear over the near petals, whole far off
    const over = keep('veil', () => {
    const tint = new Float32Array(w.attributes.position.count * 4), near = new THREE.Color('#58a4ec'), far = new THREE.Color('#a9d2f2'), hue = new THREE.Color();
    for (let j = 0, n = 0; j <= rows; j++) for (let i = 0; i <= M; i++, n += 4) { const d = 150 * (j / rows) ** 2.1; hue.copy(near).lerp(far, smooth(20, 110, d)); tint.set([hue.r, hue.g, hue.b, 0.94 * smooth(4, 42, d)], n); }
    const over = w.clone().translate(0, 0.02, 0); over.setAttribute('color', new THREE.BufferAttribute(tint, 4)); return over;
    });
    const veil = add(over, stuff({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.85, envMapIntensity: 0.3 }, { grain: PAPER, scale: 0.16, bump: 0.6, tone: 0.12, glow: 0.3 })); veil.renderOrder = 1;
    // the real ones: each ring lies on the next one out, and each petal leans on its neighbour, so none cuts through another
    const quay = data.layout.find((p) => p.kind === 'dock'), B = DOCK_VIS.boat, afloat = (x, z) => quay && ((x - quay.x - B.x) / 2.9) ** 2 + ((z - quay.z - B.z) / 1.9) ** 2 < 1;   // no petal under the boat: it would come up through the hull
    const q = seeded(5), list = []; [[0.4, 173, 0.45], [1.8, 159, 0.34], [3.3, 145, 0.23], [5.0, 134, 0.12]].forEach(([d, n, y], r) => { for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5 + (q() - 0.5) * 0.22) / n) * TAU, R = edge(a) + d; if (afloat(Math.cos(a) * (R + 1.2), Math.sin(a) * (R + 1.2))) continue; list.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, y, yaw: Math.atan2(Math.cos(a), Math.sin(a)) + (q() - 0.5) * 0.24, a, r, s: 1 + r * 0.1 + q() * 0.14, hex: [['#e4f3ff', '#cfe9ff', '#f4faff'], ['#a6d4fc', '#8fc8fa', '#bfe1ff'], ['#74b6f6', '#62a9f2', '#8cc5fa'], ['#5a9ff0', '#4c93ea', '#6cadf4']][r][(q() * 3) | 0] }); } });
    const skin = texture(keep('skin', () => petalSkin({ foot: '#b9d6f2', low: '#e6f1fb', vein: '#2f62ac', edge: '#2a5aa6', rim: 0.2 }))); maps.push(skin);
    shorePetals = new THREE.InstancedMesh(leaf3(2.2, 0.98, 'shell', { cup: 0.05, curl: 0.03, nv: 9, tip: 1.7 }), stuff({ map: skin, side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.35 }, { grain: PAPER, scale: 0.5, bump: 0.7, tone: 0.1, glow: 0.4, through: 0.3 }), list.length);
    shorePetals.receiveShadow = true; shorePetals.castShadow = true; shorePetals.frustumCulled = false; shorePetals.userData.list = list; const col = new THREE.Color(); list.forEach((p, i) => shorePetals.setColorAt(i, col.set(p.hex)));
    const foam = new THREE.Group(); g.add(foam, shorePetals, hills());
    maps.push(map, sea); return { group: g, foam };
  }
  // far off: hills of great gum leaves lying on their sides, paler with the distance
  function hills() {
    const shape = () => { const parts = [], q = seeded(3); for (const [x, z, L, W, hex] of [[-96, -112, 74, 15, '#a9c0b8'], [-28, -118, 84, 18, '#b7c9b4'], [48, -114, 78, 15, '#a3bcc0'], [-78, -98, 58, 11, '#8fb08e'], [-8, -100, 62, 12, '#c9c486'], [58, -98, 60, 11, '#8aae98'], [-44, -88, 44, 7.5, '#d3a878'], [30, -87, 46, 7.5, '#94b472']]) parts.push(paint(leaf3(L, W, 'leaf', { cup: 0.12, curl: 0, nu: 6, nv: 16 }).translate(0, 0, -L / 2).rotateZ(-Math.PI / 2 + 0.35).rotateY(Math.PI / 2).rotateZ((q() - 0.5) * 0.08).translate(x, -1, z), hex, flat));
    return join(parts); };
    return new THREE.Mesh(keep('hills', shape), leafMat);
  }

  // ---------------------------------------------------------------- the small plants: pressed flat until the cat comes near
  const plan = () => {
    const q = seeded(63), items = { pink: [], white: [], blue: [], paw: [], wattle: [], grass: [] }, SIZE = { pink: 1.15, white: 1.1, blue: 0.95, paw: 1.5, wattle: 1.35, grass: 1.05 }, names = ['pink', 'blue', 'white', 'paw', 'wattle'], beds = [];
    const put = (k, x, z) => items[k].push({ x, z, s: SIZE[k] * (0.82 + q() * 0.4), yaw: (q() - 0.5) * 0.9, open: -1, seed: q() * 9, n: items[k].length });
    for (let i = 0; beds.length < 58 && i < 4000; i++) { const x = (q() - 0.5) * 70, z = (q() - 0.5) * 70, d = toWay(x, z); if (d < 1.2 || d > 9 || !free(x, z, 1.4) || beds.some(([a, b]) => Math.hypot(a - x, b - z) < 4)) continue; beds.push([x, z]); }
    beds.forEach(([x, z], b) => { const kind = names[b % 5], other = names[(b + 2) % 5], n = 6 + ((q() * 4) | 0); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 0.72 * Math.sqrt(i) * (0.9 + q() * 0.3), u = x + Math.cos(a) * r * 1.3, v = z + Math.sin(a) * r; if (toWay(u, v) < 0.45 || !free(u, v, 0.5)) continue; put(i > n - 3 ? other : kind, u, v); } });
    for (let i = 0; items.grass.length < 190 && i < 3000; i++) { const x = (q() - 0.5) * 72, z = (q() - 0.5) * 72; if (toWay(x, z) > 0.4 && free(x, z, 0.5)) put('grass', x, z); }
    return items;
  };
  function planting(scene) {
    const all = new THREE.Group(), swarms = Object.entries(keep('plan', plan)).filter(([, l]) => l.length).map(([k, list]) => { const im = new THREE.InstancedMesh(keep('card-' + k, () => sheet(k, 1, { nx: 3, ny: 4, bow: 0.12 })), cardMat(k), list.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; all.add(im); return { im, list }; });
    scene.add(all); const m = new THREE.Matrix4();
    all.userData.step = (t, cat, tall) => {
      sea.offset.y = Math.sin(t * 0.35) * 0.012;
      const P = shorePetals.userData.list; P.forEach((p, i) => { const w = Math.sin(t * 1.1 - p.r * 0.55 + p.a * 5); shorePetals.setMatrixAt(i, place(p.x, p.y + w * 0.05, p.z, { yaw: p.yaw + Math.sin(t * 0.7 + p.a * 9) * 0.04, pitch: 0.03 - w * 0.03, roll: 0.09, s: p.s }, m)); }); shorePetals.instanceMatrix.needsUpdate = true;
      const back = tall ? 50 : 42, side = tall ? 17 : 29;
      for (const s of swarms) { let n = 0; for (const p of s.list) {
        const dx = p.x - cat.x, dz = p.z - cat.z; if (dx < -side || dx > side || dz < -back || dz > 11) continue; const d = Math.hypot(dx, dz);
        if (p.open < 0 && d < 10) p.open = t + d * 0.03; const k = p.open < 0 ? 0 : spring((t - p.open) / 1.1), lean = d < 1.5 ? (1 - d / 1.5) * 0.95 : 0;
        place(p.x, GRASS_Y + 0.02 + (1 - k) * (0.02 + p.n * 0.0004), p.z, { yaw: p.yaw, pitch: -1.55 * (1 - k) + (lean * dz) / (d || 1), roll: ((-lean * dx) / (d || 1)) + Math.sin(t * 1.5 + p.seed) * 0.045 * k, s: p.s }, m); s.im.setMatrixAt(n++, m);
      } s.im.count = n; s.im.visible = n > 0; s.im.instanceMatrix.needsUpdate = true; }
    };
    return all;
  }
  const letGo = (group) => { for (const m of maps) { m.dispose(); if (m.image.close) m.image.close(); } group.traverse((o) => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); if (shorePetals) shorePetals.dispose(); };
  return { relief: () => 0, terrain, planting, free: letGo };
}
