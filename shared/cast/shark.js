// Shark (Cottesloe's gentle net shark, plus the leaping one). Moved verbatim from games/platformer/game.js
// drawShark and drawLeaper. Avoid-only: it never leaves the net, and it is never stomped.
import { circ } from './draw.js';

export const spec = {
  id: 'shark',
  name: 'Shark',
  size: { w: 64, h: 28 },
  palette: {
    ink: '#3a5566', fin: '#7c98aa', body: '#86a3b5', belly: '#e8f1f4', eyeWhite: '#ffffff', pupil: '#1d2a33',
    wake: 'rgba(255,255,255,.85)', splash: 'rgba(255,255,255,.9)',
  },
  stompable: false, friendly: false, avoidOnly: true,
};

// s = { x, y, w, h, dir, t, surf }: its box, facing, clock and the water surface it cuts through.
export function draw2D(ctx, s) {
  const P = spec.palette;
  const x = s.x + s.w / 2, y = s.y + s.h / 2, f = s.dir, sw = Math.sin(s.t * 6) * 0.12;
  ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
  ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = P.ink;
  ctx.save(); ctx.rotate(sw); ctx.fillStyle = P.fin; // tail
  ctx.beginPath(); ctx.moveTo(-s.w / 2 + 6, 0); ctx.lineTo(-s.w / 2 - 10, -11); ctx.lineTo(-s.w / 2 - 5, 0); ctx.lineTo(-s.w / 2 - 10, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = P.body; ctx.beginPath(); ctx.ellipse(0, 0, s.w / 2, s.h / 2, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = P.belly; ctx.beginPath(); ctx.ellipse(4, 4, s.w / 2 - 8, s.h / 2 - 6, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = P.fin; ctx.beginPath(); ctx.moveTo(2, 4); ctx.lineTo(-8, 13); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); // side fin
  circ(ctx, s.w / 2 - 12, -3, 2.6, P.eyeWhite); circ(ctx, s.w / 2 - 11.5, -3, 1.5, P.pupil);
  ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s.w / 2 - 9, 2, 4, 0.2 * Math.PI, 0.7 * Math.PI); ctx.stroke(); // a small smile
  // the dorsal fin grows out of its back and cuts up through the top of the water (12 px showing), so it shows from the
  // rings and always stays joined to the body however deep the shark drifts
  const back = -s.h / 2 + 3, tip = s.surf - 12 - y;
  ctx.fillStyle = P.fin;
  ctx.beginPath(); ctx.moveTo(-12, back); ctx.quadraticCurveTo(-6, (back + tip) / 2, -1, tip); ctx.quadraticCurveTo(4, (back + tip) / 2 + 4, 9, back); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // a little white wake where the fin cuts the water
  const fx = x - f * 2, fy = s.surf + 1;
  ctx.save(); ctx.translate(fx, fy); ctx.scale(f, 1);
  ctx.strokeStyle = P.wake; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-12, 3); ctx.quadraticCurveTo(-18, 1, -24, 3); ctx.moveTo(11, 3); ctx.quadraticCurveTo(14, 1, 16, 3); ctx.stroke();
  ctx.restore();
}

// The leaping shark: under the water only its fin shows, circling in its gap; leaping, the same gentle shark arcs out
// nose up and dives back in nose down, with a splash ring where it breaks the water.
// s = { cx, surf, ph, up, u, x, y, ang }; U = { sharkW, sharkH, leapSpan } (the game's TUNING); t = the game clock.
export function drawLeaper2D(ctx, s, U, t) {
  const P = spec.palette;
  if (!s.up) {
    const fx = s.cx + Math.sin(t * 1.8 + s.ph) * 10, fy = s.surf + 1, f = Math.cos(t * 1.8 + s.ph) >= 0 ? 1 : -1;
    ctx.save(); ctx.translate(fx, fy); ctx.scale(f, 1);
    ctx.fillStyle = P.fin; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-9, 3); ctx.quadraticCurveTo(-4, -6, 0, -12); ctx.quadraticCurveTo(4, -4, 9, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = P.wake; ctx.beginPath(); ctx.moveTo(-12, 3); ctx.quadraticCurveTo(-18, 1, -24, 3); ctx.stroke();
    ctx.restore();
    return;
  }
  const w = U.sharkW, h = U.sharkH;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang);
  ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.strokeStyle = P.ink;
  ctx.fillStyle = P.fin; // tail
  ctx.beginPath(); ctx.moveTo(-w / 2 + 6, 0); ctx.lineTo(-w / 2 - 10, -11); ctx.lineTo(-w / 2 - 5, 0); ctx.lineTo(-w / 2 - 10, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -h / 2 + 3); ctx.quadraticCurveTo(-4, -h / 2 - 8, 0, -h / 2 - 14); ctx.quadraticCurveTo(4, -h / 2 - 4, 8, -h / 2 + 3); ctx.closePath(); ctx.fill(); ctx.stroke(); // dorsal fin, on its back
  ctx.fillStyle = P.body; ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = P.belly; ctx.beginPath(); ctx.ellipse(4, 4, w / 2 - 8, h / 2 - 6, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = P.fin; ctx.beginPath(); ctx.moveTo(2, 4); ctx.lineTo(-8, 13); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); // side fin
  circ(ctx, w / 2 - 12, -3, 2.6, P.eyeWhite); circ(ctx, w / 2 - 11.5, -3, 1.5, P.pupil);
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(w / 2 - 9, 2, 4, 0.2 * Math.PI, 0.7 * Math.PI); ctx.stroke(); // a small smile
  ctx.restore();
  if (s.u < 0.2 || s.u > 0.8) { // the splash where it leaves and re-enters the water
    ctx.save(); ctx.strokeStyle = P.splash; ctx.lineWidth = 2;
    const sx = s.u < 0.5 ? s.cx - U.leapSpan : s.cx + U.leapSpan;
    ctx.beginPath(); ctx.ellipse(sx, s.surf + 2, 16, 4, 0, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.restore();
  }
}
