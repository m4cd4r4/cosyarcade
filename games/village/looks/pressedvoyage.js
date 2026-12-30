// The open sea out of the flower press: round blue petals standing in rows, a fish and a gull folded from one sheet each.
// The same names as clayvoyage.js.
import * as THREE from '../../../vendor/three.module.js';
import { stuff, paint, join, pat } from '../../../shared/looks/stuff.js';
import { petalSkin } from '../../../shared/looks/pressed-art.js';
import { buildBoat } from '../dock.js';
import { kinds, foldBoat, leaf3, skinned, once, card, PAPER } from './pressed.js';

export const bedMat = stuff({ color: '#4a95e6', roughness: 0.8, envMapIntensity: 0.3 }, { grain: PAPER, scale: 0.4, bump: 0.8, tone: 0.12, glow: 0.3 }), tints = ['#ffffff', '#dcecff', '#b9dcff', '#9ccbff'], stern = 0.54;
export const waveMat = skinned(petalSkin({ foot: '#3f86dc', low: '#5fa6ef', tip: '#b4dcff', vein: '#1f55a8', edge: '#1f58b0', rim: 0.25 }));
const sheet = stuff({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.3 }, { grain: PAPER, scale: 0.8, bump: 0.8, tone: 0.12, glow: 0.35, through: 0.4 });
const flat = { dark: 0 };
export const wave = () => once('sea-wave', () => join([[0, 0.12, 1], [-0.56, 0.05, 0.96], [0.56, 0.05, 0.94], [-1.08, -0.03, 0.88], [1.08, -0.03, 0.9]].map(([tilt, z, s], i) => paint(leaf3(2.3 * s, 0.62, 'shell', { cup: 0.3, curl: 0.3, nv: 8, tip: 1.5 }).rotateX(-Math.PI / 2).rotateZ(-tilt).translate(tilt * 0.25, -0.95, z), ['#ffffff', '#dbeaff', '#c3dcff'][(i + 1) >> 1], flat))));   // a half flower: five petals fanned from one foot
export function boat() { const b = buildBoat(); foldBoat(b); return b; }
// flat facets: [three corners, colour], each lit on its own as a crease is
function folded(key, facets) {
  const make = () => {
    const g = new THREE.BufferGeometry(), pos = [], col = [], c = new THREE.Color();
    for (const [tri, hex] of facets()) { c.set(hex); for (const p of tri) { pos.push(...p); col.push(c.r, c.g, c.b); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  };
  const m = new THREE.Mesh(once(key, make), sheet); m.castShadow = m.receiveShadow = true; return m;
}
export const fish = () => folded('sea-fish', () => [-1, 1].flatMap((s) => {
  const nose = [0, 0, 0.8], top = [0, 0.5, 0.05], low = [0, -0.42, 0.1], side = [s * 0.3, 0.02, 0.1], end = [0, 0, -0.55];
  return [[[nose, top, side], '#ffb54a'], [[nose, side, low], '#f58a3c'], [[top, end, side], '#f7a043'], [[low, side, end], '#e9743a'], [[[0, 0, -0.4], [s * 0.05, 0.42, -1.0], [0, 0, -0.78]], '#ffd27a'], [[[0, 0, -0.4], [0, 0, -0.78], [s * 0.05, -0.4, -1.0]], '#ffc35e']];
}));
export function gull() {
  const g = new THREE.Group();
  g.userData.wings = [-1, 1].map((s) => { const w = folded('sea-wing' + s, () => [[[[0, 0, 0.35], [s * 0.85, 0.12, 0.12], [0, 0, -0.35]], '#ffffff'], [[[s * 0.85, 0.12, 0.12], [s * 1.65, 0, -0.32], [0, 0, -0.35]], '#dfe8f6']]); w.position.x = s * 0.06; g.add(w); return w; });
  g.add(folded('sea-gull', () => [-1, 1].flatMap((s) => [[[[0, 0.1, 0.5], [s * 0.12, 0, 0], [0, -0.22, 0]], '#fffdf6'], [[[0, 0.1, 0.5], [0, 0.12, -0.9], [s * 0.12, 0, 0]], '#eef2fa'], [[[0, 0.1, 0.45], [0, 0.34, 0.62], [s * 0.07, 0.12, 0.6]], '#fffdf6'], [[[0, 0.34, 0.62], [0, 0.2, 0.95], [s * 0.05, 0.14, 0.62]], '#f5b53a']])));
  return g;
}
export function far() {
  const g = new THREE.Group(), put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); };
  const disc = (rx, rz, y, hex, n) => paint(pat((a) => (1 / Math.hypot(Math.cos(a) / rx, Math.sin(a) / rz)) * (1 + 0.02 * Math.sin(a * 13 + n) + 0.014 * Math.sin(a * 31 + n)), [[0.01, y], [0.6, y], [1, y + 0.05], [1, y - 0.2]], 90), hex, flat);
  const land = new THREE.Mesh(once('sea-land', () => join(disc(12.6, 7.4, 0.35, '#9cc4dc', 1), disc(12, 7, 0.6, '#e3c79a', 2), disc(11.4, 6.5, 0.85, '#fffaf0', 3), disc(10, 5.5, 1.05, '#a9c46c', 4))), card); land.castShadow = land.receiveShadow = true;
  put(land, 0, 0, 0); put(kinds.stable(), 0.5, 1.05, -0.4, 0.95);
  [['treePalm', -6.4, 0.6], ['treePalmTall', 6.6, -0.4], ['treePalm', 8.6, 1.4], ['treePine', -8.6, 1.2], ['treePalmTall', -4.2, -2.4]].forEach(([k, x, z]) => put(kinds[k]({ x }), x, 1.05, z, 0.95));
  return g;
}
