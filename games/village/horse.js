// Pebble Isle - the horse, drawn in code (ruling 2, 2026-11-18: a round toon horse in the cats' style,
// shared/cats.js buildCatRound is the pattern). Facing +z, about 3 units tall at the ears before HORSE_VIS.scale.
// Its visual numbers live here (HORSE_VIS), not in game.js VIS: game.js is long enough.
// The coat ids are sim.js COATS (the save keeps the id); the colours for each id are here.
import * as THREE from '../../vendor/three.module.js';
import { modelHorse } from './horse-model.js';
import { shutEyes, blinkAt } from '../../shared/eyes.js';

export const HORSE_VIS = {
  scale: 1.4,                   // a pony beside the cat: its back is above the cat's ears
  pickerLean: 8,                // on a tall screen the camera drifts this far back while the coat picker is up, so the horse shows above the row
  coats: {
    chestnut: { main: 0xc8703a, mane: 0x8a4a22, muzzle: 0xf2c9a0, sock: 0xffffff, hoof: 0x4a3524 },
    bay: { main: 0x9a5a34, mane: 0x2b1d16, muzzle: 0x5a3a28, sock: 0x2b1d16, hoof: 0x1f1612 },
    grey: { main: 0xdfe3ea, mane: 0x9aa3b2, muzzle: 0xb9bfcc, sock: 0xdfe3ea, hoof: 0x5a6070, patch: 0xc3cad6 },
    black: { main: 0x3a3a46, mane: 0x1c1c24, muzzle: 0x6a6a7a, sock: 0xffffff, hoof: 0x15151a },
    palomino: { main: 0xf2c260, mane: 0xfff6dc, muzzle: 0xf8dfae, sock: 0xffffff, hoof: 0x7a5a30 },
    pinto: { main: 0xffffff, mane: 0x8a4a22, muzzle: 0xf6cfc0, sock: 0xffffff, hoof: 0x4a3524, patch: 0xb5682f },
  },
  eye: 0x3a2414, blaze: 0xffffff,
  // the saddle colours (sim.js SADDLES; phase 4): the cloth and the raised front and back in the chosen colour (the most
  // of it, so the child sees the colour they chose), the seat and knob a darker shade; 'plain' = the stand's, before a colour is chosen
  saddles: {
    red: { seat: 0xe5533d, trim: 0x9e2f22 },
    blue: { seat: 0x3d7be5, trim: 0x234f9e },
    green: { seat: 0x2fbf71, trim: 0x1f8f52 },
    purple: { seat: 0x9b5de5, trim: 0x6a35a8 },
    plain: { seat: 0xb9803f, trim: 0x8a5a32 },
  },
  saddle: { strap: 0x5a3a28, iron: 0xc8cdd6, z: 0.08, over: [0.05, 0.085, 0.03] },   // stirrup straps and irons; how far forward of the barrel's middle it sits; how far over the horse's back lie the cloth, the seat and the rest
  stride: 1.1,                  // world units walked per leg swing
  blend: 6,                     // how fast it eases between standing and walking
  nuzzleMs: 1400,               // a nuzzle: the head reaches out, rubs and comes back
  swing: 0.55,                  // how far the legs swing in a walk, radians
  fold: { knee: 0.85, hock: 0.7 },   // how far a leg folds as it comes forward: a knee back, a hock forward
  breathe: 0.022,               // idle body swell
  neck: { rest: 0.5, eat: 1.3, nuzzle: 0.45, sway: 0.03 },   // the neck's lean forward at rest, and how much further it drops to eat or reaches to nuzzle
  head: { eat: 0.55, chew: 0.07, chewSpeed: 9, rub: 0.2, rubSpeed: 5 },
  tail: { swish: 0.22, speed: 2.2 },
  ear: { flick: 0.25, speed: 0.9 },
};

// A coat's picture for the coat picker: the horse's face in that coat, drawn as svg (no image file, no words).
export function coatIcon(coatId) {
  const V = HORSE_VIS, C = V.coats[coatId] || Object.values(V.coats)[0];
  const hex = (n) => '#' + n.toString(16).padStart(6, '0'), ink = '#1b2a49';
  const main = hex(C.main), eye = '#1b1b22';
  return `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
    <path d="M17 18 L19 3 L29 13 Z M47 18 L45 3 L35 13 Z" fill="${main}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="32" cy="29" rx="17" ry="20" fill="${main}" stroke="${ink}" stroke-width="2.5"/>
    ${C.patch ? `<ellipse cx="41" cy="24" rx="6" ry="7" fill="${hex(C.patch)}"/><ellipse cx="22" cy="38" rx="4" ry="5" fill="${hex(C.patch)}"/>` : ''}
    <ellipse cx="32" cy="27" rx="3.5" ry="10" fill="${hex(V.blaze)}"/>
    <ellipse cx="32" cy="47" rx="13" ry="11" fill="${hex(C.muzzle)}" stroke="${ink}" stroke-width="2.5"/>
    <ellipse cx="32" cy="11" rx="9" ry="6" fill="${hex(C.mane)}" stroke="${ink}" stroke-width="2.5"/>
    <circle cx="21.5" cy="29" r="3.4" fill="${eye}"/><circle cx="42.5" cy="29" r="3.4" fill="${eye}"/>
    <circle cx="22.6" cy="27.8" r="1.2" fill="#fff"/><circle cx="43.6" cy="27.8" r="1.2" fill="#fff"/>
    <ellipse cx="27" cy="48" rx="1.8" ry="2.6" fill="${eye}"/><ellipse cx="37" cy="48" rx="1.8" ry="2.6" fill="${eye}"/>
  </svg>`;
}

// One horse of the given coat (unknown id = the first coat), sculpted in horse-model.js. userData holds the parts animateHorseRound moves.
export function buildHorseRound(coatId) { return modelHorse(HORSE_VIS.coats[coatId] ? coatId : Object.keys(HORSE_VIS.coats)[0], HORSE_VIS); }

// Walk, idle, eat and nuzzle. t: seconds; phase: stride angle (radians); moving, eat, nuzzle: 0..1.
export function animateHorseRound(g, t, phase = 0, moving = 0, eat = 0, nuzzle = 0) {
  const u = g && g.userData, V = HORSE_VIS;
  if (!u || !u.legs) return;
  const swing = Math.sin(phase) * V.swing * moving;
  u.legs[0].rotation.x = swing; u.legs[3].rotation.x = swing;                // diagonal pairs move together
  u.legs[1].rotation.x = -swing; u.legs[2].rotation.x = -swing;
  if (u.knees) {                                                             // folded while the hoof is in the air
    const a = Math.max(0, Math.cos(phase + Math.PI)) * moving, b = Math.max(0, Math.cos(phase)) * moving;
    u.knees[0].rotation.x = a * V.fold.knee; u.knees[1].rotation.x = b * V.fold.knee; u.knees[3].rotation.x = a * V.fold.hock; u.knees[2].rotation.x = b * V.fold.hock;
  }
  const sy = 1 + Math.sin(t * 2.2) * V.breathe * (1 - moving);
  u.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
  u.neck.rotation.x = V.neck.rest + eat * V.neck.eat + nuzzle * V.neck.nuzzle + Math.sin(t * 1.3) * V.neck.sway * (1 - eat) + Math.sin(phase * 2) * 0.05 * moving;
  u.head.rotation.x = u.headRest + eat * V.head.eat + Math.sin(t * V.head.chewSpeed) * V.head.chew * eat;
  u.head.rotation.z = Math.sin(t * V.head.rubSpeed) * V.head.rub * nuzzle;
  u.tail.rotation.z = Math.sin(t * V.tail.speed * (moving ? 2 : 1)) * V.tail.swish;
  const flick = Math.max(0, Math.sin(t * V.ear.speed)) ** 8 * V.ear.flick;   // a quick flick now and then
  if (u.lids) shutEyes(u.lids, blinkAt(t + 1.7, Math.max(u.sleep || 0, nuzzle * 0.8)));   // it half closes its eyes to be petted
  u.ears[0].rotation.x = -flick; u.ears[1].rotation.x = -flick * 0.6;
}

// --------------------------------------------------------------------- the saddle (phase 4) --
// A saddle in the horse's body space (before HORSE_VIS.scale): a cloth over the back, the coloured seat with a
// raised front and back, a stirrup hanging on each side. Added to buildHorseRound's userData.body, so it moves
// with the horse. id = a sim.js SADDLES id or 'plain'. Its picture for the picker and the hand: saddleIcon.
export function buildSaddle(id) {
  const V = HORSE_VIS, C = V.saddles[id] || V.saddles.plain, S = V.saddle, g = new THREE.Group();
  g.name = 'saddle';
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
  const cap = (len, sx, sy, sz, c, y = 1.5) => {          // a cap of a sphere over the barrel's top, down to `len` radians from the top
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, len), lam(c));
    m.scale.set(sx, sy, sz); m.position.set(0, y, S.z); m.castShadow = true; g.add(m); return m;
  };
  cap(1.05, 0.69, 0.6, 0.62, C.seat);                      // the cloth: wider and longer than the seat, down the sides
  cap(0.62, 0.71, 0.63, 0.48, C.trim);                     // the seat
  const ball = new THREE.SphereGeometry(0.5, 14, 10);
  const lump = (c, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(ball, lam(c)); m.position.set(x, y, S.z + z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  lump(C.seat, 0, 2.12, 0.4, 0.42, 0.3, 0.24);             // the raised front
  lump(C.seat, 0, 2.13, -0.38, 0.6, 0.32, 0.2);            // the raised back
  lump(C.trim, 0, 2.17, 0.47, 0.2, 0.16, 0.16);            // a knob on the front
  for (const sd of [-1, 1]) {
    const band = new THREE.BoxGeometry(0.05, 0.5, 0.1, 1, 8, 1), p = band.attributes.position;   // the strap bends down the flank, from under the seat
    for (let i = 0; i < p.count; i++) { const a = 1.3 - p.getY(i) * 1.8, out = p.getX(i); p.setXY(i, Math.sin(a) * (0.7 + out), 1.5 + Math.cos(a) * (0.61 + out)); }
    if (sd < 0) band.rotateY(Math.PI); band.translate(0, 0, S.z + 0.08); band.computeVertexNormals(); g.add(new THREE.Mesh(band, lam(S.strap)));
    const iron = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), lam(S.iron)); iron.position.set(sd * 0.7, 1.29, S.z + 0.08); iron.rotation.y = Math.PI / 2; g.add(iron);
  }
  return g;
}
// How far the horse's back and flanks reach from the barrel's middle line (y 1.5): (angle from the top, z) => metres. Kept for each shape.
const FLANK = { na: 28, nz: 24, z0: -1, z1: 1 }, flanks = new WeakMap();
function flankOf(geo) {
  if (flanks.has(geo)) return flanks.get(geo);
  const F = FLANK, p = geo.attributes.position, far = Array.from({ length: F.nz + 1 }, () => new Float32Array(F.na + 1)), turn = Math.PI / F.na, long = (F.z1 - F.z0) / F.nz;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) - 1.5, r = Math.hypot(x, y), u = Math.abs(Math.atan2(x, y)) / turn, w = (p.getZ(i) - F.z0) / long;
    for (const j of [Math.floor(w), Math.ceil(w)]) for (const k of [Math.floor(u), Math.ceil(u)]) if (j >= 0 && j <= F.nz && k <= F.na) far[j][k] = Math.max(far[j][k], r);
  }
  const get = (j, k) => far[Math.max(0, Math.min(F.nz, j))][Math.max(0, Math.min(F.na, k))];
  const at = (a, z) => { const u = Math.abs(a) / turn, w = (z - F.z0) / long, k = Math.floor(u), j = Math.floor(w), fu = u - k, fw = w - j; return (get(j, k) * (1 - fu) + get(j, k + 1) * fu) * (1 - fw) + (get(j + 1, k) * (1 - fu) + get(j + 1, k + 1) * fu) * fw; };
  flanks.set(geo, at); return at;
}
// A saddle put on this horse: wherever it would sink into the back, or into a paper blanket, it is pushed out to lie on top.
export function seatSaddle(g, body) {
  const barrel = body.children.find((o) => o.isMesh && !o.userData.outline && o.name !== 'blanket'); if (!barrel) return g;
  const at = flankOf(barrel.geometry), over = HORSE_VIS.saddle.over; let part = 0;
  for (const m of g.children) {
    m.updateMatrix(); const geo = m.geometry.clone().applyMatrix4(m.matrix), p = geo.attributes.position, lift = over[Math.min(part++, over.length - 1)]; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.geometry = geo;
    if (part <= 2) { // the cloth and the seat lie on it all over
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - 1.5, r = Math.hypot(x, y), a = Math.atan2(x, y), k = Math.max(r, at(a, p.getZ(i)) + lift) / r; p.setXY(i, x * k, 1.5 + y * k); }
    } else { // the rest moves out as it is
      const c = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox), z = (c.min.z + c.max.z) / 2, side = Math.sign(Math.round((c.min.x + c.max.x) * 10));
      if (side) { let need = 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - 1.5; need = Math.max(need, at(Math.atan2(x, y), z) + lift - Math.hypot(x, y)); } geo.translate(side * Math.min(0.12, need), 0, 0); }
    }
    geo.computeVertexNormals();
  }
  return g;
}
// The saddle's picture (svg, no words): side on, the seat curving up front and back over its cloth, a stirrup below.
export function saddleIcon(id) {
  const C = HORSE_VIS.saddles[id] || HORSE_VIS.saddles.plain, hex = (n) => '#' + n.toString(16).padStart(6, '0'), ink = '#1b2a49';
  return `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
    <path d="M4 26 Q32 18 60 26 L57 44 Q32 39 7 44 Z" fill="${hex(C.seat)}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M7 26 Q4 8 15 9 Q19 21 32 22 Q46 21 50 6 Q61 6 58 26 Q32 33 7 26 Z" fill="${hex(C.trim)}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="54" cy="8" r="4" fill="${hex(C.seat)}" stroke="${ink}" stroke-width="2.5"/>
    <path d="M32 33 V49" stroke="#5a3a28" stroke-width="4" stroke-linecap="round"/>
    <path d="M24 49 H40 L37 59 H27 Z" fill="none" stroke="#8a93a3" stroke-width="4" stroke-linejoin="round"/>
  </svg>`;
}

