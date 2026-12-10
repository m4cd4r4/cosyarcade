// Block Kart - the Cottesloe track (layout A, Beach Loop: docs/kart/COTTESLOE-DESIGN.md, rulings at its end).
// Plan view in metres: x east, z south, the sea to the west. Two levels:
//  - the upper level, UP = 9 m: Marine Parade on top of the seawall, a walled road (a deck), with the pine lawn
//    lane beside it, the seawall jump off its edge, and a deck bridge over the beach path at the north end;
//  - the beach level, 0 m: MOSTLY OPEN GROUND. The sand and the shallows are one big driving area (AREA) you can
//    drive anywhere on, with low walls only at the water's edge and the seawall/cliff edges. The beach routes are
//    guides painted on the sand (lines, arrows, coin trails), not walled roads.
// The road graph (graph.js) still runs through all of it: lap progress, wrong way, respawn and the computer karts'
// lines come from it. Control points are [x, height, z] (a 4th { edge: true } = a drop off the seawall).
export const UP = 9;

export const COT = {
  hwDeck: 14, hwBeach: 16, hwLawn: 10, hwWall: 9, hwShore: 10, hwTunnel: 9, hwJetty: 8,
  jettyH: 2.6,
  wallFrom: 1.0,   // a raised road this high or more has walls at its edges
};

// The coast: where the sand meets the water (the shallows run on out to the wall line).
export const COAST = [[130, -40], [118, 40], [112, 120], [102, 220], [96, 320], [102, 400], [110, 440], [118, 480], [126, 540], [136, 640]];

// The driving area at beach level: sand + shallows. Its edge is a wall (the float line in the water, the seawall,
// the cliff under Marine Parade, the groyne end). Holes are solid blocks: the Indiana terrace either side of its tunnel.
export const AREA = {
  outer: [
    // the south edge cuts in north of the groyne jetty, so no sand runs on beside it under its ramp (a dead end)
    [98, 45], [92, 120], [80, 220], [74, 320], [80, 400], [86, 440], [94, 478], [170, 482], [190, 498], [214, 516],
    [262, 516], [270, 480], [292, 448], [316, 412], [333, 368], [333, 128],
    // under the deck the sand narrows into the foot of the ramp loop, so a kart that misses the ramp slides onto it
    [372, 128], [394, 110], [394, 86], [372, 70], [312, 62], [300, 45],
  ],
  holes: [
    [[176, 240], [190, 240], [190, 336], [176, 336]],           // Indiana terrace, west of the tunnel
    [[210, 240], [252, 240], [252, 336], [210, 336]],           // Indiana terrace, east of the tunnel (the teahouse on top)
  ],
};

// Solid blocks with a top: the seawall embankment under Marine Parade, the terrace either side of the tunnel.
// The camera never goes inside one.
export const SOLIDS = [
  { poly: [[333, 128], [470, 128], [470, 368], [333, 368]], top: UP, kind: 'seawall' },
  { poly: AREA.holes[0], top: UP, kind: 'terrace' },
  { poly: AREA.holes[1], top: UP, kind: 'terrace' },
];
// Roofs: the tunnel under the Indiana terrace (underside 7 m, top at the terrace top).
export const ROOFS = [{ poly: [[190, 240], [210, 240], [210, 336], [190, 336]], bottom: 7, top: UP }];

const E = { edge: true };
export function cottesloeDef() {
  const main = [
    // Marine Parade, heading south from the start line
    [345, UP, 120], [345, UP, 200], [345, UP, 290], [343, UP, 362],
    // the ramp down to the sand at the south end
    [330, 7.2, 418], [298, 3.4, 462], [252, 0, 488],
    // the open sand flat, north along the beach
    [206, 0, 490], [170, 0, 466], [150, 0, 425], [138, 0, 350], [134, 0, 280], [142, 0, 212], [164, 0, 156],
    [198, 0, 112], [250, 0, 92], [300, 0, 88],
    // east under the Marine Parade deck, up the ramp loop and back onto the Parade
    [345, 0, 92], [388, 0, 98], [418, 3.6, 86], [432, 8.2, 50], [414, 9, 16], [376, 9, 12], [352, 9, 44], [346, 9, 84],
  ];
  const branches = [
    // pine lawn lane: inland of the Parade, among the Norfolk pines (upper level, walled)
    { id: 'pines', kind: 'lawn', near: [[345, 168], [345, 304]], hw: COT.hwLawn,
      points: [[350, UP, 186], [366, UP, 206], [376, UP, 236], [376, UP, 262], [366, UP, 282], [352, UP, 296]] },
    // seawall jump: off the Parade's edge, down to the sand (the Spring shortcut)
    { id: 'seawall', kind: 'jump', near: [[344, 318], [172, 468]], hw: COT.hwWall,
      points: [[339, UP, 330], [331, UP, 341], [322, UP, 350], [314, UP, 357, E], [294, 0, 376], [262, 0, 404], [228, 0, 432], [196, 0, 454]] },
    // splashy shoreline: along the water's edge, in the shallows (paint on open ground)
    { id: 'shore', kind: 'shore', near: [[149, 418], [166, 152]], hw: COT.hwShore,
      points: [[136, 0, 402], [112, 0, 368], [94, 0, 318], [92, 0, 262], [98, 0, 214], [112, 0, 182], [136, 0, 160]] },
    // teahouse tunnel: under the Indiana terrace
    { id: 'tunnel', kind: 'tunnel', near: [[149, 418], [166, 152]], hw: COT.hwTunnel,
      points: [[166, 0, 400], [188, 0, 370], [200, 0, 340], [200, 0, 290], [200, 0, 236], [194, 0, 206], [180, 0, 176]] },
    // groyne jetty: out over the water on the groyne and back, a gap jump on its straight, just past the water's edge
    { id: 'jetty', kind: 'jetty', near: [[214, 490], [146, 410]], hw: COT.hwJetty, gaps: [[0.33, 0.365]],
      points: [[192, 0.5, 501], [168, 1.4, 510], [140, COT.jettyH, 514], [100, COT.jettyH, 514], [64, COT.jettyH, 502], [46, COT.jettyH, 476],
        [48, COT.jettyH, 446], [66, COT.jettyH, 428], [92, 1.8, 418], [112, 0.4, 412], [128, 0, 410]] },
  ];
  return { main, branches };
}

// Bubbles (K1b): 3 spots a lap on the easy route, 150 m+ apart, plus one on every side route. [ribbon, fraction, lanes]
export const BUBBLES = [
  ['main', 0.13, [-3, 3]],   // Marine Parade, before the pine lawn turn-off ends
  ['main', 0.47, [0]],       // the beach run
  ['main', 0.78, [-3, 3]],   // the beach path before the deck
  ['pines', 0.5, [0]], ['seawall', 0.62, [0]], ['shore', 0.5, [0]], ['tunnel', 0.85, [0]], ['jetty', 0.8, [0]],
];
// Coin trails along the guides: [ribbon, from, to, count, lane, wave]
export const COINS = [
  ['main', 0.03, 0.09, 4, 0, 0],
  ['main', 0.38, 0.44, 4, 0, 3],
  ['main', 0.55, 0.61, 5, 0, 3],
  ['main', 0.68, 0.73, 4, 0, 0],
  ['pines', 0.25, 0.7, 4, 0, 0],
  ['seawall', 0.66, 0.92, 4, 0, 0],
  ['shore', 0.3, 0.7, 4, 0, 2],
  ['tunnel', 0.3, 0.7, 4, 0, 0],
  ['jetty', 0.2, 0.42, 3, 0, 0],
];
// Boost pads: [ribbon, fraction]
// Round 2: the longer side routes get pads too, so every route takes roughly the same time (measured by bots, PR notes)
export const PADS = [['main', 0.06], ['main', 0.52], ['jetty', 0.12], ['jetty', 0.55], ['jetty', 0.4], ['jetty', 0.86], ['shore', 0.2], ['tunnel', 0.12], ['pines', 0.3]];

// Landmarks (the 3D pieces live in shared/places/cottesloe.js)
export const LANDMARKS = {
  teahouse: { x: 231, z: 288, rot: -Math.PI / 2 },   // on the east terrace, facing the sea
  pines: [
    // along the Parade and on the pine lawn (upper level)
    [364, UP, 140], [392, UP, 200], [392, UP, 262], [364, UP, 322], [362, UP, 160], [361, UP, 246], [392, UP, 300], [362, UP, 312],
    [412, UP, 175], [414, UP, 290], [380, UP, 350], [440, UP, 160], [446, UP, 250], [444, UP, 340],
    // at the foot of the seawall on the beach grass (no karts reach them: the seawall edge walls are 2 m out)
    [462, 0, 40], [300, 0, 30], [258, 0, 34], [218, 0, 30],
    // on the terrace
    [182, UP, 250], [182, UP, 326], [246, UP, 250], [246, UP, 326],
  ],
  groyne: [[200, 508], [24, 498]],
  net: [[48, 150], [40, 250], [36, 350], [44, 440], [60, 560]],
  sharks: [[20, 220], [14, 330], [22, 420]],
  dolphins: [[-30, 180], [-40, 380], [-20, 560]],
};
