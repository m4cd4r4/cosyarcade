// Pebble Isle - the house's props, drawn in code (phase 3): the cutaway rooms, the furniture, the toys, the
// kitchen things and the nightcap. No CC0 model is used (the house outside is drawn in code too, and these must
// change shape as chores are done: a bed made step by step, a pot that fills). Visual numbers: HOUSE_VIS.
// Every builder returns a group standing on its own floor spot (y = 0 is the floor); parts that move are named in
// its userData for housegame.js.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { cartoon } from '../../shared/toon.js';

export const HOUSE_VIS = {
  floorY: 1.5,                // the floor's top, over the island's grass (1.2)
  floor: { a: 0xe8b77a, b: 0xdba567, edge: 0xa86f3a, thick: 0.35, plank: 1.0 },
  walls: { h: 4.4, t: 0.35, bedroom: 0xcfe3ff, kitchen: 0xfff1b8, tiles: 0xffffff, tileLine: 0x9fd8e8, skirt: 0xffffff, roof: 0xe8590c, cut: 0xf6e1c0, stub: 0.7 },
  window: { w: 2.6, h: 1.8, y: 2.6, frame: 0xffffff, day: 0x9fe0ff, night: 0x24306e, at: [-6, 6] },
  part: { h: 3.6, colour: 0xf6e1c0 },
  door: { w: 1.6, h: 2.6, frame: 0xffffff, leaf: 0x2f9bff, mat: 0xe5533d },
  bed: { w: 3.0, l: 4.1, z: -0.55, frame: 0x9a5b2e, mattress: 0xffffff, blanket: 0x7c5cff, stripe: 0xb9a8ff, pillow: 0xfff6e0, teddy: 0xc98f4a, head: 0x7a4a26 },
  lamp: { table: 0xb9803f, pole: 0x6a7282, on: 0xffe37a, off: 0x9aa0a8 },
  shelf: { wood: 0xa86f3a, books: [0xe5533d, 0x2f9bff, 0xffd400, 0x2fbf71, 0xff8fb5, 0x7c5cff] },
  wardrobe: { wood: 0xd98a4a, door: 0xe8a565, knob: 0xffd400, openMs: 900, swing: 1.6 },
  rug: { r: 3.0, a: 0xff9ec4, b: 0xffffff },
  bin: { r: 0.62, h: 0.85, colours: { red: 0xff3b30, blue: 0x2f7bff, yellow: 0xffc400 }, wiggleMs: 420 },
  toy: { scale: 1.0, lift: 0.0 },
  kitchen: { body: 0xffffff, top: 0x3a3f4a, ring: 0xff6a3d, wood: 0xc98f4a, board: 0xf0c890, basin: 0x9fb6c8, tap: 0xb8c0cc, pot: 0x5a6a80, potRim: 0x8090a8 },
  table: { r: 1.25, h: 1.05, wood: 0xd98a4a, cloth: 0xffffff, check: 0xff6b6b },
  meal: { fruit: 0xffb23f, soup: 0xff8a1f, salad: 0x7bd64a, bowl: 0xffffff, steamMs: 1600 },
  dish: { plate: 0xffffff, rim: 0x8fd0ff, grime: 0x9a6b3a, glow: 0xfff0b0, spotR: 0.16, pulse: 5 },
  cap: { colour: 0x7c5cff, band: 0xffffff, bobble: 0xffd400 },
};
const V = HOUSE_VIS;
const mat = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
function painted(geo, colour) {
  const c = new THREE.Color(colour), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
// Many still parts as one vertex-coloured mesh (one draw call).
export function merged(parts) {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const geo = mergeGeometries(flat);
  parts.forEach((g) => g.dispose()); flat.forEach((g) => g.dispose());
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export const bx = (w, h, d, c, x, y, z) => painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
export const cy = (rt, rb, h, c, x, y, z, seg = 16) => painted(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z), c);
const part = (g, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };

// The cutaway shell: plank floor, back and side walls with a window per room, the part wall, low stubs along the
// cut front edge, roof trim along the wall tops. p.room = { x0, x1, z0, z1 }, p.part = { x, z0, z1 } (house.js).
export function buildShell({ room: R, part: P }) {
  const W = V.walls, F = V.floor, parts = [], w = R.x1 - R.x0, d = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
  parts.push(bx(w + W.t * 2, F.thick, d + W.t, F.edge, cx, -F.thick / 2, cz + W.t / 2));
  for (let x = R.x0, i = 0; x < R.x1 - 1e-6; x += F.plank, i++) parts.push(bx(F.plank - 0.04, 0.02, d, i % 2 ? F.a : F.b, x + F.plank / 2, 0.01, cz));
  const back = (x0, x1, c) => parts.push(bx(x1 - x0, W.h, W.t, c, (x0 + x1) / 2, W.h / 2, R.z0 - W.t / 2));
  back(R.x0 - W.t, P.x, W.bedroom); back(P.x, R.x1 + W.t, W.kitchen);
  for (let x = P.x + 0.5; x < R.x1; x += 0.5) for (const y of [0.9, 1.4]) parts.push(bx(0.46, 0.46, 0.04, W.tiles, x, y, R.z0 + 0.02));   // tiles behind the stove and sink
  parts.push(bx(R.x1 - P.x, 0.06, 0.06, W.tileLine, (P.x + R.x1) / 2, 1.68, R.z0 + 0.05));
  for (const [x, c] of [[R.x0 - W.t / 2, W.bedroom], [R.x1 + W.t / 2, W.kitchen]]) parts.push(bx(W.t, W.h, d, c, x, W.h / 2, cz));
  for (const [x0, x1] of [[R.x0 - W.t, -V.door.w / 2 - 0.1], [V.door.w / 2 + 0.1, R.x1 + W.t]]) parts.push(bx(x1 - x0, W.stub, W.t, W.cut, (x0 + x1) / 2, W.stub / 2, R.z1 + W.t / 2));
  parts.push(bx(0.4, V.part.h, P.z1 - P.z0, V.part.colour, P.x, V.part.h / 2, (P.z0 + P.z1) / 2));
  parts.push(cy(0.2, 0.2, V.part.h, V.part.colour, P.x, V.part.h / 2, P.z1));
  for (const [x, z, sw, sd] of [[cx, R.z0 - W.t / 2, w + W.t * 2 + 0.5, W.t + 0.5], [R.x0 - W.t / 2, cz, W.t + 0.5, d + 0.4], [R.x1 + W.t / 2, cz, W.t + 0.5, d + 0.4]]) parts.push(bx(sw, 0.35, sd, W.roof, x, W.h + 0.17, z));
  for (const x of V.window.at) parts.push(bx(V.window.w + 0.3, V.window.h + 0.3, 0.1, V.window.frame, x, V.window.y, R.z0 + 0.06));
  const g = new THREE.Group();
  g.add(merged(parts));
  const panes = V.window.at.map((x) => part(g, new THREE.BoxGeometry(V.window.w, V.window.h, 0.06), V.window.day, x, V.window.y, R.z0 + 0.13));
  for (const m of panes) { m.material = new THREE.MeshBasicMaterial({ color: V.window.day }); m.userData.noOutline = true; }
  g.userData.panes = panes;
  return cartoon(g);
}
export function setWindows(shell, dark) { for (const m of shell.userData.panes) m.material.color.setHex(dark ? V.window.night : V.window.day); }

export function buildExitDoor() {
  const D = V.door, g = new THREE.Group();
  g.add(merged([bx(0.18, D.h, 0.3, D.frame, -D.w / 2, D.h / 2, 0), bx(0.18, D.h, 0.3, D.frame, D.w / 2, D.h / 2, 0), bx(D.w + 0.36, 0.2, 0.3, D.frame, 0, D.h, 0), bx(1.8, 0.04, 1.1, D.mat, 0, 0.02, -0.75)]));
  const leaf = new THREE.Group(); leaf.position.set(-D.w / 2 + 0.1, 0, 0); leaf.rotation.y = -1.1; g.add(leaf);
  part(leaf, new THREE.BoxGeometry(D.w - 0.2, D.h - 0.12, 0.1), D.leaf, (D.w - 0.2) / 2, (D.h - 0.12) / 2, 0);
  part(leaf, new THREE.SphereGeometry(0.08, 8, 6), 0xffd400, D.w - 0.45, 1.2, 0.1);
  return cartoon(g);
}

// The bed, head to the back wall. setBed(g, step) shows it unmade (0) to made (3): blanket pulled up, pillow fluffed, teddy on.
export function buildBed() {
  const B = V.bed, g = new THREE.Group(), z0 = B.z;
  g.add(merged([bx(B.w, 0.45, B.l, B.frame, 0, 0.32, z0), bx(B.w + 0.1, 1.6, 0.25, B.head, 0, 0.8, z0 - B.l / 2), bx(B.w - 0.1, 0.3, B.l - 0.3, B.mattress, 0, 0.68, z0 + 0.1)]));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(merged([cy(0.1, 0.1, 0.3, B.frame, x * (B.w / 2 - 0.15), 0.15, z0 + z * (B.l / 2 - 0.15), 8)]));
  const blanket = new THREE.Group(); blanket.position.set(0, 0.84, z0 + B.l / 2 - 0.15); g.add(blanket);   // pivots at the foot of the bed
  part(blanket, new THREE.BoxGeometry(B.w + 0.05, 0.12, 1), B.blanket, 0, 0, -0.5);
  part(blanket, new THREE.BoxGeometry(B.w + 0.07, 0.13, 0.18), B.stripe, 0, 0, -0.95);
  const pillow = part(g, new THREE.SphereGeometry(0.5, 14, 10), B.pillow, 0, 0.95, z0 - B.l / 2 + 0.6);
  const teddy = new THREE.Group(); teddy.position.set(0.75, 0.95, z0 - B.l / 2 + 0.8); g.add(teddy);
  part(teddy, new THREE.SphereGeometry(0.26, 12, 8), B.teddy, 0, 0.2, 0);
  part(teddy, new THREE.SphereGeometry(0.2, 12, 8), B.teddy, 0, 0.55, 0.02);
  for (const s of [-1, 1]) part(teddy, new THREE.SphereGeometry(0.08, 8, 6), B.teddy, s * 0.15, 0.72, 0);
  part(teddy, new THREE.SphereGeometry(0.05, 8, 6), 0x2a1a10, 0, 0.55, 0.2);
  g.userData = { blanket, pillow, teddy, shown: -1, t: 1, from: 0 };
  setBed(g, 0, true);
  return cartoon(g);
}
// k = 0..3 (steps done). Each step eases in over BED_MS when not `snap`.
export function setBed(g, step, snap = false) { const u = g.userData; if (u.shown === step) return; u.from = snap ? step : Math.max(0, u.shown); u.shown = step; u.t = snap ? 1 : 0; poseBed(g, snap ? step : u.from); }
function poseBed(g, k) {
  const u = g.userData, B = V.bed, up = Math.min(1, k), fluff = Math.max(0, Math.min(1, k - 1)), ted = Math.max(0, Math.min(1, k - 2));
  u.blanket.scale.set(1, 1, 0.9 + up * (B.l - 1.6));            // a heap at the foot, pulled up to the pillow
  u.blanket.rotation.z = (1 - up) * 0.25;
  u.blanket.position.y = 0.84 + (1 - up) * 0.12;
  u.pillow.scale.set(0.95 + fluff * 0.35, 0.25 + fluff * 0.28, 0.6 + fluff * 0.15);
  u.pillow.rotation.z = (1 - fluff) * 0.4;
  u.teddy.visible = ted > 0.02; u.teddy.scale.setScalar(Math.max(0.001, ted));
}
export function animateBed(g, dtMs) {
  const u = g.userData;
  if (u.t >= 1) return;
  u.t = Math.min(1, u.t + dtMs / 420);
  const e = 1 - Math.pow(1 - u.t, 3);
  poseBed(g, u.from + (u.shown - u.from) * e);
}

// The bedside lamp: setLamp(g, on).
export function buildLamp() {
  const L = V.lamp, g = new THREE.Group();
  g.add(merged([bx(0.9, 0.9, 0.8, L.table, 0, 0.45, 0), cy(0.05, 0.05, 0.8, L.pole, 0, 1.3, 0, 8), cy(0.25, 0.25, 0.08, L.pole, 0, 0.94, 0, 12)]));
  const shade = part(g, new THREE.CylinderGeometry(0.28, 0.45, 0.5, 16), L.on, 0, 1.75, 0);
  shade.material = new THREE.MeshBasicMaterial({ color: L.on });
  g.userData = { shade };
  return cartoon(g);
}
export function setLamp(g, on) { g.userData.shade.material.color.setHex(on ? V.lamp.on : V.lamp.off); }

export function buildBookshelf() {
  const S = V.shelf, parts = [bx(1.8, 2.6, 0.7, S.wood, 0, 1.3, 0)];
  for (const y of [0.35, 1.15, 1.95]) {
    let x = -0.72;
    for (let i = 0; x < 0.7; i++) { const w = 0.14 + ((i * 7) % 4) * 0.03, h = 0.5 + ((i * 5) % 3) * 0.08; parts.push(bx(w, h, 0.5, S.books[(i + y * 10) % S.books.length | 0], x + w / 2, y + h / 2 + 0.05, 0.12)); x += w + 0.03; }
    parts.push(bx(1.7, 0.06, 0.6, S.wood, 0, y, 0.1));
  }
  const g = new THREE.Group(); g.add(merged(parts));
  return cartoon(g);
}

// The wardrobe: its doors swing open while pyjamas go on or off (openWardrobe), and close again.
export function buildWardrobe() {
  const W = V.wardrobe, g = new THREE.Group();
  g.add(merged([bx(1.9, 3.0, 1.2, W.wood, 0, 1.5, 0), bx(2.0, 0.15, 1.3, W.wood, 0, 3.05, 0)]));
  const doors = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.9, 0, 0.62); g.add(pivot);
    part(pivot, new THREE.BoxGeometry(0.86, 2.7, 0.08), W.door, -s * 0.44, 1.5, 0);
    part(pivot, new THREE.SphereGeometry(0.07, 8, 6), W.knob, -s * 0.78, 1.5, 0.07);
    return { pivot, s };
  });
  g.rotation.y = Math.PI / 2;                                     // against the left wall, doors to the room
  const outer = new THREE.Group(); outer.add(g);
  outer.userData = { doors, t: 1 };
  return cartoon(outer);
}
export const openWardrobe = (g) => { g.userData.t = 0; };
export function animateWardrobe(g, dtMs) {
  const u = g.userData;
  if (u.t >= 1) return;
  u.t = Math.min(1, u.t + dtMs / V.wardrobe.openMs);
  const k = Math.sin(Math.PI * u.t);
  for (const d of u.doors) d.pivot.rotation.y = d.s * k * V.wardrobe.swing;
}

export function buildRug() {
  const g = new THREE.Group();
  const a = part(g, new THREE.CircleGeometry(V.rug.r, 32), V.rug.a, 0, 0.03, 0); a.rotation.x = -Math.PI / 2; a.receiveShadow = true;
  const b = part(g, new THREE.RingGeometry(V.rug.r * 0.55, V.rug.r * 0.7, 32), V.rug.b, 0, 0.04, 0); b.rotation.x = -Math.PI / 2;
  a.userData.noOutline = true; b.userData.noOutline = true;
  return g;
}

// A toy tub of one colour (p.colour).
export function buildBin(p) {
  const B = V.bin, c = B.colours[p.colour] || 0xcccccc, g = new THREE.Group();
  g.add(merged([cy(B.r, B.r * 0.85, B.h, c, 0, B.h / 2, 0, 20), cy(B.r + 0.06, B.r + 0.06, 0.1, 0xffffff, 0, B.h, 0, 20), cy(B.r * 0.85, B.r * 0.85, 0.04, 0x3a2a1a, 0, B.h - 0.06, 0, 20)]));
  g.userData = { wiggle: 0 };
  return cartoon(g);
}

// The toys: a ball, a block, a car, a boat, a duck, a star, in the colour each is sorted by.
export function buildToy(id, colour) {
  const c = V.bin.colours[colour] || 0xcccccc, g = new THREE.Group();
  if (id === 'ball') { part(g, new THREE.SphereGeometry(0.36, 16, 12), c, 0, 0.36, 0); part(g, new THREE.TorusGeometry(0.36, 0.05, 6, 20), 0xffffff, 0, 0.36, 0); }
  else if (id === 'block') { part(g, new THREE.BoxGeometry(0.6, 0.6, 0.6), c, 0, 0.3, 0); part(g, new THREE.BoxGeometry(0.3, 0.3, 0.02), 0xffffff, 0, 0.3, 0.31); }
  else if (id === 'car') { part(g, new THREE.BoxGeometry(0.8, 0.28, 0.45), c, 0, 0.26, 0); part(g, new THREE.BoxGeometry(0.42, 0.22, 0.4), 0xbfe9ff, -0.05, 0.5, 0); for (const x of [-0.25, 0.25]) for (const z of [-0.24, 0.24]) part(g, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), 0x333333, x, 0.12, z).rotation.x = Math.PI / 2; }
  else if (id === 'boat') { part(g, new THREE.CylinderGeometry(0.45, 0.25, 0.3, 4), c, 0, 0.18, 0).rotation.y = Math.PI / 4; part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), 0x8a5a32, 0, 0.6, 0); part(g, new THREE.ConeGeometry(0.22, 0.42, 3), 0xffffff, 0.1, 0.65, 0); }
  else if (id === 'duck') { part(g, new THREE.SphereGeometry(0.32, 14, 10), c, 0, 0.3, 0).scale.set(1.2, 0.85, 1); part(g, new THREE.SphereGeometry(0.2, 12, 8), c, 0.22, 0.6, 0); part(g, new THREE.ConeGeometry(0.08, 0.2, 8), 0xff8a1f, 0.45, 0.58, 0).rotation.z = -Math.PI / 2; }
  else { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.17 : 0.4; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } part(g, new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }), c, 0, 0.42, -0.09); }
  return cartoon(g);
}

// The kitchen: the stove with a pot, the counter with the chopping board, the sink with dishes in it, the rack, the table.
export function buildStove() {
  const K = V.kitchen, g = new THREE.Group();
  g.add(merged([bx(1.9, 1.4, 1.2, K.body, 0, 0.7, 0), bx(1.9, 0.08, 1.2, K.top, 0, 1.44, 0), bx(1.3, 0.75, 0.05, K.top, 0, 0.6, 0.61), bx(0.9, 0.08, 0.06, 0xb8c0cc, 0, 1.05, 0.66), cy(0.32, 0.32, 0.03, K.ring, -0.45, 1.49, 0, 20), cy(0.32, 0.32, 0.03, K.ring, 0.45, 1.49, 0, 20)]));
  const pot = new THREE.Group(); pot.position.set(-0.45, 1.5, 0); g.add(pot);
  part(pot, new THREE.CylinderGeometry(0.48, 0.42, 0.55, 20, 1, true), K.pot, 0, 0.28, 0).material.side = THREE.DoubleSide;
  part(pot, new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20), K.pot, 0, 0.02, 0);
  part(pot, new THREE.TorusGeometry(0.48, 0.04, 6, 24), K.potRim, 0, 0.55, 0).rotation.x = Math.PI / 2;
  const fill = part(pot, new THREE.CylinderGeometry(0.44, 0.44, 0.04, 20), V.meal.soup, 0, 0.1, 0); fill.visible = false; fill.userData.noOutline = true;
  const spoon = new THREE.Group(); pot.add(spoon); spoon.visible = false;
  part(spoon, new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8), K.wood, 0.22, 0.6, 0).rotation.z = -0.35;
  g.userData = { pot, fill, spoon };
  return cartoon(g);
}
export function buildCounter() {
  const K = V.kitchen, g = new THREE.Group();
  g.add(merged([bx(1.8, 1.38, 1.2, K.body, 0, 0.69, 0), bx(1.9, 0.1, 1.3, K.wood, 0, 1.43, 0), bx(1.1, 0.08, 0.75, K.board, 0, 1.52, 0.1)]));
  const knife = new THREE.Group(); knife.position.set(0.25, 1.56, 0.1); g.add(knife);
  part(knife, new THREE.BoxGeometry(0.5, 0.18, 0.03), 0xdde3ea, 0, 0.12, 0);
  part(knife, new THREE.BoxGeometry(0.3, 0.1, 0.08), K.wood, 0.38, 0.12, 0);
  g.userData = { knife, board: new THREE.Vector3(-0.1, 1.56, 0.1) };
  return cartoon(g);
}
export function buildSink() {
  const K = V.kitchen, g = new THREE.Group();
  g.add(merged([bx(1.9, 1.38, 1.2, K.body, 0, 0.69, 0), bx(2.0, 0.1, 1.3, K.wood, 0, 1.43, 0), bx(1.3, 0.06, 0.8, K.basin, 0, 1.5, 0.05), cy(0.06, 0.06, 0.7, K.tap, 0, 1.8, -0.45, 8), bx(0.08, 0.08, 0.4, K.tap, 0, 2.12, -0.3)]));
  const dishes = new THREE.Group(); dishes.position.set(0, 1.55, 0.05); g.add(dishes);
  g.userData = { dishes };
  return cartoon(g);
}
export function buildRack() {
  const g = new THREE.Group(), parts = [bx(1.0, 0.1, 0.9, 0xb8c0cc, 0, 1.45, 0)];
  for (let i = 0; i < 6; i++) parts.push(bx(0.04, 0.5, 0.8, 0xb8c0cc, -0.4 + i * 0.16, 1.72, 0));
  parts.push(bx(1.0, 1.4, 1.0, V.kitchen.body, 0, 0.7, 0));
  g.add(merged(parts));
  const plates = new THREE.Group(); plates.position.set(0, 1.5, 0); g.add(plates);
  g.userData = { plates };
  return cartoon(g);
}
export function buildTable() {
  const T = V.table, g = new THREE.Group();
  g.add(merged([cy(T.r, T.r, 0.12, T.wood, 0, T.h, 0, 28), cy(T.r + 0.05, T.r + 0.05, 0.04, T.cloth, 0, T.h + 0.08, 0, 28), cy(0.14, 0.2, T.h, T.wood, 0, T.h / 2, 0, 10), cy(0.6, 0.6, 0.08, T.wood, 0, 0.04, 0, 16)]));
  for (const s of [-1, 1]) g.add(merged([bx(0.8, 0.12, 0.8, T.check, s * 1.9, 0.75, 0), bx(0.12, 1.0, 0.8, T.wood, s * 2.25, 1.2, 0), ...[-0.3, 0.3].flatMap((z) => [bx(0.1, 0.75, 0.1, T.wood, s * 1.6, 0.37, z), bx(0.1, 0.75, 0.1, T.wood, s * 2.2, 0.37, z)])]));
  const meal = new THREE.Group(); meal.position.set(0, T.h + 0.1, 0.35); g.add(meal);
  g.userData = { meal };
  return cartoon(g);
}

// A served meal (fruit salad, soup or salad) in a bowl, with steam.
export function buildMeal(kind) {
  const M = V.meal, g = new THREE.Group();
  part(g, new THREE.SphereGeometry(0.45, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.bowl, 0, 0.42, 0).material.side = THREE.DoubleSide;
  const top = part(g, new THREE.CircleGeometry(0.4, 18), M[kind] || M.soup, 0, 0.36, 0); top.rotation.x = -Math.PI / 2;
  if (kind !== 'soup') for (let i = 0; i < 6; i++) { const a = i * 1.05; part(g, new THREE.SphereGeometry(0.09, 8, 6), [0xff3b30, 0xffd400, 0x2fbf71][i % 3], Math.cos(a) * 0.2, 0.4, Math.sin(a) * 0.2); }
  return cartoon(g);
}

// A dish to wash (a bowl, the pot or a plate), with dirty spots on its face: spots[i] are meshes animateSpots fades.
export function buildDish(i) {
  const D = V.dish, g = new THREE.Group(), kind = i % 2;
  if (kind === 0) part(g, new THREE.CylinderGeometry(0.62, 0.5, 0.1, 24), D.plate, 0, 0, 0);
  else part(g, new THREE.CylinderGeometry(0.62, 0.62, 0.1, 24), V.kitchen.potRim, 0, 0, 0);
  part(g, new THREE.TorusGeometry(0.6, 0.04, 6, 24), D.rim, 0, 0.05, 0).rotation.x = Math.PI / 2;
  const spots = [[-0.25, -0.15], [0.22, -0.2], [0, 0.25]].map(([x, z]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(D.spotR, 10, 6), new THREE.MeshBasicMaterial({ color: D.grime }));
    m.scale.set(1, 0.3, 1); m.position.set(x, 0.07, z); m.userData.noOutline = true; g.add(m); return m;
  });
  g.userData = { spots };
  return cartoon(g);
}
const GRIME = new THREE.Color(V.dish.grime), GLOW = new THREE.Color(V.dish.glow);
export function animateSpots(dish, clean, t) {
  dish.userData.spots.forEach((m, i) => {
    const c = clean[i] ?? 1;
    m.visible = c < 1;
    m.material.color.copy(GRIME).lerp(GLOW, 0.5 + 0.5 * Math.sin(t * V.dish.pulse));
    m.scale.set(1 - c * 0.8, 0.3, 1 - c * 0.8);
  });
}

// A nightcap for the cat's head (the pyjamas): a soft cone with a bobble.
export function buildNightcap() {
  const C = V.cap, g = new THREE.Group();
  const cone = part(g, new THREE.ConeGeometry(0.36, 0.8, 16), C.colour, 0, 0.42, 0); cone.rotation.z = 0.5; cone.position.x = -0.12;
  part(g, new THREE.TorusGeometry(0.34, 0.08, 8, 20), C.band, 0, 0.06, 0).rotation.x = Math.PI / 2;
  part(g, new THREE.SphereGeometry(0.12, 10, 8), C.bobble, -0.42, 0.72, 0);
  return cartoon(g);
}
