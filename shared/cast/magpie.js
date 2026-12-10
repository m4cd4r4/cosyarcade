// Magpie: black and white, white nape and shoulder, pale bill, red-brown eye. Perched it sits on the
// post; warning, it flaps and calls (sound marks by its beak); swooping, it leans into the dive.
// Moved verbatim from games/platformer/game.js drawMagpie (the post stays in the game). Avoid-only in the
// game: a bonk with the helmet, never a stomp.
import { kit } from './kit3d.js';

export const spec = {
  id: 'magpie',
  name: 'Magpie',
  size: { w: 46, h: 30 },
  palette: {
    black: '#1b1b1f', white: '#f4f4f4', line: '#0c0c0e', bill: '#d9d9d2', billLine: '#6a6a66', tip: '#333',
    eye: '#b8542e', pupil: '#111', call: '#ffffff',
  },
  stompable: false, friendly: false, avoidOnly: true,
};

// m = { x, y, facing, state ('perch' | 'warn' | 'swoop' | 'back'), t, swoopS }.
export function draw2D(ctx, m) {
  const P = spec.palette;
  const blk = P.black, wht = P.white, line = P.line;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(m.facing || 1, 1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let pitch = 0, wing = 0.15;
  if (m.state === 'warn') wing = 0.9 + Math.sin(m.t * 32) * 0.7;
  else if (m.state === 'swoop') { const u = Math.min(1, m.t / m.swoopS); pitch = (1 - 2 * u) * 0.55; wing = -0.35; }
  else if (m.state === 'back') { pitch = -0.2; wing = 0.6 + Math.sin(m.t * 22) * 0.6; }
  if (m.state === 'perch' || m.state === 'warn') { // legs
    ctx.strokeStyle = line; ctx.lineWidth = 2;
    for (const lx of [-3, 3]) { ctx.beginPath(); ctx.moveTo(lx, -5); ctx.lineTo(lx, 0); ctx.stroke(); }
  }
  ctx.translate(0, -11); ctx.rotate(pitch);
  ctx.lineWidth = 1.6; ctx.strokeStyle = line;
  // tail: white base, black tip
  ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(-23, 4); ctx.lineTo(-22, -3); ctx.closePath(); ctx.fillStyle = blk; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(-16, 1.5); ctx.lineTo(-15.5, -2.5); ctx.closePath(); ctx.fillStyle = wht; ctx.fill();
  // body
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 7.5, -0.12, 0, Math.PI * 2); ctx.fillStyle = blk; ctx.fill(); ctx.stroke();
  // head with the white nape behind it
  ctx.beginPath(); ctx.ellipse(5, -6, 4.5, 5, 0.3, 0, Math.PI * 2); ctx.fillStyle = wht; ctx.fill();
  ctx.beginPath(); ctx.arc(10, -6, 6, 0, Math.PI * 2); ctx.fillStyle = blk; ctx.fill(); ctx.stroke();
  // bill: pale with a dark tip
  ctx.beginPath(); ctx.moveTo(14.5, -8); ctx.lineTo(23, -5.5); ctx.lineTo(14.5, -4); ctx.closePath(); ctx.fillStyle = P.bill; ctx.fill(); ctx.strokeStyle = P.billLine; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -6.3); ctx.lineTo(23, -5.5); ctx.lineTo(20, -4.8); ctx.closePath(); ctx.fillStyle = P.tip; ctx.fill();
  // eye
  ctx.beginPath(); ctx.arc(11.5, -7.5, 1.8, 0, Math.PI * 2); ctx.fillStyle = P.eye; ctx.fill();
  ctx.beginPath(); ctx.arc(11.8, -7.5, 0.8, 0, Math.PI * 2); ctx.fillStyle = P.pupil; ctx.fill();
  // wing: pivots at the shoulder; a white shoulder patch
  ctx.save(); ctx.translate(1, -2); ctx.rotate(-wing);
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(-4, -4, -15, 1); ctx.quadraticCurveTo(-5, 4, 4, 2); ctx.closePath();
  ctx.fillStyle = blk; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-1, 0, 4.5, 1.8, -0.1, 0, Math.PI * 2); ctx.fillStyle = wht; ctx.fill();
  ctx.restore();
  // the call: two sound marks by the beak while it warns
  if (m.state === 'warn') {
    ctx.strokeStyle = P.call; ctx.lineWidth = 2.4;
    const k = 1 + Math.sin(m.t * 18) * 0.15;
    for (const r of [7, 12]) { ctx.beginPath(); ctx.arc(22, -6, r * k, -0.7, 0.7); ctx.stroke(); }
    ctx.strokeStyle = line; ctx.lineWidth = 1;
    for (const r of [7, 12]) { ctx.beginPath(); ctx.arc(22, -6, r * k, -0.7, 0.7); ctx.stroke(); }
  }
  ctx.restore();
}

// 3D magpie, mid swoop with the black and white wings out, toon-shaded like buildCatRound (wrap it in cartoon() from
// shared/toon.js). Moved from the poster home (2026-11-17); colours now come from spec.palette. Avoid-only in the game.
// A flier: the origin is its middle, not its feet (userData.air is true). Faces +z. About 0.9 tall, 2.2 wide with the
// wings out, 2.1 long. userData: { critter, air, body, head, wings, tick(t, hop) }. tick is the idle wingbeat and
// swoop-tilt; hop (0..1) is a press, when the wings beat harder and faster.
export function build3D(THREE, opts = {}) {
  const { g, put, ball, group, eye } = kit(THREE, spec, 'cast-magpie');
  void opts;
  const body = group(g, 0, 0, 0);
  put(body, ball, 'black', 0, 0, 0, 0.55, 0.5, 1.0);
  put(body, ball, 'white', 0, 0.12, 0.2, 0.46, 0.32, 0.4);                     // white nape and shoulder
  const head = group(body, 0, 0.16, 0.56);
  put(head, ball, 'black', 0, 0, 0, 0.46, 0.42, 0.46);
  for (const s of [-1, 1]) eye(head, s * 0.15, 0.04, 0.12, 0.065, 'eye', 'pupil', s * 0.5); // red-brown eye, dark pupil
  const bill = put(head, new THREE.ConeGeometry(0.08, 0.36, 10), 'bill', 0, -0.04, 0.33); bill.rotation.x = Math.PI / 2;
  const tail = group(body, 0, 0.02, -0.5);
  put(tail, ball, 'white', 0, 0, -0.12, 0.36, 0.08, 0.5);                      // white base, black tip
  put(tail, ball, 'black', 0, 0, -0.34, 0.37, 0.09, 0.18);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = group(body, s * 0.22, 0.06, 0);
    put(w, ball, 'black', s * 0.55, 0, -0.05, 1.1, 0.08, 0.5);
    put(w, ball, 'white', s * 0.3, 0.02, 0.04, 0.45, 0.1, 0.34, 'noOutline');  // white shoulder patch
    wings.push(w);
  }
  g.userData = {
    critter: spec.id, air: true, body, head, wings,
    tick(t, hop = 0) {
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * (5 + hop * 6)) * (0.45 + hop * 0.3); });
      body.rotation.x = 0.15 + Math.sin(t * 1.3) * 0.08;
    },
  };
  return g;
}
