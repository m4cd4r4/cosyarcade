// The open sea in felt: scalloped waves with a line of stitches, a fish and a gull cut from two sheets and sewn together.
// The same names as clayvoyage.js.
import * as THREE from '../../../vendor/three.module.js';
import { paint, blend, join, ball, lumpy } from '../../../shared/looks/stuff.js';
import { F, felt, cut, sew, stitch, button, pompom } from '../../../shared/looks/felt.js';
import { buildBoat } from '../dock.js';
import { once, sewBoat } from './felt.js';
import { kinds } from './felthome.js';

const wool = felt(), flat = { dark: 0 }, mesh = (key, make) => { const m = new THREE.Mesh(once(key, make), wool); m.castShadow = m.receiveShadow = true; return m; };
export const bedMat = felt({ color: '#3a659f', vertexColors: false }, { scale: 0.4, fuzz: 0.1 }), tints = ['#ffffff', '#dceef8', '#c3dcf2'], waveMat = wool, stern = 1.0;
export const wave = () => once('sea-wave', () => {
  const s = new THREE.Shape(); s.moveTo(-1.95, -1.1); s.lineTo(-1.95, -0.1); for (let i = 0; i < 3; i++) { const x = -1.95 + i * 1.3; s.bezierCurveTo(x + 0.1, 0.62 + (i === 1 ? 0.25 : 0), x + 1.2, 0.62 + (i === 1 ? 0.25 : 0), x + 1.3, -0.1); } s.lineTo(1.95, -1.1); s.closePath();
  const crest = (i, k) => Array.from({ length: 9 }, (_, j) => { const u = j / 8, x = -1.95 + i * 1.3 + 0.12 + u * 1.06; return [x, -0.08 + Math.sin(u * Math.PI) * (0.42 + (i === 1 ? 0.19 : 0)) - k, 0.13]; });
  return join(paint(cut(s, 0.2, F.sky, { curve: 8, amp: 0.04 }), (x, y) => blend('#3f7db3', '#8fd0d8', (y + 0.8) / 1.2), flat), ...[0, 1, 2].flatMap((i) => sew(crest(i, 0.05), { step: 0.22, long: 0.6, r: 0.036, hex: '#fffaf0' })));
});
export const boat = () => sewBoat(buildBoat());
export const fish = () => mesh('sea-fish', () => {
  const s = new THREE.Shape(); s.moveTo(-0.95, 0.38); s.quadraticCurveTo(-0.72, 0, -0.95, -0.38); s.quadraticCurveTo(-0.55, -0.3, -0.42, -0.08); s.bezierCurveTo(-0.1, -0.5, 0.55, -0.42, 0.72, 0); s.bezierCurveTo(0.55, 0.42, -0.1, 0.5, -0.42, 0.08); s.quadraticCurveTo(-0.55, 0.3, -0.95, 0.38);
  const rim = [[-0.36, -0.08], [-0.05, -0.32], [0.32, -0.3], [0.6, 0], [0.32, 0.3], [-0.05, 0.32], [-0.36, 0.08]];
  const g = join(paint(cut(s, 0.34, F.coral, { soft: 0.1, amp: 0.03 }), (x) => (Math.sin(x * 12) > 0.45 ? F.ochre : F.coral), flat), ...[-1, 1].flatMap((k) => [...sew(rim.map(([x, y]) => [x, y, k * 0.17]), { step: 0.16, long: 0.55, r: 0.022 }), ...button(0.1, '#ffffff', F.ink).map((b) => b.rotateX(k * Math.PI / 2).translate(0.42, 0.08, k * 0.17))]));
  return g.rotateY(-Math.PI / 2);
});
export function gull() {
  const g = new THREE.Group(), white = '#fffaf2';
  g.add(mesh('sea-gull', () => join(paint(lumpy(ball(0.3, 0.75, 0.7, 1.5, 12, 8), 0.02, 3), white, flat), paint(ball(0.19, 1, 1, 1, 10, 8).translate(0, 0.17, 0.42), white, flat), paint(new THREE.ConeGeometry(0.07, 0.26, 6).rotateX(Math.PI / 2).translate(0, 0.14, 0.68), F.ochre, flat), ...[-1, 1].map((s) => paint(ball(0.035, 1, 1, 1, 6, 4).translate(s * 0.14, 0.22, 0.53), F.ink, flat)))));
  g.userData.wings = [-1, 1].map((s) => {
    const w = mesh('sea-wing' + s, () => { const p = new THREE.Shape(); p.moveTo(0, 0.26); p.quadraticCurveTo(0.8, 0.36, 1.5, -0.1); p.quadraticCurveTo(0.8, -0.16, 0, -0.26); p.closePath(); return join(cut(p, 0.07, white), stitch([0.9, 0.12, 0.05], [1.2, 0, 0.05], 0.025, F.lilac), stitch([0.7, 0.02, 0.05], [1.05, -0.06, 0.05], 0.025, F.lilac)).rotateX(-Math.PI / 2).rotateY(s < 0 ? Math.PI : 0); });
    w.position.x = s * 0.14; g.add(w); return w;
  });
  return g;
}
export function far(own = true) {
  const g = new THREE.Group(), put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); };
  put(mesh('sea-land', () => join(paint(lumpy(ball(11, 1.05, 0.14, 0.6, 30, 10), 0.2, 0.5), '#f6e4c0', flat), paint(lumpy(ball(9.2, 1.05, 0.22, 0.58, 30, 14), 0.4, 0.4, 2).translate(0, 0.5, -0.4), (x, y) => blend('#82ad5e', '#b5d48a', y / 2), flat), ...pompom(1.1, ['#c45f78', '#ec8c98', '#f6abb0', '#ffd0cb'], 3).map((p) => p.translate(-8, 1.6, 0.4)))), 0, 0, 0);
  if (own === 'home') put(kinds.house(), 0.4, 2.0, 0.6, 0.95);
  else if (own) [['quokka', -3.2, 0.9], ['kookaburra', 3.4, 0.7], ['emu', 0.2, -1.2]].forEach(([resident, x, z]) => { const h = kinds.hut({ resident }); h.userData.plot.visible = false; put(h, x, 1.95, z, 0.95); });
  [['treeOak', -5.8, 0.6, 1.4], ['treePalmTall', 7, 0.7, 1.5], ['treePine', 5.6, -1.6, 1.4], ['treePine', -2, -2.6, 1.4]].forEach(([k, x, z, s]) => put(kinds[k]({ s, x }), x, 1.7 - Math.abs(x) * 0.09, z));
  return g;
}
