// kart3d karts: the Kenney kart set-up (wheels, the driver's seat, the body painted in the kart's colour), copied from
// games/kart/visuals.js buildKartModel and paintedMaterial, not imported (docs/kart3d/PROJECT-PLAN.md, Assets: nothing
// is imported from another game's folder). Drivers are drawn live: the cats with shared/cats.js, the critters with
// shared/cast.
import * as THREE from '../../vendor/three.module.js';
import { buildCatRound, animateCatRound } from '../../shared/cats.js';
import * as quokka from '../../shared/cast/quokka.js';
import * as emu from '../../shared/cast/emu.js';
import * as toad from '../../shared/cast/cane-toad.js';
import * as bee from '../../shared/cast/bee.js';
import * as goanna from '../../shared/cast/goanna.js';
import * as kookaburra from '../../shared/cast/kookaburra.js';
import * as magpie from '../../shared/cast/magpie.js';
import { bake } from '../../shared/static.js';

export const KART = {
  scale: 3.0,        // Kenney karts are 0.94 wide; a kart is about 2.8 m
  files: ['kenney-car-kit/kart-oobi.glb', 'kenney-car-kit/kart-oodi.glb', 'kenney-car-kit/kart-ooli.glb', 'kenney-car-kit/kart-oopi.glb'],
  // seats, as Block Kart tuned them (games/kart/visuals.js VIS.seat and VIS.critterSeat)
  catSeat: { scale: 1.25, y: 0.92, z: -0.3 },
  paws: { x: 0.44, y: 0.85, out: 0.95 }, // the cheer: the front legs from the shoulder, this far out to each side (rad), clear of the head
  // onboard: the steering wheel (m, in the kart's space; tilt: its top leans away, rad; turn: at full lock, rad), and the
  // front legs that hold it (reach: how far they point forward, in: and inwards, at: how far up the rim they hold, rad;
  // size: the paws' own, long: stretched to look like arms)
  cockpit: { y: 1.74, z: 0.68, r: 0.32, tube: 0.04, tilt: 0.6, turn: 0.9, colour: '#2b2f3a', reach: -1.15, in: 0.25, at: 0.3, size: 0.8, long: 1.3 },
  critterSeat: { quokka: { scale: 1.3, y: 0.92, z: -0.3 }, emu: { scale: 0.5, y: 0.92, z: -0.35 },
    // the crowd's (crowd.js). A flier's origin is its middle, not its feet. tip: the body leans back this far, as if sitting
    // up (rad), and the head comes forward again by as much; wing: how wide its wings are drawn, so they stay over its kart
    'cane-toad': { scale: 1.2, y: 0.9, z: -0.3 }, bee: { scale: 1.7, y: 1.6, z: -0.3, tip: 0.5, wing: 0.8 }, goanna: { scale: 1.15, y: 1.0, z: -0.15, tip: 0.95 },
    kookaburra: { scale: 1.05, y: 0.75, z: -0.3 }, magpie: { scale: 1.6, y: 1.65, z: -0.35, tip: 0.75, wing: 0.6 } },
};
// The four drivers of the slice: the two cats and two of the three rivals (the plan's K0 load: a cat and three rivals,
// the other cat, Quokka, Emu).
export const DRIVERS = [
  { who: 'batman', cat: true, colour: '#3a86ff' },
  { who: 'roxy', cat: true, colour: '#ff5fa2' },
  { who: 'quokka', colour: '#ffb703' },
  { who: 'emu', colour: '#8ac926' },
];
export const CAST = { quokka, emu, 'cane-toad': toad, bee, goanna, kookaburra, magpie };

// The crowd's drivers for a race with `cat` at the player's wheel: { who, cat, colour, file } for each rival, in order, then
// the player. rivals: brain.js or crowd.js rows; the rival called 'cat' is the other cat.
export function castOf(rivals, cat) {
  const mine = Math.max(0, DRIVERS.findIndex((d) => d.cat && d.who === cat)), other = DRIVERS.findIndex((d, i) => d.cat && i !== mine);
  return [...rivals.map((r, n) => {
    const ix = r.who === 'cat' ? other : DRIVERS.findIndex((d) => d.who === r.who), d = DRIVERS[ix] || { who: r.who };
    return { ...d, colour: r.coat || d.colour, file: KART.files[r.coat ? n % KART.files.length : ix] };
  }), { ...DRIVERS[mine], file: KART.files[mine] }];
}

// three.js with coarser round shapes, for the drivers nobody sees from close up: a ball of at most `round` slices.
export const coarse = (round) => {
  const h = Math.ceil(round * 0.6), few = (n, most) => Math.min(n ?? most, most);
  return { ...THREE, facet: 20 / round, // the sculpted cats' (shared/cat-model.js)
    SphereGeometry: class extends THREE.SphereGeometry { constructor(r, w, t, ...o) { super(r, few(w, round), few(t, h), ...o); } },
    CapsuleGeometry: class extends THREE.CapsuleGeometry { constructor(r, l, c, s) { super(r, l, few(c, 2), few(s, Math.ceil(round / 2))); } },
    ConeGeometry: class extends THREE.ConeGeometry { constructor(r, l, s, ...o) { super(r, l, few(s, Math.ceil(round * 0.7)), ...o); } },
  };
};
const RIVAL = coarse(12), FAR = coarse(6), NEAR = { ...THREE, facet: 1.5 }; // NEAR: the player's own cat, seen from a kart's length away

// A critter sits up in its kart: its own idle, then the lean its seat gives it.
function seated(driver, S) {
  const u = driver.userData, tick = u.tick;
  if (!S.tip && !S.wing) return;
  u.tick = (t, hop) => {
    tick(t, hop);
    u.body.rotation.x = -(S.tip || 0); u.head.rotation.x = S.tip || 0;
    if (S.wing) for (const w of u.wings) w.scale.x = S.wing;
  };
  u.tick(0);
}

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hsl2rgb(h, s, l) {
  const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
}

// The karts share one palette texture. A painted copy moves every coloured swatch to the kart's own colour and leaves
// greys, black and white alone.
const paintCache = new Map(), paletteCache = new WeakMap();
// A picture's own colours, each once, and which of them every dot is: read once, then painted for each kart.
function paletteOf(img) {
  let p = paletteCache.get(img);
  if (p) return p;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const all = new Uint32Array(cx.getImageData(0, 0, cv.width, cv.height).data.buffer), nth = new Map(), dots = new Uint32Array(all.length);
  for (let i = 0, was = -1, n = 0; i < all.length; i++) {
    if (all[i] !== was) { was = all[i]; n = nth.get(was); if (n === undefined) nth.set(was, n = nth.size); }
    dots[i] = n;
  }
  p = { colours: Uint32Array.from(nth.keys()), dots };
  paletteCache.set(img, p);
  return p;
}
function paintedMaterial(base, hex) {
  const key = base.uuid + hex;
  let m = paintCache.get(key);
  if (m) return m;
  m = base.clone();
  const img = base.map && base.map.image;
  if (img && img.width) {
    const { colours, dots } = paletteOf(img), painted = colours.slice(), px = new Uint8ClampedArray(painted.buffer);
    const c = new THREE.Color(hex);
    const [th, ts, tl] = rgb2hsl(...c.clone().convertLinearToSRGB().toArray().map((v) => v * 255));
    for (let i = 0; i < px.length; i += 4) {
      const [, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
      if (s < 0.25 || l < 0.1 || l > 0.93) continue;
      const [r, g, b] = hsl2rgb(th, ts * (0.55 + 0.45 * s), l * 0.5 + tl * 0.5);
      px[i] = r; px[i + 1] = g; px[i + 2] = b;
    }
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true }), d = cx.createImageData(cv.width, cv.height), all = new Uint32Array(d.data.buffer);
    for (let i = 0; i < all.length; i++) all[i] = painted[dots[i]];
    cx.putImageData(d, 0, 0);
    const tex = base.map.clone();
    tex.source = new THREE.Source(cv);
    tex.needsUpdate = true;
    m.map = tex;
  } else {
    m.color = new THREE.Color(hex);
  }
  paintCache.set(key, m);
  return m;
}

// One kart with its driver: { root, wheels, driver }. src: the loaded kart scene. T: three.js, or a coarser one.
export function buildKart(src, d, T = NEAR) {
  const root = new THREE.Group();
  const model = src.clone(true);
  model.scale.setScalar(KART.scale);
  const wheels = [];
  let character = null;
  model.traverse((o) => {
    if (o.name.startsWith('wheel-')) { o.rotation.order = 'YXZ'; wheels.push(o); }
    else if (o.name === 'character') character = o;
  });
  const fixed = new Set();
  for (const part of [character, ...wheels]) if (part) part.traverse((o) => fixed.add(o));
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    if (!fixed.has(o)) o.material = paintedMaterial(o.material, d.colour);
  });
  if (character) character.visible = false; // the pack's driver is a plain white shape
  root.add(model);
  let driver, seat;
  if (d.cat) { driver = buildCatRound(T, d.who); seat = KART.catSeat; }
  else { driver = CAST[d.who].build3D(T); seat = KART.critterSeat[d.who]; seated(driver, seat); }
  driver.scale.multiplyScalar(seat.scale);
  driver.position.set(0, seat.y, seat.z);
  driver.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  driver.userData.driver = d.who;
  root.add(driver);
  const cockpit = d.cat ? buildCockpit() : null; // only a cat is ever the player
  if (cockpit) root.add(cockpit);
  return { root, wheels, driver, cockpit, cat: !!d.cat };
}

// A rival in a crowd: as buildKart, on coarser round shapes.
export const buildRival = (src, d) => buildKart(src, d, RIVAL);

// The same kart as seen from far off: one still piece, coarse, with no shadow. Two or three draw calls, not twenty.
export function buildFar(src, d) {
  const k = buildKart(src, d, FAR);
  if (k.cockpit) k.cockpit.removeFromParent();
  const wheels = new Set();
  for (const w of k.wheels) w.traverse((o) => wheels.add(o));
  k.root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    if (wheels.has(o)) o.material = paintedMaterial(o.material, d.colour); // the body's own material, so one draw call: paint leaves a tyre's greys alone
    if (o.material.transparent) { o.material = o.material.clone(); Object.assign(o.material, { transparent: false, opacity: 1, depthWrite: true }); } // a bee's wings
  });
  bake(k.root);
  return k.root;
}

// The player's cat after the line, on top of animateDriver: it bounces in its seat with its front paws up, its tail going
// fast and its face turned to the camera. turn: how far round to its left the camera is (rad); still: no bounce, no wag
// (reduced motion). on false puts it back in its seat.
export function cheerDriver(k, t, on, turn = 0, still = false) {
  const d = k.driver, u = d.userData;
  if (!u.legs) return;
  d.position.y = KART.catSeat.y; u.head.rotation.y = 0;
  const P = KART.paws;
  for (const [i, s] of [[0, -1], [1, 1]]) { // the front legs: from the hip as they sit, or from the shoulder to cheer
    const leg = u.legs[i], rest = leg.userData.rest || (leg.userData.rest = leg.position.clone());
    leg.position.copy(rest); leg.rotation.z = 0;
    if (on) { leg.position.x = s * P.x; leg.position.y = P.y; leg.rotation.z = s * P.out; }
  }
  if (!on) return;
  const beat = still ? 0 : Math.abs(Math.sin(t * 7));
  d.position.y += 0.4 * beat;
  u.legs[0].rotation.x = u.legs[1].rotation.x = -2.7 + 0.4 * beat;
  u.head.rotation.y = turn; u.head.rotation.x = -0.12;
  if (!still) { u.head.rotation.z = Math.sin(t * 7) * 0.14; u.tail.rotation.z = Math.sin(t * 14) * 0.4; }
}

// The steering wheel, drawn only onboard: a rim, a bar across and a hub, turning about its own axis.
function buildCockpit() {
  const C = KART.cockpit, g = new THREE.Group(), turn = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(C.colour) });
  const put = (geo) => { const m = new THREE.Mesh(geo, mat); turn.add(m); return m; };
  put(new THREE.TorusGeometry(C.r, C.tube, 8, 24));
  put(new THREE.CylinderGeometry(C.tube * 0.8, C.tube * 0.8, C.r * 2, 8)).rotation.z = Math.PI / 2;
  put(new THREE.SphereGeometry(C.tube * 1.8, 10, 8));
  g.position.set(0, C.y, C.z); g.rotation.x = C.tilt; g.add(turn);
  g.visible = false; g.userData.moves = true; g.userData.turn = turn;
  return g;
}

// Onboard: the camera is just over the player's shoulders, so its head, body and tail are not drawn; its front paws stay,
// on the wheel and turning with it (steer: -1 to 1, + is right). Runs last, over whatever pose the frame gave them.
// on false draws all of it again.
const _paw = new THREE.Vector3(), _rim = new THREE.Vector3();
export function onboardDriver(k, on, steer = 0) {
  const d = k.driver, u = d.userData, C = KART.cockpit;
  if (!k.cockpit) return;
  k.cockpit.visible = on;
  u.head.visible = u.tail.visible = !on;
  for (const m of [...d.children, ...u.body.children]) if (m.isMesh) m.visible = !on;
  if (!on) { if (k.held) for (const i of [0, 1]) u.legs[i].scale.setScalar(1); k.held = false; return; }
  k.held = true;
  const a = steer * C.turn;
  k.cockpit.userData.turn.rotation.z = a;
  k.cockpit.updateMatrix(); d.rotation.z = 0; d.updateMatrix(); u.body.updateMatrix();
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const leg = u.legs[i], size = (n) => (n * C.size) / d.scale.x; // the same paws on both cats, and through a squash
    leg.rotation.set(C.reach, 0, s * C.in); leg.scale.set(size(1), size(C.long), size(1));
    // the hip goes where it must for the paw (0.4 m down the leg) to be on the rim
    _rim.set(s * Math.cos(a + s * C.at) * C.r, s * Math.sin(a + s * C.at) * C.r, 0).applyMatrix4(k.cockpit.matrix).sub(d.position).divide(d.scale).sub(u.body.position).divide(u.body.scale);
    leg.position.copy(_rim).sub(_paw.set(0, -0.4, 0.04).multiply(leg.scale).applyEuler(leg.rotation));
  }
}

// Live drivers: each idles as it would in a race (the critters through their own tick).
export function animateDriver(k, t) {
  animateCatRound(k.driver, t, 0, 0);
}
