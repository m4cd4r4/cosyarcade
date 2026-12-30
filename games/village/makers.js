// The Makers, drawn in code (docs/village/STORY-PLAN.md, "The cast"). First: the Queen of Feltland, a sheep whose wool is the felt.
// Facing +z, feet at y 0. Puffy she is about 2.3 tall to the points of her crown (the cat is 1.9); her wool all given away, about 1.5.
//
// buildQueen(): a Group. userData: { size, fleece, head, legs, ears, lids, crown, tail, sleep (0..1), puff (what puffQueen last set), hat }
// puffQueen(g, k): 0 all her wool given away, 1 puffy. The crown never changes size, so it slides down over one eye. Never bald.
// animateQueen(g, t, phase, walk): breath, blink, ears, steps; under half puffed she shivers.
// wearHat(g, hat or null): a hat on her head; the crown waits on her back until it comes off.
// buildFeltHat(hex, r), buildBucket(), buildCake(): things to wear, the middle of the brim at the origin, for a head about r across.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { sculpt, shapeOf, field, rgb, mixed, step, wobble } from '../../shared/sculpt.js';
import { buildEye, shutEyes, blinkAt } from '../../shared/eyes.js';

export const QUEEN = {
  wool: '#fff3dc', crease: '#d8b48c', curl: '#e3c39c', face: '#5a4664', faceLight: '#7a6286', blush: '#c9718c', ear: '#d98ba0', hoof: '#33283c', gold: '#ffc93c', gem: ['#e2557a', '#3fb3a8', '#5b8fe0'],
  size: [0.66, 1], fleece: [0.76, 1.12], head: [1.14, 1],   // small to puffy: all of her, her wool on top of that, her head
  mid: [0, 1.08, -0.12], headAt: [0, 1.5, 0.66], hip: { x: 0.27, y: 0.62, z: [0.26, -0.5] },
  crownAt: { high: [0, 0.39, -0.02, 0], low: [0.05, 0.11, 0.05, -0.42] },   // x, y, z on her head and its lean
  lazy: 0.1, shiver: { under: 0.5, by: 0.012, hz: 9 },
};
const both = (f) => [f(-1), f(1)], ease = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- the wool: an egg covered in curls, each a lump melted into the rest
const CORE = [0.55, 0.5, 0.68];
const CURLS = (() => {
  const out = [], n = 62;
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y), d = [Math.cos(a) * k, y, Math.sin(a) * k];
    if (d[1] < -0.86) continue;                                                // flat underneath, where her legs are
    out.push({ d, at: d.map((v, j) => v * CORE[j]), r: 0.165 + 0.03 * Math.sin(i * 2.1) });
  }
  return out;
})();
const TUFTS = [[0, 0.3, 0.12, 0.13], [-0.14, 0.27, 0.06, 0.12], [0.14, 0.27, 0.06, 0.12], [0, 0.33, -0.04, 0.15], [-0.17, 0.2, -0.1, 0.14], [0.17, 0.2, -0.1, 0.14], [0, 0.18, -0.18, 0.17], [-0.1, 0.05, -0.23, 0.14], [0.1, 0.05, -0.23, 0.14]].map(([x, y, z, r]) => ({ d: [x, y - 0.05, z], at: [x, y, z], r }));
const BOB = Array.from({ length: 22 }, (_, i) => { const y = 1 - ((i + 0.5) / 22) * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y), d = [Math.cos(a) * k, y, Math.sin(a) * k]; return { d, at: d.map((v) => v * 0.07), r: 0.036 }; });
const TAIL = [[0, 0, 0, 0.15], [-0.08, 0.05, -0.08, 0.1], [0.08, 0.04, -0.08, 0.1], [0, -0.07, -0.1, 0.1]].map(([x, y, z, r]) => ({ d: [x, y, z - 0.05], at: [x, y, z], r }));
const curl = (c, k = Math.min(0.045, c.r * 0.3)) => ({ e: c.at, r: [c.r, c.r, c.r], k });

// light on top of each curl, darker in the creases between them
function woolPaint(curls) {
  const wool = rgb(QUEEN.wool), crease = rgb(QUEEN.crease);
  return (x, y, z, nx, ny) => {
    let out = 0; for (const c of curls) { const l = Math.hypot(...c.d) || 1, u = ((x - c.at[0]) * c.d[0] + (y - c.at[1]) * c.d[1] + (z - c.at[2]) * c.d[2]) / l / c.r; if (Math.hypot(x - c.at[0], y - c.at[1], z - c.at[2]) < c.r * 1.12 && u > out) out = u; }
    return mixed(crease, wool, Math.min(1, 0.25 + 0.75 * step(0.3, 0.8, out)) * (0.86 + 0.14 * ny));
  };
}
// a curl of thread wound over the top of a lump
function whorl(c, i) {
  const n = new THREE.Vector3(...c.d).normalize(), u = new THREE.Vector3(0, 1, 0).cross(n); if (u.lengthSq() < 0.01) u.set(1, 0, 0); u.normalize();
  const v = n.clone().cross(u), pts = [], turn = i * 1.7, way = i % 2 ? 1 : -1, R = c.r + 0.004;
  for (let j = 0; j <= 11; j++) { const k = j / 11, a = turn + way * k * 8.6, th = 0.1 + 0.62 * k; pts.push(new THREE.Vector3(...c.at).addScaledVector(n, R * Math.cos(th)).addScaledVector(u, R * Math.sin(th) * Math.cos(a)).addScaledVector(v, R * Math.sin(th) * Math.sin(a))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0125, 3);
}

// ---------------------------------------------------------------- the rest of her
const HEAD = [
  { e: [0, 0.06, -0.02], r: [0.265, 0.265, 0.25] },
  ...both((s) => ({ e: [s * 0.12, -0.07, 0.07], r: [0.155, 0.15, 0.17], k: 0.16 })),   // the cheeks
  { e: [0, -0.15, 0.16], r: [0.165, 0.14, 0.17], k: 0.16 },                            // the muzzle
  { e: [0, -0.09, 0.3], r: [0.075, 0.05, 0.065], k: 0.05 },                            // the nose
  { a: [0, -0.05, -0.1], b: [0, -0.3, -0.24], r: [0.2, 0.24], k: 0.14 },               // the neck, into the wool
];
const EAR = [{ e: [0.2, 0, 0], r: [0.22, 0.105, 0.05] }, { e: [0.22, 0.01, 0.055], r: [0.14, 0.055, 0.025], k: 0.03, cut: true }];
const LEG = [{ a: [0, 0.12, 0], b: [0, -0.44, 0], r: [0.125, 0.088] }, { a: [0, -0.5, 0.015], b: [0, -0.565, 0.03], r: [0.105, 0.1], k: 0.05 }];

// where a line across her muzzle meets the skin, looking from the front
const faceField = field(HEAD);
function onFace(x, y) { let z = 0.5; while (z > 0 && faceField(x, y, z) > 0) z -= 0.004; return new THREE.Vector3(x, y, z + 0.003); }

function crownShape() {
  const r = 0.205, points = 5, gold = [], stones = [];
  const band = new THREE.LatheGeometry([[r, 0], [r + 0.03, 0.01], [r + 0.032, 0.075], [r + 0.012, 0.09], [r - 0.012, 0.09], [r - 0.012, 0.01], [r, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 30); gold.push(band);
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2 + Math.PI / 2, tip = new THREE.ConeGeometry(0.115, 0.2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.26).translate(0, 0.17, r + 0.008).rotateY(a - Math.PI / 2);
    gold.push(tip, new THREE.SphereGeometry(0.034, 10, 8).translate(0, 0.28, r + 0.008).rotateY(a - Math.PI / 2));
    stones.push(new THREE.SphereGeometry(0.034, 10, 8).scale(1, 1, 0.5).translate(0, 0.045, r + 0.034).rotateY(a - Math.PI / 2));
  }
  return { gold: mergeGeometries(gold.map((g) => (g.index ? g.toNonIndexed() : g))), stones };
}

let made = null, still = [];           // still: the parts not made yet (warmQueen); each is made the first time it is asked for
function shapes() {
  if (made) return made;
  const face = rgb(QUEEN.face), light = rgb(QUEEN.faceLight), blush = rgb(QUEEN.blush), pink = rgb(QUEEN.ear), hoof = rgb(QUEEN.hoof), wool0 = rgb(QUEEN.wool);
  const shape = (l, cell, paint, sharp = 1) => shapeOf(THREE, sculpt(l, { cell, paint, sharp }));
  const wool = (curls, core, cell) => shape([...core, ...curls.map((c) => curl(c))], cell, woolPaint(curls), 0);
  const threads = (curls) => mergeGeometries(curls.map(whorl));
  const make = {
    fleece: () => wool(CURLS, [{ e: [0, 0, 0], r: CORE.map((v) => v * 1.02) }], 0.058), fleeceCurl: () => threads(CURLS.filter((c) => c.d[2] < 0.86 || c.d[1] < 0)),
    tufts: () => wool(TUFTS, [{ e: [0, 0.16, -0.06], r: [0.18, 0.12, 0.16] }], 0.035), tuftsCurl: () => threads(TUFTS.slice(0, 6)), tail: () => wool(TAIL, [], 0.035), bob: () => wool(BOB, [{ e: [0, 0, 0], r: [0.07, 0.07, 0.07] }], 0.0125),
    head: () => shape(HEAD, 0.034, (x, y, z, nx, ny) => {
      let c = mixed(face, light, 0.24 + 0.24 * ny + 0.1 * wobble(x, y, z) + 0.45 * step(0.16, 0.3, z - y * 0.25));
      c = mixed(c, blush, 0.55 * step(0.085, 0.03, Math.hypot(Math.abs(x) - 0.185, y + 0.075)) * step(0.05, 0.12, z));
      c = mixed(c, wool0, step(-0.06, -0.1, z + wobble(x, y, z) * 0.02) * step(-0.02, 0.05, y));                     // wool grows behind her ears: never bald
      return mixed(c, hoof, step(0.058, 0.044, Math.hypot(x * 0.72, (y + 0.085) * 1.15)) * step(0.27, 0.3, z));     // her nose
    }, 2),
    ear: () => shape(EAR, 0.028, (x, y, z, nx, ny, nz) => mixed(mixed(face, light, 0.35 + 0.2 * ny), pink, step(0.3, 0.7, nz) * step(0.062, 0.045, Math.hypot((x - 0.22) * 0.4, y - 0.01)))),
    leg: () => shape(LEG, 0.038, (x, y, z, nx, ny) => mixed(mixed(face, light, 0.2 + 0.15 * ny), hoof, step(-0.455, -0.475, y)), 2),
    smile: () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.1, -0.165], [-0.055, -0.205], [0, -0.18], [0.055, -0.205], [0.1, -0.165]].map(([x, y]) => onFace(x, y))), 18, 0.0115, 5),
    crown: crownShape,
  };
  made = {}; still = Object.keys(make);
  for (const k of still) { let g = null; Object.defineProperty(made, k, { get() { if (!g) { g = make[k](); still = still.filter((o) => o !== k); } return g; } }); }
  return made;
}
// Make one more of her parts, before she is needed (all of her at once takes about 0.4 s). False: she is all there.
export function warmQueen() { const G = shapes(); if (!still.length) return false; void G[still[0]]; return true; }

const mats = {};
const plain = (c) => mats[c] || (mats[c] = Object.assign(new THREE.MeshLambertMaterial({ color: new THREE.Color(c) }), { name: 'maker' }));
let painted = null;
const mesh = (parent, geo, mat, small = false) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !small; if (small) m.userData.noOutline = true; parent.add(m); return m; };
const pivot = (parent, x = 0, y = 0, z = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };

export function buildQueen() {
  const Q = QUEEN, G = shapes(); painted = painted || Object.assign(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), { name: 'maker-coat' });
  const g = new THREE.Group(); g.name = 'queen';
  const size = pivot(g), body = pivot(size), fleece = pivot(body, ...Q.mid);
  mesh(fleece, G.fleece, painted); mesh(fleece, G.fleeceCurl, plain(Q.curl), true);
  const tail = pivot(fleece, 0, 0.1, -0.86); mesh(tail, G.tail, painted);
  const legs = Q.hip.z.flatMap((z) => both((s) => { const hip = pivot(size, s * Q.hip.x, Q.hip.y, z); mesh(hip, G.leg, painted); return hip; }));
  const head = pivot(body, ...Q.headAt); mesh(head, G.head, painted); const top = pivot(head, 0, 0.12, -0.04); mesh(top, G.tufts, painted).position.set(0, -0.12, 0.04); mesh(top, G.tuftsCurl, plain(Q.curl), true).position.set(0, -0.12, 0.04); mesh(head, G.smile, plain('#241a2c'), true);
  const ears = both((s) => { const e = pivot(head, s * 0.22, 0.1, -0.03), m = mesh(e, G.ear, painted); if (s < 0) m.rotation.y = 0; e.userData.s = s; return e; });
  ears[0].children[0].geometry = mirrored();
  const lids = both((s) => {
    const E = buildEye(THREE, { key: 'queen', s, rings: [[0.25, '#160d1c'], [0.4, '#8a5a1e', '#e0a63c'], [0.44, '#241408'], [0.54, '#fff8ec']], lid: Q.faceLight, lash: '#1c1222', plain, painted, soft: 0.14 });
    E.eye.position.set(s * 0.135, 0.075, 0.185); E.eye.rotation.y = s * 0.42; E.eye.scale.set(0.185, 0.215, E.deep = 0.13); head.add(E.eye); return E;
  });
  const crown = pivot(head); mesh(crown, G.crown.gold, plain(Q.gold)); G.crown.stones.forEach((s, i) => mesh(crown, s, plain(Q.gem[i % Q.gem.length]), true));
  g.userData = { maker: 'queen', size, body, fleece, head, top, tail, legs, ears, lids, crown, sleep: 0, puff: 1, hat: null };
  puffQueen(g, 1); shutEyes(lids, Q.lazy);
  return g;
}
let leftEar = null;
function mirrored() { // the other ear: turned inside out, so its facets are wound the other way
  if (leftEar) return leftEar;
  leftEar = shapes().ear.clone().scale(-1, 1, 1); const i = leftEar.index.array; for (let t = 0; t < i.length; t += 3) [i[t + 1], i[t + 2]] = [i[t + 2], i[t + 1]];
  return leftEar;
}

export function puffQueen(g, k) {
  const U = g.userData, Q = QUEEN, s = ease(...Q.size, k), f = ease(...Q.fleece, k), h = ease(...Q.head, k);
  U.puff = k; U.size.scale.setScalar(s); U.fleece.scale.setScalar(f); U.head.scale.setScalar(h); U.top.scale.setScalar(U.hat ? 0.84 : ease(0.88, 1.06, k));
  U.head.position.set(...Q.headAt.map((v, i) => Q.mid[i] + (v - Q.mid[i]) * ease(0.92, 1.04, k)));       // her head stays on her wool
  if (U.hat) { // on her back: in her wool, still its own size
    U.crown.scale.setScalar(1 / (s * f)); U.crown.position.set(0, CORE[1] + 0.13, -0.12); U.crown.rotation.set(-0.1, 0, 0.12);
    U.hat.scale.setScalar(U.hat.userData.big / (s * h));
  } else {
    const { high, low } = Q.crownAt, at = high.map((v, i) => ease(low[i], v, step(0, 1, k)));
    U.crown.scale.setScalar(1 / (s * h)); U.crown.position.set(at[0], at[1], at[2]); U.crown.rotation.set(-0.06, 0, at[3]);
  }
  return g;
}

export function animateQueen(g, t, phase = 0, walk = 0) {
  const U = g.userData, V = QUEEN.shiver, cold = Math.max(0, 1 - U.puff / V.under), b = Math.sin(t * 1.8), w = t * V.hz * Math.PI * 2;
  U.body.scale.set(1 + b * 0.006, 1 + b * 0.012, 1 + b * 0.006);
  U.size.position.x = cold * V.by * Math.sin(w); U.body.rotation.z = cold * 0.012 * Math.sin(w * 0.93 + 1) + walk * 0.035 * Math.sin(phase); U.body.position.y = walk * 0.035 * Math.abs(Math.sin(phase));
  U.legs.forEach((l, i) => { l.rotation.x = walk * 0.5 * Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)); });
  U.ears.forEach((e) => { const s = e.userData.s, flick = Math.max(0, Math.sin(t * 0.9 + s)) ** 24; e.rotation.set(0, -s * 0.22, -s * (0.24 + cold * 0.35 - flick * 0.5)); });
  U.tail.rotation.y = 0.3 * Math.sin(t * 5) * Math.max(0, Math.sin(t * 0.7)); U.head.rotation.set(0.05 + cold * 0.1 + b * 0.012, 0, walk * 0.03 * Math.sin(phase));
  shutEyes(U.lids, Math.max(QUEEN.lazy, blinkAt(t, U.sleep)));
}

export function wearHat(g, hat) {
  const U = g.userData; if (U.hat) U.hat.removeFromParent();
  U.hat = hat || null;
  if (hat) { hat.userData.big = hat.userData.big || 1; U.head.add(hat); hat.position.set(0, 0.27, -0.03); hat.rotation.set(-0.08, 0, 0.09); U.fleece.add(U.crown); } else U.head.add(U.crown);
  return puffQueen(g, U.puff);
}

// ---------------------------------------------------------------- things to wear
const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
export function buildFeltHat(hex = '#e2738f', r = 0.3) { // a woolly hat: a ribbed roll, a soft dome, a bobble of the Queen's own wool
  const g = new THREE.Group(), s = r / 0.3; g.name = 'felt-hat';
  mesh(g, lathe([[0.285, 0.03], [0.29, 0.12], [0.265, 0.22], [0.2, 0.31], [0.1, 0.365], [0.001, 0.375]]), plain(hex));
  const ribs = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; ribs.push(new THREE.SphereGeometry(0.046, 8, 6).scale(0.95, 1.5, 0.85).translate(0, 0.045, 0.297).rotateY(a)); }
  mesh(g, mergeGeometries(ribs), plain('#' + new THREE.Color(hex).lerp(new THREE.Color('#fff3dc'), 0.45).getHexString()));
  painted = painted || Object.assign(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), { name: 'maker-coat' });
  const bob = mesh(g, shapes().bob, painted); bob.position.y = 0.43;
  g.scale.setScalar(s); g.userData.big = s; return g;
}
export function buildTuft() { // a bit of her wool
  painted = painted || Object.assign(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), { name: 'maker-coat' });
  const g = new THREE.Group(); g.name = 'tuft'; mesh(g, shapes().bob, painted); return g;
}
export function buildBucket() { // upside down, its handle hanging over her forehead
  const g = new THREE.Group(); g.name = 'bucket-hat';
  mesh(g, lathe([[0.3, 0], [0.325, 0.01], [0.325, 0.05], [0.298, 0.06], [0.235, 0.44], [0.215, 0.455], [0.001, 0.455]], 30), plain('#5aa9de'));
  mesh(g, lathe([[0.283, 0.15], [0.294, 0.155], [0.287, 0.2], [0.275, 0.205]], 30), plain('#fff3dc'), true);
  const bail = mesh(g, new THREE.TorusGeometry(0.325, 0.014, 6, 30, Math.PI), plain('#8a8fa6'), true); bail.rotation.x = Math.PI * 0.56; bail.position.y = 0.03;
  for (const s of [-1, 1]) mesh(g, new THREE.SphereGeometry(0.035, 10, 8), plain('#8a8fa6'), true).position.set(s * 0.325, 0.035, 0);
  return g;
}
export function buildCake() { // two layers, icing running down, a cherry
  const g = new THREE.Group(); g.name = 'cake-hat';
  mesh(g, lathe([[0.001, 0], [0.31, 0], [0.325, 0.02], [0.325, 0.17], [0.3, 0.19], [0.001, 0.19]], 32), plain('#e8b06a'));
  mesh(g, lathe([[0.001, 0.19], [0.215, 0.19], [0.23, 0.21], [0.23, 0.34], [0.2, 0.365], [0.001, 0.37]], 32), plain('#e8b06a'));
  const ice = [];
  for (const [r, y, n] of [[0.325, 0.185, 14], [0.232, 0.36, 10]]) {
    ice.push(new THREE.TorusGeometry(r - 0.012, 0.03, 8, 34).rotateX(Math.PI / 2).translate(0, y, 0), new THREE.CylinderGeometry(r, r, 0.03, 32).translate(0, y + 0.012, 0));
    for (let i = 0; i < n; i++) { const l = 0.035 + 0.035 * Math.abs(Math.sin(i * 2.3)); ice.push(new THREE.SphereGeometry(0.036, 8, 7).scale(1, 1 + l * 16, 0.6).translate(0, y - l * 0.7, r + 0.002).rotateY((i / n) * Math.PI * 2)); }
  }
  mesh(g, mergeGeometries(ice), plain('#ffb3c8'));
  const c = mesh(g, new THREE.SphereGeometry(0.07, 14, 10), plain('#d8344f')); c.position.y = 0.44;
  const bits = [], hues = ['#fff3dc', '#5aa9de', '#7ac36a']; for (let i = 0; i < 18; i++) { const top = i % 3 === 0, r = top ? 0.13 : 0.275; bits.push(mesh(g, new THREE.SphereGeometry(0.016, 6, 5), plain(hues[i % 3]), true)); bits[i].position.set(Math.cos(i * 2.4) * r, top ? 0.392 : 0.217, Math.sin(i * 2.4) * r); }
  return g;
}
