// Pebble Isle - the horse, drawn in code (ruling 2, 2026-11-18: a round toon horse in the cats' style,
// shared/cats.js buildCatRound is the pattern). Facing +z, about 3 units tall at the ears before HORSE_VIS.scale.
// Its visual numbers live here (HORSE_VIS), not in game.js VIS: game.js is long enough.
// The coat ids are sim.js COATS (the save keeps the id); the colours for each id are here.
import * as THREE from '../../vendor/three.module.js';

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
  saddle: { strap: 0x5a3a28, iron: 0xc8cdd6, z: 0.08 },   // stirrup straps and irons; how far forward of the barrel's middle it sits
  stride: 1.1,                  // world units walked per leg swing
  blend: 6,                     // how fast it eases between standing and walking
  nuzzleMs: 1400,               // a nuzzle: the head reaches out, rubs and comes back
  swing: 0.55,                  // how far the legs swing in a walk, radians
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

// One horse of the given coat (unknown id = the first coat). userData holds the parts animateHorseRound moves.
export function buildHorseRound(coatId) {
  const V = HORSE_VIS, C = V.coats[coatId] || Object.values(V.coats)[0];
  const mats = {};
  const mat = (hex) => mats[hex] || (mats[hex] = new THREE.MeshLambertMaterial({ color: hex }));
  const ball = new THREE.SphereGeometry(0.5, 20, 14);
  const g = new THREE.Group();
  g.name = 'horse-round';
  const body = new THREE.Group(); g.add(body);
  const put = (parent, geo, hex, x, y, z, sx = 1, sy = 1, sz = 1, tag) => {
    const m = new THREE.Mesh(geo, mat(hex));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
    if (tag) m.userData[tag] = true;
    parent.add(m); return m;
  };

  // legs: a pivot at each hip, a sock above a dark hoof
  const legGeo = new THREE.CapsuleGeometry(0.17, 0.55, 4, 10), legs = [];
  for (const [x, z] of [[-0.36, 0.62], [0.36, 0.62], [-0.36, -0.66], [0.36, -0.66]]) {
    const hip = new THREE.Group(); hip.position.set(x, 1.1, z); body.add(hip);
    put(hip, legGeo, C.main, 0, -0.45, 0);
    put(hip, ball, C.sock, 0, -0.74, 0, 0.4, 0.34, 0.4, 'noOutline');
    put(hip, ball, C.hoof, 0, -0.97, 0.03, 0.44, 0.3, 0.5);
    legs.push(hip);
  }
  // barrel
  put(body, ball, C.main, 0, 1.5, 0, 1.3, 1.12, 2.0);
  if (C.patch) {
    put(body, ball, C.patch, -0.2, 1.72, -0.3, 0.9, 0.62, 0.9, 'noOutline');
    put(body, ball, C.patch, 0.3, 1.6, 0.42, 0.62, 0.6, 0.6, 'noOutline');
  }
  // tail: hangs from the rump, swishing from its base
  const tail = new THREE.Group(); tail.position.set(0, 1.78, -0.92); body.add(tail);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.05, -0.3), new THREE.Vector3(0, -0.45, -0.5), new THREE.Vector3(0, -0.95, -0.42)]);
  put(tail, new THREE.TubeGeometry(curve, 16, 0.13, 8, false), C.mane, 0, 0, 0);
  put(tail, ball, C.mane, 0, -0.95, -0.42, 0.3, 0.42, 0.3);

  // neck and head on one pivot at the shoulders, so the head can drop to eat and reach to nuzzle
  const neck = new THREE.Group(); neck.position.set(0, 1.72, 0.66); body.add(neck);
  put(neck, ball, C.main, 0, 0.42, 0, 0.66, 1.25, 0.72);
  for (let i = 0; i < 4; i++) put(neck, ball, C.mane, 0, 0.2 + i * 0.24, -0.3, 0.3, 0.42, 0.34);   // the mane down the back of the neck
  const head = new THREE.Group(); head.position.set(0, 1.0, 0.1); head.rotation.x = 0.35; neck.add(head);
  put(head, ball, C.main, 0, 0, 0, 0.86, 0.84, 0.92);
  put(head, ball, C.muzzle, 0, -0.16, 0.42, 0.66, 0.6, 0.72);                                      // the long soft nose
  put(head, ball, V.blaze, 0, 0.1, 0.36, 0.2, 0.5, 0.3, 'noOutline');
  put(head, ball, C.mane, 0, 0.36, 0.2, 0.42, 0.3, 0.42);                                          // forelock
  const earGeo = new THREE.ConeGeometry(0.14, 0.36, 5), ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.24, 0.4, -0.06); ear.rotation.z = -s * 0.25; head.add(ear);
    put(ear, earGeo, C.main, 0, 0.16, 0);
    ears.push(ear);
    put(head, ball, V.eye, s * 0.36, 0.06, 0.2, 0.14, 0.26, 0.24, 'noOutline');                    // big dark eyes on the sides of the face
    put(head, ball, 0xffffff, s * 0.41, 0.12, 0.25, 0.04, 0.07, 0.07, 'noOutline');
    put(head, ball, V.eye, s * 0.13, -0.14, 0.76, 0.08, 0.06, 0.05, 'noOutline');                  // nostrils
  }

  g.scale.setScalar(V.scale);
  g.userData = { body, neck, head, tail, legs, ears, headRest: head.rotation.x };
  return g;
}

// Walk, idle, eat and nuzzle. t: seconds; phase: stride angle (radians); moving, eat, nuzzle: 0..1.
export function animateHorseRound(g, t, phase = 0, moving = 0, eat = 0, nuzzle = 0) {
  const u = g && g.userData, V = HORSE_VIS;
  if (!u || !u.legs) return;
  const swing = Math.sin(phase) * V.swing * moving;
  u.legs[0].rotation.x = swing; u.legs[3].rotation.x = swing;                // diagonal pairs move together
  u.legs[1].rotation.x = -swing; u.legs[2].rotation.x = -swing;
  const sy = 1 + Math.sin(t * 2.2) * V.breathe * (1 - moving);
  u.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
  u.neck.rotation.x = V.neck.rest + eat * V.neck.eat + nuzzle * V.neck.nuzzle + Math.sin(t * 1.3) * V.neck.sway * (1 - eat) + Math.sin(phase * 2) * 0.05 * moving;
  u.head.rotation.x = u.headRest + eat * V.head.eat + Math.sin(t * V.head.chewSpeed) * V.head.chew * eat;
  u.head.rotation.z = Math.sin(t * V.head.rubSpeed) * V.head.rub * nuzzle;
  u.tail.rotation.z = Math.sin(t * V.tail.speed * (moving ? 2 : 1)) * V.tail.swish;
  const flick = Math.max(0, Math.sin(t * V.ear.speed)) ** 8 * V.ear.flick;   // a quick flick now and then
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
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.1), lam(S.strap)); strap.position.set(sd * 0.66, 1.62, S.z + 0.08); strap.rotation.z = sd * 0.12; g.add(strap);
    const iron = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), lam(S.iron)); iron.position.set(sd * 0.69, 1.32, S.z + 0.08); iron.rotation.y = Math.PI / 2; g.add(iron);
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

