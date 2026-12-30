// The whale of Games Isle in painted wood (wood.js is its island): outside a pull-along toy on four red wheels; inside, the same toy
// sawn open and lying in the sea, pink boards, birch ribs, block teeth, and a marble run on the back wall.
// The things keep whaleprops.js's userData, so whalegame.js works them without knowing which look it is.
// wood.js and this file use each other, so nothing here may touch wood.js before a kind is asked for.
import * as THREE from '../../../vendor/three.module.js';
import { join, blend } from '../../../shared/looks/stuff.js';
import { P, RAINBOW, faces, quads, shapeOf, plate, starOf, disc, sawn, block, turn, bead, ring, cup, dowel, bent } from '../../../shared/looks/wood.js';
import { TAU } from '../../../shared/looks/maths.js';
import { WHALE_VIS as V, girth, bendUp, skinAt, topAt, spineAt, tread, tip, rungLine, dish, addWater, addMarbles, addSpout, buildCarry, TONGUE_AT } from '../whaleprops.js';
import { HOUSE_VIS } from '../houseprops.js';
import { WHALE } from '../islands/whale.js';
import { along } from '../whalesim.js';
import { mesh, gloss } from './wood.js';

const at = (g, x, y, z) => g.translate(x, y, z), SKY = '#a9dff2';
const thing = (key, make) => { const g = new THREE.Group(); g.add(mesh(key, make)); return g; };
const arch = (r, h) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI); s.closePath(); return s; };
const hoop = (r0, r1, d, hex) => { const s = disc(r1), hole = new THREE.Path(); hole.absarc(0, 0, r0, 0, TAU, true); s.holes.push(hole); return sawn(s, d, hex, { curve: 22 }); };   // a flat ring, its face at +z

// ---------------------------------------------------------------- outside: the toy
const facing = (g, x, a, out = 0) => { const p = skinAt(x, a, out), q = skinAt(x + 0.05, a, out), r = skinAt(x - 0.05, a, out), n = new THREE.Vector3(-(q[1] - r[1]) * Math.cos(a) / 0.1 - (q[2] - r[2]) * Math.sin(a) / 0.1, Math.cos(a), Math.sin(a)).normalize(); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(...p); };   // turned to lie on the whale's side
function body() {
  const n = 48, G = new THREE.LatheGeometry(girth.map(([x, r]) => new THREE.Vector2(r, x)), n).rotateZ(-Math.PI / 2), p = G.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + bendUp(p.getX(i)));
  const round = (x, y, z) => Math.abs(Math.atan2(z, y - bendUp(x)));                                   // 0 along its back, pi along its keel
  const parts = [at(faces(G, (x, y, z) => { const a = round(x, y, z); return a < V.body.belly ? (x > V.stripe[0] && x < V.stripe[1] ? P.sky : P.blue) : Math.floor(a / (TAU / n)) % 2 ? P.cream : '#efd6a8'; }, 0.9), 0, V.body.y, 0)];
  const lobe = new THREE.Shape(); lobe.moveTo(0.1, 0); lobe.bezierCurveTo(-0.1, 0.5, -0.5, 1.3, -1.5, 1.55); lobe.bezierCurveTo(-1.3, 0.9, -1.15, 0.45, -0.85, 0); lobe.bezierCurveTo(-1.15, -0.45, -1.3, -0.9, -1.5, -1.55); lobe.bezierCurveTo(-0.5, -1.3, -0.1, -0.5, 0.1, 0);
  parts.push(at(sawn(lobe, 0.24, P.navy, { soft: 0.05, curve: 12 }).rotateX(-Math.PI / 2).rotateZ(-0.72), -4.1, V.body.y + bendUp(-4.1) + 0.02, 0));
  const fin = new THREE.Shape(); fin.moveTo(0.34, 0); fin.bezierCurveTo(0.42, -0.6, 0.2, -1.15, -0.32, -1.38); fin.bezierCurveTo(-0.44, -0.9, -0.42, -0.4, -0.34, 0); fin.closePath();
  for (const s of [-1, 1]) parts.push(at(sawn(fin, 0.18, P.navy, { soft: 0.04, curve: 10 }).rotateX(-s * 0.6), 1.6, 2.3, s * 2.0));
  for (const s of [-1, 1]) {
    for (const x of [-1.95, 1.8]) parts.push(facing(join(hoop(0.36, 0.52, 0.2, P.cream), at(sawn(disc(0.38), 0.08, '#ffe08a', { curve: 18 }), 0, 0, 0.02)), x, s * 1.02));
    parts.push(facing(join(sawn(disc(0.34), 0.16, P.white, { curve: 20 }), at(sawn(disc(0.2), 0.08, P.ink, { curve: 16 }), 0.05, 0.02, 0.1), at(sawn(disc(0.07), 0.05, P.white, { curve: 8 }), 0.11, 0.1, 0.15)), 3.0, s * 1.18, 0.01));
    parts.push(...bent([[2.45, 1.7], [2.75, 1.84], [3.1, 1.88], [3.45, 1.8], [3.74, 1.6]].map(([x, a]) => skinAt(x, s * a, 0.03)), 0.055, P.ink, { seg: 14, round: 6 }), at(bead(0.15, P.pink, { n: 12, m: 6 }), ...skinAt(2.44, s * 1.6, 0.0)));
  }
  parts.push(at(ring(0.56, 0.3, P.navy), V.hole[0], V.hole[1] - 0.22, 0), at(turn([[0.3, 0], [0.3, 0.02], [0, 0.02]], P.ink, 20), V.hole[0], V.hole[1] + 0.02, 0));
  return join(parts);
}
function wheelsAndDoor() {
  const W = V.wheels, D = V.door, parts = [], z = D.z1;
  for (const x of [-W.x, W.x]) {
    parts.push(dowel([x, W.r, -W.z], [x, W.r, W.z], 0.12, P.birch, 12));
    for (const s of [-1, 1]) parts.push(at(turn([[0, -0.2], [W.r - 0.06, -0.2], [W.r, -0.14], [W.r, 0.14], [W.r - 0.06, 0.2], [W.r * 0.72, 0.2], [W.r * 0.66, 0.15], [W.r * 0.4, 0.15], [W.r * 0.36, 0.27], [0, 0.27]], (a, y, b) => { const r = Math.hypot(a, b); return r < W.r * 0.4 ? P.yellow : r < W.r * 0.7 && y > 0.1 ? P.cream : P.red; }, 32).rotateX(s * Math.PI / 2), x, W.r, s * W.z));
  }
  // the way in: a porch of birch ply with a round top, a red door standing open a crack, a ramp for small feet
  parts.push(at(sawn(arch(D.r + 0.3, D.h), z - D.z0, P.birch, { layers: 9, soft: 0.05, curve: 20 }), 0, 0.02, (z + D.z0) / 2), at(sawn(arch(D.r + 0.06, D.h), 0.06, P.walnut, { curve: 20 }), 0, 0.05, z + 0.01), at(sawn(arch(D.r - 0.03, D.h - 0.02), 0.12, P.red, { curve: 20 }), 0, 0.06, z + 0.07));
  for (const y of [0.45, 1.35]) parts.push(at(block(D.r * 2 - 0.3, 0.16, 0.05, '#c23a2e', 0.04), 0, y, z + 0.14));
  parts.push(at(hoop(0.2, 0.31, 0.09, P.cream), 0, 1.78, z + 0.14), at(sawn(disc(0.21), 0.05, SKY, { curve: 16 }), 0, 1.78, z + 0.13), at(bead(0.1, P.yellow, { n: 12, m: 6 }), 0.56, 0.95, z + 0.2));
  const ramp = shapeOf([[0, 0], [0.75, 0], [0, 0.14]]); parts.push(at(sawn(ramp, D.r * 2 + 0.2, P.beech, { soft: 0.01 }).rotateY(-Math.PI / 2), 0, 0, z + 0.02));
  // the cord to pull it by
  parts.push(...bent([[4.02, 2.1, 0], [4.7, 1.0, 0.2], [5.3, 0.14, 0.6], [5.9, 0.07, 1.1], [5.8, 0.07, 1.8], [5.1, 0.07, 2.0]], 0.055, P.cream, { seg: 34, round: 6 }), at(bead(0.24, P.yellow, { flat: 0.95 }), 4.95, 0.23, 2.05), at(bead(0.15, P.red), 4.08, 2.12, 0));
  return join(parts);
}
export const whaleOut = () => { const g = new THREE.Group(); g.add(mesh('whale', body), mesh('whale-run', wheelsAndDoor)); return addSpout(g, () => mesh('whale-drop', () => bead(V.drop, SKY, { flat: 1, n: 10, m: 6 })), mesh('whale-ball', () => at(ball(0.34), 0, 0, 0))); };
const ball = (r) => turn(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; }), (x, y) => (Math.abs(y) < r * 0.27 ? P.red : Math.abs(y) > r * 0.8 ? P.white : P.yellow), 24, 1.2);
const pail = (s) => [turn([[0, 0], [0.27, 0], [0.3, 0.14], [0.33, 0.34], [0.37, 0.52], [0.31, 0.52], [0.27, 0.4], [0, 0.4]], (x, y, z) => (y > 0.38 && Math.hypot(x, z) < 0.28 ? SKY : y > 0.14 && y < 0.34 ? P.cream : P.blue), 24), ...bent([[-0.35, 0.5, 0], [-0.22, 0.24, 0.32], [0.22, 0.24, 0.32], [0.35, 0.5, 0]], 0.022, P.walnut, { seg: 10, round: 5 })].map((g) => g.scale(s, s, s));
const pump = () => thing('pump', () => join(turn([[0, 0], [0.72, 0], [0.76, 0.06], [0.76, 0.16], [0.7, 0.22], [0, 0.22]], P.oak, 30),
  turn([[0.34, 0.2], [0.3, 0.32], [0.22, 0.42], [0.2, 1.2], [0.27, 1.28], [0.27, 1.62], [0.2, 1.72], [0, 1.72]], (x, y) => (y > 1.26 && y < 1.64 ? P.yellow : P.blue), 24), at(bead(0.2, P.red), 0, 1.86, 0),
  ...bent([[0, 1.45, 0.2], [0, 1.47, 0.5], [0, 1.36, 0.64], [0, 1.16, 0.66]], 0.1, P.blue, { seg: 10, round: 9 }), ...bent([[0, 1.62, -0.15], [0.05, 1.86, -0.5], [0.1, 1.7, -0.85], [0.12, 1.2, -1.02]], 0.06, P.red, { seg: 12, round: 7 }), at(bead(0.13, P.yellow, { n: 12, m: 6 }), 0.12, 1.15, -1.03), ...pail(0.85).map((g) => at(g, 0, 0.2, 0.68))));
function box(hex, hex2) { // boards round, posts in the corners
  const parts = [at(block(1.24, 0.08, 1.0, P.walnut), 0, 0.42, 0)];
  for (const [i, y] of [0.2, 0.5].entries()) for (const s of [-1, 1]) parts.push(at(block(1.4, 0.26, 0.09, i ? hex2 : hex, 0.04), 0, y, s * 0.56), at(block(1.1, 0.26, 0.09, i ? hex2 : hex, 0.04).rotateY(Math.PI / 2), s * 0.66, y, 0));
  for (const x of [-0.62, 0.62]) for (const z of [-0.5, 0.5]) parts.push(dowel([x, 0, z], [x, 0.72, z], 0.075, P.oak, 10));
  return parts;
}
const apples = () => [[-0.36, -0.22, 0.6], [0.04, -0.24, 0.63], [0.4, -0.18, 0.6], [-0.2, 0.18, 0.66], [0.22, 0.2, 0.65], [0.02, 0, 0.9]].flatMap(([x, z, y], i) => [at(bead(0.23, i % 3 === 1 ? '#c8382e' : P.red, { flat: 0.9, n: 14, m: 8 }), x, y, z), dowel([x, y + 0.18, z], [x + 0.03, y + 0.32, z], 0.022, P.walnut, 5), at(sawn(shapeOf([[0, 0], [0.09, 0.05], [0.18, 0], [0.09, -0.05]]), 0.03, P.green, { soft: 0 }).rotateZ(0.4), x + 0.03, y + 0.26, z)]);
const crate = () => thing('crate', () => join(...box(P.birch, P.beech), ...apples()));
const ballBox = () => thing('ballbox', () => join(...box(P.violet, '#a78bd6'), ...[[-0.36, -0.2, P.yellow], [0.06, -0.24, P.blue], [0.42, -0.14, P.green], [-0.18, 0.2, P.red], [0.26, 0.22, P.orange]].map(([x, z, hex]) => at(bead(0.25, hex, { flat: 1, n: 16, m: 9 }), x, 0.66, z)), at(ball(0.27).rotateZ(0.5), 0.04, 0.98, 0)));
export const outside = { whale: whaleOut, whaleBlock: () => new THREE.Group(), whaleDoor: () => new THREE.Group(), whalePump: pump, whaleCrate: crate, whaleBox: ballBox };

// ---------------------------------------------------------------- the room
const PINKS = ['#f4a3b6', '#ee8fa6', '#f8b7c5', '#f09bb0'];
function hull() {
  const R = WHALE.shape.ROOM, parts = [], w = R.x1 - R.x0, z = R.z0 - 0.3;
  // the back board, sawn to the whale's outline, tail up on the right
  const s = new THREE.Shape(); s.moveTo(-10.9, -2); s.lineTo(-10.9, 1.4); for (const x of [-10.4, -9.6, -8.4, -7, -5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.2, 6.8, 8.2, 9.3]) s.lineTo(x, topAt(x) + 0.05);
  s.bezierCurveTo(10.6, 4.0, 11.2, 5.0, 11.3, 6.0); s.bezierCurveTo(10.2, 6.1, 9.4, 6.9, 9.2, 8.2); s.bezierCurveTo(10.4, 7.6, 11.4, 7.6, 12.0, 7.9); s.bezierCurveTo(12.7, 7.4, 13.7, 7.2, 15.0, 7.6); s.bezierCurveTo(14.6, 6.5, 13.8, 5.9, 12.9, 5.8); s.bezierCurveTo(12.9, 3.4, 12.2, 1.0, 10.9, -0.4); s.lineTo(10.9, -2); s.closePath();
  parts.push(at(sawn(s, 0.4, P.blue, { layers: 5, soft: 0.05, curve: 14 }), 0, 0, z - 0.2));
  // pink boards on it, each cut to the curve of the back
  for (let i = 0; i < w; i++) { const x = R.x0 + i + 0.5, a = topAt(x - 0.47) - 0.45, b = topAt(x + 0.47) - 0.45; parts.push(at(sawn(shapeOf([[-0.475, 0], [0.475, 0], [0.475, b], [-0.475, a]]), 0.16, PINKS[(i * 3) % 4], { soft: 0.025, curve: 1 }), x, 0, z + 0.08)); }
  // the floor: boards of uneven length, and the belly under it all, down into the water
  for (let j = 0, z1 = R.z0; z1 < R.z1 - 0.01; j++, z1 += 1) for (let x = R.x0, k = j; x < R.x1 - 0.01; k++) { const l = Math.min(R.x1 - x, [3.4, 4.6, 2.8, 5.2][k % 4]); parts.push(at(sawn(plate(l - 0.04, 0.95, 0.04), 0.16, blend(PINKS[(k * 5 + j) % 4], P.cream, 0.3), { soft: 0.02, curve: 2 }).rotateX(-Math.PI / 2), x + l / 2, -0.08, z1 + 0.5)); x += l; }
  parts.push(at(sawn(plate(w + 1.5, R.z1 - R.z0 + 1.1, 2.4), 2.1, P.cream, { layers: 7, soft: 0.06, curve: 14 }).rotateX(-Math.PI / 2), 0, -1.22, 0.02));
  // low boards along the front, a wave cut in the top, a gap for the way out
  const gap = HOUSE_VIS.door.w / 2 + 0.28, L = w / 2 + 0.3 - gap; for (const e of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(0, -0.7); f.lineTo(L, -0.7); f.lineTo(L, 0.66); for (let i = 24; i >= 0; i--) f.lineTo((i / 24) * L, 0.56 + 0.1 * Math.cos((i / 24) * TAU * 3)); f.closePath(); const g = sawn(f, 0.28, P.blue, { layers: 5, soft: 0.03, curve: 1 }); if (e < 0) g.rotateY(Math.PI); parts.push(at(g, e * gap, 0, R.z1 + 0.28)); }
  // the tail end closes in a curve; the mouth end is open: a red lip with big block teeth on it
  const side = new THREE.Shape(); side.moveTo(-5.2, 0); side.lineTo(5.2, 0); side.lineTo(5.2, 0.62); side.bezierCurveTo(2.5, 0.7, -0.5, 1.4, -2.6, 2.6); side.bezierCurveTo(-3.8, 3.3, -4.6, 3.8, -5.2, 4.0); side.closePath();
  parts.push(at(sawn(side, 0.3, P.pink, { layers: 5, soft: 0.03, curve: 14, back: P.blue }).rotateY(-Math.PI / 2), R.x1 + 0.2, 0, 0));
  parts.push(...bent([[R.x0 - 0.3, 0.3, -5.0], [R.x0 - 0.62, 0.24, -2], [R.x0 - 0.66, 0.2, 1.5], [R.x0 - 0.3, 0.24, 5.0]], 0.3, P.red, { seg: 26, round: 12 }));
  for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, zz = -4.4 + u * 9.0; parts.push(at(block(1.1, i % 2 ? 0.95 : 1.12, 0.5, i % 2 ? P.white : P.cream, 0.14).rotateY(Math.PI / 2), R.x0 - 0.28 - Math.sin(u * Math.PI) * 0.26, 0.85, zz)); }
  return join(parts);
}
function bones() {
  const R = WHALE.shape.ROOM, parts = [];
  for (const x of [-8.7, -4.2, 4.5, 9.0]) { const t = topAt(x); parts.push(...bent([[x, 0, -4.8], [x, t * 0.5, -4.86], [x, t - 1.7, -4.45], spineAt(x)], 0.16, P.birch, { seg: 22, round: 10 }), at(turn([[0.3, 0], [0.3, 0.1], [0.2, 0.2], [0, 0.2]], P.oak, 18), x, 0, -4.75)); }
  const X = Array.from({ length: 27 }, (_, i) => -9.4 + i * 0.72); parts.push(...bent(X.filter((_, i) => i % 3 === 0 || i === 26).map(spineAt), 0.1, P.oak, { seg: 60, round: 8 }));
  X.forEach((x, i) => parts.push(at(bead(0.24 - Math.abs(x) * 0.006, i % 2 ? P.birch : P.cream, { flat: 0.62, n: 14, m: 8 }).rotateZ(Math.PI / 2 + (topAt(x + 0.3) - topAt(x - 0.3)) / 0.6), ...spineAt(x))));
  // portholes with something swimming by
  [[-6.4, P.orange], [-1.9, P.yellow]].forEach(([x, hex], i) => {
    parts.push(at(hoop(0.72, 0.98, 0.24, P.cream), x, 3.0, R.z0 - 0.04), at(sawn(disc(0.76), 0.06, i ? '#8fd0ea' : P.sky, { curve: 22 }), x, 3.0, R.z0 - 0.04)); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; parts.push(at(bead(0.055, P.walnut, { n: 8, m: 5 }), x + Math.cos(a) * 0.85, 3 + Math.sin(a) * 0.85, R.z0 + 0.09)); }
    const fish = i ? sawn(starOf(5, 0.42), 0.1, hex) : sawn(shapeOf([[-0.5, 0.22], [-0.3, 0], [-0.5, -0.22], [-0.05, -0.05], [0.12, -0.24], [0.36, -0.16], [0.5, 0], [0.36, 0.16], [0.12, 0.24], [-0.05, 0.05]]), 0.1, hex); parts.push(at(fish, x, 2.95 + i * 0.05, R.z0 + 0.06)); if (!i) parts.push(at(sawn(disc(0.045), 0.03, P.ink, { curve: 8 }), x + 0.3, 3.0, R.z0 + 0.12)); });
  // the blowhole, seen from under it: a fat blue ring tied to the spine
  const [hx, hy, hz] = WHALE.hole; parts.push(at(turn([[0.66, 0], [0.98, 0], [1.08, 0.1], [1.08, 0.24], [0.98, 0.34], [0.72, 0.34], [0.66, 0.26], [0.66, 0]], P.navy, 34), hx, hy - 0.17, hz));
  for (const s of [-1, 1]) parts.push(dowel([hx + s * 0.85, hy, hz - 0.25], [hx + s * 1.1, spineAt(hx)[1], -3.1], 0.08, P.oak, 8));
  return join(parts);
}
function run() { // the marble run: two rails, pegs in the wall, a funnel to start it and a cup to end it
  const n = 150, parts = [], pts = Array.from({ length: n + 1 }, (_, i) => along(WHALE.run, i / n)), hue = (i) => RAINBOW[Math.min(6, Math.floor((i / n) * 7))], low = V.marble * 0.78, rail = 0.034;
  for (const s of [-1, 1]) for (let c = 0; c < 7; c++) { const a = Math.round((c / 7) * n), b = Math.round(((c + 1) / 7) * n), some = pts.slice(a, b + 1).filter((_, i, q) => i % 3 === 0 || i === q.length - 1).map(([x, y, z]) => [x, y - low, z + s * 0.12]); parts.push(...bent(some, rail, hue(a), { seg: 26, round: 6 })); }
  for (let i = 4; i < n * 0.86; i += 7) { const [x, y, z] = pts[i]; parts.push(dowel([x, y - low - 0.05, z + 0.12], [x, y - low - 0.05, -5.05], 0.03, P.birch, 6)); }
  const [fx, fy, fz] = WHALE.run[0], [cx, cy, cz] = WHALE.run.at(-1);
  parts.push(at(turn([[0.2, 0], [0.24, 0.02], [0.52, 0.42], [0.46, 0.42], [0.2, 0.06]], P.red, 26), fx, fy + 0.12, fz), dowel([fx, fy + 0.3, fz - 0.3], [fx, fy + 0.3, -5.05], 0.05, P.birch, 8));
  parts.push(at(cup(0.3, 0.3, cy - 0.3, P.orange, 22), cx, 0, cz), at(turn([[0.2, 0], [0.3, 0], [0.44, 0.34], [0.38, 0.34], [0.2, 0.06]], P.yellow, 26), cx, cy - 0.32, cz));
  return join(parts);
}
function tongue() {
  const T = V.tongue, h = T.half, n = T.n, w = WHALE.tongue, parts = [], [ox, oz] = TONGUE_AT;
  const cross = [[-h, -0.1], [-h, 0.2], [-h * 0.92, 0.3], [-h * 0.8, 0.3], [-h * 0.6, 0.07], [-0.07, 0], [0.07, 0], [h * 0.6, 0.07], [h * 0.8, 0.3], [h * 0.92, 0.3], [h, 0.2], [h, -0.1], [-h, -0.1]], rows = tread(w, cross, n, TONGUE_AT, tip);
  parts.push(quads(rows, (i, j) => (j === 5 ? '#c83a55' : j < 3 || j > 7 ? '#d9455f' : '#f0708a'), { crease: 0.8 }));
  const end = rows[n], mid = along(w, 1); parts.push(quads([end, end.map(() => [mid[0] - ox, mid[1] - 0.02, mid[2] - oz])], () => '#d9455f'));   // the tip closed
  for (const k of [0.26, 0.42, 0.58, 0.72]) { const [x, y, z] = along(w, k); if (y > 0.5) parts.push(at(turn([[0, 0], [0.34, 0], [0.34, 0.08], [0.16, 0.18], [0.13, y - 0.24], [0.26, y - 0.12], [0, y - 0.12]], P.birch, 18), x - ox, 0, z - oz)); }
  // a stair of three big blocks, and a landing
  WHALE.steps.slice(1).forEach(([x, y, z], i) => { const hex = [P.yellow, P.green, P.blue][i], d = i === 2 ? 1.25 : 0.72; parts.push(at(block(1.5, y, d, hex, 0.07), x - ox, y / 2, z - oz - (i === 2 ? 0.24 : 0)), at(block(1.5, 0.1, d + 0.06, P.birch, 0.04), x - ox, y - 0.04, z - oz - (i === 2 ? 0.24 : 0))); for (const u of [-0.4, 0.4]) if (i < 3) parts.push(at(sawn(i % 2 ? starOf(5, 0.2) : disc(0.16), 0.04, P.cream, { curve: 12 }), x - ox + u, y - 0.46, z - oz + 0.36 + (i === 2 ? 0.03 : 0))); });
  return join(parts);
}
function drum() {
  const D = WHALE.drum, r = D.r, y = D.y, parts = [], n = 24;
  parts.push(turn([[0, 0], [r * 0.9, 0], [r * 0.94, 0.06], [r * 0.94, 0.16], [r * 0.9, 0.16], [r * 0.9, y - 0.12], [r, y - 0.12], [r + 0.06, y - 0.06], [r + 0.06, y + 0.04], [r - 0.02, y + 0.07], [r - 0.06, y - 0.02], [r * 0.9, y - 0.5]], (x, h, z) => (h < 0.16 || (h > y - 0.13 && Math.hypot(x, z) > r * 0.9) ? P.yellow : P.red), 48));
  for (let i = 0; i < n; i++) { const p = (k, h) => { const a = (k / n) * TAU; return [Math.cos(a) * r * 0.93, h, Math.sin(a) * r * 0.93]; }; parts.push(dowel(p(i, i % 2 ? 0.16 : y - 0.12), p(i + 1, i % 2 ? y - 0.12 : 0.16), 0.03, P.cream, 6)); }
  return join(parts);
}
function ladder() {
  const L = rungLine(11), parts = []; for (const j of [0, 2]) parts.push(...bent(L.map((q) => q[j]), 0.1, P.birch, { seg: 40, round: 10 }));
  L.slice(1).forEach((q, i) => { const a = RAINBOW[i % 7], out = (k) => q[1].map((v, d) => v + (q[k][d] - v) * 1.24); parts.push(dowel(out(0), out(2), 0.07, a, 10), ...[0, 2].map((k) => at(bead(0.12, a, { n: 10, m: 6 }), ...out(k)))); });
  return join(parts);
}
function exitDoor() {
  const D = HOUSE_VIS.door, r = D.w / 2, h = D.h - r, frame = arch(r + 0.26, h), hole = new THREE.Path(); hole.moveTo(-r, 0); hole.lineTo(-r, h); hole.absarc(0, h, r, Math.PI, 0, true); hole.lineTo(r, 0); hole.closePath(); frame.holes.push(hole);
  return join(at(sawn(frame, 0.34, P.birch, { layers: 5, soft: 0.03, curve: 20 }), 0, 0, 0), at(sawn(arch(r - 0.06, h - 0.04), 0.12, P.red, { curve: 18 }).translate(r - 0.06, 0, 0).rotateY(-1.15), -r + 0.06, 0.02, 0),
    at(sawn(plate(1.7, 1.0, 0.45), 0.07, P.teal, { curve: 10 }).rotateX(-Math.PI / 2), 0, 0.03, -0.85), at(sawn(plate(1.4, 0.72, 0.34), 0.08, P.cream, { curve: 10 }).rotateX(-Math.PI / 2), 0, 0.035, -0.85));
}

export { SKIN, LIGHT, makeIsle } from './wood.js';
export const kinds = {
  whaleShell: () => { const g = new THREE.Group(); g.add(mesh('in-hull', hull), mesh('in-bones', bones), mesh('in-run', run)); return addMarbles(g, (hex) => mesh('in-marble' + hex, () => bead(V.marble, hex, { flat: 1, n: 16, m: 9 }))); },
  whaleBlock: () => new THREE.Group(), exitDoor: () => thing('in-exit', exitDoor),
  whaleTongue: () => addWater(thing('in-tongue', tongue)), whaleLadder: () => thing('in-ladder', ladder),
  whaleDrum: () => { const g = thing('in-drum', drum), r = WHALE.drum.r * 0.96, skin = mesh('in-skin', () => faces(dish(r), (x, y, z) => { const d = Math.hypot(x, z) / r; return d < V.target[0] ? P.red : d < V.target[1] ? P.white : d < V.target[2] ? P.sky : P.cream; }, 1.2)); skin.position.y = WHALE.drum.y; skin.scale.y = 0.02; g.add(skin); g.userData.skin = skin; return g; },
};
export { gloss, buildCarry };
