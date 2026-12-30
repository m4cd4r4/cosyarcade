// Home Isle for the day the Queen of Feltland stays (docs/village/STORY-PLAN.md, chapter 3): the big things only Home Isle has, sewn.
// The trees, flowers, dock and sea are felt.js's own. The house is a woolly hat with a door in it, because she takes it for a hat.
//   kinds, SKIN, LIGHT, store, HERE, parts, makeIsle: as every look has them (index.js)
import { TAU, mix, seeded } from '../../../shared/looks/maths.js';
import { lumpy, paint, blend, join, ball, sausage, turned } from '../../../shared/looks/stuff.js';
import { puffBox } from './dress.js';
import { F, cut, heart, stitch, sew, pompom, yarn, button, reel, needle, around } from '../../../shared/looks/felt.js';
import * as THREE from '../../../vendor/three.module.js';
import * as felt from './felt.js';

export const { SKIN, LIGHT, store, HERE, makeIsle } = felt;
const { thing, knitted, once } = felt, flat = { dark: 0 };

// ---------------------------------------------------------------- the house: 5.4 wide, 4.2 deep, its door at the front (z 2.1)
const HAT = { main: F.coral, band: F.cream, dark: F.berry }, WIDE = 2.7, DEEP = 2.1;
const SIDE = [[1, 0], [1.03, 0.5], [1.02, 1.2], [0.98, 2], [0.9, 2.7], [0.74, 3.35], [0.5, 3.85], [0.24, 4.1], [0.001, 4.16]];   // how wide it is at each height
const oval = (g) => g.scale(WIDE, 1, DEEP);
const front = (x, y, out = 0) => { let k = 1; for (let i = 1; i < SIDE.length; i++) if (y <= SIDE[i][1]) { k = mix(SIDE[i - 1][0], SIDE[i][0], (y - SIDE[i - 1][1]) / (SIDE[i][1] - SIDE[i - 1][1])); break; } return DEEP * Math.sqrt(Math.max(0, k * k - (x / WIDE) ** 2)) + out; };
function hatKnit() {
  const line = new THREE.SplineCurve(SIDE.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(44).map((p) => [Math.max(0.001, p.x), p.y]);
  const row = (x, y, z) => { // a broad band of zigzags and hearts of colour, then plain rows to the top
    const n = Math.floor(y / 0.2), a = Math.floor(((Math.atan2(z / DEEP, x / WIDE) + Math.PI) / TAU) * 64);
    if (n === 11 || n === 16) return HAT.band; if (n === 12) return a % 4 === 0 ? HAT.dark : HAT.band; if (n === 13) return a % 4 === 2 ? HAT.band : HAT.dark; if (n === 14) return a % 2 ? HAT.dark : HAT.band; if (n === 15) return a % 4 === 0 ? HAT.dark : HAT.band;
    return n % 6 === 1 && n > 16 ? HAT.band : HAT.main;
  };
  const ribs = Array.from({ length: 58 }, (_, i) => { const a = (i / 58) * TAU, c = Math.cos(a), s = Math.sin(a), at = (k, y) => [c * WIDE * k, y, s * DEEP * k]; return Math.abs(c) < 0.31 && s > 0 ? null : paint(sausage([at(1.02, 0.02), at(1.1, 0.28), at(1.07, 0.62)], 0.15, 0.13, { seg: 4, round: 7 }), i % 2 ? HAT.band : '#f0d9b8', { dark: 0.2, rise: 0.4 }); }).filter(Boolean);
  return join(paint(oval(turned(line, 96)), row, { dark: 0.22, rise: 0.8 }), ...ribs);
}
const arch = (w, h) => { const d = new THREE.Shape(); d.moveTo(-w, 0); d.lineTo(w, 0); d.lineTo(w, h); d.absarc(0, h, w, 0, Math.PI); d.closePath(); return d; };
const archLine = (w, h) => Array.from({ length: 19 }, (_, i) => (i < 5 ? [w, 0.12 + (i / 5) * (h - 0.12)] : i > 13 ? [-w, h - ((i - 13) / 5) * (h - 0.12)] : [Math.cos(((i - 5) / 8) * Math.PI) * w, h + Math.sin(((i - 5) / 8) * Math.PI) * w]));
function hatFelt() {
  const parts = [], z = DEEP - 0.06;
  parts.push(cut(arch(0.86, 1.3), 0.34, HAT.band).translate(0, 0.05, z), cut(arch(0.66, 1.3), 0.34, F.teal).translate(0, 0.06, z + 0.1), ...sew(archLine(0.76, 1.3).map(([x, y]) => [x, y + 0.05, z + 0.19]), { step: 0.22, long: 0.6, r: 0.034, hex: HAT.dark }));
  for (const x of [-0.22, 0.22]) parts.push(...sew([[x, 0.25, z + 0.29], [x, 1.65, z + 0.29]], { step: 0.22, long: 0.55, r: 0.024, hex: '#a5dcc9' }));
  parts.push(...button(0.16, F.ochre).map((g) => g.rotateX(Math.PI / 2).translate(0.42, 0.95, z + 0.27)), cut(heart(0.2), 0.08, F.rose).translate(0, 1.42, z + 0.31));
  for (const s of [-1, 1]) { // round windows with a cross of thread, a window box of pom-poms under each
    const x = s * 1.62, y = 1.45, u = front(x, y, 0.06), turn = s * 0.42, at = (g) => g.rotateY(turn).translate(x, y, u);
    parts.push(...[paint(ball(0.5, 1, 1, 0.2, 20, 12), HAT.band, flat), paint(ball(0.39, 1, 1, 0.2, 18, 10).translate(0, 0, 0.06), '#ffe9a8', flat), stitch([-0.39, 0, 0.14], [0.39, 0, 0.14], 0.04, HAT.dark), stitch([0, -0.39, 0.14], [0, 0.39, 0.14], 0.04, HAT.dark), ...sew(around(18, 0.445, 0).map(([a, , b]) => [a, b, 0.1]), { closed: true, step: 0.18, long: 0.6, r: 0.026, hex: HAT.dark }),
      paint(lumpy(sausage([[-0.52, -0.68, 0.16], [0, -0.7, 0.2], [0.52, -0.68, 0.16]], 0.15, 0.15, { seg: 8, round: 9 }), 0.03, 3), F.teal, flat)].map(at));
    [['blush', -0.36], ['gold', 0], ['grape', 0.36]].forEach(([k, a], i) => parts.push(...pompom(0.17, felt.TONES[k], i + 3).map((g) => at(g.translate(a, -0.5, 0.2)))));
  }
  parts.push(...pompom(0.92, ['#d9c3a5', '#fff3dc', '#ffffff', '#fdf3df'], 7).map((g) => g.translate(0, 4.75, 0)));                                                         // the bobble, of her own wool
  parts.push(...[paint(turned([[0.36, 0], [0.32, 0.5], [0.24, 0.7], [0.001, 0.75]], 20), (x, y, u) => (y > 0.12 && Math.sin(y * 38) * Math.sin(Math.atan2(u, x) * 16) > 0.45 ? '#8e98ad' : '#ccd3e0'), flat), paint(new THREE.TorusGeometry(0.37, 0.055, 6, 22).rotateX(Math.PI / 2), '#e6eaf2', flat)].map((g) => g.rotateZ(-0.5).translate(1.62, 3.0, -0.6)));   // a thimble for a chimney
  parts.push(paint(lumpy(ball(1.05, 1, 0.12, 0.52, 22, 8), 0.02, 3).translate(0, 0.05, z + 0.72), F.lilac, flat), ...sew(around(18, 0.88, 0.14).map(([x, y, u]) => [x, y, u * 0.5 + z + 0.72]), { closed: true, step: 0.25, long: 0.55, r: 0.028 }));
  return join(parts);
}
function house() { const g = thing('hat-house', hatKnit, 1, knitted); g.add(...thing('hat-house-felt', hatFelt).children); return g; }

// ---------------------------------------------------------------- the garden's frames: stuffed rolls sewn round, a cotton reel at each corner
function bedFrame(p) {
  const parts = [paint(puffBox({ width: p.w + 0.2, height: 0.24, depth: p.d + 0.2 }).translate(0, 0.08, 0), '#6b4436', flat)], x = p.w / 2 + 0.2, z = p.d / 2 + 0.2;
  const rolled = (a, b) => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 0.42), at = (k, o, y) => [mix(a[0], b[0], k) + (a[0] === b[0] ? o : 0), y, mix(a[1], b[1], k) + (a[1] === b[1] ? o : 0)];
    parts.push(paint(lumpy(sausage([at(0, 0, 0.26), at(0.5, 0, 0.28), at(1, 0, 0.26)], 0.25, 0.25, { seg: 16, round: 12 }), 0.03, 2), (u, y, v) => (Math.floor((u + v + 40) / 0.62) % 2 ? F.sky : '#7fb7d2'), { dark: 0.25, rise: 0.3 }));
    for (let i = 1; i < n; i++) for (const s of [-1, 1]) parts.push(stitch(at(i / n, s * 0.24, 0.3), at((i + 0.35) / n, s * 0.12, 0.5), 0.03, F.cream)); };
  for (const s of [-1, 1]) { rolled([-x, s * z], [x, s * z]); rolled([s * x, -z], [s * x, z]); }
  [[-1, -1, F.coral], [1, -1, F.ochre], [1, 1, F.coral], [-1, 1, F.ochre]].forEach(([a, b, hex]) => parts.push(...reel(0.33, 0.68, hex).map((g) => g.translate(a * x, 0, b * z))));
  return join(parts);
}
// a basket crocheted from thick yarn, open at the top: the fruit lies at y 0.5
function basket() {
  const parts = [paint(turned([[0.001, 0.05], [0.42, 0.05], [0.55, 0.5]], 20), '#9a7452', flat)], hoop = (r, y, t, hex) => paint(new THREE.TorusGeometry(r, t, 7, 30).rotateX(Math.PI / 2).translate(0, y, 0), (x, u, z) => (Math.sin(Math.atan2(z, x) * 26 + y * 40) > 0 ? hex : blend(hex, '#7a5330', 0.28)), flat);
  for (let i = 0; i < 6; i++) parts.push(hoop(0.45 + i * 0.032, 0.07 + i * 0.112, 0.082, i === 3 ? F.coral : i % 2 ? '#e9c48f' : '#dcb078'));
  for (const s of [-1, 1]) parts.push(paint(sausage([[s * 0.6, 0.5, -0.2], [s * 0.86, 0.82, -0.12], [s * 0.86, 0.82, 0.12], [s * 0.6, 0.5, 0.2]], 0.06, 0.06, { seg: 14, round: 7 }), F.coral, flat));
  return join(parts);
}
// ---------------------------------------------------------------- rocks: stuffed stones patched and sewn, a heap of yarn, a tower of reels
function stones() {
  const q = seeded(6), parts = [];
  [[0, 0, 1.15, '#a9a2cf'], [-1.02, 0.5, 0.68, '#c9bfe2'], [0.95, 0.62, 0.56, '#8f9ecb']].forEach(([x, z, r, hex], i) => {
    parts.push(paint(lumpy(ball(r, 1.1, 0.86, 1, 26, 16), 0.08, 1.4, i), hex, { dark: 0.28, rise: r }).translate(x, r * 0.62, z));
    parts.push(...sew(Array.from({ length: 11 }, (_, j) => { const a = -1.25 + (j / 10) * 2.5; return [x + Math.sin(a) * r * 1.1, r * 0.62 + Math.cos(a) * r * 0.86 + 0.01, z + r * 0.12]; }), { step: 0.24, long: 0.55, r: 0.032 }));
    const a = q() * 0.6 - 0.3; parts.push(...[cut(new THREE.Shape().absarc(0, 0, r * 0.3, 0, TAU), 0.06, [F.ochre, F.coral, F.rose][i]), ...sew(around(9, r * 0.25, 0).map(([u, , v]) => [u, v, 0.05]), { closed: true, step: 0.15, long: 0.55, r: 0.02 })].map((g) => g.rotateX(-0.35).rotateY(a).translate(x + Math.sin(a) * r * 1.02, r * 0.86, z + Math.cos(a) * r * 0.93)));
  });
  return join(parts);
}
const heap = () => join(...yarn(0.86, F.teal, '#2f7f7c', 4, 20).map((g) => g.translate(-0.5, 0, -0.1)), ...yarn(0.68, F.ochre, '#c98a2e', 7).map((g) => g.translate(0.82, 0, 0.2)), ...yarn(0.5, F.rose, F.berry, 9).map((g) => g.translate(0.12, 0, 0.98)), ...yarn(0.52, F.lilac, F.plum, 11).map((g) => g.translate(0.2, 1.2, 0)),
  ...[[0.45, 0.2], [-0.4, 0.3]].flatMap(([a, b]) => needle(2.2, F.coral, 0.06).map((g) => g.rotateZ(a).rotateX(-b).translate(-0.5, 0.8, -0.1))));
const tower = () => join(...reel(1.05, 1.15, F.plum), ...reel(0.82, 1.0, F.coral).map((g) => g.rotateY(0.4).translate(0.08, 1.15, 0)), ...reel(0.6, 0.85, F.sky).map((g) => g.translate(-0.05, 2.15, 0.03)), ...pompom(0.42, felt.TONES.gold, 5).map((g) => g.translate(-0.05, 3.3, 0.03)));

export const kinds = { ...felt.kinds, house, bed: (p) => thing('home-bed', () => bedFrame(p)), basket: () => thing('home-basket', basket), rockLargeA: () => thing('home-stones', stones), rockLargeC: () => thing('home-heap', heap), rockTall: () => thing('home-tower', tower) };
export const parts = () => { felt.parts(); once('home-basket', basket); };
