// The horse as a sculpted model (2026-12-26): chest, belly and quarters in one skin, legs that fold at the knee and the hock
// above feathered hooves, a long head with a jaw and soft nose, eyes with lids, and a mane and tail in locks.
// horse.js buildHorseRound(coat) wraps this. Facing +z, about 3.5 units tall at the ears before HORSE_VIS.scale.
// The barrel keeps the old one's size (careui.js barrel, buildSaddle): the saddle, the dust and the soap sit on it.
//
// userData: { body, neck, head, tail, legs, ears, headRest } as before, and knees (lower legs), tailEnd, lids, sleep (0..1),
// wash (how far its colours run in watercolour, shared/watercolour.js).
import * as THREE from '../../vendor/three.module.js';
import { sculpt, skin, takeSkin, shapeOf, rgb, mixed, step, wobble } from '../../shared/sculpt.js';
import { buildEye, shutEyes } from '../../shared/eyes.js';

const HIP_Y = 1.1, FORE = { x: 0.33, z: 0.58, knee: [0, -0.4, 0.02] }, HIND = { x: 0.33, z: -0.66, knee: [0, -0.4, -0.1] };
const LEGS = [[-1, FORE], [1, FORE], [-1, HIND], [1, HIND]];
const both = (f) => [f(-1), f(1)];

// ---------------------------------------------------------------- the coat: a colour for every point of the skin
function coatOf(id, C) {
  const hex = (n) => rgb(n), main = hex(C.main), mane = hex(C.mane), muzzle = hex(C.muzzle), sock = hex(C.sock), hoof = hex(C.hoof), patch = C.patch ? hex(C.patch) : null, white = rgb(0xffffff);
  const over = (c, on, k) => (k <= 0 ? c : mixed(c, on, Math.min(1, k)));
  const light = id === 'black' ? mixed(main, white, 0.1) : main.map((c) => Math.min(1, c * 1.3)), deep = mixed(main, [0, 0, 0], 0.22);
  const spots = (x, y, z) => { // a pinto's big patches, a grey's dapples
    if (!patch) return 0;
    if (id === 'grey') { const d = Math.sin(x * 15 + z * 4) * Math.sin(y * 15 + x * 3) * Math.sin(z * 15 - y * 5); return 0.75 * step(0.05, 0.4, Math.abs(d)) * step(1.15, 1.5, y); }
    return step(-0.02, 0.05, Math.sin(x * 2.1 + 0.6) + Math.sin(z * 3.1 + x * 1.3 + 0.4) + Math.sin(y * 2.9 - z * 1.7) - 0.45 + wobble(x, y, z) * 0.22);
  };
  const hide = (x, y, z, ny) => over(mixed(deep, light, 0.42 + 0.26 * ny + 0.14 * wobble(x * 0.5, y * 0.5, z * 0.5)), patch || main, spots(x, y, z));
  const strand = (v, k) => { const g = 0.72 + 0.62 * (0.5 + 0.5 * Math.sin(v * 38 + k)); return mane.map((m) => Math.min(1, m * g)); };
  return {
    body: (x, y, z, nx, ny) => hide(x, y, z, ny),
    neck: (x, y, z, nx, ny) => hide(x, y + 1.7, z + 0.6, ny),
    head(x, y, z, nx, ny, nz) {
      let c = patch && id !== 'grey' ? over(main, patch, step(0.02, 0.08, x + wobble(x, y, z) * 0.06) * step(0.42, 0.34, z)) : hide(x, y + 2.8, z, ny);
      c = over(c, white, step(0.1, 0.075, Math.abs(x) + wobble(x, y, z) * 0.02 - 0.03 * step(0.1, 0.34, y)) * step(0.24, 0.3, z) * step(-0.12, 0.0, y - 0.05 + z * 0.1) * step(0.0, 0.3, ny + 0.2) * 1);   // the blaze
      c = over(c, muzzle, step(0.5, 0.66, z - y * 0.22 + wobble(x, y, z) * 0.03));
      return over(c, mixed(muzzle, [0, 0, 0], 0.72), step(0.052, 0.03, Math.hypot(Math.abs(x) - 0.108, (y + 0.13) * 0.9, (z - 0.855) * 0.6)));   // inside the nostrils
    },
    ear: (x, y, z, nx, ny, nz) => over(hide(x, y + 3, z, ny), mixed(muzzle, rgb(0xe8a0a0), 0.45), step(0.25, 0.5, nz) * step(0.075, 0.05, Math.abs(x) + y * 0.12) * step(0.0, 0.04, y)),
    leg: (hx, hz) => (x, y, z, nx, ny) => { // from the hip, at (hx, hz) in the body, so a patch runs on down the leg: the hoof is the last 0.2
      const w = wobble(x, y, z) * 0.03;
      let c = over(hide(x + hx, y + HIP_Y, z + hz, ny), deep, patch ? 0 : 0.35 * step(-0.2, -0.45, y));
      c = over(c, sock, step(id === 'bay' ? -0.38 : -0.6, id === 'bay' ? -0.46 : -0.64, y + w));
      return over(c, over(hoof, white, 0.12 * step(-1.0, -0.92, y)), step(-0.905, -0.925, y));
    },
    mane: (x, y, z) => strand(x * 0.7 + z * 0.8 - y * 0.25, 0),
    tail: (x, y, z) => strand(x + z * 0.4, 1),
  };
}

// ---------------------------------------------------------------- the lumps of clay
// a lock of hair along points, fat in the middle and ending in a point
const lock = (pts, w, k = 0.035) => pts.slice(1).map((p, i) => ({ a: pts[i], b: p, r: [w * [0.75, 1, 0.8][Math.min(i, 2)], w * (i === pts.length - 2 ? 0.22 : [1, 0.8, 0.6][Math.min(i, 2)])], k: i ? 0.05 : k }));
const L = {
  body: [
    { e: [0, 1.48, 0], r: [0.63, 0.55, 0.78] },
    { e: [0, 1.46, 0.5], r: [0.5, 0.5, 0.44], k: 0.24 },
    { e: [0, 1.55, -0.56], r: [0.55, 0.5, 0.45], k: 0.24 },
    { e: [0, 1.93, 0.46], r: [0.17, 0.13, 0.28], k: 0.24 },                                  // the withers
    ...both((s) => ({ e: [s * 0.29, 1.26, -0.64], r: [0.27, 0.46, 0.34], k: 0.2 })),         // the quarters
    ...both((s) => ({ e: [s * 0.29, 1.26, 0.58], r: [0.225, 0.46, 0.27], k: 0.2 })),          // the shoulders
    ...both((s) => ({ e: [s * 0.15, 1.27, 0.84], r: [0.2, 0.22, 0.15], k: 0.12 })),           // the chest
    { a: [0, 1.66, 0.56], b: [0, 1.95, 0.8], r: [0.39, 0.31], k: 0.2 },                       // the foot of the neck
  ],
  neck: [
    { a: [0, -0.08, -0.02], b: [0, 0.88, 0.04], r: [0.36, 0.235] },
    { a: [0, 0.05, -0.24], b: [0, 0.9, -0.13], r: [0.15, 0.13], k: 0.18 },                    // the crest
  ],
  head: [
    { e: [0, 0.05, -0.02], r: [0.31, 0.3, 0.33] },
    ...both((s) => ({ e: [s * 0.13, -0.11, 0.06], r: [0.17, 0.25, 0.28], k: 0.12 })),         // the jaw
    { a: [0, 0.08, 0.16], b: [0, -0.12, 0.64], r: [0.245, 0.175], k: 0.16 },                   // the long nose
    { e: [0, -0.17, 0.71], r: [0.192, 0.165, 0.17], k: 0.12 },
    ...both((s) => ({ e: [s * 0.095, -0.12, 0.8], r: [0.09, 0.085, 0.08], k: 0.07 })),
    { e: [0, -0.31, 0.65], r: [0.125, 0.075, 0.12], k: 0.05 },                                // the lower lip
    ...both((s) => ({ e: [s * 0.27, 0.16, 0.18], r: [0.09, 0.07, 0.12], k: 0.1 })),           // over the eyes
    ...both((s) => ({ e: [s * 0.36, 0.05, 0.22], r: [0.085, 0.12, 0.12], k: 0.08, cut: true })),
    ...both((s) => ({ e: [s * 0.115, -0.13, 0.885], r: [0.028, 0.038, 0.04], k: 0.03, cut: true })),
  ],
  ear: [
    { a: [0, 0, 0], b: [0, 0.17, 0.005], r: [0.085, 0.1] }, { a: [0, 0.17, 0.005], b: [0, 0.4, 0.03], r: [0.1, 0.025], k: 0.05 },
    { a: [0, 0.05, 0.12], b: [0, 0.27, 0.115], r: [0.07, 0.05], k: 0.04, cut: true },
  ],
  upper: (front) => (front
    ? [{ a: [0, 0.05, 0], b: [0, -0.36, 0.02], r: [0.2, 0.138] }]
    : [{ a: [0, 0.08, 0.02], b: [0, -0.12, 0.08], r: [0.25, 0.205] }, { a: [0, -0.1, 0.07], b: [0, -0.36, -0.08], r: [0.2, 0.135], k: 0.16 }]),
  lower: (front) => {
    const z = front ? 0.02 : -0.1, f = front ? 0.02 : -0.04;
    return [
      { e: [0, -0.41, z + (front ? 0.02 : -0.01)], r: [0.145, 0.15, 0.15] },                  // the knee, or the hock
      { a: [0, -0.42, z], b: [0, -0.76, f], r: [0.122, 0.108], k: 0.1 },
      { e: [0, -0.79, f], r: [0.14, 0.11, 0.14], k: 0.09 },                                   // the fetlock
      ...[-0.9, 0, 0.9].map((a) => ({ a: [Math.sin(a) * 0.09, -0.78, f - 0.07 * Math.cos(a)], b: [Math.sin(a) * 0.15, -0.95, f - 0.17 * Math.cos(a)], r: [0.075, 0.022], k: 0.04 })),   // its feather
      { a: [0, -0.8, f], b: [0, -0.9, f + 0.05], r: [0.12, 0.135], k: 0.05 },
      { a: [0, -0.96, f + 0.055], b: [0, -1.005, f + 0.075], r: [0.15, 0.115], k: 0.035 },    // the hoof
    ];
  },
  // the mane: a crest from the ears to the withers, long locks down its left side and shorter ones down its right; in the neck's space
  mane: [
    { a: [0, -0.12, -0.36], b: [0, 0.5, -0.35], r: [0.085, 0.11] }, { a: [0, 0.5, -0.35], b: [0, 1.06, -0.2], r: [0.11, 0.12], k: 0.05 },
    ...[-0.04, 0.12, 0.28, 0.44, 0.6, 0.76, 0.92].flatMap((y, i) => lock([[0.03, y + 0.07, -0.37 + Math.max(0, y - 0.4) * 0.26], [0.22 - y * 0.03, y - 0.01, -0.31 + y * 0.1], [0.37 - y * 0.09, y - 0.17, -0.22 + y * 0.09], [0.375 - y * 0.09, y - 0.4 - (i % 2) * 0.07, -0.1 + y * 0.05 + (i % 2) * 0.05]], 0.115)),
    ...[0.0, 0.2, 0.4, 0.6, 0.8, 0.97].flatMap((y, i) => lock([[-0.03, y + 0.07, -0.37 + Math.max(0, y - 0.4) * 0.26], [-0.22 + y * 0.03, y, -0.31 + y * 0.1], [-0.37 + y * 0.09, y - 0.14, -0.23 + y * 0.09], [-0.385 + y * 0.09, y - 0.3 - (i % 2) * 0.06, -0.14 + y * 0.06]], 0.115)),
  ],
  forelock: [
    ...lock([[0, 0.36, -0.12], [0.03, 0.38, 0.08], [0.07, 0.29, 0.26], [0.05, 0.13, 0.36]], 0.1), ...lock([[-0.02, 0.37, -0.1], [-0.08, 0.36, 0.08], [-0.13, 0.26, 0.23], [-0.1, 0.14, 0.32]], 0.085), ...lock([[0.04, 0.36, -0.1], [0.13, 0.34, 0.07], [0.18, 0.24, 0.2]], 0.075),
  ],
  tail: [
    { a: [0, 0.02, 0.06], b: [0, 0.0, -0.17], r: [0.1, 0.115] },
    ...[[0, 0, 0], [-0.09, 0.02, 1], [0.09, 0.02, 2], [-0.05, -0.07, 3], [0.06, -0.08, 4]].flatMap(([x, z, i]) => lock([[x * 0.4, 0, -0.14], [x * 1.1, -0.26, -0.29 + z], [x * 1.5, -0.68, -0.33 + z], [x * 1.1, -1.1 - (i % 3) * 0.08, -0.24 + z]], 0.125, 0.04)),
  ],
};

const UPPER = [true, false].map(L.upper), LOWER = [true, false].map(L.lower);      // fore, hind

// ---------------------------------------------------------------- made once for each coat
const shapes = new Map();
// The slow part, the bare skins, is the same under every coat: a worker makes them (horseSkins) and the game takes them in
// (takeHorse(get), get(key) being what was sent), so the first horse does not stop the boat. Not sent: made on the spot.
const CELL = { body: 0.085, neck: 0.075, head: 0.052, ear: 0.036, upper: 0.075, lower: 0.052, mane: 0.05, forelock: 0.045, tail: 0.055 };
const SKINS = [...['body', 'neck', 'head', 'ear', 'mane', 'forelock', 'tail'].map((n) => ['horse-' + n, L[n], CELL[n]]), ...UPPER.map((l, i) => ['horse-upper' + i, l, CELL.upper]), ...LOWER.map((l, i) => ['horse-lower' + i, l, CELL.lower])];
export const horseSkins = () => SKINS.map(([key, l, cell]) => [key, skin(l, cell)]);
export function takeHorse(get) { for (const [key, l, cell] of SKINS) { const S = get(key); if (S) takeSkin(l, cell, S); } }
function partsOf(id, C) {
  if (shapes.has(id)) return shapes.get(id);
  const P = coatOf(id, C), shape = (l, cell, paint, sharp = 1) => shapeOf(THREE, sculpt(l, { cell, paint, sharp }));
  const G = {
    body: shape(L.body, CELL.body, P.body, C.patch ? 2 : 1), neck: shape(L.neck, CELL.neck, P.neck, C.patch ? 2 : 1), head: shape(L.head, CELL.head, P.head, 2), ear: shape(L.ear, CELL.ear, P.ear),
    upper: LEGS.map(([s, B]) => shape(UPPER[B === FORE ? 0 : 1], CELL.upper, P.leg(s * B.x, B.z), C.patch ? 2 : 1)),
    lower: [FORE, HIND].map((B, i) => shape(LOWER[i], CELL.lower, P.leg(B.x, B.z), 2).translate(...B.knee.map((v) => -v))),
    mane: shape(L.mane, CELL.mane, P.mane, 0), forelock: shape(L.forelock, CELL.forelock, P.mane, 0), tail: shape(L.tail, CELL.tail, P.tail, 0),
    smile: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.17, -0.19, 0.66], [-0.13, -0.245, 0.78], [0, -0.258, 0.845], [0.13, -0.245, 0.78], [0.17, -0.19, 0.66]].map((p) => new THREE.Vector3(...p))), 16, 0.011, 5),
  };
  shapes.set(id, G);
  return G;
}

export function modelHorse(id, V) {
  const C = V.coats[id], G = partsOf(id, C), mats = {}, hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const coat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }); coat.name = 'horse-coat';
  const plain = (c) => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: new THREE.Color(c) }));
  const g = new THREE.Group(); g.name = 'horse-round';
  const put = (parent, geo, mat = coat, tag) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !tag; if (tag) m.userData[tag] = true; parent.add(m); return m; };
  const pivot = (parent, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const body = pivot(g, 0, 0, 0); put(body, G.body);
  const legs = [], knees = [];
  LEGS.forEach(([s, B], i) => {
    const hip = pivot(body, s * B.x, HIP_Y, B.z), knee = pivot(hip, ...B.knee); put(hip, G.upper[i]); put(knee, G.lower[i >> 1]); legs.push(hip); knees.push(knee);
  });
  const tail = pivot(body, 0, 1.78, -0.9); put(tail, G.tail);
  // neck and head on one pivot at the shoulders, so the head can drop to eat and reach to nuzzle
  const neck = pivot(body, 0, 1.72, 0.66); put(neck, G.neck); put(neck, G.mane);
  const head = pivot(neck, 0, 1.0, 0.1); head.rotation.x = 0.35; put(head, G.head); put(head, G.forelock);
  put(head, G.smile, plain(hex(C.hoof)), 'noOutline');
  const ears = [], lids = [], lid = '#' + new THREE.Color(id === 'pinto' ? C.patch : C.main).getHexString();
  for (const s of [-1, 1]) {
    const ear = pivot(head, s * 0.17, 0.27, -0.1); ear.rotation.z = -s * 0.22; ears.push(ear);
    const e = put(ear, G.ear); e.rotation.y = s * 0.35;
    const E = buildEye(THREE, { key: 'horse', s, rings: [[0.23, '#0d0a0c'], [0.42, '#3a2010', '#7a4c26'], [0.47, '#1a100a'], [0.54, '#efe6da']], lid, lash: id === 'black' ? '#77778a' : '#2a1a12', plain, painted: coat, soft: 0.1 });
    E.eye.position.set(s * 0.268, 0.05, 0.19); E.eye.rotation.y = s * 0.98; E.eye.scale.set(0.24, 0.27, E.deep = 0.17); head.add(E.eye); lids.push(E);
  }
  g.scale.setScalar(V.scale);
  g.userData = { body, neck, head, tail, legs, knees, ears, lids, sleep: 0, headRest: head.rotation.x, wash: 0.12 };
  shutEyes(lids, 0);
  return g;
}
