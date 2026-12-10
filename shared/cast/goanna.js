// Goanna (Sky Hop's Perth-side boss). Moved verbatim from games/platformer/boss.js drawGoanna + the placing
// that drawBoss did around it. The dazed stars stay in boss.js. Stompable three times, gently.
import { ell } from './draw.js';
import { kit } from './kit3d.js';

export const spec = {
  id: 'goanna',
  name: 'Goanna',
  size: { w: 66, h: 30 },
  palette: {
    ink: '#3a2210', tail: '#7d7a52', legs: '#6a6744', body: '#8a8658', spot: '#f2d36b', eyeWhite: '#fff',
    pupil: '#1a0f05', tongue: '#e8577a',
  },
  stompable: true, friendly: false, avoidOnly: false,
};

// b = { x, y, w, h, dir, t, onGround, flash }: box, facing, clock and state.
export function draw2D(c, b) {
  const P = spec.palette;
  const INK = P.ink;
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 3;
  c.translate(b.x + b.w / 2, b.y + b.h);
  c.scale(b.dir, 1); // art faces right
  if (b.flash > 0 && Math.floor(b.flash * 20) % 2 === 0) c.globalAlpha = 0.45;
  const s = Math.sin(b.t * 9) * (b.onGround ? 1 : 0);
  // tail
  c.fillStyle = P.tail; c.strokeStyle = INK;
  c.beginPath(); c.moveTo(-18, -14); c.quadraticCurveTo(-40, -12 + s * 4, -56, -6); c.lineTo(-18, -6); c.closePath(); c.fill(); c.stroke();
  // legs
  c.lineWidth = 5; c.strokeStyle = P.legs;
  c.beginPath();
  c.moveTo(-10, -10); c.lineTo(-14 + s * 5, 0); c.moveTo(12, -10); c.lineTo(16 - s * 5, 0);
  c.stroke();
  c.lineWidth = 3; c.strokeStyle = INK;
  // body
  ell(c, 0, -15, 24, 11, P.body, INK);
  for (const [x, y] of [[-12, -18], [-2, -21], [8, -17], [-6, -12], [14, -20]]) ell(c, x, y, 2.6, 2, P.spot, null);
  // head
  ell(c, 28, -18, 12, 8, P.body, INK);
  ell(c, 31, -21, 3.2, 3.2, P.eyeWhite, INK);
  ell(c, 32, -21, 1.4, 1.4, P.pupil);
  // tongue flick
  if (Math.sin(b.t * 3) > 0.6) {
    c.strokeStyle = P.tongue; c.lineWidth = 2;
    c.beginPath(); c.moveTo(39, -17); c.lineTo(47, -17); c.lineTo(51, -20); c.moveTo(47, -17); c.lineTo(51, -14); c.stroke();
  }
  c.restore();
}

// 3D goanna, long and low, toon-shaded like buildCatRound (wrap it in cartoon() from shared/toon.js). Moved from the
// poster home (2026-11-17); colours now come from spec.palette. Yellow spots, a forked tongue that flicks, a swishing
// tail. Origin: on the ground between the feet, mid-body. Faces +z. About 0.85 tall, 1.1 wide, 3.4 long with the tail.
// userData: { critter, body, head, tongue, tail, tick(t, hop) }. tick is an idle: a tail swish, a head turn, tongue flicks.
export function build3D(THREE, opts = {}) {
  const { g, put, ball, group, eye } = kit(THREE, spec, 'cast-goanna');
  void opts;
  const cone = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg);
  const capsule = (r, h) => new THREE.CapsuleGeometry(r, h, 4, 8);
  const body = group(g, 0, 0, 0);
  put(body, ball, 'body', 0, 0.36, 0, 0.62, 0.44, 1.45);
  for (const [x, y, z] of [[0, 0.57, 0.35], [0.14, 0.55, -0.05], [-0.14, 0.55, -0.4], [0.2, 0.5, 0.55], [-0.22, 0.5, 0.15], [0.02, 0.56, -0.25], [0.25, 0.42, -0.35], [-0.27, 0.42, 0.45]]) {
    put(body, ball, 'spot', x, y, z, 0.16, 0.05, 0.16, 'noOutline');
  }
  for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) {
    const l = put(body, capsule(0.07, 0.32), 'tail', s * 0.38, 0.16, z); l.rotation.z = s * 1.0;
    put(body, ball, 'legs', s * 0.53, 0.04, z + 0.05, 0.16, 0.06, 0.18);
  }
  const head = group(body, 0, 0.46, 0.95);
  put(head, ball, 'body', 0, 0, 0.1, 0.44, 0.34, 0.75);
  put(head, ball, 'legs', 0, 0.13, 0.05, 0.3, 0.1, 0.4, 'noOutline');
  for (const s of [-1, 1]) eye(head, s * 0.16, 0.1, 0.18, 0.07, 'eyeWhite', 'pupil', s * 0.9);
  const tongue = group(head, 0, -0.06, 0.44);
  for (const s of [-1, 1]) { const f = put(tongue, capsule(0.025, 0.2), 'tongue', s * 0.04, 0, 0.12, 1, 1, 1, 'noOutline'); f.rotation.set(Math.PI / 2, s * 0.35, 0); }
  const tail = group(body, 0, 0.32, -0.62);
  const tc = put(tail, cone(0.24, 1.7, 10), 'tail', 0, -0.08, -0.82); tc.rotation.x = -Math.PI / 2 - 0.1;
  put(tail, ball, 'spot', 0, 0.12, -0.45, 0.12, 0.04, 0.12, 'noOutline');
  g.userData = {
    critter: spec.id, body, head, tongue, tail,
    tick(t) {
      tail.rotation.y = Math.sin(t * 1.8) * 0.3;
      head.rotation.y = Math.sin(t * 0.9) * 0.15;
      tongue.scale.setScalar(Math.sin(t * 3.1) > 0.6 ? 1 : 0.01);   // out in quick flicks
    },
  };
  return g;
}
