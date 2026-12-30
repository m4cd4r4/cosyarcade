// Pebble Isle - the press house drawn in code, in plain shapes: the giant flower press outside, the room, the things that are pressed, and
// the patterned paper itself with what wears it. looks/presshouse.js folds the same room out of card and keeps the same userData,
// which is what pressgame.js works with:
//   flowerPress   lid: the top board (its own y is the top of the board), nuts: [the four that turn as it goes down]
//   pressModel    stand: how high the model stands
// Paper: paperOf([a, b]) is one square that repeats. sailOn, blanketOn and wallsOn put it on a boat, a horse and a stable of any look.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { cartoon, toonify } from '../../shared/toon.js';
import { HOUSE_VIS } from './houseprops.js';
import { STABLE_VIS, buildStable } from './stableprops.js';
import { buildBoat } from './dock.js';
import { buildHorseRound } from './horse.js';
import { PRESS } from './islands/press.js';
import { TUNING } from './sim.js';
import { paperLook } from './presssim.js';

export const PRESS_VIS = {
  walls: { h: 4.9, t: 0.35 },
  board: { w: 3.0, d: 2.3, t: 0.26 }, screw: { x: 1.3, z: 0.95, r: 0.1, h: 3.2 },
  shelf: { x: 2.6, gap: 1.15, y: 1.15, rise: 1.2, z: -4.65, cell: 1.05 },   // four pigeon holes each side of the press
  table: { r: 1.15, h: 0.75 },
  house: { w: 5.0, d: 4.4, base: 0.4, stack: 2.7, lid: 0.42, sheets: 12, screw: 1.35, door: { w: 1.5, h: 2.15 } },
  thing: 0.95, sheet: { w: 1.7, h: 1.25 },
  tile: { sail: 1.15, blanket: 0.85, walls: 1.5, sheet: 1.1 },              // how many metres one square of the pattern covers
};
const V = PRESS_VIS, TAU = Math.PI * 2;
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const put = (g, geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (r, h, n = 14) => new THREE.CylinderGeometry(r, r, h, n);

// ---------------------------------------------------------------- the eight things: one set of outlines for the print, the picture and the shape
// Each fits a square from -0.5 to 0.5, y up. parts: [outline, its own colour, role]; role 'cut' stays paper in a print. lines: scratched in.
const oval = (x, y, rx, ry, turn = 0, n = 22) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]; });
const leaf = (x, y, a, L, W, bend = 0) => { // from its foot at x, y; a: 0 is up, more turns it to the right
  const n = 9, side = (s) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, w = Math.sin(Math.PI * k ** 0.8) * W * s, g = a + bend * k; return [x + Math.sin(a + bend * k * 0.5) * L * k + Math.cos(g) * w, y + Math.cos(a + bend * k * 0.5) * L * k - Math.sin(g) * w]; });
  return [...side(-1), ...side(1).reverse().slice(1, -1)];
};
const bar = (x0, y0, x1, y1, w) => { const d = Math.hypot(x1 - x0, y1 - y0), u = (-(y1 - y0) / d) * w, v = ((x1 - x0) / d) * w; return [[x0 + u, y0 + v], [x0 - u, y0 - v], [x1 - u, y1 - v], [x1 + u, y1 + v]]; };
const arc = (r, a0, a1, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * r, Math.cos(a) * r]; });
const fan = Array.from({ length: 41 }, (_, i) => { const a = -1.12 + (i / 40) * 2.24, r = 0.84 + 0.035 * Math.abs(Math.sin((i / 40) * Math.PI * 7)); return [Math.sin(a) * r * 0.58, -0.42 + Math.cos(a) * r]; });
export const THINGS = {
  tulip: { parts: [[bar(0, -0.48, 0, 0.05, 0.022), '#4f9b52'], [leaf(0, -0.46, -0.5, 0.52, 0.075, -0.3), '#5fae5c'], [leaf(0, -0.46, 0.5, 0.52, 0.075, 0.3), '#5fae5c'], [oval(-0.13, 0.22, 0.12, 0.24, 0.2), '#e0527c'], [oval(0.13, 0.22, 0.12, 0.24, -0.2), '#e0527c'], [oval(0, 0.19, 0.115, 0.23), '#f0799c']], lines: [[[-0.1, 0.02], [-0.115, 0.2], [-0.05, 0.38]], [[0.1, 0.02], [0.115, 0.2], [0.05, 0.38]]] },
  daisy: { parts: [...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU; return [oval(Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.08, 0.19, -a), '#fff6e6']; }), [oval(0, 0, 0.17, 0.17), '#fff0bf', 'cut'], [oval(0, 0, 0.13, 0.13), '#f2a91f']], lines: [] },
  fern: { parts: [[bar(0, -0.49, 0, 0.4, 0.016), '#6b7d38'], ...Array.from({ length: 7 }, (_, i) => { const k = i / 7, L = 0.42 * Math.sin(Math.PI * (0.24 + 0.72 * k)); return [-1, 1].map((s) => [leaf(0, -0.34 + k * 0.72, s * (1.2 - k * 0.5), L, 0.034), '#3f9255']); }).flat(), [leaf(0, 0.32, 0, 0.17, 0.04), '#3f9255']], lines: [] },
  gumleaf: { parts: [[leaf(-0.2, -0.46, 0.12, 0.98, 0.105, 0.75), '#5fa7a2'], [leaf(-0.2, -0.44, 0.95, 0.62, 0.075, 0.5), '#7fbcae'], [oval(-0.27, 0.02, 0.085, 0.075), '#b98a5c'], [oval(-0.38, -0.12, 0.075, 0.066), '#b98a5c'], [bar(-0.2, -0.46, -0.27, 0, 0.012), '#a5603f'], [bar(-0.22, -0.32, -0.38, -0.14, 0.012), '#a5603f']], lines: [[[-0.19, -0.4], [-0.05, -0.02], [0.2, 0.32]], [[-0.13, -0.4], [0.08, -0.24], [0.28, -0.2]]] },
  feather: { parts: [[leaf(-0.1, -0.3, 0.1, 0.8, 0.17, 0.25), '#6f9be6'], [bar(-0.16, -0.49, -0.07, -0.2, 0.014), '#e8eefb']], lines: [[[-0.1, -0.28], [-0.03, 0.05], [0.09, 0.42]], ...[-0.12, 0.0, 0.12, 0.24].flatMap((y, i) => { const x = -0.075 + i * 0.035; return [[[x, y], [x - 0.13, y + 0.1]], [[x, y], [x + 0.13, y + 0.05]]]; })] },
  horseshoe: { parts: [[[...arc(0.45, -2.55, 2.55, 30), ...arc(0.25, 2.5, -2.5, 30)], '#a9744a']], lines: [-2.0, -1.35, -0.7, 0.7, 1.35, 2.0].map((a) => [[Math.sin(a) * 0.325, Math.cos(a) * 0.325], [Math.sin(a) * 0.385, Math.cos(a) * 0.385]]) },
  apple: { parts: [[oval(-0.15, -0.06, 0.27, 0.37, 0.12), '#d9402f'], [oval(0.15, -0.06, 0.27, 0.37, -0.12), '#d9402f'], [oval(-0.13, -0.06, 0.2, 0.29, 0.12), '#fff3d8', 'cut'], [oval(0.13, -0.06, 0.2, 0.29, -0.12), '#fff3d8', 'cut'], [oval(-0.06, -0.05, 0.03, 0.065, -0.25), '#6b4a2b'], [oval(0.06, -0.05, 0.03, 0.065, 0.25), '#6b4a2b'], [bar(0, 0.22, 0.03, 0.46, 0.02), '#7a5a36'], [leaf(0.03, 0.32, 1.0, 0.25, 0.06), '#5fae5c']], lines: [] },
  shell: { parts: [[[...fan, [0.1, -0.44], [0.13, -0.5], [-0.13, -0.5], [-0.1, -0.44]], '#b48be0']], lines: [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((a) => [[Math.sin(a) * 0.08, -0.4], [Math.sin(a) * 0.46, -0.42 + Math.cos(a) * 0.8]]) },
};
const trace = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
// one thing on a canvas, `size` across. ink and paper: a print; without them: in its own colours, for the picker
function draw(c, k, x, y, size, turn, ink, paper) {
  const t = THINGS[k]; c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, -size); c.lineCap = c.lineJoin = 'round';
  if (!ink) { c.strokeStyle = '#1b2a49'; c.lineWidth = 0.07; for (const [p, , role] of t.parts) if (role !== 'cut') { trace(c, p); c.closePath(); c.stroke(); } }
  for (const [p, own, role] of t.parts) { c.fillStyle = ink ? (role === 'cut' ? paper : ink) : own; trace(c, p); c.closePath(); c.fill(); }
  c.strokeStyle = ink ? paper : 'rgba(27,42,73,0.45)'; c.lineWidth = 0.022; for (const l of t.lines) { trace(c, l); c.stroke(); }
  c.restore();
}
const canvasOf = (n, fn) => { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); return c; };
const pics = new Map(), picture = (key, make) => { if (!pics.has(key)) pics.set(key, `<img src="${make().toDataURL()}" width="56" height="56" alt="" draggable="false">`); return pics.get(key); };
export const thingPic = (k) => picture(k, () => canvasOf(112, (c, n) => draw(c, k, n / 2, n / 2, n * 0.88, 0)));

// ---------------------------------------------------------------- the paper
const papers = new Map();
export function paperOf(pair) { // big prints and small ones in turn, half a step over in each row, so the square's edges never show
  const key = pair.join(); if (papers.has(key)) return papers.get(key);
  const L = paperLook(pair), art = canvasOf(512, (c, n) => {
    c.fillStyle = L.paper; c.fillRect(0, 0, n, n);
    const all = (k, x, y, s, a, ink) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) draw(c, k, x + dx, y + dy, s, a, ink, L.paper); };
    for (const [u, v, a] of [[0.25, 0.25, -0.2], [0.75, 0.75, 0.25]]) all(L.big, u * n, v * n, n * 0.42, a, L.bigInk);
    for (const [u, v, a] of [[0.75, 0.25, 0.3], [0.25, 0.75, -0.35]]) all(L.small, u * n, v * n, n * 0.24, a, L.smallInk);
    c.fillStyle = L.smallInk; for (const [u, v] of [[0.5, 0.06], [0.5, 0.5], [0.02, 0.5], [0.0, 0.0]]) for (const dx of [0, n]) for (const dy of [0, n]) { c.beginPath(); c.arc(u * n + dx, v * n + dy, n * 0.014, 0, TAU); c.fill(); }
  });
  const map = new THREE.CanvasTexture(art); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  const it = { map, art, mat: mat(0xffffff, { map, side: THREE.DoubleSide }) }; papers.set(key, it); return it;
}
export const sheetPic = (pair) => picture('sheet-' + pair.join(), () => canvasOf(112, (c, n) => { c.translate(n / 2, n / 2); c.rotate(-0.1); c.fillStyle = '#1b2a49'; c.fillRect(-n * 0.43, -n * 0.36, n * 0.86, n * 0.72); c.drawImage(paperOf(pair).art, 0, 0, 512, 420, -n * 0.4, -n * 0.33, n * 0.8, n * 0.66); }));

// a shape lent to paper: the same points, with the pattern laid on by uv(x, y, z, nx, nz) in metres
function onPaper(src, uv, tile) {
  const g = new THREE.BufferGeometry(), p = src.attributes.position, n = src.attributes.normal, a = new Float32Array(p.count * 2);
  for (const k of Object.keys(src.attributes)) if (k !== 'uv' && k !== 'color') g.setAttribute(k, src.attributes[k]);
  g.setIndex(src.index);
  for (let i = 0; i < p.count; i++) { const [u, v] = uv(p.getX(i), p.getY(i), p.getZ(i), n ? n.getX(i) : 0, n ? n.getZ(i) : 1); a[i * 2] = u / tile; a[i * 2 + 1] = v / tile; }
  g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g;
}
export function sailOn(boat, pair) {
  const m = boat && boat.userData.sail; if (!m || !pair || m.userData.sheet === pair.join()) return;
  if (!m.userData.sheet) m.geometry = onPaper(m.geometry, (x, y) => [x, y], V.tile.sail);
  m.userData.sheet = pair.join(); m.material = paperOf(pair).mat; toonify(m);
}
// A cloth over the horse's back that lies on whatever shape its body has: the furthest point of it in each direction round the barrel.
const MID = 1.5, NA = 20, NZ = 10, REACH = 1.72, Z0 = -0.56, Z1 = 0.62;
function clothOver(body) {
  const far = Array.from({ length: NZ + 1 }, () => new Float32Array(NA + 1)), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) - MID, a = Math.atan2(x, y), u = ((a + REACH) / (REACH * 2)) * NA, w = ((p.getZ(i) - Z0) / (Z1 - Z0)) * NZ; if (u < -1 || u > NA + 1 || w < -1 || w > NZ + 1) continue;
    const r = Math.hypot(x, y); for (const j of [Math.floor(w), Math.ceil(w)]) for (const k of [Math.floor(u), Math.ceil(u)]) if (j >= 0 && j <= NZ && k >= 0 && k <= NA) far[j][k] = Math.max(far[j][k], r);
  }
  const at = (j, k) => far[Math.min(NZ, Math.max(0, j))][Math.min(NA, Math.max(0, k))] || 0.6, pos = [], uv = [], idx = [];
  for (let j = 0; j <= NZ; j++) for (let k = 0; k <= NA; k++) {
    let s = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) s += at(j + a, k + b); const r = Math.max(at(j, k), s / 5) + 0.022, a = (k / NA) * REACH * 2 - REACH, z = Z0 + (j / NZ) * (Z1 - Z0);
    pos.push(Math.sin(a) * r, MID + Math.cos(a) * r, z); uv.push(z / V.tile.blanket, (a * 0.68) / V.tile.blanket);
  }
  for (let j = 0; j < NZ; j++) for (let k = 0; k < NA; k++) { const a = j * (NA + 1) + k, b = a + NA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function blanketOn(horse, pair) {
  const body = horse && horse.userData.body; if (!body || !pair) return;
  let m = body.userData.blanket;
  if (!m) { const barrel = body.children.find((o) => o.isMesh && !o.userData.outline); if (!barrel) return; m = body.userData.blanket = new THREE.Mesh(clothOver(barrel.geometry)); m.name = 'blanket'; m.userData.noOutline = true; m.castShadow = m.receiveShadow = true; body.add(m); }
  m.material = paperOf(pair).mat; toonify(m);
}
// Papered walls: thin boards just outside the stable's own. A look whose walls stand proud says what to put away (userData.petals).
export function wallsOn(barn, pair) {
  if (!barn || !pair) return;
  let m = barn.userData.sheet;
  if (!m) {
    const B = STABLE_VIS.barn, e = 0.03, t = 0.05, from = B.doorW / 2 + 0.2, w = B.w / 2 - from + 0.05, parts = [box(B.doorW + 0.4, B.h - B.doorH - 0.2, t).translate(0, (B.h + B.doorH + 0.2) / 2, B.d / 2 + e)];
    for (const s of [-1, 1]) parts.push(box(t, B.h, B.d).translate(s * (B.w / 2 + e), B.h / 2, 0), box(w, B.h, t).translate(s * (from + w / 2), B.h / 2, B.d / 2 + e));
    parts.push(box(B.w, B.h, t).translate(0, B.h / 2, -B.d / 2 - e));
    m = barn.userData.sheet = new THREE.Mesh(onPaper(mergeGeometries(parts), (x, y, z, nx) => [Math.abs(nx) > 0.5 ? z : x, y], V.tile.walls)); m.userData.noOutline = true; m.castShadow = m.receiveShadow = true; barn.add(m);
    if (barn.userData.petals) barn.userData.petals.visible = false;
  }
  m.material = paperOf(pair).mat; toonify(m);
}
export const WEAR = { sail: sailOn, blanket: blanketOn, walls: wallsOn };
export function buildSheet(pair) { // the paper on its own, bowed a little as paper is
  const S = V.sheet, g = new THREE.PlaneGeometry(S.w, S.h, 10, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin((p.getX(i) / S.w) * 5));
  g.computeVertexNormals(); const m = new THREE.Mesh(onPaper(g, (x, y) => [x, y], V.tile.sheet), paperOf(pair).mat), all = new THREE.Group(); m.userData.noOutline = true; m.castShadow = true; all.add(m); return toonify(all);
}

// ---------------------------------------------------------------- the things as shapes, lying flat with their backs on the ground
const shapes = new Map();
export function buildThing(k) {
  if (!shapes.has(k)) {
    const bits = [], add = (geo, c) => { const q = geo.index ? geo.toNonIndexed() : geo, n = q.attributes.position.count, C = new THREE.Color(c); q.deleteAttribute('uv'); q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [C.r, C.g, C.b]).flat(), 3)); bits.push(q); };
    THINGS[k].parts.forEach(([p, c], i) => add(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.1 + i * 0.006, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.012, bevelSegments: 2, curveSegments: 4 }), c));
    const high = 0.135 + THINGS[k].parts.length * 0.006;
    for (const l of THINGS[k].lines) for (let i = 1; i < l.length; i++) add(new THREE.ExtrudeGeometry(new THREE.Shape(bar(...l[i - 1], ...l[i], 0.012).map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.012, bevelEnabled: false }).translate(0, 0, high), '#4a3a4a');
    shapes.set(k, mergeGeometries(bits).rotateX(-Math.PI / 2));
  }
  const g = new THREE.Group(), m = new THREE.Mesh(shapes.get(k).clone(), mat(0xffffff, { vertexColors: true })); m.castShadow = true; g.add(m); g.scale.setScalar(V.thing); return cartoon(g);
}
// where each thing waits on the shelf (from the middle of the room, heights from the floor)
export const shelfSpot = (i) => { const S = V.shelf, s = i < 4 ? -1 : 1; return [s * (S.x + (i % 2) * S.gap), S.y + ((i % 4) >> 1) * S.rise, S.z]; };
export function stockShelf(g) { TUNING.PRESS.THINGS.forEach((k, i) => { const m = buildThing(k); m.position.set(...shelfSpot(i)); m.rotation.x = Math.PI / 2; m.scale.setScalar(0.85); g.add(m); }); return g; }

// ---------------------------------------------------------------- outside: the house is a flower press
export function buildPressHouse() {
  const g = new THREE.Group(), H = V.house, y1 = H.base + H.stack, hues = [0xfdf3df, 0xf7d9df, 0xfbeec2, 0xd9ead0, 0xd5e6f7], z = H.d / 2;
  put(g, box(H.w + 0.9, H.base, H.d + 0.9), 0xc98d55, 0, H.base / 2); put(g, box(H.w + 0.9, H.lid, H.d + 0.9), 0xd9a066, 0, y1 + H.lid / 2);
  for (let i = 0; i < H.sheets; i++) { const t = H.stack / H.sheets, k = Math.sin(i * 7.3) * 0.12; put(g, box(H.w + k, t * 0.92, H.d + k), hues[i % 5], Math.sin(i * 3.1) * 0.08, H.base + (i + 0.5) * t, Math.cos(i * 5.7) * 0.06); }
  for (const x of [-1, 1]) for (const d of [-1, 1]) { const u = (x * (H.w + 0.35)) / 2, w = (d * (H.d + 0.35)) / 2, top = y1 + H.lid; put(g, rod(0.16, top + H.screw), 0x8a5a32, u, (top + H.screw) / 2, w); put(g, new THREE.TorusGeometry(0.3, 0.1, 8, 18), 0xefbd57, u, top + 0.42, w); put(g, rod(0.28, 0.2), 0xefbd57, u, top + 0.1, w); }
  put(g, box(H.door.w + 0.4, H.door.h + 0.2, 0.3), 0xfdf3df, 0, (H.door.h + 0.2) / 2, z + 0.12); put(g, box(H.door.w, H.door.h, 0.34), 0x3f8f86, 0, H.door.h / 2, z + 0.16); put(g, new THREE.SphereGeometry(0.1, 12, 10), 0xffd400, H.door.w * 0.32, 1.05, z + 0.38);
  [['tulip', -1.9, 1.1, -0.5], ['fern', 1.95, 1.7, 0.6], ['daisy', -1.75, 2.35, 0.2], ['shell', 1.8, 0.85, -0.3]].forEach(([k, x, y, a]) => { const m = buildThing(k); m.position.set(x, y, z + 0.02); m.rotation.set(Math.PI / 2, 0, 0); m.rotateY(a); m.scale.setScalar(1.15); g.add(m); });
  return cartoon(g);
}

// ---------------------------------------------------------------- the room
export function buildPressShell({ room: R }) {
  const g = new THREE.Group(), H = V.walls.h, t = V.walls.t, w = R.x1 - R.x0, d = R.z1 - R.z0, S = V.shelf;
  put(g, box(w + t * 2, 0.3, d + t * 2.4), 0xe8c79a, 0, -0.15, 0); for (let i = 1; i < w; i += 2) put(g, box(1, 0.02, d), 0xf3d9ac, R.x0 + i + 0.5, 0.01);
  put(g, box(w + t * 2, H + 0.3, t), 0xdfe9c8, 0, H / 2 - 0.15, R.z0 - t / 2); for (const s of [-1, 1]) put(g, box(t, H, d), 0xf5dfc0, (s * (w + t)) / 2, H / 2, 0);
  for (const s of [-1, 1]) { // the pigeon holes
    const x = s * (S.x + S.gap / 2), y = S.y + S.rise / 2, W = S.gap * 2 + 0.1, T = S.rise * 2 + 0.1; put(g, box(W, T, 0.08), 0xb9803f, x, y, R.z0 + 0.06);
    for (const k of [-1, 0, 1]) { put(g, box(0.1, T, 0.6), 0xd7a86c, x + k * S.gap, y, R.z0 + 0.3); put(g, box(W, 0.1, 0.6), 0xd7a86c, x, y + k * S.rise, R.z0 + 0.3); }
  }
  const gap = HOUSE_VIS.door.w / 2 + 0.2; for (const s of [-1, 1]) put(g, box(w / 2 - gap, 0.6, t), 0xfdf3df, (s * (w / 2 + gap)) / 2, 0.3, R.z1 + t / 2);
  cartoon(g); return stockShelf(g);
}
export function buildFlowerPress() {
  const g = new THREE.Group(), B = V.board, S = V.screw, bed = PRESS.press.bed, lid = new THREE.Group(), nuts = [];
  put(g, box(B.w, 0.3, B.d), 0xc98d55, 0, bed - 0.17); put(g, box(B.w * 0.8, bed - 0.3, B.d * 0.75), 0x9a6a3a, 0, (bed - 0.3) / 2); put(g, box(B.w - 0.7, 0.03, B.d - 0.5), 0xfffaf0, 0, bed - 0.01);
  put(lid, box(B.w, B.t, B.d), 0xd9a066, 0, -B.t / 2); put(lid, box(B.w - 0.8, 0.03, B.d - 0.7), 0xefbd57, 0, 0.005);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { put(g, rod(S.r, S.h), 0x8a5a32, x * S.x, S.h / 2, z * S.z); const n = new THREE.Group(); put(n, rod(0.2, 0.16), 0xe0605a, 0, 0.08); put(n, box(0.62, 0.16, 0.12), 0xe0605a, 0, 0.12); n.position.set(x * S.x, 0, z * S.z); lid.add(n); nuts.push(n); }
  g.add(lid); cartoon(g); g.userData.lid = lid; g.userData.nuts = nuts; lid.position.y = PRESS.press.open; return g;
}
export function buildPressModel() {
  const g = new THREE.Group(), T = V.table; put(g, rod(T.r, 0.14, 28), 0xfdf3df, 0, T.h - 0.07); put(g, rod(0.2, T.h), 0xd7a86c, 0, T.h / 2); put(g, rod(0.6, 0.12, 20), 0xd7a86c, 0, 0.06);
  cartoon(g); g.userData.stand = T.h; return g;
}
// What stands on the tables: the boat, the horse and the stable of the islands, small. A look may bring its own (`models`).
export const MODELS = { sail: () => buildBoat(), blanket: (coat) => cartoon(buildHorseRound(coat), { rim: true }), walls: () => buildStable() };
export const MODEL_AT = { sail: { s: 0.5, yaw: Math.PI / 2 + 0.35 }, blanket: { s: 0.62, yaw: -Math.PI / 2 + 0.45 }, walls: { s: 0.36, yaw: -0.3 } };
