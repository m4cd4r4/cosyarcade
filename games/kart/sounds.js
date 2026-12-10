// Block Kart's sound bank (soundstage row 2c): calm recorded takes from the shelf (docs/sound/CATALOGUE.md, "Block Kart")
// played by the page's one engine (shared/sound/). audio.js keeps GameAudio's methods and plays these ids.
// Levels are starting points (effects 0.2-0.4); the wave 3 listening pass sets the rest.

// The engine hum follows speed, so no file can do it: a synth loop (the plan's one Block Kart gap). audio.js sets its
// rate (55 Hz x rate) and gain every frame; the loop's own gain node does the level, so set() only moves the pitch.
const HUM_HZ = 55;
function engineSynth(ctx, out, { t, rate }) {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = HUM_HZ * rate;
  o2.type = 'square'; o2.frequency.value = HUM_HZ * rate * 0.5;
  f.type = 'lowpass'; f.frequency.value = 380;
  o.connect(f); o2.connect(f); f.connect(out);
  o.start(t); o2.start(t);
  return {
    stop: (when) => { for (const x of [o, o2]) { try { x.stop(when); } catch (_) { /* ignore */ } } },
    set: ({ rate: r }, when) => { o.frequency.setTargetAtTime(HUM_HZ * r, when, 0.08); o2.frequency.setTargetAtTime(HUM_HZ * r * 0.5, when, 0.08); },
  };
}

const IMPACT = 'kenney-impact-sounds/', CASINO = 'kenney-casino-audio/';
const RPG = 'oga-cc0-sounds/80-cc0-rpg-sfx/', SFX = 'oga-cc0-sounds/100-cc0-sfx/', SFX2 = 'oga-cc0-sounds/100-cc0-sfx-2/';
const WET = 'oga-cc0-sounds/40-cc0-water-splash-slime-sfx/', BELLS = 'oga-cc0-sounds/bell-dingschimes/', GEM = 'oga-cc0-sounds/gem-collect-sfx/';

const COINS = [`${RPG}item_coins_01.ogg`, `${RPG}item_coins_02.ogg`, `${RPG}item_coins_03.ogg`, 'oga-cc0-sounds/12-coin-sound-effects/coin.4.ogg', 'oga-cc0-sounds/12-coin-sound-effects/coin.6.ogg'];

export const bank = {
  base: '../../assets/third_party/',
  formats: ['ogg', 'm4a'],
  cues: {
    'kart.engine': { synth: engineSynth, bus: 'game', gain: 0.25 },
    // the countdown: three soft glass ticks, then a xylophone note for Go
    'kart.count': { files: [`${IMPACT}impactGlass_light_000.ogg`, `${IMPACT}impactGlass_light_001.ogg`, `${IMPACT}impactGlass_light_002.ogg`], bus: 'game', gain: 0.3, pitch: 30, vol: 1, gapMs: 300, max: 1 },
    'kart.go': { files: ['oga-cc0-sounds/childrens-xylophone/childs_xylophone-1.ogg', 'oga-cc0-sounds/childrens-xylophone/childs_xylophone-2.ogg'], bus: 'game', gain: 0.35, pitch: 20, vol: 1, gapMs: 500, max: 1 },
    // the player's coins: a row of them climbs a pentatonic scale; a rival's coin is the same take, placed and fainter
    'kart.coin': { files: COINS, bus: 'game', gain: 0.25, pitch: 20, vol: 2, gapMs: 50, max: 3, scale: 'pentatonic' },
    'kart.coin.far': { files: COINS, bus: 'game', gain: 0.22, pitch: 60, vol: 2, gapMs: 150, max: 2, near: 6, roll: 1, floor: 0.05 },
    'kart.boost': { files: [`${SFX2}sfx100v2_air_03.ogg`, `${CASINO}card-fan-1.ogg`, 'kenney-rpg-audio/clothBelt.ogg'], bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 250, max: 2 },
    'kart.whoosh': { files: [`${SFX2}sfx100v2_air_01.ogg`, `${SFX2}sfx100v2_air_02.ogg`], bus: 'game', gain: 0.25, pitch: 60, vol: 2, gapMs: 800, max: 1 },
    'kart.hop': { files: [`${SFX}spring_04.ogg`, `${SFX}spring_06.ogg`, `${SFX}spring_09.ogg`], bus: 'game', gain: 0.25, pitch: 80, vol: 2, gapMs: 150, max: 2 },
    'kart.land': { files: [`${CASINO}card-shove-1.ogg`, `${CASINO}card-shove-3.ogg`, `${IMPACT}impactSoft_heavy_001.ogg`, `${IMPACT}impactSoft_heavy_003.ogg`], bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 150, max: 2 },
    'kart.bonk': { files: [`${RPG}item_wood_01.ogg`, `${RPG}item_wood_03.ogg`, `${IMPACT}impactWood_light_000.ogg`, `${IMPACT}impactWood_light_002.ogg`, 'oga-cc0-sounds/ping-pong-sounds/pingpongboard_0.ogg'], bus: 'game', gain: 0.35, pitch: 80, vol: 2, gapMs: 300, max: 2 },
    'kart.gate': { files: [`${SFX}bell_01.ogg`, `${SFX}bell_02.ogg`, 'oga-cc0-sounds/correct-bell/bell.ogg'], bus: 'game', gain: 0.25, pitch: 40, vol: 2, gapMs: 500, max: 1 },
    // a power-up bubble popping as the kart picks it up
    'kart.pop': { files: [`${WET}bubble_01.ogg`, `${WET}bubble_03.ogg`, `${SFX}plop_01.ogg`, 'oga-cc0-sounds/bubble-sound-effects/bubbles-single2.ogg'], bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 150, max: 2 },
    // one sound per power-up, when the child fires it
    'kart.pu.spring': { files: [`${SFX}spring_01.ogg`, `${SFX}spring_08.ogg`], bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 300, max: 1 },
    'kart.pu.shield': { files: [`${BELLS}bell_ding1.ogg`, `${BELLS}bell_ding4.ogg`], bus: 'game', gain: 0.4, pitch: 40, vol: 1, gapMs: 300, max: 1 },
    'kart.pu.zoom': { files: [`${CASINO}card-fan-2.ogg`, 'kenney-rpg-audio/clothBelt2.ogg'], bus: 'game', gain: 0.35, pitch: 80, vol: 2, gapMs: 300, max: 1 },
    'kart.pu.magnet': { files: [`${GEM}gem-gather-orig.ogg`, `${GEM}gem-gather-stereo.ogg`, `${GEM}gem-gather-reverb.ogg`], bus: 'game', gain: 0.35, pitch: 40, vol: 2, gapMs: 300, max: 1 },
    'kart.pu.puddle': { files: [`${SFX}splash_02.ogg`, `${WET}splash_14.ogg`, `${WET}splash_15.ogg`], bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 300, max: 1 },
    // driving into a puddle
    'kart.splash': { files: [`${SFX}splash_01.ogg`, `${WET}splash_02.ogg`, `${WET}splash_06.ogg`, 'oga-cc0-sounds/6-short-water-splashes/water_splash-02.ogg'], bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 250, max: 2 },
    // crossing the finish: a gentle bell, not a trumpet
    'kart.fanfare': { files: [`${BELLS}bell_ding2.ogg`, `${BELLS}bell_ding3.ogg`], bus: 'game', gain: 0.3, pitch: 20, vol: 1, gapMs: 1500, max: 1 },
  },
};
