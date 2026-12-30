// Upstairs in the cottage on Home Isle, in the same clay as the ground floor (clayhouse.js): the living room, the laundry and the
// bathroom. Each piece is built as it always was and its still parts are swapped for moulded ones (recast), so what moves (the
// drum, the bubbles, the smile in the mirror, the washing) keeps the names upstairsgame.js knows.
import * as THREE from '../../../vendor/three.module.js';
import { lumpy, paint, blend, join, ball, sausage, turned, pat } from '../../../shared/looks/stuff.js';
import { outline } from '../../../shared/looks/clay.js';
import { TAU } from '../../../shared/looks/maths.js';
import { SKIN, LIGHT, roll, hoop, solid, shiny, makeIsle } from './clay.js';
import { kinds as ground, recast, box, knob, stamp, star, coil, shell, glaze, mould } from './clayhouse.js';
import { UPSTAIRS } from '../islands/upstairs.js';
import { UP_VIS as U, buildUpShell, buildBath, buildBasin, buildWasher, buildHamper, buildAirer, buildSofa, buildCoffeeTable } from '../upstairsprops.js';

export { SKIN, LIGHT, makeIsle };

const CORAL = '#e2513f', MUSTARD = '#f5b52e', TEAL = '#2aa39a', CREAM = '#fff0dc', RUST = '#c96a48', DARK = '#5a3226', BLUE = '#2b6fd0', PINK = '#ff9ec4';
const NO = { dark: 0 }, SOFT = { dark: 0.22, rise: 0.5 };
const lone = (key, make) => { const g = new THREE.Group(); g.add(recast(new THREE.Mesh(), key, make)); return g; };
// a rolled snake laid round an outline that stands on a wall
const ringOn = (shape, thick, hex, y, z, n = 32) => roll(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU, r = shape(a); return [Math.cos(a) * r, y + Math.sin(a) * r, z]; }), thick, hex, { seg: n + 10 });

function upShell() {
  const { shape: { ROOM: R }, parts, rooms } = UPSTAIRS, g = buildUpShell({ room: R, parts, rooms }), [living, laundry, bath] = rooms;
  recast(g.children[0], 'upShell', () => shell({ room: R, parts, windows: U.window.at, tiled: [bath.x0, bath.x1], door: false, ends: ['#ffc7a8', '#a6ded4'], walls: [
    { x0: living.x0, x1: living.x1, hex: '#ffc7a8', dot: '#fff0e2' }, { x0: laundry.x0, x1: laundry.x1, hex: '#cbbaf2', dot: '#efe8ff' }, { x0: bath.x0, x1: bath.x1, hex: '#a6ded4', dot: '#e6fbf6', tiles: true }] }));
  return glaze(g);
}
function stairsDown() { // steps going down into the dark, a rolled rail round three sides
  const W = U.well, r = W.r, d = r * 1.2, h = W.h;
  return lone('well', () => [box(r * 2 - 0.05, 0.08, d * 2 - 0.05, '#2e1c18', 0, 0.01, 0, NO), ...[0, 1, 2].map((i) => box(r * 2 - 0.3, 0.06, 0.52, blend('#e89562', '#3a241d', i * 0.4), 0, 0.055 - i * 0.012, d - 0.4 - i * 0.6, NO)),
    roll([[-r, h, d], [-r, h + 0.02, 0], [-r, h, -d + 0.15], [-r + 0.15, h, -d], [0, h + 0.02, -d], [r - 0.15, h, -d], [r, h, -d + 0.15], [r, h + 0.02, 0], [r, h, d]], 0.11, MUSTARD, { seg: 40 }),
    ...[[-r, d], [r, d], [-r, -d], [r, -d], [-r, 0], [r, 0], [0, -d]].map(([x, z]) => roll([[x, 0, z], [x + 0.01, h / 2, z], [x, h, z]], 0.075, CREAM, { seg: 5 })), ...[-r, r].map((x) => knob(0.18, CORAL, x, h + 0.04, d))]);
}
function gate(p) { // a low fence of rolled pickets with round heads across a room still shut
  const G = U.gate, line = UPSTAIRS.gates.find((g) => g.room === p.room), a = line.z0 - p.z, b = line.z1 - p.z, m = (a + b) / 2, n = Math.round((b - a) / 0.42);
  return lone('gate-' + p.room, () => [...[0.34, G.h - 0.2].map((y) => roll([[0, y, a], [0, y + 0.02, m], [0, y, b]], 0.085, CREAM)),
    ...Array.from({ length: n }, (_, i) => { const z = a + ((i + 0.5) / n) * (b - a), hue = [PINK, '#8fd8d2', '#ffd36a'][i % 3]; return [roll([[0.05, 0.03, z], [0.06, G.h / 2, z], [0.05, G.h - 0.05, z]], 0.09, hue, { seg: 5 }), knob(0.12, hue, 0.05, G.h, z)]; }).flat(),
    ...[a, b - 0.08].flatMap((z) => [roll([[0, 0, z], [0.01, 0.6, z], [0, G.h + 0.1, z]], 0.15, TEAL, { seg: 6 }), knob(0.2, CORAL, 0, G.h + 0.22, z)])]);
}

// ---------------------------------------------------------------- the bathroom
const TUB = outline(U.bath.w / 2, U.bath.d / 2, 0, 1);
function bath() {
  const B = U.bath, top = 0.22 + B.h, g = buildBath(), water = g.children[1];
  recast(g.children[0], 'bath', () => [paint(lumpy(pat(TUB, [[0.01, 0.36], [0.66, 0.38], [0.84, 0.52], [0.9, top - 0.06], [0.95, top + 0.03], [1.03, top + 0.04], [1.09, top - 0.05], [1.05, top - 0.16], [1.0, 0.62], [0.88, 0.3], [0.6, 0.2], [0.01, 0.2]], 72), 0.03, 2), (x, y) => blend('#f7f1ec', '#ffffff', y), { dark: 0.12, rise: 0.4 }),
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => paint(ball(0.17, 1, 0.85, 1.1, 10, 7).translate(a * (B.w / 2 - 0.32), 0.12, b * (B.d / 2 - 0.2)), MUSTARD, NO))),
    ...Array.from({ length: 9 }, (_, i) => stamp(star(0.1), 0.05, [PINK, '#8fd8d2', '#ffd36a'][i % 3], (i - 4) * 0.27, 0.72 + (i % 2) * 0.16, B.d / 2 * (1.0 - Math.abs(i - 4) ** 3 * 0.0012), 24)),
    roll([[B.w / 2 - 0.1, top, -0.42], [B.w / 2 - 0.1, top + 0.42, -0.42], [B.w / 2 - 0.32, top + 0.52, -0.36], [B.w / 2 - 0.46, top + 0.36, -0.32]], 0.075, MUSTARD), knob(0.1, CORAL, B.w / 2 - 0.02, top + 0.12, -0.12)], shiny);
  water.geometry = mould('bathWater', () => pat(TUB, [[0.01, 0], [0.5, 0], [0.89, 0]], 48));
  return g;
}
function basin() {
  const B = U.basin, M = U.mirror, g = buildBasin(), [body, , glass] = g.children, oval = outline(M.w / 2, M.h / 2, 0, 1), rim = outline(M.w / 2 + 0.07, M.h / 2 + 0.07, 0, 1);
  recast(body, 'basin', () => [paint(lumpy(turned([[0.001, 0], [0.38, 0], [0.36, 0.1], [0.2, 0.22], [0.17, 0.55], [0.3, 0.72], [B.r, 0.9], [B.r + 0.06, B.h + 0.08], [B.r - 0.02, B.h + 0.12], [B.r - 0.09, B.h + 0.04], [0.3, B.h - 0.06], [0.001, B.h - 0.08]], 30), 0.02, 3), '#ffffff', { dark: 0.12, rise: 0.4 }), hoop(0.24, 0.2, 0.06, MUSTARD, 18),
    roll([[0, B.h, -B.r * 0.86], [0, B.h + 0.34, -B.r * 0.86], [0, B.h + 0.44, -B.r * 0.55], [0, B.h + 0.34, -B.r * 0.3]], 0.065, MUSTARD), ...[-1, 1].map((s) => knob(0.075, s < 0 ? BLUE : CORAL, s * 0.24, B.h + 0.16, -B.r * 0.8)),
    ringOn(rim, 0.13, MUSTARD, M.y, M.back + 0.03, 36), ...Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * TAU, r = rim(a) + 0.02; return knob(0.085, [CORAL, PINK][i % 2], Math.cos(a) * r, M.y + Math.sin(a) * r, M.back + 0.14); })], shiny);
  glass.geometry = mould('mirror', () => pat(oval, [[0.01, 0.02], [0.6, 0.02], [1, 0.02]], 40).rotateX(Math.PI / 2));
  return g;
}

// ---------------------------------------------------------------- the laundry
function washer() {
  const W = U.washer, g = buildWasher(), [body, ring] = g.children, z = W.d / 2;
  recast(body, 'washer', () => [box(W.w, W.h, W.d, '#f4f1fb', 0, W.h / 2, 0, { dark: 0.15, rise: 0.5 }), box(W.w + 0.08, 0.14, W.d + 0.08, '#8f7bd0', 0, W.h + 0.02, 0, NO), stamp(outline(W.w / 2 - 0.12, 0.13, 0.01, 3), 0.07, '#cbbaf2', 0, W.h - 0.22, z - 0.02), ...[[-0.6, CORAL], [-0.32, MUSTARD]].map(([x, hex]) => knob(0.09, hex, x, W.h - 0.22, z + 0.07)), stamp(star(0.1), 0.05, '#ffffff', 0.5, W.h - 0.22, z + 0.04, 24), ...[-1, 1].map((s) => knob(0.13, '#8f7bd0', s * (W.w / 2 - 0.2), 0.08, z - 0.12))]);
  recast(ring, 'washerRing', () => [ringOn(() => W.doorR, 0.12, TEAL, 0, 0, 28), roll([[W.doorR + 0.02, -0.16, 0.1], [W.doorR + 0.07, 0, 0.14], [W.doorR + 0.02, 0.16, 0.1]], 0.06, MUSTARD, { seg: 6 })]);
  return g;
}
function hamper() { // a basket coiled up from the floor
  const H = U.hamper, g = buildHamper(), n = 7;
  recast(g.children[0], 'hamper', () => [...Array.from({ length: n }, (_, i) => hoop(H.r * (0.82 + 0.17 * Math.sin((i / (n - 1)) * 1.7)), 0.08 + i * (H.h - 0.08) / (n - 1), 0.095, i % 3 === 1 ? '#e8bd7a' : i === n - 1 ? CORAL : '#c98d4d')), paint(turned([[H.r * 0.98, H.h - 0.22], [0.001, H.h - 0.22]], 18), DARK, NO), ...[-1, 1].map((s) => roll([[s * H.r * 0.98, H.h - 0.1, -0.2], [s * (H.r + 0.2), H.h + 0.12, 0], [s * H.r * 0.98, H.h - 0.1, 0.2]], 0.06, CORAL, { seg: 8 }))]);
  return g;
}
function airer() {
  const A = U.airer, g = buildAirer(), w = A.w / 2, d = A.d / 2;
  recast(g.children[0], 'airer', () => [...[-1, 1].flatMap((s) => [...[-1, 1].map((e) => roll([[s * w, 0.05, e * d], [s * w, A.h / 2, e * d * 0.52], [s * w, A.h, 0]], 0.08, '#f0c083', { seg: 8 })), roll([[s * w, 0.08, -d], [s * w, 0.1, 0], [s * w, 0.08, d]], 0.09, TEAL, { seg: 6 }), knob(0.16, CORAL, s * (w + 0.12), A.h, 0)]), roll([[-w - 0.1, A.h, 0], [0, A.h - 0.02, 0], [w + 0.1, A.h, 0]], 0.09, '#d08a52'), roll([[-w, A.h * 0.6, 0], [0, A.h * 0.6 - 0.02, 0], [w, A.h * 0.6, 0]], 0.065, '#d08a52')]);
  return g;
}

// ---------------------------------------------------------------- the living room
function sofa() {
  const S = U.sofa, g = buildSofa(), w = S.w / 2, d = S.d / 2, c = (S.w - S.arm * 2) / 2;
  recast(g.children[0], 'sofa', () => [box(S.w - 0.1, S.seatH - 0.12, S.d, '#4b83cc', 0, 0.12 + (S.seatH - 0.2) / 2, 0),
    ...[-1, 0, 1].map((i) => paint(lumpy(ball(1, (w - 0.35) / 2.55, 0.82, 0.36, 20, 14), 0.05, 1.6, i + 4).translate(i * (w - 0.35) * 0.62, S.seatH + 0.42, -d + 0.36), i ? '#6fa3e4' : '#5f95dc', { dark: 0.2, rise: 0.6 })),
    ...[-1, 1].flatMap((s) => [box(S.arm, S.seatH + 0.1, S.d, '#3f73ba', s * (w - S.arm / 2), (S.seatH + 0.1) / 2 + 0.1, 0), roll([[s * (w - S.arm / 2), S.seatH + 0.24, -d + 0.1], [s * (w - S.arm / 2), S.seatH + 0.27, 0], [s * (w - S.arm / 2), S.seatH + 0.24, d]], 0.33, '#6fa3e4'), stamp(star(0.16), 0.07, MUSTARD, s * (w - S.arm / 2), S.seatH + 0.25, d + 0.24)]),
    ...[-1, 1].map((s) => paint(lumpy(ball(1, c / 2 - 0.01, 0.2, (S.d - 0.5) / 2, 20, 12), 0.04, 2, s).translate(s * c / 2, S.seatH + 0.03, 0.2), '#ffd05a', { dark: 0.15, rise: 0.2 })),
    paint(lumpy(ball(0.46, 1, 0.86, 0.36, 14, 10), 0.05, 2.5).rotateZ(0.25).rotateX(-0.3).translate(-w + S.arm + 0.55, S.seatH + 0.5, -d + 0.86), PINK, NO), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => knob(0.16, RUST, a * (w - 0.3), 0.1, b * (d - 0.2))))]);
  return g;
}
function coffeeTable() {
  const T = U.table, R = U.rug, g = buildCoffeeTable(), [a, b] = g.children[1].children, s = T.board / 2 + 0.05;
  recast(g.children[0], 'coffeeTable', () => [paint(lumpy(turned([[0.001, 0], [0.75, 0], [0.72, 0.12], [0.3, 0.22], [0.26, 0.45], [0.5, T.h - 0.05], [0.001, T.h - 0.05]], 24), 0.03, 2.5), RUST, SOFT), paint(lumpy(turned([[0.001, T.h - 0.07], [T.r - 0.1, T.h - 0.07], [T.r, T.h], [T.r - 0.08, T.h + 0.06], [0.001, T.h + 0.06]], 40), 0.02, 2), '#e08a5a', NO), box(T.board + 0.1, 0.06, T.board + 0.1, CREAM, 0, T.h + 0.08, 0, NO), ...[[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]].map(([p, q], i) => roll([[p[0], T.h + 0.12, p[1]], [(p[0] + q[0]) / 2, T.h + 0.13, (p[1] + q[1]) / 2], [q[0], T.h + 0.12, q[1]]], 0.07, i % 2 ? TEAL : MUSTARD))]);
  a.rotation.x = 0; a.position.y = 0; b.visible = false; recast(a, 'upRug', () => coil(R.r, ['#7ccf72', '#fff0c8', '#4fae5e', '#d7e67c'], 1));
  return g;
}

export const kinds = { upShell, stairsDown, gate, bath, basin, washer, hamper, airer, sofa, coffeeTable, chest: ground.chest };
