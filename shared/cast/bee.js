// Bee (Sky Hop's drifting flier, grumpy in the game). draw2D moved verbatim from games/platformer/game.js drawEnemy
// (bee branch); 3D moved from the poster home (2026-11-17) with its colours read from spec.palette. Look only:
// hitbox and drift stay in the game. Stompable, not friendly.
import { circ } from './draw.js';
import { kit } from './kit3d.js';

export const spec = {
  id: 'bee',
  name: 'Bee',
  size: { w: 36, h: 30 },
  palette: {
    body: '#ffd23f', ink: '#3a2a12', wingFill: 'rgba(255,255,255,.8)', wingLine: '#6aa6d6', eyeWhite: '#fff', pupil: '#111',
  },
  stompable: true, friendly: false, avoidOnly: false,
};

// e = { x, y, w, h, t, dir }: its box and clock. Drawn about the middle of the box, facing e.dir.
export function draw2D(ctx, e) {
  const P = spec.palette;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(e.dir, 1);
  const fl = Math.sin(e.t * 40) * 0.4;
  ctx.fillStyle = P.wingFill; ctx.strokeStyle = P.wingLine; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-4, -13, 8, 5 + fl * 4, -0.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(4, -14, 8, 5 - fl * 4, 0.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, 7); ctx.fillStyle = P.body; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = P.ink; ctx.fillRect(-9, -12, 5, 24); ctx.fillRect(1, -12, 5, 24);
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = P.ink; ctx.stroke();
  circ(ctx, 9, -2, 3.8, P.eyeWhite, P.ink); circ(ctx, 10, -2, 1.7, P.pupil);
  ctx.strokeStyle = P.ink; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(5, -9); ctx.lineTo(13, -5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -10); ctx.quadraticCurveTo(15, -14, 18, -12); ctx.stroke();
  ctx.restore();
}

// 3D bee, round and striped, toon-shaded like buildCatRound (wrap it in cartoon() from shared/toon.js). A flier: the
// origin is its middle, not its feet (userData.air is true). Faces +z. About 0.9 tall, 1.2 wide with the wings, 1.3 long.
// userData: { critter, air, body, head, wings, tick(t, hop) }. tick is an idle: wings a blur, a small side sway.
export function build3D(THREE, opts = {}) {
  const { g, put, ball, group, eye } = kit(THREE, spec, 'cast-bee');
  void opts;
  const body = group(g, 0, 0, 0);
  put(body, ball, 'body', 0, 0, 0, 0.62, 0.6, 0.85);
  for (const z of [0.02, -0.2]) put(body, ball, 'ink', 0, 0, z, 0.635, 0.615, 0.1, 'noOutline'); // stripes
  const sting = put(body, new THREE.ConeGeometry(0.06, 0.18, 8), 'ink', 0, 0, -0.46); sting.rotation.x = -Math.PI / 2;
  const head = group(body, 0, 0.05, 0.42);
  put(head, ball, 'ink', 0, 0, 0, 0.46, 0.44, 0.44);
  for (const s of [-1, 1]) {
    eye(head, s * 0.1, 0.03, 0.16, 0.075, 'eyeWhite', 'pupil');
    const a = put(head, new THREE.CylinderGeometry(0.012, 0.012, 0.28, 5), 'ink', s * 0.1, 0.32, 0.02, 1, 1, 1, 'noOutline'); a.rotation.z = -s * 0.35;
    put(head, ball, 'ink', s * 0.15, 0.45, 0.02, 0.07, 0.07, 0.07, 'noOutline');
  }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = group(body, s * 0.12, 0.28, -0.05);
    put(w, ball, 'wingFill', s * 0.24, 0.06, 0, 0.5, 0.06, 0.3);
    wings.push(w);
  }
  g.userData = {
    critter: spec.id, air: true, body, head, wings,
    tick(t) {
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.25 + Math.sin(t * 42) * 0.45); });
      body.rotation.z = Math.sin(t * 2.6) * 0.15;
    },
  };
  return g;
}
