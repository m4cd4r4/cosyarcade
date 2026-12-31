// kart3d: which sound each sim event makes, and who hears it (docs/kart3d/PROJECT-PLAN.md, "K3a: on screen and heard").
// Pure: no DOM, no Web Audio (audio.js plays them), so Node tests it (tests/kart3d-sounds.test.mjs).

// One entry per event type sim.js emits: the name of a sound in audio.js SOUNDS, or null for silent.
export const SOUND_FOR = {
  beat: 'bonk',      // A3: a duel won: the rival wobbles, as from a Bonk
  boost: 'boost',
  bubble: 'ping',    // the fill: a power-up taken, as a Bonk pickup
  bump: 'bump',
  caw: 'magpie',     // the giant magpie takes off: the warning before it does anything
  catch: null,       // L1b: the cloud catch is silent; the set-back after it is heard as `reset`'s whoosh
  chain: 'sparkOrange', // A2: a link that pays: two soft high notes
  'chain-end': null,
  'chain-start': null, // the first link pays nothing; what made it is heard
  coin: 'gate',      // two soft rising notes, so a coin does not sound like a pickup
  'coin-big': 'jackpot', // worth ten: the coin's two notes, carried on up
  'coin-bonus': 'boost',
  dodged: 'swoosh',  // A3: hopped over a Bonk
  drop: null,        // it lets a coin go: seen, and heard when it is picked up
  duel: null,        // A3: a rival's next move is seen, not heard
  fall: null,        // L1b: leaving a causeway's edge, silent for the same reason
  finish: 'fanfare',
  fire: 'roll',
  hit: 'bonk',
  hop: 'hop',        // K3c: every press of slide hops, straight on too (the ramp's jump makes the same sound)
  jump: 'hop',
  knock: 'bonk',     // a ball, a gate or a block hits it: the same as a Bonk
  land: 'land',
  lap: 'gate',
  lean: null,        // A3: a rival swings into the player: heard as their bump
  near: 'swoosh',    // A2: past a ball, a gate, a block or skittles by a whisker
  pad: 'boost',
  pickup: 'ping',
  pop: 'pop',
  power: 'zoom',     // any power-up started
  'power-end': null,
  reset: 'whoosh',
  rocket: 'zoom',    // K3b: a rocket start, rising
  slip: 'swoosh',    // K3b: a slipstream boost (its own, not the reset's whoosh)
  skittle: 'bump',   // each skittle knocked over: a soft thud
  'slide-end': null, // a paid slide is heard as its boost
  'slide-start': 'skid',
  'spark-blue': 'sparkBlue',
  'spark-orange': 'sparkOrange',
  'spark-purple': 'sparkOrange',
  snatch: null,      // A3: a rival takes a coin: seen on its back
  splash: 'pop',     // through a puddle
  steal: 'uhoh',     // it takes coins from the leader
  wall: 'wall',
  'wrong-way': 'uhoh',
};

// A rival's bump, hit or fire is heard within this many metres of the listening kart (on the ground, x and z).
export const HEAR = { near: 40, rival: ['bump', 'hit', 'fire'] };

// Does the listening kart hear this event? Every event of its own (a bump with it as either kart; a hit as the one hit,
// which is the event's kart), and a rival's bump, hit or fire within HEAR.near of it. Nothing else.
export function hears(e, listener, race) {
  if (e.kart === listener.i) return true;
  if (e.type === 'bump' && e.other === listener.i) return true;
  if (!HEAR.rival.includes(e.type)) return false;
  const k = race.karts[e.kart];
  return !!k && Math.hypot(k.x - listener.x, k.z - listener.z) <= HEAR.near;
}
