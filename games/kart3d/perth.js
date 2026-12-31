// kart3d: the Perth city road, ?track=perth (docs/kart3d/perth/PLAN.md): a long road through the
// middle of the city, with a start line and a finish line. Kings Park, down into the towers, round the Quay, along the river, over the footbridge and into the stadium. One road, no laps.
// The line follows real streets (perth-map.js, baked from OpenStreetMap), with the corners opened out for karts: the map's
// own are 12 m round, and the road is 20 m wide. The buildings stand back from the road, wherever it runs (perth-town.js).
// Pure: no three.js, no DOM. x east, z south, y up, metres. perth-scene.js draws it, in cardboard.
import { buildGraph, markGap, markOpen, markRails, pointOn, heightOn } from './graph.js';
import { monotone } from './sky.js';
import { buildFill } from './sky-fill.js';
import { crowd, CROWD } from './crowd.js';
import { openFolk, FOLK_AT } from './folk.js';
import { BAND, WALL, RULES } from './wake.js';
import { perthGround } from './perth-ground.js';
import MAP from './perth-map.js';

export const PERTH = {
  hw: 10, stepsHw: 6, lanesHw: 6, riverHw: 6.5, // half widths: the road, and its three side ways
  level: 26,         // metres over which a side way comes back to the road's own height, past the shared mouth
  startAt: 60, deck: 1.5, gapPast: 6, bridgeOver: 9, // bridgeOver: this far over the ground the road is a bridge
  pickupLat: [-6, -2, 2, 6],
  crowd: { gap: 64, first: { slow: 5.6, fast: 5.1, super: 1.4 } }, // one long road, so the rivals start further apart than on a lap; about half of first races won
};

// The road as corners, [x, z, y, how wide the bend is (its radius, m)]: straight from one to the next, and round. It keeps to
// the real streets' order and turns, and swings from side to side between them, because the streets themselves are too straight
// to drift on (13% of the road bent under 100 m, against 52% on Meadow Isle). LEAPS are the gaps.
const MAIN = [
  [-1213, 78, 70], [-1212, -50, 72, 60], [-1150, -125, 71, 50], [-1218, -215, 68, 50], [-1150, -330, 62, 60], [-1095, -388, 57, 90], // 0-5 the avenue in the park
  [-985, -430, 45, 60], [-950, -446, 32, 60], [-880, -474, 28.5, 60],                                     // 6-8 the big drop: 6 the lip, 7 the landing
  [-795, -548, 28, 50], [-715, -410, 26, 55], [-620, -455, 25, 42], [-565, -345, 24, 48], [-455, -400, 24, 45], [-390, -310, 24, 45], // 9-14 the towers, side to side
  [-280, -300, 23, 50], [-255, -190, 18, 48], [-335, -120, 12, 48], [-318, -20, 5.5, 60],                    // 15-18 right, and down to the water
  [-372, 70, 3.5, 55], [-310, 195, 6, 55], [-225, 110, 7, 42], [-160, 165, 4, 42], [-95, 80, 3.2, 45],       // 19-23 over the Quay, round the bell tower
  [-10, 115, 3.6, 50], [55, 55, 3.6, 45], [140, 262, 3.6, 60], [236, 118, 3.4, 47], [306, 250, 3, 44],         // 24-28 the river drive, 26 out over the water
  [395, 235, 3, 45], [440, 365, 3, 48], [545, 365, 3, 45], [600, 480, 3, 48], [700, 440, 3, 42], [735, 575, 3, 42], // 29-34
  [840, 440, 4.5, 80], [882, 361, 9.5, 60], [899, 330, 7, 60], [960, 215, 5, 62], [1070, 375, 5, 58], [1158, 238, 4.6, 46], [1262, 312, 4.2, 44], // 35-41 behind the cricket ground: 36 a lip, 37 its landing
  [1250, 170, 4.2, 60], [1328, 90, 4.2, 65], [1245, 10, 3.8, 45], [1310, -70, 3.4, 45], [1230, -140, 3.8, 45], [1252, -248, 6, 42],  // 42-47 the river path
  [1345, -235, 9, 45], [1395, -304, 14, 60], [1416, -333, 11, 60], [1465, -400, 7, 45], [1540, -390, 4.6, 42], [1565, -478, 3.6, 45],   // 48-53 the long bridge: 49 a lip, 50 its landing
  [1645, -522, 3.4, 90], [1732, -564, 3.4],                                                               // 54-55 into the stadium
];
const AT = { towers: 11, quay: 20, river: 29, path: 43, bridge: 48, finish: 54 }, LEAPS = [[6, 7], [36, 37], [49, 50]]; // each leap's lip and landing; the first is over the freeway
// Points every few metres round those corners. A bend that does not fit between its neighbours is made tighter.
export function corners(P, every = 6) {
  const V = P.map(([x, z, , r]) => ({ x, z, r: r || 0 })), out = [[V[0].x, V[0].z]], leg = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  const half = V.map((v, i) => { if (!i || i === V.length - 1) return 0; const a = V[i - 1], b = V[i + 1], t = Math.atan2(b.x - v.x, b.z - v.z) - Math.atan2(v.x - a.x, v.z - a.z); return Math.atan2(Math.sin(t), Math.cos(t)) / 2; });
  const need = V.map((v, i) => v.r * Math.tan(Math.abs(half[i]))), fit = V.map((v, i) => (!i || i === V.length - 1 ? 1 : Math.min(1, leg(V[i - 1], v) / (need[i - 1] + need[i]), leg(v, V[i + 1]) / (need[i] + need[i + 1]))));
  for (let i = 1; i < V.length - 1; i++) {
    const v = V[i], a = V[i - 1], h0 = Math.atan2(v.x - a.x, v.z - a.z), r = v.r * fit[i], cut = need[i] * fit[i], turn = half[i] * 2, n = Math.max(1, Math.ceil((r * Math.abs(turn)) / every)), last = out.at(-1);
    let x = v.x - Math.sin(h0) * cut, z = v.z - Math.cos(h0) * cut; const run = Math.hypot(x - last[0], z - last[1]), m = Math.floor(run / every);
    for (let k = 1; k < m; k++) out.push([last[0] + ((x - last[0]) * k) / m, last[1] + ((z - last[1]) * k) / m]);
    if (run > 1) out.push([x, z]);
    for (let k = 0, w = (2 * r * Math.sin(Math.abs(turn) / n / 2)); k < n && w > 0.01; k++) { const h = h0 + (turn * (k + 0.5)) / n; x += Math.sin(h) * w; z += Math.cos(h) * w; out.push([x, z]); }
  }
  const e = V.at(-1), l = out.at(-1), m = Math.max(1, Math.floor(leg({ x: l[0], z: l[1] }, e) / every)); for (let k = 1; k <= m; k++) out.push([l[0] + ((e.x - l[0]) * k) / m, l[1] + ((e.z - l[1]) * k) / m]);
  return out.map(([x, z]) => [x, z, 0]);
}

// The side ways: where each leaves and rejoins the road (the road's point it is nearest to), its middle, and its leaps
// ([lip, landing], numbers of its own points).
const WAYS = [
  // down the cliff by the long public stairs, then along the foot of the hill
  { id: 'steps', from: [-1096, -386], to: [-322, -36], hw: 'stepsHw', leaps: [[3, 4]],
    points: [[-1054, -388, 53], [-1022, -362, 52], [-1016, -318, 52], [-1024, -276, 52], [-1024, -222, 24], [-1012, -176, 15], [-968, -134, 9], [-900, -112, 8], [-826, -126, 8],
      [-756, -172, 8], [-690, -222, 8], [-612, -236, 9], [-540, -222, 11], [-476, -232, 13], [-434, -196, 14], [-404, -140, 12], [-370, -84, 9]] },
  // straight on where the road turns: through the mall and the old arcade, then down to the bell tower
  { id: 'lanes', from: [-352, -306], to: [20, 92], hw: 'lanesHw', leaps: [[10, 11]],
    points: [[-278, -302, 24], [-230, -314, 24], [-188, -344, 24], [-138, -350, 24], [-94, -326, 24], [-76, -282, 24], [-90, -236, 24], [-62, -198, 24], [-46, -156, 23], [-60, -112, 20.5], [-73, -80, 19], [-81, -50, 12], [-88, -18, 8], [-70, 16, 5], [-34, 54, 3.4]] },
  // off the river drive on to the water, leaping from boat to boat. The one road here with open edges: over the side is a splash
  { id: 'river', from: [276, 212], to: [800, 507], hw: 'riverHw', leaps: [[1, 2], [7, 8]], round: true,
    points: [[290, 266, 3, 60], [303, 316, 6.5, 60], [311, 347, 3.4, 60], [322, 385, 3.4, 45], [412, 412, 3.4, 42], [452, 478, 3.4, 42], [552, 488, 3.4, 40], [602, 556, 6, 60], [623, 584, 3.4, 60], [712, 588, 3.2, 44]] },
];

// The items (sky-fill.js): coin lines [from, to, how many, metres right, weave]; pads; bubbles. Metres along the road.
const FILL = {
  coinUp: 1.3, bubbleUp: 1.9, pad: { hw: 2.6, half: 5, lat: 4.4 }, arc: 3,
  main: [ // round the inside of the bends, every third round the outside
    [70, 106, 4, 0, 3], [190, 245, 5, -6.2, 0], [296, 344, 4, 6.2, 0], [818, 895, 5, -6.2, 0], [955, 1025, 5, -6.2, 0], [1049, 1104, 5, 6.2, 0], [1149, 1213, 5, 6.2, 0], [1261, 1314, 5, 6.2, 0], [1469, 1520, 4, -6.2, 0],
    [1579, 1620, 4, 6.2, 0], [1682, 1720, 4, -6.2, 0], [1879, 1922, 4, 6.2, 0], [1967, 2058, 5, -6.2, 0], [2076, 2126, 4, 6.2, 0], [2142, 2198, 5, 6.2, 0], [2236, 2285, 4, 6.2, 0], [2324, 2348, 3, -6.2, 0],
    [2391, 2445, 5, -6.2, 0], [2518, 2621, 5, -6.2, 0], [2637, 2669, 3, 6.2, 0], [2788, 2814, 3, 6.2, 0], [2845, 2897, 4, 6.2, 0], [2973, 3022, 4, -6.2, 0], [3075, 3115, 4, -6.2, 0], [3180, 3241, 5, -6.2, 0],
    [3267, 3327, 5, 6.2, 0], [3345, 3410, 5, 6.2, 0], [3678, 3791, 5, 6.2, 0], [3810, 3911, 5, -6.2, 0], [3955, 4009, 5, -6.2, 0], [4024, 4101, 5, -6.2, 0], [4142, 4181, 4, 6.2, 0], [4213, 4303, 5, 6.2, 0],
    [4323, 4379, 5, 6.2, 0], [4408, 4466, 5, -6.2, 0], [4514, 4551, 3, -6.2, 0], [4606, 4659, 5, 6.2, 0], [4696, 4735, 4, -6.2, 0], [4895, 4933, 4, -6.2, 0], [4956, 5006, 4, -6.2, 0], [5053, 5078, 3, 6.2, 0],
  ],
  bigUp: 2.3, big: [['main', 'gap', 5], ['main', 218, 7.4], ['main', 990, 7.4], ['main', 1288, -7.4], ['main', 1600, -7.4], ['main', 2013, 7.4], ['main', 2261, -7.4], ['main', 2570, 7.4], ['main', 2871, -7.4], ['main', 3211, 7.4], ['main', 3735, -7.4], ['main', 4063, 7.4], ['main', 4351, -7.4], ['main', 4633, -7.4], ['main', 4981, 7.4], ['steps', 420, 3.6], ['lanes', 330, -3.4], ['river', 'gap', 0]],
  steps: [[300, 340, 4, 0, 2], [520, 566, 4, 0, 3], [850, 895, 4, 3, 0]], lanes: [[110, 138, 3, -3, 0], [170, 250, 7, 3, 0], [290, 340, 5, 3, 0], [445, 485, 4, 3, 0]], river: [[160, 200, 4, -3, 0], [256, 286, 3, 3, 0], [328, 364, 4, -3, 0], [622, 660, 4, -3, 0]],
  pads: [367, 788, 1126, 1543, 1837, 2468, 2920, 3541, 3933, 4489, 5029],
  bubbles: [[270, [-3.4, 3.4]], [494, [0]], [730, [-3.4, 3.4]], [1037, [0]], [1345, [-3.4, 3.4]], [1567, [0]], [1867, [-3.4, 3.4]], [2217, [0]], [2493, [-3.4, 3.4]], [2732, [0]], [2947, [-3.4, 3.4]], [3168, [0]], [3473, [-3.4, 3.4]], [4197, [0]], [4578, [-3.4, 3.4]], [4873, [0]]],
};
const SIDE_PADS = [['steps', 250, 0], ['steps', 470, 0], ['steps', 640, 0], ['steps', 970, 0], ['lanes', 84, 0], ['lanes', 415, 0], ['lanes', 600, 0], ['river', 78, 0], ['river', 385, 0], ['river', 485, 0], ['river', 674, 0]]; // the brave ways pay in boosts
const PICKUPS = [925, 1651, 2304, 3048, 4121, 4944]; // rows of Bonks

// Things to dodge (hazards.js): [metres along the road, kind, from which speed, options]. A roll of tape, a card gate, a crate on
// ropes, a stand of coffee cups (hazard-vis.js, kit 'card'). 1 is on at every speed, 2 at Fast and Super, 3 at Super only.
export const HAZARDS = [
  [130, 'pins', 2, { lat: 3 }], [282, 'roll', 1], [416, 'gate', 2], [554, 'roll', 2, { n: 2 }], [742, 'pins', 3, { lat: 4 }], [876, 'swing', 1], [1010, 'gate', 2], [1146, 'pins', 1, { lat: -3 }], [1280, 'roll', 2],
  [1454, 'swing', 2], [1588, 'pins', 3, { lat: -4 }], [1722, 'roll', 1, { n: 2 }], [1880, 'gate', 2], [2014, 'roll', 1], [2148, 'pins', 2, { lat: -3 }], [2282, 'swing', 2], [2416, 'gate', 3], [2550, 'pins', 1, { lat: 3 }],
  [2684, 'roll', 2], [2818, 'swing', 1], [2960, 'pins', 2, { lat: 4 }], [3094, 'roll', 2], [3228, 'gate', 3], [3362, 'roll', 1, { n: 2 }], [3496, 'pins', 2, { lat: 3 }], [3684, 'swing', 1], [3818, 'gate', 2],
  [3954, 'pins', 2, { lat: -4 }], [4134, 'roll', 3], [4268, 'swing', 1], [4402, 'pins', 2, { lat: -3 }], [4536, 'roll', 1, { n: 2 }], [4670, 'gate', 2], [4886, 'roll', 2], [5050, 'pins', 3, { lat: -4 }],
];
// The characters beside the road (folk.js): [metres, how, who, side (-1 left, 1 right), which road (1 stairs, 2 lanes, 3 river)].
// Kangaroos in the park; black swans on the river, which is the Swan: [metres, side, road, metres past its edge, how many].
export const FOLK = [
  [70, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1], [130, 'run', 'kangaroo', 1], [152, 'run', 'kangaroo', 1], [194, 'cheer', ['kookaburra', 'quokka'], -1], [256, 'run', 'kangaroo', -1], [318, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1],
  [376, 'run', 'kangaroo', 1], [398, 'run', 'kangaroo', 1], [442, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [504, 'run', 'kangaroo', -1], [566, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1], [628, 'float', 'quokka', 1],
  [690, 'cheer', ['kookaburra', 'quokka'], -1], [752, 'run', 'emu', -1], [814, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1], [876, 'run', 'quokka', 1], [938, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1],
  [1000, 'run', 'goanna', -1], [1062, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1], [1124, 'run', 'quokka', 1], [1186, 'cheer', ['kookaburra', 'quokka'], -1], [1248, 'run', 'emu', -1],
  [1310, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1], [1372, 'run', 'quokka', 1], [1434, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [1496, 'run', 'goanna', 1], [1558, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1],
  [1620, 'run', 'quokka', 1], [1682, 'cheer', ['kookaburra', 'quokka'], -1], [1744, 'run', 'emu', -1], [1806, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1], [1868, 'fly', 'magpie', 1], [1930, 'fly', 'bee', -1],
  [1992, 'fly', 'magpie', -1], [2054, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [2116, 'run', 'quokka', -1], [2178, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1], [2240, 'run', 'goanna', -1],
  [2302, 'cheer', ['kookaburra', 'quokka'], 1], [2364, 'run', 'quokka', 1], [2426, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], -1], [2488, 'fly', 'bee', -1], [2550, 'fly', 'magpie', 1], [2612, 'run', 'emu', 1],
  [2674, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [2736, 'run', 'quokka', -1], [2798, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1], [2860, 'run', 'goanna', 1], [2922, 'cheer', ['kookaburra', 'quokka'], -1],
  [2984, 'run', 'quokka', -1], [3046, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1], [3108, 'run', 'emu', 1], [3170, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [3232, 'run', 'quokka', -1],
  [3294, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1], [3356, 'fly', 'bee', -1], [3418, 'cheer', ['kookaburra', 'quokka'], -1], [3504, 'run', 'goanna', 1], [3542, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1],
  [3604, 'float', 'kookaburra', 1], [3666, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [3728, 'run', 'quokka', -1], [3790, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1], [3852, 'run', 'emu', 1],
  [3914, 'cheer', ['kookaburra', 'quokka'], -1], [3976, 'run', 'quokka', -1], [4038, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1], [4100, 'run', 'goanna', -1], [4162, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1],
  [4224, 'fly', 'magpie', -1], [4286, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1], [4348, 'fly', 'bee', 1], [4410, 'fly', 'magpie', -1], [4480, 'run', 'quokka', -1], [4534, 'cheer', ['kookaburra', 'quokka'], 1],
  [4596, 'fly', 'bee', 1], [4658, 'fly', 'magpie', -1], [4720, 'float', 'cane-toad', -1], [4782, 'float', 'quokka', 1], [4844, 'fly', 'bee', 1], [4906, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1], [4968, 'run', 'emu', -1],
  [5030, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], 1], [5092, 'run', 'quokka', 1], [40, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1, 1], [102, 'float', 'kookaburra', 1, 1], [164, 'cheer', ['kookaburra', 'quokka'], -1, 1],
  [226, 'run', 'kangaroo', 1, 1], [288, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1, 1], [350, 'run', 'quokka', 1, 1], [412, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1, 1], [474, 'run', 'emu', -1, 1],
  [536, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1, 1], [598, 'run', 'quokka', 1, 1], [660, 'cheer', ['kookaburra', 'quokka'], -1, 1], [722, 'run', 'goanna', -1, 1], [784, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1, 1],
  [846, 'run', 'quokka', 1, 1], [908, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1, 1], [970, 'run', 'emu', -1, 1], [1032, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1, 1], [56, 'cheer', ['kookaburra', 'quokka'], -1, 2],
  [102, 'run', 'quokka', 1, 2], [164, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], -1, 2], [226, 'run', 'goanna', -1, 2], [288, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], 1, 2], [350, 'run', 'quokka', 1, 2],
  [412, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1, 2], [474, 'float', 'cane-toad', -1, 2], [536, 'cheer', ['kookaburra', 'quokka'], 1, 2], [598, 'run', 'emu', 1, 2], [660, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], -1, 2],
  [40, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], 1, 3], [102, 'float', 'quokka', 1, 3], [164, 'fly', 'magpie', -1, 3], [226, 'fly', 'bee', -1, 3], [288, 'fly', 'magpie', 1, 3], [350, 'fly', 'bee', 1, 3],
  [412, 'fly', 'magpie', -1, 3], [474, 'float', 'kookaburra', -1, 3], [536, 'float', 'cane-toad', 1, 3], [598, 'fly', 'bee', 1, 3], [660, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1, 3],
  [256, 'cheer', ['kookaburra', 'quokka'], 1], [368, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], -1], [881, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [1017, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1],
  [1094, 'fly', 'magpie', -1], [1200, 'fly', 'bee', 1], [1355, 'cheer', ['kookaburra', 'quokka'], -1], [1350, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], -1], [1563, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1],
  [1641, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1], [1872, 'cheer', ['kookaburra', 'quokka'], -1], [1944, 'fly', 'magpie', 1], [2014, 'fly', 'bee', 1], [2201, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1],
  [2907, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [3045, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1], [3145, 'cheer', ['kookaburra', 'quokka'], -1], [3239, 'fly', 'magpie', 1], [3303, 'fly', 'bee', -1],
  [3413, 'fly', 'magpie', 1], [3964, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], 1], [4088, 'fly', 'bee', 1], [4306, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], 1], [4307, 'cheer', ['quokka', 'cane-toad', 'quokka'], 1],
  [4308, 'cheer', ['kookaburra', 'quokka'], 1], [4384, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], -1], [4452, 'fly', 'magpie', 1], [4582, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], -1], [4774, 'float', 'quokka', 1],
  [5000, 'fly', 'bee', 1], [5112, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1], [5131, 'fly', 'magpie', -1], [113, 'cheer', ['kookaburra', 'quokka'], -1, 1],
  ...[
    [1925, 1, 0, 14, 3], [1950, -1, 0, 14, 2], [1990, 1, 0, 16, 2], [2045, 1, 0, 14, 3], [2105, 1, 0, 14, 2], [2150, 1, 0, 14, 2], [2345, 1, 0, 20, 1], [2524, 1, 0, 14, 3], [2565, 1, 0, 14, 2], [3266, 1, 0, 20, 1],
    [3345, 1, 0, 14, 1], [3368, -1, 0, 14, 3], [3435, -1, 0, 14, 2], [3484, -1, 0, 14, 2], [4090, 1, 0, 14, 3], [4205, 1, 0, 14, 2], [4275, 1, 0, 14, 2], [4410, 1, 0, 14, 3], [4465, 1, 0, 14, 2],
    [4590, 1, 0, 20, 2], [4650, -1, 0, 20, 3], [4700, 1, 0, 24, 3], [4755, -1, 0, 24, 2], [4860, 1, 0, 22, 2], [4880, -1, 0, 20, 2],
    [66, 1, 3, 14, 2], [135, -1, 3, 14, 3], [205, 1, 3, 14, 2], [300, -1, 3, 14, 2], [370, 1, 3, 14, 3], [500, -1, 3, 14, 2], [560, 1, 3, 14, 3], [620, 1, 3, 14, 2],
  ].map(([d, side, r, out, n]) => [d, 'swim', Array(n).fill('swan'), side, r, out]),
];
const FOLK_NEAR = { ...FOLK_AT, verge: 2.3, air: 2.3 }; // the walls stand close here: nearer the road than on the islands

// The time of day by the share of the way along: 0 morning, 1 sunset, 2 night. perth-scene.js lights it.
const DAY = [[0, 0], [0.3, 0], [0.44, 1], [0.56, 1], [0.76, 2], [1, 2]];
export function dayAt(share) {
  const x = Math.max(0, Math.min(1, share)), i = Math.max(1, DAY.findIndex(([k]) => k >= x)), [a, p] = DAY[i - 1], [b, q] = DAY[i];
  return p + ((q - p) * (x - a)) / (b - a);
}

const smooth = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
const nearest = (R, x, z) => R.samples.reduce((b, s) => (Math.hypot(s.x - x, s.z - z) < Math.hypot(b.x - x, b.z - z) ? s : b));

// Heights from control points: a curve that never overshoots, a separate one each side of a leap.
function heights(R, knots, leaps) {
  const cuts = [-1, ...leaps.map(([lip]) => lip), knots.length - 1], pieces = cuts.slice(1).map((c, i) => knots.slice(cuts[i] + 1, c + 1)).map((K) => ({ hi: K.at(-1)[0], f: monotone(K) }));
  for (const s of R.samples) s.y = (pieces.find((p) => s.d <= p.hi + 1e-6) || pieces.at(-1)).f(s.d);
}
// Where two roads share ground they are one height: a side way takes the road's until they part, then eases to its own.
function mouths(main, R, T) {
  const S = R.samples, over = S.map((s) => { let b = null, bd = Infinity; for (let i = Math.max(0, R.from - 20); i <= Math.min(main.samples.length - 1, R.to + 20); i++) { const m = main.samples[i], d = Math.hypot(m.x - s.x, m.z - s.z); if (d < bd) { bd = d; b = m; } } return { y: b.y, on: bd < b.hw + s.hw + 1 }; });
  const a = over.findIndex((o) => !o.on), z = over.findLastIndex((o) => !o.on);
  S.forEach((s, i) => {
    if (i < a || i > z) { s.y = over[i].y; s.mouth = true; return; }
    const u = Math.min(smooth(((i - a) * R.step) / T.level), smooth(((z - i) * R.step) / T.level));
    s.y = (i - a < z - i ? over[Math.max(0, a - 1)].y : over[Math.min(S.length - 1, z + 1)].y) * (1 - u) + s.y * u;
  });
}

// A short wall on the river way (3), [road, from m, to m], in a race with a player on Help and in no other, as on Meadow Isle
// (wake.js HELP_RAILS): where it leaves Riverside Drive. The rest of the edge is open for everybody. It had two more walls
// until a test race showed they made it too safe.
export const HELP_RAILS = [[3, 30, 110]];

export function buildPerth(T = PERTH, folk = FOLK) {
  const flat = (P) => P.map(([x, z]) => [x, z, 0]);
  const road = corners(MAIN), probe = buildGraph({ main: { points: road, hw: T.hw, open: true }, branches: [] }).main;
  const rounded = (w) => { const end = ([x, z]) => { const q = nearest(probe, x, z); return [q.x, q.z, 0]; }; return corners([end(w.from), ...w.points, end(w.to)]).slice(1, -1); };
  const def = { main: { points: road, hw: T.hw, open: true }, branches: WAYS.map((w) => ({ id: w.id, from: nearest(probe, ...w.from).d, to: nearest(probe, ...w.to).d, points: w.round ? rounded(w) : flat(w.points), hw: T[w.hw] })) };
  const G = buildGraph(def), R0 = G.main, at = MAIN.map(([x, z]) => nearest(R0, x, z).d);
  heights(R0, MAIN.map((p, i) => [at[i], p[2]]), LEAPS);
  for (const [a, b] of LEAPS) markGap(G, 0, at[a], at[b]);
  WAYS.forEach((w, n) => {
    const R = G.ribbons[n + 1], K = w.points.map(([x, z, y]) => [nearest(R, x, z).d, y]);
    heights(R, [[0, R0.samples[R.from].y], ...K, [R.length, R0.samples[R.to].y]], w.leaps.map(([a, b]) => [a + 1, b + 1]));
    mouths(R0, R, T);
    if (w.id === 'river') markOpen(G, n + 1, (s) => !s.mouth); // before its leaps, which are gaps and not open
    for (const [a, b] of w.leaps) markGap(G, n + 1, K[a][0], K[b][0]);
  });
  markRails(G, HELP_RAILS);
  const land = perthGround(MAP, G);
  for (const R of G.ribbons) for (const s of R.samples) { const y = land.bare(s.x, s.z), wet = land.water(s.x, s.z); s.bridge = wet || s.gap || s.y - y > T.bridgeOver; s.base = s.bridge ? s.y - T.deck : s.y - 1.2; }
  const spot = (d, r = 0) => ({ r, d });
  const track = {
    name: 'Perth city road', draw: 'perth-scene.js', ribbons: G.ribbons, graph: G, length: G.length, pieces: {},
    laps: 1, startAt: T.startAt, finishAt: at[AT.finish], deck: T.deck, gapPast: T.gapPast,
    pickups: PICKUPS.map((d) => T.pickupLat.map((lat) => { const p = pointOn(R0, d, lat); return { x: p.x, z: p.z, y: heightOn(R0, d), d, r: 0 }; })),
    places: { grid: spot(T.startAt), drop: spot(at[LEAPS[0][0]]), towers: spot(at[AT.towers]), quay: spot(at[AT.quay]), river: spot(at[AT.river]), path: spot(at[AT.path]), bridge: spot(at[AT.bridge]), finish: spot(at[AT.finish]), steps: spot(G.ribbons[1].length / 2, 1), lanes: spot(G.ribbons[2].length / 2, 2), boats: spot(G.ribbons[3].length / 2, 3) },
    heightAt: (d, r = 0) => heightOn(G.ribbons[r], d),
    floorAt: (x, z) => Math.max(0, land.at(x, z)), // a fall is caught over the land or the water
    kit: 'card', hazards: HAZARDS, islands: [], groundAt: land.at, land, map: MAP,
  };
  track.fill = buildFill(track, FILL);
  for (const [id, d, lat] of SIDE_PADS) {
    const r = G.ribbons.findIndex((R) => R.name === id), R = G.ribbons[r], p = pointOn(R, d, lat), P = FILL.pad;
    track.fill.pads.push({ r, d, lat, x: p.x, z: p.z, y: heightOn(R, d), h: p.h, hw: P.hw, half: P.half, slope: Math.atan2(heightOn(R, d + P.half) - heightOn(R, d - P.half), 2 * P.half) });
  }
  return { ...track, folk: openFolk(track, folk, FOLK_NEAR), alive: true, scored: true, lines: 0.6, wall: WALL, helpRails: HELP_RAILS, steady: true, drift: true, chain: true, fights: true, crowd: T.crowd, rivals: crowd(T.crowd.first.fast, { ...CROWD, ...T.crowd }), band: BAND, rules: RULES, grid: { gridLat: 2.6, gridStagger: 2.6 } };
}
