// Block Kart's sound bank (soundstage row 2c): calm recorded takes from the shelf (docs/sound/CATALOGUE.md, "Block Kart")
// played by the page's one engine (shared/sound/). audio.js keeps GameAudio's methods and plays these ids.
// Levels are starting points (effects 0.2-0.4); the wave 3 listening pass sets the rest.

// The engine hum follows speed, so no file can do it: a synth loop (the plan's one Block Kart gap). audio.js sets its
// rate (55 Hz x rate) and gain every frame; the loop's own gain node does the level, so set() only moves the pitch.
// 2026-12-12, picked by ear ("Soft hum", docs/sound/kart-picks.html): one sine an octave up, muffled hard.
// The two earlier synths (sawtooth + square, then triangle + putter) both read as honks.
const HUM_HZ = 55;
const lowpass = (ctx, hz) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = 0.5; return f; };
const stopper = (srcs) => (when) => { for (const x of srcs) { try { x.stop(when); } catch (_) { /* ignore */ } } };
function engineSynth(ctx, out, { t, rate }) {
  const o = ctx.createOscillator(), f = lowpass(ctx, 300), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = HUM_HZ * 2 * rate; g.gain.value = 0.7;
  o.connect(f); f.connect(g); g.connect(out); o.start(t);
  return { stop: stopper([o]), set: ({ rate: r }, when) => o.frequency.setTargetAtTime(HUM_HZ * 2 * r, when, 0.1) };
}

// A checkpoint (picked 2026-12-12, "Felt note"): a triangle with the top cut off, like a muted toy marimba,
// with a soft start. It fires every few seconds, so it stays quiet and short.
function feltNote(ctx, out, { t, rate = 1 }) {
  const o = ctx.createOscillator(), f = lowpass(ctx, 700), g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
  o.type = 'triangle'; o.frequency.value = 392 * rate;
  o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 0.34);
  return { stop: stopper([o]) };
}

// Soft edges (2026-12-11, "more low-fi, more soft edges"; picked by ear 2026-12-12): MUF muffles a take through the
// engine's low-pass (`lp`, Hz) and fades it in (`attack`, s), so nothing starts with a snap.
const MUF = { lp: 1200, attack: 0.015 };

const IMPACT = 'kenney-impact-sounds/', CASINO = 'kenney-casino-audio/';
const RPG = 'oga-cc0-sounds/80-cc0-rpg-sfx/', SFX = 'oga-cc0-sounds/100-cc0-sfx/', SFX2 = 'oga-cc0-sounds/100-cc0-sfx-2/';
const SWISH = 'oga-cc0-sounds/swishes-sound-pack/', RPG_A = 'kenney-rpg-audio/';
const WET = 'oga-cc0-sounds/40-cc0-water-splash-slime-sfx/', GEM = 'oga-cc0-sounds/gem-collect-sfx/';

const COINS = [`${RPG}item_coins_01.ogg`, `${RPG}item_coins_02.ogg`, `${RPG}item_coins_03.ogg`, 'oga-cc0-sounds/12-coin-sound-effects/coin.4.ogg', 'oga-cc0-sounds/12-coin-sound-effects/coin.6.ogg'];

export const bank = {
  base: '../../assets/third_party/',
  formats: ['ogg', 'm4a'],
  cues: {
    'kart.engine': { synth: engineSynth, bus: 'game', gain: 0.25 },
    // the countdown (2026-12-11: the glass ticks and xylophone read as silly): one plain beep, played at two
    // fixed pitches by audio.js (count lower, Go an octave up), like start lights
    'kart.count': { files: ['kenney-digital-audio/tone1.ogg'], bus: 'game', gain: 0.22, pitch: 0, vol: 0, gapMs: 300, max: 1 },
    'kart.go': { files: ['kenney-digital-audio/tone1.ogg'], bus: 'game', gain: 0.26, pitch: 0, vol: 0, gapMs: 500, max: 1 },
    // the player's coins: a row of them climbs a pentatonic scale; a rival's coin is the same take, placed and fainter
    'kart.coin': { files: COINS, bus: 'game', gain: 0.25, pitch: 20, vol: 2, gapMs: 50, max: 3, scale: 'pentatonic', ...MUF },
    'kart.coin.far': { files: COINS, bus: 'game', gain: 0.22, pitch: 60, vol: 2, gapMs: 150, max: 2, near: 6, roll: 1, floor: 0.05, ...MUF },
    'kart.boost': { files: [`${SFX2}sfx100v2_air_03.ogg`, `${CASINO}card-fan-1.ogg`, 'kenney-rpg-audio/clothBelt.ogg'], bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 250, max: 2, ...MUF },
    'kart.whoosh': { files: [`${SFX2}sfx100v2_air_01.ogg`, `${SFX2}sfx100v2_air_02.ogg`], bus: 'game', gain: 0.25, pitch: 60, vol: 2, gapMs: 800, max: 1, ...MUF },
    // a hop is a cloth flap, muffled (picked by ear 2026-12-12; the air swish before it and the springs before that missed)
    'kart.hop': { files: [`${RPG_A}cloth1.ogg`, `${RPG_A}cloth2.ogg`, `${RPG_A}cloth3.ogg`], bus: 'game', gain: 0.35, pitch: 60, vol: 2, gapMs: 150, max: 2, lp: 1800, attack: 0.01 },
    'kart.land': { files: [`${CASINO}card-shove-1.ogg`, `${CASINO}card-shove-3.ogg`, `${IMPACT}impactSoft_heavy_001.ogg`, `${IMPACT}impactSoft_heavy_003.ogg`], bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 150, max: 2, ...MUF },
    'kart.bonk': { files: [`${RPG}item_wood_01.ogg`, `${RPG}item_wood_03.ogg`, `${IMPACT}impactWood_light_000.ogg`, `${IMPACT}impactWood_light_002.ogg`, 'oga-cc0-sounds/ping-pong-sounds/pingpongboard_0.ogg'], bus: 'game', gain: 0.35, pitch: 80, vol: 2, gapMs: 300, max: 2, ...MUF },
    // a checkpoint fires every few seconds, so it is one quiet felt note, not a bell (ruling 2026-12-06: no bells that fire
    // again and again; picked by ear 2026-12-12)
    'kart.gate': { synth: feltNote, bus: 'game', gain: 0.16, dur: 1, pitch: 0, gapMs: 500, max: 1 },
    // a power-up bubble popping as the kart picks it up
    'kart.pop': { files: [`${WET}bubble_01.ogg`, `${WET}bubble_03.ogg`, `${SFX}plop_01.ogg`, 'oga-cc0-sounds/bubble-sound-effects/bubbles-single2.ogg'], bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 150, max: 2, ...MUF },
    // one sound per power-up, when the child fires it
    'kart.pu.spring': { files: [`${SFX2}sfx100v2_air_02.ogg`], bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 300, max: 1 },
    'kart.pu.shield': { files: ['kenney-interface-sounds/maximize_001.ogg'], bus: 'game', gain: 0.3, pitch: 40, vol: 1, gapMs: 300, max: 1, lp: 1000, attack: 0.04 },
    'kart.pu.zoom': { files: [`${CASINO}card-fan-2.ogg`, 'kenney-rpg-audio/clothBelt2.ogg'], bus: 'game', gain: 0.35, pitch: 80, vol: 2, gapMs: 300, max: 1, ...MUF },
    'kart.pu.magnet': { files: [`${GEM}gem-gather-orig.ogg`, `${GEM}gem-gather-stereo.ogg`, `${GEM}gem-gather-reverb.ogg`], bus: 'game', gain: 0.35, pitch: 40, vol: 2, gapMs: 300, max: 1 },
    'kart.pu.puddle': { files: [`${SFX}splash_02.ogg`, `${WET}splash_14.ogg`, `${WET}splash_15.ogg`], bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 300, max: 1, ...MUF },
    // driving into a puddle
    'kart.splash': { files: [`${SFX}splash_01.ogg`, `${WET}splash_02.ogg`, `${WET}splash_06.ogg`, 'oga-cc0-sounds/6-short-water-splashes/water_splash-02.ogg'], bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 250, max: 2, ...MUF },
    // crossing the finish: a short sax jingle (Kenney Music Jingles SAX07, picked by ear 2026-12-11), played while the music fades
    'kart.fanfare': { files: ['kenney-music-jingles/jingles_SAX07.ogg'], bus: 'game', gain: 0.3, pitch: 0, vol: 1, gapMs: 1500, max: 1 },
  },
  // ---- music (docs/music/PROJECT-PLAN.md, 2026-12-11). Mode 'race': one track
  // straight after another, no quiet gap, never the same twice running. It fades out at the finish so the jingle plays alone.
  music: {
    base: '../../assets/third_party/music-cc0/',
    formats: ['ogg', 'm4a'],
    places: {
      kart: { files: ['pure-raceway/pure-raceway.ogg', 'sunny-city/sunny-city.ogg', 'joyful-jungle/joyful-jungle.ogg'], mode: 'race' },
    },
  },
};
