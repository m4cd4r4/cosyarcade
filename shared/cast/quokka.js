// Quokka (Rottnest's friendly selfie critter). Moved verbatim from games/platformer/game.js drawQuokka.
// Never hurt or stomped: friendly. The selfie star over a smiling quokka stays in the game.
import { circ } from './draw.js';
import { kit } from './kit3d.js';

export const spec = {
  id: 'quokka',
  name: 'Quokka',
  size: { w: 28, h: 36 },
  palette: {
    ink: '#5a3a22', tail: '#9a7048', body: '#a97c52', tummy: '#d9b58a', nose: '#3a2414', eye: '#1e140c',
    smile: '#3a2414', cheek: 'rgba(255,140,160,.6)',
  },
  stompable: false, friendly: true, avoidOnly: false,
};

// q = { x, y, hop, face, smile, wave, holds }: feet at (x, y - hop), facing q.face; smile > 0 grins and blushes.
// holds: a forepaw held out in front, for the game to draw what is in it; wave > 0 (s): the other paw up, waving.
export function draw2D(ctx, q) {
  const P = spec.palette;
  const x = q.x, y = q.y - q.hop, f = q.face, s = q.smile > 0 || q.wave > 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
  ctx.lineWidth = 2; ctx.strokeStyle = P.ink;
  ctx.fillStyle = P.tail; ctx.beginPath(); ctx.ellipse(-12, -6, 7, 3, -0.4, 0, 7); ctx.fill(); ctx.stroke();          // tail
  ctx.fillStyle = P.body; ctx.beginPath(); ctx.ellipse(0, -11, 12, 11, 0, 0, 7); ctx.fill(); ctx.stroke();            // body
  ctx.fillStyle = P.tummy; ctx.beginPath(); ctx.ellipse(3, -9, 6, 7, 0, 0, 7); ctx.fill();                             // tummy
  ctx.fillStyle = P.ink; ctx.fillRect(-6, -2, 5, 3); ctx.fillRect(3, -2, 5, 3);                                      // feet
  const arm = (x0, y0, x1, y1) => {
    ctx.lineCap = 'round';
    for (const [w, col] of [[6, P.ink], [3.2, P.body]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }
    ctx.lineWidth = 2; ctx.strokeStyle = P.ink; ctx.lineCap = 'butt';
  };
  if (q.holds) arm(5, -13, 12, -12);
  if (q.wave > 0) { const a = Math.sin(q.wave * 12) * 0.45; arm(-7, -16, -14 - Math.sin(a) * 9, -26 - Math.cos(a) * 3); }
  circ(ctx, 6, -24, 9, P.body, P.ink);                                                                                  // head
  circ(ctx, 1, -32, 3.5, P.body, P.ink); circ(ctx, 10, -32, 3.5, P.body, P.ink);                                     // ears
  circ(ctx, 14, -23, 2.2, P.nose);                                                                                          // nose
  circ(ctx, 8, -26, 1.8, P.eye);                                                                                           // eye
  ctx.strokeStyle = P.smile; ctx.lineWidth = 1.6; ctx.beginPath();
  if (s) ctx.arc(10, -21, 4, 0.1 * Math.PI, 0.9 * Math.PI); else ctx.arc(11, -20, 2.4, 0.2 * Math.PI, 0.8 * Math.PI);  // the smile
  ctx.stroke();
  if (s) circ(ctx, 4, -21, 2, P.cheek);
  ctx.restore();
}

// 3D quokka, round and toon-shaded like buildCatRound (wrap it in cartoon() from shared/toon.js).
// Origin: on the ground between the feet. Faces +z. About 1.6 units tall, 0.95 wide (a cat is about 1.9 tall).
// So it sits in a kart seat (wave 4) or stands on the ground (wave 6). Never hurt or stomped: friendly.
// userData: { critter, body, head, tail, tick(t) }. tick(t) is an idle: a breathing bob, a tail flick, a blink.
export function build3D(THREE, opts = {}) {
  const { g, body, put, ball } = kit(THREE, spec, 'cast-quokka');
  void opts;
  // A hunched sitting quokka, as in the 2D drawing: low, big haunches, forepaws held in front of the tummy.
  for (const s of [-1, 1]) put(body, ball, 'ink', s * 0.24, 0.08, 0.3, 0.3, 0.16, 0.44); // dark feet out front
  put(body, ball, 'body', 0, 0.44, -0.04, 1.0, 0.8, 0.95);                        // big round haunches
  put(body, ball, 'body', 0, 0.82, 0.1, 0.8, 0.62, 0.7);                          // hunched shoulders, leaning forward
  put(body, ball, 'tummy', 0, 0.56, 0.3, 0.6, 0.62, 0.34, 'noOutline');           // pale tummy
  for (const s of [-1, 1]) {
    put(body, ball, 'body', s * 0.22, 0.66, 0.4, 0.15, 0.22, 0.15);               // forepaws held in front
    put(body, ball, 'ink', s * 0.2, 0.55, 0.46, 0.13, 0.09, 0.12, 'noOutline');
  }
  // tail: two rounded capsules lying on the ground behind, thick then thin
  const tail = new THREE.Group(); tail.position.set(0, 0.1, -0.4); body.add(tail);
  const t1 = put(tail, new THREE.CapsuleGeometry(0.1, 0.28, 4, 10), 'tail', 0, 0, -0.2); t1.rotation.x = Math.PI / 2;
  const t2 = put(tail, new THREE.CapsuleGeometry(0.068, 0.24, 4, 10), 'tail', 0, -0.01, -0.55); t2.rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.set(0, 1.0, 0.22); body.add(head);
  put(head, ball, 'body', 0, 0, 0, 0.9, 0.8, 0.85);                               // round head
  put(head, ball, 'body', 0, -0.12, 0.36, 0.4, 0.3, 0.34);                        // short rounded muzzle
  put(head, ball, 'nose', 0, -0.06, 0.52, 0.17, 0.13, 0.11, 'noOutline');         // nose at the tip
  for (const s of [-1, 1]) {
    put(head, ball, 'body', s * 0.3, 0.36, -0.02, 0.26, 0.26, 0.14);             // big round ears on top, slightly to the sides
    put(head, ball, 'tail', s * 0.3, 0.36, 0.04, 0.15, 0.15, 0.06, 'noOutline');  // inner ear
    put(head, ball, 'cheek', s * 0.3, -0.1, 0.25, 0.2, 0.14, 0.1, 'noOutline');   // blush
  }
  const eyes = [];
  for (const s of [-1, 1]) eyes.push(put(head, ball, 'eye', s * 0.2, 0.08, 0.34, 0.11, 0.15, 0.1, 'noOutline'));
  const smile = put(head, new THREE.TorusGeometry(0.07, 0.016, 6, 16, Math.PI), 'smile', 0, -0.17, 0.47, 1, 0.8, 0.3, 'noOutline'); // on the muzzle
  smile.rotation.z = Math.PI;                                                       // the grin
  g.userData = {
    critter: spec.id, body, head, tail,
    tick(t) {
      body.position.y = Math.sin(t * 2) * 0.012;
      head.rotation.z = Math.sin(t * 1.3) * 0.05;
      tail.rotation.y = Math.sin(t * 3) * 0.3;
      const blink = (t % 3.4) < 0.12 ? 0.1 : 1;
      for (const e of eyes) e.scale.y = 0.16 * blink;
    },
  };
  return g;
}
