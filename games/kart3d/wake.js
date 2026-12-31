// kart3d: "Islands wake up", the Sky Islands level that changes every lap (docs/kart3d/PROJECT-PLAN.md, section of that
// name). Its own track, ?track=wake; ?track=sky stays as it was. `alive` turns on what only this level
// has: the music and the acting drivers. The road is built by sky.js from the layout below: 15 m wide (Sky Islands is 26),
// a new Meadow Isle that winds through a wood round one great tree, then Sky Islands' ring with weaves put in.
import { SKY, LAYOUT, buildSky } from './sky.js';
import { pointOn, heightOn, markRails } from './graph.js';
import { birdCoins } from './bird.js';
import { crowd, CROWD } from './crowd.js';
import { openFolk } from './folk.js';

export const MUSIC = {
  base: '../../assets/third_party/music-cc0/', formats: ['ogg', 'm4a'],
  files: ['pure-raceway/pure-raceway.ogg', 'sunny-city/sunny-city.ogg', 'joyful-jungle/joyful-jungle.ogg'], // Block Kart's three (CC0)
  lastLap: 1.12, // the last lap plays this much quicker, at the same pitch
};

export const WAKE = { ...SKY, scale: 1, mainHw: 7.5, widen: 34, hedgeHw: 5, gapHw: 5, spinHw: 5, pickupLat: [-4.5, -1.5, 1.5, 4.5] };

// Race metres [x, z south, height].
const MAIN = [
  [-86, 188, 0], [-134, 198, 0], [-188, 200, 0], [-239, 195.4, 1],                       // 0-3 the start, west into the wood; Hedge Cut turns off right at 2
  [-282.5, 150.3, 4], [-272.6, 99.8, 7], [-282.1, 67.6, 5], [-280, 18, 3],                         // 4-7 the outside of the great tree, over the hill
  [-288, -30, 6], [-256, -66, 10], [-228, -104, 14],                                      // 8-10 the bridge, weaving up to the rocks
  [-188, -135, 17], [-146, -166, 20], [-108, -146, 22], [-84, -147, 22], [-56, -146, 22], // 11-15 Rocky Peaks, the kink (it puts a kart nobody steers on the right), Gap Jump's mouth on the left at 14
  [-26, -120, 21], [16, -74, 17], [66, -92, 14],                                          // 16-18 the Long Bridge, down
  [114, -137, 14], [165, -151, 14], [211, -120, 14], [217, -68, 14], [182, -31, 14],    // 19-23 Block Works, the outside
  [134, -6, 14], [112, 44, 14.5], [80, 90, 15], [91, 145, 17],                           // 24-27 the approach, low, under the deck
  [123, 185, 20.5], [174, 200, 24], [219, 174, 26], [231, 128, 26],                      // 28-31 round Cloud Top, climbing
  [208, 91, 26], [160, 80, 26], [114, 86, 26], [80, 91, 26], [57, 94, 26],               // 32-36 its north edge, the deck, 36 the lip
  [23, 98, 10], [-10, 116, 6], [-46, 160, 1.5],                                           // 37 the landing (the Big Drop), back to the line
];
const AT = { hedgeFrom: 2, hedgeTo: 7, gapFrom: 14, gapTo: 19, spinFrom: 19, spinTo: 23, crossUnder: 26, crossOver: 35, lip: 36, land: 37 };
const s57 = (P) => P.map(([x, y, h]) => [x * SKY.scale, y * SKY.scale, h]);
const isle = ([x, y, rx, ry]) => [x * SKY.scale, y * SKY.scale, rx * SKY.scale, ry * SKY.scale];

// The fill (sky-fill.js FILL's shape): coin lines [from, to, how many, lat, wave], pads only where the next bend can be taken
// at a boost's speed, bubbles [d, lats].
const FILL = {
  coinUp: 1.3, bubbleUp: 1.9, pad: { hw: 2.4, half: 5, lat: 3.4 }, arc: 3, // coins lie on the harder line: the inside of a bend, or right by the outside wall
  main: [
    [145, 170, 3, 0, 2.5], [208, 238, 4, 8, 0], [254, 274, 3, -8, 0], [385, 409, 3, 4.5, 0], [471, 495, 3, -4.5, 0], [569, 593, 3, 4.5, 0],
    [699, 727, 3, 0, 2.5], [799, 829, 4, -8.5, 0], [875, 893, 2, 0, 0], [1032, 1082, 5, 10, 0], [1181, 1207, 3, -4.5, 0],
    [1287, 1313, 3, -4.5, 0], [1350, 1368, 3, -4.5, 0], [1401, 1459, 5, -10.5, 0], [1517, 1551, 3, 11.5, 0], [1569, 1609, 4, -10.5, 0], [1699, 1719, 3, 0, 0], [1859, 1883, 3, 4.5, 0],
  ],
  // big coins, ten each, one on either way at the first two forks, so every route passes four a lap: by Hedge Cut's open edge;
  // the far side of the great tree's bend; in the air over Gap Jump; the outside of the Long Bridge's bend; tight inside Cloud
  // Top's long drift; in the air over the Big Drop, off to the side
  bigUp: 2.3, big: [['hedge', 120, 3.9], ['main', 248, 10.2], ['gapjump', 'gap', 4.2], ['main', 846, 10.2], ['main', 1488, -13], ['main', 'gap', -4.6]],
  hedge: [[52, 150, 5, 0, 0]], gapjump: [[28, 46, 2, 0, 0], [112, 157, 4, 0, 2]], spinners: [[42, 80, 4, 0, 0]],
  pads: [128, 527, 1242, 1672, 1843],
  bubbles: [[52, [-2.6, 2.6]], [432, [-2.6, 2.6]], [619, [0]], [762, [-2.6, 2.6]], [1157, [-2.6, 2.6]], [1337, [0]], [1825, [-2.6, 2.6]]],
};

export const WAKE_LAYOUT = {
  ...LAYOUT, name: 'Islands wake up', main: MAIN, at: AT,
  hedge: [[-214, 172, 0], [-226, 124, 0], [-246, 74, 0]],                                // Hedge Cut: the inside of the great tree
  gapjump: [[-54, -160, 22], ...s57(LAYOUT.gapjump).slice(1)], spin: s57(LAYOUT.spin), pickups: s57(LAYOUT.pickups).slice(1, 3).concat([[-150, 196]]),
  islands: [
    { area: 'meadow', name: 'Meadow Isle', h: 0, blobs: [[-218, 108, 98, 122], [-105, 186, 74, 48]] },
    ...LAYOUT.islands.slice(1).map((isl) => ({ ...isl, blobs: isl.blobs.map(isle) })),
  ],
  fill: FILL,
  // the bends to drift in, 26 to 32 m wide: the great tree, the Long Bridge's bend, Block Works, and all the way round Cloud Top
  wide: [[175, 305, 13], [762, 872, 13], [997, 1115, 15], [1372, 1652, 16]],
  places: { sweep: 5, rocks: 12, blocks: 21, clouds: 31 },
};

// The trunks bent right over the road, at these metres (wake-scene.js draws them). The giant magpie sits on top of the second,
// over the middle of the road, facing the karts as they come down the start.
export const ARCH = { at: [30, 176, 246, 316], up: 15, top: 2, lean: 1.2, bird: 1 };
export function archPoint(track, n, lat, i) { return pointOn(track.graph.main, ARCH.at[n] + i * ARCH.lean, (n % 2 ? 1 : -1) * lat); }
function perch(track) {
  const p = archPoint(track, ARCH.bird, -ARCH.top, 3), back = pointOn(track.graph.main, p.s.d - 60, 0);
  return { perch: [p.x, p.s.y + ARCH.up + 4.6, p.z], yaw: Math.atan2(back.x - p.x, back.z - p.z) };
}

// A wall is slid along, as in Block Kart, as a strong bounce back spoils the drive. It turns
// the nose `turn` of the way to the road line a second (by turnMax rad at most) and takes `drag` of the speed a second,
// `square` more the squarer the hit. A nose more than about 100 degrees off the road (cos under `back`) is turned the way it
// faces. heard: how square a touch makes a sound; quiet: seconds off the wall before the next one does.
export const WALL = { turn: 7, turnMax: 0.5, drag: 0.5, square: 1.6, back: -0.2, heard: 0.12, quiet: 0.35 };

// The rubber band, by the speed picked: the most a rival well ahead eases off, and the most one well behind finds. Block Kart's
// (22% and 25%, at a pace of 1.03) gave a kart 10 s better over a race no more wins. Here a good drifter still wins, by seconds.
const band = (pace, slow, fast) => ({ pace, start: 10, span: 200, slow, fast });
export const BAND = { slow: band(1, 0.12, 0.2), fast: band(0.98, 0.08, 0.23), super: band(1.12, 0.03, 0.08) };
// Things to dodge (hazards.js): [metres along the lap, kind, from which speed, options]. 1 is on at every speed, 2 at Fast and
// Super, 3 at Super only. Each stands where the road up to it can be seen; none by a pad, a gap, a fork's mouth or an item.
export const HAZARDS = [
  [32, 'pins', 2, { lat: 2.6 }], [176, 'roll', 1], [318, 'gate', 2], [404, 'swing', 3], [492, 'roll', 2], [576, 'gate', 1], [714, 'swing', 2],
  [892, 'roll', 2], [963, 'pins', 2, { lat: -2.2 }], [1056, 'pins', 1, { lat: -5 }], [1200, 'gate', 2], [1302, 'swing', 1], [1440, 'roll', 2, { n: 2 }], [1550, 'pins', 3, { lat: 4 }], [1712, 'roll', 3], [1900, 'gate', 1],
];
// The characters beside the road (folk.js): [metres, how, who, side (-1 left, 1 right), which road]. One that runs or flies keeps
// ahead of the player for about 5 s, so these follow on from each other round the lap; none starts before a road joins or
// runs on past where one leaves, as it goes back to its spot when the player is on another road.
export const FOLK = [
  [20, 'run', 'emu', 1], [60, 'cheer', ['quokka', 'cane-toad', 'quokka'], -1], [148, 'cheer', ['kookaburra', 'quokka'], -1], [190, 'run', 'quokka', 1], [222, 'cheer', ['cane-toad', 'quokka', 'kookaburra'], -1],
  [258, 'run', 'goanna', -1], [292, 'cheer', ['quokka', 'cane-toad'], 1], [338, 'cheer', ['kookaburra', 'quokka'], -1], [400, 'fly', 'bee', -1], [450, 'float', 'quokka', 1], [485, 'fly', 'magpie', 1], [545, 'float', 'kookaburra', -1], [575, 'fly', 'bee', -1],
  [700, 'float', 'cane-toad', 1], [715, 'fly', 'magpie', 1], [742, 'float', 'kookaburra', -1], [800, 'float', 'quokka', 1], [850, 'fly', 'bee', 1], [936, 'cheer', ['quokka', 'kookaburra', 'cane-toad'], 1], [985, 'float', 'quokka', -1], [1015, 'run', 'emu', 1], [1030, 'float', 'cane-toad', -1], [1064, 'cheer', ['cane-toad', 'quokka'], 1], [1078, 'float', 'kookaburra', -1], [1118, 'float', 'quokka', -1],
  [1165, 'float', 'kookaburra', 1], [1195, 'fly', 'magpie', -1], [1250, 'float', 'quokka', 1], [1330, 'fly', 'bee', 1], [1395, 'float', 'cane-toad', 1], [1455, 'fly', 'magpie', 1], [1500, 'float', 'quokka', 1], [1545, 'float', 'kookaburra', 1], [1514, 'run', 'emu', -1], [1548, 'cheer', ['quokka', 'cane-toad', 'kookaburra'], -1],
  [1615, 'fly', 'bee', 1], [1660, 'float', 'quokka', -1], [1720, 'fly', 'magpie', -1], [1765, 'float', 'kookaburra', 1], [1830, 'fly', 'bee', 1], [1870, 'float', 'cane-toad', -1], [1914, 'cheer', ['quokka', 'kookaburra', 'quokka'], -1],
  [50, 'fly', 'bee', 1, 1], [112, 'cheer', ['quokka', 'cane-toad'], 1, 1], [172, 'cheer', ['kookaburra'], -1, 1], [60, 'fly', 'magpie', -1, 2], [130, 'float', 'quokka', -1, 2], [40, 'cheer', ['kookaburra', 'quokka'], 1, 3], [84, 'cheer', ['cane-toad', 'quokka'], 1, 3],
];
// Coins: driven through, not pulled in from across the road, and seven pay less than a good drift.
export const RULES = { coinRadius: 2.6, coinPull: 3.4, coinMul: 1.05, bonusBoost: 0.6, bonusShare: 1.3 };

// Short walls on the shortcuts' open edges, [road, from m, to m], in a race with a player on Help and in no other, and only
// where somebody is most likely to drive off, as walls all along took the risk away. They
// stand where Hedge Cut (1) and Gap Jump (2) leave the main road. Their second bends have none, as walls
// there made the shortcuts too safe: past the way in, and all along Spinner Yard, the edge is open.
export const HELP_RAILS = [[1, 30, 60], [2, 25, 66]];

export function buildWake(T = WAKE, Y = WAKE_LAYOUT) {
  const track = buildSky(T, Y);
  markRails(track.graph, HELP_RAILS);
  track.fill.coins.push(...birdCoins(track)); // the ones the magpie lets go
  return { ...track, draw: 'wake-scene.js', bird: perch(track), alive: true, scored: true, lines: 0.6, wall: WALL, helpRails: HELP_RAILS, steady: true, drift: true, chain: true, fights: true, crowd: true, rivals: crowd(CROWD.first.fast), hazards: HAZARDS, folk: openFolk(track, FOLK), band: BAND, rules: RULES, grid: { gridLat: 2.6, gridStagger: 2.6 } };
}
