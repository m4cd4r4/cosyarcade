// The pressed plants for the book look, painted on canvas in code: every leaf and petal comes from one painter (blade),
// with veins, blotches and a darker rim as a pressed one has. A plant stands with its foot at 0, 0 and grows up (-y).
import { TAU, mix, seeded } from './maths.js';
import { canvas } from './stuff.js';

// how wide a leaf is along its length (0 the foot, 1 the tip)
export const SHAPE = {
  leaf: (u) => Math.sin(Math.PI * u ** 0.72) ** 0.95,
  dart: (u) => Math.sin(Math.PI * u ** 0.52),
  round: (u) => Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)),
  petal: (u) => u ** 0.62 * Math.sqrt(Math.max(0, 1 - u ** 6)) + 0.12 * (1 - u),
  shell: (u) => 1.12 * u ** 0.55 * Math.sqrt(Math.max(0, 1 - u ** 3.2)) + 0.1 * (1 - u),   // a petal with a round end
  strap: (u) => Math.min(1, 0.25 + u * 5) * Math.sqrt(Math.max(0, 1 - u ** 7)),
};
const line = (c, pts, w, hex, a = 1) => { c.globalAlpha = a; c.strokeStyle = hex; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

// col: foot, middle, tip. veins: feather (a rib with side veins), fan (all from the foot) or null
export function blade(c, q, { x = 0, y = 0, a = 0, L = 100, W = 20, bend = 0, shape = 'leaf', col, veins = 'feather', n = 8, teeth = 0, spots = 5, rim = 0.45, vein = '#f4efc4' }) {
  const N = 28, P = []; let px = 0, py = 0;
  for (let i = 0; i <= N; i++) { const u = i / N, g = bend * u; P.push([px, py, g, SHAPE[shape](u) * W * (teeth ? 0.72 + 0.28 * ((u * teeth) % 1) : 1)]); px += (Math.sin(g) * L) / N; py -= (Math.cos(g) * L) / N; }
  const at = (i, k) => { const [u, v, g, w] = P[i]; return [u + Math.cos(g) * w * k, v + Math.sin(g) * w * k]; };
  const shapePath = (from) => { const p = new Path2D(); for (let i = 0; i <= N; i++) p.lineTo(...at(i, from)); for (let i = N; i >= 0; i--) p.lineTo(...at(i, 1)); p.closePath(); return p; };
  const whole = shapePath(-1), end = P[N], fill = c.createLinearGradient(0, 0, end[0], end[1]); col.forEach((h, i) => fill.addColorStop(i / (col.length - 1), h));
  c.save(); c.translate(x, y); c.rotate(a); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = 1; c.fillStyle = fill; c.fill(whole); c.clip(whole);
  c.globalAlpha = 0.13; c.fillStyle = '#1b2410'; c.fill(shapePath(0));
  for (let i = 0; i < spots; i++) { const [sx, sy] = at((q() * N) | 0, q() * 2 - 1), r = W * (0.3 + q() * 0.8); const g = c.createRadialGradient(sx, sy, 0, sx, sy, r); const h = i % 2 ? '255,244,190' : '70,40,10'; g.addColorStop(0, `rgba(${h},0.32)`); g.addColorStop(1, `rgba(${h},0)`); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(sx - r, sy - r, r * 2, r * 2); }
  if (veins === 'feather') {
    for (let i = 1; i < n; i++) for (const s of [-1, 1]) { const j = Math.round((i / n) * N * 0.9), e = Math.min(N, j + Math.round(N * 0.16)), m = Math.min(N, j + Math.round(N * 0.07)); line(c, [at(j, 0), at(m, s * 0.5), at(e, s * 0.95)], Math.max(0.8, W * 0.035), vein, 0.5); }
    line(c, P.map((p) => [p[0], p[1]]), Math.max(1, W * 0.09), vein, 0.8);
  } else if (veins === 'fan') for (let i = -n; i <= n; i++) line(c, P.map((_, j) => at(j, (i / (n + 0.6)) * (0.9 + 0.1 * Math.sin(j)))), Math.max(0.8, W * 0.03), vein, i % 2 ? 0.28 : 0.5);
  c.globalAlpha = rim; c.strokeStyle = '#33260f'; c.lineWidth = Math.max(1.4, W * 0.13); c.stroke(whole);
  c.restore(); c.globalAlpha = 1;
}
// a tapering stem through points
function stem(c, pts, w0, w1, hex, dark = '#3a2415') {
  c.lineCap = 'round';
  for (const [k, h] of [[1.35, dark], [1, hex]]) for (let i = 1; i < pts.length; i++) line(c, [pts[i - 1], pts[i]], mix(w0, w1, i / pts.length) * k, h);
  for (let i = 1; i < pts.length; i++) line(c, [pts[i - 1], pts[i]].map(([x, y]) => [x - mix(w0, w1, i / pts.length) * 0.2, y]), mix(w0, w1, i / pts.length) * 0.22, '#fff1cf', 0.35);
  c.globalAlpha = 1;
}
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const pick = (q, list) => list[(q() * list.length) | 0];

// ---------------------------------------------------------------- the plants: [width for a height of 1, painter(c, q, H)]
const GREENS = [['#1f5b3a', '#3f8a49', '#8fbb4a'], ['#2a6a3c', '#56a04c', '#b3c95a'], ['#1d5244', '#33806a', '#7fb27a']];
function fern(c, q, H) {
  const spine = (u) => [Math.sin(u * 1.5) * 0.07 * H, -u * 0.97 * H];
  for (let i = 0; i < 23; i++) for (const s of [-1, 1]) {
    const u = 0.14 + (i / 23) * 0.85, [x, y] = spine(u), len = H * 0.37 * Math.sin(Math.PI * (0.16 + 0.83 * (i / 23))) ** 0.85, a = s * (1.42 - 0.62 * (i / 23)) + (q() - 0.5) * 0.08, tone = pick(q, GREENS);
    c.save(); c.translate(x, y); c.rotate(a);
    const m = Math.max(5, Math.round(len / (H * 0.02)));
    for (let j = 0; j < m; j++) for (const k of [-1, 1]) { const v = (j + 0.6) / m; blade(c, q, { x: 0, y: -v * len, a: k * (1.15 - v * 0.5), L: H * 0.05 * (1 - v * 0.72), W: H * 0.0125 * (1 - v * 0.5), col: tone, veins: null, spots: 0, rim: 0.3 }); }
    line(c, [[0, 0], [0, -len]], H * 0.005, '#6b5a2a'); c.restore();
  }
  stem(c, path(16, spine), H * 0.022, H * 0.006, '#7a5a30');
}
function silver(c, q, H) { // silver-dollar gum: round leaves in pairs up a pink stem
  const tones = [['#4f8a86', '#7fb5a6', '#c3d9bd'], ['#3f7580', '#6ca6a6', '#a9cdb9'], ['#5c8f7a', '#93bd9a', '#dcd9ac']];
  const sprig = (x, y, a, len, r) => {
    const pt = (u) => [x + Math.sin(a + u * 0.25) * len * u, y - Math.cos(a + u * 0.25) * len * u];
    stem(c, path(8, pt), H * 0.013, H * 0.005, '#c0625a');
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const u = 0.2 + (i / 8) * 0.8, [px, py] = pt(u), k = r * (1.1 - u * 0.62); blade(c, q, { x: px, y: py, a: a + s * (1.15 - u * 0.5) + (q() - 0.5) * 0.4, L: k * 1.9, W: k, shape: 'round', col: pick(q, tones), n: 6, vein: '#f3e2cd' }); }
    const [tx, ty] = pt(1); blade(c, q, { x: tx, y: ty, a: a + 0.2, L: r * 0.8, W: r * 0.4, shape: 'round', col: tones[2], n: 4 });
  };
  stem(c, path(10, (u) => [Math.sin(u * 3) * 0.012 * H, -u * 0.6 * H]), H * 0.036, H * 0.014, '#a87456');
  for (const [u, a, l, r] of [[0.28, -1.0, 0.33, 0.06], [0.33, 0.95, 0.34, 0.06], [0.42, -0.62, 0.42, 0.064], [0.46, 0.58, 0.44, 0.064], [0.5, -0.12, 0.45, 0.068], [0.5, 0.2, 0.4, 0.06]]) sprig(0, -u * H, a, l * H, r * H);
}
const burst = (c, q, x, y, r, hexes, tip, n = 46) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + q() * 0.1, d = r * (0.72 + q() * 0.3); line(c, [[x, y], [x + Math.cos(a) * d, y + Math.sin(a) * d]], Math.max(1.5, r * 0.055), pick(q, hexes), 0.95); c.globalAlpha = 1; c.fillStyle = tip; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(1.4, r * 0.055), 0, TAU); c.fill(); } };
function flowering(c, q, H) { // red flowering gum: sickle leaves, gumnuts, blossom
  const tones = [['#2c6a45', '#5b9a4e', '#c0b355'], ['#28604f', '#418a5f', '#8db65e'], ['#7a6a35', '#b98a44', '#d9674a']];
  stem(c, path(10, (u) => [Math.sin(u * 2.4) * 0.03 * H, -u * 0.66 * H]), H * 0.04, H * 0.014, '#b98a72');
  const arms = [[0.3, -1.05, 0.34], [0.34, 1.0, 0.35], [0.45, -0.7, 0.42], [0.5, 0.66, 0.42], [0.6, -0.22, 0.36], [0.62, 0.25, 0.33]].map(([u, a, l]) => { const x = Math.sin(u * 2.4) * 0.03 * H, y = -u * H; const pt = (v) => [x + Math.sin(a + v * 0.2) * l * H * v, y - Math.cos(a + v * 0.2) * l * H * v]; stem(c, path(7, pt), H * 0.014, H * 0.006, '#a5503f'); return pt; });
  arms.forEach((pt) => { for (let i = 0; i < 9; i++) { const [x, y] = pt(0.2 + (i / 9) * 0.8), s = i % 2 ? 1 : -1; blade(c, q, { x, y, a: s * (1.15 + q() * 0.9), L: H * (0.17 + q() * 0.06), W: H * 0.026, bend: s * 0.75, col: pick(q, tones), n: 9 }); } });
  arms.forEach((pt, i) => { const [x, y] = pt(0.96); burst(c, q, x, y, H * 0.062, ['#e23a4e', '#f2607a', '#c9203f'], '#ffd84f'); c.fillStyle = '#7d9a3a'; c.beginPath(); c.arc(x, y, H * 0.016, 0, TAU); c.fill(); if (i % 2) { const [u, v] = pt(0.62); burst(c, q, u, v, H * 0.048, ['#ee5468', '#ff8fa0'], '#ffe27a', 34); } });
}
function wattle(c, q, H) {
  const arms = [[0.2, -0.95, 0.38], [0.26, 0.9, 0.4], [0.4, -0.6, 0.44], [0.44, 0.55, 0.44], [0.5, -0.05, 0.47]];
  stem(c, path(8, (u) => [Math.sin(u * 3) * 0.015 * H, -u * 0.52 * H]), H * 0.034, H * 0.014, '#8d7a4c');
  const pts = arms.map(([u, a, l]) => { const y = -u * H, pt = (v) => [Math.sin(a + v * 0.3) * l * H * v, y - Math.cos(a + v * 0.3) * l * H * v]; stem(c, path(7, pt), H * 0.012, H * 0.004, '#8f9a4e'); return pt; });
  pts.forEach((pt) => { for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const [x, y] = pt(0.15 + (i / 8) * 0.85); blade(c, q, { x, y, a: s * (0.9 + q() * 0.5), L: H * 0.15, W: H * 0.016, bend: s * 0.4, col: ['#3f7f5a', '#7bab5f', '#c6cf72'], n: 6 }); } });
  pts.forEach((pt) => { for (let i = 0; i < 15; i++) { const [x, y] = pt(0.25 + (i / 15) * 0.77), r = H * (0.03 - (i / 15) * 0.009); burst(c, q, x + (q() - 0.5) * H * 0.09, y + (q() - 0.5) * H * 0.05, r, ['#f7b71c', '#ffd23c', '#ee9d14'], '#fff0a0', 26); } });
}
function banksia(c, q, H) {
  stem(c, path(6, (u) => [Math.sin(u * 2) * 0.01 * H, -u * 0.5 * H]), H * 0.05, H * 0.035, '#8d5b3c');
  const ring = (n, y, L, a0, tones) => { for (let i = 0; i < n; i++) { const a = mix(-a0, a0, i / (n - 1)); blade(c, q, { x: 0, y, a, L: H * L * (0.9 + q() * 0.2), W: H * 0.045, bend: a * 0.22, teeth: 11, col: pick(q, tones), n: 11, vein: '#f2e6a6' }); } };
  ring(8, -0.3 * H, 0.42, 1.75, [['#28604a', '#47895a', '#9ab95c'], ['#2f6b41', '#5f9c4d', '#b9c465']]);
  const cy = -0.66 * H, rx = 0.125 * H, ry = 0.27 * H; c.fillStyle = '#b4541a'; c.beginPath(); c.ellipse(0, cy, rx, ry, 0, 0, TAU); c.fill();
  for (let j = 0; j < 30; j++) for (let i = 0; i < 13; i++) { const v = (j + 0.5) / 30, y = cy + ry * (1 - 2 * v), w = rx * Math.sqrt(1 - (1 - 2 * v) ** 2), k = ((i + (j % 2) * 0.5) / 12.5) * 2 - 1, x = w * k * 1.06; line(c, [[x, y], [x + k * H * 0.028, y - H * 0.012], [x + k * H * 0.034, y - H * 0.03]], H * 0.008, pick(q, v > 0.62 ? ['#ffd65a', '#ffe58a', '#f8b936'] : ['#f2811d', '#ff9d2e', '#e2641b']), 1); }
  ring(6, -0.34 * H, 0.27, 1.5, [['#2f6b41', '#6aa552', '#c8cf6e']]);
}
function paw(c, q, H) { // kangaroo paw
  for (const [s, a] of [[1, 0.5], [-1, 0.72], [1, 0.95], [-1, 1.15]]) blade(c, q, { x: 0, y: 0, a: s * a * 0.6, L: H * 0.42, W: H * 0.022, bend: s * 0.7, shape: 'dart', col: ['#2f6b41', '#5f9c4d', '#b9c465'], veins: 'fan', n: 2 });
  const pt = (u) => [Math.sin(u * 2.3) * 0.045 * H, -u * 0.8 * H]; stem(c, path(12, pt), H * 0.024, H * 0.014, '#b52236', '#5b0f1c');
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1, u = 0.55 + (i / 9) * 0.45, [x, y] = pt(u), L = H * (0.2 - i * 0.008); c.save(); c.translate(x, y); c.rotate(s * (1.15 - i * 0.1)); c.scale(s, 1);
    const claw = path(10, (v) => [Math.sin(v * 1.6) * L * 0.36 * v, -v * L]);
    for (let j = 1; j < claw.length; j++) line(c, [claw[j - 1], claw[j]], H * (0.028 + 0.014 * Math.sin((j / 10) * 3)) * 1.25, '#641019'); for (let j = 1; j < claw.length; j++) line(c, [claw[j - 1], claw[j]], H * (0.028 + 0.014 * Math.sin((j / 10) * 3)), j < 4 ? '#dc2f3c' : j < 6 ? '#e2682f' : j < 8 ? '#b9b63a' : '#86ab3a');
    const e = claw[10]; for (let f = -2; f <= 2; f++) blade(c, q, { x: e[0], y: e[1], a: 0.6 + f * 0.5, L: H * 0.055, W: H * 0.009, shape: 'dart', col: ['#86ab3a', '#cfe07a', '#f3efb0'], veins: null, spots: 0 });
    c.restore();
  }
}
function grass(c, q, H) {
  for (let i = 0; i < 17; i++) { const k = i / 16 - 0.5; blade(c, q, { x: k * H * 0.12, y: 0, a: k * 1.05, L: H * (0.45 + q() * 0.3), W: H * 0.017, bend: k * 1.1, shape: 'dart', col: pick(q, [['#3c7440', '#7fae4e', '#d8cf74'], ['#2d6b4c', '#5fa05b', '#a9c463'], ['#7a7a36', '#b9a950', '#e8cf8a']]), veins: 'fan', n: 1 }); }
  for (let i = 0; i < 6; i++) { const k = i / 5 - 0.5, pt = (u) => [Math.sin(k * 0.9 * u) * u * H * 0.62 + k * H * 0.04, -u * H * (0.78 + (i % 3) * 0.08)]; stem(c, path(10, pt), H * 0.008, H * 0.005, '#b99a52'); for (let j = 0; j < 13; j++) for (const s of [-1, 1]) { const [x, y] = pt(0.68 + (j / 13) * 0.32); blade(c, q, { x, y, a: k + s * 0.6, L: H * 0.05, W: H * 0.0095, col: ['#c98d3c', '#efc873', '#fbe7b0'], veins: null, spots: 0, rim: 0.35 }); } }
}
// a flower seen from the front: a ring or two of petals and a rough middle
function bloom(c, q, x, y, r, { n = 13, col, W = 0.24, shape = 'petal', eye = ['#c97a1c', '#f0b32e'], tip = '#ffe58a', rows = 2 }) {
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) blade(c, q, { x, y, a: ((i + k * 0.5) / n) * TAU + q() * 0.08, L: r * (1 - k * 0.24) * (0.93 + q() * 0.12), W: r * W, shape, col: k ? [...col].reverse() : col, veins: 'fan', n: 2, spots: 2, rim: 0.3, vein: '#fff3e6' });
  burst(c, q, x, y, r * 0.3, eye, tip, 40); c.globalAlpha = 1; c.fillStyle = eye[0]; c.beginPath(); c.arc(x, y, r * 0.13, 0, TAU); c.fill();
}
const everlasting = (tones) => (c, q, H) => { // paper daisies: a few stems from one foot
  for (const [a, l, r] of [[-0.42, 0.66, 0.125], [0.44, 0.6, 0.12], [-0.17, 0.78, 0.14], [0.2, 0.83, 0.15]]) {
    const pt = (u) => [Math.sin(a * (0.5 + u * 0.7)) * l * H * u, -Math.cos(a * u) * l * H * u]; stem(c, path(10, pt), H * 0.013, H * 0.009, '#8a9a4c');
    for (let i = 0; i < 5; i++) { const [x, y] = pt(0.12 + i * 0.14); blade(c, q, { x, y, a: (i % 2 ? 1 : -1) * (0.75 + q() * 0.3), L: H * (0.17 - i * 0.018), W: H * 0.017, bend: (i % 2 ? 1 : -1) * 0.4, col: ['#4c8058', '#8fb068', '#cdd08a'], n: 5 }); }
    const [x, y] = pt(1); bloom(c, q, x, y, r * H, { col: pick(q, tones) });
  }
};
function leschenaultia(c, q, H) { // a low bush of fine leaves under true blue flowers
  const tips = [];
  for (let i = 0; i < 11; i++) { const a = mix(-0.95, 0.95, i / 10), l = H * (0.62 + 0.2 * Math.cos(a * 1.5) + q() * 0.08), pt = (u) => [Math.sin(a * (0.4 + u * 0.6)) * l * u, -Math.cos(a * u) * l * u]; stem(c, path(8, pt), H * 0.011, H * 0.005, '#8c8a52'); for (let k = 0; k < 14; k++) { const [x, y] = pt(0.15 + k * 0.06), s = k % 2 ? 1 : -1; blade(c, q, { x, y, a: a + s * 0.7, L: H * 0.075, W: H * 0.008, col: ['#4b7f66', '#83aa78', '#b7c78a'], veins: null, spots: 0, rim: 0.3 }); } tips.push(pt(1), pt(0.72)); }
  tips.forEach(([x, y], i) => bloom(c, q, x + (q() - 0.5) * H * 0.04, y, H * (0.075 + q() * 0.02), { n: 5, rows: 1, W: 0.5, col: pick(q, [['#e8f1ff', '#3f7fe0', '#1f4fc0'], ['#dbe9ff', '#5b98ee', '#2b62cf'], ['#f0f6ff', '#4a6fdc', '#3a3fb4']]), eye: ['#f7f3d8', '#ffffff'], tip: '#ffffff' }));
}
export const PLANTS = { fern: [0.8, fern], silver: [0.95, silver], flowering: [0.95, flowering], wattle: [0.95, wattle], banksia: [0.95, banksia], paw: [0.62, paw], grass: [0.8, grass],
  pink: [0.95, everlasting([['#fbe3ea', '#f08fb4', '#d84f86'], ['#fff0f2', '#f6aec6', '#e56f9c'], ['#fbe0ea', '#e673a3', '#b93b78']])], white: [0.95, everlasting([['#fbeecb', '#fffaf0', '#f3dcc4'], ['#fdf1d6', '#fffdf6', '#f7d6d0']])], blue: [1.1, leschenaultia] };
const made = new Map();
export function plant(name, H = 900) { // the painted card, foot at the middle of the bottom edge
  if (!made.has(name)) { const [wide, fn] = PLANTS[name]; made.set(name, canvas(Math.round(H * wide), H, (c, w, h) => { c.translate(w / 2, h - 3); fn(c, seeded(name.length * 31 + name.charCodeAt(1)), h * 0.985); })); }
  return made.get(name);
}

// ---------------------------------------------------------------- flat pictures laid over real leaf and petal shapes (u across, v from the foot to the tip)
export const petalSkin = ({ foot = '#d9c59a', low = '#f6efe2', vein = '#6a4a5a', edge = '#5a3a3a', rim = 0.3, tip = '#ffffff' } = {}) => canvas(128, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, foot); g.addColorStop(0.25, low); g.addColorStop(1, tip); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const q = seeded(4); for (let i = 0; i < 15; i++) { const x = ((i + 0.5) / 15) * w; line(c, path(8, (u) => [w / 2 + (x - w / 2) * (0.35 + 0.65 * u) + Math.sin(u * 5 + i) * 1.5, h - u * h]), i % 3 ? 1 : 2, vein, i % 3 ? 0.16 : 0.26); }
  for (let i = 0; i < 12; i++) { c.globalAlpha = 0.09; c.fillStyle = i % 2 ? edge : '#ffffff'; c.beginPath(); c.arc(q() * w, q() * h, 6 + q() * 20, 0, TAU); c.fill(); }
  c.globalAlpha = rim; c.fillStyle = edge; for (const x of [0, w - 5]) c.fillRect(x, 0, 5, h); c.fillRect(0, 0, w, 5); c.globalAlpha = 1;
});
export const leafSkin = () => canvas(256, 512, (c, w, h) => {
  c.fillStyle = '#e2e2d4'; c.fillRect(0, 0, w, h); const q = seeded(8); c.fillStyle = '#20301c'; c.globalAlpha = 0.12; c.fillRect(w / 2, 0, w / 2, h);
  for (let i = 0; i < 60; i++) { const x = q() * w, y = q() * h, r = 8 + q() * 40, g = c.createRadialGradient(x, y, 0, x, y, r), k = i % 3 ? '255,250,210' : '90,60,20'; g.addColorStop(0, `rgba(${k},0.3)`); g.addColorStop(1, `rgba(${k},0)`); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const y = h - (i / 15) * h; line(c, [[w / 2, y], [w / 2 + s * w * 0.25, y - h * 0.05], [w / 2 + s * w * 0.5, y - h * 0.13]], 3, '#fffbe0', 0.65); for (let k = 0; k < 5; k++) line(c, [[w / 2 + s * w * (0.08 + k * 0.08), y - h * 0.02 * k], [w / 2 + s * w * (0.12 + k * 0.08), y - h * 0.055 - h * 0.02 * k]], 1, '#4a5a30', 0.25); }
  line(c, [[w / 2, h], [w / 2, 0]], 8, '#fffbe0', 0.9); line(c, [[w / 2 + 5, h], [w / 2 + 4, 0]], 2, '#3a3a20', 0.4);
  c.globalAlpha = 0.35; c.fillStyle = '#3a2a14'; c.fillRect(0, 0, 9, h); c.fillRect(w - 9, 0, 9, h); c.globalAlpha = 1;
});
export const ringSkin = (n = 384) => canvas(n, n, (c) => { // the cut face of a branch
  const q = seeded(6), m = n / 2, loop = (r, w, hex, a) => { const p = path(48, (u) => { const k = r * (1 + 0.035 * Math.sin(u * TAU * 3 + 1) + 0.02 * Math.sin(u * TAU * 5 + r * 0.02)); return [m + Math.cos(u * TAU) * k, m + Math.sin(u * TAU) * k]; }); line(c, p, w, hex, a); };
  c.fillStyle = '#eacb96'; c.fillRect(0, 0, n, n); const g = c.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, '#c98f55'); g.addColorStop(0.35, '#e8c388'); g.addColorStop(0.85, '#f3dcae'); g.addColorStop(1, '#c79a62'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  for (let r = 6; r < m; r += 5 + q() * 8) loop(r, 1.2 + q() * 2.2, '#94602f', 0.3 + q() * 0.35);
  for (let i = 0; i < 7; i++) { const a = q() * TAU, d = m * (0.35 + q() * 0.55); line(c, [[m, m], [m + Math.cos(a) * d, m + Math.sin(a) * d]], 1.4, '#7a4a22', 0.35); }
  c.globalAlpha = 1;
});
// A pressed-flower wheel on a coloured card, for the pads: four in one square
export const wheels = (hexes, n = 512) => canvas(n * 2, n * 2, (c) => hexes.forEach(([card, a, b, d], i) => {
  const q = seeded(20 + i); c.save(); c.translate((i % 2) * n, (i >> 1) * n); c.beginPath(); c.rect(0, 0, n, n); c.clip(); c.fillStyle = card; c.fillRect(0, 0, n, n); c.translate(n / 2, n / 2);
  for (let k = 0; k < 40; k++) { const r = 20 + q() * 80, x = (q() - 0.5) * n, y = (q() - 0.5) * n, g = c.createRadialGradient(x, y, 0, x, y, r), h = k % 2 ? '255,255,235' : '60,20,20'; g.addColorStop(0, `rgba(${h},0.1)`); g.addColorStop(1, `rgba(${h},0)`); c.fillStyle = g; c.fillRect(-n / 2, -n / 2, n, n); }
  const ring = (m, r, L, W, shape, col, off = 0, veins = 'feather') => { for (let k = 0; k < m; k++) { const t = ((k + off) / m) * TAU; blade(c, q, { x: Math.sin(t) * r, y: -Math.cos(t) * r, a: t, L, W, shape, col, veins, n: 5, spots: 2 }); } };
  ring(12, n * 0.2, n * 0.25, n * 0.05, 'leaf', a); ring(12, n * 0.17, n * 0.15, n * 0.035, 'petal', b, 0.5, 'fan'); ring(14, n * 0.045, n * 0.16, n * 0.036, 'petal', d, 0, 'fan'); burst(c, q, 0, 0, n * 0.06, ['#c97a1c', '#f0b32e'], '#ffe58a', 40);
  c.restore();
}));

// ---------------------------------------------------------------- paper and paint
// a watercolour wash: the same ragged shape laid many times, a little different each time
export function wash(c, q, x, y, rx, ry, hex, strength = 0.05, layers = 16) {
  const rough = (pts, k) => pts.flatMap((p, i) => { const r = pts[(i + 1) % pts.length], d = Math.hypot(r[0] - p[0], r[1] - p[1]) * k; return [p, [(p[0] + r[0]) / 2 + (q() - 0.5) * d, (p[1] + r[1]) / 2 + (q() - 0.5) * d]]; });
  let base = path(11, (u) => [x + Math.cos(u * TAU) * rx, y + Math.sin(u * TAU) * ry]).slice(0, 11); base = rough(rough(base, 0.55), 0.5);
  c.fillStyle = hex;
  for (let l = 0; l < layers; l++) { let p = base; for (let i = 0; i < 3; i++) p = rough(p, 0.6); c.globalAlpha = strength; c.beginPath(); p.forEach(([u, v], i) => (i ? c.lineTo(u, v) : c.moveTo(u, v))); c.fill(); }
  c.globalAlpha = 1;
}
export function foxed(c, q, w, h, k) { // old cream paper: warmer at the rim, brown freckles
  c.fillStyle = '#fbf0d6'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = q() * w, y = q() * h, r = (1 + q() * 3) * k, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? 'rgba(255,252,240,0.5)' : 'rgba(224,186,120,0.16)'); g.addColorStop(1, 'rgba(240,210,150,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 170; i++) { c.globalAlpha = 0.08 + q() * 0.2; c.fillStyle = '#a8662c'; c.beginPath(); c.arc(q() * w, q() * h, (0.008 + q() ** 3 * 0.05) * k, 0, TAU); c.fill(); } c.globalAlpha = 1;
  for (const [x0, y0, x1, y1] of [[0, 0, 0, 1], [0, h, 0, h - 1]]) { const g = c.createLinearGradient(x0, y0, x0, y0 + (y1 > y0 ? 1 : -1) * k * 0.9); g.addColorStop(0, 'rgba(176,118,54,0.4)'); g.addColorStop(1, 'rgba(176,118,54,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
}
// the boab as it lies pressed: k pixels a metre, foot at 0, 0
export function flatBoab(c, k) {
  const q = seeded(3), side = [[1.6, 0], [1.88, 0.5], [1.84, 1.3], [1.6, 2.2], [1.18, 3], [0.82, 3.65], [0.5, 4.1]];
  for (let i = 0; i < 8; i++) { const a = mix(-1.15, 1.15, i / 7); stem(c, [[a * 0.3 * k, -3.9 * k], [Math.sin(a) * 0.9 * k, -4.6 * k], [Math.sin(a) * 1.7 * k, -(4.3 + Math.cos(a) * 1.1) * k]], 0.3 * k, 0.1 * k, '#b98562'); for (let j = 0; j < 7; j++) blade(c, q, { x: Math.sin(a) * 1.7 * k, y: -(4.3 + Math.cos(a) * 1.1) * k, a: (j / 7) * TAU, L: 0.5 * k, W: 0.14 * k, col: GREENS[1], n: 4 }); }
  const p = new Path2D(); side.forEach(([x, y]) => p.lineTo(-x * k, -y * k)); [...side].reverse().forEach(([x, y]) => p.lineTo(x * k, -y * k)); p.closePath(); c.save(); c.fillStyle = '#c08a66'; c.fill(p); c.clip(p);
  for (let i = 0; i < 70; i++) { const x = (q() - 0.5) * 3.8; line(c, path(8, (u) => [x * (1 - u * 0.62) * k + Math.sin(u * 7 + i) * 3, -u * 4.2 * k]), 1 + q() * 6, pick(q, ['#8d5b42', '#e3b48c', '#a8705a', '#d99f78']), 0.45); }
  c.restore(); c.globalAlpha = 1; c.fillStyle = '#3d1f2b'; c.beginPath(); c.ellipse(0.35 * k, -0.95 * k, 0.5 * k, 0.7 * k, 0, 0, TAU); c.fill();
}
// the tower seen from above, folded: a twig ring and leaves like a wheel
export function flatTower(c, k, treads, hexes) {
  const q = seeded(9); line(c, path(60, (u) => [Math.cos(u * TAU) * 2.72 * k, Math.sin(u * TAU) * 2.72 * k]), 0.36 * k, '#5b3d28'); line(c, path(60, (u) => [Math.cos(u * TAU) * 2.72 * k, Math.sin(u * TAU) * 2.72 * k]), 0.28 * k, '#a07a58'); c.globalAlpha = 1;
  treads.forEach((s, i) => blade(c, q, { x: Math.cos(s.a) * 0.5 * k, y: Math.sin(s.a) * 0.5 * k, a: s.a + Math.PI / 2, L: 2.4 * k, W: 0.62 * k, col: hexes[i % hexes.length], n: 9 }));
  c.save(); c.beginPath(); c.arc(0, 0, 1.3 * k, 0, TAU); c.clip(); c.drawImage(ringSkin(), -1.35 * k, -1.35 * k, 2.7 * k, 2.7 * k); c.restore();
}
// a small town in pencil with loose washes that miss the lines
export const town = (w = 2048, h = 512) => canvas(w, h, (c) => {
  const q = seeded(14), hues = ['#c98fb0', '#8fa6d6', '#e8b45e', '#8fc0b0', '#d98068', '#a58fc9'];
  for (let i = 0; i < 27; i++) {
    const bw = 50 + q() * 46, x = 40 + i * 72 + q() * 14, bh = h * (0.2 + 0.62 * Math.exp(-(((i - 14) / 6.5) ** 2)) * (0.55 + q() * 0.45) + q() * 0.08), y = h - bh, hex = hues[(i * 5 + (i >> 1)) % 6];
    c.globalAlpha = 1; c.fillStyle = '#fdf4df'; c.fillRect(x, y, bw, bh); wash(c, q, x + bw / 2 + 4, y + bh / 2 + 4, bw * 0.56, bh * 0.52, hex, 0.075, 12);
    for (let k = 0; k < 2; k++) line(c, [[x + q() * 4, h], [x + q() * 4, y + q() * 4], [x + bw + q() * 4, y + q() * 4], [x + bw + q() * 4, h]], 2.4, '#5a4a52', 0.7);
    if (i % 4 === 1) line(c, [[x + bw / 2, y], [x + bw / 2 + 1, y - 38]], 2.4, '#5a4a52', 0.8); if (i % 5 === 2) line(c, [[x, y], [x + bw / 2, y - 26], [x + bw, y]], 2.4, '#5a4a52', 0.8);
    const cols = Math.max(2, Math.floor(bw / 22)), rows = Math.floor(bh / 26) - 1; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const u = x + ((k + 0.5) / cols) * bw - 5, v = y + 14 + r * 26; if (q() < 0.2) { c.globalAlpha = 0.85; c.fillStyle = '#ffd25e'; c.fillRect(u, v, 10, 13); } line(c, [[u, v], [u + 10, v], [u + 10, v + 13], [u, v + 13], [u, v]], 1.3, '#5a4a52', 0.5); }
  }
  c.globalAlpha = 1;
});
// leafy twigs in front of the window, seen only as shade
export const windowLeaves = (n = 1024) => canvas(n, n, (c) => { const q = seeded(17); for (const [x, y, a] of [[-20, 250, 1.25], [-20, 640, 1.75], [n + 20, 120, -1.7], [n + 20, 900, -1.2], [430, -20, 2.7]]) for (let i = 0; i < 15; i++) { const d = i * 27; blade(c, q, { x: x + Math.sin(a) * d, y: y - Math.cos(a) * d, a: a + (i % 2 ? 0.9 : -0.9) + q() * 0.3, L: 130, W: 24, bend: 0.4, col: ['#000', '#000'], veins: null, spots: 0 }); } });
