// Sky Hop's sound bank (soundstage row 2b, docs/sound/PROJECT-PLAN.md): every effect as calm recorded takes from the
// shelf (docs/sound/CATALOGUE.md, all CC0), played by the page's one engine (shared/sound/). audio.js keeps the
// module's old face (sfx.<name>()) and plays these cues. Plain data, so tests/sound-banks.test.mjs checks every file.
//
// The birds with no CC0 recording (magpie warble, kookaburra laugh, swan honk) and the sunbather's grumble stay
// synthesised: their `synth` is added by audio.js, which owns the tone code; their entries here hold the levels.

const IMP = 'kenney-impact-sounds/', UI = 'kenney-interface-sounds/', CAS = 'kenney-casino-audio/', RPG = 'kenney-rpg-audio/';
const KUI = 'kenney-ui-audio/';
const OGA = 'oga-cc0-sounds/', S1 = OGA + '100-cc0-sfx/', S2 = OGA + '100-cc0-sfx-2/', RPGS = OGA + '80-cc0-rpg-sfx/';
const SPL = OGA + '40-cc0-water-splash-slime-sfx/';

const springs = [S1 + 'spring_01.ogg', S1 + 'spring_04.ogg', S1 + 'spring_06.ogg', S1 + 'spring_08.ogg'];

export const bank = {
  base: '../../assets/third_party/',
  formats: ['ogg', 'm4a'],
  cues: {
    // movement: the most frequent sounds, so the quietest, with gaps
    // a soft paw push-off on every jump (a synth squeak here was too much, heard on every single jump)
    'sky.jump':     { files: [0, 1, 2, 3, 4].map((i) => `${IMP}footstep_grass_00${i}.ogg`), gain: 0.2, pitch: 100, vol: 3, gapMs: 90, max: 2 },
    'sky.airJump':  { files: [RPG + 'clothBelt.ogg', RPG + 'clothBelt2.ogg', RPG + 'cloth1.ogg', CAS + 'card-fan-1.ogg'], gain: 0.3, pitch: 120, vol: 2, gapMs: 90, max: 2 },
    'sky.land':     { files: [0, 1, 2, 3, 4].map((i) => `${IMP}impactGeneric_light_00${i}.ogg`), gain: 0.2, pitch: 100, vol: 3, gapMs: 120, max: 2 },
    'sky.landBig':  { files: [IMP + 'impactSoft_heavy_001.ogg', IMP + 'impactSoft_heavy_002.ogg', IMP + 'impactSoft_heavy_003.ogg'], gain: 0.28, pitch: 80, vol: 2, gapMs: 150, max: 1 },
    'sky.climb':    { files: [0, 1, 2, 3, 4].map((i) => `${IMP}footstep_wood_00${i}.ogg`), gain: 0.2, pitch: 120, vol: 3, gapMs: 140, max: 2 },
    'sky.spring':   { files: springs, gain: 0.3, pitch: 60, vol: 2, gapMs: 150, max: 2 },
    'sky.slide':    { files: [S2 + 'sfx100v2_air_01.ogg', CAS + 'card-fan-2.ogg'], gain: 0.22, pitch: 80, vol: 2, gapMs: 400, max: 1 },
    'sky.zoom':     { files: [S2 + 'sfx100v2_air_02.ogg', CAS + 'card-fan-2.ogg', CAS + 'card-fan-1.ogg'], gain: 0.22, pitch: 100, vol: 2, gapMs: 250, max: 1 },
    'sky.ropeGrab': { files: [RPG + 'creak3.ogg', RPG + 'creak1.ogg', RPG + 'clothBelt2.ogg'], gain: 0.3, pitch: 100, vol: 2, gapMs: 200, max: 1 },
    'sky.whoosh':   { files: [CAS + 'card-fan-2.ogg', S2 + 'sfx100v2_air_03.ogg', RPG + 'cloth1.ogg', CAS + 'card-fan-1.ogg'], gain: 0.3, pitch: 120, vol: 2, gapMs: 150, max: 2 },
    // pick-ups and friends
    'sky.collect':  { files: [CAS + 'chips-stack-6.ogg', CAS + 'chips-handle-3.ogg', RPGS + 'item_gem_03.ogg', RPGS + 'item_coins_01.ogg', OGA + '12-coin-sound-effects/coin.4.ogg', OGA + '12-coin-sound-effects/coin.6.ogg'], gain: 0.22, pitch: 100, vol: 2, gapMs: 60, max: 3 },
    'sky.note':     { files: [UI + 'pluck_001.ogg', UI + 'pluck_002.ogg'], gain: 0.22, pitch: 10, vol: 1.5, max: 8 },  // runs: audio.js sets each note's rate
    'sky.bell':     { files: [OGA + 'bell-dingschimes/bell_ding1.ogg', OGA + 'bell-dingschimes/bell_ding4.ogg', OGA + 'correct-bell/bell.ogg'], gain: 0.3, pitch: 40, vol: 1.5, gapMs: 300, max: 2 },
    'sky.glow':     { files: [0, 1, 2, 3, 4].map((i) => `${IMP}impactGlass_light_00${i}.ogg`), gain: 0.15, pitch: 200, vol: 2, gapMs: 150, max: 3 },
    'sky.respawn':  { files: [OGA + 'gem-collect-sfx/gem-gather-reverb.ogg', OGA + 'gem-collect-sfx/gem-gather-orig.ogg'], gain: 0.25, pitch: 60, vol: 1.5, gapMs: 500, max: 1 },
    'sky.tock':     { files: [0, 1, 2, 3, 4].map((i) => `${IMP}impactWood_light_00${i}.ogg`), gain: 0.28, pitch: 100, vol: 2, gapMs: 80, max: 2 },
    'sky.clack':    { files: [CAS + 'chip-lay-1.ogg', CAS + 'chip-lay-2.ogg', CAS + 'chip-lay-3.ogg', CAS + 'card-place-4.ogg'], gain: 0.3, pitch: 100, vol: 2, gapMs: 80, max: 2 },
    'sky.camera':   { files: [KUI + 'switch19.ogg', KUI + 'switch10.ogg'], gain: 0.25, pitch: 60, vol: 1.5, gapMs: 300, max: 1 },
    'sky.pop':      { files: [S1 + 'plop_01.ogg', OGA + 'pop-effect-sounds/p_3.ogg', OGA + '3-pop-sounds/pop1.ogg', OGA + '3-pop-sounds/pop3.ogg'], gain: 0.3, pitch: 100, vol: 2, gapMs: 100, max: 2 },
    // knocks
    'sky.stomp':    { files: [IMP + 'impactSoft_heavy_003.ogg', IMP + 'impactSoft_heavy_001.ogg', RPGS + 'item_misc_03.ogg', RPGS + 'item_misc_04.ogg', CAS + 'card-shove-3.ogg'], gain: 0.32, pitch: 100, vol: 2, gapMs: 70, max: 3 },
    'sky.bonk':     { files: [IMP + 'impactPlank_medium_000.ogg', IMP + 'impactPlank_medium_004.ogg', RPGS + 'item_wood_02.ogg'], gain: 0.28, pitch: 80, vol: 2, gapMs: 200, max: 1 },
    'sky.hurt':     { files: [UI + 'error_005.ogg', UI + 'error_006.ogg'], gain: 0.3, pitch: 40, vol: 1.5, gapMs: 300, max: 1 },
    'sky.boing':    { files: springs, gain: 0.3, pitch: 60, vol: 2, gapMs: 150, max: 2 },
    // water
    'sky.splash':   { files: [S1 + 'splash_01.ogg', S1 + 'splash_02.ogg', SPL + 'splash_06.ogg', SPL + 'splash_09.ogg'], gain: 0.3, pitch: 100, vol: 2, gapMs: 120, max: 2 },
    'sky.gurgle':   { files: [SPL + 'splash_05.ogg', SPL + 'bubble_01.ogg', SPL + 'bubble_03.ogg'], gain: 0.3, pitch: 80, vol: 2, gapMs: 250, max: 1 },
    'sky.plopOut':  { files: [S1 + 'plop_01.ogg', S1 + 'plop_02.ogg', SPL + 'bubble_02.ogg'], gain: 0.3, pitch: 100, vol: 2, gapMs: 200, max: 1 },
    // the outdoors: birds, wind, roots, chips
    'sky.gull':     { files: [OGA + 'solo-seagull-sound-effects/Seagull_Ambient_3.ogg', OGA + 'solo-seagull-sound-effects/Seagull_Ambient_2.ogg'], gain: 0.22, pitch: 120, vol: 2, gapMs: 400, max: 2 },
    'sky.swoop':    { files: [S2 + 'sfx100v2_air_03.ogg', OGA + 'swishes-sound-pack/swish-10.ogg', RPG + 'cloth1.ogg'], gain: 0.28, pitch: 100, vol: 2, gapMs: 250, max: 2 },
    'sky.gust':     { files: [OGA + 'wind/Wind3.ogg', OGA + 'short-wind-sound/short_wind_sound.ogg'], gain: 0.4, pitch: 100, vol: 2, gapMs: 600, max: 1 },
    'sky.rootSnap': { files: [IMP + 'impactWood_light_002.ogg', IMP + 'impactWood_light_004.ogg', IMP + 'impactWood_light_001.ogg'], gain: 0.25, pitch: 150, vol: 2, gapMs: 120, max: 2 },
    'sky.rustle':   { files: [OGA + '20-rustles-dry-leaves/rustle02.ogg', RPG + 'cloth2.ogg', RPG + 'cloth3.ogg'], gain: 0.3, pitch: 100, vol: 2, gapMs: 200, max: 1 },
    // the synthesised few (no CC0 file): levels only, synth added by audio.js
    'sky.magWarn':  { gain: 0.4, gapMs: 400, max: 2, dur: 0.45 },
    'sky.kooka':    { gain: 0.4, gapMs: 600, max: 1, dur: 0.7 },
    'sky.honk':     { gain: 0.4, gapMs: 400, max: 1, dur: 0.5 },
    'sky.grumble':  { gain: 0.4, gapMs: 500, max: 1, dur: 0.5 },
    // menus and the map
    'sky.click':    { files: [OGA + '87-clickety-clips/click16.ogg', OGA + '87-clickety-clips/click18.ogg', KUI + 'switch19.ogg', KUI + 'switch10.ogg'], bus: 'ui', gain: 0.25, pitch: 60, vol: 1.5, gapMs: 50, max: 2 },
    'sky.nope':     { files: [UI + 'back_001.ogg', UI + 'back_002.ogg', UI + 'back_003.ogg'], bus: 'ui', gain: 0.3, pitch: 40, vol: 1.5, gapMs: 200, max: 1 },
  },
};
