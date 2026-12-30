// The open sea in painted wood: a toy theatre's. Waves sawn from board with their plywood edge showing, a fish and its stick, a gull with
// hinged wings, and Games Isle seen from out at sea with the whale on top. The same names as clayvoyage.js.
import * as THREE from '../../../vendor/three.module.js';
import { join } from '../../../shared/looks/stuff.js';
import { P, coat, sawn, disc, bead, turn, dowel, faces } from '../../../shared/looks/wood.js';
import { TAU } from '../../../shared/looks/maths.js';
import { buildBoat } from '../dock.js';
import { kinds, once, mesh, gloss, rigBoat } from './wood.js';
import { whaleOut } from './woodwhale.js';

const at = (g, x, y, z) => g.translate(x, y, z);
export const bedMat = coat({ color: '#2a6fae', vertexColors: false }, { scale: 0.3 }), tints = ['#ffffff', '#dcefff', '#c2dcf4'], waveMat = gloss, stern = 1.0;
// One board, two curling crests cut in its top; the white of the crest is a second, thinner board pegged on the front.
export const wave = () => once('sea-wave', () => {
  const W = 1.95, top = (s, lift) => { for (const x of [-W, 0]) { s.bezierCurveTo(x + 0.55, -0.1 + lift, x + 0.7, 0.72 + lift, x + 1.3, 0.72 + lift); s.bezierCurveTo(x + 1.75, 0.72 + lift, x + 1.8, 0.3 + lift, x + 1.5, 0.26 + lift); s.bezierCurveTo(x + 1.55, 0.02 + lift, x + 1.75, -0.1 + lift, x + W, -0.1 + lift); } };
  const board = new THREE.Shape(); board.moveTo(-W, -1.1); board.lineTo(-W, -0.1); top(board, 0); board.lineTo(W, -1.1); board.closePath();
  const foam = new THREE.Shape(); foam.moveTo(-W, -0.3); foam.lineTo(-W, -0.1); top(foam, 0); foam.lineTo(W, -0.3);
  for (const x of [0, -W]) { foam.bezierCurveTo(x + 1.6, -0.3, x + 1.32, -0.05, x + 1.28, 0.2); foam.bezierCurveTo(x + 1.26, 0.36, x + 1.4, 0.46, x + 1.3, 0.52); foam.bezierCurveTo(x + 0.85, 0.52, x + 0.62, -0.3, x, -0.3); }
  foam.closePath();
  return join(sawn(board, 0.26, '#4fb0dc', { layers: 3, soft: 0.02, curve: 5 }), at(sawn(foam, 0.08, P.white, { soft: 0.015, curve: 5 }), 0, 0, 0.17));
});
export const boat = () => rigBoat(buildBoat());
export const fish = () => mesh('sea-fish', () => {
  const s = new THREE.Shape(); s.moveTo(-1.05, 0.46); s.quadraticCurveTo(-0.8, 0, -1.05, -0.46); s.quadraticCurveTo(-0.62, -0.32, -0.46, -0.1); s.bezierCurveTo(-0.1, -0.58, 0.6, -0.48, 0.8, 0); s.bezierCurveTo(0.6, 0.48, -0.1, 0.58, -0.46, 0.1); s.quadraticCurveTo(-0.62, 0.32, -1.05, 0.46);
  const fin = new THREE.Shape(); fin.moveTo(0.05, 0.02); fin.quadraticCurveTo(-0.25, -0.05, -0.36, -0.34); fin.quadraticCurveTo(0.08, -0.36, 0.22, -0.06); fin.closePath();
  const band = (x, h) => { const b = new THREE.Shape(); b.moveTo(x - 0.07, -h); b.quadraticCurveTo(x + 0.05, 0, x - 0.07, h); b.lineTo(x + 0.07, h); b.quadraticCurveTo(x + 0.19, 0, x + 0.07, -h); b.closePath(); return b; };
  const parts = [sawn(s, 0.24, P.orange, { layers: 3, soft: 0.04, curve: 8 }), dowel([-0.1, -0.35, 0], [-0.1, -2.3, 0], 0.05, P.birch, 8)];
  for (const k of [0, 1]) { // the same on both sides
    const side = [at(sawn(band(-0.12, 0.33), 0.03, P.cream, { soft: 0.005, curve: 5 }), 0, 0, 0.125), at(sawn(band(0.2, 0.35), 0.03, P.cream, { soft: 0.005, curve: 5 }), 0, 0, 0.125), at(sawn(fin, 0.07, P.red, { soft: 0.015, curve: 6 }), 0.02, 0.02, 0.17), at(sawn(disc(0.12), 0.05, P.white, { curve: 12 }), 0.5, 0.12, 0.14), at(sawn(disc(0.06), 0.04, P.ink, { curve: 10 }), 0.52, 0.12, 0.18)];
    parts.push(...side.map((g) => (k ? mirror(g) : g)));
  }
  return join(parts).rotateY(-Math.PI / 2);
});
// The other side of a flat thing: turned over front to back, its faces still looking out.
function mirror(g) { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (const [a, k] of [[p, 3], [n, 3], [c, 3]]) for (let i = 0; i < a.count; i += 3) for (let j = 0; j < k; j++) { const u = a.array[(i + 1) * k + j]; a.array[(i + 1) * k + j] = a.array[(i + 2) * k + j]; a.array[(i + 2) * k + j] = u; } for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); } return g; }
export function gull() { // turned on a lathe, its wings sawn from thin board and hinged at the shoulder
  const g = new THREE.Group();
  g.add(mesh('sea-gull', () => join(turn([[0, -0.62], [0.09, -0.6], [0.2, -0.3], [0.24, 0], [0.19, 0.28], [0.13, 0.38], [0, 0.4]], P.white, 18, 1).rotateX(Math.PI / 2), at(bead(0.2, P.white, { flat: 1, n: 16 }), 0, 0.17, 0.42), at(turn([[0, 0], [0.075, 0], [0.02, 0.3], [0, 0.3]], P.orange, 10).rotateX(Math.PI / 2), 0, 0.15, 0.58), ...[-1, 1].map((s) => at(bead(0.04, P.ink, { n: 8, m: 5 }), s * 0.15, 0.24, 0.52)))));
  g.userData.wings = [-1, 1].map((s) => {
    const w = mesh('sea-wing' + s, () => { const p = new THREE.Shape(); p.moveTo(0, 0.26); p.quadraticCurveTo(0.8, 0.4, 1.55, -0.12); p.quadraticCurveTo(0.8, -0.2, 0, -0.26); p.closePath(); return faces(sawn(p, 0.07, P.white, { soft: 0.015 }), (x) => (x > 1.0 ? P.navy : x > 0.82 ? P.sky : P.white)).rotateX(-Math.PI / 2).rotateY(s < 0 ? Math.PI : 0); });
    w.position.x = s * 0.14; g.add(w); return w;
  });
  return g;
}
export function far(own = true) { // two sheets of ply for the island, a hill, toy trees, and the whale to steer by
  const g = new THREE.Group(), put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); };
  const sheet = (a, b, top, thick, hex, layers) => { const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const u = (i / 60) * TAU, k = 1 + 0.05 * Math.sin(u * 3 + 0.6); s[i ? 'lineTo' : 'moveTo'](Math.cos(u) * a * k, Math.sin(u) * b * k); } return at(sawn(s, thick, hex, { layers, soft: 0.05, curve: 1 }).rotateX(-Math.PI / 2), 0, top - thick / 2, 0); };
  put(mesh('sea-land', () => join(sheet(11.6, 6.6, 0.75, 1.9, P.birch, 7), sheet(10.2, 5.6, 1.15, 0.4, P.green, 3), at(sheet(4.6, 2.2, 1.5, 0.35, P.lime, 3), -4.6, 0, -2.2), at(sheet(3, 1.5, 1.85, 0.35, '#c9df8c', 3), -4.8, 0, -2.4))), 0, 0, 0);
  if (own) { put(whaleOut(), 1.6, 1.15, 0.6, 0.72); put(kinds.pairsTable(), -4.2, 1.15, 2.6, 0.9); }
  [['treeOak', -7.4, 1.15, 0.8, 1.5], ['treePine', -4.8, 1.85, -2.4, 1.7], ['treeFat', 7.6, 1.15, -0.6, 1.4], ['treePalmTall', 8.4, 1.15, 1.9, 1.3], ['treePine', 4.6, 1.15, -3, 1.5]].forEach(([k, x, y, z, s]) => put(kinds[k]({ s, x }), x, y, z));
  return g;
}
