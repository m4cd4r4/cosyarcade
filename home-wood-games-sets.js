// The wooden Games page's scenery (home-wood-games.html, plan docs/home/PROJECT-PLAN.md, G1): one toy-theatre set per game,
// flat cut pieces one behind the other. y 0 is the ground line; things stand up to about 4 high; the ground in front hides
// all below about -1. x -5..5 is what a phone held upright shows, so each game's own things stand there.
// Each gives { g, sky, ground: [front, middle, rim], step(dt, t) }.
import { THREE, P, clamp, lerp, ease, hash, group, piece, put, flat, pole, turned, ball, bake, smoothly, disc, rect } from './home-wood-stuff.js';
import { palm, spline, MEN } from './home-wood-scenes.js';

const WHITE = '#fffaf0', GLASS = '#7fb0c4', PINE = ['#2f7a55', '#3b8c60'], WALL = '#fbeecb', FAR = 15;
const arch = (w, h) => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * (w / 2), h - w / 2 + Math.sin(a) * (w / 2)]; })];
const strip = (top) => [[-FAR, -7], ...top, [FAR, -7]]; // a layer of land right across, from the points of its top edge
const land = (pts) => strip(spline(pts, 70));
const waves = (y, bump, n) => strip(Array.from({ length: 181 }, (_, i) => { const x = -FAR + i / 6; return [x, y + Math.abs(Math.sin((x * n) / 2)) * bump]; }));
const seas = (g, list) => list.map(([hex, y, z], i) => { const w = group(g, 0, 0, z, true); piece(w, waves(y, 0.13, 3.4 - i * 0.4), hex); return w; });
const swell = (sea, t) => sea.forEach((w, i) => { w.position.x = Math.sin(t * (0.6 + i * 0.2) + i * 1.9) * 0.2; w.position.y = Math.sin(t * 1.1 + i) * 0.03; });
const bar = (g, x0, y0, x1, y1, w, hex, z, k) => { const m = piece(g, rect(w, Math.hypot(x1 - x0, y1 - y0)), hex, x0, y0, z, k); m.rotation.z = -Math.atan2(x1 - x0, y1 - y0); return m; };

// ---------------------------------------------------------------- Sky Hop: the beach
function pine(g, x, h, z, n = 7) { // a tall pine: tiers of drooping branches, smaller towards the top
  piece(g, [[-0.07, 0], [0.07, 0], [0.025, h], [-0.025, h]], P.brown2, x, 0, z, 0.8);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), w = lerp(0.95, 0.2, u) * (h / 3.6), d = w * 0.26;
    piece(g, smoothly([[-w, -d], [-w * 0.55, d * 0.15], [0, d * 1.3], [w * 0.55, d * 0.15], [w, -d], [w * 0.45, -d * 0.55], [0, -d * 0.2], [-w * 0.45, -d * 0.55]], 44), PINE[i % 2], x, h * lerp(0.2, 0.93, u), z + 0.05 + i * 0.012, 0.6);
  }
}
function teahouse(g, x, z) {
  const h = group(g, x, 0, z), roof = '#74b394';
  for (const s of [-1, 1]) { piece(h, rect(0.62, 0.7, s * 2.2, 1.8), WALL, 0, 0, -0.14); piece(h, [[-0.45, 0], [0.45, 0], [0, 0.52]], roof, s * 2.2, 2.46, -0.12); }
  piece(h, rect(5.2, 1.95), WALL); piece(h, [[-2.68, 0], [2.68, 0], [1.95, 0.72], [-1.95, 0.72]], roof, 0, 1.94, 0.02);
  piece(h, rect(0.98, 0.62), WALL, 0, 2.6, 0.02); piece(h, [[-0.6, 0], ...disc(0.56, 0.62, 40).slice(0, 21).reverse(), [0.6, 0]].map(([a, b]) => [a, b + 0.02]), roof, 0, 3.2, 0.04);
  put(h, pole(0.03, 0.02, 0.34), P.beech, 0, 3.8, 0.1); put(h, ball(0.07, 14, 10), P.yellow, 0, 4.18, 0.1);
  for (const i of [-1, 0, 1]) piece(h, arch(0.19, 0.4), GLASS, i * 0.27, 2.7, 0.14, 0.35);
  for (const [y, w] of [[0.98, 5.36], [1.86, 5.42]]) piece(h, rect(w, 0.1), WHITE, 0, y, 0.06, 1.2);
  for (let i = 0; i < 8; i++) { const q = -2.24 + i * 0.64; piece(h, arch(0.42, 0.58), WHITE, q, 1.17, 0.1, 0.4); piece(h, arch(0.3, 0.46), GLASS, q, 1.21, 0.15, 0.35); piece(h, rect(0.3, 0.04), WHITE, q, 1.42, 0.18, 0.35); }
  for (let i = 0; i < 7; i++) { const q = -2.13 + i * 0.71; piece(h, arch(0.58, 0.88), WHITE, q, 0.02, 0.1, 0.4); piece(h, arch(0.44, 0.78), '#4f7f96', q, 0.02, 0.15, 0.35); }
  for (let i = 0; i < 9; i++) piece(h, [[-0.14, 0.4], [0.14, 0.4], ...disc(0.14, 0.12, 24).slice(12).reverse()], i % 2 ? WHITE : P.navy, (i - 4) * 0.28, 0.62, 0.34, 0.6); // the awning
  piece(h, rect(2.7, 0.12), '#efd9a8', 0, 0, 0.3, 1.6); piece(h, rect(3.2, 0.07), '#e4ca94', 0, -0.04, 0.42, 1.6);
}
function pirateShip(g, x, z) {
  const s = group(g, x, 0, z);
  for (const [a, b] of [[-2.55, -2.25], [2.85, 2.6]]) bar(s, b, 0, a, 2.68, 0.09, P.navy, -0.2, 0.8);
  const sail = group(s, 0, 2.62, -0.1, true); piece(sail, smoothly([[-2.7, 0.02], [-1.2, 0.22], [0.25, 0.5], [1.6, 0.25], [3.0, 0], [1.5, -0.06], [0, -0.1], [-1.4, -0.07]], 60), P.yellow);
  for (const [m, h] of [[-1.25, 2.05], [0.15, 2.5], [1.4, 2.0]]) {
    piece(s, rect(0.11, h), WHITE, m, 0.7, 0, 0.8); put(s, ball(0.075, 14, 10), P.red, m, h + 0.78, 0.07);
    for (const y of m === 0.15 ? [1.95, 2.42] : [2.02]) piece(s, smoothly([[-0.42, 0], [0, -0.03], [0.42, 0], [0.42, 0.12], [0, 0.12], [-0.42, 0.12]], 40), WHITE, m, y, 0.1, 0.7);
  }
  for (let i = 0; i < 15; i++) piece(s, rect(0.05, 0.27), WHITE, -2.0 + i * 0.29, 0.95, 0.03, 0.5); piece(s, rect(4.3, 0.06), WHITE, 0.03, 1.2, 0.05, 0.6);
  piece(s, [[-2.0, 0], [1.95, 0], [2.25, 0.6], [2.72, 1.14], [2.05, 0.98], [-2.2, 0.98], [-2.22, 0.5]], P.brown, 0, 0, 0.12);
  for (const y of [0.3, 0.62]) piece(s, rect(4.1, 0.05), P.brown2, -0.02, y, 0.26, 0.3);
  for (let i = 0; i < 7; i++) if (i !== 3) piece(s, smoothly([[-0.05, 0.02], [0.05, 0.02], [0.13, 0.5], [0.06, 0.95], [-0.04, 0.95], [0.03, 0.5]], 30), WHITE, -1.75 + i * 0.6, 0, 0.27, 0.35);
  piece(s, smoothly([[-0.4, 0.4], [0.4, 0.4], [0.4, 0.76], [-0.4, 0.76]], 40), P.brown2, 0.08, 0, 0.28, 0.5);
  piece(s, smoothly([[2.3, 1.12], [2.62, 0.95], [2.85, 0.5], [3.3, 0.1], [3.75, 0.06], [3.75, -0.08], [3.2, -0.06], [2.65, 0.36], [2.42, 0.8], [2.2, 0.95]], 60), P.yellow, 0, 0, 0.3, 1.4); // the slide
  return sail;
}
function magpie() {
  const g = new THREE.Group(), wings = [0, 1].map((i) => group(g, 0, 0.05, i ? 0.1 : -0.1, true));
  piece(g, smoothly([[-0.42, 0.06], [-0.2, 0.17], [0.15, 0.13], [0.62, 0.05], [0.6, -0.04], [0.1, -0.13], [-0.25, -0.1]], 50), '#2a2c3a'); piece(g, smoothly([[-0.2, 0.16], [0.04, 0.14], [0.0, 0.04], [-0.18, 0.05]], 24), WHITE, 0, 0, 0.1, 0.4);
  piece(g, [[0, 0.04], [-0.2, -0.02], [0, -0.03]], '#b8c0cc', -0.4, 0.05, 0.02, 0.6); put(g, ball(0.028, 10, 8), P.red, -0.33, 0.08, 0.12); bake(g);
  for (const w of wings) { piece(w, smoothly([[-0.14, 0], [0.16, 0], [0.34, 0.5], [0.2, 0.55]], 30), '#2a2c3a', 0, 0, 0, 0.5); piece(w, smoothly([[0.0, 0.06], [0.12, 0.06], [0.2, 0.3], [0.13, 0.3]], 20), WHITE, 0, 0, 0.05, 0.4); }
  return { g, step(t) { const a = t * 0.42; g.position.set(0.9 + Math.sin(a) * 1.5, 1.55 + Math.sin(a * 2.3) * 0.22, -1.7); g.scale.set(Math.cos(a) > 0 ? -1 : 1, 1, 1); wings.forEach((w, i) => { w.scale.y = Math.sin(t * 9 + i * 0.4) * 0.85; }); } };
}
function beach() {
  const g = new THREE.Group(), stone = '#c9b899';
  piece(g, strip([[-FAR, 0.5], [FAR, 0.5]]), '#8fca6a', 0, 0, -3.75, 0.6);
  for (const [x, w, h] of [[0.9, 1.5, 1.5], [3.0, 1.2, 1.1], [5.2, 1.7, 1.75], [7.2, 1.5, 1.25], [9.4, 1.9, 1.6]]) { piece(g, rect(w, h), '#f0e4cb', x, 0.35, -3.68, 0.5); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) piece(g, rect(0.2, 0.18), GLASS, x + (i - 1) * w * 0.29, h - 0.05 - j * 0.38, -3.61, 0.3); }
  for (let i = 0; i < 4; i++) { const w = 6.2 - i * 0.35; piece(g, rect(w, 0.42), stone, -9.2, i * 0.5, -3.3 - i * 0.07); piece(g, rect(w + 0.08, 0.12), '#86c25a', -9.2, 0.4 + i * 0.5, -3.28 - i * 0.07); for (let k = 0; k < 5; k++) piece(g, rect(0.03, 0.36), '#a8977a', -7.0 - k * 0.8 - (i % 2) * 0.35, 0.03 + i * 0.5, -3.16 - i * 0.07, 0.2); }
  piece(g, strip([[-FAR, 0.03], [FAR, 0.03]]), P.sand, 0, 0, -3.15, 0.7);
  pine(g, -6.05, 2.9, -2.95); pine(g, 0.2, 3.7, -3.0, 8); pine(g, 1.0, 2.5, -2.9, 6); pine(g, 7.6, 3.4, -3.0); pine(g, -11.2, 3.9, -3.0, 8); pine(g, 11, 2.9, -2.9);
  teahouse(g, -3.0, -2.95); const sail = pirateShip(g, 3.95, -2.7);
  piece(g, rect(0.05, 0.62), P.beech, -0.75, -0.12, -2.4, 0.5); piece(g, smoothly([[-0.5, 0], [-0.25, 0.24], [0, 0.32], [0.25, 0.24], [0.5, 0], [0, 0.05]], 40), P.red, -0.75, 0.42, -2.38); // a parasol
  const sea = seas(g, [[P.sea[0], -0.5, -2.3], [P.sea[1], -0.78, -2.12], [P.sea[2], -1.08, -1.94]]), bird = magpie(); g.add(bird.g); bird.g.userData.live = true; bake(g);
  return { g, sky: P.sky, ground: ['#f2d49a', '#f7dfae', '#fff3d6'], step(dt, t) { swell(sea, t); sail.rotation.z = Math.sin(t * 0.9) * 0.012; bird.step(t); } };
}

// ---------------------------------------------------------------- Block Kart: a warm evening, hills, a sandy track, toy trees and skittles
const PIN = [[0, 0], [0.13, 0], [0.17, 0.12], [0.17, 0.26], [0.09, 0.44], [0.07, 0.52], [0.11, 0.62], [0.09, 0.72], [0, 0.77]];
const skittle = (g, x, y, z, hex, s) => { const k = group(g, x, y, z); put(k, turned(PIN, 26), hex); put(k, turned([[0.09, 0.43], [0.1, 0.44], [0.082, 0.51], [0.07, 0.52]], 26), P.cream); k.scale.setScalar(s); };
function toyTree(g, x, y, z, r, hex, cone) {
  piece(g, rect(r * 0.24, r * 1.5), P.beech, x, y, z, 0.8);
  if (cone) for (const i of [0, 1, 2]) piece(g, [[-r * (1 - i * 0.24), 0], [r * (1 - i * 0.24), 0], [0, r * 1.25]], hex, x, y + r * (0.9 + i * 0.62), z + 0.05 + i * 0.05, 0.8); else put(g, ball(r), hex, x, y + r * 2.0, z + 0.05, [1, 1, 0.4]);
}
function toyKart(hex, hat) { // seen from the side, small and far off
  const g = group(new THREE.Group(), 0, 0, 0, true), wheels = [];
  piece(g, smoothly([[-0.36, 0.08], [0.36, 0.08], [0.42, 0.2], [0.16, 0.25], [0.05, 0.2], [-0.12, 0.2], [-0.2, 0.36], [-0.36, 0.34]], 50), hex); put(g, ball(0.12, 18, 12), hat, -0.04, 0.38, 0.07);
  for (const x of [-0.23, 0.25]) { const w = group(g, x, 0.09, 0.13, true); piece(w, disc(0.11, 0.11, 24), P.ink, 0, 0, 0, 0.6); piece(w, rect(0.13, 0.035, 0, -0.018), P.yellow, 0, 0, 0.07, 0.3); wheels.push(w); }
  return { g, wheels };
}
function track() {
  const g = new THREE.Group(), hill = [[-FAR, 0.9], [-9, 1.5], [-5, 0.95], [-1, 1.25], [3, 1.75], [7, 1.15], [11, 1.6], [FAR, 1.2]], crest = new THREE.SplineCurve(hill.map(([x, y]) => new THREE.Vector2(x, y)));
  flat(piece(g, disc(1.15, 1.15, 60), '#fff0a0', -3.4, 1.75, -3.85, 0.5)); piece(g, land([[-FAR, 1.9], [-10, 2.5], [-6, 1.8], [-1, 2.4], [4, 2.0], [8, 2.8], [FAR, 2.1]]), '#d99a92', 0, 0, -3.7, 0.7);
  piece(g, land(hill), '#b7a45c', 0, 0, -3.35); piece(g, land([[-FAR, 0.2], [-8, 0.75], [-3, 0.3], [2, 0.7], [6, 0.35], [10, 0.85], [FAR, 0.3]]), '#8fae62', 0, 0, -2.95);
  const mid = [[2.3, 0.62, 0.62], [3.1, 0.35, 0.85], [2.5, -0.05, 1.3], [0.3, -0.5, 1.9], [-2.2, -1.2, 2.6], [-3.4, -2.4, 3.4]], side = (k, w) => spline(mid.map(([x, y, h]) => [x + k * (h / 2 + w), y]), 44), road = (w) => [...side(-1, w), ...side(1, w).reverse()];
  piece(g, road(0.17), P.teal, 0, 0, -2.8, 0.6); piece(g, road(0), '#f5dcab', 0, 0, -2.7, 0.5);
  for (const x of [1.72, 2.88]) { piece(g, rect(0.12, 1.75), P.navy, x, 0.5, -2.6); put(g, ball(0.12, 16, 12), P.yellow, x, 2.32, -2.52); } // the gate
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) piece(g, rect(0.18, 0.18), (i + j) % 2 ? WHITE : P.ink, 1.67 + i * 0.18, 1.72 + j * 0.18, -2.5, 0.6);
  for (const [x, y, r, hex, cone] of [[-6.6, 0.6, 0.5, P.teal, 0], [-5.7, 0.5, 0.42, P.red, 1], [-4.4, 0.35, 0.34, P.yellow, 0], [-1.4, 0.4, 0.4, P.navy, 1], [-0.5, 0.5, 0.3, P.red, 0], [4.3, 0.4, 0.5, P.teal, 1], [5.2, 0.38, 0.4, P.yellow, 0], [7.0, 0.5, 0.55, P.red, 0], [8.2, 0.65, 0.5, P.navy, 1], [-9, 0.65, 0.6, P.navy, 1], [10.5, 0.7, 0.5, P.teal, 0]]) toyTree(g, x, y, -2.75, r, hex, cone);
  for (const [x, y, hex, s] of [[4.15, -0.25, P.red, 1.0], [3.65, -0.62, P.navy, 1.15], [2.7, -1.0, P.teal, 1.3], [-2.0, -0.35, P.yellow, 1.1], [-3.35, -0.75, P.red, 1.3]]) skittle(g, x, y, -2.35, hex, s);
  const flags = group(g, 2.3, 2.28, -2.5, true); [P.red, P.yellow, P.teal, P.red, P.yellow].forEach((hex, i) => piece(flags, [[-0.1, 0], [0.1, 0], [0, -0.2]], hex, (i - 2) * 0.24, -0.02 - (4 - (i - 2) ** 2) * 0.02, 0, 0.4)); bake(g);
  const karts = [[P.kart, P.yellow, 1.5, 0], [P.navy, P.red, 1.25, 9]].map(([a, b, v, from]) => { const k = toyKart(a, b); g.add(k.g); k.g.scale.setScalar(1.15); return { ...k, v, from }; });
  return { g, sky: '#f2a79c', ground: ['#7fae5c', '#94bf69', '#c9dc8f'], step(dt, t) {
    flags.rotation.z = Math.sin(t * 1.6) * 0.03;
    for (const k of karts) { const u = (((t * k.v + k.from) % 26) + 26) % 26 / 26, a = crest.getPoint(u), b = crest.getPoint(Math.min(1, u + 0.01)); k.g.position.set(a.x, a.y + 0.02 + Math.abs(Math.sin(t * 7)) * 0.03, -3.12); k.g.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); k.wheels.forEach((w) => { w.rotation.z -= dt * k.v * 6; }); }
  } };
}

// ---------------------------------------------------------------- Pebble Isle: the island, four palms, the small house, the sea round it
function isle() {
  const g = new THREE.Group(), stone = ['#b9b3a6', '#a49d92', '#cfc8ba', '#8f98a3'];
  flat(piece(g, disc(0.8, 0.8, 50), '#ffe58a', 4.1, 3.0, -3.95, 0.5)); piece(g, strip([[-FAR, 0.55], [FAR, 0.55]]), P.sea[0], 0, 0, -3.85, 0.6);
  for (const [x, w, h] of [[-9, 2.6, 0.75], [9.6, 3.2, 0.9]]) piece(g, smoothly([[-w, 0], [-w * 0.4, h], [w * 0.3, h * 0.75], [w, 0], [0, -0.1]], 50), '#8fc3b4', x, 0.5, -3.8, 0.5); // islands far off
  piece(g, smoothly([[-5.0, -0.75], [-3.9, -0.12], [-1.4, 0.2], [1.8, 0.2], [4.2, -0.1], [5.2, -0.75], [3.6, -1.6], [-3.6, -1.6]], 120), P.sand, 0, 0, -3.2);
  piece(g, smoothly([[-3.9, -0.3], [-2.7, 0.62], [-0.4, 1.12], [2.2, 0.85], [3.8, 0.05], [3.3, -0.55], [-3.3, -0.6]], 120), '#7cc65a', 0, 0, -3.0); piece(g, smoothly([[-2.6, -0.3], [-1.5, 0.35], [0.4, 0.6], [2.2, 0.25], [2.9, -0.35], [1.6, -0.75], [-1.8, -0.75]], 100), '#97d56e', 0, 0, -2.85);
  const house = group(g, 0.95, 0.42, -2.65); piece(house, rect(1.15, 0.85), WALL); piece(house, [[-0.8, 0], [0.8, 0], [0, 0.75]], P.kart, 0, 0.82, 0.1); piece(house, arch(0.28, 0.5), P.brown, -0.2, 0, 0.12, 0.5); piece(house, rect(0.24, 0.24), GLASS, 0.3, 0.34, 0.12, 0.4); piece(house, rect(0.18, 0.4), P.brown2, 0.4, 1.0, -0.05, 0.8);
  const palms = [[-2.7, 0.35, 1.75, 1.45, 0.16], [-1.35, 0.55, 2.1, 1.4, -0.1], [2.35, 0.4, 2.0, 1.35, 0.12], [3.35, 0.0, 1.7, 1.25, -0.16]].map(([x, y, s, h, lean]) => { const p = group(g, x, y, -2.7), leaves = palm(p, 0, 0, h, 0, lean); p.scale.set(s, s, 1); return leaves; });
  for (let i = 0; i < 11; i++) piece(g, smoothly(disc(0.13 + hash(i, 4) * 0.13, 0.09 + hash(i, 5) * 0.06, 9), 26), stone[i % 4], -3.7 + i * 0.75, -0.42 - Math.sin((i / 10) * Math.PI) * 0.28, -2.55, 0.9);
  const sea = seas(g, [[P.sea[1], -0.98, -2.35], [P.sea[2], -1.3, -2.1]]); bake(g);
  const boat = group(g, -6.0, -0.2, -2.6, true); piece(boat, smoothly([[-0.8, 0.32], [0.85, 0.36], [0.55, 0], [-0.5, 0]], 50), P.red); piece(boat, rect(0.07, 1.5), P.beech, 0, 0.25, -0.05, 0.7); piece(boat, [[0.08, 0.5], [0.85, 0.5], [0.08, 1.75]], WHITE, 0, 0, 0, 0.6); piece(boat, [[-0.08, 0.5], [-0.55, 0.5], [-0.08, 1.45]], P.yellow, 0, 0, 0, 0.6); bake(boat);
  const fish = group(g, 5.8, -1, -2.25, true); piece(fish, smoothly([[-0.36, 0], [-0.1, 0.17], [0.22, 0.06], [0.42, 0.17], [0.42, -0.17], [0.22, -0.06], [-0.1, -0.17]], 50), '#ee8a4a'); put(fish, ball(0.035, 10, 8), P.ink, -0.2, 0.05, 0.13); bake(fish);
  return { g, sky: '#8fd0ee', ground: ['#efd39b', '#f6dfb0', '#fff3d6'], step(dt, t) {
    swell(sea, t); palms.forEach((leaves, n) => leaves.forEach(({ f, a }, i) => { f.rotation.z = a + Math.sin(t * 1.3 + n * 1.1 + i * 0.5) * 0.06; }));
    boat.position.set(-6 + Math.sin(t * 0.17) * 0.9, -0.42 + Math.sin(t * 1.2) * 0.05, -2.6); boat.rotation.z = Math.sin(t * 1.0) * 0.05;
    const u = (t % 5.3) / 1.1; fish.visible = u < 1; fish.position.set(6.4 - u * 1.4, -1.25 + Math.sin(u * Math.PI) * 1.5, -2.25); fish.rotation.z = lerp(-0.9, 0.9, u);
  } };
}

// ---------------------------------------------------------------- Chess: a board laid over the hills, a rook and a bishop gliding on it
const BISHOP = [[0, 0], [0.21, 0], [0.22, 0.05], [0.16, 0.1], [0.08, 0.22], [0.065, 0.42], [0.14, 0.46], [0.07, 0.5], [0.13, 0.6], [0.12, 0.7], [0.05, 0.82], [0.05, 0.86], [0.035, 0.91], [0, 0.93]];
const chessman = (g, pts, hex, s) => { const q = group(g, 0, 0, 0, true); put(q, turned(pts, 30), hex); q.scale.setScalar(s); return q; };
const faceOn = (q, y, r) => { for (const s of [-1, 1]) { put(q, ball(0.036, 12, 8), WHITE, s * 0.055, y, r); put(q, ball(0.017, 10, 8), P.ink, s * 0.055, y, r + 0.024); } }; // two eyes
function chess() {
  const g = new THREE.Group(), C = 8, R = 5, row = (j) => { const v = j / R; return { y: 0.75 - 2.3 * v ** 1.35, w: lerp(2.9, 6.4, v ** 1.2) }; }; // the board as the eye sees it: row by row, wider and lower towards us
  flat(piece(g, disc(0.85, 0.85, 50), '#ffe58a', 4.0, 3.0, -3.95, 0.5));
  piece(g, land([[-FAR, 1.6], [-9, 2.2], [-4, 1.2], [1, 1.75], [6, 1.1], [10, 2.1], [FAR, 1.6]]), '#c3e394', 0, 0, -3.7, 0.7); piece(g, land([[-FAR, 0.6], [-8, 1.25], [-3, 0.7], [3, 0.95], [8, 0.7], [12, 1.3], [FAR, 0.9]]), '#93cd6a', 0, 0, -3.4, 0.8);
  const quad = (i, j, k = 1) => { const a = row(j), b = row(j + 1), x = (w, n) => ((n / C) * 2 - 1) * w; return [[x(b.w, i), b.y], [x(b.w, i + k), b.y], [x(a.w, i + k), a.y], [x(a.w, i), a.y]]; };
  piece(g, [[-3.12, 0.87], [3.12, 0.87], [6.75, -1.8], [-6.75, -1.8]], P.brown, 0, 0, -3.05); for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) piece(g, quad(i, j), (i + j) % 2 ? '#5b9b8b' : '#fff3dc', 0, 0, -2.9, 0.6);
  for (const [x, y, r, hex, c] of [[-7.6, 0.9, 0.5, '#5ea64b', 0], [-6.7, 0.75, 0.4, P.yellow, 0], [6.9, 0.75, 0.48, '#5ea64b', 1], [8.0, 0.8, 0.42, P.red, 0]]) toyTree(g, x, y, -3.2, r, hex, c); bake(g);
  const spot = (i, j) => { const { y, w } = row(j + 0.62); return [((i + 0.5) / C * 2 - 1) * w, y, lerp(0.95, 1.5, j / R)]; }; // a square's middle, and how big a piece looks there
  const men = [[MEN.rook, P.navy, 0.58, 0.18, 1.5, [[1, 1], [1, 3], [4, 3], [4, 1]]], [BISHOP, P.navy, 0.62, 0.115, 1.5, [[6, 0], [4, 2], [5, 3], [7, 1]]], [MEN.pawn, P.red, 0.47, 0.12, 1.4, [[3, 0]]], [MEN.pawn, P.red, 0.47, 0.12, 1.4, [[2, 2]]], [MEN.rook, P.red, 0.58, 0.18, 1.5, [[7, 3]]]]
    .map(([pts, hex, eye, r, s, path], n) => { const q = chessman(g, pts, hex, 1); faceOn(q, eye, r); bake(q); return { q, s, path, n }; });
  return { g, sky: '#a5d9f0', ground: ['#86c25a', '#9bd06c', '#d8efaa'], step(dt, t) {
    for (const { q, s, path, n } of men) { // one glides, then the other
      const w = t / 4.4 + n * 0.5, i = Math.floor(w), u = ease((w - i) / 0.3), a = spot(...path[i % path.length]), b = spot(...path[(i + 1) % path.length]);
      q.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(-2.6, -2.2, clamp(-lerp(a[1], b[1], u)))); q.scale.setScalar(s * lerp(a[2], b[2], u)); q.rotation.z = path.length > 1 ? Math.sin(u * Math.PI) * 0.08 : Math.sin(t * 1.3 + n) * 0.02;
    }
  } };
}

// ---------------------------------------------------------------- Kart 3D: the city across the river, purple hills, felt trees, and a magpie over them
function river() {
  const g = new THREE.Group(), felt = ['#e07b39', '#c23a5e', '#8f6cc9', '#e5b325', '#4aa58c'], tones = ['#d9b98a', '#4f9e96', '#f3e3c3', '#c98f5a', '#5f86c9', '#e8d2a6'];
  piece(g, land([[-FAR, 1.6], [-9, 2.4], [-4, 1.5], [1, 2.1], [6, 1.4], [10, 2.3], [FAR, 1.7]]), '#b99bd8', 0, 0, -3.85, 0.7); piece(g, land([[-FAR, 0.9], [-8, 1.5], [-3, 0.8], [3, 1.2], [8, 0.8], [FAR, 1.3]]), '#9a7cc4', 0, 0, -3.7, 0.7);
  for (let i = 0; i < 17; i++) { // towers right across, tallest in the middle of each side, where the cards leave them in sight
    const x = -8.6 + i * 1.08, h = 1.2 + hash(i, 31) * 1.3 + (Math.abs(Math.abs(x) - 4.6) < 1.7 ? 1.1 : 0), w = 0.78 + hash(i, 32) * 0.26, z = -3.5 + (i % 2) * 0.1;
    piece(g, rect(w, h), tones[i % 6], x, 0.2, z, 0.7);
    for (let j = 0; j < Math.floor(h / 0.36) - 1; j++) for (const s of [-1, 0, 1]) piece(g, rect(w * 0.17, 0.17), GLASS, x + s * w * 0.28, 0.48 + j * 0.36, z + 0.09, 0.3);
  }
  piece(g, strip([[-FAR, 0.34], [FAR, 0.34]]), '#4aa58c', 0, 0, -3.2, 0.7);
  for (const [x, r, c] of [[-7.4, 0.5, 0], [-6.3, 0.4, 1], [-5.1, 0.46, 3], [-3.6, 0.36, 2], [-1.9, 0.4, 4], [0.4, 0.34, 1], [2.3, 0.42, 3], [3.8, 0.38, 0], [5.0, 0.48, 2], [6.4, 0.42, 1], [7.6, 0.52, 3], [-9.4, 0.5, 2], [9.6, 0.5, 0]]) toyTree(g, x, 0.2, -3.0, r, felt[c], 0);
  const water = seas(g, [['#8f8fe0', -0.1, -2.75], ['#6f73cf', -0.45, -2.5], ['#5a5fbd', -0.85, -2.25]]), bird = magpie(); g.add(bird.g); bird.g.userData.live = true; bake(g);
  return { g, sky: '#f0b4c6', ground: ['#3d9480', '#4aa58c', '#a9dcc4'], step(dt, t) { swell(water, t); bird.step(t); bird.g.position.y += 1.1; } };
}

const MAKE = { skyhop: beach, kart: track, kart3d: river, isle, chess };
export const setOf = (id) => MAKE[id]();
