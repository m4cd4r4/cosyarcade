// Cane toad (Sky Hop's ground enemy). Moved verbatim from games/platformer/game.js drawEnemy (blob branch).
// Look only: hitbox and physics stay in the game. Stompable, not friendly.
import { circ } from './draw.js';
import { kit } from './kit3d.js';

export const spec = {
  id: 'cane-toad',
  name: 'Cane toad',
  size: { w: 32, h: 32 },
  palette: {
    ink: '#4a3a17', skin: '#9a8240', wart: '#6e5a26', backLeg: '#86702f', belly: '#e3d29a',
    eye: '#e8c547', pupil: '#1e1608',
  },
  stompable: true, friendly: false, avoidOnly: false,
};

// e = { x, y, w, h, t, dir }: its box and clock. Feet at the bottom middle of the box, facing e.dir.
export function draw2D(ctx, e) {
  const P = spec.palette;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const cx = e.x + e.w / 2;
  const sq = Math.sin(e.t * 7) * 0.07;
  // cane toad (look only: type, hitbox and physics are the old blob's), side view facing e.dir
  const ink = P.ink, skin = P.skin, wart = P.wart;
  ctx.save(); ctx.translate(cx, e.y + e.h); ctx.scale((1 - sq) * (e.dir < 0 ? -1 : 1), 1 + sq);
  // folded back leg
  ctx.beginPath(); ctx.ellipse(-8, -5, 7, 5, -0.2, 0, 7); ctx.fillStyle = P.backLeg; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
  // squat body and head
  const body = () => {
    ctx.beginPath(); ctx.moveTo(-14, 0);
    ctx.bezierCurveTo(-16, -12, -8, -17, 2, -17);
    ctx.bezierCurveTo(10, -17, 15, -12, 15, -7);
    ctx.bezierCurveTo(15, -3, 12, 0, 8, 0); ctx.closePath();
  };
  body(); ctx.fillStyle = skin; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.beginPath(); ctx.ellipse(3, -1, 11, 4.5, 0, 0, 7); ctx.fillStyle = P.belly; ctx.fill();
  ctx.restore();
  body(); ctx.lineWidth = 3; ctx.strokeStyle = ink; ctx.stroke();
  // warts and the big gland behind the eye
  for (const [wx, wy, wr] of [[-9, -10, 1.8], [-5, -14, 1.6], [-2, -9, 1.4], [-11, -5, 1.3], [1, -13, 1.2], [-6, -6, 1.2]]) circ(ctx, wx, wy, wr, wart);
  ctx.beginPath(); ctx.ellipse(-1, -14.5, 4, 2.3, -0.2, 0, 7); ctx.fillStyle = wart; ctx.fill();
  // front leg with toes
  ctx.lineWidth = 3; ctx.strokeStyle = ink;
  ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(10, 0); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(13, 0); ctx.moveTo(10, 0); ctx.lineTo(7.5, 0.5); ctx.stroke();
  // gold eye with a heavy grumpy lid
  circ(ctx, 7, -15, 4.2, P.eye, ink);
  ctx.beginPath(); ctx.ellipse(7.6, -14.6, 2.2, 1.2, 0, 0, 7); ctx.fillStyle = P.pupil; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(7, -15, 4.2, 0, 7); ctx.clip();
  ctx.beginPath(); ctx.moveTo(1, -22); ctx.lineTo(13, -22); ctx.lineTo(12, -15.2); ctx.lineTo(2, -17.6); ctx.closePath();
  ctx.fillStyle = skin; ctx.fill(); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = ink;
  ctx.beginPath(); ctx.moveTo(2.5, -17.8); ctx.lineTo(11.8, -15.2); ctx.stroke();
  // nostril and a wide, sulky mouth
  circ(ctx, 13.2, -10.5, 0.9, ink);
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(14.6, -6.5); ctx.quadraticCurveTo(10, -6, 4, -8.5); ctx.stroke();
  ctx.restore();
}

// 3D cane toad, squat and round, toon-shaded like buildCatRound (wrap it in cartoon() from shared/toon.js).
// Origin: on the ground between the feet. Faces +z. About 1.25 units tall, 1.5 wide, 1.5 long (a cat is about 1.9 tall).
// Stompable in Sky Hop, so in a kart it is a driver, not an enemy. userData: { critter, body, head, tick(t) }.
// tick(t) is an idle: a slow breath and a blink.
export function build3D(THREE, opts = {}) {
  const { g, body, put, ball } = kit(THREE, spec, 'cast-cane-toad');
  void opts;
  for (const s of [-1, 1]) {
    put(body, ball, 'backLeg', s * 0.68, 0.34, -0.22, 0.46, 0.56, 0.86);          // folded back legs
    put(body, ball, 'ink', s * 0.74, 0.07, -0.02, 0.34, 0.14, 0.5);              // back feet
    put(body, new THREE.CapsuleGeometry(0.1, 0.18, 4, 8), 'skin', s * 0.46, 0.2, 0.58); // front legs
    for (const k of [-1, 0, 1]) put(body, ball, 'ink', s * 0.46 + k * 0.1, 0.04, 0.72, 0.09, 0.07, 0.16, 'noOutline'); // toes
  }
  put(body, ball, 'skin', 0, 0.62, -0.02, 1.4, 0.96, 1.4);                         // squat body
  put(body, ball, 'belly', 0, 0.36, 0.26, 1.02, 0.5, 0.96, 'noOutline');          // pale belly
  for (const [x, y, z, r] of [[-0.3, 1.0, -0.38, 0.12], [0.28, 1.02, -0.4, 0.11], [0, 1.08, -0.18, 0.1], [-0.52, 0.88, -0.1, 0.1], [0.54, 0.86, -0.12, 0.1], [-0.18, 0.96, -0.62, 0.09], [0.18, 0.92, -0.66, 0.09], [-0.66, 0.6, -0.3, 0.09], [0.68, 0.6, -0.34, 0.09]]) {
    put(body, ball, 'wart', x, y, z, r * 2, r * 1.5, r * 2, 'noOutline');          // warts
  }
  const head = new THREE.Group(); head.position.set(0, 0.76, 0.44); body.add(head);
  put(head, ball, 'skin', 0, 0, 0, 1.1, 0.6, 0.8);                                  // wide head
  for (const s of [-1, 1]) put(head, ball, 'wart', s * 0.46, 0.14, -0.1, 0.34, 0.2, 0.44, 'noOutline'); // big gland behind each eye
  const lids = [];
  for (const s of [-1, 1]) {
    put(head, ball, 'eye', s * 0.3, 0.3, 0.12, 0.34, 0.34, 0.34);                  // gold eyes on top
    put(head, ball, 'pupil', s * 0.3, 0.3, 0.29, 0.26, 0.08, 0.06, 'noOutline');   // flat pupil
    lids.push(put(head, ball, 'skin', s * 0.3, 0.38, 0.16, 0.38, 0.2, 0.38, 'noOutline')); // heavy, grumpy lid
  }
  put(head, ball, 'ink', -0.07, 0.06, 0.4, 0.05, 0.04, 0.04, 'noOutline');
  put(head, ball, 'ink', 0.07, 0.06, 0.4, 0.05, 0.04, 0.04, 'noOutline');          // nostrils
  const mouth = put(head, new THREE.TorusGeometry(0.3, 0.025, 6, 20, Math.PI), 'ink', 0, -0.1, 0.36, 1, 0.3, 0.5, 'noOutline');
  mouth.rotation.z = 0;                                                              // wide, sulky mouth
  g.userData = {
    critter: spec.id, body, head,
    tick(t) {
      body.scale.set(1, 1 + Math.sin(t * 2.2) * 0.02, 1);
      const blink = (t % 4.1) < 0.14 ? 1.8 : 1;
      for (const l of lids) l.scale.y = 0.2 * blink;
    },
  };
  return g;
}
