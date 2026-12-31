// kart3d: the Strip, ?track=strip (docs/kart3d/perth/PLAN.md, P1): a plain open road of about 1.6 km that proves the engine
// drives a road with a start and a finish, before any city is built on it. A hill, some bends, one branch across a bend,
// drawn plain by sky-road.js (no islands). Not linked from anywhere. No three.js and no DOM.
//
// How a level says it is open: its def's main has `open: true`, and its track carries `startAt` and `finishAt` (metres along
// the main road; the grid needs about 55 m behind the first, and 60 m or more of run-off follows the second).
import { buildGraph, heightOn, pointOn } from './graph.js';
import { buildFill } from './sky-fill.js';
import { crowd, CROWD } from './crowd.js';

export const STRIP = {
  long: 1580, every: 20,            // metres north, and between control points
  hw: 9, branchHw: 5,
  hill: { from: 250, to: 750, height: 14 },
  // bends: [from, to, metres to one side] (+x is the driver's left, facing north); each leaves and rejoins the line smoothly
  bends: [[150, 450, 45], [520, 780, -40], [880, 1140, 60], [1200, 1460, -35]],
  cut: [560, 740],                  // the branch goes straight across the second bend: its own control points run between these
  startAt: 60, runOff: 80,          // the start line, and the road left past the finish
  gap: 30,                          // metres between one rival of the crowd and the next up the road (crowd.js has 60 for a lap)
  pickupLat: [-6, -2, 2, 6], pickups: [330, 1060], // metres along the road
};

const hump = (z, from, to) => (z > from && z < to ? Math.sin((Math.PI * (z - from)) / (to - from)) ** 2 : 0);
const xAt = (z, T) => T.bends.reduce((x, [from, to, out]) => x + out * hump(z, from, to), 0);
const yAt = (z, T) => T.hill.height * hump(z, T.hill.from, T.hill.to);

// The coins, pads and bubbles (sky-fill.js FILL's shape): metres along the road, or along the branch.
const FILL = {
  coinUp: 1.3, bubbleUp: 1.9, pad: { hw: 2.4, half: 5, lat: 3.5 }, arc: 0,
  main: [[90, 130, 4, 0, 0], [280, 310, 3, 4, 0], [470, 500, 3, -4, 0], [690, 720, 3, 3, 0], [970, 1010, 4, 0, 4], [1260, 1290, 3, -4, 0], [1420, 1450, 3, 0, 0]],
  cut: [[90, 120, 3, 0, 0]],
  pads: [200, 850, 1180],
  bubbles: [[150, [-3, 3]], [650, [0]], [930, [-3, 3]], [1340, [-3, 3]]],
};

export function buildStrip(T = STRIP) {
  const at = (z) => [xAt(z, T), z, yAt(z, T)];
  const points = [];
  for (let z = 0; z <= T.long; z += T.every) points.push(at(z));
  // the turn-off and the rejoin: the main road's distance level with the bend's two ends
  const main = { points, hw: T.hw, open: true }, probe = buildGraph({ main }).main.samples;
  const dAt = (z) => probe.reduce((b, s) => (Math.abs(s.z - z) < Math.abs(b.z - z) ? s : b)).d;
  const [, [from, to]] = T.bends, cut = [];
  for (let z = T.cut[0]; z <= T.cut[1]; z += T.every) cut.push([0, z, yAt(z, T)]);
  const G = buildGraph({ main, branches: [{ id: 'cut', from: dAt(from), to: dAt(to), points: cut, hw: T.branchHw }] });
  const R = G.main;
  const row = (d) => T.pickupLat.map((lat) => { const p = pointOn(R, d, lat); return { x: p.x, z: p.z, y: p.s.y, d: p.s.d, r: 0 }; });
  const track = {
    name: 'The Strip', draw: 'sky-road.js', ribbons: G.ribbons, graph: G, length: G.length, pieces: {}, islands: [],
    laps: 1, startAt: T.startAt, finishAt: G.length - T.runOff,
    pickups: T.pickups.map(row), places: { grid: { r: 0, d: T.startAt }, fork: { r: 0, d: dAt(from) } },
    heightAt: (d, r = 0) => heightOn(G.ribbons[r], d),
    grid: { gridLat: 3, gridStagger: 3 },
    crowd: { gap: T.gap }, rivals: crowd(CROWD.first.fast, { ...CROWD, gap: T.gap }), chain: true, fights: true,
  };
  track.fill = buildFill(track, FILL);
  return track;
}
