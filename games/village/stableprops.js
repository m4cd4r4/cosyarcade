// Pebble Isle - Stable Isle's props, drawn in code: the stable building, the paddock and its fence, the
// water trough, the hay store, and the things the cat holds there (hay, bucket, brush).
// No CC0 model is used for these (docs/village/PROJECT-PLAN.md, "Art": trough, bucket, brush and hay bale
// have none, and the building matches the code-drawn house). Visual numbers live here (STABLE_VIS).
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { cartoon } from '../../shared/toon.js';
import { buildSaddle } from './horse.js';
import { trailPath } from './ridesim.js';

export const STABLE_VIS = {
  barn: { w: 6.2, d: 4.4, h: 3.0, roofH: 2.0, over: 0.45, wall: 0xe5533d, trim: 0xffffff, roof: 0x7a5236, dark: 0x3a2418, doorW: 2.6, doorH: 2.4, straw: 0xf4cf5a },
  paddock: { ground: 0xe9c98a, lift: 0.03, segs: 40 },
  fence: { postR: 0.16, postH: 1.35, rails: [0.55, 1.05], railH: 0.14, railD: 0.1, wood: 0xfff4dc, cap: 0xd9a05b },
  trough: { w: 2.0, d: 0.95, h: 0.55, legH: 0.3, wall: 0.1, wood: 0xb9803f, band: 0x8a5a32, water: 0x56c2ff, empty: 0.12, full: 0.86 },   // water level as a share of the inside height
  hay: { post: 0x8a5a32, roof: 0xe5533d, bale: 0xf4cf5a, band: 0xd9a938, w: 2.6, d: 2.0, h: 2.3 },
  bundle: { straw: 0xf4cf5a, dark: 0xd9a938, tie: 0xe5533d },
  bucket: { body: 0x9aa3b2, rim: 0x6a7282, water: 0x56c2ff },
  brush: { wood: 0xd9773a, bristle: 0xfff0c2, strap: 0xe5533d },
  // phase 4: the wash tub and sponge, the muck-out's piles, wheelbarrow and straw bed
  tub: { r: 0.62, h: 0.62, wood: 0xb9803f, band: 0x8a5a32, foam: 0xffffff, bubble: 0xd8f1ff },
  sponge: { body: 0xffd84a, holes: 0xe0b22a },
  pile: { dirt: 0x7a5a36, dark: 0x5a3f24, straw: 0xb08a4a, r: 0.56 },
  barrow: { tray: 0x2fbf71, rim: 0x1f8f52, wheel: 0x3a3a46, hub: 0xd9d9e0, handle: 0x8a5a32, load: 0x7a5a36, size: 1.3 },
  bed: { straw: 0xf4cf5a, edge: 0xd9a938, w: 4.6, d: 2.2 },
  stand: { wood: 0xb9803f, dark: 0x8a5a32, len: 1.7, h: 1.3, spread: 0.55, saddle: 1.15 },   // the saddle stand: a little wooden trestle, its beam, the plain saddle on it (scale)
  // the trail ride: the dirt path (a little darker than the yard), its logs (glowing while a press would jump one), the rosette
  trail: { dirt: 0xd9b27a, edge: 0xc49a62, lift: 0.05, step: 0.5 },
  log: { len: 2.8, r: 0.3, bark: 0x8a5a32, end: 0xe8c48a, ring: 0xb9803f, glow: 0xffd84a },
  // an old log on the lawn (phase 8, slice 2): a beetle's perch; fatter and darker than a trail log, moss on its back, a stub
  // of a branch and a little mushroom, so it reads as a different thing from the logs the horse jumps
  oldLog: { len: 2.3, r: 0.42, bark: 0x6b4a2b, end: 0xd9b27a, ring: 0x9a6a3a, moss: 0x6fbf4a, stub: 0.16, cap: 0xff6b5b, dot: 0xffffff },
  rosette: { petals: 12, r: 0.42, petal: 0.17, ribbon: [0x3d7be5, 0x2f63c4], centre: 0xffd84a, tail: 0.55 },
  // the stall board (slice 4): a wooden board on two legs, its rosettes in a 3 by 3 grid (TUNING.HORSE.ROSETTES_SHOWN)
  board: { w: 2.0, h: 2.1, foot: 0.75, thick: 0.14, frame: 0.12, legW: 0.16, wood: 0xd9a05b, frameWood: 0x8a5a32, cols: 3, gapX: 0.62, gapY: 0.64, scale: 0.52, peg: 0x6a4428 },
  // the yard's bunting (slice 4): flags on a string, post to post along the fence and across the stable's front
  bunting: {
    red: [0xe5533d, 0xffffff], yellow: [0xffd84a, 0xff9f1c], blue: [0x3d7be5, 0xffffff],
    rainbow: [0xe5533d, 0xff9f1c, 0xffd84a, 0x2fbf71, 0x3d7be5, 0x9b5de5],
    string: 0xfff4dc, stringR: 0.03, flagW: 0.46, flagH: 0.52, flagD: 0.04, gap: 0.56, sag: 0.18, barnSag: 0.32, barnY: 2.98, barnZ: 0.18, barnFlag: 1.45,   // barnFlag: the flags across the stable are this much bigger (seen from further off)
  },
};

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
// A geometry painted one colour, so many of them merge into one vertex-coloured mesh (one draw call).
function painted(geo, colour) {
  const c = new THREE.Color(colour), n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return geo;
}
function mergedMesh(parts) {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const merged = mergeGeometries(flat);
  parts.forEach((geo) => geo.dispose()); flat.forEach((geo) => geo.dispose());
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })));
  return g;
}
const box = (w, h, d, c, x, y, z) => painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

// The stable: a red barn with a gabled roof and a wide open doorway to the south (+z), straw inside.
export function buildStable() {
  const B = STABLE_VIS.barn, parts = [];
  const side = (B.w - B.doorW) / 2;
  parts.push(box(B.w, B.h, 0.2, B.wall, 0, B.h / 2, -B.d / 2 + 0.1));                              // back
  for (const s of [-1, 1]) {
    parts.push(box(0.2, B.h, B.d, B.wall, s * (B.w / 2 - 0.1), B.h / 2, 0));                       // sides
    parts.push(box(side, B.h, 0.2, B.wall, s * (B.doorW / 2 + side / 2), B.h / 2, B.d / 2 - 0.1)); // front, either side of the doorway
    parts.push(box(0.18, B.doorH, 0.26, B.trim, s * (B.doorW / 2 + 0.09), B.doorH / 2, B.d / 2 - 0.08));
  }
  parts.push(box(B.doorW, B.h - B.doorH, 0.2, B.wall, 0, B.doorH + (B.h - B.doorH) / 2, B.d / 2 - 0.1));
  parts.push(box(B.doorW + 0.36, 0.18, 0.26, B.trim, 0, B.doorH + 0.09, B.d / 2 - 0.08));
  parts.push(box(B.w - 0.4, 0.1, B.d - 0.4, B.straw, 0, 0.05, 0));                                 // straw floor
  parts.push(box(B.w - 0.4, B.h - 0.1, 0.1, B.dark, 0, B.h / 2, -B.d / 2 + 0.25));                 // the dark inside, behind the doorway
  // the gable roof: a triangle pushed along the depth, and the two gable ends filled in
  const tri = new THREE.Shape();
  tri.moveTo(-B.w / 2 - B.over, 0); tri.lineTo(B.w / 2 + B.over, 0); tri.lineTo(0, B.roofH); tri.closePath();
  const roof = new THREE.ExtrudeGeometry(tri, { depth: B.d + B.over * 2, bevelEnabled: false });
  roof.translate(0, B.h, -B.d / 2 - B.over);
  parts.push(painted(roof, B.roof));
  parts.push(box(0.9, 0.9, 0.1, B.trim, 0, B.h + 0.62, B.d / 2 + B.over + 0.02));                  // the loft hatch
  parts.push(box(0.62, 0.62, 0.12, B.dark, 0, B.h + 0.62, B.d / 2 + B.over + 0.04));
  return cartoon(mergedMesh(parts));
}

// The paddock: a round patch of sandy ground the horse wanders on. Only drawn.
export function buildPaddock(p) {
  const P = STABLE_VIS.paddock, g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r, P.segs).rotateX(-Math.PI / 2), mat(P.ground));
  disc.position.y = P.lift; disc.userData.noOutline = true;
  g.add(disc);
  return cartoon(g);
}

// The fence: posts and two rails round part of the paddock. p.runs = [[{ x, z }, ...], ...], each run a row of
// posts relative to the prop, in order (each post is also a solid 'fencePost' prop of its own in the layout;
// this one only draws them all, as one mesh).
export function buildFence(p) {
  const F = STABLE_VIS.fence, parts = [];
  for (const run of p.runs) {
    run.forEach((a, i) => {
      parts.push(painted(new THREE.CylinderGeometry(F.postR, F.postR * 1.1, F.postH, 8).translate(a.x, F.postH / 2, a.z), F.wood));
      parts.push(painted(new THREE.SphereGeometry(F.postR * 1.25, 8, 6).translate(a.x, F.postH, a.z), F.cap));
      const b = run[i + 1];
      if (!b) return;
      const len = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
      for (const y of F.rails) parts.push(painted(new THREE.BoxGeometry(F.railD, F.railH, len).rotateY(yaw).translate((a.x + b.x) / 2, y, (a.z + b.z) / 2), F.wood));
    });
  }
  return cartoon(mergedMesh(parts));
}

// The trough: a wooden box on short legs. userData.water is the water surface; setTroughLevel moves it.
export function buildTrough() {
  const T = STABLE_VIS.trough, parts = [], top = T.legH + T.h;
  parts.push(box(T.w, T.wall, T.d, T.wood, 0, T.legH + T.wall / 2, 0));
  for (const s of [-1, 1]) {
    parts.push(box(T.w, T.h, T.wall, T.wood, 0, T.legH + T.h / 2, s * (T.d - T.wall) / 2));
    parts.push(box(T.wall, T.h, T.d, T.wood, s * (T.w - T.wall) / 2, T.legH + T.h / 2, 0));
    parts.push(box(0.2, top, T.d + 0.12, T.band, s * (T.w / 2 - 0.3), top / 2, 0));               // the two bands that are also its legs
  }
  const g = mergedMesh(parts);
  const water = new THREE.Mesh(new THREE.BoxGeometry(T.w - T.wall * 2, 0.06, T.d - T.wall * 2), new THREE.MeshLambertMaterial({ color: T.water }));
  water.userData.noOutline = true;
  g.add(water);
  cartoon(g);
  g.userData.water = water;
  setTroughLevel(g, 0);
  return g;
}
// level 0 (nearly empty) to 1 (full).
export function setTroughLevel(trough, level) {
  const T = STABLE_VIS.trough, k = T.empty + (T.full - T.empty) * Math.max(0, Math.min(1, level));
  trough.userData.water.position.y = T.legH + T.wall + (T.h - T.wall) * k;
}

// One hay bale as painted boxes, its long side along x.
function baleParts(x, y, z, yaw = 0) {
  const H = STABLE_VIS.hay, out = [];
  const place = (geo) => geo.rotateY(yaw).translate(x, y, z);
  out.push(painted(place(new THREE.BoxGeometry(1.1, 0.6, 0.7)), H.bale));
  for (const s of [-1, 1]) out.push(painted(place(new THREE.BoxGeometry(0.08, 0.64, 0.74).translate(s * 0.3, 0, 0)), H.band));
  return out;
}
// The hay store: a little open shelter with bales stacked under it.
export function buildHayStore() {
  const H = STABLE_VIS.hay, parts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.2, H.h, 0.2, H.post, sx * (H.w / 2 - 0.1), H.h / 2, sz * (H.d / 2 - 0.1)));
  parts.push(painted(new THREE.BoxGeometry(H.w + 0.7, 0.16, H.d + 0.8).rotateX(0.16).translate(0, H.h + 0.12, 0), H.roof));
  parts.push(...baleParts(-0.55, 0.3, -0.2), ...baleParts(0.6, 0.3, -0.15, 0.12), ...baleParts(0.05, 0.9, -0.2, -0.08), ...baleParts(0.1, 0.3, 0.55, 0.3));
  return cartoon(mergedMesh(parts));
}

// ---------------------------------------------------------------- things the cat holds --
// A handful of hay, tied in the middle.
export function buildHayBundle() {
  const U = STABLE_VIS.bundle, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.6, 10), mat(U.straw)); body.rotation.z = Math.PI / 2; g.add(body);
  for (const s of [-1, 1]) { const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 10), mat(U.dark)); tuft.rotation.z = s * Math.PI / 2; tuft.position.x = s * 0.4; g.add(tuft); }
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.045, 6, 14), mat(U.tie)); tie.rotation.y = Math.PI / 2; g.add(tie);
  return cartoon(g);
}
// A bucket with water in it and a handle over the top.
export function buildBucket() {
  const K = STABLE_VIS.bucket, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.44, 14), mat(K.body)); body.position.y = 0.22; g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 16), mat(K.rim)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.44; g.add(rim);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 14), mat(K.water)); water.position.y = 0.41; water.userData.noOutline = true; g.add(water);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 14, Math.PI), mat(K.rim)); handle.position.y = 0.44; g.add(handle);
  return cartoon(g);
}
// A grooming brush: an oval wooden back, pale bristles under it, a strap over the top.
export function buildBrush() {
  const R = STABLE_VIS.brush, g = new THREE.Group();
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mat(R.wood)); back.scale.set(0.62, 0.2, 0.36); g.add(back);
  const bristle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.16, 14), mat(R.bristle)); bristle.scale.set(1.15, 1, 0.66); bristle.position.y = -0.11; g.add(bristle);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 12, Math.PI), mat(R.strap)); strap.rotation.y = Math.PI / 2; strap.position.y = 0.05; g.add(strap);
  return cartoon(g);
}

// ---------------------------------------------------------------- phase 4: wash and muck-out --
// The wash tub: a round wooden tub of soapy water with foam heaped over the rim and a sponge on the side.
export function buildWashTub() {
  const W = STABLE_VIS.tub, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(W.r, W.r * 0.85, W.h, 18), mat(W.wood)); body.position.y = W.h / 2; g.add(body);
  for (const y of [0.15, W.h - 0.12]) { const b = new THREE.Mesh(new THREE.TorusGeometry(W.r * (y < 0.3 ? 0.89 : 0.99), 0.04, 6, 20), mat(W.band)); b.rotation.x = Math.PI / 2; b.position.y = y; g.add(b); }
  const foam = new THREE.Group();
  [[0, 0, 0.32], [0.28, 0.1, 0.22], [-0.3, 0.12, 0.24], [0.1, -0.3, 0.22], [-0.12, 0.3, 0.2], [0.34, -0.22, 0.17]].forEach(([x, z, r], i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat(i % 2 ? W.bubble : W.foam)); b.position.set(x, W.h + r * 0.35, z); foam.add(b);
  });
  g.add(foam);
  const sp = buildSponge(); sp.scale.setScalar(0.8); sp.position.set(W.r * 0.7, W.h + 0.22, W.r * 0.55); sp.rotation.set(0.3, 0.6, 0.25); g.add(sp);
  return cartoon(g);
}
// A sponge: a soft yellow block with a few holes.
export function buildSponge() {
  const S = STABLE_VIS.sponge, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.34), mat(S.body)); g.add(body);
  for (const [x, z] of [[-0.12, 0.06], [0.1, -0.05], [0.16, 0.09]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(S.holes)); h.position.set(x, 0.12, z); h.userData.noOutline = true; g.add(h); }
  return cartoon(g);
}
// A dirty pile of old straw: a lumpy brown mound with a few pale stalks sticking out.
export function buildMuckPile() {
  const M = STABLE_VIS.pile, parts = [];
  [[0, 0.18, 0, 1], [0.24, 0.12, 0.1, 0.7], [-0.22, 0.12, 0.08, 0.72], [0.05, 0.12, -0.24, 0.66], [0.02, 0.34, 0.02, 0.6]].forEach(([x, y, z, k], i) => {
    parts.push(painted(new THREE.SphereGeometry(M.r * k, 10, 8).scale(1, 0.62, 1).translate(x, y, z), i % 2 ? M.dark : M.dirt));
  });
  for (const [x, z, a] of [[0.2, 0.05, 0.6], [-0.18, -0.06, -0.7], [0.02, 0.2, 0.2], [-0.05, -0.2, -0.3]]) {
    parts.push(painted(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 5).rotateZ(a).rotateY(x * 4).translate(x, 0.3, z), M.straw));
  }
  return cartoon(mergedMesh(parts));
}
// The wheelbarrow: a green tray on one wheel at the front, two handles at the back. userData.load = the dirty straw
// heaped in it, shown as the piles go in (setBarrowLoad).
export function buildBarrow() {
  const B = STABLE_VIS.barrow, g = new THREE.Group(), parts = [];
  parts.push(box(1.1, 0.08, 0.8, B.tray, 0, 0.55, 0));
  for (const s of [-1, 1]) {
    parts.push(painted(new THREE.BoxGeometry(1.3, 0.38, 0.07).rotateX(s * -0.35).translate(0, 0.74, s * 0.46), B.tray));
    parts.push(box(1.5, 0.07, 0.07, B.handle, -0.35, 0.5, s * 0.3));          // the handles run back past the tray
    parts.push(box(0.07, 0.45, 0.07, B.handle, -0.45, 0.25, s * 0.3));        // and the two legs
  }
  for (const s of [-1, 1]) parts.push(painted(new THREE.BoxGeometry(0.07, 0.38, 1.0).rotateZ(s * 0.35).translate(s * 0.6, 0.74, 0), B.rim));
  g.add(mergedMesh(parts));
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 16), mat(B.wheel)); wheel.position.set(0.62, 0.3, 0); g.add(wheel);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), mat(B.hub)); hub.rotation.x = Math.PI / 2; hub.position.copy(wheel.position); g.add(hub);
  const load = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 9), mat(B.load)); load.scale.set(1, 0.45, 0.75); load.position.set(0, 0.75, 0); load.visible = false; g.add(load);
  cartoon(g);
  g.userData.load = load;
  g.scale.setScalar(B.size);
  return g;
}
// share 0 (empty) to 1 (every pile in).
export function setBarrowLoad(barrow, share) {
  const l = barrow.userData.load, k = Math.max(0, Math.min(1, share));
  l.visible = k > 0;
  l.scale.set(0.5 + 0.5 * k, 0.2 + 0.3 * k, 0.4 + 0.4 * k);
  l.position.y = 0.6 + 0.2 * k;
}
// The straw bed in front of the stable's doorway: the dirty piles sit on it, and fresh straw is spread over it.
export function buildStrawBed() {
  const D = STABLE_VIS.bed, parts = [];
  parts.push(painted(new THREE.CylinderGeometry(1, 1, 0.06, 24).scale(D.w / 2, 1, D.d / 2).translate(0, 0.03, 0), D.edge));
  parts.push(painted(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 24).scale(D.w / 2, 1, D.d / 2).translate(0, 0.05, 0), D.straw));
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39, r = 0.3 + (i % 5) * 0.17;
    parts.push(painted(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4).rotateZ(Math.PI / 2).rotateY(a).translate(Math.cos(a) * r * D.w / 2.4, 0.1, Math.sin(a) * r * D.d / 2.4), D.edge));
  }
  const g = mergedMesh(parts);
  g.children[0].userData.noOutline = true;
  return g;
}

// ---------------------------------------------------------------- phase 4: the saddle stand --
// A wooden trestle (a beam on two A-shaped legs) with a plain saddle over its beam, lengthwise. userData.saddle =
// that saddle: hidden while the cat carries it and once the horse wears a saddle of its own.
export function buildSaddleStand() {
  const T = STABLE_VIS.stand, parts = [];
  parts.push(box(T.len, 0.16, 0.2, T.wood, 0, T.h, 0));                                              // the beam
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(painted(new THREE.BoxGeometry(0.11, T.h + 0.1, 0.11).rotateX(sz * Math.atan(T.spread / T.h)).translate(sx * (T.len / 2 - 0.12), T.h / 2, sz * T.spread / 2), T.dark));
  }
  for (const sx of [-1, 1]) parts.push(box(0.08, 0.08, T.spread + 0.1, T.dark, sx * (T.len / 2 - 0.12), 0.3, 0));   // a cross bar low on each pair of legs
  const g = mergedMesh(parts);
  const saddle = buildSaddle('plain');
  saddle.rotation.y = Math.PI / 2;                                                                     // along the beam
  saddle.scale.setScalar(T.saddle);
  saddle.position.y = T.h + 0.08 - 2.1 * T.saddle;                                                     // the inside of its top on the beam
  g.add(saddle);
  cartoon(g);
  g.userData.saddle = saddle;
  return g;
}


// ---------------------------------------------------------------- phase 4: the trail ride --
// The dirt path the horse is ridden along (islands/stable.js trail): a flat ribbon `width` wide on the grass, through
// the trail's points (ridesim.js trailPath, the curve the horse follows), with a darker edge. p: the layout entry.
export function buildTrail(p) {
  const V = STABLE_VIS.trail, pts = trailPath(p.points, V.step), g = new THREE.Group();
  const strip = (w, y, c) => {
    const pos = [], idx = [];
    pts.forEach((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1;
      const nx = -dz / d * w / 2, nz = dx / d * w / 2;
      pos.push(q.x - p.x + nx, y, q.z - p.z + nz, q.x - p.x - nx, y, q.z - p.z - nz);
      if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.userData.noOutline = true; m.userData.flat = true;
    return m;
  };
  g.add(strip(p.width + 0.4, V.lift, V.edge), strip(p.width, V.lift + 0.01, V.dirt));
  return g;
}
// One log across the trail: a barked round with light cut ends, along x (the layout's `a` turns it across the path).
// userData.bark = its own material, so the one a press would jump can glow (userData.glow: the colour).
export function buildTrailLog() {
  const L = STABLE_VIS.log, g = new THREE.Group();
  const barkMat = new THREE.MeshLambertMaterial({ color: L.bark });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(L.r, L.r * 1.05, L.len, 12), barkMat);
  body.rotation.z = Math.PI / 2; body.position.y = L.r; g.add(body);
  for (const s of [-1, 1]) {
    const end = new THREE.Mesh(new THREE.CircleGeometry(L.r * 0.92, 12), mat(L.end)); end.rotation.y = s * Math.PI / 2; end.position.set(s * (L.len / 2 + 0.005), L.r, 0); g.add(end);
    const ring = new THREE.Mesh(new THREE.RingGeometry(L.r * 0.4, L.r * 0.5, 12), mat(L.ring)); ring.rotation.y = s * Math.PI / 2; ring.position.set(s * (L.len / 2 + 0.01), L.r, 0); g.add(ring);
    end.userData.noOutline = true; ring.userData.noOutline = true;
  }
  cartoon(g);
  g.userData.bark = body.material;                     // the toon material cartoon() put on it (its emissive is what glows)
  g.userData.glow = new THREE.Color(L.glow);
  return g;
}
// An old log lying on the lawn (phase 8, slice 2): lies along x, turned by its layout `a`. Merged into one mesh (it is scenery).
export function buildOldLog() {
  const L = STABLE_VIS.oldLog, parts = [];
  const add = (geo, c) => parts.push(painted(geo, c));
  add(new THREE.CylinderGeometry(L.r, L.r * 1.08, L.len, 12).rotateZ(Math.PI / 2).translate(0, L.r, 0), L.bark);
  for (const sx of [-1, 1]) {
    add(new THREE.CircleGeometry(L.r * 0.92, 12).rotateY(sx * Math.PI / 2).translate(sx * (L.len / 2 + 0.005), L.r, 0), L.end);
    add(new THREE.RingGeometry(L.r * 0.35, L.r * 0.47, 12).rotateY(sx * Math.PI / 2).translate(sx * (L.len / 2 + 0.01), L.r, 0), L.ring);
  }
  add(new THREE.SphereGeometry(L.r * 1.03, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.32).scale(2.2, 1, 1).translate(-0.25, L.r, 0), L.moss);   // a cap of moss on its back
  add(new THREE.CylinderGeometry(L.stub * 0.7, L.stub, 0.38, 7).rotateX(0.5).rotateZ(-0.35).translate(0.75, L.r * 1.6, 0.12), L.bark);   // a stub of a branch
  add(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6).translate(-L.len / 2 + 0.25, 0.08, L.r + 0.18), L.dot);   // a little mushroom by one end
  add(new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(-L.len / 2 + 0.25, 0.15, L.r + 0.18), L.cap);
  return cartoon(mergedMesh(parts));
}
// A rosette (the prize for the first ride of a day): a ring of ribbon petals round a gold middle, two tails below.
// Faces +z. The stall board (slice 4) hangs them; the ride shows one over the horse.
export function buildRosette() { return cartoon(mergedMesh(rosetteParts())); }
// A rosette's parts, painted, scaled by k and moved to (x, y, z): the board merges all of its rosettes into one mesh.
function rosetteParts(x = 0, y = 0, z = 0, k = 1) {
  const R = STABLE_VIS.rosette, parts = [];
  for (let i = 0; i < R.petals; i++) {
    const a = i / R.petals * Math.PI * 2;
    parts.push(painted(new THREE.SphereGeometry(R.petal, 8, 6).scale(1.3, 1, 0.35).rotateZ(a).translate(Math.cos(a) * R.r, Math.sin(a) * R.r, 0), R.ribbon[i % 2]));
  }
  parts.push(painted(new THREE.CylinderGeometry(R.r * 0.62, R.r * 0.62, 0.12, 20).rotateX(Math.PI / 2).translate(0, 0, 0.04), R.centre));
  for (const s of [-1, 1]) parts.push(painted(new THREE.BoxGeometry(0.2, R.tail, 0.05).translate(0, -R.tail / 2, 0).rotateZ(s * 0.3).translate(s * 0.12, -R.r * 0.7, -0.03), R.ribbon[0]));
  return parts.map((g) => g.scale(k, k, k).translate(x, y, z));
}

// ---------------------------------------------------------------- phase 4: the stall board and the bunting --
// The stall board: a wooden board in a darker frame on two legs, facing +z, with a peg for each rosette.
// userData.slots: where each rosette hangs (on its front, top row first, left to right); userData.rosettes: the group
// setBoardRosettes fills (one merged mesh for all of them).
export function buildStallBoard() {
  const B = STABLE_VIS.board, parts = [], top = B.foot + B.h;
  parts.push(box(B.w, B.h, B.thick, B.wood, 0, B.foot + B.h / 2, 0));
  for (const s of [-1, 1]) {
    parts.push(box(B.frame, B.h + B.frame, B.thick + 0.06, B.frameWood, s * (B.w / 2 + B.frame / 2), B.foot + B.h / 2, 0));   // the frame's sides
    parts.push(box(B.legW, B.foot + 0.2, B.legW, B.frameWood, s * (B.w / 2 - 0.12), (B.foot + 0.2) / 2, -B.thick / 2 - B.legW / 2));   // a leg behind each side
  }
  for (const y of [B.foot - B.frame / 2, top + B.frame / 2]) parts.push(box(B.w + B.frame * 2, B.frame, B.thick + 0.06, B.frameWood, 0, y, 0));   // the frame's top and bottom
  const slots = [];
  for (let i = 0; i < B.cols * B.cols; i++) {
    const c = i % B.cols, r = Math.floor(i / B.cols);
    const x = (c - (B.cols - 1) / 2) * B.gapX, y = top - 0.42 - r * B.gapY;
    slots.push({ x, y, z: B.thick / 2 + 0.06 });
    parts.push(painted(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 6).rotateX(Math.PI / 2).translate(x, y + 0.12, B.thick / 2 + 0.05), B.peg));   // the peg it hangs from
  }
  const g = mergedMesh(parts);
  cartoon(g);
  const rosettes = new THREE.Group(); g.add(rosettes);
  g.userData.slots = slots; g.userData.rosettes = rosettes; g.userData.shown = 0;
  return g;
}
// Hang n rosettes on the board (n = how many to show: the save's count, at most the slots there are).
export function setBoardRosettes(board, n) {
  const { slots, rosettes } = board.userData, k = Math.max(0, Math.min(slots.length, n | 0));
  if (board.userData.shown === k && (k === 0 || rosettes.children.length)) return;
  for (const m of rosettes.children) m.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  rosettes.clear();
  board.userData.shown = k;
  if (!k) return;
  const parts = slots.slice(0, k).flatMap((p) => rosetteParts(p.x, p.y, p.z, STABLE_VIS.board.scale));
  rosettes.add(cartoon(mergedMesh(parts)));
}

// The bunting: a string of little flags sagging between points, in the colours of BUNTING id `colour` (in turn).
// p: the layout entry; p.runs = the fence's runs of posts (as the fence prop has them), p.barn = { x, z, w }: the
// stable's front (a string across it under the eaves, high over the doorway). One merged mesh.
export function buildBunting(p, colour) {
  const U = STABLE_VIS.bunting, cols = U[colour] || U.red, F = STABLE_VIS.fence, parts = [];
  let n = 0;
  const string = (a, b, sag, k = 1) => {               // a, b: { x, y, z }; flags every `gap` along (k: their size), hanging under the string
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), yaw = Math.atan2(dz, dx), steps = Math.max(2, Math.ceil(len / 0.25));
    const at = (t) => ({ x: a.x + dx * t, y: a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), z: a.z + dz * t });
    for (let i = 0; i < steps; i++) {
      const p0 = at(i / steps), p1 = at((i + 1) / steps), l = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z);
      const geo = new THREE.CylinderGeometry(U.stringR, U.stringR, l, 4);
      const dir = new THREE.Vector3(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z).normalize();
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
      parts.push(painted(geo.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2), U.string));
    }
    const flags = Math.max(1, Math.floor(len / (U.gap * k)));
    for (let i = 0; i < flags; i++) {
      const q = at((i + 0.5) / flags);
      const shape = new THREE.Shape([new THREE.Vector2(-U.flagW * k / 2, 0), new THREE.Vector2(U.flagW * k / 2, 0), new THREE.Vector2(0, -U.flagH * k)]);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: U.flagD, bevelEnabled: false }).translate(0, 0, -U.flagD / 2);
      parts.push(painted(geo.rotateY(-yaw).translate(q.x, q.y, q.z), cols[n++ % cols.length]));
    }
  };
  for (const run of p.runs) for (let i = 0; i < run.length - 1; i++) {
    const y = F.postH + 0.02;
    string({ x: run[i].x, y, z: run[i].z }, { x: run[i + 1].x, y, z: run[i + 1].z }, U.sag);
  }
  if (p.barn) string({ x: p.barn.x - p.barn.w / 2, y: U.barnY, z: p.barn.z + U.barnZ }, { x: p.barn.x + p.barn.w / 2, y: U.barnY, z: p.barn.z + U.barnZ }, U.barnSag, U.barnFlag);
  return cartoon(mergedMesh(parts));
}
