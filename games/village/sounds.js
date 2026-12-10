// Pebble Isle's sound bank (soundstage 2a): plain data for the page's sound engine (shared/sound/, contract in
// docs/sound/PROJECT-PLAN.md). audio.js plays these by id behind its old sfx.<name>() face; soundscape.js says where.
// Takes are CC0 files on the shelf (docs/sound/CATALOGUE.md), listed straight from assets/third_party/; each .ogg has
// an .m4a twin for Safari (formats). Mood: calm. Effects sit at gain 0.2-0.4, beds 0.15-0.3, and every sound that can
// repeat has a gapMs, so holding, stirring or riding never machine-guns.
const K = 'kenney-', O = 'oga-cc0-sounds/';
const takes = (dir, names) => names.map((n) => dir + n);

// The horse's soft whinny: no CC0 neigh file exists (CATALOGUE.md "Gaps"), so it stays synthesised: up, then a
// falling flutter, gentler than before. A synth cue still obeys mute, buses, gapMs and max.
function neighSynth(ctx, out, { t, rate }) {
  const oscs = [];
  const note = (f, to, at, dur, peak) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = t + at;
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * rate, s); o.frequency.exponentialRampToValueAtTime(to * rate, s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(peak, s + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g).connect(out); o.start(s); o.stop(s + dur + 0.05);
    oscs.push(o);
  };
  note(560, 860, 0, 0.32, 0.8);
  [820, 720, 640, 570, 500].forEach((f, i) => note(f, f * 0.9, 0.3 + i * 0.085, 0.1, 0.55));
  return { stop: (when) => oscs.forEach((o) => { try { o.stop(when); } catch (_) { /* ignore */ } }) };
}

const step = (files) => ({ files, bus: 'game', gain: 0.2, pitch: 150, vol: 2, gapMs: 180, max: 2 });

export const bank = {
  base: '../../assets/third_party/',
  formats: ['ogg', 'm4a'],
  cues: {
    // ---- the cat's footsteps, one cue per surface (soundscape.js surfaceAt); a stride lands every ~210 ms at full speed
    'isle.step.grass': step(takes(K + 'impact-sounds/', ['footstep_grass_000.ogg', 'footstep_grass_001.ogg', 'footstep_grass_002.ogg', 'footstep_grass_003.ogg', 'footstep_grass_004.ogg'])),
    'isle.step.sand': step(takes(O + 'fantozzis-footsteps-grasssand-stone/', ['Fantozzi-SandL1.ogg', 'Fantozzi-SandL2.ogg', 'Fantozzi-SandL3.ogg', 'Fantozzi-SandR1.ogg', 'Fantozzi-SandR2.ogg', 'Fantozzi-SandR3.ogg'])),
    'isle.step.stone': step(takes(O + 'fantozzis-footsteps-grasssand-stone/', ['Fantozzi-StoneL1.ogg', 'Fantozzi-StoneL2.ogg', 'Fantozzi-StoneL3.ogg', 'Fantozzi-StoneR1.ogg', 'Fantozzi-StoneR2.ogg', 'Fantozzi-StoneR3.ogg'])),
    'isle.step.wood': step(takes(K + 'impact-sounds/', ['footstep_wood_000.ogg', 'footstep_wood_001.ogg', 'footstep_wood_002.ogg', 'footstep_wood_003.ogg', 'footstep_wood_004.ogg'])),
    'isle.step.inside': step(takes(K + 'impact-sounds/', ['footstep_carpet_000.ogg', 'footstep_carpet_001.ogg', 'footstep_carpet_002.ogg', 'footstep_carpet_003.ogg', 'footstep_carpet_004.ogg'])),

    // ---- the most frequent answers: a soft pluck for yes, a low wooden tock for no, a chime that climbs for hearts
    'isle.pop': { files: [...takes(K + 'interface-sounds/', ['drop_001.ogg', 'drop_002.ogg', 'drop_003.ogg', 'drop_004.ogg']), ...takes(O + '100-cc0-sfx/', ['plop_01.ogg', 'plop_02.ogg'])], bus: 'game', gain: 0.3, pitch: 150, vol: 2, gapMs: 70, max: 3 },
    'isle.no': { files: takes(K + 'impact-sounds/', ['impactWood_medium_000.ogg', 'impactWood_medium_001.ogg', 'impactWood_medium_002.ogg', 'impactWood_medium_003.ogg', 'impactWood_medium_004.ogg']), bus: 'game', gain: 0.3, pitch: 100, vol: 2, gapMs: 250, max: 2 },
    'isle.heart': { files: takes(K + 'impact-sounds/', ['impactGlass_light_000.ogg', 'impactGlass_light_001.ogg', 'impactGlass_light_002.ogg', 'impactGlass_light_003.ogg', 'impactGlass_light_004.ogg']), bus: 'game', gain: 0.2, pitch: 0, vol: 2, gapMs: 90, max: 3, scale: 'pentatonic' },
    'isle.tick': { files: takes(K + 'interface-sounds/', ['glass_001.ogg', 'glass_002.ogg', 'glass_003.ogg']), bus: 'game', gain: 0.25, pitch: 60, vol: 2, gapMs: 400, max: 1 },
    // the chime run (fanfare, sleep, morning, sail): one bell walked up or down a scale by audio.js run(). A single take
    // on purpose: two bells of different pitch would alternate note by note and put the run out of tune.
    'isle.run': { files: [O + '100-cc0-sfx/bell_02.ogg'], bus: 'game', gain: 0.2, pitch: 0, vol: 1, max: 5 },

    // ---- garden, house and stable
    'isle.rustle': { files: [O + '20-rustles-dry-leaves/rustle02.ogg', ...takes(O + '100-cc0-sfx-2/', ['sfx100v2_misc_03.ogg', 'sfx100v2_misc_04.ogg']), K + 'rpg-audio/cloth3.ogg'], bus: 'game', gain: 0.3, pitch: 100, vol: 2, gapMs: 300, max: 2 },
    'isle.thud': { files: takes(K + 'impact-sounds/', ['impactSoft_heavy_001.ogg', 'impactSoft_heavy_002.ogg', 'impactSoft_heavy_003.ogg']), bus: 'game', gain: 0.3, pitch: 150, vol: 2, gapMs: 80, max: 3 },
    'isle.drop': { files: [...takes(O + '80-cc0-rpg-sfx/', ['item_misc_03.ogg', 'item_misc_04.ogg', 'item_misc_05.ogg']), K + 'casino-audio/card-shove-3.ogg'], bus: 'game', gain: 0.3, pitch: 100, vol: 2, gapMs: 80, max: 2 },
    'isle.water': { files: [O + '40-cc0-water-splash-slime-sfx/loop_water_01.ogg', O + '40-cc0-water-splash-slime-sfx/loop_water_03.ogg', O + '30-cc0-sfx-loops/water_flowing.ogg'], bus: 'game', gain: 0.3, pitch: 80, vol: 2, gapMs: 600, max: 1 },
    'isle.brush': { files: takes(K + 'casino-audio/', ['card-slide-1.ogg', 'card-slide-2.ogg', 'card-slide-3.ogg', 'card-slide-4.ogg']), bus: 'game', gain: 0.2, pitch: 120, vol: 2, gapMs: 320, max: 2 },
    'isle.chop': { files: [K + 'rpg-audio/chop.ogg', ...takes(K + 'impact-sounds/', ['impactWood_light_000.ogg', 'impactWood_light_002.ogg', 'impactWood_light_004.ogg'])], bus: 'game', gain: 0.25, pitch: 100, vol: 2, gapMs: 120, max: 2 },
    'isle.bubble': { files: [O + 'bubble-sound-effects/bubbles-single1.ogg', O + 'bubble-sound-effects/bubbles-single2.ogg', O + 'bubbles-pop/pop.ogg', O + '40-cc0-water-splash-slime-sfx/bubble_02.ogg'], bus: 'game', gain: 0.2, pitch: 200, vol: 3, gapMs: 300, max: 2 },
    'isle.munch': { files: takes(O + '7-eating-crunches/', ['crunch.3.ogg', 'crunch.6.ogg', 'crunch.7.ogg', 'crunch.4.ogg']), bus: 'game', gain: 0.25, pitch: 100, vol: 2, gapMs: 400, max: 2, near: 4 },
    'isle.neigh': { synth: neighSynth, dur: 0.9, bus: 'game', gain: 0.2, pitch: 80, vol: 2, gapMs: 1500, max: 1, near: 4 },
    // single hoof falls sliced from one trotting recording (offset and length in seconds, picked by onset analysis:
    // peaks -4 to -8 dBFS, no energy above 4 kHz), in place of wooden tocks that peaked over 0 dBFS and were bright
    'isle.clop': { files: [[1.095, 0.106], [3.564, 0.086], [3.829, 0.12], [8.666, 0.12], [9.839, 0.104], [11.61, 0.096]].map(([offset, dur]) => ({ file: O + 'horse-trotting/Trot.ogg', offset, dur })), bus: 'game', gain: 0.3, pitch: 120, vol: 2, gapMs: 260, max: 2, near: 4 },
    'isle.leap': { files: [O + '100-cc0-sfx-2/sfx100v2_air_03.ogg', K + 'casino-audio/card-fan-1.ogg', K + 'casino-audio/card-fan-2.ogg'], bus: 'game', gain: 0.25, pitch: 100, vol: 2, gapMs: 400, max: 1 },

    // ---- games, the book, the bug net, fishing
    'isle.flip': { files: [...takes(K + 'casino-audio/', ['card-place-1.ogg', 'card-place-2.ogg', 'card-place-4.ogg', 'card-shove-2.ogg'])], bus: 'game', gain: 0.3, pitch: 100, vol: 2, gapMs: 80, max: 2 },
    'isle.swish': { files: takes(K + 'rpg-audio/', ['cloth1.ogg', 'cloth2.ogg', 'clothBelt.ogg', 'clothBelt2.ogg']), bus: 'game', gain: 0.3, pitch: 100, vol: 2, gapMs: 250, max: 1 },
    'isle.hop': { files: [O + '100-cc0-sfx/spring_04.ogg', O + '100-cc0-sfx/spring_09.ogg', O + 'a-slide-pop-sound/slidepop_0.mp3'], bus: 'game', gain: 0.2, pitch: 100, vol: 2, gapMs: 300, max: 1 },
    'isle.cast': { files: [O + '100-cc0-sfx-2/sfx100v2_air_02.ogg', K + 'casino-audio/card-fan-2.ogg'], bus: 'game', gain: 0.2, pitch: 100, vol: 2, gapMs: 400, max: 1 },
    'isle.splash': { files: [O + '100-cc0-sfx/splash_01.ogg', O + '100-cc0-sfx/splash_02.ogg', ...takes(O + '40-cc0-water-splash-slime-sfx/', ['splash_06.ogg', 'splash_14.ogg', 'splash_15.ogg'])], bus: 'game', gain: 0.3, pitch: 100, vol: 2, gapMs: 200, max: 2 },

    // ---- the shore, scattered (soundscape.js shorePoint), not one loop: waves on the ambience bus, now and then a gull
    'isle.wave': { files: [...takes(O + 'beach-ocean-waves/', ['wave_01_cc0-18363_jasinski_alkaibeach.ogg', 'wave_02_cc0-18363_jasinski_alkaibeach.ogg', 'wave_03_cc0-18363_jasinski_alkaibeach.ogg', 'wave_04_cc0-18363_jasinski_alkaibeach.ogg']), ...takes(O + 'water-waves/', ['wave_01_cc0-11505_transitking_wavesound.ogg', 'wave_02_cc0-11505_transitking_wavesound.ogg', 'wave_03_cc0-11505_transitking_wavesound.ogg', 'wave_04_cc0-11505_transitking_wavesound.ogg'])], bus: 'ambience', gain: 0.3, pitch: 100, vol: 3, gapMs: 1800, max: 3, near: 10, floor: 0.08 },
    'isle.gull': { files: takes(O + 'solo-seagull-sound-effects/', ['Seagull_Ambient_1.ogg', 'Seagull_Ambient_2.ogg', 'Seagull_Ambient_3.ogg']), bus: 'ambience', gain: 0.15, pitch: 100, vol: 3, gapMs: 12000, max: 1, near: 10, floor: 0.08 },
  },
  // ---- beds: each place's background, blended by distance (soundscape.js placesFor)
  beds: {
    'isle.amb.meadow': { file: O + 'ambient-bird-sounds/birds-isaiah658_0.ogg', gain: 0.2 },
    'isle.amb.breeze': { file: O + 'wind/Wind.ogg', gain: 0.3 },
    'isle.amb.village': { file: O + 'amb-outside-1/amb_outdoor1_loop.ogg', gain: 0.15 },
    // inside, the meadow birds heard faintly through the window (a steady room-tone loop read as loud wind)
    'isle.amb.indoor': { file: O + 'ambient-bird-sounds/birds-isaiah658_0.ogg', gain: 0.07 },
    'isle.amb.night': { file: O + 'crickets-ambient-noise-loopable/crickets_1.mp3', gain: 0.25 },
  },
  // ---- music (docs/music/PROJECT-PLAN.md): the tracks picked by ear, a playlist per place (soundscape.js musicFor). Each place
  // plays a track, a quiet gap, then another, never the same twice running. Night: the house once bedtime has begun.
  music: {
    base: '../../assets/third_party/music-cc0/',
    formats: ['ogg', 'm4a'],
    places: {
      'isle.day': { files: ['meadow-thoughts/meadow-thoughts.ogg', 'sunset-plains/sunset-plains.ogg'] },
      'isle.village': { files: ['town-theme/town-theme.ogg', 'bluebonnet/bluebonnet.ogg', 'small-fire/small-fire.ogg', 'picnic/picnic.ogg'] },
      'isle.indoors': { files: ['calm-piano-1/calm-piano-1.ogg', 'forget-me-not/forget-me-not.ogg', 'calming-piano-loop/calming-piano-loop.ogg'] },
      'isle.night': { files: ['first-light/first-light.ogg', 'mios-dream/mios-dream.ogg'] },
    },
  },
};
