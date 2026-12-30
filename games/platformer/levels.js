// Sky Hop levels, defined as tile strings. Plan: docs/SKYHOP-PLAN.md (wave 8).
// Levels are built from 24-column segments; each segment is 9 rows (level rows 5..13).
// Legend:
//  #  solid ground      =  cloud platform (stand on it, jump up through it)
//  o  collectible       @  hero start        C  checkpoint flag     G  goal flag
//  S  bouncy spring flower
//  g  blob (walks)      p  pinecone (rolls)  b  grumpy bee (floats)
//  h  moving platform (slides sideways)      v  moving platform (slides up/down)
//  T  roo trampoline: its left end; 3 tiles wide, in the row the cat walks in (segment row 5)
//  %  crumbly red-dirt ledge: stand on it like a cloud; it drops soon after the cat lands, then comes back (crumble.js)
//  L  swinging log: the branch it hangs from (log.js); always in segment row 0 over flat ground
//  Y  rope swing: where the rope is tied (rope.js), the tile's left edge; in segment row 0 over the middle of an 8-tile pit
//  +  1-up (one more life), placed by a level's oneUp spot
//  Q  opal: about 10 s of shimmer: nothing hurts, critters touched are knocked out, 50% faster, thrown out of pits (opal.js)
//  B  boomerang: picked up, thrown with X / E / pad X or Y / the touch button; back to the cat (boomerang.js)
//  k  kangaroo coin: the cat becomes a kangaroo (much higher ground jump) until hurt (roo.js)
//  M  magpie on a post: the tile's bottom middle is the top of the post. Swoops at a cat that stands still (magpie.js)
//  H  bike helmet with cable ties: blocks magpie swoops until a knock or a fall (magpie.js)
//  U  kookaburra on a gum limb: the tile's left edge, in segment row 0 over flat ground; laughs and drops gumnuts (kooka.js)
//  w  billabong water: swim in it (hold jump to swim up, leap out at the surface); never hurts (swim.js)
//  J  glow-worms: a colony hanging under the cloud just above; lights up as the cat comes (glow.js, night levels)
//  $  gold coin: 3 per level, placed by each level's gold list below (never in a shared segment)
//  ---- Kings Park (Perth island): park.js holds the logic, game.js draws them
//  F  Federation Walkway deck: a glass-and-steel bridge high over a treetop gully (stand on it like a cloud)
//  n  DNA Tower tread: a white steel step (stand on it like a cloud; jump up through it)
//  N  DNA Tower: the bottom middle of its mast (the tile's left edge), on the ground; the treads above zigzag up it
//  A  giant boab: the bottom middle of its trunk; its hollow hides the level's 1-up until the cat comes close
//  r  creek stepping stone: solid rock standing up out of the creek water
//  t  hollow stump (a block 2 wide, 2 tall): stand on it and press down to go into the level's cave (cave.js)
//  V  exit stump (the same size): the cat comes back up out of it; the k-th 't' leads out of the k-th 'V'
//  ---- Rottnest Island (Perth island): rottnest.js holds the logic, game.js draws them
//  f  ferry: its deck's left end, at the left jetty, in the ground row over sea water ('w' to the right of it);
//     it sails to the far jetty and back, waiting at each
//  q  quokka: friendly; hops about on the grass, smiles for a selfie and gives a gumnut when the cat reaches it
//  l  salt-lake water: the cat floats on top instead of sinking; a jump press jumps out
//  ---- Cottesloe Beach (Perth island): cottesloe.js holds the logic, game.js draws them
//  i  swim ring: its left end, 2 tiles wide, in the ground row floating on sea water ('w' after it)
//  s  shark: cruises to and fro under the water along the shark net (the run of water in its row); avoid only,
//     never stomped, a touch costs a heart
//  d  dolphin: the cat becomes a dolphin until hurt (swims fast, a high backflip on every jump)
//  ---- Sculpture by the Sea (Cottesloe Beach): sculpture.js finds them, sculpture-draw.js draws each one whole
//  8  stacked cubes: solid; each 2x2 block is one cube
//  0  giant ring, half buried in the sand: its band is one-way (walk through the hole, jump up through the band)
//  ~  mirror wave: solid steel swells and a curled lip, on posts in the shallows (a tile of air over the water)
//  *  big bright crab: solid; claws up, its shell between, on legs in the shallows (a tile of air over the water)
//  z  zoom pad: its left end, 2 tiles wide, in the row the cat walks in (segment row 5); shoots the cat forward
//     with a little hop, over a gap a plain jump cannot clear (zoom.js)
//  ---- Cottesloe Terraces (Perth island): terraces.js holds the logic, terraces-draw.js draws them
//  x  ladder rung: a column of them up a limestone wall; the top one is a ledge level with the wall's top
//  e  stone step: solid limestone (looks only)
//  D  drain mouth in the lawn (a run of 2): stand on it and press down; out of the k-th exit 'O', left to right
//  O  drain exit: the tile the cat pops out into, at the foot of a lower wall
//  a  sunbather on a towel, 2 tiles long: a bump nudges the cat back, landing on one bounces it; never a heart
//  P  picnic basket: a solid 1-tile hurdle; landing on its lid pops out a sandwich (a gumnut)
//  m  seagull on a beach light pole (the tile's bottom middle is the pole's top): swoops like a magpie (a heart)
//  c  chips: picked up, thrown with X / E / pad X or Y / the touch button; every gull near flies down to peck them
//  R  beach-ball spawner: rolls a ball left down the tiers every few seconds; a touch nudges, never a heart
//  u  umbrella trampoline: its pole's tile; a 3-tile canopy over it; land on it to bounce up a tall wall
//  ---- Pirate Ship (Perth island): pirate.js holds the logic, pirate-draw.js draws them
//  5  timber stump: solid (looks only)          _  grey plank: stand on it like a cloud
//  7  ninja frame bar: stand on it like a cloud; posts, nets and monkey bars are drawn round the bars
//  9  ship's hull: solid; its top row is the deck   -  yardarm: stand on it like a cloud; a mast holds it up
//  [  slide top, just past the bow at the deck's walking row; ']' its foot on the sand. Walk in, ride it down
//  Z  mermaid in a rock pool: friendly; smiles, waves and gives a seaweed flower when the cat reaches her
//  4  seaweed flower: a gumnut that grows by the rock pool
//  y  crane container: its left end at the near quay's edge, open harbour ('.') to the right of it; a riding cat is
//     swung across to the far side, then it swings back empty (fremantle.js)
//  X  shipping container: solid, stacked into steps (looks only)
//  E  emu boss          K  goanna boss      W  black swan boss (Perth; the arena floor is shallows, looks only)
//     (boss levels have no G: the flag drops when the boss is beaten)
// Ground top is always segment row 6, so segments join cleanly.

const W = 24;
const D = (n) => '.'.repeat(n);
const G = (n) => '#'.repeat(n);
const R = (...p) => p.join('').padEnd(W, '.');
const GR = () => [G(W), G(W), G(W)];

function seg(upper6, ground) {
  const rows = [...upper6, ...(ground || GR())];
  rows.forEach((r) => {
    if (r.length !== W) throw new Error('bad segment row width ' + r.length + ': ' + r);
  });
  if (rows.length !== 9) throw new Error('segment must have 9 rows');
  return rows;
}
const gapGround = (left, gap) => {
  const r = G(left) + D(gap) + G(W - left - gap);
  return [r, r, r];
};

// A(...[col, text]): one 24-column row with text placed at each column (later pairs overwrite).
const A = (...pairs) => {
  const a = D(W).split('');
  for (const [c, t] of pairs) for (let i = 0; i < t.length; i++) a[c + i] = t[i];
  return a.join('');
};

// Gumnut shapes vary per segment (ruling 2026-11-14 eve): arcs over gaps and critters, stairs up hills,
// columns over springs and lifts, a diamond, trails to the flag. The cat walks in row 5; row 2 is a full jump.
export const SEG = {
  // a little hop arc on flat ground
  start: seg([R(), R(), R(), A([11, 'oo']), A([10, 'o'], [13, 'o']), A([2, '@'], [9, 'o'], [14, 'o'])]),
  // stairs up, then a column to jump straight into
  flat: seg([R(), R(), A([7, 'o']), A([6, 'o'], [15, 'o']), A([5, 'o'], [15, 'o']), A([4, 'o'], [15, 'o'], [20, 'o'])]),
  // an arc over the blob
  flatBlob: seg([R(), R(), A([14, 'o']), A([13, 'o'], [15, 'o']), A([12, 'o'], [16, 'o']), A([6, 'o'], [14, 'g'])]),
  // an arc over the pit
  gap3: seg([R(), R(), A([11, 'o']), A([10, 'o'], [12, 'o']), A([9, 'o'], [13, 'o']), A([2, 'o'])], gapGround(10, 3)),
  gap4: seg([R(), R(), A([10, 'oo']), A([9, 'o'], [12, 'o']), A([8, 'o'], [13, 'o']), A([2, 'o'])], gapGround(9, 4)),
  // a mountain of gumnuts over the hill
  hills: seg([
    R(),
    A([12, 'o']),
    A([11, 'o'], [13, 'o']),
    A([9, 'o'], [15, 'o']),
    A([7, 'o'], [10, '####'], [17, 'o']),
    A([8, '########']),
  ]),
  // a diamond over the blob's block
  blobsHill: seg([
    A([12, 'o']),
    A([11, 'o'], [13, 'o']),
    A([12, 'o']),
    A([11, 'g']),
    A([9, '######'], [18, 'o'], [20, 'o']),
    A([3, 'g'], [7, G(10)], [21, 'g']),
  ]),
  // up the clouds: one on the low cloud, a pair and a top one on the high cloud, one under it
  floatPlat: seg([
    A([11, 'o']),
    A([10, 'o'], [12, 'o']),
    A([9, '=====']),
    A([6, 'o'], [17, 'o']),
    A([4, '====='], [15, '=====']),
    A([11, 'o'], [21, 'o']),
  ]),
  // a column above the spring, spread gumnuts on the high cloud
  spring: seg([
    A([12, 'o'], [15, 'o']),
    A([6, 'o'], [11, '======']),
    A([6, 'o']),
    A([6, 'o']),
    R(),
    A([3, 'o'], [6, 'S']),
  ]),
  // stairs down after the flag
  checkpoint: seg([R(), R(), R(), A([10, 'o']), A([12, 'o']), A([4, 'C'], [14, 'o'])]),
  // a small arc between the two bees
  bees: seg([R(), R(), A([8, 'b'], [18, 'b']), A([13, 'o']), A([12, 'o'], [14, 'o']), A([3, 'o'])]),
  // a column on the step, an arc where the pinecones roll
  pine: seg([R(), R(), A([9, 'o']), A([9, 'o'], [17, 'o']), A([16, 'o'], [18, 'o']), A([8, '###'], [14, 'p'], [21, 'p'])]),
  // one over each stepping cloud, one at the top of the hop between them
  stones: seg(
    [R(), R(), R(), A([12, 'o']), R(), A([11, 'o'], [13, 'o'])],
    [
      G(10) + D(1) + '=' + D(1) + '=' + D(1) + G(9),
      G(10) + D(5) + G(9),
      G(10) + D(5) + G(9),
    ]
  ),
  // a wave to ride across
  movingH: seg(
    [R(), R(), R(), R(), A([12, 'o']), A([10, 'o'], [14, 'o'])],
    [
      G(7) + D(2) + 'h' + D(7) + G(7),
      G(7) + D(10) + G(7),
      G(7) + D(10) + G(7),
    ]
  ),
  // a column up the lift, two on the high ledge
  movingV: seg(
    [R(), R(), A([18, 'o']), A([12, 'o'], [17, 'o']), A([12, 'o']), A([12, 'o'], [16, G(4)])],
    [
      G(9) + D(7) + G(8),
      G(9) + D(3) + 'v' + D(3) + G(8),
      G(9) + D(7) + G(8),
    ]
  ),
  // Sky Island: a row of small clouds over a pit, one step up and one step down; a rainbow arc across.
  cloudSteps: seg(
    [R(), A([12, 'o']), A([10, 'o'], [14, 'o']), A([8, 'o'], [16, 'o']), A([11, '===']), A([7, '==='], [15, '==='])],
    gapGround(6, 9) // the last cloud sits over ground: no corner to snag on
  ),
  // Boss arena: flat, no pits, at the end of the level (the level edge is the right wall).
  arena: seg([R(), R(), R(), A([10, 'o']), A([8, 'o']), A([6, 'o'])]),
  arenaEmu: seg([R(), R(), R(), R(), R(), R(D(12), 'E')]),
  arenaGoanna: seg([R(), R(), R(), R(), R(), R(D(12), 'K')]),
  arenaSwan: seg([R(), R(), R(), R(), R(), R(D(12), 'W')]),
  // ---- harder pieces for late levels (difficulty ramp, wave 3 step 4)
  // a wide pit: 5 tiles, the arc shows the jump
  gap5: seg([R(), R(), A([11, 'oo']), A([10, 'o'], [13, 'o']), A([9, 'o'], [14, 'o']), A([2, 'o'])], gapGround(9, 5)),
  // combined: a bee drifting over a pit, so the jump needs timing
  beeGap: seg([R(), R(), A([11, 'b']), A([11, 'o']), A([10, 'o'], [12, 'o']), A([3, 'o'], [18, 'o'])], gapGround(10, 3)),
  // combined: a pinecone rolling on the far side of a pit; a block keeps it 3 tiles off the landing
  pineGap: seg([R(), R(), A([9, 'oo']), A([8, 'o'], [11, 'o']), R(), A([3, 'o'], [15, '#'], [19, 'p'])], gapGround(8, 4)),
  // ---- wave 3 step 5: a log swinging across flat ground; gumnuts under it reward a well-timed run
  swingLog: seg([A([12, 'L']), R(), R(), R(), R(), A([3, 'o'], [10, 'o'], [12, 'o'], [14, 'o'], [21, 'o'])]),
  // ---- wave 3 step 6: a crumbly bridge over a pit too wide to jump; keep running and it holds.
  // A gumnut trail along the bridge leads the run.
  crumbleBridge: seg(
    [R(), R(), A([12, 'o']), R(), R(), A([3, 'o'], [9, 'o'], [11, 'o'], [13, 'o'], [20, 'o'])],
    [
      G(8) + '%'.repeat(7) + G(9),
      G(8) + D(7) + G(9),
      G(8) + D(7) + G(9),
    ]
  ),
  // ---- wave 3 step 7: a roo trampoline, then a cliff 6 tiles high (out of reach of a plain jump).
  // Gumnuts arc from the trampoline up over the cliff; one waits at the bottom on the far side.
  rooCliff: seg([
    A([14, G(6)]),
    A([13, 'o'], [14, G(6)]),
    A([13, 'o'], [14, G(6)]),
    A([12, 'o'], [14, G(6)]),
    A([14, G(6)]),
    A([3, 'o'], [10, 'T'], [14, G(6)], [22, 'o']),
  ]),
  // ---- wave 3 step 8: a rope swinging over a pit too wide to jump. Jump to catch it, let go as it swings
  // up to the right. Gumnuts sit on the swing's path; two more mark the landing.
  ropePit: seg(
    [A([12, 'Y']), R(), R(), R(), A([10, 'o'], [12, 'o'], [14, 'o']), A([3, 'o'], [18, 'o'], [20, 'o'])],
    gapGround(8, 8)
  ),
  // ---- wave 3 step 9: a kangaroo coin, then a cloud 5 tiles up: out of reach of a plain jump, an easy hop
  // for a kangaroo. A column of gumnuts shows the jump; more wait on the cloud. The path below stays flat.
  rooHop: seg([
    A([13, 'o'], [15, 'o'], [17, 'o']),
    A([12, '======']),
    A([10, 'o']),
    A([10, 'o']),
    A([10, 'o']),
    A([4, 'k'], [20, 'o']),
  ]),
  // ---- wave 3 step 9: an opal, then two blobs to run straight through and a pit to fall into and be
  // thrown out of. A plain cat jumps the blobs and the 4-tile pit as usual. Gumnuts arc over the pit.
  opalDash: seg(
    [R(), R(), A([18, 'oo']), A([17, 'o'], [20, 'o']), A([16, 'o'], [21, 'o']), A([2, 'Q'], [11, 'g'], [14, 'g'])],
    gapGround(17, 4)
  ),
  // ---- wave 3 step 9: a boomerang, then two bees drifting over the path at the height of its arc, with
  // gumnuts between them for the boomerang to grab. A plain cat ducks under or jumps the bees as usual.
  boomBees: seg([R(), R(), A([13, 'oo']), A([11, 'b'], [17, 'b']), R(), A([3, 'B'], [21, 'o'])]),
  // ---- wave 3 step 10: a kookaburra on a gum limb over flat ground; it drops three gumnuts as the cat comes.
  // Flat on purpose: the drops land where the cat walks.
  kooka: seg([A([13, 'U']), R(), R(), R(), R(), A([3, 'o'], [21, 'o'])]),
  // ---- wave 3 step 9: two magpies on posts with a bike helmet between them. Keep running and the first
  // misses; the helmet makes the second bonk off. A diamond of gumnuts over the helmet marks it.
  // ---- wave 3 step 10: a billabong between two raised banks, 12 tiles wide and 4 deep. Hold jump to swim up and
  // leap out at the surface; let go to sink. A trail of gumnuts along the bottom, an arc over the top for leapers.
  billabong: seg(
    [
      R(),
      R(),
      A([5, 'o'], [11, 'oo'], [18, 'o']),
      A([5, '#'], [18, '#']),
      A([4, '##'], [6, 'w'.repeat(12)], [18, '##']),
      A([3, '###'], [6, 'w'.repeat(12)], [16, 'o'], [18, '###']),
    ],
    [
      G(6) + 'w'.repeat(12) + G(6),
      G(6) + A([0, 'w'.repeat(12)], [2, 'o'], [5, 'o'], [8, 'o']).slice(0, 12) + G(6),
      G(W),
    ]
  ),
  // ---- wave 3 step 10: the night level's piece. Small clouds over a wide dark pit, glow-worms hanging under each;
  // they light up as the cat comes, so the next cloud shows before the jump. Short hops (2 tiles), all on one row
  // (a step up onto a jump-through cloud let a gliding Roxy slide in under it).
  glowSteps: seg(
    [R(), R(), R(), A([10, 'o'], [15, 'o']), A([7, 'o'], [12, 'o'], [17, 'o']), A([2, 'o'], [6, '==='], [11, '==='], [16, '==='], [21, 'o'])],
    [A([0, G(4)], [7, 'J'], [12, 'J'], [17, 'J'], [20, G(4)]), G(4) + D(16) + G(4), G(4) + D(16) + G(4)]
  ),
  magpies: seg([R(), A([6, 'M'], [18, 'M']), R(), A([12, 'o']), A([11, 'o'], [13, 'o']), A([2, 'o'], [12, 'H'], [22, 'o'])]),
  // ---- Kings Park (Perth island). Each piece appears alone first, in its own checkpoint section.
  // giant boab on flat ground; the 1-up (the level's oneUp spot) sits in its hollow, one row above the path
  boab: seg([R(), R(), R(), R(), A([7, 'o'], [17, 'o']), A([3, 'o'], [12, 'A'], [21, 'o'])]),
  // Federation Walkway: three steps up, a deck 18 tiles long over a deep gully of treetops, three steps down.
  // Gumnuts along the deck; the deck is level with the top step, so the cat walks straight on.
  walkway: seg(
    [
      R(),
      R(),
      A([6, 'o'], [9, 'o'], [12, 'o'], [15, 'o'], [18, 'o']),
      A([2, '#'], [3, 'F'.repeat(18)], [21, '#']),
      A([1, '##'], [21, '##']),
      A([0, '###'], [21, '###']),
    ],
    gapGround(4, 16)
  ),
  // DNA Tower: treads zigzag up 2 rows at a time (left, right, then the wide lookout on top). Gumnuts mark each
  // step; the path below runs under the treads, so the climb is a choice (the gold waits at the top).
  dnaTower: seg([
    A([8, 'n'.repeat(8)]),
    A([14, 'o']),
    A([13, 'nnn']),
    A([9, 'o']),
    A([8, 'nnn']),
    A([3, 'o'], [12, 'N'], [20, 'o']),
  ]),
  // Naturescape creek: four stepping stones, one row above the bank, with 2 tiles of water between. A slip means a
  // swim (water never hurts); a gumnut on each stone, one more on the creek bed by the gold.
  creekStones: seg(
    [R(), R(), R(), R(), A([8, 'o'], [11, 'o'], [14, 'o'], [17, 'o']), A([2, 'o'], [8, 'r'], [11, 'r'], [14, 'r'], [17, 'r'], [22, 'o'])],
    [
      G(6) + 'wwrwwrwwrwwrww' + G(4),
      G(6) + 'wwrwwrwwrwwrww' + G(4),
      G(W),
    ]
  ),
  // Naturescape rope swing: the rope pit, but the 8-tile gap is creek water over a solid bed. A miss is a swim.
  creekRope: seg(
    [A([12, 'Y']), R(), R(), R(), A([10, 'o'], [12, 'o'], [14, 'o']), A([3, 'o'], [18, 'o'], [20, 'o'])],
    [G(8) + 'w'.repeat(8) + G(8), G(8) + 'w'.repeat(8) + G(8), G(W)]
  ),
  // the hollow stump: a big gum stump, 2 tiles wide and 2 tall, with a dark hole on top. Stand on it and press down
  // to go into the level's cave (cave.js); jumped over, it is a plain hurdle. Gumnuts arc over it.
  stumpIn: seg([R(), R(), A([11, 'oo']), A([8, 'o'], [15, 'o']), A([11, 'tt']), A([3, 'o'], [11, 'tt'], [20, 'o'])]),
  // the exit stump: the cat pops out of its top coming back up from the cave; from the surface, a plain hurdle
  stumpOut: seg([R(), R(), A([11, 'oo']), R(), A([11, 'VV']), A([4, 'o'], [11, 'VV'], [18, 'o'])]),
  // ---- Rottnest Island (Perth island). Each piece appears alone first, in its own checkpoint section.
  // two quokkas hopping about on flat grass; each smiles for a selfie and gives a gumnut. Gumnuts arc between them.
  quokkas: seg([R(), R(), R(), A([11, 'o']), A([10, 'o'], [12, 'o']), A([3, 'o'], [7, 'q'], [16, 'q'], [21, 'o'])]),
  // the ferry: jetties 4 tiles wide either side of 16 tiles of sea, 2 deep over a sandy bed. The ferry waits at the
  // left jetty, flush with it, so the cat walks straight on. Gumnuts on the crossing, picked up from the deck.
  ferry: seg(
    [R(), R(), R(), R(), A([10, 'o'], [13, 'o']), A([2, 'o'], [8, 'o'], [15, 'o'], [22, 'o'])],
    [G(4) + 'f' + 'w'.repeat(15) + G(4), G(4) + 'w'.repeat(16) + G(4), G(W)]
  ),
  // the salt lake: 14 tiles of very salty water, flush with the shore, 2 deep. The cat floats across; gumnuts sit
  // on the water where its head passes, two more a jump up.
  saltLake: seg(
    [R(), R(), R(), A([10, 'o'], [14, 'o']), R(), A([2, 'o'], [8, 'o'], [11, 'o'], [14, 'o'], [17, 'o'], [22, 'o'])],
    [G(5) + 'l'.repeat(14) + G(5), G(5) + 'l'.repeat(14) + G(5), G(W)]
  ),
  // ---- Cottesloe Beach (Perth island), played on the water. Each piece appears alone first, in its own section.
  // swim rings: four rings across 16 tiles of sea, 2 deep over a sandy bed, with short hops between them. A gumnut on
  // each ring, one over each hop.
  rings: seg(
    [R(), R(), R(), R(), A([7, 'o'], [11, 'o'], [15, 'o']), A([2, 'o'], [5, 'o'], [9, 'o'], [13, 'o'], [17, 'o'], [21, 'o'])],
    [G(4) + 'w' + 'iw' + 'ww' + 'iw' + 'ww' + 'iw' + 'ww' + 'iw' + 'w' + G(4), G(4) + 'w'.repeat(16) + G(4), G(W)]
  ),
  // the shark net: five rings over 18 tiles of sea, and a shark cruising along the net under them. Stay on the rings
  // and it never touches the cat. Gumnuts over the hops.
  sharkNet: seg(
    [R(), R(), R(), R(), A([7, 'o'], [11, 'o'], [15, 'o']), A([4, 'o'], [8, 'o'], [12, 'o'], [16, 'o'], [19, 'o'])],
    [
      G(3) + 'w' + 'iw' + 'ww' + 'iw' + 'ww' + 'iw' + 'ww' + 'iw' + 'w' + 'iw' + G(3),
      G(3) + 'w'.repeat(7) + 's' + 'w'.repeat(10) + G(3),
      G(W),
    ]
  ),
  // the dolphin: picked up on the sand, then three rings with wider hops. A plain cat hops across as usual; a dolphin
  // swims fast under them, and its backflips reach the gumnuts high over the sea.
  dolphinSea: seg(
    [R(), R(), A([9, 'o'], [14, 'o']), A([9, 'o'], [14, 'o']), A([6, 'o'], [11, 'o'], [16, 'o']), A([2, 'd'], [6, 'o'], [11, 'o'], [16, 'o'], [21, 'o'])],
    [G(4) + 'ww' + 'iw' + 'www' + 'iw' + 'www' + 'iw' + 'ww' + G(4), G(4) + 'w'.repeat(16) + G(4), G(W)]
  ),
  // the mix: a dolphin on the sand, then the shark net again, its rings drifting ('I'): neighbours sway opposite ways,
  // so a hop opens and closes. A mistimed hop drops the cat in by the shark; a dolphin that bumps it loses the suit.
  // Between the two still rings a shark leaps across the gap every few seconds ('j'): hop while it is under.
  sharkDolphin: seg(
    [R(), R(), R(), R(), A([7, 'o'], [11, 'o'], [15, 'o']), A([1, 'd'], [8, 'o'], [12, 'o'], [16, 'o'], [19, 'o'])],
    [
      // rings 1, 2 and 5 drift; rings 3 and 4 stay still, with the leaping shark ('j') in the gap between them
      G(3) + 'w' + 'Iw' + 'ww' + 'Iw' + 'ww' + 'iw' + 'jw' + 'iw' + 'w' + 'Iw' + G(3),
      G(3) + 'w'.repeat(7) + 's' + 'w'.repeat(10) + G(3),
      G(W),
    ]
  ),
  // ---- Sculpture by the Sea (ruling 2026-11-22): big shiny sculptures to climb, their own checkpoint section.
  // on the sand: three cubes (one stacked on another: up 2, up 2), then a giant ring half buried in the sand, its
  // band a step off the top cube. Walk through its hole, or hop along its band to the gumnuts on top. Gumnuts inside.
  sculptureSands: seg([
    A([13, 'ooo']),
    A([7, 'oo'], [12, '00000']),
    A([7, '88'], [11, '0'], [17, '0']),
    A([5, 'oo'], [7, '88'], [10, '0'], [18, '0']),
    A([5, '8888']),
    A([1, 'o'], [5, '8888'], [12, 'o'], [14, 'o'], [16, 'o'], [21, 'o']),
  ]),
  // in the shallows: 18 tiles of sea, 2 deep. A mirror wave rises in three swells to a curled lip, then a 2-tile hop
  // to a big bright crab's claw, over its shell to the other claw and down to the sand. Both stand a tile above the
  // water: a cat that falls in swims under them (a gumnut under the crab) and walks out on either beach.
  sculptureShallows: seg(
    [
      A([13, 'oo']),
      A([10, 'oo'], [20, 'o']),
      A([8, 'o'], [10, '~~~'], [15, '*'], [17, 'oo'], [20, '*']),
      A([3, 'o'], [6, 'o'], [8, '~~~~'], [15, '******']),
      A([5, '~~~~~~~'], [15, '******']),
      A([1, 'o'], [17, 'o'], [22, 'o']),
    ],
    [G(3) + 'w'.repeat(18) + G(3), G(3) + 'w'.repeat(18) + G(3), G(W)]
  ),
  // ---- polish round (2026-11-18): a zoom pad right before an 8-tile pit, too wide for a plain running jump. Running
  // over the pad shoots the cat across with no jump needed. Gumnuts arc along its flight.
  zoomGap: seg(
    [R(), R(), R(), A([10, 'o'], [13, 'o']), A([8, 'o'], [15, 'o']), A([2, 'o'], [6, 'z'], [19, 'o'])],
    gapGround(8, 8)
  ),
  // ---- Cottesloe Terraces (Perth island): grass tiers on limestone walls. Each piece appears alone first, in its own
  // section; ladders and drains are the way about, stone steps the way down.
  // a ladder up a 4-tile wall from a low tier to a high one (a plain jump falls short), stone steps down the far side
  ladderTiers: seg([
    A([12, 'o'], [14, 'o']),
    D(9) + 'x' + G(7) + D(7),
    D(9) + 'x' + G(7) + 'e' + D(6),
    D(9) + 'x' + G(8) + 'e' + D(5),
    D(5) + 'o.o.' + 'x' + G(9) + 'e' + D(4),
    D(4) + G(16) + 'e' + '.o.',
  ]),
  // a drain mouth on a tier against a 6-tile wall; press down on it to come out of the exit at the wall's far foot
  drainWall: seg([
    D(11) + G(6) + D(7),
    D(11) + G(6) + D(7),
    D(11) + G(6) + D(7),
    D(6) + 'oDD..' + G(6) + D(7),
    D(5) + G(12) + D(7),
    D(4) + 'e' + G(12) + 'O.o.o..',
  ]),
  // three sunbathers on the lawn to hop over
  sunbathers: seg([R(), R(), R(), A([6, 'o'], [12, 'o'], [18, 'o']), R(), A([2, 'o'], [5, 'a'], [11, 'a'], [17, 'a'], [22, 'o'])]),
  // three picnic baskets to hop; landing on one pops a sandwich out
  baskets: seg([R(), R(), R(), A([9, 'o'], [15, 'o']), R(), A([2, 'o'], [6, 'P'], [12, 'P'], [18, 'P'], [22, 'o'])]),
  // two seagulls on light poles; chips to throw first, and a second bag between them
  gulls: seg([R(), A([7, 'm'], [17, 'm']), R(), A([12, 'o']), A([11, 'o'], [13, 'o']), A([2, 'c'], [12, 'o'], [22, 'o'])]),
  // tiers rising a step every 4 tiles; beach balls roll down them from the top
  ballTiers: seg([
    R(),
    A([17, 'o'], [19, 'R']),
    D(13) + 'o..' + G(4) + D(4),
    D(9) + 'o..' + G(8) + D(4),
    D(5) + 'o..' + G(12) + D(4),
    D(4) + G(16) + '..o.',
  ]),
  // an umbrella before a 6-tile wall: land on the canopy to bounce up over it; stone steps down the far side
  umbrellaWall: seg([
    D(11) + G(7) + D(6),
    D(11) + G(7) + 'e' + D(5),
    D(11) + G(8) + 'e' + D(4),
    D(11) + G(9) + 'e' + D(3),
    D(4) + 'o.o.u..' + G(10) + 'e..',
    D(11) + G(11) + 'eo',
  ]),
  // the mix: a basket, a ladder up a tier with a sunbather, chips and a drain down, a gull over the lawn below, then
  // another sunbather and basket
  terraceMix: seg([
    A([5, 'm'], [8, 'o'], [15, 'm']),
    A([7, 'a'], [9, 'c'], [10, 'DD']),
    A([5, 'x'], [6, G(7)]),
    A([5, 'x'], [6, G(7)], [19, 'o'], [22, 'o']),
    A([5, 'x'], [6, G(7)], [17, 'o']),
    A([2, 'P'], [5, 'x'], [6, G(7)], [13, 'O'], [18, 'a'], [21, 'P']),
  ]),
  // ---- Fremantle port (Perth island, level 15). The crane is the one new piece; container stacks are terrain.
  // the crane alone: a container at the near quay's edge over 10 tiles of harbour; it swings a riding cat across to a
  // container pyramid on the far quay.
  // Gumnuts sit where the riding cat passes, one a jump up.
  craneQuay: seg(
    [R(), R(), R(), A([11, 'o'], [19, 'XX']), A([18, 'XXXX']), A([2, 'o'], [4, 'o'], [10, 'o'], [13, 'o'], [17, 'XXXXXX'])],
    [G(6) + 'y' + D(9) + G(8), G(6) + D(10) + G(8), G(6) + D(10) + G(8)]
  ),
  // shipping containers stacked 1, 2, 3 and 2 high: steps up and down, a gumnut pair on each top
  containerStacks: seg([R(), R(), A([13, 'oo']), A([9, 'oo'], [12, 'XXXX'], [17, 'oo']), A([5, 'oo'], [8, 'XXXX'], [12, 'XXXX'], [16, 'XXXX']), A([4, 'XXXX'], [8, 'XXXX'], [12, 'XXXX'], [16, 'XXXX'], [21, 'o'])]),
  // a crane between two stacks 2 high, over open harbour: up the stack, ride across, step off onto the far stack
  craneStacks: seg(
    [R(), R(), R(), A([2, 'oo'], [11, 'o'], [14, 'o'], [19, 'oo']), 'XXXXXXXX' + 'y' + D(9) + 'XXXXXX', 'XXXXXXXX' + D(10) + 'XXXXXX'],
    [G(8) + D(10) + G(6), G(8) + D(10) + G(6), G(8) + D(10) + G(6)]
  ),
  // the mix: chips, a stack, a seagull on its pole, then a crane over the harbour with a second seagull perched at the
  // jib's far end. The one bag of chips cannot lure both (the jib gull is more than gullDecoyRange from where a bag
  // thrown at the first gull lands): throw it at the first gull, or carry it to the crane.
  portMix: seg(
    [A([6, 'm'], [19, 'm']), R(), R(), A([2, 'XXX']), A([2, 'XXX']), A([0, 'c'], [2, 'XXX'], [8, 'o'], [13, 'o'], [16, 'o'], [21, 'o'])],
    [G(11) + 'y' + D(8) + G(4), G(11) + D(9) + G(4), G(11) + D(9) + G(4)]
  ),
  // ---- Pirate Ship (Perth island, level 15): the playground ship on the beach at Cottesloe. Stumps, the frame, the
  // hull and the yardarms are terrain; the slide and the mermaid are the new pieces.
  // timber stumps 1, 2 and 3 high, a grey plank between two 3-high ones, then back down 2 and 1
  stumps: seg([
    R(),
    R(),
    A([11, 'o'], [13, 'o'], [15, 'o']),
    A([7, 'o'], [10, '5'], [11, '_____'], [16, '5'], [19, 'o']),
    A([4, 'o'], [7, '5'], [10, '5'], [16, '5'], [19, '5'], [21, 'o']),
    A([4, '5'], [7, '5'], [10, '5'], [16, '5'], [19, '5'], [21, '5']),
  ]),
  // the ninja frame: two bars 2 tiles apart (stand on them, jump up through them), a ladder up its left post
  netFrame: seg([
    R(),
    A([11, 'o'], [13, 'o']),
    A([9, 'x'], [10, '77777']),
    A([9, 'x'], [11, 'o'], [13, 'o']),
    A([9, 'x'], [10, '77777']),
    A([3, 'o'], [6, 'o'], [9, 'x'], [12, 'o'], [18, 'o'], [21, 'o']),
  ]),
  // the ship's stern half: a rope net up the stern (a ladder), the deck 4 tiles up, two masts with yardarms 2 up
  shipA: seg([
    A([9, '---'], [16, '---']),
    A([7, 'o'], [13, 'o'], [20, 'o']),
    A([4, 'x'], [5, '9'.repeat(19)]),
    A([4, 'x'], [5, '9'.repeat(19)]),
    A([4, 'x'], [5, '9'.repeat(19)]),
    A([2, 'o'], [4, 'x'], [5, '9'.repeat(19)]),
  ]),
  // the bow half: the third mast, the mesh cabin (looks only), and the wavy slide from the bow down to the sand.
  // Gumnuts sit on the slide's path.
  shipB: seg([
    A([3, '---']),
    A([1, 'o'], [8, 'o'], [11, 'o'], [13, '[']),
    A([0, '9'.repeat(13)], [14, 'o']),
    A([0, '9'.repeat(13)], [15, 'o']),
    A([0, '9'.repeat(13)], [17, 'o']),
    A([0, '9'.repeat(13)], [18, 'o'], [19, ']'], [22, 'o']),
  ]),
  // the mix: chips and a seagull, two stumps, then the mermaid in her rock pool where the scrub meets the beach posts,
  // with seaweed flowers growing round her
  playMix: seg([
    R(),
    A([7, 'm']),
    R(),
    A([10, 'o'], [12, 'o']),
    A([10, '5'], [12, '5'], [16, '4']),
    A([2, 'c'], [5, 'o'], [10, '5'], [12, '5'], [15, '4'], [18, 'Z'], [21, '4']),
  ]),
  // a trail climbing to the flag
  goal: seg([R(), R(), A([14, 'o']), A([12, 'o']), A([10, 'o']), A([8, 'o'], [16, 'G'])]),
};

// island: which map island the level sits on. theme: look (see THEMES). coin: what the cat collects.
// diff: 1-5, scales critter speed, bee drift and platform speed (TUNING.diff*); rises across each island.
// boss: 'emu' | 'goanna' | 'swan' for a boss level.
// gold: 3 x [segment index, level row (0-13), column in that segment] for the hidden gold coins.
// goldSlots: the save slot of each coin, left to right, for a level whose segments moved after children had played it,
// so a coin found before the move is still the one marked as found.
// oneUp: one [segment index, level row, column] for a 1-up (some levels only).
// toys: [text, [segment index, level row, column]] for one level only, the text running right from the spot: a toy
// met earlier coming back, or a cloud for a hidden gold route (QA fixes 2026-11-24). Placed before the gold.
function build(name, island, order, extra = {}) {
  const parts = order.map((k) => {
    if (!SEG[k]) throw new Error('unknown segment ' + k);
    return SEG[k];
  });
  const rows = [];
  for (let i = 0; i < 5; i++) rows.push(D(W * parts.length));
  for (let r = 0; r < 9; r++) rows.push(parts.map((s) => s[r]).join(''));
  const { gold = [], oneUp = null, toys = [], ...rest } = extra;
  const put = (ch, [sg, r, c]) => {
    const x = sg * W + c;
    if (rows[r][x] !== '.' && rows[r][x] !== 'w') throw new Error(name + ': ' + ch + ' spot not empty at ' + [sg, r, c]); // water is fine: newWater keeps it wet
    rows[r] = rows[r].slice(0, x) + ch + rows[r].slice(x + 1);
  };
  for (const [t, [sg, r, c]] of toys) for (let i = 0; i < t.length; i++) put(t[i], [sg, r, c + i]);
  for (const g of gold) put('$', g);
  if (oneUp) put('+', oneUp);
  const theme = island; // one look per island (a level may override it, e.g. the night level)
  return { name, island, theme, coin: 'gumnut', diff: 1, boss: null, rows, ...rest };
}

// Difficulty rises one idea at a time: a new piece appears alone before it is combined.
// Ramp: Outback diff 1, 2, 2, 3; Sky Island 2, 3, 4, 5. Combined pieces (beeGap, pineGap) only from diff 4;
// the last level has one checkpoint, halfway (TUNING.maxFailS caps the replay a fall costs).
// Boss levels: the gold waits on two floating clouds by the last checkpoint, low one then high one (QA fix 2,
// 2026-11-24: it used to sit one plain jump over flat floor).
const BOSS_LOFT = {
  toys: [['===', [2, 9, 13]], ['=====', [2, 7, 17]]],
  gold: [[2, 6, 18], [2, 6, 20], [2, 4, 19]],
};

export const LEVELS = [
  // ---- Outback
  // gold: on the kangaroo's cloud (QA fix 2, 2026-11-24: it was behind the start on the walking row), high over the
  // hill, up off the spring's cloud
  // the kangaroo coin appears here alone first (wave 3 step 9), after the checkpoint
  build('Red Dirt Run', 'outback', [
    'start', 'flat', 'flatBlob', 'gap3', 'hills', 'checkpoint',
    'rooHop', 'floatPlat', 'spring', 'gap3', 'goal',
  ], { diff: 1, gold: [[6, 5, 14], [4, 5, 10], [8, 3, 14]], goldSlots: [1, 0, 2] }),
  // gold: on top of the trampoline cliff (QA fix 2: it was on the walking row under a bee), low between the stepping
  // clouds, high over the top cloud
  // Step 11 rule (tests/skyhop-sequence.test.mjs): a piece's first appearance has a checkpoint section to itself;
  // later levels mix pieces already met. Swaps keep segment widths, so bee phases (absolute x) do not move.
  // the kookaburra (step 10) appears here alone first; after the checkpoint, the roo trampoline (wave 3 step 7), ahead
  // of the pinecones: their piece's block stops them rolling back onto the mat (tests/skyhop-tramp.test.mjs)
  build('Gum Tree Gully', 'outback', [
    'start', 'kooka', 'gap3', 'bees', 'hills', 'checkpoint',
    'stones', 'rooCliff', 'pine', 'floatPlat', 'blobsHill', 'flatBlob', 'goal',
  ], { diff: 2, gold: [[7, 4, 17], [6, 10, 12], [9, 3, 11]], goldSlots: [1, 0, 2], oneUp: [4, 5, 13] }),
  // the swinging log (wave 3 step 5) appears here alone first; after the checkpoint, the billabong (step 10), then
  // the trampoline again (met in Gum Tree Gully)
  build('Spinifex Hills', 'outback', [
    'start', 'swingLog', 'hills', 'movingH', 'flatBlob', 'checkpoint',
    'billabong', 'spring', 'rooCliff', 'movingH', 'blobsHill', 'goal',
  ], { diff: 2, gold: [[2, 5, 13], [7, 3, 16], [10, 8, 14]] }),
  // three firsts, each in its own checkpoint section: the magpies and helmet (wave 3 step 9), the crumbly ledge
  // (step 6), the rope swing (step 8)
  build('Dusty Track', 'outback', [
    'start', 'gap4', 'magpies', 'checkpoint', 'crumbleBridge', 'spring', 'checkpoint',
    'ropePit', 'bees', 'movingV', 'pine', 'stones', 'floatPlat', 'goal',
  ], { diff: 3, gold: [[8, 7, 13], [9, 6, 19], [10, 6, 9]], oneUp: [12, 3, 11] }),
  build('Big Emu', 'outback', ['start', 'flat', 'checkpoint', 'arena', 'arenaEmu'],
    { boss: 'emu', ...BOSS_LOFT }),
  // ---- Sky Island
  // the opal appears here alone first (wave 3 step 9); after the checkpoint, the zoom pad (polish round, 2026-11-18)
  // QA fixes 2026-11-24: the lift instead of a second row of clouds, bees before the zoom pad, and a second opal past
  // the bees for a shimmering run over the zoom pit to the flag (on the spring's cloud it lasted through the bees and
  // the bot ran the level 8 s faster). gold: low between the stepping clouds, a jump up off the top cloud (it was
  // behind the start on the walking row), up off the spring's cloud
  build('Cloud Hop', 'sky', [
    'start', 'opalDash', 'cloudSteps', 'floatPlat', 'checkpoint',
    'spring', 'movingV', 'bees', 'zoomGap', 'goal',
  ], { diff: 2, toys: [['Q', [8, 10, 1]]], gold: [[2, 5, 12], [3, 4, 11], [5, 3, 15]] }),
  // the boomerang appears here alone first (wave 3 step 9)
  build('Windy Heights', 'sky', [
    'start', 'boomBees', 'gap4', 'floatPlat', 'bees', 'checkpoint',
    'cloudSteps', 'movingH', 'gap5', 'goal',
  ], { diff: 3, gold: [[2, 8, 11], [3, 3, 11], [4, 10, 18]], oneUp: [6, 5, 12] }), // gold 1: in the jump's arc over the pit
  // the night level: glow-worms (wave 3 step 10) appear here alone first, in the glowSteps pit
  build('Glow-Worm Night', 'sky', [
    'start', 'cloudSteps', 'movingV', 'checkpoint', 'pineGap',
    'stones', 'beeGap', 'glowSteps', 'floatPlat', 'goal',
  ], { diff: 4, theme: 'skyNight', gold: [[2, 6, 19], [5, 10, 12], [8, 3, 11]] }),
  // the mix level: pieces met earlier, combined (magpies by the bees, then the rope pit and the swinging log)
  // QA fix 5 (2026-11-24): a kangaroo coin behind the start (go left) is the way up to a high cloud over the
  // pinecones, where a gold coin waits (it was a plain jump between the bees). Windy Heights was the doc's pick, but
  // it is the boomerang's first level, which keeps every other power-up out (skyhop-boomerang test).
  build('Top of the Sky', 'sky', [
    'start', 'pine', 'magpies', 'bees', 'beeGap', 'gap5', 'checkpoint',
    'cloudSteps', 'ropePit', 'pineGap', 'swingLog', 'floatPlat', 'goal',
  ], { diff: 5, toys: [['k', [0, 10, 0]], ['===', [1, 6, 16]]], gold: [[1, 6, 9], [1, 5, 17], [7, 5, 12]], oneUp: [11, 3, 11] }),
  build('Big Goanna', 'sky', ['start', 'flat', 'checkpoint', 'arena', 'arenaGoanna'],
    { boss: 'goanna', ...BOSS_LOFT }),
  // ---- Perth island (after Sky Island for now; ruling 2026-11-15). Kings Park: four new pieces, one per checkpoint
  // section (boab, walkway, DNA Tower, creek stones); the rope swing and kookaburra were met on the Outback.
  // gold: on the DNA Tower lookout, on the creek bed between two stones, and in the root cave (CAVES.parkRoots)
  // QA fixes 2026-11-24: bees instead of flat ground, the blob hill instead of a plain hill (1 hazard became 6), and
  // the zoom pad back from Cloud Hop after the DNA Tower. Root cave (2026-11-24): a fifth section, the hollow stump
  // down into the cave and the exit stump out of it, with the blob hill between for a child who stays on top; the
  // walkway's gold (a plain jump up off the deck, the easiest of the three) moved down into the cave.
  build('Kings Park', 'perth', [
    'start', 'boab', 'bees', 'checkpoint', 'walkway', 'blobsHill', 'checkpoint',
    'dnaTower', 'flatBlob', 'zoomGap', 'checkpoint', 'creekStones', 'kooka', 'creekRope', 'checkpoint',
    'stumpIn', 'blobsHill', 'stumpOut', 'goal',
  ], { diff: 3, cave: 'parkRoots', gold: [[7, 4, 12], [11, 12, 12]], oneUp: [1, 9, 12] }),
  // Rottnest Island: three new pieces, one per checkpoint
  // section (quokkas, ferry, salt lake); then a mix: the ferry again, magpies, the kookaburra and the combined pits.
  // (A new piece shares no section with another new piece anywhere in this level, so the quokkas do not come back.)
  // gold: on a high cloud over the gumnut column past the quokkas, reached as a kangaroo (QA fix 5, 2026-11-24: the
  // kangaroo coin now waits behind the start, where this gold used to be), a jump up from the floating cat over the
  // salt lake, on the sea bed under the second ferry crossing (a dive off the jetty or the deck)
  build('Rottnest Island', 'perth', [
    'start', 'quokkas', 'flat', 'checkpoint', 'ferry', 'hills', 'checkpoint',
    'saltLake', 'flatBlob', 'checkpoint', 'beeGap', 'magpies', 'ferry', 'pineGap', 'kooka', 'goal',
  ], { diff: 4, theme: 'rottnest', toys: [['k', [0, 10, 0]], ['===', [2, 6, 14]]], gold: [[2, 5, 15], [7, 8, 12], [12, 12, 10]] }),
  // Cottesloe Beach (built before Fremantle): played on
  // the water. Three new pieces, one per checkpoint section (swim rings, the shark net, the dolphin); then a mix: a
  // dolphin straight into the shark net, where the rings drift (a mistimed hop
  // drops the cat in by the shark), and the combined pits.
  // Sculpture by the Sea (ruling 2026-11-22) has its own section before the mix: sculptures on the sand, then in the
  // shallows. They are terrain (like Fremantle's containers), so they are not in the sequence test's PIECES map.
  // gold: behind the start (go left), high over the dolphin's sea (a backflip from a ring), on the sea bed under the
  // last shark net (a dive past the shark)
  build('Cottesloe Beach', 'perth', [
    'start', 'rings', 'flat', 'checkpoint', 'sharkNet', 'hills', 'checkpoint',
    'dolphinSea', 'flatBlob', 'checkpoint', 'sculptureSands', 'sculptureShallows', 'checkpoint',
    'sharkDolphin', 'pineGap', 'goal',
  ], { diff: 4, theme: 'cottesloe', gold: [[0, 10, 0], [7, 7, 11], [13, 12, 11]] }),
  // Cottesloe Terraces: the grass terraces at Cottesloe, the land twin of the water level,
  // level 14 straight after it (Fremantle moves to 15). Seven new pieces, one per checkpoint section (ladder, drain,
  // sunbathers, picnic baskets, seagulls with the chips decoy, beach balls, umbrella trampoline); then a mix. The
  // flag is at the Indiana's steps.
  // gold: over the high tier past the ladder, over the top of the ball tiers, high up the umbrella bounce
  build('Cottesloe Terraces', 'perth', [
    'start', 'ladderTiers', 'checkpoint', 'drainWall', 'checkpoint', 'sunbathers', 'checkpoint', 'baskets', 'checkpoint',
    'gulls', 'checkpoint', 'ballTiers', 'checkpoint', 'umbrellaWall', 'checkpoint', 'terraceMix', 'goal',
  ], { diff: 4, theme: 'terraces', gold: [[1, 3, 13], [11, 4, 17], [13, 3, 10]] }),
  // Pirate Ship: the playground ship on the beach at Cottesloe, level 15 after the Terraces
  // (Fremantle moves to 16). Stumps, the ninja frame, then the ship: up the stern net, along the deck under the masts,
  // down the wavy slide off the bow. Then a mix with the mermaid in her rock pool. The slide and the mermaid are the
  // new pieces, each in its own section.
  // gold: on the slide's path (easy), a jump up off the ninja frame's top bar (medium), over the high yardarm on the
  // middle mast, two jumps above the deck (hard)
  build('Pirate Ship', 'perth', [
    'start', 'stumps', 'checkpoint', 'netFrame', 'checkpoint', 'shipA', 'shipB', 'checkpoint', 'playMix', 'goal',
  ], { diff: 4, theme: 'playground', toys: [['---', [5, 3, 16]]], gold: [[6, 8, 16], [3, 3, 12], [5, 1, 17]] }),
  // Fremantle port: level 15, the last before the Perth boss.
  // The crane container is the one new piece (alone first); shipping container stacks are terrain; the seagulls and
  // chips from Terraces come back in the mix only. Fishing boats and the Round House are backdrop.
  // gold: over the container pyramid past the first crane, over the tallest stack, over the chips stack
  build('Fremantle', 'perth', [
    'start', 'craneQuay', 'checkpoint', 'containerStacks', 'checkpoint', 'craneStacks', 'checkpoint', 'portMix', 'goal',
  ], { diff: 5, theme: 'fremantle', gold: [[1, 4, 19], [3, 4, 13], [7, 4, 3]] }),
  // Perth's boss (rulings "Rest of Perth" item 4): the black swan on the Swan River shallows. Honks, flaps a wing gust
  // that pushes the cat back, glides low across the water; stomp its back while it rests tired after a glide.
  build('Black Swan', 'perth', ['start', 'flat', 'checkpoint', 'arena', 'arenaSwan'],
    { boss: 'swan', ...BOSS_LOFT }),
];

// ---- Caves (docs/skyhop/ROOT-CAVE-PLAN.md): a room under a level, down its hollow stump 't' and back up out of its
// exit stump 'V' (cave.js). Not in LEVELS, so the map, the card and the level count stay as they are: a cave is part
// of the level that names it (cave: 'parkRoots'). Its gumnuts count in that level's total, and its '$' takes that
// level's gold bits after the surface coins. 14 rows like a level; '@' is the door in the roof, where the cat drops
// in and where a fall puts it back. Cave-only tiles:
//  1  glowing root: tied (the tile's left edge) under the roof, over the middle of an 8-tile pit; swings like the rope
//  2  grey root: the same, but it snaps TUNING.rootSnapS after the cat grabs it; it grows back after a fall
//  3  reeling root: tied at the top of a hole in the roof; catch it and it slowly pulls the cat up and out
const CW = 60;
const CA = (fill, ...pairs) => {
  const a = fill.repeat(CW).split('');
  for (const [c, t] of pairs) for (let i = 0; i < t.length; i++) a[c + i] = t[i];
  return a.join('');
};
const roof = (...pairs) => CA('#', [3, '...'], [54, '...'], ...pairs); // holes over the door and the way out
const caveFloor = (...pairs) => CA('#', [10, D(8)], [25, D(8)], [40, D(8)], ...pairs); // three pits

export const CAVES = {
  // Kings Park's root cave: the door ledge, a glowing root over the first pit, a grey root over the second (its swing
  // passes the gold; a root shelf under the coin catches a cat that lets go at the top; the ledge past it is a row
  // lower, so the shelf is out of a plain jump's reach from there), a glowing root over the third, and the reeling
  // root up out of the far hole, past a landing spot (a flung cat flying into it would be pulled straight out). Ledges between pits are 7 wide: holding right after letting go at any point of the
  // rising swing still lands on them (probe, 2026-11-24: 4-wide ledges lost 3 of 8 such releases).
  parkRoots: {
    name: 'Root Cave', theme: 'rootCave', coin: 'gumnut', diff: 3,
    rows: [
      roof([55, '3']),
      roof(),
      roof(),
      roof([4, '@']),
      CA('.', [7, 'J'], [14, '1'], [21, 'J'], [29, '2'], [36, 'J'], [44, '1'], [52, 'J']),
      CA('.', [55, 'o']),
      CA('.', [31, '$']),
      CA('.', [30, '==='], [55, 'o']),
      CA('.', [12, 'o'], [16, 'o'], [42, 'o'], [46, 'o']),
      CA('.', [2, 'o'], [6, 'o'], [14, 'o'], [20, 'ooo'], [29, 'o'], [44, 'o'], [49, 'o'], [51, 'o'], [57, 'o']),
      caveFloor([33, '..oo...']),
      caveFloor(),
      caveFloor(),
      caveFloor(),
    ],
  },
};

// One look per island, plus the meadow behind the menus.
// ground/top/edge: tile colours. style: 'hills' (rolling hills), 'mesa' (red flat-top hills), 'sky' (open sky, far islands).
export const THEMES = {
  meadow: { style: 'hills', skyTop: '#7fd4ff', skyBot: '#e6f8ff', far: '#bfe9c9', mid: '#8fdc8a', near: '#5fcf6a', sun: '#fff3a0', cloud: '#ffffff' },
  outback: {
    style: 'mesa', skyTop: '#5fb8f0', skyBot: '#ffe2b0', far: '#e8a27a', mid: '#d9774a', near: '#c55f34', sun: '#fff0a0', cloud: '#fffaf0',
    ground: '#c4562a', groundD: '#9a3f1c', edge: '#5a2410', top: '#d9b75a', topD: '#a88a35', topHi: '#efd789',
  },
  sky: {
    style: 'sky', skyTop: '#9fd8ff', skyBot: '#fff0fb', far: '#e4f1ff', mid: '#cfe6ff', near: '#bfe0ff', sun: '#fff7c2', cloud: '#ffffff',
    ground: '#ffffff', groundD: '#d6ecff', edge: '#7fb6e6', top: '#ffffff', topD: '#d6ecff', topHi: '#ffffff',
  },
  // Sky Island at night (glow-worm level): deep blue, a moon and stars; not black, nothing scary.
  // night: true = the ground and clouds are darkened (TUNING.nightDark) except where light falls.
  skyNight: {
    style: 'sky', night: true, skyTop: '#1c2560', skyBot: '#55509a', far: '#3a3f80', mid: '#353a78', near: '#6c6ab0', sun: '#fff6d0', cloud: '#8f93cc',
    sea: '#5d61a8', rock: '#6f6a9a',
    ground: '#ffffff', groundD: '#d6ecff', edge: '#7fb6e6', top: '#ffffff', topD: '#d6ecff', topHi: '#ffffff',
  },
  // Perth, golden afternoon: a low warm sun, the city across the Swan River, gums on the escarpment (drawBackground).
  // Red-brown park earth under green lawn; wildflowers on the grass.
  perth: {
    style: 'perth', skyTop: '#73b9ea', skyBot: '#ffd396', far: '#93a7bf', mid: '#7d9c58', near: '#668a40', sun: '#ffe7a0', cloud: '#fff1dc',
    river: '#4a98d2', riverHi: '#bfe3f7', city: '#8fa3bd', cityD: '#6f839e', cityLit: '#ffe2a6',
    ground: '#9b5e34', groundD: '#7a4625', edge: '#4a2a14', top: '#79c454', topD: '#4c8c34', topHi: '#a9e27c',
  },
  // Rottnest Island, a bright morning: turquoise sea, white sand and pale limestone under low green scrub, the
  // Wadjemup Lighthouse on its hill, bikes on the path (drawRottnestBackdrop).
  rottnest: {
    style: 'rottnest', skyTop: '#5cb8f2', skyBot: '#d9f3ff', far: '#b9d8a0', mid: '#9cc47a', near: '#86b563', sun: '#fff4b8', cloud: '#ffffff',
    sea: '#2fb7c9', seaHi: '#c9f6f7', sand: '#f3e3b8', lake: '#f2a3bd', lakeHi: '#ffe0ea',
    ground: '#ecd9a6', groundD: '#d1b97c', edge: '#8a7448', top: '#8ec05c', topD: '#5f9440', topHi: '#b8e08a',
  },
  // Cottesloe Beach, a clear summer morning: bright turquoise water with darker reef patches, white sand, the
  // Indiana teahouse with its grassy terraces and Norfolk Island pines (drawCottesloeBackdrop).
  cottesloe: {
    style: 'cottesloe', skyTop: '#4fb2f0', skyBot: '#d6f4ff', far: '#9fc48a', mid: '#3f6b3a', near: '#f5ead0', sun: '#fff6c0', cloud: '#ffffff',
    sea: '#22c3cf', seaHi: '#d4fbfb', reef: '#1a8f9e', sand: '#f7efd8',
    ground: '#f4e7c4', groundD: '#e2cf9f', edge: '#a8905e', top: '#fbf4e0', topD: '#e8d9ae', topHi: '#ffffff',
  },
  // Fremantle port, a breezy morning: concrete quays on timber piles over the harbour, cranes and boats behind
  // (drawFremantleBackdrop).
  fremantle: {
    style: 'fremantle', skyTop: '#5aa8e6', skyBot: '#dff1fb', far: '#b9c6cf', mid: '#6f8594', near: '#3d7fa8', sun: '#fff3c4', cloud: '#ffffff',
    sea: '#2f86b8', seaHi: '#bfe6f7', ground: '#b9b4a8', groundD: '#8f8a7e', edge: '#5d5a52', top: '#d8d3c4', topD: '#a29d90', topHi: '#f1ede2',
  },
  // Cottesloe Terraces, the same summer morning from the lawn: limestone block walls under green lawn, the sea and
  // the groyne behind, Norfolk Island pines (drawBackground style 'terraces').
  terraces: {
    style: 'terraces', skyTop: '#4fb2f0', skyBot: '#d6f4ff', far: '#9fc48a', mid: '#3f6b3a', near: '#f5ead0', sun: '#fff6c0', cloud: '#ffffff',
    sea: '#22c3cf', seaHi: '#d4fbfb', reef: '#1a8f9e', sand: '#f7efd8',
    ground: '#e9dcb4', groundD: '#cdb983', edge: '#8f784a', top: '#6cc24a', topD: '#3f8f2f', topHi: '#a6e27a',
  },
  // Pirate Ship, the beach playground at Cottesloe on a sunny afternoon: soft sand, the sea behind with a mermaid on
  // her rock, white houses, Norfolk Island pines, the yellow shade sail and the cranes far off (drawPlaygroundBackdrop).
  playground: {
    style: 'playground', skyTop: '#55b4f0', skyBot: '#dcf4ff', far: '#9fc48a', mid: '#3f6b3a', near: '#f5ead0', sun: '#fff6c0', cloud: '#ffffff',
    sea: '#25b9cc', seaHi: '#d4fbfb', reef: '#1a8f9e', sand: '#f5e8c6', lawn: '#79b657',
    ground: '#efdcae', groundD: '#dcc48e', edge: '#a8905e', top: '#f8eccb', topD: '#e4d3a4', topHi: '#fffaf0',
  },
  // The root cave under Kings Park: warm earth in bands, tree roots from the roof, glow-worms; dark like the night
  // level with the cat's own glow (drawBackground style 'cave'; a closed room, so no floating-island underside).
  rootCave: {
    style: 'cave', night: true, shade: '30,18,14', skyTop: '#2b2140', skyBot: '#4a3a52', far: '#3d2f3c', mid: '#5a4236', near: '#6e5040', sun: '#ffe9b0', cloud: '#9a8a9a',
    wall: '#5b4030', wallD: '#47302a', wallHi: '#6f5240', root: '#8a6a4a', rootD: '#5e4430', glowRoot: '#9ff0c8', greyRoot: '#a9a49c',
    ground: '#7a5434', groundD: '#5c3e26', edge: '#2f1e12', top: '#9b7448', topD: '#6e5034', topHi: '#c09a68',
  },
};
