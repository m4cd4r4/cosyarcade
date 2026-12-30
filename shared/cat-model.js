// The family cats as sculpted models (2026-12-26): one soft skin over chest, belly and haunches, legs with a knee and toes,
// a head with cheeks, a muzzle and ears you can see into, eyes with lids that close, whiskers, and a tail that curls.
// Batman is small, sleek and black with a white bib, blaze and socks; Roxy is big and fluffy, a grey-brown tabby and white.
// cats.js buildCatRound(THREE, id) wraps this, so every 3D game wears it. Facing +z, about 1.9 units tall before the cat's size.
//
// userData: { cat, body, head, tail, legs, knees, tailBones, lids, sleep }
//   head/tail/legs: pivots, as before. knees: the lower legs. tailBones: the tail's joints, foot to tip.
//   lids: the eyelids; shut(g, k) closes them (0 open, 1 closed). sleep: set it to 1 and animateCat keeps them closed.
//   A THREE with a facet number (games/kart3d/kart-model.js coarse) gets a cheaper cat, its facets that many times bigger.
//   Meshes in the head tagged userData.part 'ear' | 'eye' may be posed on their own (games/kart3d/rig.js).
import { sculpt, shapeOf, rgb, mixed, step, wobble } from './sculpt.js';
import { buildEye, shutEyes, blinkAt } from './eyes.js';

export const POSE = {
  tail: [-0.95, 0.3, 0.42, 0.5, 0.2, -0.55],       // how each joint of the tail bends at rest
  knee: 0.75,                                       // how far a knee folds as the leg swings through
};

// Where each cat differs from the other.
const BUILD = {
  batman: { fluff: 0, tail: [0.098, 0.062], ear: 1, eye: ['#8a5a12', '#e8b93a', '#fbe58a'], lidEdge: '#7d7d92', soft: '#30303c', whisker: '#e9e9f0' },
  roxy: { fluff: 1, tail: [0.15, 0.105], ear: 0.94, eye: ['#7a4d14', '#c98f2e', '#f1d27a'], lidEdge: '#2e2924', soft: '#a99b88', whisker: '#ffffff' },
};
const HIPS = [[-0.24, 0.3], [0.24, 0.3], [-0.25, -0.34], [0.25, -0.34]], HIP_Y = 0.5, BONE = 0.185, JOINTS = 5;

// ---------------------------------------------------------------- the coats: a colour for every point of the skin
function coatOf(cat) {
  const C = cat.coat, B = BUILD[cat.id], main = rgb(C.main), white = rgb(C.white), soft = rgb(B.soft), dark = C.stripe ? rgb(C.stripe) : main, pink = rgb(C.nose), tabby = !!C.stripe;
  const over = (c, on, k) => (k <= 0 ? c : mixed(c, on, Math.min(1, k)));
  const fur = (x, y, z, ny) => mixed(main, soft, 0.28 + 0.2 * wobble(x * 0.7, y * 0.7, z * 0.7) + 0.16 * ny);      // lighter where the light has been at it
  // tabby bands: tapering to a point as they come down the side
  const band = (v, wide, edge = 0.16) => step(1 - wide - edge, 1 - wide + edge, Math.cos(v));
  return {
    body(x, y, z, nx, ny, nz) {
      const w = wobble(x, y, z) * 0.035, ax = Math.abs(x);
      let c = fur(x, y, z, ny);
      if (tabby) {
        const up = step(0.62, 0.98, y + w), v = (z + 0.05 - ax * 0.32 + w) * 25;
        c = over(c, dark, 0.92 * band(v, 0.24 * up + 0.05) * step(0.6, 0.72, y));
        c = over(c, dark, 0.85 * step(0.075, 0.04, ax + w) * step(0.9, 0.98, y) * step(0.34, 0.2, z));                 // the line along the back
        c = over(c, white, step(0.6, 0.53, y + w * 1.6 - z * 0.1));                                                    // white below, higher at the front
      } else c = over(c, white, step(0.44, 0.39, y + w) * step(0.26, 0.2, ax));
      const bib = (tabby ? 0.27 : 0.19) * step(0.4, 0.85, y) + (tabby ? 0.16 : 0.1);
      return over(c, white, step(bib + 0.03, bib - 0.03, ax + w) * step(0.3, 0.38, z + w) * step(1.4, 1.3, y));
    },
    head(x, y, z, nx, ny, nz) {
      const w = wobble(x * 1.3, y * 1.3, z * 1.3) * 0.022, ax = Math.abs(x);
      let c = fur(x, y, z, ny);
      if (tabby) {
        for (const [at, lean, wide] of [[0.085, 0.14, 0.024], [0.225, 0.3, 0.026]]) c = over(c, dark, 0.95 * step(wide + 0.018, wide - 0.012, Math.abs(ax - at - lean * Math.max(0, y - 0.3) + w)) * step(0.2, 0.27, y) * step(-0.34, -0.2, z));   // the M on the brow, running back between the ears
        for (const at of [-0.02, -0.14]) c = over(c, dark, 0.9 * step(0.036, 0.012, Math.abs(y - at + (ax - 0.4) * 0.35 + w)) * step(0.4, 0.46, ax) * step(0.42, 0.3, z) * step(-0.25, -0.12, z));   // two marks on each cheek
      }
      // the white: a blaze down the nose, wide over the muzzle and cheeks
      const m = tabby ? 0.43 : 0.31, low = step(0.02, -0.17, y), blaze = (tabby ? 0.075 : 0.05) * step(tabby ? 0.46 : 0.36, 0.05, y) + (m - 0.05) * low;
      c = over(c, white, step(blaze + 0.022, blaze - 0.02, ax + w) * step(0.12, 0.2, z) * step(0.008, 0.024, blaze));
      return c;
    },
    ear(x, y, z, nx, ny, nz) {
      const c = over(fur(x, y, z, ny), dark, tabby ? 0.5 * step(0.27, 0.36, y) : 0);
      return over(c, mixed(pink, main, 0.12), step(0.012, 0.0, Math.abs(x) - 0.135 + y * 0.4) * step(0.2, 0.45, nz) * step(-0.02, 0.02, y));
    },
    leg(front) {
      return (x, y, z, nx, ny) => {
        const w = wobble(x + (front ? 3 : 0), y, z) * 0.03, sock = tabby ? 0.14 : -0.17;
        let c = fur(x, y, z, ny);
        if (tabby) c = over(c, dark, 0.8 * band((y + w) * 34, 0.2) * step(-0.02, 0.03, y));
        c = over(c, white, step(sock + 0.02, sock - 0.02, y + w));
        return over(c, mixed(white, main, 0.45), y < -0.33 ? step(0.02, 0.008, Math.min(Math.abs(Math.abs(x) - 0.032), 1)) * step(0.13, 0.16, z) : 0);   // the lines between the toes
      };
    },
    tail(u) { // u: how far along the tail this point is, 0 to 1
      const c = fur(u, u * 3, 0, 0);
      return tabby ? over(over(c, dark, 0.95 * band(u * 27, 0.3)), dark, step(0.8, 0.86, u)) : c;
    },
  };
}

// ---------------------------------------------------------------- the lumps of clay
const both = (f) => [f(-1), f(1)];
const lumps = (B) => {
  const F = B.fluff;
  return {
    body: [
      { e: [0, 0.7, -0.02], r: [0.4 + F * 0.03, 0.345 + F * 0.02, 0.5] },
      { e: [0, 0.79, 0.24], r: [0.35 + F * 0.03, 0.36, 0.33], k: 0.16 },
      { e: [0, 0.75, -0.36], r: [0.385 + F * 0.03, 0.37, 0.33], k: 0.16 },
      ...both((s) => ({ e: [s * 0.23, 0.6, -0.36], r: [0.2, 0.29, 0.25], k: 0.12 })),
      ...both((s) => ({ e: [s * 0.21, 0.66, 0.3], r: [0.17, 0.26, 0.19], k: 0.12 })),
      { a: [0, 0.92, 0.26], b: [0, 1.3, 0.38], r: [0.3, 0.3], k: 0.14 },
      { e: [0, 0.82, 0.47], r: [0.2 + F * 0.05, 0.27, 0.13 + F * 0.05], k: 0.14 },                              // the chest
      ...(F ? both((s) => ({ a: [s * 0.12, 0.78, 0.56], b: [s * 0.05, 0.58, 0.6], r: [0.1, 0.03], k: 0.08 })) : []),   // its ruff
    ],
    head: [
      { e: [0, 0.05, -0.03], r: [0.6, 0.5, 0.53] },
      ...both((s) => ({ e: [s * 0.3, -0.15, 0.12], r: [0.29, 0.26, 0.31], k: 0.16 })),
      { e: [0, 0.24, 0.24], r: [0.36, 0.24, 0.24], k: 0.14 },
      { a: [0, 0.14, 0.42], b: [0, -0.06, 0.53], r: [0.12, 0.085], k: 0.14 },
      ...both((s) => ({ e: [s * 0.095, -0.19, 0.5], r: [0.135, 0.105, 0.125], k: 0.06 })),
      { e: [0, -0.3, 0.42], r: [0.13, 0.085, 0.11], k: 0.07 },
      ...both((s) => ({ e: [s * 0.255, 0.05, 0.62], r: [0.15, 0.17, 0.13], k: 0.09, cut: true })),              // a hollow for each eye
      ...(F ? both((s) => ({ a: [s * 0.46, -0.1, 0.04], b: [s * 0.655, -0.22, -0.02], r: [0.15, 0.045], k: 0.14 })) : []),   // her cheek fur
      ...(F ? both((s) => ({ a: [s * 0.42, -0.22, 0.08], b: [s * 0.54, -0.36, 0.03], r: [0.13, 0.045], k: 0.12 })) : []),
    ],
    ear: [
      { a: [0, -0.06, 0], b: [0, 0.29, -0.02], r: [0.25, 0.05], k: 0.05 },
      { a: [0, -0.04, 0.23], b: [0, 0.23, 0.09], r: [0.18, 0.03], k: 0.07, cut: true },
    ],
    upper: (front) => (front
      ? [{ a: [0, 0.02, 0], b: [0, -0.18, 0], r: [0.155, 0.112] }]
      : [{ a: [0, 0.05, -0.02], b: [0, -0.18, 0.02], r: [0.18, 0.112] }]),
    // from the hip, so a coat's sock runs over the knee without a break; the knee's own pivot is taken off after
    lower: (front) => [
      { a: [0, front ? -0.19 : -0.19, front ? 0 : 0.02], b: [0, -0.37, 0.01], r: [0.125, 0.108 + F * 0.01] },
      { e: [0, -0.405, 0.065], r: [0.142, 0.095, 0.175], k: 0.06 },
      ...[-1, 0, 1].map((s) => ({ e: [s * 0.068, -0.43, 0.185 - Math.abs(s) * 0.02], r: [0.047, 0.055, 0.055], k: 0.025 })),
    ],
  };
};

// ---------------------------------------------------------------- how the hair lies (fur.js): [comb x, y, z, length]
// Short on the face, the ears and the paws; long on the cheeks, the chest and the tail. The comb runs back from the nose, down the legs.
const HAIR = {
  body: (x, y, z) => { const chest = step(0.3, 0.45, z) * step(0.5, 0.7, y); return [0, -0.5 - 0.5 * chest, -0.85 * (1 - chest), 0.9 + 0.35 * chest - 0.3 * step(0.62, 0.45, y)]; },
  head: (x, y, z) => {
    const dx = x, dy = y + 0.08, dz = z - 0.62, d = Math.hypot(dx, dy, dz) || 1, eye = Math.hypot(Math.abs(x) - 0.25, y - 0.055, z - 0.45), cheek = step(0.34, 0.5, Math.abs(x)) * step(0.06, -0.1, y);
    return [dx / d, dy / d - 0.25, dz / d, (0.05 + 0.7 * step(0.2, 0.72, d) + 0.5 * cheek) * (0.25 + 0.75 * step(0.24, 0.4, eye))];
  },
  ear: (x, y, z, nx, ny, nz) => [0, 1, 0, nz > 0.3 ? 0.4 : 0.32],
  upper: () => [0, -1, -0.2, 0.75],
  lower: (x, y) => [0, -1, 0, 0.18 + 0.5 * step(-0.12, 0.1, y)],
  tail: () => [0, 1, 0, 1.15],
};
const HAIR_LONG = { batman: 0.075, roxy: 0.15 };

// ---------------------------------------------------------------- made once for each cat, shared by every copy of it
const made = new Map();
function partsOf(THREE, cat) {
  const facet = THREE.facet || 1, key = cat.id + facet;
  if (made.has(key)) return made.get(key);
  const B = BUILD[cat.id], C = coatOf(cat), L = lumps(B), shape = (l, cell, paint, sharp = 2) => shapeOf(THREE, sculpt(l, { cell: cell * facet, paint, sharp: facet > 1.5 ? 1 : sharp }));
  const [r0, r1] = B.tail, thick = (u) => r0 + (r1 - r0) * u + (B.fluff ? Math.sin(u * Math.PI) * 0.028 : 0);
  const G = {
    body: shape(L.body, 0.066, C.body), head: shape(L.head, 0.053, C.head), ear: shape(L.ear, 0.042, C.ear),
    upper: [true, false].map((f) => shape(L.upper(f), 0.066, C.leg(f), 1)),
    lower: [true, false].map((f) => { const g = shape(L.lower(f), 0.043, C.leg(f), 1); g.translate(0, 0.19, f ? 0 : -0.02); return g; }),
    tail: Array.from({ length: JOINTS }, (_, i) => shape([{ a: [0, 0, 0], b: [0, BONE, 0], r: [thick(i / JOINTS), thick((i + 1) / JOINTS) * (i === JOINTS - 1 ? 0.8 : 1)] }], 0.058, (x, y) => C.tail((i + Math.max(0, Math.min(1, y / BONE))) / JOINTS))),
    nose: shapeOf(THREE, sculpt([{ a: [-0.03, 0.012, 0], b: [0.03, 0.012, 0], r: [0.028, 0.028] }, { a: [0, 0, 0], b: [0, -0.03, 0.004], r: [0.03, 0.014], k: 0.03 }], { cell: 0.014 * facet })),
    mouth: [-1, 1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [s * 0.004, -0.04, 0.006], [s * 0.045, -0.078, 0.012], [s * 0.1, -0.07, 0.006], [s * 0.145, -0.028, -0.004]].map((p) => new THREE.Vector3(...p))), 10, 0.0095, 5)),
    whisker: new THREE.ConeGeometry(0.0085, 0.42, 4).translate(0, 0.21, 0),
  };
  for (const part of Object.keys(HAIR)) for (const g of [G[part]].flat()) g.userData.hair = HAIR[part];
  made.set(key, G);
  return G;
}

// One cat. cat: an entry of cats.js CATS.
export function modelCat(THREE, cat) {
  const B = BUILD[cat.id], C = cat.coat, G = partsOf(THREE, cat), mats = {};
  const coat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }); coat.name = 'cat-coat';
  const plain = (hex) => mats[hex] || (mats[hex] = new THREE.MeshLambertMaterial({ color: new THREE.Color(hex) }));
  const g = new THREE.Group(); g.name = 'cat-round-' + cat.id;
  const put = (parent, geo, mat, x = 0, y = 0, z = 0, tag) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !tag; if (tag) m.userData[tag] = true; parent.add(m); return m; };
  const pivot = (parent, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const body = pivot(g, 0, 0, 0); put(body, G.body, coat);

  const legs = [], knees = [];
  HIPS.forEach(([x, z], i) => {
    const hip = pivot(body, x, HIP_Y, z), k = i < 2 ? 0 : 1;
    put(hip, G.upper[k], coat);
    const knee = pivot(hip, 0, -0.19, k ? 0.02 : 0); put(knee, G.lower[k], coat);
    legs.push(hip); knees.push(knee);
  });

  const tail = pivot(body, 0, 0.88, -0.6), tailBones = [];
  let at = tail;
  G.tail.forEach((geo, i) => { at = pivot(at, 0, i ? BONE : 0, 0); at.rotation.x = POSE.tail[i]; put(at, geo, coat); tailBones.push(at); });

  const head = pivot(body, 0, 1.42, 0.42); put(head, G.head, coat);
  const lids = [], name = (m, part) => { m.userData.part = part; return m; };
  for (const s of [-1, 1]) {
    const ear = name(put(head, G.ear, coat, s * 0.35, 0.4, -0.04), 'ear');
    ear.rotation.set(-0.06, s * 0.24, -s * 0.3); ear.scale.set(B.ear, B.ear, 0.8);
    const E = buildEye(THREE, { key: cat.id, s, rings: [[0.2, '#0d0d12'], [0.375, B.eye[0], B.eye[2]], [0.41, '#1a1410'], [0.52, '#fbfaf5']], lid: C.main, lash: B.lidEdge, plain, painted: coat }), eye = name(E.eye, 'eye');
    eye.position.set(s * 0.25, 0.055, 0.41); eye.rotation.y = s * 0.26; eye.scale.set(0.3, 0.34, E.deep = 0.26); head.add(eye); lids.push(E);
    for (const [y, turn, tip] of [[-0.14, 0.12, 0.05], [-0.185, 0, -0.02], [-0.23, -0.14, -0.08]]) {
      const w = put(head, G.whisker, plain(B.whisker), s * 0.17, y, 0.55, 'noOutline'); w.rotation.set(0, s * 0.42 + s * tip, -s * (Math.PI / 2 - turn)); w.rotation.order = 'YXZ';
    }
  }
  put(head, G.nose, plain(C.nose), 0, -0.085, 0.622, 'noOutline');
  for (const m of G.mouth) put(head, m, plain('#5b3a3a'), 0, -0.125, 0.615, 'noOutline');

  g.scale.setScalar(cat.size);
  g.userData = { cat: cat.id, body, head, tail, legs, knees, tailBones, lids, sleep: 0, hair: HAIR_LONG[cat.id] || 0.08 };
  shut(g, 0);
  return g;
}

// The eyelids: 0 open, 1 closed.
export const shut = (g, k) => { if (g.userData.lids) shutEyes(g.userData.lids, k); };

// Walk cycle and idle. phase: stride angle (radians); moving: 0..1; t: seconds.
export function animateCat(g, t, phase = 0, moving = 0) {
  const u = g.userData, swing = Math.sin(phase) * 0.7 * moving, fold = (p) => Math.max(0, Math.cos(p)) * POSE.knee * moving;
  // diagonal pairs move together, as a real cat walks; a knee folds while its paw is in the air
  u.legs[0].rotation.x = swing; u.legs[3].rotation.x = swing;
  u.legs[1].rotation.x = -swing; u.legs[2].rotation.x = -swing;
  if (u.knees) { const a = fold(phase + Math.PI), b = fold(phase); u.knees[0].rotation.x = a; u.knees[3].rotation.x = a; u.knees[1].rotation.x = b; u.knees[2].rotation.x = b; }
  u.head.rotation.z = Math.sin(t * 1.6) * 0.06 * (1 - moving);
  u.head.rotation.x = Math.sin(phase * 2) * 0.05 * moving;
  u.tail.rotation.z = Math.sin(t * (moving ? 7 : 2.5)) * (moving ? 0.2 : 0.1);
  u.tail.rotation.x = -0.15 * moving;
  if (u.tailBones) u.tailBones.forEach((b, i) => { b.rotation.z = Math.sin(t * (moving ? 7 : 2.5) - i * 0.7) * 0.1 * (i > 0); });   // the swish runs down to the tip
  if (u.lids) shutEyes(u.lids, blinkAt(t, u.sleep));
}
