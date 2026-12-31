// kart3d: Meadow Isle's ground and what grows on it (docs/kart3d/PROJECT-PLAN.md, "Islands wake up", W4). Pure sums: no
// three.js, no DOM. The ground climbs with the road and rises into low hills beside it, so the road runs through the wood
// and not past it; it never comes over any road. Trees stand from a few metres off the blocks, small plants nearer.
import { seeded } from './sim.js';

export const GROUND = {
  cell: 4, below: 0.35,          // grid size; how far under a road's edge the ground lies
  flat: 5, roll: 20, hill: 3.4,  // metres past a road's edge that stay level with it, then roll up to a hill this high
  edge: 0.16,                    // the last share of the island, over which it all comes down to the flat rim
  open: 2.4,                     // under a raised causeway the ground lies this far down, so its open edge is an edge
};
const smooth = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };

// How deep inside the island (x, z) is: 1 at a blob's middle, 0 at the rim, below 0 off it.
export const inside = (isl, x, z) => Math.max(...isl.blobs.map(([bx, bz, rx, rz]) => 1 - Math.hypot((x - bx) / rx, (z - bz) / rz)));

// Ground heights for an island: { at(x, z) -> y, road(x, z) -> metres to the nearest road's edge }.
export function ground(track, isl, G = GROUND) {
  const near = [];
  for (const R of track.graph.ribbons) for (let i = 0; i < R.samples.length; i += 2) {
    const s = R.samples[i];
    if (inside(isl, s.x, s.z) > -0.3 && !s.gap) near.push({ x: s.x, z: s.z, hw: s.hw, y: s.y - (s.open ? G.open : G.below) });
  }
  const road = (x, z) => { let m = Infinity; for (const s of near) m = Math.min(m, Math.hypot(s.x - x, s.z - z) - s.hw); return m; };
  const wave = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.071 + 1.3) + 0.25 * Math.cos(z * 0.083 + x * 0.02);
  return {
    road,
    at(x, z) {
      let sum = 0, w = 0, edge = Infinity, low = Infinity;
      for (const s of near) {
        const e = Math.max(0, Math.hypot(s.x - x, s.z - z) - s.hw), k = 1 / (0.6 + e) ** 3;
        sum += s.y * k; w += k; edge = Math.min(edge, e);
        if (e < G.flat) low = Math.min(low, s.y); // beside two roads: the lower one wins
      }
      if (!w) return isl.h;
      const rim = smooth(inside(isl, x, z) / G.edge), hill = G.hill * wave(x, z) * smooth((edge - G.flat) / G.roll);
      return Math.max(isl.h, Math.min(low, isl.h + (sum / w + hill - isl.h) * (edge < G.flat ? 1 : rim)));
    },
  };
}

// The wood: { name: [{ x, y, z, yaw, s }] }. Trees fill the island from `trees` metres off a road's edge, close to it first;
// small plants line the verge. clear: [x, z, r] places kept open (the great tree).
export const WOOD = {
  seed: 11, tries: 5200, trees: 5.6, verge: [3.4, 9], rim: 0.05,
  tall: { fat: 0.4, plain: 0.36, oak: 0.24 }, small: ['bush', 'bush', 'red', 'yellow', 'purple', 'mush', 'rock'],
  most: { tall: 330, small: 300 }, apart: 5.2,
};
export function wood(track, isl, land, clear = [], W = WOOD) {
  const rand = seeded(W.seed), out = {}, tall = [], small = [];
  const [x0, x1, z0, z1] = isl.blobs.reduce((b, [x, z, rx, rz]) => [Math.min(b[0], x - rx), Math.max(b[1], x + rx), Math.min(b[2], z - rz), Math.max(b[3], z + rz)], [1e9, -1e9, 1e9, -1e9]);
  const put = (name, p) => (out[name] ||= []).push(p);
  for (let i = 0; i < W.tries && (tall.length < W.most.tall || small.length < W.most.small); i++) {
    const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0), a = rand(), b = rand(), yaw = rand() * Math.PI * 2;
    if (inside(isl, x, z) < W.rim || clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
    const e = land.road(x, z);
    if (e >= W.trees && tall.length < W.most.tall && (e < 26 || a < 0.35) && !tall.some((q) => Math.hypot(q.x - x, q.z - z) < W.apart)) {
      let n = 'fat', c = b; for (const [name, share] of Object.entries(W.tall)) { if (c < share) { n = name; break; } c -= share; }
      const p = { x, z, y: land.at(x, z) - 0.2, yaw, s: 7 + a * 5 }; tall.push(p); put(n, p);
    } else if (e >= W.verge[0] && e < W.verge[1] && small.length < W.most.small) {
      const n = W.small[Math.floor(b * W.small.length)], p = { x, z, y: land.at(x, z) - 0.05, yaw, s: n === 'bush' ? 5 + a * 4 : n === 'rock' ? 1.6 + a * 1.6 : 4.5 + a * 3 };
      small.push(p); put(n, p);
    }
  }
  return out;
}
