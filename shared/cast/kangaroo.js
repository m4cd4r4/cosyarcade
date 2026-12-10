// Kangaroo (the roo hopping on Sky Hop's trampolines). Moved verbatim from the roo part of
// games/platformer/game.js drawTramp; the trampoline frame and mat stay in the game. Friendly, never stomped.
import { circ } from './draw.js';

export const spec = {
  id: 'kangaroo',
  name: 'Kangaroo',
  size: { w: 44, h: 66 },
  palette: {
    fur: '#c9864a', furDark: '#7a4a22', belly: '#f1d2a8', eyeWhite: '#fff', pupil: '#1d1208', nose: '#3a2010',
  },
  stompable: false, friendly: true, avoidOnly: false,
};

// r = { x, y }: where its feet touch down. It faces left, towards the cat.
export function draw2D(ctx, r) {
  const P = spec.palette;
  ctx.save(); ctx.translate(r.x, r.y);
  const fur = P.fur, furD = P.furDark, belly = P.belly;
  ctx.lineWidth = 2.5; ctx.strokeStyle = furD;
  // tail
  ctx.beginPath(); ctx.moveTo(8, -12); ctx.quadraticCurveTo(26, -6, 30, 4); ctx.lineWidth = 7; ctx.strokeStyle = furD; ctx.stroke();
  ctx.lineWidth = 4.5; ctx.strokeStyle = fur; ctx.stroke();
  // big hind feet
  ctx.lineWidth = 2.5; ctx.strokeStyle = furD;
  ctx.beginPath(); ctx.ellipse(-6, -2, 11, 4, 0, 0, 7); ctx.fillStyle = fur; ctx.fill(); ctx.stroke();
  // body and belly
  ctx.beginPath(); ctx.ellipse(1, -20, 12, 17, -0.2, 0, 7); ctx.fillStyle = fur; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-3, -18, 6.5, 11, -0.2, 0, 7); ctx.fillStyle = belly; ctx.fill();
  // little arms
  ctx.beginPath(); ctx.moveTo(-7, -26); ctx.lineTo(-13, -20); ctx.stroke();
  // head, ears, eye, nose, smile
  ctx.beginPath(); ctx.ellipse(-6, -42, 9, 8, -0.3, 0, 7); ctx.fillStyle = fur; ctx.fill(); ctx.stroke();
  for (const ex of [-3, 3]) { ctx.beginPath(); ctx.ellipse(ex, -54, 3.4, 8, ex * 0.08, 0, 7); ctx.fillStyle = fur; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(ex, -53, 1.6, 5, ex * 0.08, 0, 7); ctx.fillStyle = belly; ctx.fill(); }
  circ(ctx, -8, -44, 2.6, P.eyeWhite, furD); circ(ctx, -9, -44, 1.3, P.pupil);
  circ(ctx, -15, -40, 2, P.nose);
  ctx.beginPath(); ctx.arc(-11, -38, 3, 0.3, 1.8); ctx.lineWidth = 1.8; ctx.strokeStyle = P.nose; ctx.stroke();
  ctx.restore();
}
