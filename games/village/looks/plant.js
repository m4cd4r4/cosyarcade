// The small things that grow by the hundred on an island with a look: where they stand, and how they answer the cat.
//   plan(o)       flower beds beside the paths, tufts of grass, a line of small things for a kerb. The same every time.
//   grow(swarms)  puts them up. Only what is near enough to be in the picture is drawn; a flower the cat passes opens and stays
//                 open, and leans away from it.
import * as THREE from '../../../vendor/three.module.js';
import { place } from '../../../shared/looks/stuff.js';
import { TAU, mix, spring, seeded } from '../../../shared/looks/maths.js';

// names: the kinds of flower, hues[name]: their colours; ways: [{ w, pts }]; toWay(x, z): metres to the nearest path; free(x, z, room);
// ground(x, z); kerbHues; wide: how far across the island is, step: every so many points of a path a kerb piece on both sides
export function plan({ names, hues, ways, toWay, free, ground, kerbHues, beds: many = 44, tufts: tall = 185, wide = 72, step = 3 }) {
  const q = seeded(41), beds = [], items = Object.fromEntries(names.map((k) => [k, []])), at = () => (q() - 0.5) * wide;
  for (let tries = 0; beds.length < many && tries < 3000; tries++) { const x = at(), z = at(), d = toWay(x, z); if (d < 1.1 || d > 6.5 || !free(x, z, 1.5) || beds.some(([a, b]) => Math.hypot(a - x, b - z) < 4.6)) continue; beds.push([x, z]); }
  beds.forEach(([x, z], b) => {
    const kind = names[b % 3], other = names[(b + 1) % 3], n = 8 + ((q() * 5) | 0);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, r = 0.52 * Math.sqrt(i) * (0.95 + q() * 0.35), u = x + Math.cos(a) * r * 1.25, v = z + Math.sin(a) * r; if (toWay(u, v) < 0.3 || !free(u, v, 0.5)) continue;
      const k = i > n - 4 ? other : kind; items[k].push({ x: u, z: v, y: ground(u, v), s: 0.85 + q() * 0.4, yaw: (q() - 0.5) * 1.1, hex: hues[k][(b + (i % 5 === 0 ? 1 : 0)) % 3], open: -1, seed: q() * 9 });
    }
  });
  const tufts = []; for (let i = 0; tufts.length < tall && i < 3000; i++) { const x = at(), z = at(); if (toWay(x, z) > 0.4 && free(x, z, 0.35)) tufts.push({ x, z, y: ground(x, z), s: 0.9 + q() * 0.7, yaw: q() * TAU, open: 0, seed: q() * 9 }); }
  const kerb = []; for (const y of ways) y.pts.forEach((p, i) => { if (i % step || !i) return; const o = y.pts[i - 1], dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) { const off = y.w + 0.42, x = p.x - (dz / l) * off * s, z = p.z + (dx / l) * off * s; if (toWay(x, z) > 0.3 && free(x, z, 0.1)) kerb.push({ x, z, y: ground(x, z) + 0.02, s: 0.75 + q() * 0.6, yaw: q() * TAU, open: 0, seed: 0, hex: kerbHues[(q() * kerbHues.length) | 0] }); } });
  return { items, tufts, kerb };
}

// swarms: [{ geo, mat, list, cast, tint, still }]   still: nothing about it moves
export function grow(swarms) {
  const group = new THREE.Group(), col = new THREE.Color(), m = new THREE.Matrix4();
  const all = swarms.filter((s) => s.list.length).map((s) => {
    const im = new THREE.InstancedMesh(s.geo, s.mat, s.list.length); im.castShadow = s.cast !== false; im.receiveShadow = true; im.frustumCulled = false; if (s.tint) im.setColorAt(0, new THREE.Color('#fff')); group.add(im);
    return { ...s, im };
  });
  group.userData.step = (t, cat, tall) => {
    const back = tall ? 48 : 40, side = tall ? 16 : 27;
    for (const s of all) {
      let c = 0;
      for (const p of s.list) {
        const dx = p.x - cat.x, dz = p.z - cat.z; if (dx < -side || dx > side || dz < -back || dz > 11) continue;
        const d = Math.hypot(dx, dz); let k = 1, lean = 0;
        if (!s.still) { if (p.open < 0 && d < 5.5) p.open = t + d * 0.05; k = p.open < 0 ? 0.62 : mix(0.62, 1, spring((t - p.open) / 0.9)); lean = d < 1.5 ? (1 - d / 1.5) * 0.85 : 0; }
        place(p.x, p.y, p.z, { yaw: p.yaw, pitch: (lean * dz) / (d || 1), roll: (-lean * dx) / (d || 1) + (s.still ? 0 : Math.sin(t * 1.7 + p.seed) * 0.05), s: p.s * (0.8 + 0.2 * k), sy: p.s * k * (1 - lean * 0.25) }, m);
        s.im.setMatrixAt(c, m); if (s.tint) s.im.setColorAt(c, col.set(p.hex)); c++;
      }
      s.im.count = c; s.im.visible = c > 0; s.im.instanceMatrix.needsUpdate = true; if (s.tint) s.im.instanceColor.needsUpdate = true;
    }
  };
  return group;
}
