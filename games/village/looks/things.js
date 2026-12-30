// The clay models that sit for their photo (photo.js): what a child must know at a glance at 40 px, so each is the whole thing (a
// carrot out of the ground), in the colours of the one in the garden. things[key]() gives { model, yaw, pitch }.
import * as THREE from '../../../vendor/three.module.js';
import { lumpy, paint, blend, join, ball, sausage, turned } from '../../../shared/looks/stuff.js';
import { clay } from '../../../shared/looks/clay.js';

const flat = { dark: 0 }, TAU = Math.PI * 2, skin = clay({ roughness: 0.42, envMapIntensity: 0.3 }, { scale: 0.9, bump: 1.6 });
const model = (...parts) => new THREE.Mesh(join(...parts.flat()), skin), ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
const leaf = (len, wid, hex, tip, curl = 0.02, seed = 0) => paint(lumpy(ball(1, wid / 2, 0.07, len / 2, 12, 8), curl, curl > 0.05 ? 4 : 3, seed).translate(0, 0, len / 2), (x, y, z) => blend(hex, tip, z / len), flat);   // lies along +z from its foot
const up = (g, lift, yaw, x = 0, y = 0, z = 0) => g.rotateX(-lift).rotateY(yaw).translate(x, y, z);

function heartLine(s) {
  const h = new THREE.Shape(), p = (x, y) => [x * s, y * s]; h.moveTo(...p(0, -0.95));
  h.bezierCurveTo(...p(-0.55, -0.5), ...p(-1.12, -0.05), ...p(-1.05, 0.42)); h.bezierCurveTo(...p(-0.98, 0.95), ...p(-0.25, 1.02), ...p(0, 0.5));
  h.bezierCurveTo(...p(0.25, 1.02), ...p(0.98, 0.95), ...p(1.05, 0.42)); h.bezierCurveTo(...p(1.12, -0.05), ...p(0.55, -0.5), ...p(0, -0.95)); return h;
}
const slabOf = (s, depth, bevel) => new THREE.ExtrudeGeometry(heartLine(s), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 7, curveSegments: 16 }).translate(0, 0, -depth / 2);
const front = { yaw: -0.12, pitch: 0.1 };
const LETTUCE = [[8, 0.95, 0.75, 0.62, '#4fb345', '#8fdc5c', -0.45], [7, 0.95, 0.72, 1.05, '#74cc52', '#b4ec78', -0.4], [5, 0.85, 0.66, 1.35, '#9be36a', '#d6f59c', -0.25]];   // rows of leaves from the outside in: how many, length, width, lift, colours, height

export const things = {
  heart: () => ({ ...front, model: model(
    paint(lumpy(slabOf(0.74, 0.12, 0.3), 0.03, 1.6), (x, y) => blend('#d92f4a', '#ff5a63', (y + 0.7) / 1.4), flat),
    paint(lumpy(ball(0.15, 1.5, 0.75, 0.4, 10, 8), 0.01, 3).rotateZ(0.6).translate(-0.5, 0.52, 0.36), '#ffc2c0', flat)) }),
  heartEmpty: () => ({ ...front, model: model(          // the mould a heart drops into: a rolled rim round a shallow floor
    paint(slabOf(0.84, 0.05, 0.05), '#e9c9a6', flat),
    paint(sausage(heartLine(0.86).getPoints(14).map((p) => [p.x, p.y, 0.08]), 0.14, 0.14, { seg: 70, round: 8 }), '#fff0d8', flat)) }),
  carrot: () => ({ yaw: 0.1, pitch: 0.12, model: model(
    paint(lumpy(turned([[0.001, -1.3], [0.09, -1.22], [0.24, -0.6], [0.4, 0.05], [0.47, 0.42], [0.36, 0.62], [0.001, 0.66]], 24), 0.05, 2), (x, y) => (Math.sin(y * 13 + x * 2) > 0.86 ? '#e06a00' : blend('#ff7d14', '#ffa03c', (y + 1.2) / 1.9)), flat),
    ring(6, (a, i) => up(leaf(1.05 + (i % 2) * 0.2, 0.34, '#2f9a42', '#7ed35a'), 1.12, a, 0, 0.56, 0)),
    up(leaf(1.2, 0.34, '#39b34a', '#8be065'), 1.5, 0, 0, 0.56, 0)).rotateZ(-0.5) }),
  pumpkin: () => ({ yaw: 0.2, pitch: 0.3, model: model(
    ring(9, (a, i) => paint(lumpy(ball(0.46, 0.72, 1.12, 1, 12, 10), 0.02, 2, i).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46), i % 2 ? '#ff8f24' : '#f57d14', { dark: 0.25, rise: 0.9 })),
    paint(sausage([[0, 0.36, 0], [0.03, 0.66, 0], [0.2, 0.88, 0.05]], 0.13, 0.1), '#5f8f3a', flat),
    up(leaf(0.8, 0.6, '#39a845', '#7ed35a'), 0.25, 0.9, 0.05, 0.5, 0.05)) }),
  tomato: () => ({ yaw: 0.2, pitch: 0.42, model: model(
    paint(lumpy(ball(0.8, 1.06, 0.88, 1.06, 22, 16), 0.04, 1.4), (x, y) => blend('#d9302a', '#ff5b45', (y + 0.6) / 1.3), flat),
    ring(6, (a) => up(leaf(0.62, 0.24, '#2f9a42', '#6cc850'), 0.02, a, 0, 0.7, 0)),
    paint(sausage([[0, 0.66, 0], [0.04, 0.95, 0]], 0.08, 0.07), '#3b8f3a', flat)) }),
  lettuce: () => ({ yaw: 0.2, pitch: 0.42, model: model(
    paint(lumpy(ball(0.62, 1, 0.95, 1, 18, 12), 0.1, 3), '#c9f08a', flat),
    ...LETTUCE.map(([n, len, wid, lift, a, b, y], k) => ring(n, (t) => up(leaf(len, wid, a, b, 0.09, t), lift, t + k * 0.4, Math.sin(t + k * 0.4) * 0.32, y, Math.cos(t + k * 0.4) * 0.32)))) }),
  sunflower: () => ({ yaw: 0, pitch: 0.05, model: model(
    ring(14, (a, i) => leaf(0.62, 0.34, '#f7a81b', i % 2 ? '#ffd93b' : '#ffcb21').rotateY(a).rotateX(Math.PI / 2).translate(Math.sin(a) * 0.42, -Math.cos(a) * 0.42, -0.04 * (i % 2))),
    paint(lumpy(ball(0.52, 1, 1, 0.42, 20, 12), 0.05, 5), (x, y) => (Math.hypot(x, y) < 0.26 ? '#a8622c' : '#6e3b1c'), flat),
    paint(sausage([[0, -0.7, -0.12], [0.05, -1.4, -0.12], [0, -1.75, -0.12]], 0.09, 0.1), '#4a9a3c', flat),
    [1, -1].map((s) => up(leaf(0.66, 0.4, '#39a845', '#7ed35a'), 0.5, s * 1.35, 0.03, -1.45, -0.1))) }),
  tulip: () => ({ yaw: 0.1, pitch: 0.12, model: model(
    ring(5, (a, i) => paint(lumpy(ball(0.36, 0.95, 1.7, 0.6, 12, 10), 0.02, 2, i).rotateX(0.1).translate(0, 0, 0.27).rotateY(a), i % 2 ? '#ff5f9e' : '#f0407f', { dark: 0.2, rise: 0.8 })),
    paint(ball(0.3, 1, 1.5, 1, 10, 8), '#ffb347', flat),
    paint(sausage([[0, -0.5, 0], [0.03, -1.1, 0], [0, -1.7, 0]], 0.09, 0.1), '#4a9a3c', flat),
    [1, -1].map((s) => up(leaf(1.25, 0.36, '#39a845', '#7ed35a'), 1.0, s * 1.35, 0, -1.6, 0))) }),
};
