// Pebble Isle - the wooden whale drawn in code: the pull-along toy outside and the playground inside, in plain shapes.
// looks/woodwhale.js makes the same things in painted wood and keeps the same userData, which is what whalegame.js works with:
//   whale        whale: { hole: Vector3, drops: [beads of the fountain], ball }      what stands over the blowhole
//   whaleShell   marbles: [three]                                                    whaleTongue   water (its picture slides), splash: [drops]
//   whaleDrum    skin (scale.y is how deep it dips)
// Where everything is comes from islands/whale.js; the lines both looks need (skinAt, tread, topAt) are here.
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';
import { HOUSE_VIS } from './houseprops.js';
import { WHALE } from './islands/whale.js';
import { along } from './whalesim.js';

export const WHALE_VIS = {
  body: { y: 2.5, belly: 1.833 },              // the middle of the toy's body over the ground; how far round from the top the belly's cream begins
  hole: [1.3, 4.72, 0], drops: 12, drop: 0.13,
  wheels: { r: 0.76, x: 2.25, z: 1.78 },
  door: { r: 0.82, h: 1.45, z0: 1.1, z1: 2.4 },
  marble: 0.17, marbles: ['#e0483a', '#f7c53d', '#3b80cf'],
  tongue: { half: 0.86, n: 46 },
  stripe: [0.62, 0.95],                        // the pale band round the toy, from x to x
  target: [0.24, 0.42, 0.6],                   // the rings painted on the drum's skin, as shares of its radius
};
const V = WHALE_VIS, TAU = Math.PI * 2;
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
const put = (g, geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8);
const bare = (o) => { Object.assign(o.userData, { noToon: true, noOutline: true }); return o; };

// ---------------------------------------------------------------- lines both looks share
// The toy's body lies along x, its head at +x: how thick it is, and how the tail bends up.
const GIRTH = new THREE.SplineCurve([[-4.3, 0.3], [-3.6, 0.56], [-2.6, 1.12], [-1.4, 1.72], [0, 2.06], [1.4, 2.12], [2.6, 1.86], [3.4, 1.42], [3.9, 0.86], [4.14, 0.02]].map(([x, r]) => new THREE.Vector2(x, r))).getPoints(48);
// It has a point where the stripe begins and one where it ends, so a painted edge is straight (faces() colours whole triangles).
const smoothGirth = GIRTH.map((p) => [p.x, Math.max(0.01, p.y)]);
export const girth = [...smoothGirth.filter(([x]) => V.stripe.every((s) => Math.abs(x - s) > 0.06)), ...V.stripe.map((s) => { const i = smoothGirth.findIndex(([x]) => x >= s), [a, r] = smoothGirth[i - 1], [b, q] = smoothGirth[i]; return [s, r + (q - r) * ((s - a) / (b - a))]; })].sort((a, b) => a[0] - b[0]);
export const bendUp = (x) => (x < -1.2 ? 0.16 * (x + 1.2) ** 2 : 0);
const girthAt = (x) => { for (let i = 1; i < girth.length; i++) if (x <= girth[i][0]) { const [a, r] = girth[i - 1], [b, s] = girth[i]; return r + (s - r) * ((x - a) / (b - a || 1)); } return 0.01; };
// A place on its skin: a = how far round from the top towards the viewer, out = how far off the skin.
export const skinAt = (x, a, out = 0) => { const r = girthAt(x) + out; return [x, V.body.y + bendUp(x) + Math.cos(a) * r, Math.sin(a) * r]; };
// The room's back board: how high the whale's back is over the floor at x.
const BACK = [[-10.7, 1.4], [-10.3, 3.6], [-9, 5.2], [-7, 6.05], [-4, 6.4], [0, 6.35], [4, 5.95], [7, 5.2], [9, 4.45], [10.4, 4.25]];
export const topAt = (x) => { let i = 1; while (i < BACK.length - 1 && x > BACK[i][0]) i++; const [a, h] = BACK[i - 1], [b, k] = BACK[i], u = Math.min(1, Math.max(0, (x - a) / (b - a))); return h + (k - h) * u; };
export const spineAt = (x) => [x, topAt(x) - 1.0, -3.1];
// A way through points as a strip: rows of points across it. cross: [[to the side, up], ...]; at: what to take away (the prop's own place).
export function tread(way, cross, n, at = [0, 0], wide = () => 1) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, [x, y, z] = along(way, k), a = along(way, Math.max(0, k - 0.02)), b = along(way, Math.min(1, k + 0.02)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / l, sz = (b[0] - a[0]) / l, w = wide(k);
    return cross.map(([o, h]) => [x + sx * o * w - at[0], y + h, z + sz * o * w - at[1]]);
  });
}
// The tongue gets narrow and round at its tip.
export const tip = (k) => (k < 0.86 ? 1 : Math.sqrt(Math.max(0.02, 1 - ((k - 0.86) / 0.14) ** 2 * 0.75)));
const place = (id) => { const p = WHALE.layout.find((q) => q.id === id); return [p.x, p.z]; };
export const TONGUE_AT = place('tongue'), DRUM_AT = place('drum'), LADDER_AT = place('ladder');

function mesh4(rows, uv = false) { // rows of points as a skin, seen from above
  const pos = [], map = [], n = rows.length - 1, m = rows[0].length - 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) { pos.push(...rows[a][b]); if (uv) map.push(b / m, a / n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(map, 2));
  g.computeVertexNormals(); return g;
}
// What moves on the tongue in either look: the water (hidden until it is carried in) and the drops where it runs out.
export function addWater(g) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const d = c.getContext('2d');
  d.fillStyle = '#7cc6e6'; d.fillRect(0, 0, 128, 256); d.lineCap = 'round';
  for (const [x, y, l, w, hex] of [[20, 30, 90, 9, '#e9f8ff'], [52, 150, 70, 7, '#b9e4f5'], [78, 60, 110, 10, '#f6fdff'], [108, 190, 60, 8, '#e9f8ff'], [36, 230, 50, 6, '#5cb8dd'], [96, 10, 40, 6, '#5cb8dd']]) for (const o of [-256, 0, 256]) { d.strokeStyle = hex; d.lineWidth = w; d.beginPath(); d.moveTo(x, y + o); d.bezierCurveTo(x + 7, y + o + l * 0.3, x - 7, y + o + l * 0.7, x, y + o + l); d.stroke(); }
  const map = new THREE.CanvasTexture(c); map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 3); map.colorSpace = THREE.SRGBColorSpace;
  const T = V.tongue, water = bare(new THREE.Mesh(mesh4(tread(WHALE.tongue, [[-0.6, 0.15], [-0.3, 0.1], [0, 0.085], [0.3, 0.1], [0.6, 0.15]], T.n, TONGUE_AT, tip), true), new THREE.MeshStandardMaterial({ map, roughness: 0.18, side: THREE.DoubleSide }))), wet = new THREE.MeshStandardMaterial({ color: '#a9dff2', roughness: 0.15 });
  water.visible = false; g.add(water);
  g.userData.water = water;
  g.userData.splash = Array.from({ length: 10 }, () => { const m = bare(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), wet)); m.visible = false; g.add(m); return m; });
  return g;
}
// The three marbles, hidden until a ball is carried in.
export function addMarbles(g, make = (hex) => cartoon(new THREE.Mesh(new THREE.SphereGeometry(V.marble, 16, 12), mat(hex)))) {
  g.userData.marbles = V.marbles.map((hex) => { const m = make(hex); m.visible = false; g.add(m); return m; });
  return g;
}
// Over the blowhole outside: a fountain, and a ball that dances on it.
export function addSpout(g, dropMesh, ball) {
  const drops = Array.from({ length: V.drops }, () => { const m = dropMesh(); m.visible = false; g.add(m); return m; });
  ball.visible = false; g.add(ball);
  g.userData.whale = { hole: new THREE.Vector3(...V.hole), drops, ball };
  return g;
}

// ---------------------------------------------------------------- what the cat carries in (the paw's, and in the room)
export function buildCarry(k) {
  const g = new THREE.Group();
  if (k === 'water') {
    put(g, new THREE.CylinderGeometry(0.36, 0.28, 0.5, 20, 1, true), 0x3b80cf, 0, 0.25).material.side = THREE.DoubleSide; put(g, new THREE.CylinderGeometry(0.28, 0.28, 0.04, 20), 0x3b80cf, 0, 0.02);
    put(g, new THREE.TorusGeometry(0.36, 0.035, 6, 24).rotateX(Math.PI / 2), 0xfdf1d8, 0, 0.5); put(g, new THREE.CylinderGeometry(0.33, 0.33, 0.03, 20), 0xa9dff2, 0, 0.42); put(g, new THREE.TorusGeometry(0.35, 0.025, 6, 16, Math.PI), 0xfdf1d8, 0, 0.5);
  } else if (k === 'apple') {
    put(g, new THREE.SphereGeometry(0.34, 20, 14), 0xe0483a, 0, 0.32).scale.set(1, 0.92, 1); put(g, new THREE.CylinderGeometry(0.025, 0.035, 0.22, 6), 0x8a5836, 0, 0.7);
    const l = put(g, new THREE.SphereGeometry(0.13, 10, 8), 0x58ab55, 0.13, 0.74); l.scale.set(1.3, 0.35, 0.7); l.rotation.z = 0.4;
  } else {
    put(g, new THREE.SphereGeometry(0.34, 24, 16), 0xf7c53d, 0, 0.34); put(g, new THREE.CylinderGeometry(0.352, 0.352, 0.16, 28), 0xe0483a, 0, 0.34);
  }
  return cartoon(g);
}

// ---------------------------------------------------------------- outside
export function buildWhale() {
  const g = new THREE.Group(), n = 28, D = V.door, W = V.wheels;
  const skin = (from, to) => mesh4(girth.map(([x]) => Array.from({ length: n + 1 }, (_, j) => skinAt(x, from + ((to - from) * j) / n))));
  for (const [a, b, c] of [[-V.body.belly, V.body.belly, 0x3b80cf], [V.body.belly, TAU - V.body.belly, 0xfdf1d8]]) put(g, skin(a, b), c).material.side = THREE.DoubleSide;
  for (const s of [-1, 1]) { const f = put(g, new THREE.SphereGeometry(0.9, 18, 10), 0x28467f, -4.9, V.body.y + bendUp(-4.3) + 0.25, s * 0.7); f.scale.set(0.75, 0.18, 1); f.rotation.set(s * -0.25, s * 0.5, -0.5); }
  for (const x of [-W.x, W.x]) for (const z of [-W.z, W.z]) { put(g, new THREE.CylinderGeometry(W.r, W.r, 0.34, 24).rotateX(Math.PI / 2), 0xe0483a, x, W.r, z); put(g, new THREE.CylinderGeometry(0.26, 0.26, 0.42, 16).rotateX(Math.PI / 2), 0xfdf1d8, x, W.r, z); }
  put(g, new THREE.BoxGeometry(D.r * 2 + 0.4, D.h + D.r, D.z1 - D.z0), 0xdfae72, 0, (D.h + D.r) / 2, (D.z0 + D.z1) / 2); put(g, new THREE.BoxGeometry(D.r * 2, D.h + D.r - 0.25, 0.1), 0x8a5836, 0, (D.h + D.r - 0.25) / 2, D.z1);
  for (const x of [-1.9, 1.75]) put(g, new THREE.SphereGeometry(0.4, 16, 10), 0xffe9a8, ...skinAt(x, 1.05)).scale.z = 0.4;
  put(g, new THREE.SphereGeometry(0.26, 14, 10), 0xffffff, ...skinAt(3.05, 1.2)); put(g, new THREE.SphereGeometry(0.14, 12, 8), 0x3b2c2a, ...skinAt(3.12, 1.2, 0.17));
  put(g, new THREE.TorusGeometry(0.42, 0.14, 8, 22).rotateX(Math.PI / 2), 0x28467f, ...V.hole);
  put(g, tube([[4.1, 2.2, 0], [4.9, 0.7, 0.3], [5.5, 0.08, 0.8], [6.1, 0.12, 1.5]], 0.05), 0xfdf1d8); put(g, new THREE.SphereGeometry(0.2, 12, 9), 0xf7c53d, 6.1, 0.2, 1.6);
  cartoon(g);
  const wet = mat(0xa9dff2);
  return addSpout(g, () => bare(new THREE.Mesh(new THREE.SphereGeometry(V.drop, 8, 6), wet)), buildCarry('ball'));
}
export function buildPump() {
  const g = new THREE.Group();
  put(g, new THREE.CylinderGeometry(0.62, 0.7, 0.2, 24), 0xdfae72, 0, 0.1); put(g, new THREE.CylinderGeometry(0.22, 0.27, 1.6, 18), 0x3b80cf, 0, 0.95); put(g, new THREE.SphereGeometry(0.28, 16, 10), 0xe0483a, 0, 1.8);
  put(g, tube([[0, 1.45, 0.1], [0, 1.45, 0.55], [0, 1.15, 0.62]], 0.1, 10), 0x3b80cf); put(g, tube([[0, 1.6, -0.1], [0.15, 1.75, -0.6], [0.2, 1.2, -0.95]], 0.06, 10), 0xe0483a);
  cartoon(g); const b = buildCarry('water'); b.position.set(0, 0.2, 0.62); b.scale.setScalar(0.8); g.add(b);
  return g;
}
const boxOf = (c) => { const g = new THREE.Group(); for (const y of [0.18, 0.5]) for (const s of [-1, 1]) { put(g, new THREE.BoxGeometry(1.3, 0.26, 0.1), c, 0, y, s * 0.5); put(g, new THREE.BoxGeometry(0.1, 0.26, 1.0), c, s * 0.62, y, 0); } put(g, new THREE.BoxGeometry(1.2, 0.3, 0.95), 0x8a5836, 0, 0.2); return g; };
export function buildCrate() { const g = boxOf(0xdfae72); for (const [x, z, y] of [[-0.35, -0.2, 0.56], [0.05, -0.22, 0.6], [0.4, -0.15, 0.55], [-0.2, 0.2, 0.62], [0.24, 0.2, 0.6]]) put(g, new THREE.SphereGeometry(0.21, 14, 10), 0xe0483a, x, y, z); return cartoon(g); }
export function buildBallBox() { const g = boxOf(0x8a6bc4), hue = [0xf7c53d, 0x3b80cf, 0x58ab55, 0xe0483a, 0xf08533]; [[-0.34, -0.2], [0.06, -0.24], [0.4, -0.12], [-0.16, 0.2], [0.26, 0.22]].forEach(([x, z], i) => put(g, new THREE.SphereGeometry(0.23, 14, 10), hue[i], x, 0.58, z)); return cartoon(g); }

// ---------------------------------------------------------------- the room
export function buildShell({ room: R }) {
  const g = new THREE.Group(), w = R.x1 - R.x0, d = R.z1 - R.z0, gap = HOUSE_VIS.door.w / 2 + 0.25;
  put(g, new THREE.BoxGeometry(w + 0.8, 0.3, d + 0.8), 0xf193ab, 0, -0.15);
  for (let i = 0; i < w; i++) { const x = R.x0 + i + 0.5, h = topAt(x) - 0.4; put(g, new THREE.BoxGeometry(1, h, 0.3), i % 2 ? 0xf6a9bb : 0xec86a0, x, h / 2, R.z0 - 0.15); }
  for (const s of [-1, 1]) put(g, new THREE.BoxGeometry(w / 2 + 0.4 - gap, 0.6, 0.35), 0x3b80cf, s * (gap + w / 2 + 0.4) / 2, 0.3, R.z1 + 0.2);
  put(g, new THREE.BoxGeometry(0.35, 1.4, d), 0x3b80cf, R.x1 + 0.2, 0.7);
  for (let i = 0; i < 8; i++) put(g, new THREE.BoxGeometry(0.5, 0.9, 1.0), 0xfffaf0, R.x0 - 0.1, 0.45, R.z0 + 0.8 + i * 1.2);
  for (const x of [-8.7, -4.2, 4.5, 9]) put(g, tube([[x, 0, -4.75], [x, topAt(x) * 0.5, -4.8], [x, topAt(x) - 1.6, -4.2], spineAt(x)], 0.15), 0xf0d2a0);
  put(g, tube([-9.2, -6, -2, 2, 6, 9.4].map(spineAt), 0.17, 40), 0xf0d2a0);
  for (const x of [-1.9, -6.4]) { put(g, new THREE.TorusGeometry(0.8, 0.14, 8, 28), 0xfdf1d8, x, 3.0, R.z0 + 0.05); put(g, new THREE.CircleGeometry(0.76, 28), 0x7cc6e6, x, 3.0, R.z0 + 0.03); }
  put(g, new THREE.TorusGeometry(0.8, 0.2, 8, 26).rotateX(Math.PI / 2), 0x3b80cf, ...WHALE.hole);
  for (const s of [-0.13, 0.13]) put(g, tube(Array.from({ length: 60 }, (_, i) => { const [x, y, z] = along(WHALE.run, i / 59); return [x, y - V.marble * 0.75, z + s]; }), 0.035, 160), 0x3b80cf);
  return addMarbles(cartoon(g));
}
export function buildTongue() {
  const g = new THREE.Group(), T = V.tongue, h = T.half;
  put(g, mesh4(tread(WHALE.tongue, [[-h, 0.26], [-h * 0.8, 0.3], [-h * 0.6, 0.05], [0, 0], [h * 0.6, 0.05], [h * 0.8, 0.3], [h, 0.26]], T.n, TONGUE_AT, tip)), 0xe8546a).material.side = THREE.DoubleSide;
  WHALE.steps.slice(1).forEach(([x, y, z], i) => put(g, new THREE.BoxGeometry(1.4, y, i === 2 ? 1.1 : 0.7), [0xf7c53d, 0x58ab55, 0x3b80cf][i], x - TONGUE_AT[0], y / 2, z - TONGUE_AT[1]));
  return addWater(cartoon(g));
}
// the drum's skin: a dish one metre deep, so its scale.y is how far it dips
export const dish = (r) => { const pts = []; for (const k of [1, 0.9, 0.8, 0.7, ...[...V.target].reverse(), 0.33, 0.51, 0.12, 0].sort((a, b) => b - a)) { pts.push(new THREE.Vector2(Math.max(0.0005, r * k), -((1 - k * k) ** 2))); } return new THREE.LatheGeometry(pts, 40); };
export function buildDrum() {
  const g = new THREE.Group(), D = WHALE.drum;
  put(g, new THREE.CylinderGeometry(D.r, D.r * 0.86, D.y, 32, 1, true), 0xe0483a, 0, D.y / 2); put(g, new THREE.TorusGeometry(D.r, 0.1, 8, 36).rotateX(Math.PI / 2), 0xf7c53d, 0, D.y);
  cartoon(g); const skin = bare(new THREE.Mesh(dish(D.r * 0.97), new THREE.MeshLambertMaterial({ color: 0xfdf1d8, side: THREE.DoubleSide }))); skin.position.y = D.y; skin.scale.y = 0.02; g.add(skin); g.userData.skin = skin;
  return g;
}
// The ladder arches over like a climbing frame. Its line, a hand under the cat's paws: rows of [left, middle, right].
export function rungLine(n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, [x, y, z] = along(WHALE.rungs, k), u = Math.min(1, k * 1.25), a = u * u * (3 - 2 * u) * Math.PI / 2, sx = Math.cos(a) * 0.42, sz = -Math.sin(a) * 0.42, p = [x - LADDER_AT[0], y - 0.1, z - LADDER_AT[1]];
    return [[p[0] - sx, p[1], p[2] - sz], p, [p[0] + sx, p[1], p[2] + sz]];
  });
}
export function buildLadder() {
  const g = new THREE.Group(), L = rungLine(10);
  for (const j of [0, 2]) put(g, tube(L.map((r) => r[j]), 0.09, 40), 0xf0d2a0);
  L.slice(1).forEach((r, i) => put(g, tube([r[0], r[2]], 0.06, 2), [0xe0483a, 0xf7c53d, 0x58ab55, 0x3b80cf][i % 4]));
  return cartoon(g);
}
