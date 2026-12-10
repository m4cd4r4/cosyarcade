// Chess's sound bank for the shared engine (docs/sound/PROJECT-PLAN.md, "The engine"; picks from docs/sound/CATALOGUE.md,
// "Chess"). Calm recorded takes, several per sound, never the same take twice in a row. audio.js plays them by name.
// Levels: effects 0.2-0.4 (wave 2 gate); every sound a child can repeat has a gapMs.

const cue = (name) => `chess.${name}`;

export const bank = {
  base: '../../assets/third_party/',
  formats: ['ogg', 'm4a'],
  cues: {
    // lifting a piece: soft clay chips laid on felt
    [cue('pick')]: {
      files: ['kenney-casino-audio/chip-lay-1.ogg', 'kenney-casino-audio/chip-lay-2.ogg', 'kenney-casino-audio/chip-lay-3.ogg',
        'kenney-ui-audio/click1.ogg'],
      bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 60, max: 2,
    },
    // a piece landing: a light wooden tap
    [cue('move')]: {
      files: ['kenney-impact-sounds/impactWood_light_000.ogg', 'kenney-impact-sounds/impactWood_light_001.ogg',
        'kenney-impact-sounds/impactWood_light_002.ogg', 'kenney-impact-sounds/impactWood_light_003.ogg',
        'kenney-impact-sounds/impactWood_light_004.ogg', 'oga-cc0-sounds/80-cc0-rpg-sfx/item_wood_03.ogg'],
      bus: 'game', gain: 0.35, pitch: 60, vol: 2, gapMs: 60, max: 2,
    },
    // a knight's jump: a soft spring
    [cue('hop')]: {
      files: ['oga-cc0-sounds/100-cc0-sfx/spring_01.ogg', 'oga-cc0-sounds/100-cc0-sfx/spring_06.ogg',
        'oga-cc0-sounds/100-cc0-sfx/spring_09.ogg', 'oga-cc0-sounds/a-slide-pop-sound/slidepop_0.mp3'],
      bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 120, max: 1,
    },
    // a star or snack collected (the soft capture): a gentle bell
    [cue('star')]: {
      files: ['oga-cc0-sounds/bell-dingschimes/bell_ding1.ogg', 'oga-cc0-sounds/bell-dingschimes/bell_ding4.ogg',
        'oga-cc0-sounds/correct-bell/bell.ogg'],
      bus: 'game', gain: 0.3, pitch: 50, vol: 2, gapMs: 150, max: 2,
    },
    // a tap the piece cannot reach: a quiet low blip
    [cue('nope')]: {
      files: ['kenney-interface-sounds/error_005.ogg', 'kenney-interface-sounds/back_001.ogg', 'kenney-interface-sounds/back_003.ogg'],
      bus: 'game', gain: 0.25, pitch: 60, vol: 2, gapMs: 200, max: 1,
    },
    // a guard pounces, a missed round: a soft "uh-oh"
    [cue('oops')]: {
      files: ['kenney-interface-sounds/error_006.ogg', 'oga-cc0-sounds/100-cc0-sfx-2/sfx100v2_air_03.ogg',
        'oga-cc0-sounds/swishes-sound-pack/swish-10.ogg'],
      bus: 'game', gain: 0.25, pitch: 50, vol: 2, gapMs: 300, max: 1,
    },
    // the child's cat shows a move: a light plate pluck or a toy xylophone note
    [cue('hint')]: {
      files: ['kenney-impact-sounds/impactPlate_light_000.ogg', 'kenney-impact-sounds/impactPlate_light_001.ogg',
        'kenney-impact-sounds/impactPlate_light_003.ogg', 'oga-cc0-sounds/childrens-xylophone/childs_xylophone-1.ogg'],
      bus: 'game', gain: 0.3, pitch: 40, vol: 2, gapMs: 300, max: 1,
    },
    // a king in danger: a gentle glass tick
    [cue('check')]: {
      files: ['kenney-impact-sounds/impactGlass_light_000.ogg', 'kenney-impact-sounds/impactGlass_light_001.ogg',
        'kenney-impact-sounds/impactGlass_light_003.ogg'],
      bus: 'game', gain: 0.25, pitch: 40, vol: 2, gapMs: 300, max: 1,
    },
    // a pawn becomes another piece: a sparkle
    [cue('promote')]: {
      files: ['oga-cc0-sounds/gem-collect-sfx/gem-gather-orig.ogg', 'oga-cc0-sounds/gem-collect-sfx/gem-gather-stereo.ogg',
        'kenney-digital-audio/powerUp3.ogg'],
      bus: 'game', gain: 0.25, pitch: 40, vol: 2, gapMs: 300, max: 1,
    },
    // the results card after a win: a soft chime or a two-note kalimba
    [cue('win')]: {
      files: ['oga-cc0-sounds/bell-dingschimes/bell_ding2.ogg', 'oga-cc0-sounds/bell-dingschimes/bell_ding3.ogg',
        'oga-cc0-sounds/kalimba-two-notes/kalimba.ogg'],
      bus: 'game', gain: 0.3, pitch: 30, vol: 1, gapMs: 800, max: 1,
    },
  },
};

export const NAMES = Object.keys(bank.cues).map((id) => id.slice('chess.'.length));
