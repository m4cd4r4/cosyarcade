// Emu (Sky Hop's Rottnest-side boss). Moved verbatim from games/platformer/boss.js drawEmu + the placing
// that drawBoss did around it. The dazed stars stay in boss.js. Stompable three times, gently.
import { ell } from './draw.js';
import { kit } from './kit3d.js';

export const spec = {
  id: 'emu',
  name: 'Emu',
  size: { w: 44, h: 60 },
  palette: {
    ink: '#3a2210', legs: '#7a5a2a', body: '#6b5a4a', shag: '#4a3c30', neck: '#4c6fa0', head: '#5a4a3c',
    beak: '#e8b04a', eyeWhite: '#fff', pupil: '#1a0f05',
  },
  stompable: true, friendly: false, avoidOnly: false,
};

// b = { x, y, w, h, dir, t, state ('walk' | 'tell' | 'charge'), flash }: box, facing, clock and state.
export function draw2D(c, b) {
  const P = spec.palette;
  const INK = P.ink;
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 3;
  c.translate(b.x + b.w / 2, b.y + b.h);
  c.scale(b.dir, 1); // art faces right
  if (b.flash > 0 && Math.floor(b.flash * 20) % 2 === 0) c.globalAlpha = 0.45;
  const run = b.state === 'charge' ? 18 : b.state === 'walk' ? 9 : 0;
  const s = Math.sin(b.t * (b.state === 'charge' ? 22 : 10));
  // legs
  c.strokeStyle = P.legs; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-6, -30); c.lineTo(-6 + s * run * 0.6, -2); c.moveTo(6, -30); c.lineTo(6 - s * run * 0.6, -2); c.stroke();
  c.lineWidth = 3; c.strokeStyle = INK;
  c.beginPath(); c.moveTo(-6 + s * run * 0.6, -2); c.lineTo(-12 + s * run * 0.6, 0); c.moveTo(6 - s * run * 0.6, -2); c.lineTo(0 - s * run * 0.6, 0); c.stroke();
  // shaggy body
  ell(c, -2, -40, 26, 17, P.body, INK);
  c.strokeStyle = P.shag; c.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 6 - 2, -30); c.lineTo(i * 6 - 4, -24); c.stroke(); }
  // neck and head (bobs during the tell)
  const bob = b.state === 'tell' ? Math.sin(b.t * 18) * 4 : 0;
  c.lineWidth = 9; c.strokeStyle = P.neck;
  c.beginPath(); c.moveTo(14, -46); c.quadraticCurveTo(22, -60, 20, -72 + bob); c.stroke();
  c.lineWidth = 3;
  ell(c, 22, -76 + bob, 10, 8, P.head, INK);
  c.fillStyle = P.beak; c.strokeStyle = INK;
  c.beginPath(); c.moveTo(30, -79 + bob); c.lineTo(40, -76 + bob); c.lineTo(30, -72 + bob); c.closePath(); c.fill(); c.stroke();
  ell(c, 25, -78 + bob, 3.4, 3.4, P.eyeWhite, INK);
  ell(c, 26, -78 + bob, 1.5, 1.5, P.pupil);
  // cranky eyebrow
  c.lineWidth = 2.5; c.beginPath(); c.moveTo(20, -84 + bob); c.lineTo(29, -82 + bob); c.stroke();
  c.restore();
}

// 3D emu, round and toon-shaded like buildCatRound (wrap it in cartoon() from shared/toon.js). Moved from the poster
// home; colours now come from spec.palette. Shaggy brown body, blue neck,
// dark head, yellow beak, stubby wings held out wide, one cheeky raised brow. Playful, never scary.
// Origin: on the ground between the feet. Faces +z. About 4.3 units tall (a cat is about 1.9: the emu looms).
// userData: { critter, body, head, neck, wings, hips, tick(t, hop) }. tick is an idle: a slow sway, the head looking
// round, wings flapping, one foot tapping; hop (0..1) is a press, when the wings flap hard.
export function build3D(THREE, opts = {}) {
  const { g, put, ball, group, eye } = kit(THREE, spec, 'cast-emu');
  void opts;
  // legs: long and knobbly, three toes each
  const leg = new THREE.CapsuleGeometry(0.11, 1.35, 4, 10);
  const toe = new THREE.CapsuleGeometry(0.07, 0.32, 4, 8);
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = group(g, s * 0.38, 1.65, 0);
    put(hip, leg, 'legs', 0, -0.78, 0);
    put(hip, ball, 'legs', 0, -0.75, 0.02, 0.27, 0.27, 0.27);           // knee knob
    for (const a of [-0.55, 0, 0.55]) {
      const t = put(hip, toe, 'shag', Math.sin(a) * 0.18, -1.6, 0.15 + Math.cos(a) * 0.12);
      t.rotation.set(Math.PI / 2, 0, -a);
    }
    legs.push(hip);
  }
  // body: a big shaggy round, tufts hanging round its lower edge and a few on top
  const body = group(g, 0, 2.15, 0);
  put(body, ball, 'body', 0, 0, 0, 2.1, 1.5, 1.9);
  const tuft = new THREE.ConeGeometry(0.16, 0.5, 6);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const t = put(body, tuft, 'shag', Math.cos(a) * 0.9, -0.55, Math.sin(a) * 0.8);
    t.rotation.set(Math.PI + Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
  }
  for (const [x, z] of [[-0.4, 0.3], [0.35, 0.45], [0, -0.2], [0.55, -0.35], [-0.6, -0.3]]) put(body, ball, 'body', x, 0.62, z, 0.55, 0.42, 0.55);
  // stubby wings held out wide, as the 2D boss holds its arms
  const wings = [];
  for (const s of [-1, 1]) {
    const w = group(body, s * 0.95, 0.15, 0.15);
    put(w, ball, 'shag', s * 0.35, 0, 0, 0.8, 0.32, 0.5);
    wings.push(w);
  }
  // neck: a blue curve up and forward
  const neck = group(body, 0, 0.45, 0.6);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.45, 0.12), new THREE.Vector3(0, 0.85, 0.1), new THREE.Vector3(0, 1.1, 0.25)]);
  put(neck, new THREE.TubeGeometry(curve, 16, 0.19, 10, false), 'neck', 0, 0, 0);
  // head: big round (cartoon proportions), big shiny eyes, a yellow beak, one raised cheeky brow
  const head = group(neck, 0, 1.42, 0.32); head.scale.setScalar(1.45);
  put(head, ball, 'head', 0, 0, 0, 0.8, 0.72, 0.82);
  const beak = put(head, new THREE.ConeGeometry(0.15, 0.42, 10), 'beak', 0, -0.08, 0.5);
  beak.rotation.x = Math.PI / 2; beak.scale.set(1.2, 1, 0.6);
  for (const s of [-1, 1]) {
    eye(head, s * 0.17, 0.08, 0.3, 0.12, 'eyeWhite', 'pupil');
    const brow = put(head, ball, 'shag', s * 0.18, 0.3, 0.28, 0.22, 0.06, 0.08, 'noOutline');
    brow.rotation.z = s < 0 ? -0.15 : 0.45;                         // one level, one raised: cheeky
  }
  g.userData = {
    critter: spec.id, body, head, neck, wings, hips: legs, // not named legs: animateCatRound reads u.legs as a cat's four legs
    tick(t, hop = 0) {
      body.rotation.z = Math.sin(t * 0.9) * 0.04;
      neck.rotation.z = Math.sin(t * 0.9 + 0.6) * 0.08;
      neck.rotation.x = 0.12 + Math.sin(t * 1.3) * 0.05 - hop * 0.25;
      head.rotation.y = Math.sin(t * 0.7) * 0.35;
      const lift = 0.3 + Math.sin(t * 3.2) * 0.35 + hop * 0.6;      // + raises a wing: the left one turns the other way
      wings[0].rotation.z = -lift;
      wings[1].rotation.z = lift;
      legs[1].rotation.x = Math.max(0, Math.sin(t * 2.4)) * -0.18;
    },
  };
  return g;
}
