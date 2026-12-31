// kart3d: where everything on the Sky Islands lap sits (docs/kart3d/PROJECT-PLAN.md, "The fill: one last try"): coins, boost
// pads and power-up bubbles. The rules are in power.js, the drawing in power-vis.js. Pure sums: no three.js, no DOM.
// Written in metres along each ribbon and metres to the right of its centre line. tests/kart3d-fill.test.mjs holds every item
// on the road and clear of gaps, lips, fork mouths and other items, so a change to sky.js that moves the road fails there.
// The Bonk rows are sky.js's own (97, 483, 1362 and 1752 m); the turn-offs are at 63, 526 and 843 m, the Big Drop's lip at 1,624.
import { pointOn, heightOn } from './graph.js';
import { TUNING } from './sim.js';

export const FILL = {
  coinUp: 1.3, bubbleUp: 1.9,       // metres over the road
  pad: { hw: 3.4, half: 5, lat: 6 }, // a pad's half width and half length, and how far off the centre line it lies
  // coin lines: [from, to, how many, metres right of the centre, how far the line weaves]. The last line before
  // Spinner Yard's turn-off, on either road, ends 80 m or more short of it: a 7th coin's boost would carry a kart past the mouth
  main: [
    [22, 46, 3, 0, 0], [146, 178, 4, 4, 0], [278, 302, 3, -4, 0], [382, 414, 4, 0, 4], [576, 606, 4, -5, 0], [690, 722, 4, 5, 0],
    [738, 754, 2, 0, 0], [876, 900, 3, 5, 0], [1018, 1058, 5, 0, 5], [1160, 1184, 3, -4, 0], [1244, 1276, 4, 5, 0],
    [1388, 1420, 4, 0, 4], [1512, 1544, 4, -4, 0], [1686, 1702, 2, 0, 0],
  ],
  hedge: [[44, 90, 4, 0, 0]],
  gapjump: [[44, 62, 2, 0, 0], [122, 167, 4, 0, 3]],
  spinners: [[42, 80, 4, 0, 0]],
  arc: 3,                           // coins over each gap, on the line a kart at top speed flies
  // boost pads: metres along the safe way, on alternate sides, none where its boost would still run at a turn-off
  pads: [246, 352, 634, 928, 1084, 1214, 1478, 1722],
  // bubbles: [metres along the safe way, where across it (one or a pair)]
  bubbles: [[126, [-3, 3]], [326, [0]], [440, [-3, 3]], [664, [0]], [956, [-3, 3]], [1122, [0]], [1310, [-3, 3]], [1450, [0]], [1574, [-3, 3]]],
};

const place = (R, r, d, lat, up) => { const p = pointOn(R, d, lat); return { r, d, lat, x: p.x, z: p.z, y: heightOn(R, d) + up, h: p.h }; };

// The coins over a gap: on the path of a kart leaving the lip at top speed (Fast), which sim.js throws at gapPast past the
// far edge. A slower or faster kart flies a little over or under it, inside a coin's reach.
function arc(R, r, g, past, F) {
  const S = R.samples, a = S[g.lip], b = pointOn(R, S[g.land].d + past).s, far = b.d - a.d, t = far / TUNING.topSpeed;
  const vy = (b.y - a.y + 0.5 * TUNING.gravity * t * t) / t;
  return Array.from({ length: F.arc }, (_, n) => {
    const u = ((n + 1) / (F.arc + 1)) * (g.len / far), s = u * t;
    return { ...place(R, r, a.d + u * far, 0, 0), y: a.y + vy * s - 0.5 * TUNING.gravity * s * s + F.coinUp, arc: true };
  });
}

// track: buildSky()'s, with its graph and gaps marked. Returns { coins, pads, bubbles }; a pad also has its road's slope (rad).
export function buildFill(track, F = FILL) {
  const G = track.graph, coins = [];
  G.ribbons.forEach((R, r) => {
    for (const [from, to, n, lat, wave] of F[r ? R.name : 'main']) {
      for (let k = 0; k < n; k++) { const u = k / (n - 1); coins.push(place(R, r, from + (to - from) * u, lat + wave * Math.sin(u * Math.PI * 2), F.coinUp)); }
    }
  });
  for (const g of G.gaps || []) coins.push(...arc(G.ribbons[g.r], g.r, g, track.gapPast, F));
  // big coins (wake.js), off the easy line: [road, metres along it, metres right], or [road, 'gap', metres right] for one in
  // the air over that road's gap, level with the middle coin of its arc
  for (const [name, d, lat] of F.big || []) {
    const r = name === 'main' ? 0 : G.ribbons.findIndex((R) => R.name === name), R = G.ribbons[r];
    if (d !== 'gap') { coins.push({ ...place(R, r, d, lat, F.bigUp), big: true }); continue; }
    const mid = coins.filter((c) => c.arc && c.r === r && !c.big)[Math.floor(F.arc / 2)];
    coins.push({ ...place(R, r, mid.d, lat, 0), y: mid.y, arc: true, big: true });
  }
  const M = G.main, P = F.pad;
  const pads = F.pads.map((d, n) => ({
    ...place(M, 0, d, n % 2 ? -P.lat : P.lat, 0), hw: P.hw, half: P.half,
    slope: Math.atan2(heightOn(M, d + P.half) - heightOn(M, d - P.half), 2 * P.half),
  }));
  const bubbles = F.bubbles.flatMap(([d, lats], spot) => lats.map((lat) => ({ ...place(M, 0, d, lat, F.bubbleUp), spot })));
  return { coins, pads, bubbles };
}
