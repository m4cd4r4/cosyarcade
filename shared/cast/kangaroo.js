// Kangaroo (the roo hopping on Sky Hop's trampolines). Moved verbatim from the roo part of
// games/platformer/game.js drawTramp; the trampoline frame and mat stay in the game. Friendly, never stomped.
import { circ } from './draw.js';
import { kit } from './kit3d.js';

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

// The same roo in 3D (kit3d.js), for Kart 3D's Kings Park: up on its big feet with a joey in its pouch. userData.hips are
// its two hind legs, which swing together as it hops.
export function build3D(THREE, opts = {}) {
  const { g, body, put, ball, group, eye } = kit(THREE, spec, 'cast-kangaroo');
  void opts;
  const hips = [];
  for (const s of [-1, 1]) {
    const hip = group(g, s * 0.3, 0.66, -0.06);
    put(hip, ball, 'fur', 0, -0.02, 0, 0.36, 0.78, 0.74);                         // a big haunch
    put(hip, ball, 'furDark', 0, -0.57, 0.26, 0.24, 0.18, 0.95);                  // a long foot
    hips.push(hip);
  }
  put(body, ball, 'fur', 0, 0.84, -0.06, 0.78, 0.98, 0.8);
  put(body, ball, 'fur', 0, 1.22, 0.1, 0.56, 0.78, 0.54);                         // chest, leaning forward
  put(body, ball, 'belly', 0, 0.88, 0.2, 0.52, 0.8, 0.5, 'noOutline');
  for (const s of [-1, 1]) {
    const arm = put(body, ball, 'fur', s * 0.25, 1.17, 0.36, 0.14, 0.4, 0.15); arm.rotation.x = -0.7;
    put(body, ball, 'furDark', s * 0.24, 1.03, 0.5, 0.13, 0.12, 0.14, 'noOutline');
  }
  // the joey, looking out over the edge of the pouch
  put(body, ball, 'fur', 0, 0.95, 0.47, 0.28, 0.26, 0.26);
  for (const s of [-1, 1]) {
    put(body, ball, 'furDark', s * 0.09, 1.12, 0.45, 0.08, 0.2, 0.06);
    put(body, ball, 'pupil', s * 0.07, 0.98, 0.59, 0.05, 0.06, 0.03, 'noOutline');
  }
  // tail: thick, then thin, back and down to the ground
  const tail = group(body, 0, 0.55, -0.36);
  const t1 = put(tail, new THREE.CapsuleGeometry(0.15, 0.5, 4, 10), 'fur', 0, -0.13, -0.25); t1.rotation.x = 1.05;
  const t2 = put(tail, new THREE.CapsuleGeometry(0.09, 0.6, 4, 10), 'furDark', 0, -0.36, -0.78); t2.rotation.x = 1.32;
  const head = group(body, 0, 1.64, 0.26);
  put(head, ball, 'fur', 0, 0, 0, 0.5, 0.46, 0.54);
  put(head, ball, 'belly', 0, -0.08, 0.3, 0.28, 0.24, 0.38);                      // muzzle
  put(head, ball, 'nose', 0, -0.03, 0.48, 0.15, 0.11, 0.1, 'noOutline');
  for (const s of [-1, 1]) {
    const ear = put(head, ball, 'fur', s * 0.16, 0.36, -0.06, 0.18, 0.5, 0.12); ear.rotation.z = -s * 0.25; // long ears, up
    const inside = put(head, ball, 'belly', s * 0.165, 0.36, -0.005, 0.1, 0.36, 0.06, 'noOutline'); inside.rotation.z = -s * 0.25;
    eye(head, s * 0.17, 0.07, 0.2, 0.075, 'eyeWhite', 'pupil', s * 0.35);
  }
  g.userData = {
    critter: spec.id, body, head, tail, hips,
    tick(t, hop = 0) {
      body.position.y = Math.sin(t * 2) * 0.012;
      head.rotation.y = Math.sin(t * 0.8) * 0.3;
      tail.rotation.x = Math.sin(t * 1.6) * 0.05 - hop * 0.3;
      for (const h of hips) h.rotation.x = hop * 0.5;
    },
  };
  return g;
}
