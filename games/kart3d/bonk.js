// kart3d: Bonk and the hits drawn (docs/kart3d/PROJECT-PLAN.md, "The one item: Bonk"). The ball is the KayKit
// `ball_red` (the asset table's Bonk), rolling up the road; a small one rides on the back of a kart that holds one.
// A hit kart rocks from side to side for its wobble, never turning, with a ring of three stars over the driver's head;
// a bump squashes both karts for a moment. Stars, rock and squash are drawn in code. A rival looks at a kart that draws
// alongside it.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { TUNING } from './sim.js';

export const BONK = {
  file: 'kaykit-platformer/ball_red.gltf',
  ball: 1.3, held: 0.75, heldAt: [0, 1.45, -1.2], // metres across; where a held one rides on the kart
  pool: 4,                                         // balls drawn at once (one each)
  rock: 0.22, rockHz: 2.5, squash: 0.16,           // the wobble's rock (rad, times a second); a bump's squash
  stars: { n: 3, size: 0.34, ring: 0.75, over: 0.35, turn: 4, colour: '#ffd23f' },
  look: { side: 7, along: 4, turn: 0.7, ease: 6 }, // a kart this close beside it (m) turns a rival's head this far (rad)
};

const scaled = (src, across) => {
  const m = src.clone(true), size = new THREE.Box3().setFromObject(src).getSize(new THREE.Vector3());
  m.scale.setScalar(across / Math.max(size.x, size.y, size.z));
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return m;
};

// The balls on the road: a pool of clones, placed from the sim's balls each frame.
export function createBalls(scene, look, src, track) {
  const r = BONK.ball / 2;
  const pool = Array.from({ length: BONK.pool }, () => { const m = scaled(src, BONK.ball); m.visible = false; scene.add(look.swap(m)); return m; });
  return {
    update(balls) {
      pool.forEach((m, n) => {
        const b = balls[n];
        m.visible = !!b;
        if (!b) return;
        const rb = track.ribbons[b.r || 0], h = rb.samples[Math.min(rb.samples.length - 1, Math.round(b.d / rb.step) % rb.samples.length)].h; // a ball on a branch rolls along it (L1a left this for L1b)
        m.position.set(b.x, b.y + r, b.z);
        m.rotation.set(b.run / r, h, 0, 'YXZ'); // rolling
      });
    },
    get shown() { return pool.filter((m) => m.visible).length; },
  };
}

function starGeometry(size) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, q = i % 2 ? size * 0.45 : size; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); }
  return new THREE.ShapeGeometry(s);
}

// What a kart wears for Bonk: the held ball on its back and the stars over its driver. Returns { update, state }.
export function dressKart(kart, ballSrc) {
  const held = scaled(ballSrc, BONK.held);
  held.position.set(...BONK.heldAt); held.visible = false;
  kart.root.add(held);
  const S = BONK.stars, top = new THREE.Box3().setFromObject(kart.driver).max.y; // built at the origin
  const stars = new THREE.Mesh(mergeGeometries(Array.from({ length: S.n }, (_, i) => {
    const a = (i / S.n) * Math.PI * 2;
    return starGeometry(S.size).rotateY(a).translate(Math.sin(a) * S.ring, 0, Math.cos(a) * S.ring);
  })), new THREE.MeshBasicMaterial({ color: S.colour, side: THREE.DoubleSide }));
  stars.position.set(0, top + S.over, kart.driver.position.z);
  stars.visible = false;
  kart.root.add(stars);
  let roll = 0;
  return {
    // k: the sim's kart; t: the clock. Sets the kart's roll (read by game.js) and what it wears.
    update(k, t) {
      held.visible = k.item === 'bonk'; // the fill's power-ups show in the slot, not on the kart
      stars.visible = k.wobble > 0;
      if (stars.visible) stars.rotation.y = t * S.turn;
      roll = k.wobble > 0 ? Math.sin((TUNING.wobbleTime - k.wobble) * BONK.rockHz * Math.PI * 2) * BONK.rock * Math.min(1, k.wobble * 4) : 0; // in the wobble's own time
      return roll;
    },
    get state() { return { held: held.visible, stars: stars.visible, roll }; },
  };
}

// How far a rival turns its head towards the nearest kart drawn alongside it (rad, + is to its left; 0 for none).
export function headTurn(k, karts) {
  const L = BONK.look, fx = Math.sin(k.heading), fz = Math.cos(k.heading);
  let best = 0, bd = Infinity;
  for (const q of karts) {
    if (q === k) continue;
    const dx = q.x - k.x, dz = q.z - k.z, along = dx * fx + dz * fz, left = dx * fz - dz * fx, d = Math.hypot(dx, dz);
    if (Math.abs(along) < L.along && Math.abs(left) > 1 && Math.abs(left) < L.side && d < bd) { bd = d; best = Math.sign(left) * L.turn; }
  }
  return best;
}
