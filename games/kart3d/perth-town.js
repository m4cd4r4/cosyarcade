// kart3d: what stands beside the Perth city road (docs/kart3d/perth/PLAN.md): the baked map's buildings moved back off the road,
// boxes to close the gaps between them, the freeway under the big leap, the bell tower, the cranes, the stadium round the
// finish, piers, and where the trees go. Shapes only; perth-scene.js puts them in the scene. x east, z south, y up, metres.
import * as THREE from '../../vendor/three.module.js';
import { pointOn } from './graph.js';
import { inRing } from './perth-ground.js';
import { seeded } from './sim.js';
import { Shape, CARD, COLOURS, WHOLE } from './perth-card.js';

export const TOWN = {
  chunk: 260,                 // the city is drawn in squares this wide, so what is behind the camera costs nothing
  clear: 4.2, clearSide: 3,   // walls stand at least this far off the road's edge, and off a side way's
  window: 5,                  // metres to a window
  dressed: 110,               // buildings this near the road get tape and labels
  bowl: { in: 70, out: 100, top: 105, high: 30, rows: 5, seats: 72, gate: 0.27, past: 42, clear: 122 }, // the stadium: its middle is `past` metres after the finish
  trees: 430,
  bell: [-300, 285],          // the bell tower, on a raft of its own out in the water: straight ahead as the road comes down to the Quay
};
// Which part of the road a spot belongs to, for its paint: the park, the towers, the Quay, the river drive, the river path on.
export function districtAt(track, x, z) {
  const P = track.places, n = track.land.near(x, z, 60); if (n && n.R.id) return ['', 'park', 'towers', 'river'][n.R.id];
  if (n) { const d = n.s.d; return d < P.drop.d + 50 ? 'park' : d < P.quay.d - 190 ? 'towers' : d < P.quay.d + 420 ? 'quay' : d < P.path.d ? 'river' : 'path'; }
  return x < -330 ? 'towers' : x < 60 ? 'quay' : x < 900 ? 'river' : 'path';
}
const C = (h) => new THREE.Color(h), PARTY = COLOURS.party.map(C), PALE = C(COLOURS.pale), TAU = Math.PI * 2;

export function bowlAt(track, T = TOWN.bowl) { const p = pointOn(track.graph.main, track.finishAt + T.past, 0), q = pointOn(track.graph.main, track.finishAt - 34, 0); return { x: p.x, z: p.z, y: p.s.y - 0.5, gate: Math.atan2(q.z - p.z, q.x - p.x) }; }

// Every building: { ring, foot, base, top, near }. Its walls are moved back off the roads; one that would still stand on a road
// is left out, and so is what the stadium's own bowl covers.
export function buildings(track, T = TOWN) {
  const L = track.land, bowl = bowlAt(track), out = [], roads = track.graph.ribbons.flatMap((R) => R.samples.filter((_, i) => i % 3 === 0));
  const room = (n) => (n.R.id ? T.clearSide : T.clear);
  const free = (ring) => {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs) - 14, x1 = Math.max(...xs) + 14, z0 = Math.min(...zs) - 14, z1 = Math.max(...zs) + 14;
    for (const s of roads) if (s.x > x0 && s.x < x1 && s.z > z0 && s.z < z1) for (const l of [-s.hw, 0, s.hw]) if (inRing(ring, s.x - Math.cos(s.h) * l, s.z + Math.sin(s.h) * l)) return false;
    return ring.every((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4); for (let k = 0; k < n; k++) { const e = L.near(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, 12); if (e && e.edge < 2.4) return false; } return true; });
  };
  for (const b of track.map.buildings) {
    let ring = []; for (let i = 1; i < b.length; i += 2) ring.push([b[i], b[i + 1]]);
    if (ring.some(([x, z]) => Math.hypot(x - bowl.x, z - bowl.z) < T.bowl.clear)) continue;
    let gap = 999;
    ring = ring.map(([x, z]) => {
      const n = L.near(x, z, T.dressed); if (!n) return [x, z];
      gap = Math.min(gap, n.edge); if (n.edge >= room(n)) return [x, z];
      const dx = x - n.s.x, dz = z - n.s.z, d = Math.hypot(dx, dz) || 1, k = (n.s.hw + room(n) + 0.1) / d; return [n.s.x + dx * k, n.s.z + dz * k];
    });
    if (gap < 20 && !free(ring)) continue;
    const ys = ring.map(([x, z]) => L.at(x, z)), base = Math.max(1, ys.reduce((s, v) => s + v, 0) / ys.length);
    out.push({ ring, foot: Math.min(...ys) - 1, base, top: base + Math.max(6, b[0]), near: gap });
  }
  // boxes between them, where the road runs through the towers and the lanes
  const r = seeded(11), G = track.graph, P = track.places, runs = [[G.main, P.drop.d + 85, P.quay.d + 160, [14, 40], 1.2], [G.ribbons[2], 24, G.ribbons[2].length - 60, [9, 22], 1.2], [G.main, P.quay.d + 370, P.path.d + 270, [6, 15], 46]], had = out.length;
  for (const [R, from, to, [lo, hi], gap] of runs) for (const e of [-1, 1]) for (let d = from; d < to;) {
    const w = 11 + r() * 7, deep = 11 + r() * 7, p = pointOn(R, d + w / 2, 0), l = e * (p.s.hw + (R.id ? T.clearSide : T.clear) + 0.3 + deep / 2), m = pointOn(R, d + w / 2, l), h = p.s.h;
    const at = (a, b) => [m.x + Math.sin(h) * a - Math.cos(h) * b, m.z + Math.cos(h) * a + Math.sin(h) * b], ring = [at(-w / 2, -deep / 2), at(w / 2, -deep / 2), at(w / 2, deep / 2), at(-w / 2, deep / 2)], test = [...ring, [m.x, m.z], at(0, -deep / 2), at(0, deep / 2)];
    const ok = test.every(([x, z]) => !L.water(x, z) && L.near(x, z, 12)?.edge !== undefined ? L.near(x, z, 12).edge > 2.6 : !L.water(x, z)) && !out.some((b) => Math.abs(b.ring[0][0] - m.x) < 140 && Math.abs(b.ring[0][1] - m.z) < 140 && (test.some(([x, z]) => inRing(b.ring, x, z)) || b.ring.some(([x, z]) => inRing(ring, x, z))));
    if (ok) { const y = L.at(m.x, m.z); out.push({ ring, foot: y - 3, base: y, top: y + lo + r() * (hi - lo), near: 4 }); d += w + gap * (gap > 2 ? 0.5 + r() : 1); } else d += 4;
  }
  return { list: out, mapped: had, added: out.length - had };
}

// The walls with whole windows (eight to a tile), the lid, and what makes it a box: tape on the corners, flaps, a label.
function box(S, b, r, paint) {
  const T = TOWN, n = b.ring.length, turn = b.ring.reduce((s, p, i) => { const q = b.ring[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  const wall = C(paint[Math.floor(r() * paint.length)]).multiplyScalar(0.92 + r() * 0.13), lid = C(COLOURS.roof), card = C(COLOURS.walls[1]), tape = C(COLOURS.tape), face = CARD.faces[Math.floor(r() * 3)];
  const rows = Math.max(1, Math.round((b.top - b.base) / T.window)), U0 = Math.floor(r() * 8), V0 = Math.floor(r() * 8), low = ((b.foot - b.base) / (b.top - b.base)) * rows, close = b.near < T.dressed, high = b.top - b.base;
  const flaps = n === 4 && high < 60 && r() < 0.6;
  for (let i = 0; i < n; i++) {
    const p = b.ring[i], q = b.ring[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.5) continue;
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, N = [uz * turn, 0, -ux * turn], cols = Math.max(1, Math.round(L / T.window)), u = (c, v) => [(U0 + c) / 8, (V0 + v) / 8];
    S.quad([p[0], b.foot, p[1]], [q[0], b.foot, q[1]], [q[0], b.top, q[1]], [p[0], b.top, p[1]], N, L < 2.5 ? [[0, 0], [0.1, 0], [0.1, 3], [0, 3]] : [u(0, low), u(cols, low), u(cols, rows), u(0, rows)], wall, L < 2.5 ? CARD.sheet : face);
    const X = (t, y, o) => [p[0] + ux * t + N[0] * o, y, p[1] + uz * t + N[2] * o];
    if (close && L > 6) for (const [a, c] of [[-0.1, 1.4], [L - 1.4, L + 0.1]]) S.quad(X(a, b.foot, 0.12), X(c, b.foot, 0.12), X(c, b.top, 0.12), X(a, b.top, 0.12), N, [[0, 0], [0.1, 0], [0.1, 3], [0, 3]], tape);
    if (close && L > 15 && r() < 0.42) {
      const w = Math.min(14, L * 0.5), a = 2 + r() * (L - w - 4), y = b.base + 4 + r() * 6, tilt = (r() - 0.5) * 0.9;
      if (y + w < b.top - 1) S.quad(X(a, y, 0.22), X(a + w, y + tilt, 0.22), X(a + w, y + w + tilt, 0.22), X(a, y + w, 0.22), N, ux * -N[2] + uz * N[0] > 0 ? [WHOLE[1], WHOLE[0], WHOLE[3], WHOLE[2]] : WHOLE, PALE, CARD.label);
    }
    if (flaps) { const f = Math.min(b.near < 14 && high < 18 ? 2.4 : 8, L * 0.4), up = 0.15 + r() * 0.75, o = [N[0] * f * Math.cos(up), f * Math.sin(up), N[2] * f * Math.cos(up)], ix = ux * f * 0.12, iz = uz * f * 0.12; S.quad([p[0], b.top, p[1]], [q[0], b.top, q[1]], [q[0] + o[0] - ix, b.top + o[1], q[1] + o[2] - iz], [p[0] + o[0] + ix, b.top + o[1], p[1] + o[2] + iz], [-N[0] * Math.sin(up), Math.cos(up), -N[2] * Math.sin(up)], [[0, 0], [L / 10, 0], [L / 10, f / 5], [0, f / 5]], card); }
  }
  const V = b.ring.map((p) => new THREE.Vector2(p[0], p[1]));
  for (const t of THREE.ShapeUtils.triangulateShape(V, [])) { const P = t.map((k) => [V[k].x, b.top, V[k].y]), Q = t.map((k) => [V[k].x / 10, V[k].y / 5]); S.tri(P[0], P[1], P[2], [0, 1, 0], Q[0], Q[1], Q[2], lid); }
  if (!flaps && n === 4 && close) { const [a, c] = [[0, 1], [2, 3]].map(([i, j]) => [(b.ring[i][0] + b.ring[j][0]) / 2, (b.ring[i][1] + b.ring[j][1]) / 2]), L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = (-(c[1] - a[1]) / L) * 1.4, z = ((c[0] - a[0]) / L) * 1.4, y = b.top + 0.12; S.quad([a[0] - x, y, a[1] - z], [a[0] + x, y, a[1] + z], [c[0] + x, y, c[1] + z], [c[0] - x, y, c[1] - z], [0, 1, 0], [[0, 0], [0.1, 0], [0.1, 3], [0, 3]], tape); }
}

// The freeway in its cutting under the leap: { line(s) -> [x, y, z, yaw], long }, for the cars; its road and its two tunnel mouths.
function freeway(S, F) {
  const at = (s, l, y = 0) => [F.x + F.ax * s - F.az * l, F.y + y, F.z + F.az * s + F.ax * l], yaw = Math.atan2(F.ax, F.az), grey = C('#6f7480'), white = C('#f7f1e4'), dark = C('#2c2433');
  S.quad(at(-F.long, -9, 0.2), at(F.long, -9, 0.2), at(F.long, 9, 0.2), at(-F.long, 9, 0.2), [0, 1, 0], [[0, 0], [30, 0], [30, 3], [0, 3]], grey);
  for (let s = -F.long + 6; s < F.long; s += 14) for (const l of [-4.5, 4.5]) S.quad(at(s, l - 0.2, 0.26), at(s + 6, l - 0.2, 0.26), at(s + 6, l + 0.2, 0.26), at(s, l + 0.2, 0.26), [0, 1, 0], WHOLE, white);
  for (const e of [-1, 1]) {
    const [x, y, z] = at(e * (F.long + 5), 0); S.box(x, y - 1, z, 36, 14, 12, yaw, C(COLOURS.walls[1]));
    const n = [-F.ax * e, 0, -F.az * e], s = e * (F.long - 1.1); for (const l of [-4.8, 4.8]) S.quad(at(s, l - 4, 0.2), at(s, l + 4, 0.2), at(s, l + 4, 7.5), at(s, l - 4, 7.5), n, WHOLE, dark);
  }
  return { long: F.long, line: (s, l) => [...at(s, l, 0.2), yaw] };
}

function bellTower(S, x, y, z, yaw) { // two curved sails round a thin spire: our own shape
  const green = C('#5fa08f'), k = Math.cos(yaw), s = Math.sin(yaw);
  for (const e of [-1, 1]) for (let i = 0; i < 8; i++) {
    const w = (t) => 17 * (1 - t) ** 1.6 * e + 2 * e, A = (t, o) => [x + k * w(t) + s * 15 * o * (1 - t * 0.75), y + 6 + t * 62, z - s * w(t) + k * 15 * o * (1 - t * 0.75)], f = i / 8, g = (i + 1) / 8;
    S.quad(A(f, -1), A(f, 1), A(g, 1), A(g, -1), [k * e, 0.3, -s * e], [[0, f * 9], [1.5, f * 9], [1.5, g * 9], [0, g * 9]], green);
  }
  S.box(x, y, z, 5, 74, 5, yaw, C('#e0604a')); S.box(x, y + 74, z, 1.6, 22, 1.6, yaw, C('#f2b63c')); S.box(x, y, z, 26, 14, 20, yaw, C(COLOURS.walls[4]), { tile: CARD.lamp });
}

export function crane(S, x, y, z, yaw, high, reach) { // a mast, a jib with a weight behind, a crate on a string
  const c = C('#f0c04f'), s = Math.sin(yaw), k = Math.cos(yaw);
  S.box(x, y, z, 2.2, high, 2.2, yaw, c); S.box(x + s * reach * 0.38, y + high, z + k * reach * 0.38, 1.6, 1.8, reach * 1.3, yaw, c, { base: true });
  S.box(x - s * reach * 0.22, y + high - 3, z - k * reach * 0.22, 3.4, 3.4, 4, yaw, C(COLOURS.walls[0]), { base: true }); S.box(x, y + high - 4, z, 3.4, 4, 3.4, yaw, PALE, { tile: CARD.lamp });
  const px = x + s * reach * 0.9, pz = z + k * reach * 0.9, drop = high * 0.3; S.box(px, y + high - drop, pz, 0.18, drop, 0.18, yaw, PALE); S.box(px, y + high - drop - 4, pz, 5, 4, 5, yaw + 0.4, C(COLOURS.walls[3]), { tile: CARD.label, base: true });
}

function stadium(S, track, r) { // a bowl round the finish, full of paper people, with a gap to drive in by
  const B = TOWN.bowl, b = bowlAt(track), n = B.seats, wood = [C('#c98a55'), C('#dfa469')], step = (B.out - B.in) / B.rows, rise = (B.high - 5) / B.rows, crowd = [...PARTY, C('#8c6bb1'), C('#e79a3c')];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = ((i + 1) / n) * TAU, mid = (a + c) / 2, off = Math.abs(Math.atan2(Math.sin(mid - b.gate), Math.cos(mid - b.gate))), gate = off < B.gate, V = (t, q, h) => [b.x + Math.cos(t) * q, b.y + h, b.z + Math.sin(t) * q], N = [Math.cos(mid), 0, Math.sin(mid)], back = N.map((v) => -v), lo = gate ? 17 : -3;
    S.quad(V(a, B.top, lo), V(c, B.top, lo), V(c, B.top + 5, B.high), V(a, B.top + 5, B.high), N, [[i * 0.9, 0], [i * 0.9 + 0.9, 0], [i * 0.9 + 0.9, 6], [i * 0.9, 6]], wood[i % 2]);
    S.quad(V(a, B.in + 8, B.high - 1), V(c, B.in + 8, B.high - 1), V(c, B.top + 7, B.high + 1), V(a, B.top + 7, B.high + 1), [0, -1, 0], [[0, 0], [0.6, 0], [0.6, 5], [0, 5]], PALE); // the roof
    if (gate) { S.quad(V(a, B.out, 17), V(c, B.out, 17), V(c, B.out, B.high), V(a, B.out, B.high), back, [[0, 0], [1, 0], [1, 3], [0, 3]], wood[i % 2]); continue; }
    S.quad(V(a, B.in, 0), V(c, B.in, 0), V(c, B.in, 2.6), V(a, B.in, 2.6), back, WHOLE, PARTY[(i >> 2) % 5]);
    for (let q = 0; q < B.rows; q++) {
      const ra = B.in + q * step, h = 2.6 + q * rise; S.quad(V(a, ra, h), V(c, ra, h), V(c, ra + step, h), V(a, ra + step, h), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], wood[q % 2]);
      S.quad(V(a, ra + step, h), V(c, ra + step, h), V(c, ra + step, h + rise), V(a, ra + step, h + rise), back, [[0, 0], [1, 0], [1, 1], [0, 1]], wood[(q + 1) % 2]);
      for (let k = 0; k < 3; k++) { if (r() < 0.12) continue; // a person: a round-shouldered tag with a head
        const t = a + ((k + 0.5) / 3) * (c - a), w = 0.011, col = crowd[Math.floor(r() * crowd.length)], skin = C(['#e8c39a', '#b98258', '#7c4f32', '#f3d7b6'][Math.floor(r() * 4)]), f = ra + step * 0.55;
        S.quad(V(t - w, f, h), V(t + w, f, h), V(t + w * 0.8, f, h + 2.5), V(t - w * 0.8, f, h + 2.5), back, WHOLE, col); S.quad(V(t - w * 0.5, f - 0.1, h + 2.3), V(t + w * 0.5, f - 0.1, h + 2.3), V(t + w * 0.5, f - 0.1, h + 3.8), V(t - w * 0.5, f - 0.1, h + 3.8), back, WHOLE, skin); }
    }
  }
  for (const t of [0.8, 2.36, 3.93, 5.5]) { const a = b.gate + t, x = b.x + Math.cos(a) * (B.top + 9), z = b.z + Math.sin(a) * (B.top + 9), yaw = Math.atan2(b.x - x, b.z - z); S.box(x, b.y - 2, z, 2, 50, 2, yaw, PALE); S.box(x, b.y + 46, z, 14, 9, 1.4, yaw, C(COLOURS.walls[0]), { tile: CARD.lamp, base: true }); }
}

function piers(S, track) { // legs under every bridge; under the floating way, crates that float
  const roads = track.graph.ribbons.flatMap((R) => R.samples.filter((_, i) => i % 3 === 0)), pale = C(COLOURS.roof), tint = [C('#d8574a'), C('#f0c04f'), C('#4c8fc9')];
  for (const R of track.graph.ribbons) {
    const raft = R.name === 'river'; let n = 0;
    for (let d = 8; d < R.length; d += raft ? 11 : 17) {
      const p = pointOn(R, d, 0), s = p.s; if (!s.bridge || s.gap || s.mouth) continue;
      const foot = track.groundAt(s.x, s.z), wet = track.land.water(s.x, s.z); if (roads.some((o) => o.y < s.y - 3 && Math.hypot(o.x - s.x, o.z - s.z) < o.hw + 4)) continue;
      if (raft && wet) { S.box(s.x, -1.2, s.z, s.hw * 2 + 2.6, s.base + 1.2, 8, s.h, tint[n++ % 3], { lid: true }); continue; }
      for (const l of [-0.62, 0.62]) { const q = pointOn(R, d, l * s.hw); S.box(q.x, foot - 1, q.z, 2.2, Math.max(1, s.base - foot + 1), 1.6, s.h, pale, { lid: false }); }
    }
  }
}

// The whole town as squares: { squares: [{ shape }], freeway, stats }. A square holds everything whose first corner is in it.
export function town(track) {
  const r = seeded(7), squares = new Map(), square = (x, z) => { const k = `${Math.floor(x / TOWN.chunk)},${Math.floor(z / TOWN.chunk)}`; if (!squares.has(k)) squares.set(k, new Shape()); return squares.get(k); };
  const { list, mapped, added } = buildings(track); for (const b of list) box(square(...b.ring[0]), b, r, COLOURS.paint[districtAt(track, ...b.ring[0])] || COLOURS.paint.towers);
  const F = track.land.freeway, road = freeway(square(F.x, F.z), F), R0 = track.graph.main, L = track.land;
  for (const g of track.graph.gaps.filter((q) => q.r === 0)) for (const [i, y] of [[g.lip, 1], [g.land, 1]]) { const s = R0.samples[i], e = i === g.lip ? -1.6 : 1.6, foot = L.at(s.x, s.z) - 3; square(s.x, s.z).box(s.x + Math.sin(s.h) * e, foot, s.z + Math.cos(s.h) * e, s.hw * 2 + 2.4, s.y - foot + y - 1.4, 3, s.h, C(COLOURS.walls[0])); } // the two ends of the leap stand on boxes
  { const [x, z] = TOWN.bell, S = square(x, z); S.box(x, L.at(x, z), z, 46, 1.6 - L.at(x, z), 38, 0.2, C(COLOURS.roof)); bellTower(S, x, 1.6, z, 0.95); }
  const spot = (d, lat) => { const p = pointOn(R0, d, lat); return [p.x, L.at(p.x, p.z), p.z, p.h]; };
  for (const [d, lat, turn, high] of [[1105, 62, -2.2, 66], [1420, -70, 1.1, 74], [2700, 48, -1.7, 44]]) { const [x, y, z, h] = spot(d, lat); if (y > 0) crane(square(x, z), x, y, z, h + turn, high, 34); }
  { const b = bowlAt(track); stadium(square(b.x, b.z), track, r); }
  piers(square(200, 400), track);
  return { squares: [...squares.values()].filter((s) => s.p.length), freeway: road, list, stats: { mapped, added } };
}

// Places for trees: an avenue down the first stretch, then the parks; never on a road, in the water or in a building.
export function treeSpots(track, list, seed = 4) {
  const r = seeded(seed), L = track.land, G = track.graph, R = G.main, out = [], bowl = bowlAt(track);
  const free = (x, z, apart) => { const n = L.near(x, z, 14); return !(n && n.edge < 3.4) && !L.water(x, z) && Math.abs((x - L.freeway.x) * L.freeway.az - (z - L.freeway.z) * L.freeway.ax) > 24 && Math.hypot(x - bowl.x, z - bowl.z) > TOWN.bowl.clear && !out.some((t) => Math.abs(t.x - x) < apart && Math.abs(t.z - z) < apart) && !list.some((b) => Math.abs(b.ring[0][0] - x) < 90 && Math.abs(b.ring[0][1] - z) < 90 && inRing(b.ring, x, z)); };
  const add = (x, z, s) => out.push({ x, y: L.at(x, z), z, s, turn: r() * 6 });
  for (let d = 6; d < 590; d += 15) for (const e of [-1, 1]) { const p = pointOn(R, d, e * (R.samples[0].hw + 5.5 + r() * 2)); if (free(p.x, p.z, 7)) add(p.x, p.z, 1.25 + r() * 0.5); }
  for (let k = 0; k < 9000 && out.length < TOWN.trees; k++) {
    const W = G.ribbons[r() < 0.75 ? 0 : 1], s = W.samples[Math.floor(r() * W.samples.length)], a = r() * TAU, d = 14 + r() * 110, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
    if (L.garden(x, z) && free(x, z, 9)) add(x, z, 0.7 + r() * 0.7);
  }
  for (let d = 2300; d < 4100; d += 26) { const p = pointOn(R, d, (d % 52 ? 1 : -1) * (R.samples[0].hw + 7 + r() * 5)); if (free(p.x, p.z, 9)) add(p.x, p.z, 0.8 + r() * 0.5); } // along the river
  return out;
}
