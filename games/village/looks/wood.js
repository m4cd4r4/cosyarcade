// Games Isle as a big painted wooden toy: a lawn of stained planks on a plywood beach, a toy train track for paths, trees that are
// bead towers and ring stackers, and a toy theatre's sea, rows of cut-out waves that slide left and right by turns.
//   SKIN, LIGHT        what every small thing drawn elsewhere wears (dress.js), and the island's air and sun
//   kinds[kind](p)     the big things of the island, made here in place of the pack models and gamesprops.js
//   store, HERE, parts what the worker sends ahead (maker.js): shapes, the kinds only the game can make, the dock's
//   makeIsle           the boards, the track, the hills of stacked plywood, the sea, the planting
import * as THREE from '../../../vendor/three.module.js';
import { canvas, texture, join } from '../../../shared/looks/stuff.js';
import { P, RAINBOW, G, coat, bare, faces, quads, shapeOf, plate, starOf, disc, sawn, block, turn, bead, ring, cone, cup, dowel, studs } from '../../../shared/looks/wood.js';
import { TAU, smooth, seeded } from '../../../shared/looks/maths.js';
import { buildDock, buildBoat, DOCK_VIS } from '../dock.js';
import { GAMES_VIS } from '../gamesprops.js';
import { keeper } from './kit.js';
import { plan as planOf, grow } from './plant.js';
import { outside } from './woodwhale.js';
import { arcade } from './woodarcade.js';

export const SKIN = { grain: G, scale: 0.5, bump: 0.5, tone: 0.26, glow: 0.24, fuzz: 0.1, rough: 0.42, env: 0.55, rimEnv: 0.6 };
export const LIGHT = { air: '#bfe6ea', fog: [70, 190], sun: '#fff0d2', sky: '#fffdf6', ground: '#d8b58c' };
const GRASS_Y = 1.2, SAND_Y = 1.0, LAYER = 0.2, STEP = 1.35;          // LAYER, STEP: how high one sheet of a plywood hill is, how far in the next one starts

// ---------------------------------------------------------------- the big things, each made once and shared
const gloss = coat(), raw = bare(), flat = coat({}, { scale: 0.3, tone: 0.24 });
export const store = new Map();
export const once = (key, make) => { if (!store.has(key)) store.set(key, make()); return store.get(key); };
export const mesh = (key, make, mat = gloss) => new THREE.Mesh(once(key, make), mat);
const thing = (key, make, s = 1, mat = gloss) => { const g = new THREE.Group(), m = mesh(key, make, mat); m.scale.setScalar(s); g.add(m); return g; };
const up = (g, y) => g.translate(0, y, 0), at = (g, x, y, z) => g.translate(x, y, z);
const foot = (r, hex = P.birch) => turn([[0, 0], [r - 0.04, 0], [r, 0.05], [r, 0.12], [r - 0.06, 0.18], [0, 0.18]], hex, 26);   // the round base a toy tree stands on

function beadTree() {
  const parts = [foot(0.72), turn([[0.22, 0.15], [0.2, 0.3], [0.15, 0.5], [0.15, 1.0], [0.2, 1.15], [0, 1.15]], P.oak, 18)]; let y = 1.05;
  for (const [r, hex] of [[0.92, P.pine], [1.22, P.green], [1.3, P.lime], [1.08, P.green], [0.76, P.lime], [0.46, P.pine]]) { const f = 0.42; parts.push(up(bead(r, hex, { flat: f, n: 24 }), y + r * f)); y += r * f * 1.86; }
  parts.push(up(bead(0.24, P.red), y + 0.17));
  return join(parts);
}
function ringTree() { // the ring stacker every nursery has
  const parts = [foot(0.8, P.oak), turn([[0.2, 0.15], [0.17, 0.4], [0.17, 1.0], [0, 1.0]], P.birch, 16)]; let y = 0.95;
  RAINBOW.slice(0, 6).forEach((hex, i) => { const h = 0.52 - i * 0.02; parts.push(up(ring(1.42 - i * 0.18, h, hex), y)); y += h * 0.97; });
  parts.push(up(bead(0.36, P.yellow, { flat: 0.95 }), y + 0.3));
  return join(parts);
}
function pine() {
  const parts = [foot(0.7), turn([[0.24, 0.1], [0.2, 0.9], [0, 0.9]], P.walnut, 14)]; let y = 0.75;
  for (const [r, h, hex] of [[1.45, 1.55, P.pine], [1.2, 1.4, P.green], [0.94, 1.25, P.pine], [0.66, 1.1, P.green]]) {
    parts.push(up(cone(r, h, hex, [[0.1, 0.2, P.cream]]), y)); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r; parts.push(at(bead(0.085, [P.red, P.yellow, P.sky][i % 3], { n: 8, m: 5 }), Math.cos(a) * r * 0.66, y + h * 0.42, Math.sin(a) * r * 0.66)); }
    y += h * 0.66;
  }
  parts.push(up(sawn(starOf(5, 0.42), 0.16, P.yellow), y + 0.62));
  return join(parts);
}
function palm(tall) { // cups pushed one into the next, and leaves sawn from thin board
  const n = tall ? 9 : 7, parts = [foot(0.66)]; let x = 0, y = 0.12, lean = 0;
  for (let i = 0; i < n; i++) { lean = 0.045 * i; parts.push(at(cup(0.3 - i * 0.012, 0.36 - i * 0.014, 0.52, i % 2 ? P.oak : P.beech, 16).rotateZ(-lean), x, y, 0)); x += Math.sin(lean) * 0.47; y += Math.cos(lean) * 0.47; }
  const half = [[0.1, 0.12], [0.34, 0.42], [0.2, 0.5], [0.46, 0.9], [0.28, 0.98], [0.5, 1.4], [0.28, 1.46], [0.4, 1.84], [0.18, 1.88], [0, 2.3]], leaf = shapeOf([[0.08, 0], ...half, ...half.slice(0, -1).reverse().map(([a, b]) => [-a, b]), [-0.08, 0]]);
  for (const [count, pitch, turnBy, s, hex] of [[6, 1.98, 0, 1, P.pine], [6, 1.62, 0.52, 0.92, P.green], [4, 1.2, 0.2, 0.66, P.lime]]) for (let i = 0; i < count; i++) parts.push(at(sawn(leaf, 0.09, hex, { curve: 1 }).scale(s, s, s).rotateX(pitch).rotateY((i / count) * TAU + turnBy), x, y + 0.08, 0));
  for (let i = 0; i < 3; i++) parts.push(at(bead(0.2, P.walnut, { n: 12, m: 7 }), x + Math.cos(i * 2.1 + 0.6) * 0.34, y - 0.12, Math.sin(i * 2.1 + 0.6) * 0.34));
  return join(parts, at(bead(0.2, P.orange, { n: 14, m: 7 }), x, y + 0.2, 0));
}
const domeOf = (r, hex, n = 26) => turn([[0, 0], [r * 0.98, 0], [r, r * 0.1], ...[0.35, 0.65, 0.95, 1.25].map((a) => [Math.cos(a) * r, r * 0.1 + Math.sin(a) * r * 0.82]), [0, r * 0.92]], hex, n, 0.9);
const bush = (r, hex, hex2, seed) => () => { // half a ball with pegs hammered into it
  const parts = [], q = seeded(seed);
  for (const [x, z, k, c] of [[0, 0, r, hex], [-r * 0.98, r * 0.3, r * 0.62, hex2], [r * 0.95, r * 0.26, r * 0.68, hex2]]) {
    parts.push(at(domeOf(k, c), x, 0, z));
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + q() * 0.4, e = 0.35 + (i % 3) * 0.38, u = [Math.cos(a) * Math.cos(e), Math.sin(e) * 0.92 + 0.08, Math.sin(a) * Math.cos(e)], tip = (l) => [x + u[0] * k * l, u[1] * k * l, z + u[2] * k * l]; parts.push(dowel(tip(0.9), tip(1.2), 0.045, P.birch, 7), at(bead(0.105, [P.red, P.yellow, P.pink, P.orange][(i + seed) % 4], { n: 10, m: 6 }), ...tip(1.24))); }
  }
  return join(parts);
};
const blocks = () => { // what is left of somebody's castle
  const arch = new THREE.Shape(); arch.moveTo(-0.52, 0); arch.lineTo(-0.24, 0); arch.absarc(0, 0, 0.24, Math.PI, 0, true); arch.lineTo(0.52, 0); arch.lineTo(0.52, 0.52); arch.lineTo(-0.52, 0.52); arch.closePath();
  return join(at(block(0.62, 0.62, 0.62, P.red).rotateY(0.3), -0.42, 0.31, 0), at(sawn(starOf(5, 0.2), 0.04, P.cream).rotateY(0.3), -0.32, 0.32, 0.31), at(block(0.62, 0.62, 0.62, P.blue).rotateY(-0.2), 0.36, 0.31, 0.05), at(sawn(disc(0.17), 0.04, P.yellow).rotateY(-0.2), 0.3, 0.32, 0.37),
    at(sawn(arch, 0.5, P.yellow, { curve: 14 }), -0.03, 0.62, 0), at(sawn(shapeOf([[-0.3, 0], [0.3, 0], [0, 0.42]]), 0.4, P.green).rotateY(0.15), 0, 1.14, 0), at(turn([[0, 0], [0.22, 0], [0.24, 0.03], [0.24, 0.5], [0.22, 0.53], [0, 0.53]], P.orange, 20).rotateX(Math.PI / 2).rotateY(0.7), 0.9, 0.24, 0.42));
};

// ---------------------------------------------------------------- flowers, light enough to plant by the hundred, foot at 0
const stem = (h) => dowel([0, 0, 0], [0, h, 0], 0.042, P.green, 6), blade = (hex, a, s = 1) => sawn(shapeOf([[-0.035, 0], [-0.1, 0.24], [0, 0.52], [0.1, 0.24], [0.035, 0]]), 0.04, hex, { soft: 0, curve: 1 }).scale(s, s, s).rotateX(0.75).rotateY(a).translate(0, 0.08, 0);
const face = (g, h) => g.rotateX(-0.6).translate(0, h, 0.06), round = (n, r, k) => { const s = new THREE.Shape(); for (let i = 0; i <= n * 4; i++) { const a = (i / (n * 4)) * TAU, q = r * (1 - k + k * Math.abs(Math.sin((a * n) / 2)) ** 0.7); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; };
export const FLOWERS = {
  tulip: { stem: () => join(stem(0.8), blade(P.green, 0.8, 1.2), blade(P.pine, 3.9, 1.1)), head: () => up(turn([[0, 0], [0.13, 0.02], [0.24, 0.16], [0.25, 0.32], [0.19, 0.5], [0.14, 0.42], [0, 0.36]], (x, y) => (y > 0.36 ? '#d9cfcf' : '#ffffff'), 12), 0.74) },
  daisy: { stem: () => join(stem(0.86), blade(P.lime, 1.4), face(at(bead(0.13, P.yellow, { flat: 0.6, n: 10, m: 5 }).rotateX(Math.PI / 2), 0, 0, 0.07), 0.88)), head: () => face(sawn(round(8, 0.4, 0.42), 0.07, '#ffffff', { soft: 0.015, curve: 1 }), 0.88) },
  spinner: { stem: () => join(stem(0.95), blade(P.green, 2.6), face(at(bead(0.1, P.red, { n: 10, m: 5 }), 0, 0, 0.13), 0.96)), head: () => face(join(sawn(starOf(6, 0.42, 0.55), 0.06, '#ffffff', { soft: 0.012 }), at(sawn(starOf(6, 0.27, 0.55), 0.05, '#e2dada', { soft: 0.012 }).rotateZ(0.5), 0, 0, 0.055)), 0.96) },
};
const tinted = (g, hex) => { const c = new THREE.Color(hex), a = g.attributes.color, q = g.clone(); for (let i = 0; i < a.count; i++) q.attributes.color.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b); return q; };
const flower = (kind, hex) => () => join(FLOWERS[kind].stem(), tinted(FLOWERS[kind].head(), hex));
const tuft = () => join([0, 1.25, 2.5, 3.75, 5].map((a, i) => sawn(shapeOf([[-0.07, 0], [-0.05, 0.26], [0.02, 0.46 + (i % 3) * 0.08], [0.07, 0.24], [0.07, 0]]), 0.045, [P.green, P.lime, P.pine][i % 3], { soft: 0, curve: 1 }).rotateX(0.2 + (i % 2) * 0.16).translate(0, 0, 0.07).rotateY(a)));
const toadstool = () => join(turn([[0, 0], [0.24, 0], [0.22, 0.06], [0.13, 0.2], [0.14, 0.44], [0, 0.46]], P.cream, 16), up(turn([[0, 0], [0.44, 0], [0.47, 0.06], [0.42, 0.24], [0.28, 0.4], [0, 0.48]], P.red, 24, 0.9), 0.42),
  ...[[0.2, 0.62], [1.5, 0.42], [2.8, 0.66], [4.1, 0.4], [5.3, 0.62], [0, 0]].map(([a, t]) => turn([[0.075, 0], [0.06, 0.03], [0, 0.035]], P.white, 9).translate(0, 0.465, 0).rotateX(t * 1.25).translate(0, 0.42, 0).rotateY(a)));

// ---------------------------------------------------------------- the plaza and the stations; their sizes are GAMES_VIS, which the games use
const TILE = 0.05;                                                    // how far the plaza stands proud of the lawn
const plaza = (p) => {
  const rows = (r0, r1, y, n = 144) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return [r1, r0].map((r) => [Math.cos(a) * r, y, Math.sin(a) * r]); }), n = 144, R = p.r, parts = [];
  const band = (r0, r1, cells, hex) => parts.push(quads(rows(r0, r1, TILE), (i) => hex(Math.floor((i / n) * cells))));
  const wood = [P.birch, P.beech, '#e8bf86', P.oak];
  band(R * 0.9, R, 48, (k) => (k % 2 ? P.walnut : P.beech)); band(R * 0.72, R * 0.9, 24, (k) => wood[(k * 3) % 4 === 3 ? 1 : (k * 3) % 4]); band(R * 0.68, R * 0.72, 1, () => P.walnut); band(R * 0.5, R * 0.68, 12, (k) => RAINBOW[k % 6]); band(R * 0.46, R * 0.5, 1, () => P.walnut); band(R * 0.24, R * 0.46, 18, (k) => wood[k % 3]); band(0, R * 0.24, 12, (k) => (k % 2 ? P.cream : P.oak));
  parts.push(turn([[R, -0.1], [R + 0.16, -0.1], [R + 0.16, 0.06], [R + 0.1, 0.1], [R, 0.1], [R - 0.02, TILE]], P.oak, 72));   // a hoop round it
  parts.push(up(sawn(starOf(8, R * 0.2, 0.5), 0.05, P.red).rotateX(-Math.PI / 2), TILE + 0.02), up(turn([[0.42, 0], [0.4, 0.05], [0, 0.06]], P.yellow, 24), TILE + 0.03));
  return join(parts);
};
const apple = (s) => { const a = new THREE.Shape(); a.moveTo(0, 0.2); a.bezierCurveTo(0.16, 0.34, 0.36, 0.24, 0.34, -0.02); a.bezierCurveTo(0.32, -0.26, 0.14, -0.36, 0, -0.28); a.bezierCurveTo(-0.14, -0.36, -0.32, -0.26, -0.34, -0.02); a.bezierCurveTo(-0.36, 0.24, -0.16, 0.34, 0, 0.2); const l = new THREE.Shape(); l.moveTo(0.02, 0.26); l.quadraticCurveTo(0.08, 0.44, 0.28, 0.42); l.quadraticCurveTo(0.22, 0.26, 0.02, 0.26); return [sawn(a, 0.07, P.red, { curve: 7 }), at(sawn(l, 0.06, P.green, { curve: 5 }), 0, 0, 0.01), dowel([0, 0.18, 0], [-0.03, 0.36, 0], 0.028, P.walnut, 6)].map((g) => g.scale(s, s, 1)); };
function pairsTable() {
  const V = GAMES_VIS.pairs, T = V.table, U = V.umbrella, K = V.cards, parts = [];
  parts.push(turn([[0, 0], [T.foot + 0.1, 0], [T.foot + 0.12, 0.08], [0.3, 0.2], [0.16, 0.34], [0.24, 0.5], [0.14, 0.66], [0.3, T.h - 0.06], [0, T.h - 0.06]], P.blue, 26), up(turn([[0, -0.08], [T.r - 0.04, -0.08], [T.r, -0.03], [T.r, 0.05], [T.r - 0.05, 0.09], [T.r * 0.8, 0.09], [T.r * 0.72, 0.09], [0, 0.09]], (x, y, z) => { const r = Math.hypot(x, z); return y > 0.07 && r < T.r * 0.8 && r > T.r * 0.7 ? P.red : P.birch; }, 40), T.h));
  parts.push(dowel([0, T.h, -0.35], [0, U.y + U.h + 0.1, -0.35], 0.065, P.cream, 12));
  const n = U.wedges * 4, colours = [P.red, P.cream], sector = (x, z) => Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * U.wedges);
  parts.push(at(turn([[U.r * 0.96, -0.04], [U.r, 0], [U.r, 0.06], [U.r * 0.55, U.h * 0.62], [0.12, U.h], [0, U.h]], (x, y, z) => colours[sector(x, z) % 2], n, 0.7), 0, U.y, -0.35), at(turn([[0.1, U.h * 0.86], [U.r * 0.52, U.h * 0.5], [U.r * 0.96, -0.04]].map(([r, y]) => [r, y]), P.beech, n), 0, U.y, -0.35), at(bead(0.17, P.yellow), 0, U.y + U.h + 0.12, -0.35));
  for (let i = 0; i < U.wedges; i++) { const a = ((i + 0.5) / U.wedges) * TAU; parts.push(at(bead(0.115, colours[(i + 1) % 2], { n: 10, m: 6 }), Math.cos(a) * U.r * 0.95, U.y - 0.1, Math.sin(a) * U.r * 0.95 - 0.35)); }
  for (const s of [-1, 1]) { const card = [sawn(plate(K.w, K.h, 0.12), 0.1, P.cream, { edge: P.teal, back: P.teal }), sawn(plate(K.w - 0.14, K.h - 0.14, 0.08), 0.11, P.white, { edge: P.white, back: P.teal }), ...apple(0.72).map((g) => at(g, 0, -0.02, 0.07))]; parts.push(...card.map((g) => at(g.rotateX(K.tilt).rotateY(s * 0.12), (s * (K.w + K.gap)) / 2, T.h + 0.1 + K.h * 0.46, 0.35))); }
  return join(parts);
}
function sortStand() {
  const V = GAMES_VIS.sort, B = V.bench, K = V.baskets, parts = [at(block(B.d, 0.14, B.w, P.birch, 0.05).rotateY(Math.PI / 2), 0, B.h - 0.07, 0), at(block(B.w * 0.78, 0.14, 0.12, P.oak), 0, 0.42, 0)];
  for (const s of [-1, 1]) { const leg = new THREE.Shape(); leg.moveTo(-B.d * 0.5, 0); leg.lineTo(-B.d * 0.24, 0); leg.quadraticCurveTo(0, 0.5, B.d * 0.24, 0); leg.lineTo(B.d * 0.5, 0); leg.lineTo(B.d * 0.4, B.h - 0.12); leg.lineTo(-B.d * 0.4, B.h - 0.12); leg.closePath(); parts.push(at(sawn(leg, 0.16, P.blue, { curve: 8 }).rotateY(Math.PI / 2), s * B.w * 0.39, 0, 0)); }
  [P.red, P.yellow, P.green].forEach((hex, i) => { // a tub of staves, two painted hoops, and one thing of its colour in it
    const x = (i - 1) * K.gap, n = 32, h = K.h;
    parts.push(at(turn([[0, 0], [K.r * 0.8, 0], [K.r * 0.84, h * 0.2], [K.r * 0.88, h * 0.42], [K.r * 0.96, h * 0.8], [K.r, h], [K.r * 0.88, h], [K.r * 0.8, h * 0.6], [0, h * 0.6]], (a, y, b) => (y > h * 0.78 || (y > h * 0.2 && y < h * 0.42 && Math.hypot(a, b) > K.r * 0.8) ? hex : Math.floor((Math.atan2(b, a) + TAU) / TAU * n) % 4 < 2 ? P.birch : P.beech), n), x, B.h, 0));
    parts.push(at(bead(0.27, hex, { flat: 0.96, n: 18 }), x, B.h + h + 0.06, 0), ...Array.from({ length: i + 1 }, (_, k) => at(turn([[0.055, 0], [0.045, 0.025], [0, 0.03]], P.white, 10).rotateX(Math.PI / 2), x + (k - i / 2) * 0.16, B.h + h * 0.31, K.r * 0.85)));
  });
  return join(parts);
}
function pegBoard() { // five holes in a row, pegs in the first three
  const V = GAMES_VIS.pebbles, S = V.slab, D = V.dents, K = V.plinth, tilt = [], half = (hex) => turn([[D.r * 0.5, -0.12], [D.r * 0.5, 0.04], [D.r * 0.86, 0.05], [D.r * 0.9, 0.12], [D.r * 0.6, 0.26], [0, 0.3]], hex, 18, 0.9), hues = [P.red, P.blue, P.yellow, P.green];
  tilt.push(sawn(disc(S.r), S.h, P.birch, { layers: 5, soft: 0.03, curve: 26 }).rotateX(-Math.PI / 2).translate(0, S.h / 2, 0), up(turn([[S.r * 0.94, 0], [S.r * 0.94, 0.014], [S.r * 0.87, 0.014], [S.r * 0.87, 0]], P.teal, 52), S.h));
  for (let i = 0; i < D.n; i++) { const x = (i - (D.n - 1) / 2) * D.gap; tilt.push(at(turn([[D.r, 0], [D.r, 0.012], [0, 0.012]], P.walnut, 20), x, S.h, -0.1)); if (i < 3) tilt.push(at(half(hues[i]), x, S.h + 0.02, -0.1)); }
  for (const [x, z, c] of [[-0.62, 0.85, 3], [0.66, 0.95, 0]]) tilt.push(at(half(hues[c]).rotateX(1.35), x, S.h + 0.24, z));
  return join(turn([[0, 0], [K.r, 0], [K.r + 0.03, 0.1], [K.r * 0.62, 0.24], [K.r * 0.42, 0.42], [K.r * 0.66, K.h - 0.08], [K.r * 0.72, K.h + 0.1], [0, K.h + 0.1]], P.orange, 30), ...tilt.map((g) => up(g.rotateX(V.tilt), K.h + 0.12)));
}
// boards laid side by side, held with pegs, on turned posts with painted heads. along z, from .. from + len, their top at lift + 0.1
function boardwalk({ from, len, w, lift, n, posts, hues }) {
  const parts = [], step = len / n;
  for (let i = 0; i < n; i++) { const z = from + (i + 0.5) * step; parts.push(at(sawn(plate(w + (i % 2) * 0.12, step * 0.92, 0.07), 0.16, [P.birch, '#e8bf86', P.beech][(i * 2) % 3], { curve: 3, edge: P.oak }).rotateX(-Math.PI / 2), 0, lift + 0.02, z), ...studs([-1, 1].map((s) => [s * (w / 2 - 0.3), lift + 0.1, z]), 0.055)); }
  for (const s of [-1, 1]) posts.forEach((k, i) => { const x = s * (w / 2 + 0.1), z = from + k * len; parts.push(at(turn([[0.15, -2.4], [0.15, 0.1], [0.2, 0.14], [0.2, 0.22], [0.12, 0.3], [0.12, 0.42], [0.17, 0.48], [0, 0.5]], (a, y) => (y > 0.12 && y < 0.24 ? P.cream : P.oak), 14), x, lift + 0.05, z), at(bead(0.21, hues[i % hues.length], { n: 14, m: 7 }), x, lift + 0.7, z)); });
  return parts;
}
const planks = () => once('planks', () => { const D = DOCK_VIS.planks; return join(boardwalk({ from: D.from, len: D.len, w: D.w, lift: D.lift, n: 10, posts: [0.04, 0.5, 0.97], hues: [P.red, P.yellow, P.blue] })); });
function pierOf() {
  const V = GAMES_VIS.pier, L = V.planks, R = V.rod, g = new THREE.Group(), end = L.from + L.len - (L.len / L.n) * 0.5, side = L.w / 2 - V.posts.r, y = L.lift + R.len * 0.42, B = V.bucket;
  g.add(mesh('pier', () => join(...boardwalk({ from: L.from, len: L.len, w: L.w, lift: L.lift, n: 12, posts: [0.03, 0.36, 0.68, 0.97], hues: [P.orange, P.teal, P.violet, P.red] }).map((q) => q.rotateY(Math.PI / 2)),
    at(turn([[0, 0], [B.r * 0.84, 0], [B.r * 0.86, 0.1], [B.r * 0.93, 0.32], [B.r, B.h], [B.r * 0.86, B.h], [B.r * 0.8, 0.3], [0, 0.3]], (a, h) => (h > 0.1 && h < 0.32 ? P.cream : P.blue), 24), 0.2, 0, -1.7), at(sawn(shapeOf([[-0.3, 0.12], [-0.18, 0], [-0.3, -0.12], [-0.02, -0.02], [0.14, -0.13], [0.32, 0], [0.14, 0.13], [-0.02, 0.02]]), 0.09, P.orange).rotateZ(1.1), 0.24, 0.52, -1.7))));
  const tip = new THREE.Vector3(end - 0.2 + Math.sin(0.55) * R.len / 2, y + Math.cos(0.55) * R.len / 2, side), floatAt = new THREE.Vector3(end + 1.6, -0.75, L.w / 2 + 0.4);
  const rod = mesh('rod', () => join(dowel([0, -R.len / 2, 0], [0, R.len / 2, 0], 0.05, P.walnut, 9, 0.026), dowel([0, -R.len / 2, 0], [0, -R.len * 0.26, 0], 0.075, P.red, 10), at(turn([[0, -0.06], [0.12, -0.06], [0.12, 0.06], [0, 0.06]], P.yellow, 14).rotateX(Math.PI / 2), 0, -R.len * 0.2, 0.09))); rod.position.set(end - 0.2, y, side); rod.rotation.z = -0.55;
  const line = mesh('line', () => dowel([0, -0.5, 0], [0, 0.5, 0], 0.014, P.white, 5)); line.scale.y = tip.distanceTo(floatAt); line.position.copy(tip).add(floatAt).multiplyScalar(0.5); line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(floatAt).normalize());
  const float = mesh('float', () => join(turn([[0, -0.17], [0.12, -0.13], [0.17, 0], [0.12, 0.13], [0, 0.17]], (a, h) => (h > 0 ? P.red : P.white), 14, 0.9), dowel([0, 0.14, 0], [0, 0.32, 0], 0.025, P.walnut, 6))); float.position.copy(floatAt);
  rod.name = 'pierRod'; line.name = 'pierLine'; float.name = 'pierFloat';   // hidden while the cat fishes with its own (fishgame.js)
  g.add(rod, line, float); return g;
}

// ---------------------------------------------------------------- the boat: a hull of three boards glued up, pegs for portholes, a bead on the mast
export function rigBoat(boat) { // its parts keep their own colours: a boat-paint present recolours the hull
  const B = DOCK_VIS.boat, [hull, , , , sail] = boat.children, set = (m, key, make) => { m.geometry.dispose(); m.geometry = once(key, make); };
  const outline = (w, l) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + 0.2, -l / 2); s.lineTo(w / 2 - 0.2, -l / 2); s.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + 0.24); s.lineTo(w / 2, l * 0.1); s.quadraticCurveTo(w * 0.44, l * 0.4, 0, l / 2); s.quadraticCurveTo(-w * 0.44, l * 0.4, -w / 2, l * 0.1); s.lineTo(-w / 2, -l / 2 + 0.24); s.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + 0.2, -l / 2); return s; };
  set(hull, 'boat-hull', () => join([[0.8, 0.86], [0.92, 0.94], [1, 1]].map(([a, b], i) => sawn(outline(B.w * a, B.len * b), B.h / 3 + 0.01, P.white, { soft: 0.05, curve: 8, edge: P.white }).rotateX(-Math.PI / 2).translate(0, (B.h / 3) * (i + 0.5), 0))));
  set(sail, 'boat-sail', () => { const h = B.mastH * 0.74, w = B.len * 0.4, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, h); s.quadraticCurveTo(-w * 0.55, h * 0.45, -w, 0); s.closePath(); return sawn(s, 0.1, P.white, { curve: 8 }).translate(0, 0, 0.03); });
  boat.add(mesh('boat-trim', () => join(up(bead(0.16, P.red, { n: 14, m: 7 }), B.h + B.mastH + 0.08), ...[-1, 1].flatMap((s) => [-1.1, -0.45, 0.2].map((z) => at(turn([[0.14, 0], [0.14, 0.05], [0.08, 0.06], [0.08, 0.03], [0, 0.03]], (x, y, k) => (Math.hypot(x, k) < 0.09 ? P.sky : P.cream), 16).rotateZ(-s * Math.PI / 2), s * (B.w / 2 + 0.005), B.h * 0.66, -z))))));
  return boat;
}
function dockOf(p) {
  const g = buildDock(p); rigBoat(g.userData.boat);
  g.children[0].children[0].geometry = planks(); g.children[0].children[0].material = gloss;
  return g;
}
export const HERE = ['dock'], parts = () => { planks(); rigBoat(buildBoat()); };
export const kinds = {
  treeOak: (p) => thing('beads', beadTree, p.s * 0.56), treeFat: (p) => thing('rings', ringTree, p.s * 0.66), treePine: (p) => thing('pine', pine, p.s * 0.62), treePalm: (p) => thing('palm', () => palm(false), p.s * 0.62), treePalmTall: (p) => thing('palmTall', () => palm(true), p.s * 0.64),
  bushLarge: () => thing('bushLarge', bush(1.0, P.pine, P.green, 4)), bush: () => thing('bush', bush(0.74, P.lime, P.green, 9)), rockSmall: () => thing('blocks', blocks, 1.15),
  flowerRed: () => thing('tulip', flower('tulip', P.red), 1.35), flowerYellow: () => thing('spinner', flower('spinner', P.yellow), 1.35), flowerPurple: () => thing('daisy', flower('daisy', '#b79be6'), 1.45),
  mushroom: () => thing('toadstool', toadstool, 1.4), grass: () => thing('tuft', tuft, 2.1),
  plaza: (p) => thing('plaza' + p.r, () => plaza(p), 1, raw), pairsTable: () => thing('pairs', pairsTable), sortStand: () => thing('sort', sortStand), pebblePath: () => thing('pegs', pegBoard), pier: pierOf, dock: dockOf, arcade: () => arcade(), ...Object.fromEntries(['whale', 'whaleBlock', 'whaleDoor', 'whalePump', 'whaleCrate', 'whaleBox'].map((k) => [k, (p) => outside[k](p)])),
};

// ---------------------------------------------------------------- the island itself
const PLANK = 2.3, RAIL = 0.55;                                       // how wide the lawn's boards are; how far from the middle of the track its two grooves lie
const WAVE = 3.4, REACH = 46, NEAR = 1.9;                             // the sea: metres from crest to crest, crests in a row, metres between rows near by
// keep(key, make): each painting, shape and planting list is taken from what the worker sent, or made on the spot
export function makeIsle({ data, edge, beach, keep = keeper() }) {
  const ways = (data.paths || []).map(({ to, w }) => { const c = new THREE.CatmullRomCurve3(to.map(([x, z]) => new THREE.Vector3(x, 0, z))); return { w, pts: c.getSpacedPoints(Math.ceil(c.getLength() / 0.4)) }; });
  const round = data.layout.find((p) => p.kind === 'plaza') || { x: 0, z: 0, r: 0 }, toRound = (x, z) => Math.hypot(x - round.x, z - round.z) - round.r;
  const onTrack = (x, z) => ways.reduce((m, y) => Math.min(m, y.pts.reduce((k, p) => Math.min(k, Math.hypot(p.x - x, p.z - z)), 1e9) - y.w), 1e9), toWay = (x, z) => Math.min(onTrack(x, z), toRound(x, z));
  const spots = [...data.layout.filter((p) => p.act || p.solid).map((p) => [p.x, p.z, p.r || 1]), [data.shape.START.x, data.shape.START.z, 2.5]];
  const inland = (x, z) => edge(Math.atan2(z, x)) - beach - Math.hypot(x, z), lawnR = (a) => edge(a) - beach;
  // the hills: sheets of plywood, each smaller than the one under it, like a map with its heights cut out
  const hills = (data.hills || []).map(([x, z, r, n], i) => ({ x, z, n, rim: (a, k) => Math.max(0.3, (r - k * STEP) * (1 + 0.1 * Math.sin(a * 2 + i * 1.7) + 0.06 * Math.sin(a * 3 + i + k * 0.5))) }));
  const onHill = (x, z) => hills.reduce((h, c) => { const a = Math.atan2(z - c.z, x - c.x), d = Math.hypot(x - c.x, z - c.z); let y = 0; for (let k = 0; k < c.n; k++) y += LAYER * smooth(0.14, -0.1, d - c.rim(a, k)); return Math.max(h, y); }, 0);
  const relief = (x, z) => (data.afloat ? 0 : Math.max(onHill(x, z), 0.06 * smooth(0.05, -0.12, onTrack(x, z)), TILE * smooth(0.05, -0.1, toRound(x, z))));

  const maps = [], turning = [], rows = []; let sea = null;
  // a flat sheet of rings: R(a) its rim, hex(x, z)
  const sheet = (R, y, rings, hex, n = 192, uv = 0) => quads(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return Array.from({ length: rings + 1 }, (_, j) => { const r = R(a) * (1 - j / rings); return [Math.cos(a) * r, y, Math.sin(a) * r]; }); }), (i, j) => hex(i, j), { uv });
  const board = (R, top, thick, hex, layers, n = 192) => sawn(shapeOf(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, r = R(a); return [Math.cos(a) * r, -Math.sin(a) * r]; })), thick, hex, { layers, soft: 0.035, curve: 1 }).rotateX(-Math.PI / 2).translate(0, top - thick / 2, 0);
  function terrain() {
    const g = new THREE.Group(), S = 80, px = 2048 / S;
    if (data.afloat) { g.add(seaOf(), horizon()); return { group: g, foam: new THREE.Group() }; }   // the whale's room: nothing but the sea round it
    const map = texture(keep('boards', () => canvas(2048, 2048, (c) => {
      const q = seeded(31), HUE = ['#8cbf5f', '#7fb556', '#98c96a', '#76ab52', '#8ab95c', '#a3cf74']; c.scale(px, px); c.translate(S / 2, S / 2);
      for (let i = -18; i < 18; i++) { // boards run away from the viewer, each cut to its own length; the stain takes the grain darker
        const x = i * PLANK; let z = -42 + q() * 8, last = -1;
        c.fillStyle = HUE[0]; c.fillRect(x, -42, PLANK, 8);
        while (z < 42) {
          const l = 7 + q() * 9; let k = (q() * 6) | 0; if (k === last) k = (k + 1) % 6; last = k; c.globalAlpha = 1; c.fillStyle = HUE[k]; c.fillRect(x, z, PLANK, l); c.save(); c.beginPath(); c.rect(x, z, PLANK, l); c.clip();
          const knot = q() < 0.4 ? [x + PLANK * (0.3 + q() * 0.4), z + l * (0.2 + q() * 0.6)] : null, sway = q() * TAU; c.lineWidth = 0.05;
          for (let s = 0; s < 13; s++) { const u = x + ((s + q() * 0.6) / 13) * PLANK; c.globalAlpha = 0.14 + q() * 0.2; c.strokeStyle = s % 4 === 1 ? '#e4f2b4' : '#3f6b2e'; c.beginPath(); for (let v = 0; v <= l + 0.4; v += 0.4) { let w = u + Math.sin(v * 0.5 + sway + s * 0.12) * 0.09; if (knot) { const dz = (z + v - knot[1]) / 0.75, dx = w - knot[0]; w += Math.sign(dx || 1) * 0.26 * Math.exp(-dz * dz) * Math.exp(-Math.abs(dx) * 1.6); } c[v ? 'lineTo' : 'moveTo'](w, z + v); } c.stroke(); }
          if (knot) { c.globalAlpha = 0.5; c.fillStyle = '#4f7a36'; c.beginPath(); c.ellipse(knot[0], knot[1], 0.13, 0.22, 0, 0, TAU); c.fill(); }
          c.restore(); c.globalAlpha = 0.75; c.fillStyle = '#3d6631'; c.fillRect(x, z - 0.04, PLANK, 0.08); c.globalAlpha = 0.5; c.fillStyle = '#d8ecae'; c.fillRect(x, z + 0.04, PLANK, 0.05);
          for (const s of [0.28, PLANK - 0.28]) for (const e of [0.35, l - 0.35]) { c.globalAlpha = 0.9; c.fillStyle = '#c99a5e'; c.beginPath(); c.arc(x + s, z + e, 0.1, 0, TAU); c.fill(); c.globalAlpha = 0.5; c.strokeStyle = '#3d6631'; c.lineWidth = 0.04; c.stroke(); }
          z += l;
        }
        c.globalAlpha = 0.8; c.fillStyle = '#3d6631'; c.fillRect(x - 0.045, -42, 0.09, 84); c.globalAlpha = 0.45; c.fillStyle = '#d8ecae'; c.fillRect(x + 0.045, -42, 0.055, 84);
      }
      const shade = (x, z, r, k) => { const s = c.createRadialGradient(x, z, 0, x, z, r); s.addColorStop(0, `rgba(34,52,40,${k})`); s.addColorStop(0.5, `rgba(34,52,40,${k * 0.7})`); s.addColorStop(1, 'rgba(34,52,40,0)'); c.globalAlpha = 1; c.fillStyle = s; c.fillRect(x - r, z - r, r * 2, r * 2); };
      c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#22341f'; for (const y of ways) { c.globalAlpha = 0.22; c.lineWidth = y.w * 2 + 0.45; c.beginPath(); y.pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x, p.z)); c.stroke(); }
      for (const p of data.layout) if (p.solid) shade(p.x, p.z, (p.r || 1) * 2.2, 0.34); for (const h of hills) shade(h.x, h.z, h.rim(0, 0) * 1.35, 0.3);
    })));
    const lawn = new THREE.Mesh(keep('lawn', () => sheet((a) => lawnR(a) - 0.03, GRASS_Y, 3, () => '#ffffff', 192, S)), coat({ map, roughness: 0.55, envMapIntensity: 0.4 }, { scale: 0.36, bump: 0.35, tone: 0.12, fuzz: 0.04 }));
    const base = new THREE.Mesh(keep('base', () => {
      const deck = [P.birch, '#ecc88f', '#f4dcb0', '#e6bd80'], n = 216;
      return join(board(lawnR, GRASS_Y - 0.012, 0.3, P.green, 3), board((a) => edge(a), SAND_Y - 0.012, 1.7, P.birch, 7, 216), // the beach: short boards laid like the spokes of a wheel
        quads(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU, r = edge(a) - 0.04; return [r, r - 0.55, r - beach - 0.4].map((k) => [Math.cos(a) * k, SAND_Y, Math.sin(a) * k]); }), (i, j) => (j ? deck[(Math.floor(i / 3) * 7) % 4] : P.oak)),
        ...studs(Array.from({ length: 72 }, (_, i) => { const a = ((i + 0.5) / 72) * TAU, r = edge(a) - 1.0; return [Math.cos(a) * r, SAND_Y, Math.sin(a) * r]; }), 0.1));
    }), raw);
    const foam = new THREE.Mesh(keep('foam', () => join(board((a) => edge(a) + 0.75 + 0.42 * Math.abs(Math.sin(a * 21)), 0.32, 0.22, P.white, 0, 336), board((a) => edge(a) + 1.9 + 0.55 * Math.abs(Math.sin(a * 17 + 0.6)), 0.18, 0.24, '#a9e0ea', 0, 340))), gloss);
    const track = new THREE.Mesh(keep('track', () => join(ways.map(railOf))), raw);
    const mounds = hills.length ? new THREE.Mesh(keep('hills', () => join(hills.flatMap((h, i) => Array.from({ length: h.n }, (_, k) => board((a) => h.rim(a, k), GRASS_Y + (k + 1) * LAYER, LAYER, ['#7fb556', '#98c96a', '#b7da83', '#d3e8a4'][Math.min(3, k + (i % 2))], 3, 72).translate(h.x, 0, h.z))))), flat) : null;
    for (const m of [lawn, base, foam, track, mounds]) if (m) { m.receiveShadow = true; g.add(m); } for (const m of [base, mounds]) if (m) m.castShadow = true;
    maps.push(map); g.add(seaOf(), horizon());
    return { group: g, foam: new THREE.Group() };
  }
  // toy train track: a board with two grooves, in pieces that fit together
  function railOf({ w, pts }) {
    const y = GRASS_Y + 0.06, low = GRASS_Y + 0.022, cross = [[-w, GRASS_Y - 0.03], [-w + 0.05, y], [-RAIL - 0.12, y], [-RAIL - 0.09, low], [-RAIL + 0.09, low], [-RAIL + 0.12, y], [RAIL - 0.12, y], [RAIL - 0.09, low], [RAIL + 0.09, low], [RAIL + 0.12, y], [w - 0.05, y], [w, GRASS_Y - 0.03]];
    const line = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, rx = -(b.z - a.z) / l, rz = (b.x - a.x) / l; return cross.map(([o, h]) => [p.x + rx * o, i === 0 || i === pts.length - 1 ? GRASS_Y - 0.03 : h, p.z + rz * o]); });
    const rail = quads(line, (i, j) => (i % 9 === 8 ? P.walnut : j === 3 || j === 7 || j === 2 || j === 4 || j === 6 || j === 8 ? '#a8713c' : Math.floor(i / 9) % 2 ? P.beech : '#eac792'));
    const joints = []; for (let i = 8; i < pts.length - 6; i += 9) { const a = pts[i], b = pts[i + 1], yaw = Math.atan2(-(b.z - a.z), b.x - a.x), s = new THREE.Shape(); s.absarc(0.34, 0, 0.17, 0, TAU); joints.push(sawn(s, 0.012, '#eac792', { soft: 0, curve: 8, edge: P.walnut }).rotateX(-Math.PI / 2).rotateY(yaw).translate(a.x, y + 0.004, a.z)); }
    return join(rail, ...joints);
  }

  // the sea: a toy theatre's. Each row is one long board leaning back, its top cut into waves; one goes left as the next goes right
  function seaOf() {
    const N = 8, crest = (i) => { const u = (i % N) / N, k = u + 0.16 * Math.sin(u * TAU / 2); return 0.44 * Math.sin(k ** 1.25 * Math.PI) ** 0.75 || 0; }, n = REACH * N, X = (i) => (i / N - REACH / 2) * WAVE, lean = (g) => g.rotateX(-0.9), g = new THREE.Group(), boards = new THREE.Group(); g.add(boards);
    const line = (f) => Array.from({ length: n + 1 }, (_, i) => f(X(i), crest(i)));
    const body = keep('wave', () => lean(quads(line((x, y) => [[x, y - 0.03, -0.14], [x, y, -0.05], [x, y - 0.03, 0], [x, -1.35, 0]]), () => '#ffffff', { crease: 0.5 })));
    const cap = keep('crest', () => lean(quads(line((x, y) => [[x, y + 0.01, 0.01], [x, y - 0.12 - y * 0.12, 0.05], [x, y - 0.17 - y * 0.12, 0.012]]), () => P.white, { crease: 0.5 })));
    let z = 64, k = 0; while (z > -150) { const s = 1 + Math.max(0, -26 - z) * 0.034; rows.push({ z, s, k: k++ }); z -= NEAR * s; }
    const mats = [gloss, gloss].map((m, j) => { const im = new THREE.InstancedMesh(j ? cap : body, m, rows.length); im.frustumCulled = false; im.receiveShadow = true; im.castShadow = !j; boards.add(im); return im; });
    const hue = new THREE.Color(), HUE = ['#3f9fd2', '#5cb8dd', '#3488c4', '#4bacd6']; mats[0].setColorAt(0, hue.set('#fff'));
    const bed = new THREE.Mesh(keep('bed', () => faces(new THREE.PlaneGeometry(700, 500).rotateX(-Math.PI / 2).translate(0, -1.1, -60), '#1f5f9c')), gloss); g.add(bed);
    const M = new THREE.Matrix4();
    // turn: how far the child has turned the view. The boards turn with it, so they always face whoever is watching, as in a toy theatre
    sea = (t, at, tall, turn = 0) => {
      const sn = Math.sin(turn), cs = Math.cos(turn), cat = { x: at.x * cs - at.z * sn, z: at.x * sn + at.z * cs }; boards.rotation.y = turn;
      let c = 0; const back = tall ? 26 : 19;
      for (const r of rows) {
        if (r.z > cat.z + back) continue; const L = WAVE * r.s, slide = Math.sin(t * 0.55 + (r.k % 2) * Math.PI + r.k * 0.13) * 0.8 * r.s, dip = Math.sin(t * 0.9 + r.k * 0.9) * 0.05;
        M.makeScale(r.s, r.s, r.s).setPosition(Math.round(cat.x / L) * L + (r.k % 2) * L * 0.5 + slide, -0.22 + dip - (r.s - 1) * 0.1, r.z);
        mats[0].setMatrixAt(c, M); mats[1].setMatrixAt(c, M); mats[0].setColorAt(c, hue.set(HUE[r.k % 4])); c++;
      }
      for (const im of mats) { im.count = c; im.instanceMatrix.needsUpdate = true; } mats[0].instanceColor.needsUpdate = true;
    };
    sea(0, { x: 0, z: 0 }, false);
    return g;
  }
  // far off: sawn hills one behind the other, a sun on a stick that turns slowly, clouds on strings
  function horizon() {
    const g = new THREE.Group(), far = coat({}, { scale: 0.1, bump: 0.6, tone: 0.3 });
    const land = new THREE.Mesh(keep('horizon', () => {
      const out = [], ridge = (x, z, w, h, hex, bumps) => { const s = new THREE.Shape(); s.moveTo(-w, -4); for (let i = 0; i <= 40; i++) { const u = i / 40, y = Math.sin(u * Math.PI) ** 0.6 * h * (0.72 + 0.28 * Math.sin(u * bumps * Math.PI + x)); s.lineTo(-w + 2 * w * u, y); } s.lineTo(w, -4); s.closePath(); out.push(at(sawn(s, 1.6, hex, { layers: 5, soft: 0.1, curve: 1 }), x, 0, z)); return (u) => Math.sin((u + 1) / 2 * Math.PI) ** 0.6 * h * 0.8; };
      ridge(-52, -98, 30, 7.4, '#8fc6b0', 3); ridge(34, -102, 34, 8, '#a5cfa0', 4); ridge(-14, -90, 26, 5, P.green, 3); ridge(64, -88, 24, 4.6, P.lime, 2); ridge(-78, -86, 20, 4.2, P.lime, 3);
      for (const [x, z, y, s] of [[-22, -88, 3.2, 1.5], [-6, -88, 3.8, 1.8], [2, -88, 2.6, 1.3], [58, -86, 2.8, 1.7], [68, -86, 2.8, 1.4], [-74, -84, 2.4, 1.6]]) for (const [k, r, h, hex] of [[0, 1.3, 1.6, P.pine], [0.9, 1, 1.4, '#3f9a76']]) out.push(at(cone(r * s, h * s, hex, [], 12), x, y + k * s, z));
      for (const [x, y, z, s, len] of [[-44, 9.5, -84, 1.5, 60], [10, 11, -96, 1.8, 60], [46, 10, -84, 1.4, 60]]) { const c = new THREE.Shape(); c.moveTo(-3.4, 0); c.lineTo(3.4, 0); c.absarc(3.2, 0.9, 0.95, -TAU / 4, TAU / 4 + 0.4); c.absarc(1.3, 1.9, 1.5, 0.2, 2.6); c.absarc(-1.4, 1.5, 1.2, 0.9, 3); c.absarc(-3.2, 0.9, 0.95, 1.2, TAU * 0.75); c.closePath(); out.push(at(sawn(c, 0.6, P.white, { layers: 3, curve: 9 }).scale(s, s, s), x, y, z)); for (const k of [-1.6, 1.6]) out.push(dowel([x + k * s, y + 1.6 * s, z], [x + k * s, y + len, z], 0.07, P.cream, 5)); }
      out.push(dowel([18, -4, -112], [18, 8, -112], 0.5, P.oak, 12));
      return join(out);
    }), far);
    const sun = new THREE.Mesh(keep('sun', () => join(sawn(starOf(16, 7, 0.76), 0.6, P.orange, { layers: 3, soft: 0.06 }), at(sawn(starOf(16, 5.9, 0.8), 0.5, P.yellow, { soft: 0.06 }).rotateZ(0.2), 0, 0, 0.45), at(sawn(disc(3.9), 0.5, '#ffdf7a', { soft: 0.1, curve: 30 }), 0, 0, 0.85))), far); sun.position.set(18, 8.4, -111); turning.push(sun);
    g.add(land, sun); return g;
  }

  // ---------------------------------------------------------------- planting: peg flowers beside the track, sawn grass, painted studs for a kerb
  const NAMES = Object.keys(FLOWERS), HUES = { tulip: [P.red, P.pink, P.orange], daisy: ['#fff7ea', '#b79be6', P.sky], spinner: [P.yellow, P.pink, P.white] };
  const plan = () => planOf({ names: NAMES, hues: HUES, ways, toWay, beds: 21, tufts: 120, step: 4, free: (x, z, room) => inland(x, z) > 1.1 && spots.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + room), ground: (x, z) => GRASS_Y + relief(x, z) - 0.02, kerbHues: RAINBOW });
  function planting(scene) {
    if (data.afloat) { const g = new THREE.Group(); g.userData.step = (t, cat, tall) => { sea(t, cat, tall); for (const s of turning) s.rotation.z = -t * 0.06; }; scene.add(g); return g; }
    const { items, tufts, kerb } = keep('plan', plan);
    const group = grow([...NAMES.flatMap((k) => [{ geo: keep('stem-' + k, FLOWERS[k].stem), mat: gloss, list: items[k] }, { geo: keep('head-' + k, FLOWERS[k].head), mat: gloss, list: items[k], tint: true }]),
      { geo: keep('tufts', tuft), mat: gloss, list: tufts, cast: false }, { geo: keep('kerb', () => turn([[0.17, -0.03], [0.17, 0.06], [0.1, 0.14], [0, 0.16]], '#ffffff', 12, 0.9)), mat: gloss, list: kerb, cast: false, tint: true, still: true }]), plants = group.userData.step;
    scene.add(group);
    group.userData.step = (t, cat, tall, turn) => { if (sea) sea(t, cat, tall, turn); for (const s of turning) s.rotation.z = -t * 0.06; plants(t, cat, tall); };
    return group;
  }
  const free = (group) => { for (const m of maps) { m.dispose(); if (m.image.close) m.image.close(); } group.traverse((o) => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); };
  return { relief, terrain, planting, free };
}
export { gloss, raw };
