// Kookaburra: cream head with a dark eye stripe, a big two-tone bill, brown wings with blue flecks, a barred
// rufous tail. It faces the cat; laughing, it throws its head back, opens its bill and cocks its tail.
// Moved verbatim from games/platformer/game.js drawKooka. Never hurt or stomped: friendly (its gumnut drops are
// the game's business).
import { kit } from './kit3d.js';
export const spec = {
  id: 'kookaburra',
  name: 'Kookaburra',
  size: { w: 30, h: 36 },
  palette: {
    line: '#3a2814', tail: '#b8642a', tailBar: '#5a2a10', cream: '#f2ead6', back: '#7a5532', fleck: '#5fb3e0',
    crown: '#9a7a55', stripe: '#4a3420', eye: '#1a1208', glint: '#fff', billTop: '#2e2a26', billLow: '#e6d8b8',
    laugh: '#fff',
  },
  stompable: false, friendly: true, avoidOnly: false,
};

// k = { x, y, t }, face = 1 or -1 (towards the cat), laughing = true while it laughs.
export function draw2D(ctx, k, face, laughing) {
  const P = spec.palette;
  const line = P.line, lg = laughing, shake = lg ? Math.sin(k.t * 40) * 1.2 : 0;
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.scale(face, 1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 1.8; ctx.strokeStyle = line;
  // tail: hangs down behind, cocked up while laughing
  ctx.save(); ctx.translate(-8, -12); ctx.rotate(lg ? -0.5 : 0.35);
  ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-19, 2); ctx.lineTo(-18, 9); ctx.lineTo(0, 4); ctx.closePath();
  ctx.fillStyle = P.tail; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = P.tailBar; ctx.lineWidth = 1.4;
  for (const tx of [-7, -12, -16]) { ctx.beginPath(); ctx.moveTo(tx, -2); ctx.lineTo(tx - 1, 5); ctx.stroke(); }
  ctx.restore();
  // feet on the limb
  ctx.strokeStyle = line; ctx.lineWidth = 2;
  for (const fx of [-3, 4]) { ctx.beginPath(); ctx.moveTo(fx, -4); ctx.lineTo(fx, 0); ctx.stroke(); }
  // body: cream front, brown back
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(0, -14, 12, 11, -0.2, 0, Math.PI * 2); ctx.fillStyle = P.cream; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-4, -15, 9, 9.5, -0.4, 0, Math.PI * 2); ctx.fillStyle = P.back; ctx.fill(); ctx.stroke();
  ctx.fillStyle = P.fleck; // blue flecks on the wing
  for (const [bx, by] of [[-6, -18], [-2, -13], [-7, -11]]) { ctx.beginPath(); ctx.ellipse(bx, by, 2.4, 1.3, -0.4, 0, Math.PI * 2); ctx.fill(); }
  // head: tipped back while laughing
  ctx.save(); ctx.translate(5, -26 + shake); ctx.rotate(lg ? -0.55 : 0);
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fillStyle = P.cream; ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-1, -6, 6, 3, 0, Math.PI, 0); ctx.fillStyle = P.crown; ctx.fill(); // speckled crown
  ctx.strokeStyle = P.stripe; ctx.lineWidth = 3; // eye stripe
  ctx.beginPath(); ctx.moveTo(-7, -1); ctx.lineTo(4, -1); ctx.stroke();
  ctx.beginPath(); ctx.arc(3, -1.5, 2, 0, Math.PI * 2); ctx.fillStyle = P.eye; ctx.fill();
  ctx.beginPath(); ctx.arc(3.6, -2.2, 0.7, 0, Math.PI * 2); ctx.fillStyle = P.glint; ctx.fill();
  // bill: dark top, pale bottom; open while laughing
  const gape = lg ? 0.35 + Math.abs(Math.sin(k.t * 16)) * 0.25 : 0;
  ctx.lineWidth = 1.4; ctx.strokeStyle = line;
  ctx.save(); ctx.translate(7, 1); ctx.rotate(-gape / 2);
  ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(15, 0); ctx.lineTo(0, 1); ctx.closePath(); ctx.fillStyle = P.billTop; ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(7, 2); ctx.rotate(gape / 2);
  ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(13, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fillStyle = P.billLow; ctx.fill(); ctx.stroke();
  ctx.restore();
  if (lg) { // laugh marks from the open bill
    ctx.lineWidth = 2.2;
    for (const r of [9, 14, 19]) { ctx.beginPath(); ctx.arc(14, 0, r, -0.6, 0.4); ctx.strokeStyle = P.laugh; ctx.stroke(); }
  }
  ctx.restore();
  ctx.restore();
}

// 3D kookaburra, upright and round, toon-shaded like buildCatRound (wrap it in cartoon() from shared/toon.js).
// Origin: on the ground between the feet. Faces +z (the bill points +z). About 1.9 units tall, 0.9 wide, 1.5 long with
// the tail (a cat is about 1.9 tall). Friendly: never hurt or stomped. userData: { critter, body, head, tail, tick(t) }.
// tick(t) is an idle: a tail flick, a head tilt and a blink.
export function build3D(THREE, opts = {}) {
  const { g, body, put, ball } = kit(THREE, spec, 'cast-kookaburra');
  void opts;
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.04, 0.34, 4, 6), 'line', s * 0.18, 0.24, 0.0, 1, 1, 1, 'noOutline'); // legs
    put(body, ball, 'line', s * 0.18, 0.04, 0.1, 0.2, 0.08, 0.34, 'noOutline');                                // feet
  }
  put(body, ball, 'cream', 0, 0.9, 0.04, 0.95, 1.0, 0.95);                          // cream chest and body
  put(body, ball, 'back', 0, 0.96, -0.17, 0.86, 0.94, 0.72);                          // brown back
  for (const s of [-1, 1]) {
    put(body, ball, 'back', s * 0.41, 0.92, -0.06, 0.26, 0.78, 0.62);                  // wings
    for (const [y, z] of [[1.12, -0.04], [0.92, 0.1], [0.72, -0.1]]) put(body, ball, 'fleck', s * 0.53, y, z, 0.07, 0.2, 0.15, 'noOutline'); // blue flecks
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.64, -0.42); body.add(tail); // behind the body, below the wings
  for (const yaw of [-0.22, 0, 0.22]) {            // a slightly fanned tail of three rounded feathers
    const f = new THREE.Group(); f.rotation.y = yaw; tail.add(f);
    const tilt = new THREE.Group(); tilt.rotation.x = -0.4; f.add(tilt);              // angled down, out along -z
    put(tilt, ball, 'tail', 0, 0, -0.6, 0.24, 0.12, 1.35);
    for (const z of [-0.4, -0.75, -1.05]) put(tilt, ball, 'tailBar', 0, 0.03, z, 0.25, 0.1, 0.11, 'noOutline');
  }
  const head = new THREE.Group(); head.position.set(0, 1.66, 0.1); body.add(head);
  put(head, ball, 'cream', 0, 0, 0, 0.92, 0.9, 0.9);                                  // big cream head
  put(head, ball, 'crown', 0, 0.2, -0.05, 0.8, 0.4, 0.74, 'noOutline');              // speckled crown
  const eyes = [];
  for (const s of [-1, 1]) {
    put(head, ball, 'stripe', s * 0.4, 0.03, 0.1, 0.06, 0.1, 0.8, 'noOutline');   // dark eye stripe
    eyes.push(put(head, ball, 'eye', s * 0.33, 0.04, 0.26, 0.15, 0.16, 0.1, 'noOutline'));
    put(head, ball, 'glint', s * 0.36, 0.09, 0.3, 0.05, 0.05, 0.03, 'noOutline');
  }
  const billTop = put(head, new THREE.ConeGeometry(0.25, 0.9, 14), 'billTop', 0, -0.01, 0.62, 1, 1, 0.75); billTop.rotation.x = Math.PI / 2;
  const billLow = put(head, new THREE.ConeGeometry(0.21, 0.76, 14), 'billLow', 0, -0.13, 0.56, 1, 1, 0.6, 'noOutline'); billLow.rotation.x = Math.PI / 2;
  g.userData = {
    critter: spec.id, body, head, tail,
    tick(t) {
      body.position.y = Math.sin(t * 2.2) * 0.01;
      head.rotation.z = Math.sin(t * 0.9) * 0.1;
      tail.rotation.x = Math.sin(t * 2.6) * 0.07;
      const blink = (t % 3.8) < 0.12 ? 0.1 : 1;
      for (const e of eyes) e.scale.y = 0.16 * blink;
    },
  };
  return g;
}
