// The words on the guide's sound page: a plain-English label for each sound, keyed by its cue id in the games' banks.
// tests/release-sound-guide.test.mjs fails when a bank gains a cue with no label here, or a label names no cue.
// group: the heading the tile sits under; name: what the sound is; when: when a child hears it in the game.

export const TEXT = {
  idle: 'Tap a sound to hear it',
  muted: 'Sound is off on this device',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  take: (n, of) => `Version ${n} of ${of}`,
  credit: (c) => `${c.name} by ${c.author}, ${c.licence}`,
  madeInCode: 'Made by the game as it plays',
  by: 'by',
};

// skip: a cue the game never sounds today, so the page leaves it out (the reason is beside it).
const g = (group) => (list) => Object.fromEntries(list.map(([id, name, when]) => [id, { group, name, when }]));
const skip = (why) => ({ skip: why });

export const LABELS = {
  // ---- home
  ...g('Picking a game')([
    ['home.click', 'Click', 'Moving between games on the Games page.'],
    ['home.jump', 'Boing', 'Pressing Start, or picking Sky Hop or Chess.'],
    ['home.spring', 'Spring', 'Picking Block Kart.'],
    ['home.splash', 'Splash', 'Picking Pebble Isle.'],
    ['home.collect', 'Chime', 'Just after Start or a game is picked.'],
  ]),
  ...g('The opening')([
    ['home.rumble', 'Paper rustle', 'The paper page wobbles.'],
    ['home.thud', 'Thump', 'The paper page tears.'],
    ['home.sparkle', 'Sparkle', 'The first picture slides in.'],
  ]),
  ...g("The cats' room")([
    ['home.purr', 'Purr', "Tapping a cat in the cats' room."],
  ]),

  // ---- Sky Hop
  ...g('Running and jumping')([
    ['sky.jump', 'Jump', 'The cat jumps.'],
    ['sky.airJump', 'Double jump', 'A second jump in mid-air.'],
    ['sky.land', 'Land', 'Landing after a small hop.'],
    ['sky.landBig', 'Big landing', 'Landing after a long fall.'],
    ['sky.climb', 'Ladder', 'Each rung of a ladder.'],
    ['sky.spring', 'Spring pad', 'Bouncing on a spring pad.'],
    ['sky.boing', 'Bounce', 'Bouncing off a beach ball or an umbrella.'],
    ['sky.slide', 'Slide', 'Sliding down the Pirate Ship slide.'],
    ['sky.zoom', 'Zoom pad', 'Running over a zoom pad.'],
    ['sky.ropeGrab', 'Rope grab', 'Grabbing a rope or a root.'],
    ['sky.whoosh', 'Swish', 'Letting go of a rope, or throwing the boomerang.'],
    ['sky.respawn', 'Back again', 'The cat comes back after a fall.'],
  ]),
  ...g('Pick-ups and surprises')([
    ['sky.collect', 'Gumnut', 'Picking up a gumnut.'],
    ['sky.note', 'Pluck', 'One note of the little tunes: a new suit, an extra life, a level done.'],
    ['sky.bell', 'Bell', 'A checkpoint flag, a gold token, or a boss beaten.'],
    ['sky.glow', 'Glow', 'Glow-worms waking up, or picking up an opal.'],
    ['sky.tock', 'Helmet', 'Putting on a bike helmet.'],
    ['sky.clack', 'Catch', 'Catching the boomerang, or picking up chips.'],
    ['sky.camera', 'Camera', 'A quokka smiles for a selfie.'],
    ['sky.pop', 'Pop', 'A picnic basket pops open, or a suit takes a bump.'],
  ]),
  ...g('Bumps')([
    ['sky.stomp', 'Stomp', 'Landing on a creature or the boss.'],
    ['sky.bonk', 'Bonk', "A swooping bird bounces off the cat's helmet."],
    ['sky.hurt', 'Ouch', 'The cat loses a heart.'],
    ['sky.rootSnap', 'Root snap', 'A grey cave root snaps.'],
  ]),
  ...g('Water')([
    ['sky.splash', 'Splash', 'Falling into water, or leaping out.'],
    ['sky.gurgle', 'Gurgle', 'Going down a drain pipe or a hollow stump.'],
    ['sky.plopOut', 'Pop out', 'Coming out of a drain or a cave.'],
  ]),
  ...g('Birds and wind')([
    ['sky.gull', 'Seagull', 'A seagull calls before it swoops.'],
    ['sky.swoop', 'Swoop', 'A magpie, seagull or swan swoops at the cat.'],
    ['sky.gust', 'Wing flap', 'The swan flaps its wings.'],
    ['sky.rustle', 'Rustle', 'Throwing a bag of chips to the seagulls.'],
  ]),
  'sky.magWarn': skip('registered without its synth (games/platformer/audio.js), so the game drops it'),
  'sky.kooka': skip('registered without its synth (games/platformer/audio.js), so the game drops it'),
  'sky.honk': skip('registered without its synth (games/platformer/audio.js), so the game drops it'),
  'sky.grumble': skip('registered without its synth (games/platformer/audio.js), so the game drops it'),
  ...g('Menus and the map')([
    ['sky.click', 'Click', 'Tapping buttons in menus and on the map.'],
    ['sky.nope', 'Not yet', 'Tapping a level that is still locked.'],
  ]),

  // ---- Block Kart
  ...g('Racing')([
    ['kart.engine', 'Engine', "The kart's hum, higher as it speeds up."],
    ['kart.count', 'Countdown', '3, 2, 1 before the race.'],
    ['kart.go', 'Go', 'The race starts.'],
    ['kart.boost', 'Boost', 'A boost pad, or a fast start.'],
    ['kart.hop', 'Hop', 'The kart hops, or jumps a gap.'],
    ['kart.land', 'Land', 'Landing after a hop.'],
    ['kart.whoosh', 'Fall', 'Falling off the track.'],
    ['kart.gate', 'Gate', 'Driving through a checkpoint gate.'],
    ['kart.fanfare', 'Finish', 'Crossing the finish line.'],
  ]),
  ...g('Coins and bumps')([
    ['kart.coin', 'Coin', 'Picking up a coin. A row of coins climbs up a scale.'],
    ['kart.bonk', 'Bonk', 'Bumping into a spinner.'],
    ['kart.splash', 'Puddle', 'Driving into a puddle.'],
  ]),
  'kart.coin.far': skip("another kart's coin: the races send coin events for the player's kart only"),
  ...g('Power-ups')([
    ['kart.pop', 'Bubble', 'Picking up a power-up bubble.'],
    ['kart.pu.spring', 'Spring', 'Using the Spring power-up.'],
    ['kart.pu.shield', 'Shield', 'Using the Shield power-up.'],
    ['kart.pu.zoom', 'Zoom', 'Using the Zoom power-up.'],
    ['kart.pu.magnet', 'Magnet', 'Using the Magnet power-up.'],
    ['kart.pu.puddle', 'Puddle drop', 'Using the Puddle power-up.'],
  ]),

  // ---- Pebble Isle
  ...g('Footsteps')([
    ['isle.step.grass', 'Grass', 'The cat walks on grass.'],
    ['isle.step.sand', 'Sand', 'Walking on the beach.'],
    ['isle.step.stone', 'Stone', 'Walking on paths and yards.'],
    ['isle.step.wood', 'Wooden floor', 'Walking indoors.'],
    ['isle.step.inside', 'Rug', 'Walking on a rug indoors.'],
  ]),
  ...g('Yes, no and hearts')([
    ['isle.pop', 'Pop', 'Picking something up, or opening a menu.'],
    ['isle.no', 'Not now', 'Something cannot happen yet, like a full pocket.'],
    ['isle.heart', 'Heart', 'A heart or a reward. Several in a row climb up a scale.'],
    ['isle.tick', 'Tick', "A job is ticked off today's board."],
    ['isle.run', 'Chime', 'A little tune: bedtime, morning, setting sail.'],
  ]),
  ...g('Garden, house and stable')([
    ['isle.rustle', 'Rustle', 'Shaking a tree, or grabbing hay.'],
    ['isle.thud', 'Thump', 'Fruit drops from a tree, or the horse lands a jump.'],
    ['isle.drop', 'Drop', 'Fruit into the basket, or putting something down.'],
    ['isle.water', 'Water', 'Watering the garden, or filling the trough.'],
    ['isle.brush', 'Brush', 'Brushing the horse, or scrubbing.'],
    ['isle.chop', 'Chop', 'Chopping food for cooking.'],
    ['isle.bubble', 'Bubble', 'Food drops into the pot, and each stir.'],
    ['isle.munch', 'Munch', 'The horse eats, or the cat eats a meal.'],
    ['isle.neigh', 'Neigh', 'Saying hello to the horse, or climbing on.'],
    ['isle.clop', 'Hooves', 'The horse walks and trots on a ride.'],
    ['isle.leap', 'Leap', 'The horse jumps a log, or the cat slides down the chute.'],
  ]),
  ...g('Games, bugs and fishing')([
    ['isle.flip', 'Card', 'Turning a card in the pairs game.'],
    ['isle.swish', 'Net', 'Swinging the bug net.'],
    ['isle.hop', 'Bug hop', 'A bug hops away to another perch.'],
    ['isle.cast', 'Cast', 'Casting the fishing rod.'],
    ['isle.splash', 'Splash', 'A fish bites, is landed, or swims off.'],
  ]),
  ...g('The shore')([
    ['isle.wave', 'Wave', 'Waves along the shore, and when the boat sails.'],
    ['isle.gull', 'Seagull', 'Now and then on the shore.'],
  ]),
  ...g('Places: tap to start, tap again to stop')([
    ['isle.amb.meadow', 'Meadow', 'Birdsong inland on the outdoor islands.'],
    ['isle.amb.breeze', 'Breeze', 'Wind near the edge of an island.'],
    ['isle.amb.village', 'Village', 'The background on the Village island.'],
    ['isle.amb.indoor', 'Indoors', 'Faint birds outside, in the house.'],
    ['isle.amb.night', 'Night', 'Crickets while the cat sleeps.'],
  ]),

  // ---- Chess
  ...g('Moves')([
    ['chess.pick', 'Pick up', 'Tapping one of your pieces.'],
    ['chess.move', 'Move', 'A piece lands on its square.'],
    ['chess.hop', 'Knight hop', 'A knight starts its jump.'],
    ['chess.star', 'Star', 'Taking a piece, or grabbing a star or snack.'],
    ['chess.nope', "Can't go there", 'Tapping a square the piece cannot reach.'],
    ['chess.promote', 'New piece', 'A pawn becomes another piece.'],
  ]),
  ...g('Help and results')([
    ['chess.oops', 'Uh-oh', 'A guard pounces, or there is no move left.'],
    ['chess.hint', 'Hint', 'The cat shows a move after the hint button.'],
    ['chess.check', 'Check', 'Your king is in danger.'],
    ['chess.win', 'Win', 'The results card after a win.'],
  ]),
};

// Every problem between the banks ({ key: bank }) and the labels, as text; [] when they agree.
export function labelGaps(banks, labels) {
  const ids = new Set();
  for (const bank of Object.values(banks)) for (const id of [...Object.keys(bank.cues || {}), ...Object.keys(bank.beds || {})]) ids.add(id);
  const gaps = [];
  for (const id of ids) {
    const l = labels[id];
    if (!l) gaps.push(`${id}: no label`);
    else if (!l.skip && !(l.group && l.name && l.when)) gaps.push(`${id}: needs group, name and when`);
  }
  for (const id of Object.keys(labels)) if (!ids.has(id)) gaps.push(`${id}: no bank has this sound`);
  return gaps;
}
