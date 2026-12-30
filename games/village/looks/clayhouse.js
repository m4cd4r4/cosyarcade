// The inside of the cottage on Home Isle, moulded in the same clay as its outside: plank and tile floors laid by hand, round
// windows, a coiled rug, coiled tubs, rolled snakes along every edge. index.js uses it for the house and for upstairs.
//   kinds[kind](p)     each builds the old piece first and swaps its still parts for moulded ones (recast), so everything that
//                      moves (the blanket, the wardrobe doors, the pot) keeps the names housegame.js knows
//   makeIsle           the lawn and the sea seen past the cut-away front: Home Isle's, kept clear of the floor
import * as THREE from '../../../vendor/three.module.js';
import { lumpy, paint, blend, join, ball, sausage, turned, pat } from '../../../shared/looks/stuff.js';
import { slab, outline } from '../../../shared/looks/clay.js';
import { TAU, mix, seeded } from '../../../shared/looks/maths.js';
import { SKIN, LIGHT, roll, hoop, solid, fine, shiny, makeIsle } from './clay.js';
import { puffBox } from './dress.js';
import { HOUSE } from '../islands/house.js';
import { HOUSE_VIS as V, buildShell, buildExitDoor, buildBed, buildLamp, buildBookshelf, buildWardrobe, buildRug, buildBin, buildStove, buildCounter, buildSink, buildRack, buildTable } from '../houseprops.js';
import { UP_VIS as U } from '../upstairsprops.js';
import { DECOR_VIS, buildChest } from '../decorprops.js';

export { SKIN, LIGHT, makeIsle };

const CORAL = '#e2513f', TILE = '#ff8a55', MUSTARD = '#f5b52e', TEAL = '#2aa39a', CREAM = '#fff0dc', WOOD = ['#e7a868', '#d08a52', '#f0c083'], DARK = '#5a3226', RUST = '#c96a48', BLUE = '#2b6fd0';
const NO = { dark: 0 }, SOFT = { dark: 0.22, rise: 0.5 };
const moulds = new Map(), mould = (key, make) => { if (!moulds.has(key)) moulds.set(key, make()); return moulds.get(key); };
// swap the shape (and the clay) of a piece that is already in its place
const recast = (mesh, key, make, mat = solid) => { mesh.geometry = mould(key, () => join(make())); mesh.material = mat; mesh.userData.moulded = true; return mesh; };
const box = (w, h, d, hex, x, y, z, o = SOFT) => paint(puffBox({ width: w, height: h, depth: d }).translate(x, y, z), hex, o);
const knob = (r, hex, x, y, z) => paint(ball(r, 1, 1, 1, 10, 7).translate(x, y, z), hex, NO);
const star = (r, points = 5, deep = 0.3) => (a) => r * (1 + deep * Math.cos(a * points));
// a flat pat pressed onto a wall that faces the room (+z)
const stamp = (shape, thick, hex, x, y, z, n = 40) => paint(pat(shape, [[0.01, thick], [0.6, thick], [0.92, thick * 0.75], [1, 0]], n).rotateX(Math.PI / 2).translate(x, y, z), hex, NO);
// the line of a doorway with a round top: up one side, over, down the other
const arch = (w, h, y0, z, n = 8) => [[w, y0, z], [w, mix(y0, h, 0.5), z], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * w, h + Math.sin(a) * w, z]; }), [-w, mix(y0, h, 0.5), z], [-w, y0, z]];
const doorLeaf = (w, h, thick) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI); s.closePath(); return lumpy(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 12 }), 0.03, 3); };

// ---------------------------------------------------------------- the rooms
// scalloped tiles pressed along the top of a wall, as on the roof outside; along x, then turned
function capping(L, seed) {
  const q = seeded(seed), one = ball(0.42, 1, 0.3, 1.1, 8, 5), out = [], n = Math.round(L / 0.62);
  for (const [z, y, tilt, hue] of [[-0.16, 0.06, -0.35, 0.5], [0.16, 0.06, 0.4, 0]]) for (let i = 0; i <= n; i++) out.push(paint(one.clone().rotateX(tilt).rotateZ((q() - 0.5) * 0.16).translate((i / n - 0.5) * L, y, z), blend(blend(CORAL, TILE, q()), '#c23a5a', hue * q()), NO));
  return join(out);
}
// w: { room, walls: [{ x0, x1, hex, dot, tiles }], ends: [left, right], parts, windows, tiled: [x0, x1] or null, door }
function shell({ room: R, walls, ends, parts, windows, tiled, door }) {
  const W = V.walls, q = seeded(5), out = [], w = R.x1 - R.x0, d = R.z1 - R.z0, cz = (R.z0 + R.z1) / 2, H = W.h;
  out.push(paint(new THREE.BoxGeometry(w + W.t * 2, 0.3, d + W.t).translate((R.x0 + R.x1) / 2, -0.2, cz + W.t / 2), DARK, NO));
  // the floor: planks in two lengths, or square tiles where it gets wet
  for (let x = R.x0; x < R.x1 - 1e-6; x += 1) {
    if (tiled && x >= tiled[0] && x < tiled[1]) { for (let z = R.z0; z < R.z1 - 1e-6; z += 1) out.push(box(0.95, 0.15, 0.95, blend((Math.round(x - R.x0) + Math.round(z - R.z0)) % 2 ? '#fbe6cb' : '#efb48c', '#ffffff', q() * 0.12), x + 0.5, -0.065, z + 0.5, NO)); continue; }
    const cut = R.z0 + 2.5 + q() * (d - 5); for (const [a, b] of [[R.z0, cut], [cut, R.z1]]) { const hex = blend(WOOD[(q() * 3) | 0], '#ffe0b0', q() * 0.25), dark = blend(hex, '#a8623f', 0.35), s = q() * 9; out.push(paint(puffBox({ width: 0.95, height: 0.15, depth: b - a - 0.05 }).translate(x + 0.5, -0.065, (a + b) / 2), (u, y, v) => blend(hex, dark, 0.35 + 0.35 * Math.sin(u * 9 + s + Math.sin(v * 1.3 + s) * 0.9)), NO)); }
  }
  for (const s of walls) {
    const x0 = s.x0 === R.x0 ? s.x0 - W.t : s.x0, x1 = s.x1 === R.x1 ? s.x1 + W.t : s.x1, tone = blend(s.hex, '#ffffff', 0.3), z = R.z0;
    for (let x = x0; x < x1 - 0.01;) { const k = Math.min(3.1, x1 - x); out.push(paint(puffBox({ width: k + 0.06, height: H + 0.1, depth: W.t }).translate(x + k / 2, H / 2 - 0.05, z - W.t / 2), (u, y) => blend(s.hex, tone, 0.4 + 0.4 * Math.sin(u * 1.1 + y * 1.7)), { dark: 0.25, rise: 1 })); x += k; }
    out.push(roll([[s.x0, 0.12, z + 0.08], [(s.x0 + s.x1) / 2, 0.13, z + 0.1], [s.x1, 0.12, z + 0.08]], 0.17, CREAM, { seg: 24 }));
    // little stars pressed in rows, never behind a window; round tiles over the kitchen and the bath
    const clear = (x, y) => windows.every((u) => Math.abs(x - u) > 1.75 || Math.abs(y - V.window.y) > 1.45);
    if (s.tiles) { for (const [r, y] of [0.62, 1.04, 1.46].entries()) for (let x = s.x0 + 0.35; x < s.x1 - 0.2; x += 0.44) out.push(paint(ball(0.2, 1, 1, 0.22, 9, 6).translate(x + (r % 2) * 0.22, y, z + 0.02), blend(r % 2 ? '#8fd8d2' : '#f4fbf4', '#5cc4dc', q() * 0.35), NO)); out.push(roll([[s.x0 + 0.1, 1.76, z + 0.05], [(s.x0 + s.x1) / 2, 1.77, z + 0.06], [s.x1, 1.76, z + 0.05]], 0.09, TEAL, { seg: 24 })); }
    for (let r = 0, y = s.tiles ? 2.35 : 0.95; y < H - 0.25; y += 0.72, r++) for (let x = s.x0 + 0.65 + (r % 2) * 0.62; x < s.x1 - 0.35; x += 1.24) if (clear(x, y)) out.push(stamp(star(0.12), 0.05, s.dot, x, y, z + 0.005, 30));
  }
  out.push(...[[-1, R.x0 - W.t / 2, ends[0]], [1, R.x1 + W.t / 2, ends[1]]].flatMap(([s, x, hex]) => [0, 1, 2, 3].map((i) => paint(puffBox({ width: W.t, height: H + 0.1, depth: d / 4 + 0.06 }).translate(x, H / 2 - 0.05, R.z0 + (i + 0.5) * d / 4), hex, { dark: 0.25, rise: 1 })).concat(roll([[x - s * 0.26, 0.12, R.z0], [x - s * 0.28, 0.13, cz], [x - s * 0.26, 0.12, R.z1]], 0.17, CREAM, { seg: 14 }))));
  const top = H + 0.06; out.push(capping(w + 0.9, 3).translate((R.x0 + R.x1) / 2, top, R.z0 - W.t / 2)); for (const s of [-1, 1]) out.push(capping(d - 0.2, 5 + s).rotateY(-s * Math.PI / 2).translate(s < 0 ? R.x0 - W.t / 2 : R.x1 + W.t / 2, top, cz + 0.25));
  // the cut front: a low wall with a rolled top
  const gap = door ? V.door.w / 2 + 0.28 : 0; for (const [a, b] of door ? [[R.x0 - W.t, -gap], [gap, R.x1 + W.t]] : [[R.x0 - W.t, R.x1 + W.t]]) { out.push(box(b - a, W.stub, W.t, '#ffe3bd', (a + b) / 2, W.stub / 2 - 0.05, R.z1 + W.t / 2), roll([[a, W.stub, R.z1 + W.t / 2], [(a + b) / 2, W.stub + 0.02, R.z1 + W.t / 2], [b, W.stub, R.z1 + W.t / 2]], 0.2, '#b9739e', { seg: 26 })); }
  for (const p of parts) out.push(box(0.42, V.part.h, p.z1 - p.z0, '#ffdcae', p.x, V.part.h / 2, (p.z0 + p.z1) / 2, { dark: 0.25, rise: 1 }), roll([[p.x, V.part.h + 0.05, p.z0], [p.x, V.part.h + 0.08, (p.z0 + p.z1) / 2], [p.x, V.part.h + 0.05, p.z1]], 0.27, MUSTARD), roll([[p.x, 0, p.z1], [p.x + 0.02, V.part.h / 2, p.z1], [p.x, V.part.h, p.z1]], 0.27, '#f7bf93'), knob(0.38, CORAL, p.x, V.part.h + 0.22, p.z1));
  // round windows, as outside: a rolled frame, a cross, a sill of flowers
  for (const x of windows) {
    const z = R.z0 + 0.16, y = V.window.y, X = 1.25, Y = 0.95;
    out.push(roll(Array.from({ length: 25 }, (_, i) => [x + Math.cos((i / 24) * TAU) * X, y + Math.sin((i / 24) * TAU) * Y, z]), 0.15, TEAL, { seg: 34 }), roll([[x - X, y, z + 0.03], [x, y, z + 0.06], [x + X, y, z + 0.03]], 0.06, TEAL), roll([[x, y - Y, z + 0.03], [x, y, z + 0.06], [x, y + Y, z + 0.03]], 0.06, TEAL), roll([[x - 1.05, y - Y - 0.14, z + 0.12], [x, y - Y - 0.17, z + 0.16], [x + 1.05, y - Y - 0.14, z + 0.12]], 0.17, RUST));
    for (let i = 0; i < 9; i++) { const u = x - 0.92 + i * 0.23, v = y - Y + 0.1 + (i % 2) * 0.08; out.push(paint(ball(0.15, 1, 0.85, 1, 8, 6).translate(u, v - 0.08, z + 0.1), blend('#3a9360', '#b7d458', q()), NO)); if (i % 2 === 0) out.push(knob(0.1, ['#f0559a', '#fff4e6', MUSTARD][(i / 2) % 3], u, v + 0.07, z + 0.2)); }
  }
  return out;
}
const pane = () => ball(1, 1.25, 0.95, 0.05, 28, 16);
const glaze = (g) => { for (const m of g.userData.panes) m.geometry = mould('pane', pane); return g; };
function groundShell() {
  const R = HOUSE.shape.ROOM, P = HOUSE.part, g = buildShell({ room: R, part: P });
  recast(g.children[0], 'shell', () => shell({ room: R, parts: [P], windows: V.window.at, tiled: [P.x, R.x1], door: true, ends: ['#a9bdf0', '#ffd98a'], walls: [{ x0: R.x0, x1: P.x, hex: '#a9bdf0', dot: '#e6ecff' }, { x0: P.x, x1: R.x1, hex: '#ffd98a', dot: '#fff6dc', tiles: true }] }));
  return glaze(g);
}
function exitDoor() {
  const D = V.door, g = buildExitDoor(), leaf = g.children[1];
  recast(g.children[0], 'exit', () => [roll(arch(D.w / 2 + 0.1, D.h - D.w / 2 - 0.05, 0, 0), 0.17, MUSTARD, { seg: 40 }), paint(slab(0.95, 0.52, 0.09, 0.14, 4, { rings: 4, n: 60, frill: 0.03 }).translate(0, 0, -0.8), CORAL, NO), paint(slab(0.66, 0.3, 0.13, 0.12, 6, { rings: 3, n: 40 }).translate(0, 0, -0.8), '#ffd9b8', NO)]);
  recast(leaf.children[0], 'exitLeaf', () => [paint(doorLeaf(D.w - 0.16, D.h - 0.05, 0.12).translate(0, -(D.h - 0.12) / 2, -0.06), BLUE, SOFT), ...[-0.32, 0, 0.32].map((x) => paint(sausage([[x, -1.05, 0.12], [x, -0.2, 0.13], [x, 0.7, 0.12]], 0.035, 0.035, { seg: 4, round: 5 }), '#1c4f9e', NO))]);
  return g;
}

// ---------------------------------------------------------------- the bedroom
function bed() {
  const B = V.bed, g = buildBed(), z0 = B.z, u = g.userData, w = B.w / 2, foot = z0 + B.l / 2;
  recast(g.children[0], 'bed', () => [
    box(B.w + 0.1, 0.42, B.l, RUST, 0, 0.36, z0), box(B.w - 0.1, 0.34, B.l - 0.3, '#fff6e8', 0, 0.68, z0 + 0.1),
    stamp(outline(w + 0.18, 1.05, 0.02, 2), 0.3, '#e89562', 0, 0.95, z0 - B.l / 2 - 0.12, 60), stamp(star(0.36), 0.1, MUSTARD, 0, 1.45, z0 - B.l / 2 + 0.16),
    ...[-1, 1].flatMap((s) => [roll([[s * (w + 0.05), 0.55, z0 - B.l / 2], [s * (w + 0.06), 0.57, z0], [s * (w + 0.05), 0.55, foot]], 0.13, '#e89562'), knob(0.27, MUSTARD, s * (w + 0.05), 0.78, foot)]),
    roll([[-w, 0.62, foot], [0, 0.66, foot + 0.03], [w, 0.62, foot]], 0.19, '#e89562')]);
  // a patchwork quilt: housegame.js stretches it from the foot (one metre deep here)
  const [quilt, fold] = u.blanket.children, HUES = ['#7c5cff', '#a58bff', '#ff9ec4', '#6f8df5'];
  recast(quilt, 'quilt', () => [box(B.w + 0.08, 0.13, 1, '#6a4be0', 0, 0, 0, NO), ...Array.from({ length: 20 }, (_, i) => { const c = i % 5, r = (i / 5) | 0; return paint(pat(outline(0.29, 0.115, 0.02, i), [[0.01, 0.11], [0.6, 0.105], [0.92, 0.085], [1, 0.04]], 26).translate((c - 2) * 0.61, 0, (r - 1.5) * 0.245), HUES[(c * 3 + r * 2) % 4], NO); })], fine);
  recast(fold, 'fold', () => [paint(lumpy(sausage([[-w - 0.02, 0.02, 0], [0, 0.04, 0], [w + 0.02, 0.02, 0]], 0.15, 0.15, { seg: 16 }), 0.04, 2.5).scale(1, 1, 0.55), '#fff0dc', NO)]);
  return g;
}
function lamp() {
  const g = buildLamp(), L = [[0.001, 0.36], [0.2, 0.33], [0.42, 0.14], [0.52, -0.16], [0.46, -0.24], [0.001, -0.2]];
  recast(g.children[0], 'lamp', () => [paint(lumpy(turned([[0.001, 0], [0.42, 0], [0.47, 0.4], [0.42, 0.84], [0.3, 0.9], [0.001, 0.9]], 20), 0.05, 2), '#e89562', SOFT), hoop(0.47, 0.18, 0.08, RUST), hoop(0.47, 0.72, 0.08, RUST), knob(0.07, MUSTARD, 0, 0.46, 0.49), paint(lumpy(turned([[0.001, 0.88], [0.24, 0.88], [0.24, 0.96], [0.1, 1.05], [0.08, 1.6], [0.001, 1.6]], 14), 0.02, 4), CREAM, NO)]);
  g.userData.shade.geometry = mould('shade', () => lumpy(turned(L, 22), 0.03, 3)); return g;
}
function bookshelf() {
  const g = buildBookshelf();
  recast(g.children[0], 'shelf', () => {
    const q = seeded(7), out = [box(1.7, 2.5, 0.14, '#8a4e36', 0, 1.27, -0.26), ...[-1, 1].map((s) => box(0.17, 2.6, 0.7, RUST, s * 0.87, 1.3, 0)), ...[0.1, 0.92, 1.74, 2.56].map((y) => box(1.86, 0.15, 0.72, '#e08a5a', 0, y, 0.01, NO))];
    const HUES = [CORAL, BLUE, MUSTARD, '#4fae5e', '#f0559a', '#7c5cff', TEAL];
    for (const [r, y] of [0.18, 1.0, 1.82].entries()) for (let x = -0.72, i = 0; x < 0.62; i++) { const w = 0.14 + q() * 0.08, h = 0.44 + q() * 0.16; if ((i + r * 2) % 6 === 5) { out.push(knob(0.13, CREAM, x + 0.12, y + 0.12, 0.1)); x += 0.28; continue; } out.push(paint(puffBox({ width: w, height: h, depth: 0.42 }).rotateZ((q() - 0.5) * 0.12).translate(x + w / 2, y + h / 2, 0.08), HUES[(i * 3 + r) % 7], NO), paint(ball(w * 0.36, 1, 0.3, 0.4, 6, 4).translate(x + w / 2, y + h * 0.72, 0.29), CREAM, NO)); x += w + 0.025; }
    out.push(paint(lumpy(turned([[0.001, 2.62], [0.16, 2.62], [0.22, 2.86], [0.18, 2.86], [0.001, 2.82]], 14), 0.03, 4), TEAL, NO)); for (let i = 0; i < 6; i++) out.push(paint(ball(0.17, 0.5, 0.25, 1.2, 7, 5).rotateX(-0.75).translate(0, 2.98, 0.14).rotateY((i / 6) * TAU), i % 2 ? '#4fae4e' : '#93c94c', NO));
    return out;
  });
  return g;
}
function wardrobe() {
  const outer = buildWardrobe(), g = outer.children[0];
  recast(g.children[0], 'wardrobe', () => [box(1.9, 2.86, 1.2, RUST, 0, 1.55, 0), box(1.62, 2.5, 0.1, DARK, 0, 1.55, 0.57, NO), roll([[-1.0, 3.04, 0.52], [0, 3.12, 0.56], [1.0, 3.04, 0.52]], 0.17, MUSTARD), roll([[-1.0, 3.04, -0.4], [0, 3.1, -0.4], [1.0, 3.04, -0.4]], 0.17, MUSTARD), box(1.9, 0.16, 1.1, '#e08a5a', 0, 3.02, 0.03, NO), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => knob(0.19, MUSTARD, a * 0.75, 0.12, b * 0.42)))]);
  outer.userData.doors.forEach(({ pivot, s }) => recast(pivot.children[0], 'door' + s, () => [box(0.86, 2.62, 0.13, '#e89562', 0, 0, 0, NO), stamp(outline(0.3, 0.44, 0.03, 3), 0.05, '#ffd3a8', 0, 0.62, 0.06), stamp(outline(0.3, 0.44, 0.03, 5), 0.05, '#ffd3a8', 0, -0.6, 0.06), stamp(star(0.15), 0.05, CORAL, 0, 0.62, 0.1), stamp(star(0.15), 0.05, CORAL, 0, -0.6, 0.1)]));
  return outer;
}
// one long roll of clay coiled flat, its colour changing as it goes round
const coil = (r, hues, seed) => { const n = Math.round(r / 0.27); return Array.from({ length: n }, (_, i) => paint(hoop(0.14 + i * 0.27, 0, 0.15, hues[i % hues.length], 20 + i * 3).scale(1, 0.36, 1).rotateY(i * 2.4).translate(0, 0.045, 0), hues[(i + seed) % hues.length], NO)); };
function rug() {
  const g = buildRug(), [a, b] = g.children; a.rotation.x = 0; a.position.y = 0; b.visible = false;
  recast(a, 'rug', () => coil(V.rug.r, ['#ff9ec4', '#fff0dc', '#f0709f', '#ffd3a8'], 0)); return g;
}
function bin(p) {
  const B = V.bin, g = buildBin(p), hex = '#' + B.colours[p.colour].toString(16).padStart(6, '0');
  recast(g.children[0], 'bin-' + p.colour, () => [...Array.from({ length: 5 }, (_, i) => hoop(0.5 + i * 0.027, 0.09 + i * 0.165, 0.105, i % 2 ? blend(hex, '#ffffff', 0.16) : hex)), hoop(B.r + 0.01, B.h + 0.03, 0.085, CREAM), paint(turned([[B.r - 0.02, B.h - 0.14], [0.001, B.h - 0.14]], 18), DARK, NO)]);
  return g;
}

// ---------------------------------------------------------------- the kitchen
const cupboard = (w, doors) => [box(w, 1.34, 1.16, '#ffe9cf', 0, 0.68, 0), ...Array.from({ length: doors }, (_, i) => { const x = (i - (doors - 1) / 2) * (w / doors); return [stamp(outline(w / doors / 2 - 0.1, 0.44, 0.02, i + 2), 0.07, '#f7bf93', x, 0.66, 0.57), knob(0.08, CORAL, x + (i % 2 ? -1 : 1) * (w / doors / 2 - 0.24), 0.8, 0.68)]; }).flat()];
const worktop = (w) => box(w, 0.17, 1.32, '#cf8a5c', 0, 1.41, 0.02, NO);
function stove() {
  const g = buildStove(), pot = g.userData.pot;
  recast(g.children[0], 'stove', () => [box(1.9, 1.34, 1.16, '#5fb8b0', 0, 0.68, 0), box(1.98, 0.17, 1.28, '#4a3a5c', 0, 1.4, 0, NO), stamp(outline(0.68, 0.36, 0.02, 2), 0.09, CREAM, 0, 0.56, 0.56), stamp(outline(0.5, 0.23, 0.02, 4), 0.06, '#ff9a4a', 0, 0.55, 0.64), roll([[-0.52, 1.02, 0.68], [0, 1.0, 0.74], [0.52, 1.02, 0.68]], 0.07, MUSTARD), ...[-0.66, -0.22, 0.22, 0.66].map((x) => knob(0.075, CORAL, x, 1.22, 0.6)), ...[-0.45, 0.45].flatMap((x) => [0.1, 0.21, 0.32].map((r, i) => hoop(r, 1.49, 0.05, i % 2 ? '#ffb060' : '#ff7a3c', 18).translate(x, 0, 0)))]);
  const [side] = pot.children; side.geometry = mould('pot', () => lumpy(turned([[0.001, -0.27], [0.4, -0.27], [0.49, -0.1], [0.5, 0.26], [0.43, 0.27], [0.42, -0.1], [0.36, -0.2]], 26), 0.03, 3));
  return g;
}
function counter() {
  const g = buildCounter();
  recast(g.children[0], 'counter', () => [...cupboard(1.8, 2), worktop(1.94), paint(slab(0.56, 0.38, 1.56, 0.1, 3, { rings: 4, n: 50 }).translate(-0.05, 0, 0.1), '#f6cf98', NO)]); return g;
}
function sink() {
  const g = buildSink();
  recast(g.children[0], 'sink', () => [...cupboard(1.9, 2), worktop(2.04), roll(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * TAU, r = outline(0.7, 0.44, 0, 1)(a); return [Math.cos(a) * r, 1.52, 0.06 + Math.sin(a) * r]; }), 0.1, '#eef6f4', { seg: 34 }), paint(pat(outline(0.66, 0.4, 0, 1), [[0.01, 1.505], [1, 1.505]], 30).translate(0, 0, 0.06), '#5cc4dc', NO), roll([[0, 1.45, -0.5], [0, 2.0, -0.52], [0, 2.22, -0.36], [0, 2.08, -0.16]], 0.075, MUSTARD), ...[-0.3, 0.3].map((x) => knob(0.09, CORAL, x, 1.58, -0.5))]); return g;
}
function rack() {
  const g = buildRack();
  recast(g.children[0], 'rack', () => [...cupboard(1.04, 1), worktop(1.12), ...Array.from({ length: 6 }, (_, i) => paint(sausage([[-0.4 + i * 0.16, 1.48, -0.36], [-0.4 + i * 0.16, 1.95, -0.3], [-0.4 + i * 0.16, 1.95, 0.3], [-0.4 + i * 0.16, 1.48, 0.36]], 0.035, 0.035, { seg: 10, round: 5 }), TEAL, NO))]); return g;
}
function table() {
  const T = V.table, g = buildTable(), frill = (a) => 1.24 * (1 + 0.035 * Math.sin(a * 16));
  recast(g.children[0], 'table', () => [paint(lumpy(turned([[0.001, 0], [0.62, 0], [0.6, 0.12], [0.26, 0.24], [0.2, 0.6], [0.34, 0.98], [0.001, 0.98]], 20), 0.04, 2.5), RUST, SOFT), paint(lumpy(turned([[0.001, 0.94], [1.12, 0.94], [1.2, 1.0], [1.12, 1.08], [0.001, 1.08]], 34), 0.03, 2), '#e08a5a', NO), paint(pat(frill, [[0.01, T.h + 0.085], [0.6, T.h + 0.085], [0.95, T.h + 0.075], [1.03, T.h + 0.01], [1.06, T.h - 0.16]], 96), '#fff6e8', NO), ...Array.from({ length: 16 }, (_, i) => paint(ball(0.085, 1, 0.3, 1, 8, 5).translate(Math.cos((i / 16) * TAU) * 1.03, T.h + 0.085, Math.sin((i / 16) * TAU) * 1.03), i % 2 ? CORAL : '#ff9ec4', NO))]);
  [-1, 1].forEach((s, i) => recast(g.children[1 + i], 'chair' + s, () => [paint(slab(0.44, 0.42, 0.8, 0.2, 3 + s, { rings: 4, n: 40 }).translate(s * 1.9, 0, 0), i ? TEAL : CORAL, NO), roll(Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * Math.PI; return [s * 2.27, 0.72 + Math.sin(a) * 0.86, Math.cos(a) * 0.36]; }), 0.085, MUSTARD, { seg: 24 }), roll([[s * 2.27, 0.75, 0], [s * 2.29, 1.1, 0], [s * 2.27, 1.55, 0]], 0.06, MUSTARD), ...[-0.27, 0.27].flatMap((z) => [1.63, 2.17].map((x) => roll([[s * x, 0, z], [s * x, 0.33, z], [s * x, 0.68, z]], 0.075, MUSTARD, { seg: 5 })))]));
  return g;
}
function stairs() { // four fat steps along the right wall and a small round door at the top
  const S = U.stairs, n = S.steps, L = n * S.run, g = new THREE.Group(), m = new THREE.Mesh();
  g.add(recast(m, 'stairs', () => {
    const out = [], rail = []; for (let i = 0; i < n; i++) { const h = (i + 1) * S.rise, z = L / 2 - (i + 0.5) * S.run; out.push(box(S.w, h - 0.08, S.run + 0.04, i % 2 ? '#e89562' : RUST, 0, (h - 0.08) / 2, z), box(S.w + 0.08, 0.15, S.run + 0.1, WOOD[i % 3], 0, h - 0.075, z + 0.02, NO)); }
    for (let i = 0; i <= n; i++) { const y = i ? i * S.rise : 0, z = L / 2 - i * S.run + 0.06; rail.push([-S.w / 2 + 0.06, y + 1.02, z]); out.push(roll([[-S.w / 2 + 0.06, y, z], [-S.w / 2 + 0.06, y + 0.5, z], [-S.w / 2 + 0.06, y + 1, z]], 0.07, CREAM, { seg: 5 })); }
    const top = n * S.rise, z = -L / 2 - 0.1; out.push(roll(rail, 0.11, MUSTARD), knob(0.18, CORAL, ...rail[0]), paint(doorLeaf(1.2, 1.95, 0.12).translate(0.1, top, z - 0.06), BLUE, SOFT), roll(arch(0.66, 1.35, 0, 0).map(([x, y]) => [x + 0.1, y + top, z + 0.04]), 0.11, MUSTARD, { seg: 34 }), knob(0.08, '#ffd23c', 0.5, top + 0.9, z + 0.14)); return out;
  }));
  return g;
}
function chest() {
  const C = DECOR_VIS.chest, g = buildChest(), x = C.w / 2 - 0.2;
  recast(g.children[0], 'chest', () => [box(C.w, C.h, C.d, RUST, 0, C.h / 2, 0), ...[-x, x].map((u) => box(0.14, C.h - 0.02, C.d + 0.08, MUSTARD, u, C.h / 2, 0, NO)), stamp(star(0.13, 5, 0.2), 0.08, '#ffd23c', 0, C.h * 0.62, C.d / 2 - 0.01)]);
  recast(g.userData.lid.children[0], 'lid', () => [paint(lumpy(sausage([[-C.w / 2 + 0.06, 0, 0], [0, 0.02, 0], [C.w / 2 - 0.06, 0, 0]], C.d / 2 + 0.03, C.d / 2 + 0.03, { seg: 8, round: 14 }).scale(1, 0.62, 1), 0.04, 2).translate(0, 0.02, C.d / 2), '#e89562', NO), ...[-x, x].map((u) => roll(Array.from({ length: 9 }, (_, i) => [u, 0.04 + Math.sin((i / 8) * Math.PI) * 0.27, C.d / 2 + Math.cos((i / 8) * Math.PI) * (C.d / 2 + 0.04)]), 0.07, MUSTARD))]);
  return g;
}

export const kinds = { shell: groundShell, exitDoor, catBed: bed, lamp, bookshelf, wardrobe, rug, bin, stove, counter, sink, rack, table, stairs, chest };
export { recast, box, knob, stamp, star, arch, coil, shell, glaze, mould, shiny };
