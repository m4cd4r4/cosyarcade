// Cottesloe Beach, in 3D (cast plan wave 5: docs/cast/PROJECT-PLAN.md). Code-drawn pieces any game can reuse:
// the Indiana teahouse, Norfolk Island pines, limestone seawall and terraces, the groyne, the shark net with its
// sharks (only ever behind the net) and dolphins leaping offshore (scenery only, never hurt).
// Colours come from the Sky Hop Cottesloe art (games/platformer/levels.js theme 'cottesloe' and game.js
// indianaTeahouse / norfolkPine / cottesloeTerraces) and the shark and dolphin specs in shared/cast.
// Banned here (cast plan): no war memorial, no Noongar cultural designs.
// Each builder adds into a Merge (shared/places/merge.js), so a whole landmark is one mesh.
import { spec as sharkSpec } from '../cast/shark.js';
import { spec as dolphinSpec } from '../cast/dolphin.js';
import { Merge } from './merge.js';

export const spec = {
  id: 'cottesloe',
  name: 'Cottesloe',
  palette: {
    skyTop: '#4fb2f0', skyBot: '#d6f4ff',
    sea: '#22c3cf', seaDeep: '#1a8f9e', seaHi: '#d4fbfb', shallows: '#7fdfe2', foam: '#ffffff',
    sand: '#f7efd8', sandD: '#ecdcb4', sandWet: '#e2cf9f',
    grass: '#86bf62', grassD: '#79b657', grassHi: '#9fd37a',
    pine: '#2d5a3c', pineB: '#3e6b4a', pineC: '#335f40', trunk: '#6b4a32',
    cream: '#f1e4c6', creamD: '#d8c49c', white: '#fffdf6', sage: '#b7ceae', sageD: '#89a67e', window: '#7c95a0', arch: '#5d7480', awning: '#2f6fb8', steps: '#e9dcbc',
    limestone: '#b9b4a5', limestoneD: '#8f8a7c', limestoneL: '#cfcabb',
    road: '#8e95a3', roadB: '#9aa1ae', paradeLine: '#ffffff', building: '#f6f3ec', buildingB: '#ece6d8', glass: '#9fb6c4',
    timber: '#b5793c', timberD: '#a8692f', rock: '#8f8a7c', rockD: '#77736a',
    float: '#ffd21f', floatB: '#ffffff', post: '#6b4a32',
  },
  landmarks: ['Marine Parade', 'Indiana teahouse', 'Norfolk Island pines', 'the sand flat', 'the shoreline', 'the groyne', 'the shark net'],
  critters: ['dolphin', 'shark'],
  banned: ['war memorial', 'Noongar cultural designs'],
};
const P = spec.palette;

// A Norfolk Island pine: a tall straight trunk with tiers of level, drooping branches, narrowing to a point.
// (x, y, z) = the foot of the trunk; h = height in metres; R = a random 0..1 source (for its slight differences).
export function norfolkPine(m, x, y, z, h = 22, R = Math.random) {
  const tw = 0.55 + h * 0.012;
  m.add('cyl6', x, y + h * 0.5, z, tw, h, tw, P.trunk);
  const tiers = 7, cols = [P.pine, P.pineB, P.pineC];
  for (let k = 0; k < tiers; k++) {
    const u = k / (tiers - 1), ty = y + h * (0.28 + 0.66 * u), span = (1 - u * 0.82) * h * 0.36 + 1.2, rot = R() * Math.PI;
    const c = cols[(k + Math.floor(R() * 3)) % 3];
    // two crossed branches, each drooping at its tips
    for (const a of [0, Math.PI / 2]) {
      m.box(x, ty, z, span * 2, 0.7, 1.5, c, rot + a);
      for (const sg of [-1, 1]) {
        const dx = Math.cos(rot + a) * span * sg * 0.92, dz = -Math.sin(rot + a) * span * sg * 0.92;
        m.box(x + dx, ty - 0.55, z + dz, 1.6, 1.0, 1.8, c, rot + a);
      }
    }
  }
  m.add('cone5', x, y + h + 1.2, z, 1.6, 3.2, 1.6, P.pine);
}

// The Indiana teahouse, our own simple version (as Sky Hop draws it): cream two storeys, a ground floor of big
// round arches, white-framed upper windows with fan tops, a pale sage hipped roof with corner turrets and a central
// octagonal cupola, a blue awning, wide steps. (x, y, z) = middle of its base; front faces -x rotated by rot.
export function indianaTeahouse(m, x, y, z, rot = 0) {
  const W = 46, D = 20, g1 = 6.5, g2 = 5.5;
  const c = Math.cos(rot), s = Math.sin(rot);
  // local (along the front, up, out of the front) -> world
  const at = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const box = (lx, ly, lz, sx, sy, sz, col) => { const [wx, wy, wz] = at(lx, ly, lz); m.box(wx, wy, wz, sx, sy, sz, col, rot); };
  const add = (k, lx, ly, lz, sx, sy, sz, col) => { const [wx, wy, wz] = at(lx, ly, lz); m.add(k, wx, wy, wz, sx, sy, sz, col, rot); };
  box(0, g1 / 2, 0, W, g1, D, P.cream);                         // ground floor
  box(0, g1 + g2 / 2, 0, W - 0.6, g2, D - 0.6, P.cream);        // upper floor
  box(0, g1, D / 2 + 0.2, W + 0.8, 0.5, 0.8, P.white);          // cornices
  box(0, g1 + g2, D / 2 + 0.1, W + 0.8, 0.45, 0.8, P.white);
  // ground floor arches on the front: white piers, dark openings with round tops
  const n = 7, aw = (W - 4) / n;
  for (let k = 0; k < n; k++) {
    const lx = -W / 2 + 2 + aw * (k + 0.5);
    box(lx, 2.2, D / 2 + 0.05, aw - 1.4, 4.4, 0.3, P.arch);
    add('cyl10', lx, 4.4, D / 2 + 0.05, aw - 1.4, 0.3, aw - 1.4, P.arch);
    box(lx - aw / 2 + 0.35, 2.7, D / 2 + 0.1, 0.7, 5.4, 0.4, P.white);
  }
  // upper windows with fan tops
  for (let k = 0; k < 9; k++) {
    const lx = -W / 2 + 3 + k * ((W - 6) / 8);
    box(lx, g1 + 2.4, D / 2 - 0.15, 2.2, 3.0, 0.3, P.white);
    box(lx, g1 + 2.2, D / 2 - 0.05, 1.5, 2.2, 0.3, P.window);
  }
  // the blue awning over the middle arches, striped white
  for (let k = -5; k <= 5; k++) box(k * 1.9, g1 - 0.9, D / 2 + 1.4, 1.9, 0.35, 2.6, k % 2 ? P.awning : P.white);
  // hipped roof: three shrinking sage layers
  for (let k = 0; k < 3; k++) box(0, g1 + g2 + 0.6 + k * 1.1, 0, W - 2 - k * 7, 1.2, D - 2 - k * 5, k === 2 ? P.sageD : P.sage);
  // corner turrets with pointed roofs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(sx * (W / 2 - 2), g1 + g2 + 1.6, sz * (D / 2 - 2), 3.2, 3.2, 3.2, P.cream);
    add('cone4', sx * (W / 2 - 2), g1 + g2 + 4.2, sz * (D / 2 - 2), 4.4, 2.6, 4.4, P.sage);
  }
  // the octagonal cupola: drum, little windows, dome, finial
  add('cyl8', 0, g1 + g2 + 5.2, 0, 6, 3.6, 6, P.cream);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; box(Math.cos(a) * 2.9, g1 + g2 + 5.2, Math.sin(a) * 2.9, 0.9, 1.6, 0.9, P.window); }
  add('dome10', 0, g1 + g2 + 7.0, 0, 6.6, 6.6, 6.6, P.sage);
  add('cyl6', 0, g1 + g2 + 10.6, 0, 0.3, 1.6, 0.3, P.sageD);
  add('sphere6', 0, g1 + g2 + 11.5, 0, 0.7, 0.7, 0.7, P.sageD);
  // wide steps down in front
  for (let k = 0; k < 4; k++) box(0, 0.25 + k * 0.0, D / 2 + 2 + k * 0.9, 14 + k * 3, 0.5, 0.9, P.steps);
}

// Limestone block face on one edge, from (ax, az) to (bx, bz), y0 to y1, facing the side 'out' (+1 = left of a->b).
export function limestoneWall(m, ax, az, bx, bz, y0, y1, out = 1) {
  const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, nx = -tz * out, nz = tx * out;
  const rows = Math.max(1, Math.round((y1 - y0) / 1.5)), rh = (y1 - y0) / rows, bw = 3;
  const ry = Math.atan2(tx, tz) + Math.PI / 2;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw * 0.5;
    for (let d = -off; d < len; d += bw) {
      const a = Math.max(0, d), b = Math.min(len, d + bw); if (b - a < 0.3) continue;
      const mid = (a + b) / 2, k = (r * 7 + Math.floor(d / bw) * 3) % 3;
      m.box(ax + tx * mid + nx * 0.3, y0 + rh * (r + 0.5), az + tz * mid + nz * 0.3, b - a - 0.12, rh - 0.12, 0.6, [P.limestone, P.limestoneL, P.limestoneD][k], ry);
    }
  }
}

// Stepped grass terraces on limestone walls along one edge (the Indiana terraces), stepping up to height top.
export function terraces(m, ax, az, bx, bz, top, out = 1, tiers = 4) {
  const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, nx = -tz * out, nz = tx * out;
  const ry = Math.atan2(tx, tz) + Math.PI / 2, th = top / tiers, step = 2.2;
  for (let k = 0; k < tiers - 1; k++) {
    const y1 = th * (k + 1), o = step * (tiers - 1 - k);
    const cx = (ax + bx) / 2 + nx * (o - step / 2), cz = (az + bz) / 2 + nz * (o - step / 2);
    m.box(cx, y1 / 2, cz, len, y1, step, P.limestone, ry);
    m.box(cx, y1 + 0.15, cz, len, 0.3, step, P.grassD, ry);
  }
}

// The groyne: a line of big rocks from a to b (in the water), each a little different.
export function groyne(m, ax, az, bx, bz, R = Math.random) {
  const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 3.2);
  for (let k = 0; k <= n; k++) {
    const u = k / n, x = ax + (bx - ax) * u + (R() - 0.5) * 3, z = az + (bz - az) * u + (R() - 0.5) * 5;
    const s = 3 + R() * 3;
    m.box(x, -1.4 + s * 0.15, z, s, s * 0.5, s * 0.9, R() > 0.5 ? P.rock : P.rockD, R() * 3, (R() - 0.5) * 0.4, (R() - 0.5) * 0.4);
  }
}

// The shark net: posts and a line of floats along a polyline in the sea.
export function sharkNet(m, pts, waterY = -0.5) {
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 3);
    for (let k = 0; k < n; k++) {
      const u = k / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      m.add('sphere6', x, waterY + 0.25, z, 1.1, 0.8, 1.1, k % 2 ? P.float : P.floatB);
      if (k % 6 === 0) m.add('cyl5', x, waterY + 1.0, z, 0.35, 3, 0.35, P.post);
    }
  }
}

// A shark: body, dorsal fin, tail, little eyes. Nose along +z, length about 6 m. (One mesh, animated by its owner.)
export function sharkGeometry(THREE) {
  const m = new Merge(THREE), S = sharkSpec.palette;
  m.add('sphere10', 0, 0, 0, 1.6, 1.3, 6, S.body);
  m.add('sphere8', 0, -0.25, 0.3, 1.2, 0.8, 4.8, S.belly);
  m.box(0, 1.2, -0.3, 0.25, 1.9, 1.5, S.fin, 0, -0.35);
  m.box(0, 0.4, -3.4, 0.25, 2.0, 1.2, S.fin, 0, 0.5);
  m.box(0.9, 0, 0.3, 1.6, 0.18, 1.0, S.fin, 0.3, 0, -0.3); m.box(-0.9, 0, 0.3, 1.6, 0.18, 1.0, S.fin, -0.3, 0, 0.3);
  for (const sx of [-1, 1]) m.add('sphere6', sx * 0.6, 0.25, 2.3, 0.28, 0.28, 0.28, S.pupil);
  const g = m.geometry(); m.dispose(); return g;
}
// A dolphin: a sleek body, beak, dorsal fin, flukes. Nose along +z, about 3.6 m.
export function dolphinGeometry(THREE) {
  const m = new Merge(THREE), D = dolphinSpec.palette;
  m.add('sphere10', 0, 0, 0, 1.1, 1.0, 3.6, D.dolphin);
  m.add('sphere8', 0, -0.25, 0.2, 0.8, 0.6, 3.0, D.ring);
  m.add('cyl6', 0, -0.05, 2.0, 0.3, 0.9, 0.3, D.dolphin, 0, Math.PI / 2);
  m.box(0, 0.75, -0.2, 0.2, 1.0, 0.9, D.dolphin, 0, -0.5);
  m.box(0, 0, -1.95, 1.6, 0.16, 0.6, D.dolphin);
  for (const sx of [-1, 1]) m.add('sphere6', sx * 0.36, 0.15, 1.25, 0.16, 0.16, 0.16, '#10202a');
  const g = m.geometry(); m.dispose(); return g;
}

// Sharks cruising to and fro behind the net and dolphins leaping offshore. Returns { group, update(t) }.
// sharks: [[x, z], ...] centre of each patrol; dolphins: [[x, z], ...] where each pod leaps. All far out at sea.
export function seaLife(THREE, material, { sharks = [], dolphins = [], waterY = -0.5, patrol = 40 } = {}) {
  const group = new THREE.Group();
  const sg = sharkGeometry(THREE), dg = dolphinGeometry(THREE);
  const S = sharks.map(([x, z], k) => { const o = new THREE.Mesh(sg, material); o.castShadow = false; o.scale.setScalar(1.5); group.add(o); return { o, x, z, ph: k * 2.1 }; });
  const D = dolphins.map(([x, z], k) => { const o = new THREE.Mesh(dg, material); o.castShadow = false; o.rotation.order = 'YXZ'; o.scale.setScalar(1.6); group.add(o); return { o, x, z, ph: k * 1.7 }; });
  group.userData.geos = [sg, dg];
  function update(t) {
    for (const s of S) { // along the net (north-south), the fin just out of the water
      const u = Math.sin(t * 0.18 + s.ph), dir = Math.cos(t * 0.18 + s.ph) >= 0 ? 1 : -1;
      s.o.position.set(s.x + Math.sin(t * 0.5 + s.ph) * 2, waterY - 0.75 + Math.sin(t * 1.3 + s.ph) * 0.12, s.z + u * patrol);
      s.o.rotation.set(0, dir > 0 ? 0 : Math.PI, Math.sin(t * 1.1 + s.ph) * 0.08);
    }
    for (const d of D) { // a leap every 4.5 s: out of the water in an arc and back in nose first
      const per = 4.5, k = ((t + d.ph) % per) / per, leap = k < 0.42, u = leap ? k / 0.42 : 0;
      const run = ((t + d.ph) / per) | 0, dir = run % 2 ? 1 : -1;
      d.o.visible = leap;
      d.o.position.set(d.x + Math.sin(run) * 6, waterY + Math.sin(Math.PI * u) * 6 - 0.8, d.z + dir * (u - 0.5) * 22);
      d.o.rotation.set(-Math.cos(Math.PI * u) * 0.9, dir > 0 ? 0 : Math.PI, 0); // nose up on the way out, down on the way in
    }
  }
  return { group, update, sharks: S, dolphins: D };
}
