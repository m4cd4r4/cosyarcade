// The open sea in clay: what the boat meets on its way to or from an island moulded in clay (or one with no look yet: far(false) leaves the house out).
//   bedMat, tints, wave, waveMat   the sea bed, and one toy-theatre wave: a flat lump whose white crest curls over
//   boat, stern                 the boat alone, and how high its deck is where the cat stands
//   fish, gull, far             a jumping fish, a gull (userData.wings), and the island seen from out at sea
import * as THREE from '../../../vendor/three.module.js';
import { lumpy, paint, blend, join, ball, sausage } from '../../../shared/looks/stuff.js';
import { K, clay, slab } from '../../../shared/looks/clay.js';
import { buildBoat } from '../dock.js';
import { kinds, mouldBoat, mould, roll, solid } from './clay.js';

export const bedMat = clay({ color: '#1f66b4', vertexColors: false }, { scale: 0.3 }), tints = ['#ffffff', '#e2f1ff', '#cfe6fb'], waveMat = solid, stern = 1.0;
const flat = { dark: 0 }, mesh = (key, make) => { const m = new THREE.Mesh(mould(key, make), solid); m.castShadow = m.receiveShadow = true; return m; };
export const wave = () => mould('sea-wave', () => {
  const s = new THREE.Shape(); s.moveTo(-1.95, -1.1); s.bezierCurveTo(-1.05, -0.75, -0.6, 0.72, 0.35, 0.82); s.bezierCurveTo(1.0, 0.88, 1.2, 0.42, 0.86, 0.18); s.bezierCurveTo(0.8, 0.5, 0.36, 0.46, 0.4, 0.05); s.bezierCurveTo(0.45, -0.45, 1.2, -0.8, 1.95, -1.1); s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -0.17);
  return join(paint(lumpy(body, 0.05, 1.8, 3), (x, y) => blend(K.water[0], K.water[2], (y + 0.8) / 1.5), flat), roll([[-0.95, 0.02, 0], [-0.35, 0.68, 0.02], [0.35, 0.93, 0.03], [0.98, 0.72, 0.03], [1.0, 0.3, 0.03], [0.74, 0.24, 0.03]], 0.14, '#f4fdff', { seg: 12, round: 6 }));
});
export function boat() { const b = buildBoat(); mouldBoat(b); return b; }
export const fish = () => mesh('sea-fish', () => join(
  paint(lumpy(ball(0.42, 0.62, 0.85, 1.35, 14, 10), 0.03, 3), (x, y, z) => (Math.sin(z * 11) > 0.35 ? K.mustard : K.coral), flat),
  ...[-1, 1].map((s) => paint(ball(0.24, 0.35, 0.6, 1.1, 8, 6).rotateX(s * 0.75).translate(0, s * 0.17, -0.72), K.mustard, flat)), paint(ball(0.2, 0.3, 0.8, 1, 8, 6).translate(0, 0.4, -0.05), K.mustard, flat),
  ...[-1, 1].flatMap((s) => [paint(ball(0.1, 0.6, 1, 1, 8, 6).translate(s * 0.22, 0.1, 0.34), '#ffffff', flat), paint(ball(0.055, 0.6, 1, 1, 6, 5).translate(s * 0.27, 0.1, 0.37), '#2b2340', flat)])));
export function gull() {
  const g = new THREE.Group(), white = '#fffaf2';
  g.add(mesh('sea-gull', () => join(paint(ball(0.3, 0.75, 0.7, 1.5, 12, 8), white, flat), paint(ball(0.19, 1, 1, 1, 10, 8).translate(0, 0.17, 0.42), white, flat), paint(ball(0.08, 0.7, 0.6, 1.9, 7, 5).translate(0, 0.14, 0.64), K.mustard, flat), ...[-1, 1].map((s) => paint(ball(0.035, 1, 1, 1, 6, 4).translate(s * 0.14, 0.22, 0.53), '#2b2340', flat)))));
  g.userData.wings = [-1, 1].map((s) => { const w = mesh('sea-wing' + s, () => paint(sausage([[0, 0, 0], [s * 0.7, 0.16, 0.04], [s * 1.45, 0.02, -0.2]], 0.22, 0.09, { seg: 7, round: 7 }).scale(1, 0.4, 1), (x) => blend(white, '#8a94b8', (Math.abs(x) - 0.75) * 1.4), flat)); w.position.x = s * 0.14; g.add(w); return w; });
  return g;
}
export function far(home = true) {
  const g = new THREE.Group(), put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); };
  put(mesh('sea-land', () => join(paint(slab(11.5, 6.5, 0.7, 2.2, 5, { rings: 4, n: 48 }), '#f6d9a2', flat), paint(lumpy(ball(9.2, 1.05, 0.2, 0.58, 28, 14), 0.5, 0.4, 2).translate(0, 0.5, -0.4), (x, y) => blend('#5c9f52', '#a9cf5c', y / 2), flat))), 0, 0, 0);
  if (home) put(kinds.house(), 0.4, 2.1, 0.4);
  [['treeOak', -5.4, 1.2, 1.5], ['treePalmTall', 6.6, 0.9, 1.7], ['treeFat', 4.2, -2, 1.7], ['treePine', -3.4, -2.4, 1.7], ['treePalm', -7.6, 1.5, 1.5]].forEach(([k, x, z, s]) => put(kinds[k]({ s, x }), x, 1.6 - Math.abs(x) * 0.09, z));
  return g;
}
