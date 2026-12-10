// The home page's own sounds (index.html and the Games page, home-montage.html), as a bank for the page's one sound
// engine (shared/sound/, contract in docs/sound/PROJECT-PLAN.md). Takes come straight from the shelf
// (docs/sound/CATALOGUE.md, "Home"); calm picks, several per sound, never the same take twice in a row.
// The panels' "moments" (home-start.js) still play each game's own sound through that game's module.
import * as sound from './shared/sound/index.js';

// Every home module plays through these. The bank is registered once, when this module first loads (bottom), so its
// files are fetched with the page and are ready by the first tap.
export const { play, unlock, setMuted, isMuted } = sound;

// The cats' room: a soft purr, a low tone wobbling in volume. No CC0 purr file exists (catalogue "Gaps"), so it is
// synthesised, on the engine so it obeys mute. `rate` (the engine's pitch spread) nudges its pitch each time.
function purrSynth(ctx, out, { t, rate = 1 }) {
  const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = 52 * rate;
  lp.type = 'lowpass'; lp.frequency.value = 420;
  lfo.frequency.value = 24 * rate; lg.gain.value = 0.35;
  lfo.connect(lg).connect(g.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.15); g.gain.linearRampToValueAtTime(0.0001, t + 1.2);
  o.connect(lp).connect(g).connect(out);
  o.start(t); lfo.start(t); o.stop(t + 1.25); lfo.stop(t + 1.25);
  return { stop(when) { try { o.stop(when); lfo.stop(when); } catch (_) { /* already stopped */ } } };
}

export const bank = {
  base: 'assets/third_party/',
  formats: ['ogg', 'm4a'],
  cues: {
    // a tile picked on the Games page (mouse hover picks too, so it can come quickly)
    'home.click': {
      files: ['oga-cc0-sounds/87-clickety-clips/click16.ogg', 'oga-cc0-sounds/87-clickety-clips/click18.ogg',
        'kenney-ui-audio/switch19.ogg', 'kenney-ui-audio/switch10.ogg'],
      bus: 'ui', gain: 0.25, pitch: 80, vol: 2, gapMs: 90, max: 2,
    },
    // Start, or a Games tile, pressed: a spring, then the collect chime
    'home.jump': {
      files: ['oga-cc0-sounds/100-cc0-sfx/spring_01.ogg', 'oga-cc0-sounds/100-cc0-sfx/spring_06.ogg',
        'oga-cc0-sounds/a-slide-pop-sound/slidepop_0.mp3'],
      bus: 'ui', gain: 0.35, pitch: 60, vol: 2, gapMs: 250, max: 1,
    },
    'home.spring': {
      files: ['oga-cc0-sounds/100-cc0-sfx/spring_06.ogg', 'oga-cc0-sounds/100-cc0-sfx/spring_01.ogg'],
      bus: 'ui', gain: 0.35, pitch: 120, vol: 2, gapMs: 250, max: 1,
    },
    'home.splash': {
      files: ['oga-cc0-sounds/100-cc0-sfx/splash_02.ogg', 'oga-cc0-sounds/40-cc0-water-splash-slime-sfx/splash_14.ogg',
        'oga-cc0-sounds/40-cc0-water-splash-slime-sfx/splash_02.ogg', 'oga-cc0-sounds/100-cc0-sfx/splash_01.ogg'],
      bus: 'ui', gain: 0.4, pitch: 60, vol: 2, gapMs: 250, max: 1,
    },
    'home.collect': {
      files: ['oga-cc0-sounds/80-cc0-rpg-sfx/item_gem_03.ogg', 'oga-cc0-sounds/12-coin-sound-effects/coin.4.ogg',
        'oga-cc0-sounds/12-coin-sound-effects/coin.6.ogg'],
      bus: 'ui', gain: 0.22, pitch: 50, vol: 2, gapMs: 250, max: 1,
    },
    // the R2f intro (home-intro.js SOUNDS): the paper page wobbles (twice), tears, then the first panel slides in
    'home.rumble': {
      files: ['oga-cc0-sounds/10-book-page-flips/book_flip.1.ogg', 'oga-cc0-sounds/10-book-page-flips/book_flip.2.ogg',
        'oga-cc0-sounds/10-book-page-flips/book_flip.3.ogg', 'oga-cc0-sounds/10-book-page-flips/book_flip.9.ogg'],
      bus: 'game', gain: 0.15, pitch: 80, vol: 2, gapMs: 300, max: 2,
    },
    'home.thud': {
      files: ['kenney-impact-sounds/impactSoft_heavy_001.ogg', 'kenney-impact-sounds/impactSoft_heavy_003.ogg',
        'oga-cc0-sounds/80-cc0-rpg-sfx/item_misc_03.ogg'],
      bus: 'game', gain: 0.3, pitch: 60, vol: 2, gapMs: 300, max: 1,
    },
    'home.sparkle': {
      files: ['oga-cc0-sounds/correct-bell/bell.ogg', 'oga-cc0-sounds/bell-dingschimes/bell_ding4.ogg',
        'oga-cc0-sounds/childrens-xylophone/childs_xylophone-1.ogg'],
      bus: 'game', gain: 0.25, pitch: 40, vol: 2, gapMs: 400, max: 1,
    },
    // the cats' room: a tapped cat purrs (home.js pickCat)
    'home.purr': { synth: purrSynth, bus: 'ui', gain: 0.3, pitch: 80, vol: 2, gapMs: 600, max: 1, dur: 1.3 },
  },
  // the home page's music (docs/music/PROJECT-PLAN.md): the track picked by ear, played once per visit, then quiet
  music: {
    base: 'assets/third_party/music-cc0/',
    formats: ['ogg', 'm4a'],
    places: { home: { files: ['place-i-call-home/place-i-call-home.ogg'], mode: 'once' } },
  },
};

sound.useBank(bank);

// The home page asks for its music when it opens (home.js). Nothing is fetched before the first tap: the engine holds
// the ask until unlock(). Not run on import, because the public guide's sound player imports this bank too.
export function startMusic() {
  const { base, formats, places: { home } } = bank.music;
  sound.music.play('home', home.files, { base: new URL(base, import.meta.url).href, formats, mode: home.mode });
}
