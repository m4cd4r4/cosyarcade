// The café on Critter Village out of the same sewing box as its island (felt.js): a giant knitted teapot outside; inside, walls of quilted
// felt with bunting, a big felt pot on a stove of cotton reels, tables that are buttons on a reel and a pincushion to sit on.
// The things keep cafeprops.js's userData, so cafegame.js works them without knowing which look it is.
import * as THREE from '../../../vendor/three.module.js';
import { lumpy, paint, blend, join, ball, sausage, turned } from '../../../shared/looks/stuff.js';
import { F, felt, knit, cut, heart, sew, stitch, pompom, button, reel, needle, around } from '../../../shared/looks/felt.js';
import { TAU, mix } from '../../../shared/looks/maths.js';
import { CAFE_VIS as V, POT_SIDE, SPOUT, HANDLE, addSteam, potParts, tablePlaces } from '../cafeprops.js';
import { HOUSE_VIS } from '../houseprops.js';
import { CAFE } from '../islands/cafe.js';

const flat = { dark: 0 }, wool = felt(), knitted = knit(), store = new Map();
const mesh = (key, make, mat = wool) => { if (!store.has(key)) store.set(key, make()); return new THREE.Mesh(store.get(key), mat); };
const smooth = (pts, n) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n).map((p) => [Math.max(0.001, p.x), p.y]);
const box = (w, h, d, hex, x, y, z, amp = 0.03) => paint(lumpy(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 0.5)), Math.max(1, Math.round(h / 0.5)), Math.max(1, Math.round(d / 0.5))), amp, 2, x + y).translate(x, y, z), hex, flat);
const archShape = (r, h) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI); s.closePath(); return s; };
const archLine = (r, h, z) => [[r, 0.08, z], [r, h * 0.5, z], ...Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * Math.PI) * r, h + Math.sin((i / 8) * Math.PI) * r, z]), [-r, h * 0.5, z], [-r, 0.08, z]];

// ---------------------------------------------------------------- outside: the teapot
const sideAt = (y) => { for (let i = 1; i < POT_SIDE.length; i++) if (y <= POT_SIDE[i][1]) return mix(POT_SIDE[i - 1][0], POT_SIDE[i][0], (y - POT_SIDE[i - 1][1]) / (POT_SIDE[i][1] - POT_SIDE[i - 1][1])); return 0.9; };
function potKnit() {
  const row = (x, y, z) => { const n = Math.floor(y / 0.2), a = Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 56); if (n === 1 || n === 14) return F.cream; if (n === 4 || n === 11) return a % 4 < 2 ? F.cream : F.coral; if (n > 4 && n < 11) { const u = a % 8, v = n - 5; return [[2, 5], [1, 3, 4, 6], [1, 6], [2, 5], [3, 4], []][5 - v]?.includes(u) ? F.cream : F.coral; } return F.coral; };
  return join([paint(turned(smooth(POT_SIDE, 40), 112), row, { dark: 0.22, rise: 0.6 }),
    ...Array.from({ length: 42 }, (_, i) => paint(sausage([[1.8, 0, 0], [2.0, 0.16, 0], [2.02, 0.34, 0]], 0.12, 0.1, { seg: 4, round: 6 }), i % 2 ? F.cream : '#c95a48', { dark: 0.2, rise: 0.3 }).rotateY((i / 42) * TAU)),
    paint(turned(smooth([[1.18, 3.12], [1.12, 3.32], [0.8, 3.62], [0.36, 3.78], [0.001, 3.8]], 18), 64), (x, y) => (Math.floor(y / 0.12) % 2 ? F.ochre : F.cream), flat)]);
}
function potFelt() {
  const parts = [], z = 2.28, h = 1.15, r = 0.72;
  parts.push(paint(lumpy(sausage(SPOUT, 0.52, 0.27, { seg: 26, round: 16 }), 0.03, 3), F.cream, { dark: 0.2, rise: 0.4 }), ...sew(around(12, 0.31, 0).map(([a, , b]) => [3.5 + a * 0.75, 2.98 - a * 0.42, b]), { closed: true, step: 0.17, long: 0.6, r: 0.028, hex: F.berry }));
  parts.push(paint(lumpy(sausage(HANDLE, 0.26, 0.24, { seg: 34, round: 14 }), 0.03, 3), F.cream, { dark: 0.2, rise: 0.4 }));
  parts.push(...pompom(0.42, [F.berry, F.rose, '#ffd0dc', '#ffffff'], 5).map((g) => g.translate(0, 4.08, 0)));
  parts.push(cut(archShape(r + 0.2, h), 0.34, F.cream).translate(0, 0.02, z - 0.08), cut(archShape(r, h), 0.32, F.teal).translate(0, 0.04, z + 0.03));
  parts.push(...sew(archLine(r + 0.1, h, z + 0.29), { step: 0.2, long: 0.6, r: 0.03, hex: F.berry }), ...button(0.15, F.ochre).map((g) => g.rotateX(Math.PI / 2).translate(0.46, 0.85, z + 0.33)));
  // a cup on the door, a heart over it
  const cup = new THREE.Shape(); cup.moveTo(-0.3, 0.26); cup.lineTo(0.3, 0.26); cup.quadraticCurveTo(0.3, -0.2, 0.12, -0.26); cup.lineTo(-0.12, -0.26); cup.quadraticCurveTo(-0.3, -0.2, -0.3, 0.26);
  parts.push(cut(cup, 0.09, F.cream).translate(-0.08, 1.1, z + 0.34), paint(new THREE.TorusGeometry(0.13, 0.04, 7, 16).translate(0.26, 1.14, z + 0.39), F.cream, flat), cut(heart(0.14), 0.08, F.coral).translate(-0.08, 1.56, z + 0.34));
  for (const s of [-1, 1]) { // round windows, warm inside
    const y = 1.55, out = [paint(ball(0.46, 1, 1, 0.22, 20, 12), F.cream, flat), paint(ball(0.35, 1, 1, 0.22, 18, 10).translate(0, 0, 0.05), '#ffe9a8', flat), stitch([-0.34, 0, 0.12], [0.34, 0, 0.12], 0.038, F.berry), stitch([0, -0.34, 0.12], [0, 0.34, 0.12], 0.038, F.berry)];
    parts.push(...out.map((g) => g.translate(0, y, sideAt(y) + 0.02).rotateY(s * 0.76)));
  }
  parts.push(paint(lumpy(ball(1.1, 1, 0.12, 0.6, 22, 8), 0.02, 3).translate(0, 0.05, z + 0.62), F.berry, flat), ...sew(around(18, 0.93, 0.14).map(([x, y, u]) => [x, y, u * 0.6 + z + 0.62]), { closed: true, step: 0.26, long: 0.55, r: 0.028 }));
  return join(parts);
}
export const teapot = () => { const g = new THREE.Group(); g.add(mesh('teapot', potKnit, knitted), mesh('teapotFelt', potFelt)); return addSteam(g); };

// ---------------------------------------------------------------- the room
function shell() {
  const R = CAFE.shape.ROOM, H = V.walls.h, t = V.walls.t, w = R.x1 - R.x0, d = R.z1 - R.z0, parts = [], hues = ['#f3e2c2', '#ead3ac', '#f8ecd2', '#e6cfae'], S = 2;
  parts.push(box(w + t * 2, 0.3, d + t, F.brown, 0, -0.22, t / 2));
  for (let i = 0; i < w / S; i++) for (let j = 0; j < d / S; j++) parts.push(box(S - 0.05, 0.16, S - 0.05, (i + j) % 2 ? hues[(i * 3 + j) % 4] : blend(F.rose, F.cream, 0.55), R.x0 + (i + 0.5) * S, -0.07, R.z0 + (j + 0.5) * S));
  for (let i = 1; i < w / S; i++) parts.push(...sew([[R.x0 + i * S, 0.02, R.z0 + 0.1], [R.x0 + i * S, 0.02, R.z1 - 0.1]], { step: 0.34, long: 0.55, r: 0.026 }));
  for (let j = 1; j < d / S; j++) parts.push(...sew([[R.x0 + 0.1, 0.02, R.z0 + j * S], [R.x1 - 0.1, 0.02, R.z0 + j * S]], { step: 0.34, long: 0.55, r: 0.026 }));
  // the back wall: wide strips sewn together, a darker band below; the side walls plain
  const n = 9, s = (w + t * 2) / n, tone = [F.teal, blend(F.teal, '#ffffff', 0.18)];
  for (let i = 0; i < n; i++) { const x = R.x0 - t + (i + 0.5) * s; parts.push(box(s, H, t, blend(tone[i % 2], F.cream, 0.42), x, H / 2, R.z0 - t / 2)); if (i) parts.push(...sew([[x - s / 2, 1.35, R.z0 + 0.03], [x - s / 2, H - 0.15, R.z0 + 0.03]], { step: 0.3, long: 0.55, r: 0.026 })); }
  parts.push(box(w, 1.2, 0.1, F.cream, 0, 0.6, R.z0 + 0.04), ...sew([[R.x0 + 0.1, 1.08, R.z0 + 0.12], [R.x1 - 0.1, 1.08, R.z0 + 0.12]], { step: 0.32, long: 0.6, r: 0.03, hex: F.berry }));
  for (const e of [-1, 1]) { parts.push(box(t, H, d, blend(F.rose, F.cream, 0.35), e * (w + t) / 2, H / 2, 0)); parts.push(paint(sausage([[e * (w + t) / 2, H, R.z0 - t], [e * (w + t) / 2, H + 0.04, 0], [e * (w + t) / 2, H, R.z1]], 0.27, 0.27, { seg: 16, round: 10 }), F.berry, flat)); }
  parts.push(paint(sausage([[R.x0 - t, H, R.z0 - t / 2], [0, H + 0.05, R.z0 - t / 2], [R.x1 + t, H, R.z0 - t / 2]], 0.27, 0.27, { seg: 24, round: 10 }), F.berry, flat));
  // two round windows with the sky in them, and bunting between
  for (const x of [-5.6, 5.6]) parts.push(paint(ball(1.05, 1, 1, 0.16, 30, 14).translate(x, 2.75, R.z0 + 0.03), F.cream, flat), paint(ball(0.86, 1, 1, 0.16, 28, 12).translate(x, 2.75, R.z0 + 0.08), '#a9dcf0', flat), stitch([x - 0.85, 2.75, R.z0 + 0.22], [x + 0.85, 2.75, R.z0 + 0.22], 0.05, F.cream), stitch([x, 1.9, R.z0 + 0.22], [x, 3.6, R.z0 + 0.22], 0.05, F.cream), ...sew(around(24, 0.96, 0).map(([a, , b]) => [x + a, 2.75 + b, R.z0 + 0.19]), { closed: true, step: 0.25, long: 0.55, r: 0.028, hex: F.berry }));
  const line = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return [-4.2 + k * 8.4, 3.95 - Math.sin(k * Math.PI) * 0.55, R.z0 + 0.16]; }), hue = [F.coral, F.ochre, F.sage, F.sky, F.lilac, F.rose];
  parts.push(paint(sausage(line, 0.035, 0.035, { seg: 30, round: 5 }), F.cream, flat));
  for (let i = 0; i < 12; i++) { const a = line[i], b = line[i + 1], f = new THREE.Shape(); f.moveTo(-0.27, 0); f.lineTo(0.27, 0); f.lineTo(0, -0.6); f.closePath(); parts.push(cut(f, 0.07, hue[i % 6]).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2])); }
  const gap = HOUSE_VIS.door.w / 2 + 0.25; for (const e of [-1, 1]) { const len = w / 2 + t - gap; parts.push(box(len, 0.62, t, F.cream, e * (gap + len / 2), 0.26, R.z1 + t / 2), paint(sausage([[e * gap, 0.6, R.z1 + t / 2], [e * (gap + len), 0.6, R.z1 + t / 2]], 0.2, 0.2, { seg: 8, round: 9 }), F.berry, flat)); }
  return join(parts);
}
function exitDoor() {
  const D = HOUSE_VIS.door, r = D.w / 2, h = D.h - r;
  return join([paint(sausage(archLine(r + 0.1, h, 0), 0.17, 0.17, { seg: 40, round: 10 }), F.ochre, flat), ...sew(archLine(r + 0.1, h, 0.17), { step: 0.24, long: 0.55, r: 0.028 }),
    cut(archShape(r - 0.08, h - 0.05), 0.12, F.teal).translate(r - 0.08, 0, 0).rotateY(-1.15).translate(-r + 0.08, 0, 0),
    paint(lumpy(ball(1, 1, 0.09, 0.55, 24, 8), 0.02, 3).translate(0, 0.05, -0.85), F.coral, flat), ...sew(around(18, 0.85, 0.12).map(([x, y, z]) => [x, y, z * 0.55 - 0.85]), { closed: true, step: 0.26, long: 0.55, r: 0.026 })]);
}
function pot() {
  const P = V.pot, r = P.r, side = smooth([[0.7, P.base], [r * 0.98, P.base + 0.2], [r * 1.06, P.base + P.h * 0.55], [r, P.base + P.h], [r + 0.13, P.base + P.h + 0.05], [r + 0.02, P.base + P.h + 0.13], [r - 0.06, P.base + P.h], [r - 0.04, P.base + 0.45]], 36), parts = [];
  parts.push(paint(turned(side, 64), (x, y) => (y > P.base + 0.42 && y < P.base + 0.72 ? F.cream : F.teal), { dark: 0.2, rise: 0.5 }));
  parts.push(...sew(around(26, r * 1.075, P.base + 0.57), { closed: true, step: 0.3, long: 0.55, r: 0.034, hex: F.berry }));
  for (const s of [-1, 1]) parts.push(paint(sausage([[s * r, 1.2, 0], [s * (r + 0.42), 1.28, 0], [s * (r + 0.4), 0.85, 0], [s * r, 0.8, 0]], 0.1, 0.1, { seg: 14, round: 8 }), F.ochre, flat));
  for (const [x, z] of [[-0.7, 0.6], [0.7, 0.6], [-0.7, -0.6], [0.7, -0.6]]) parts.push(...reel(0.3, 0.4, F.coral).map((g) => g.translate(x, 0, z)));
  parts.push(...[0, 1, 2, 3, 4].map((i) => cut(heart(0.13), 0.06, i % 2 ? F.ochre : F.coral, { curve: 5 }).rotateX(-0.25).translate((i - 2) * 0.22, 0.12 + (i % 2) * 0.05, 1.02)));   // the fire under it
  return join(parts);
}
function shelf() {
  const parts = [], fruit = [['#d9342f', 0], ['#f58a1f', 1], ['#9cc23a', 2]];
  for (const s of [-1, 1]) parts.push(...needle(2.35, [F.berry, F.ochre][(s + 1) / 2], 0.08).map((g) => g.translate(s * 0.72, 0, 0)));
  for (const y of [0.6, 1.55]) { parts.push(box(1.7, 0.13, 0.75, F.wood[0], 0, y, 0), ...sew([[-0.8, y, 0.4], [0.8, y, 0.4]], { step: 0.22, long: 0.55, r: 0.025, hex: F.berry })); for (const [hex, i] of fruit) for (const k of [-0.13, 0.13]) parts.push(paint(lumpy(ball(0.18, 1, i === 2 ? 1.2 : 0.94, 1, 12, 9), 0.015, 4).translate((i - 1) * 0.5 + k, y + 0.24, k), hex, { dark: 0.2, rise: 0.3 }), paint(sausage([[(i - 1) * 0.5 + k, y + 0.4, k], [(i - 1) * 0.5 + k + 0.04, y + 0.5, k]], 0.022, 0.02, { seg: 2, round: 5 }), F.brown, flat)); }
  return join(parts);
}
function table(cat, n) {
  const T = V.table, top = [F.cream, F.sky, F.sage][n % 3], parts = [...reel(0.34, T.h - 0.05, cat ? F.berry : F.lilac).map((g) => g.translate(0, 0, T.z)), ...button(T.r, cat ? F.ochre : top).map((g) => g.scale(1, 0.6, 1).translate(0, T.h - 0.1, T.z))];
  // a doily for the bowl, a pincushion to sit on
  parts.push(paint(ball(0.55, 1, 0.05, 1, 22, 6).translate(0, T.h + 0.05, T.z + 0.1), cat ? F.cream : F.rose, flat), ...sew(around(16, 0.47, T.h + 0.08).map(([x, y, z]) => [x, y, z + T.z + 0.1]), { closed: true, step: 0.2, long: 0.55, r: 0.02, hex: F.berry }));
  parts.push(paint(lumpy(ball(0.66, 1, 0.46, 0.85, 20, 12), 0.03, 3).translate(0, T.seatH * 0.52, T.seatZ), (x, y, z) => (Math.floor(((Math.atan2(z - T.seatZ, x) + Math.PI) / TAU) * 12) % 2 ? (cat ? F.coral : F.teal) : F.cream), flat));
  if (cat) for (const [x, z, r] of [[0, 0.62, 0.13], [-0.17, 0.42, 0.07], [0, 0.36, 0.07], [0.17, 0.42, 0.07]]) parts.push(paint(ball(r, 1, 0.3, 1, 10, 6).translate(x + 0.55, T.h + 0.04, z + T.z - 0.5), F.brown, flat));   // a paw print: this one is the cat's
  return join(parts);
}

export { SKIN, LIGHT, makeIsle } from './felt.js';
export const kinds = {
  cafeShell: () => { const g = new THREE.Group(); g.add(mesh('shell', shell)); return g; },
  exitDoor: () => { const g = new THREE.Group(); g.add(mesh('exit', exitDoor)); return g; },
  cafePot: () => { const g = new THREE.Group(); g.add(mesh('pot', pot)); return potParts(g); },
  cafeShelf: () => { const g = new THREE.Group(); g.add(mesh('shelf', shelf)); return g; },
  cafeTable: (p) => { const cat = p.seat === 'cat', n = cat ? 0 : p.seat, g = new THREE.Group(); g.add(mesh('table' + (cat ? 'Cat' : n), () => table(cat, n))); return tablePlaces(g); },
};
