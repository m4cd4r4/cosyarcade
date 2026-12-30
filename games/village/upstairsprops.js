// Pebble Isle - upstairs (phase 3b), drawn in code: the upstairs cutaway (living room, laundry, bathroom side by side)
// and the stairs on both floors. Visual numbers: UP_VIS. Every builder stands on its own floor spot (y = 0 is the floor).
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';
import { buildCatRound } from '../../shared/cats.js';
import { shut } from '../../shared/cat-model.js';
import { HOUSE_VIS, merged, bx, cy } from './houseprops.js';

export const UP_VIS = {
  walls: { living: 0xffe0cc, laundry: 0xe6dcff, bath: 0xc8f0ec, tiles: 0xffffff },
  window: { at: [-8, 0, 9.4] },               // one per room (the bathroom's over the bath, clear of the mirror)
  stairs: { steps: 4, rise: 0.5, run: 0.6, w: 1.8, wood: 0xc98f4a, edge: 0x9a5b2e, rail: 0xffffff, door: 0x2f9bff },
  well: { r: 1.0, dark: 0x3a2a1e, rail: 0xffffff, h: 1.0 },
  gate: { h: 1.1, rail: 0xffffff, picket: 0.3, pw: 0.12, post: 0x9fd8e8 },   // a low baby gate across a locked room's front
  bath: { w: 2.8, d: 1.4, h: 0.9, rim: 0.14, body: 0xffffff, feet: 0xf2c14e, water: 0x8fd8ff, waterY: 0.7,
    foam: 0xffffff, glow: 0x9fe8ff, pulse: 5, bubbleR: 0.3 },
  // where the bubble patches sit on the cat and the water round it, above the rim (tub-local x, y, z; the cat sits at the middle)
  bubbles: [[-0.95, 1.25, 0.3], [0.95, 1.25, 0.3], [-0.45, 2.05, 0.35], [0.5, 1.75, 0.55]],
  basin: { r: 0.55, h: 1.0, stem: 0.22, body: 0xffffff, tap: 0xc0c8d0, water: 0x8fd8ff },
  mirror: { w: 1.9, h: 1.85, y: 2.6, back: -0.58, smile: 1.0, smileY: -0.36, frame: 0xf2c14e, glass: 0xdff4ff,
    head: 1.2, headY: -0.16, flat: 0.22,      // the cat's own face in the glass: this big, this low, pressed this flat
    mouth: 0x8a3346, tongue: 0xff8aa6, teeth: 0xffffff, spot: 0xe8c94a, glow: 0xfff59a, pulse: 5, spotR: 0.11 },
  teethAt: [-0.26, 0, 0.26],                // the spots along the smile in the mirror (mirror-local x)
  brush: { handle: 0x2f9bff, bristles: 0xffffff, len: 0.8 },
  // the laundry (phase 3b): a washing machine with a round door, a wicker basket, a clothes airer
  washer: { w: 1.9, h: 2.0, d: 1.5, body: 0xffffff, panel: 0xdde6f0, knob: 0x2f9bff, ring: 0xb8c2cc, glass: 0x9fd8ff,
    doorR: 0.6, doorY: 0.95, drum: 0x8a96a3, suds: 0xffffff, sudR: 0.15 },
  hamper: { r: 0.75, h: 1.0, body: 0xd9a35b, band: 0xb57f3a, itemY: 0.55, itemScale: 0.85 },
  airer: { w: 2.4, h: 2.6, d: 1.1, bar: 0.09, rail: 0xf4f4f4, foot: 0x9fd8e8, cloth: 1.5 },   // cloth: the size of a hung thing
  cloth: { pyjamas: 0x6fa8ff, nightcap: 0xff5f7e, towel: 0xffd84a, teatowel: 0x7ed957, wet: 0.62 },   // each kind's colour; wet ones are drawn this much darker
  load: [['pyjamas', -0.2, 0.25], ['nightcap', 0.22, 0.28], ['towel', -0.1, -0.02], ['teatowel', 0.25, 0.0]],   // in the drum (drum-local x, y)
  hamperAt: [['pyjamas', -0.2, 0.05, 0.3], ['nightcap', 0.22, -0.1, -0.4], ['towel', 0.05, 0.2, 0.1], ['teatowel', -0.05, -0.22, -0.2]],   // poking out of the basket
  pegs: [[-0.85, 0.08], [-0.28, 0.08], [0.28, 0.08], [0.85, 0.08]],   // where hung things go on the airer, in order (airer-local x, z)

  // the living room (phase 3b): a big sofa against the back wall, a round coffee table with the island jigsaw on it, a rug
  sofa: { w: 5.2, d: 2.0, seatH: 0.85, backH: 2.0, arm: 0.55, body: 0x5a8fd8, edge: 0x3f6fb8, cushion: 0xffd84a, pillow: 0xff8fb1, feet: 0x8a5a2b },
  table: { r: 1.55, h: 0.7, top: 0xc98f4a, leg: 0x9a5b2e, board: 2.1, frame: 0xffffff },   // board: the jigsaw on its top, this wide
  rug: { r: 3.2, a: 0x7ed957, b: 0xfff2c0 },
};
const V = HOUSE_VIS, U = UP_VIS;

// The upstairs shell: plank floor, a back wall per room in its own colour, side walls, low stubs all along the cut
// front (no front door up here), a part wall at each room edge, a window per room. p.room as house.js; p.parts = [{ x, z0, z1 }].
export function buildUpShell({ room: R, parts: P, rooms }) {
  const W = V.walls, F = V.floor, out = [], w = R.x1 - R.x0, d = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
  out.push(bx(w + W.t * 2, F.thick, d + W.t, F.edge, cx, -F.thick / 2, cz + W.t / 2));
  for (let x = R.x0, i = 0; x < R.x1 - 1e-6; x += F.plank, i++) out.push(bx(F.plank - 0.04, 0.02, d, i % 2 ? F.a : F.b, x + F.plank / 2, 0.01, cz));
  for (const r of rooms) out.push(bx(r.x1 - r.x0 + (r.x0 === R.x0 || r.x1 === R.x1 ? W.t : 0), W.h, W.t, U.walls[r.id], (r.x0 + r.x1) / 2 + (r.x0 === R.x0 ? -W.t / 2 : r.x1 === R.x1 ? W.t / 2 : 0), W.h / 2, R.z0 - W.t / 2));
  const bath = rooms.find((r) => r.id === 'bath');
  if (bath) for (let x = bath.x0 + 0.5; x < bath.x1; x += 0.5) for (const y of [0.9, 1.4]) out.push(bx(0.46, 0.46, 0.04, U.walls.tiles, x, y, R.z0 + 0.02));
  out.push(bx(W.t, W.h, d, U.walls[rooms[0].id], R.x0 - W.t / 2, W.h / 2, cz), bx(W.t, W.h, d, U.walls[rooms[rooms.length - 1].id], R.x1 + W.t / 2, W.h / 2, cz));
  out.push(bx(w + W.t * 2, W.stub, W.t, W.cut, cx, W.stub / 2, R.z1 + W.t / 2));
  for (const p of P) out.push(bx(0.4, V.part.h, p.z1 - p.z0, V.part.colour, p.x, V.part.h / 2, (p.z0 + p.z1) / 2), cy(0.2, 0.2, V.part.h, V.part.colour, p.x, V.part.h / 2, p.z1));
  for (const [x, z, sw, sd] of [[cx, R.z0 - W.t / 2, w + W.t * 2 + 0.5, W.t + 0.5], [R.x0 - W.t / 2, cz, W.t + 0.5, d + 0.4], [R.x1 + W.t / 2, cz, W.t + 0.5, d + 0.4]]) out.push(bx(sw, 0.35, sd, W.roof, x, W.h + 0.17, z));
  for (const x of U.window.at) out.push(bx(V.window.w + 0.3, V.window.h + 0.3, 0.1, V.window.frame, x, V.window.y, R.z0 + 0.06));
  const g = new THREE.Group();
  g.add(merged(out));
  const panes = U.window.at.map((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(V.window.w, V.window.h, 0.06), new THREE.MeshBasicMaterial({ color: V.window.day })); m.position.set(x, V.window.y, R.z0 + 0.13); m.userData.noOutline = true; g.add(m); return m; });
  g.userData.panes = panes;
  return cartoon(g);
}

// The ground floor's stairs: steps climbing towards the back along the right wall (low, so the sink and rack behind
// stay in view), a rail on the open side and a little door into the wall at the top. Centred on its thing's spot.
export function buildStairs() {
  const S = U.stairs, n = S.steps, L = n * S.run, out = [];
  for (let i = 0; i < n; i++) {
    const h = (i + 1) * S.rise, z = L / 2 - (i + 0.5) * S.run;
    out.push(bx(S.w, h, S.run, i % 2 ? S.wood : S.edge, 0, h / 2, z));
  }
  for (let i = 0; i <= n; i++) out.push(cy(0.06, 0.06, 1.0, S.rail, -S.w / 2, (i ? i * S.rise : 0) + 0.5, L / 2 - i * S.run));
  const top = n * S.rise;
  out.push(bx(1.3, 2.0, 0.12, S.door, 0.1, top + 1.0, -L / 2 - 0.1));
  return cartoon(merged(out));
}

// Upstairs, the top of the stairs: a dark stairwell with a white rail round three sides (the open side faces the room).
export function buildStairsDown() {
  const Wl = U.well, out = [bx(Wl.r * 2, 0.04, Wl.r * 2.4, Wl.dark, 0, 0.03, 0)];
  for (const [x, z, w, d] of [[-Wl.r, 0, 0.1, Wl.r * 2.4], [0, -Wl.r * 1.2, Wl.r * 2, 0.1], [Wl.r, 0, 0.1, Wl.r * 2.4]]) out.push(bx(w, 0.1, d, Wl.rail, x, Wl.h, z));
  for (const [x, z] of [[-Wl.r, -Wl.r * 1.2], [Wl.r, -Wl.r * 1.2], [-Wl.r, Wl.r * 1.2], [Wl.r, Wl.r * 1.2]]) out.push(cy(0.07, 0.07, Wl.h, Wl.rail, x, Wl.h / 2, z));
  return cartoon(merged(out));
}

const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
const glowSpot = (r, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6), new THREE.MeshBasicMaterial({ color: c })); m.userData.noOutline = true; return m; };

// A low baby gate (white rails and pickets) along a gate line from z0 to z1 (islands/upstairs.js gates), drawn about its
// thing's spot at (g.x, at). Hidden by upstairsgame.js once the room is open.
export function buildGate(g, at) {
  const G = U.gate, out = [], L = g.z1 - g.z0, mid = (g.z0 + g.z1) / 2 - at;
  for (const y of [0.35, G.h - 0.1]) out.push(bx(0.1, 0.1, L, G.rail, 0, y, mid));
  for (let z = g.z0 + G.picket / 2; z < g.z1; z += G.picket) out.push(bx(G.pw, G.h, 0.06, G.rail, 0, G.h / 2, z - at));
  for (const z of [g.z0, g.z1 - 0.1]) out.push(cy(0.1, 0.1, G.h + 0.2, G.post, 0, (G.h + 0.2) / 2, z - at));
  return cartoon(merged(out));
}

// The bath: a white tub on gold feet with water in it; bubble patches (userData.bubbles, each a clump of glowing
// spheres) come up round the cat while it is in. Its middle is where the cat sits (userData.seat, tub-local).
export function buildBath() {
  const B = U.bath, out = [], hw = B.w / 2, hd = B.d / 2, y0 = 0.22;
  out.push(bx(B.w, 0.12, B.d, B.body, 0, y0 + 0.06, 0));
  out.push(bx(B.w, B.h, B.rim, B.body, 0, y0 + B.h / 2, -hd + B.rim / 2), bx(B.w, B.h, B.rim, B.body, 0, y0 + B.h / 2, hd - B.rim / 2));
  out.push(bx(B.rim, B.h, B.d, B.body, -hw + B.rim / 2, y0 + B.h / 2, 0), bx(B.rim, B.h, B.d, B.body, hw - B.rim / 2, y0 + B.h / 2, 0));
  for (const [x, z] of [[-hw + 0.25, -hd + 0.2], [hw - 0.25, -hd + 0.2], [-hw + 0.25, hd - 0.2], [hw - 0.25, hd - 0.2]]) out.push(cy(0.1, 0.07, y0, B.feet, x, y0 / 2, z, 8));
  const g = new THREE.Group();
  g.add(merged(out));
  const water = new THREE.Mesh(new THREE.BoxGeometry(B.w - B.rim * 2, 0.04, B.d - B.rim * 2), new THREE.MeshLambertMaterial({ color: B.water, transparent: true, opacity: 0.85 }));
  water.position.y = B.waterY; water.userData.noOutline = true; g.add(water);
  const bubbles = U.bubbles.map(([x, y, z]) => {
    const c = new THREE.Group();
    for (const [dx, dy, dz, k] of [[0, 0, 0, 1], [0.18, -0.05, 0.08, 0.75], [-0.16, -0.04, -0.06, 0.7]]) { const m = glowSpot(B.bubbleR * k, B.foam); m.position.set(dx, dy, dz); c.add(m); }
    c.position.set(x, y, z); c.visible = false; g.add(c); return c;
  });
  g.userData = { bubbles, seat: new THREE.Vector3(0, B.waterY - 0.45, 0) };
  return cartoon(g);
}
const FOAM = new THREE.Color(U.bath.foam), FOAM_GLOW = new THREE.Color(U.bath.glow);
// clean[i] 0..1 per patch; null = not bathing (every patch hidden).
export function animateBubbles(bath, clean, t) {
  bath.userData.bubbles.forEach((c, i) => {
    const k = clean ? clean[i] ?? 1 : 1;
    c.visible = k < 1;
    c.scale.setScalar(1 - k * 0.8);
    for (const m of c.children) m.material.color.copy(FOAM).lerp(FOAM_GLOW, 0.5 + 0.5 * Math.sin(t * U.bath.pulse + i));
  });
}

// The basin on its stem with a tap, and the mirror on the wall behind it. While the teeth are brushed the mirror shows the
// cat's own face (id: which cat) with a wide grin, two little fangs in it, and spots on the teeth (userData.smile, userData.spots).
export function buildBasin(id) {
  const B = U.basin, M = U.mirror, out = [];
  out.push(cy(B.stem, B.stem * 1.3, B.h - 0.2, B.body, 0, (B.h - 0.2) / 2, 0));
  out.push(cy(B.r, B.r * 0.7, 0.3, B.body, 0, B.h - 0.05, 0, 20));
  out.push(cy(0.05, 0.05, 0.3, B.tap, 0, B.h + 0.25, -B.r * 0.7, 8), bx(0.08, 0.08, 0.28, B.tap, 0, B.h + 0.38, -B.r * 0.55));
  out.push(bx(M.w + 0.2, M.h + 0.2, 0.08, M.frame, 0, M.y, M.back - 0.02));
  const g = new THREE.Group();
  g.add(merged(out));
  const water = new THREE.Mesh(new THREE.CylinderGeometry(B.r * 0.85, B.r * 0.85, 0.02, 20), lam(B.water));
  water.position.y = B.h + 0.06; water.userData.noOutline = true; g.add(water);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(M.w, M.h, 0.04), new THREE.MeshBasicMaterial({ color: M.glass }));
  glass.position.set(0, M.y, M.back + 0.04); glass.userData.noOutline = true; g.add(glass);
  const smile = new THREE.Group(), grin = new THREE.Group(), cat = buildCatRound(THREE, id), face = cat.userData.head, flat = (m) => { m.userData.noOutline = true; return m; };
  smile.position.set(0, M.y, M.back + 0.12);
  face.position.set(0, M.headY, 0); face.rotation.set(0, 0, 0); face.scale.set(M.head, M.head, M.head * M.flat);
  const shape = new THREE.Shape(); shape.moveTo(-0.46, 0.13); shape.quadraticCurveTo(0, 0.03, 0.46, 0.13); shape.bezierCurveTo(0.4, -0.34, -0.4, -0.34, -0.46, 0.13);
  const mouth = flat(new THREE.Mesh(new THREE.ShapeGeometry(shape, 20), new THREE.MeshBasicMaterial({ color: M.mouth })));
  const tongue = flat(new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshBasicMaterial({ color: M.tongue })));
  tongue.scale.set(1.15, 0.55, 1); tongue.position.set(0, -0.13, 0.004);
  const row = new THREE.Shape(); row.moveTo(-0.43, 0.12); row.quadraticCurveTo(0, 0.02, 0.43, 0.12);   // the top teeth, a fang at each side
  row.quadraticCurveTo(0.4, 0.02, 0.36, -0.03); row.lineTo(0.31, -0.13); row.lineTo(0.22, -0.055); row.quadraticCurveTo(0, -0.1, -0.22, -0.055); row.lineTo(-0.31, -0.13); row.lineTo(-0.36, -0.03); row.quadraticCurveTo(-0.4, 0.02, -0.43, 0.12);
  const teeth = flat(new THREE.Mesh(new THREE.ShapeGeometry(row, 16), new THREE.MeshBasicMaterial({ color: M.teeth })));
  teeth.position.z = 0.008;
  grin.position.set(0, M.smileY, 0.62 * M.head * M.flat + 0.02); grin.add(mouth, tongue, teeth);
  const spots = U.teethAt.map((x) => { const m = glowSpot(M.spotR, M.spot); m.scale.z = 0.4; m.position.set(x, x ? 0.0 : -0.01, 0.03); grin.add(m); return m; });
  grin.scale.setScalar(M.smile); smile.add(face, grin); smile.visible = false; g.add(smile);
  g.userData = { smile, spots, eyes: cat };
  return cartoon(g);
}
const PLAQUE = new THREE.Color(U.mirror.spot), PLAQUE_GLOW = new THREE.Color(U.mirror.glow);
// happy: 0 to 1, how far the eyes in the mirror have closed with pleasure at the clean smile.
export function animateTeeth(basin, clean, t, happy = 0) {
  const u = basin.userData;
  u.smile.visible = !!clean;
  if (clean) shut(u.eyes, happy);
  u.spots.forEach((m, i) => {
    const k = clean ? clean[i] ?? 1 : 1;
    m.visible = k < 1;
    m.scale.set(1 - k * 0.8, 1 - k * 0.8, 0.4);
    m.material.color.copy(PLAQUE).lerp(PLAQUE_GLOW, 0.5 + 0.5 * Math.sin(t * U.mirror.pulse + i));
  });
}

// A toothbrush: a blue handle with white bristles at its tip (the tip is the group's origin).
export function buildToothbrush() {
  const R = U.brush, g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, R.len, 8), lam(R.handle));
  h.rotation.z = Math.PI / 2; h.position.x = R.len / 2 + 0.08; g.add(h);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.12), lam(R.bristles));
  b.position.set(0.05, 0, 0); g.add(b);
  return cartoon(g);
}

// ---------------------------------------------------------------- the laundry (phase 3b)
// One piece of laundry as a small cloth shape in its own colour: pyjamas a little top, the nightcap a cone with a pompom,
// the towel a long flat sheet, the tea towel a smaller checked one. Its origin is its top middle (where it hangs).
export function buildCloth(k) {
  const C = U.cloth[k] ?? 0xffffff, g = new THREE.Group(), m = lam(C);
  if (k === 'pyjamas') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.08), m); body.position.y = -0.3; g.add(body);
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.08), m); a.position.set(s * 0.33, -0.18, 0); a.rotation.z = s * 0.6; g.add(a); }
    for (const y of [-0.15, -0.3, -0.45]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.09), lam(0xffffff)); st.position.y = y; g.add(st); }
  } else if (k === 'nightcap') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 12), m); cone.rotation.z = Math.PI; cone.position.y = -0.3; g.add(cone);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lam(0xffffff)); pom.position.y = -0.64; g.add(pom);
  } else {
    const big = k === 'towel', w = big ? 0.75 : 0.5, h = big ? 0.8 : 0.55;
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), m); sheet.position.y = -h / 2; g.add(sheet);
    const band = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.06), lam(0xffffff)); band.position.y = -h * 0.8; g.add(band);
  }
  g.userData.kind = k;
  return cartoon(g);
}
// Wet or dry: a wet cloth is drawn darker.
export function setClothWet(g, wet) {
  g.traverse((o) => {
    if (!o.isMesh || o.userData.outline || !o.material.color) return;   // outlines share one material across the scene
    const M = o.material.userData;                     // materials are shared between a cloth's parts: keep the true colour on the material
    if (!M.base) M.base = o.material.color.clone();
    o.material.color.copy(M.base).multiplyScalar(wet ? U.cloth.wet : 1);
  });
}

// The washing machine: a white box with a control panel and knobs on top, a round door on its front. Through the glass:
// the drum (userData.drum, spins about its axis) with the load in it (userData.load: one cloth per kind, shown while in
// the washer), and suds (userData.suds) that froth while it washes.
export function buildWasher() {
  const W = U.washer, out = [], hz = W.d / 2;
  out.push(bx(W.w, W.h, W.d, W.body, 0, W.h / 2, 0));
  out.push(bx(W.w, 0.3, 0.06, W.panel, 0, W.h - 0.2, hz + 0.02));
  for (const x of [-0.5, -0.25]) out.push(bx(0.14, 0.14, 0.08, W.knob, x, W.h - 0.2, hz + 0.07));
  const g = new THREE.Group();
  g.add(merged(out));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(W.doorR, 0.09, 10, 28), lam(W.ring));
  ring.position.set(0, W.doorY, hz + 0.05); g.add(ring);
  const drum = new THREE.Group(); drum.position.set(0, W.doorY, hz - 0.05); g.add(drum);
  const back = new THREE.Mesh(new THREE.CircleGeometry(W.doorR, 28), new THREE.MeshBasicMaterial({ color: W.drum })); back.userData.noOutline = true; drum.add(back);
  const load = {};
  U.load.forEach(([k, x, y]) => { const c = buildCloth(k); c.scale.setScalar(0.55); c.position.set(x, y, 0.04); c.visible = false; drum.add(c); load[k] = c; });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(W.doorR, 28), new THREE.MeshBasicMaterial({ color: W.glass, transparent: true, opacity: 0.35 }));
  glass.position.set(0, W.doorY, hz + 0.06); glass.userData.noOutline = true; g.add(glass);
  const suds = new THREE.Group(); suds.position.set(0, W.doorY, hz + 0.1); g.add(suds);
  for (let i = 0; i < 8; i++) { const s = glowSpot(W.sudR * (0.7 + (i % 3) * 0.25), W.suds); const a = (i / 8) * Math.PI * 2; s.position.set(Math.cos(a) * W.doorR * 0.8, Math.sin(a) * W.doorR * 0.8, 0); suds.add(s); }
  suds.visible = false;
  g.userData = { drum, load, suds, door: new THREE.Vector3(0, W.doorY, hz + 0.1) };
  return cartoon(g);
}
// The basket: wicker with two bands; the laundry waiting in it pokes out of the top (userData.items, one per kind).
export function buildHamper() {
  const H = U.hamper, out = [cy(H.r, H.r * 0.85, H.h, H.body, 0, H.h / 2, 0, 18)];
  for (const y of [0.25, 0.6]) out.push(cy(H.r + 0.02, H.r * 0.95, 0.08, H.band, 0, y, 0, 18));
  const g = new THREE.Group();
  g.add(merged(out));
  const items = {};
  U.hamperAt.forEach(([k, x, z, r]) => { const c = buildCloth(k); c.scale.setScalar(H.itemScale); c.position.set(x, H.h + H.itemY, z); c.rotation.z = r; c.visible = false; g.add(c); items[k] = c; });
  g.userData = { items, top: new THREE.Vector3(0, H.h + 0.3, 0) };
  return cartoon(g);
}
// The clothes horse: an upright frame facing the room (legs splayed front and back at each end, so it stands), a top bar
// the washing hangs from and a lower bar; userData.pegs are where each hung thing goes, in hanging order (airer-local),
// and userData.hung holds what is up (kind -> cloth).
export function buildAirer() {
  const A = U.airer, out = [], hw = A.w / 2, hd = A.d / 2;
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const leg = bx(A.bar, A.h * 1.04, A.bar, A.rail, 0, 0, 0);
    leg.rotateX(e * Math.atan2(hd, A.h)); leg.translate(s * hw, A.h / 2, e * hd / 2); out.push(leg);
  }
  out.push(bx(A.w + 0.2, A.bar * 1.3, A.bar * 1.3, A.rail, 0, A.h, 0), bx(A.w, A.bar, A.bar, A.rail, 0, A.h * 0.6, 0));
  for (const s of [-1, 1]) out.push(bx(A.bar, A.bar, A.d, A.foot, s * hw, 0.05, 0));
  const g = new THREE.Group();
  g.add(merged(out));
  g.userData = { pegs: U.pegs.map(([x, z]) => new THREE.Vector3(x, A.h, z)), hung: {} };
  return cartoon(g);
}

// ---------------------------------------------------------------- the living room (phase 3b)
// The sofa: a deep seat, a high back, round-topped arms, two cushions and a pillow. userData.seat is where the cat curls
// up for its nap (sofa-local).
export function buildSofa() {
  const S = U.sofa, out = [], hw = S.w / 2, hd = S.d / 2;
  out.push(bx(S.w, S.seatH - 0.2, S.d, S.body, 0, 0.12 + (S.seatH - 0.2) / 2, 0));
  out.push(bx(S.w, S.backH - S.seatH + 0.4, 0.45, S.edge, 0, S.seatH - 0.2 + (S.backH - S.seatH + 0.4) / 2, -hd + 0.22));
  for (const s of [-1, 1]) {
    out.push(bx(S.arm, S.seatH + 0.15, S.d, S.edge, s * (hw - S.arm / 2), (S.seatH + 0.15) / 2 + 0.12, 0));
    out.push(cy(0.3, 0.3, S.d, S.edge, 0, 0, 0).rotateX(Math.PI / 2).translate(s * (hw - S.arm / 2), S.seatH + 0.27, 0));
  }
  const cw = (S.w - S.arm * 2) / 2 - 0.04;
  for (const s of [-1, 1]) out.push(bx(cw, 0.22, S.d - 0.55, S.cushion, s * (cw / 2 + 0.02), S.seatH + 0.05, 0.18));
  for (const [x, z] of [[-hw + 0.3, -hd + 0.2], [hw - 0.3, -hd + 0.2], [-hw + 0.3, hd - 0.2], [hw - 0.3, hd - 0.2]]) out.push(cy(0.09, 0.07, 0.14, S.feet, x, 0.07, z, 8));
  const pillow = bx(0.9, 0.75, 0.24, S.pillow, 0, 0, 0); pillow.rotateZ(0.25).rotateX(-0.25).translate(-hw + S.arm + 0.5, S.seatH + 0.45, -hd + 0.6); out.push(pillow);
  const g = new THREE.Group();
  g.add(merged(out));
  g.userData = { seat: new THREE.Vector3(0.5, S.seatH + 0.12, 0.15) };
  return cartoon(g);
}
// The coffee table on its rug, with the island jigsaw's board on top (userData.board: a plane whose map game code sets
// to the child's island picture).
export function buildCoffeeTable() {
  const T = U.table, R = U.rug, out = [];
  out.push(cy(T.r, T.r, 0.12, T.top, 0, T.h, 0, 24), cy(0.16, 0.22, T.h - 0.06, T.leg, 0, (T.h - 0.06) / 2, 0, 10));
  out.push(cy(0.75, 0.75, 0.06, T.leg, 0, 0.05, 0, 18));
  out.push(bx(T.board + 0.14, 0.06, T.board + 0.14, T.frame, 0, T.h + 0.09, 0));
  const g = new THREE.Group();
  g.add(merged(out));
  const rug = new THREE.Group();
  const a = new THREE.Mesh(new THREE.CircleGeometry(R.r, 40), lam(R.a)), b = new THREE.Mesh(new THREE.RingGeometry(R.r * 0.62, R.r * 0.8, 40), lam(R.b));
  for (const m of [a, b]) { m.rotation.x = -Math.PI / 2; m.userData.noOutline = true; m.receiveShadow = true; rug.add(m); }
  a.position.y = 0.015; b.position.y = 0.02; g.add(rug);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(T.board, T.board), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  board.rotation.x = -Math.PI / 2; board.position.y = T.h + 0.125; board.userData.noOutline = true; g.add(board);
  g.userData = { board };
  return cartoon(g);
}
