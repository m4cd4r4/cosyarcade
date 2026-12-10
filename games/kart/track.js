// Block Kart - track data and the sampler that turns a track definition into
// a ring of road samples (centre line, width, height, gaps, ramps, features).
import * as THREE from '../../vendor/three.module.js';
import { buildGraphTrack } from './graph-race.js';
import { cottesloeDef, COT, AREA, SOLIDS, ROOFS, COAST, BUBBLES, COINS, PADS } from './cottesloe-track.js';

// Feature positions ("at", "from", "to") are fractions 0..1 of the loop length.
export const TRACKS = [
  {
    id: 'sunny',
    name: 'Sunny Loop',
    blurb: 'Wide and easy',
    sky: ['#4aa8ff', '#cdeeff'],
    halfWidth: 11,
    walls: true,
    colors: { roadA: '#6b7a99', roadB: '#7d8cab', ramp: '#ff9f1c', curbA: '#ff4d4d', curbB: '#ffffff', bridge: '#b5793c', island: '#5fcf5f' },
    points: [
      [0, 0, 0], [70, 0, 6], [120, 1, 50], [122, 3, 112], [70, 2, 155],
      [0, 0, 150], [-55, 0, 112], [-62, 0, 52], [-32, 0, 12],
    ],
    features: [
      { type: 'boost', at: 0.14 },
      { type: 'gap', at: 0.42, ramp: 12, len: 12, rise: 3.2 },
      { type: 'boost', at: 0.68 },
      { type: 'boost', at: 0.9 },
      // K1b: few coins per line, 15-20 m apart, all within about 3 m of the centre line (a late, sloppy steer still gets them)
      { type: 'coins', from: 0.05, to: 0.14, count: 4, lane: 0 },
      { type: 'coins', from: 0.2, to: 0.34, count: 5, lane: 0, wave: 3 },
      { type: 'coins', from: 0.55, to: 0.65, count: 4, lane: -3 },
      { type: 'coins', from: 0.74, to: 0.86, count: 5, lane: 0, wave: 3 },
      { type: 'gapCoins' },
      // power-up bubbles (K1b): three spots a lap, 150+ m apart, a single or a pair, never a cluster; every spot is within pickup reach of the centre line
      { type: 'bubbles', at: 0.10, lanes: [-3, 3] },
      { type: 'bubbles', at: 0.37, lanes: [0] },  // before the ramp
      { type: 'bubbles', at: 0.72, lanes: [-3, 3] },
    ],
    cps: [0.0, 0.25, 0.55, 0.78],
  },
  {
    id: 'zigzag',
    name: 'Sky Zigzag',
    blurb: 'Jumps and bridges',
    sky: ['#7b6dff', '#ffc9e6'],
    halfWidth: 9,
    walls: true,
    bridgeHalfWidth: 5.2,
    colors: { roadA: '#4fa3a5', roadB: '#63b9bb', ramp: '#ff5fa2', curbA: '#ffd23f', curbB: '#2d2d3a', bridge: '#c98a4b', island: '#ff9e5e' },
    points: [
      [0, 0, 0], [70, 0, 0], [130, 2, 30], [152, 6, 92], [122, 10, 150], [60, 12, 172],
      [0, 8, 150], [-50, 4, 190], [-122, 6, 180], [-152, 10, 120], [-122, 6, 62], [-60, 2, 40],
    ],
    features: [
      { type: 'gap', at: 0.085, ramp: 12, len: 14, rise: 3.6 },
      { type: 'boost', at: 0.17 },
      { type: 'spinner', at: 0.215, speed: 1.15 },
      { type: 'bridge', from: 0.275, to: 0.35 },
      { type: 'boost', at: 0.4 },
      { type: 'gap', at: 0.46, ramp: 12, len: 16, rise: 4 },
      { type: 'spinner', at: 0.57, speed: -1.25 },
      { type: 'spinner', at: 0.625, speed: 1.35 },
      { type: 'boost', at: 0.665 },
      { type: 'bridge', from: 0.7, to: 0.76 },
      { type: 'gap', at: 0.82, ramp: 12, len: 14, rise: 3.6 },
      { type: 'coins', from: 0.02, to: 0.075, count: 3, lane: 0 },
      { type: 'coins', from: 0.12, to: 0.16, count: 3, lane: -3 },
      { type: 'coins', from: 0.285, to: 0.34, count: 4, lane: 0 },
      { type: 'coins', from: 0.5, to: 0.56, count: 4, lane: 0, wave: 3 },
      { type: 'coins', from: 0.71, to: 0.75, count: 3, lane: 0 },
      { type: 'coins', from: 0.84, to: 0.88, count: 3, lane: -3 },
      { type: 'coins', from: 0.93, to: 0.98, count: 3, lane: 0 },
      { type: 'gapCoins' },
      { type: 'bubbles', at: 0.127, lanes: [-3, 3] },
      { type: 'bubbles', at: 0.40, lanes: [0] },
      { type: 'bubbles', at: 0.78, lanes: [-3, 3] },
    ],
    cps: [0.0, 0.3, 0.52, 0.72],
  },
  {
    // Cottesloe (cast wave 5, kart K3): a road graph with open ground, built by graph-race.js from cottesloe-track.js.
    id: 'cottesloe',
    name: 'Cottesloe',
    blurb: 'Sand and waves',
    sky: ['#4fb2f0', '#d6f4ff'],
    halfWidth: COT.hwDeck,
    walls: true,
    colors: { roadA: '#8e95a3', roadB: '#9aa1ae', ramp: '#ff9f1c', curbA: '#ffffff', curbB: '#2f6fb8', bridge: '#b5793c', island: '#86bf62' },
    graph: {
      def: cottesloeDef, area: AREA, solids: SOLIDS, roofs: ROOFS, coast: COAST,
      bubbles: BUBBLES, coins: COINS, pads: PADS,
      hwDeck: COT.hwDeck, hwBeach: COT.hwBeach, jettyKick: 12,
    },
  },
];

const wrap = (i, n) => ((i % n) + n) % n;
const HOVER = 1.9; // bubble centre above the road, metres
const EDGE_MARGIN = 2.2; // coins and bubbles keep this far inside the road edge, metres

export function buildTrack(def) {
  if (def.graph) return buildGraphTrack(def);
  const pts = def.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  curve.arcLengthDivisions = 3000;
  const len = curve.getLength();
  const N = Math.round(len / 2);
  const ds = len / N;
  const P = curve.getSpacedPoints(N); // N+1 points, last repeats first

  const S = {
    cx: new Float32Array(N), h: new Float32Array(N), cz: new Float32Array(N),
    tx: new Float32Array(N), tz: new Float32Array(N), rx: new Float32Array(N), rz: new Float32Array(N),
    hw: new Float32Array(N).fill(def.halfWidth),
    solid: new Uint8Array(N).fill(1), ramp: new Uint8Array(N), bridge: new Uint8Array(N),
    gapLen: new Float32Array(N), landing: new Uint8Array(N),
  };
  for (let i = 0; i < N; i++) {
    S.cx[i] = P[i].x; S.h[i] = P[i].y; S.cz[i] = P[i].z;
  }
  for (let i = 0; i < N; i++) {
    const a = wrap(i - 1, N), b = wrap(i + 1, N);
    let dx = S.cx[b] - S.cx[a], dz = S.cz[b] - S.cz[a];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    S.tx[i] = dx; S.tz[i] = dz;
    S.rx[i] = dz; S.rz[i] = -dx; // lateral axis (matches the visual basis, see game.js)
  }

  const pads = [], spinners = [], coinDefs = [], gaps = [], bubbleDefs = [];
  const bridgeHW = def.bridgeHalfWidth || 3.6;

  for (const f of def.features) {
    if (f.type === 'gap') {
      const g0 = Math.round(f.at * N);
      const rampN = Math.round(f.ramp / ds);
      const gapN = Math.round(f.len / ds);
      for (let k = 1; k <= rampN; k++) {
        const i = wrap(g0 - rampN + k - 1, N);
        S.h[i] += f.rise * (k / rampN);
        S.ramp[i] = 1;
      }
      for (let k = 0; k < gapN; k++) {
        const i = wrap(g0 + k, N);
        S.solid[i] = 0;
        S.gapLen[i] = gapN * ds;
      }
      for (let k = 0; k < 5; k++) S.landing[wrap(g0 + gapN + k, N)] = 1;
      gaps.push({ g0, gapN, rampN });
    } else if (f.type === 'bridge') {
      const a = Math.round(f.from * N), b = Math.round(f.to * N), taper = 5;
      for (let i = a - taper; i <= b + taper; i++) {
        const idx = wrap(i, N);
        let t = 1;
        if (i < a) t = (i - (a - taper)) / taper; // taper 0..1 into the bridge
        else if (i > b) t = ((b + taper) - i) / taper;
        t = Math.max(0, Math.min(1, t));
        const k = i >= a && i <= b ? 1 : t;
        S.hw[idx] = def.halfWidth + (bridgeHW - def.halfWidth) * k;
        if (i >= a && i <= b) S.bridge[idx] = 1;
      }
    } else if (f.type === 'boost') {
      pads.push({ i: Math.round(f.at * N), lane: f.lane || 0, hw: 3.4 });
    } else if (f.type === 'spinner') {
      spinners.push({ i: Math.round(f.at * N), speed: f.speed, phase: spinners.length * 1.7 });
    } else if (f.type === 'coins') {
      coinDefs.push(f);
    } else if (f.type === 'bubbles') {
      bubbleDefs.push(f);
    }
  }

  // Power-up bubbles: a single or a pair floating over the road (waves K1, K1b). Never on a ramp, gap or bridge; two Sky Zigzag rows sit just past a landing, which is harmless.
  const bubbles = [];
  for (const f of bubbleDefs) {
    const i = wrap(Math.round(f.at * N), N);
    for (const lane of f.lanes) {
      const l = Math.max(-(S.hw[i] - EDGE_MARGIN), Math.min(S.hw[i] - EDGE_MARGIN, lane));
      bubbles.push({ i, lane: l, x: S.cx[i] + S.rx[i] * l, y: S.h[i] + HOVER, z: S.cz[i] + S.rz[i] * l });
    }
  }

  // Coins
  const coins = [];
  for (const f of coinDefs) {
    const a = f.from * N, b = f.to * N;
    for (let k = 0; k < f.count; k++) {
      const u = f.count === 1 ? 0 : k / (f.count - 1);
      const i = wrap(Math.round(a + (b - a) * u), N);
      let lane = (f.lane || 0) + (f.wave ? Math.sin(u * Math.PI * 2) * f.wave : 0);
      const maxL = S.hw[i] - EDGE_MARGIN;
      lane = Math.max(-maxL, Math.min(maxL, lane));
      if (!S.solid[i]) continue;
      coins.push({ x: S.cx[i] + S.rx[i] * lane, y: S.h[i] + 1.3, z: S.cz[i] + S.rz[i] * lane, gy: S.h[i] }); // gy: the ground under it (its glow)
    }
  }
  if (def.features.some((f) => f.type === 'gapCoins')) {
    for (const g of gaps) {
      const total = g.gapN + 2;
      for (let k = 0; k < 3; k++) {
        const u = (k + 0.5) / 3;
        const i = wrap(g.g0 - 1 + Math.round(u * total), N);
        coins.push({ x: S.cx[i], y: S.h[i] + 2.4 + 3.2 * Math.sin(u * Math.PI), z: S.cz[i], gy: null }); // over the gap: no ground, no glow
      }
    }
  }

  // Checkpoints: the listed ones, plus one a little before every ramp.
  const cpSet = new Set();
  const nudge = (i0) => {
    let i = wrap(i0, N);
    for (let k = 0; k < 40; k++) {
      let ok = S.solid[i] && !S.ramp[i] && !S.bridge[i];
      for (const sp of spinners) if (Math.abs(wrap(i - sp.i + N / 2, N) - N / 2) < 10) ok = false;
      for (const g of gaps) if (wrap(i - (g.g0 - g.rampN) + N / 2, N) - N / 2 > -3 && wrap(i - (g.g0 - g.rampN) + N / 2, N) - N / 2 < 3 + g.gapN + g.rampN) ok = false;
      if (ok) return i;
      i = wrap(i + 1, N);
    }
    return wrap(i0, N);
  };
  for (const f of def.cps) cpSet.add(nudge(Math.round(f * N)));
  for (const g of gaps) cpSet.add(nudge(g.g0 - g.rampN - 12));
  const cps = [...cpSet].sort((a, b) => a - b);

  return { def, N, ds, len, s: S, pads, spinners, coins, bubbles, cps, gaps, halfWidth: def.halfWidth, walls: !!def.walls };
}
