// Pebble Isle sound effects on the page's one sound engine (shared/sound/, soundstage 2a). The takes, levels and
// gaps live in the bank (sounds.js); where a sound comes from in the island lives in soundscape.js. This module keeps
// the old face (unlock, setMuted, isMuted, sfx.<name>()), because the home shell's panel moment calls it too.
import * as sound from '../../shared/sound/index.js';
import { bank } from './sounds.js';
import { shorePoint } from './soundscape.js';

// The bank's base is relative to this folder; made absolute so a cue plays the same from the home page.
const BANK = { ...bank, base: new URL(bank.base, import.meta.url).href };
let whole = false, unlocked = false;
const single = new Set();
// The game page loads the whole bank up front (prepare). Elsewhere (the home shell's moment) a cue registers on its
// first play only, so the home page never fetches the island's files.
function want(id) {
  if (whole || single.has(id)) return;
  single.add(id);
  sound.useBank({ base: BANK.base, formats: BANK.formats, cues: { [id]: BANK.cues[id] } });
}
export function prepare() { if (!whole) { whole = true; sound.useBank(BANK); } }

export function setMuted(m) { sound.setMuted(m); }
export const isMuted = () => sound.isMuted();
export function unlock() { unlocked = true; sound.unlock(); }

// Named places a sound can come from (game.js sets them): where.horse() -> { x, z } of the horse, or null.
export const where = {};
const play = (id, o = {}) => { want(id); return sound.play(id, o); };
const at = (name) => { const p = where[name] && where[name](); return p ? { at: { x: p.x, y: 0, z: p.z } } : {}; };

// A chime run (fanfare, sleep, morning, sail): one bell walked along a scale, semitones from its own note, `stepS`
// apart. A run started inside RUN_GAP_MS of the last is dropped, as a cue's gapMs would.
const RUN_GAP_MS = 900;
let runAt = -Infinity;
function run(semis, stepS, rate = 1) {
  const now = performance.now();
  if (now - runAt < RUN_GAP_MS) return;
  runAt = now;
  semis.forEach((s, i) => play('isle.run', { delay: i * stepS, rate: rate * Math.pow(2, s / 12), gain: i === semis.length - 1 ? 1 : 0.8 }));
}

export const sfx = {
  rustle() { play('isle.rustle'); },
  thud() { play('isle.thud'); },
  pop() { play('isle.pop'); },
  no() { play('isle.no', { rate: 0.85 }); },                     // a low wooden tock
  heart() { play('isle.heart'); },                               // steps up the pentatonic scale on quick repeats
  drop() { play('isle.drop'); },
  water() { play('isle.water'); },
  sleep() { run([7, 4, 0], 0.45, 0.75); },                       // three falling notes, slow
  morning() { run([0, 4, 7, 12], 0.18); },
  sail() { play('isle.wave'); run([0, 2, 4, 7], 0.22, 0.9); },   // a wave, and a little rising tune
  munch() { play('isle.munch', at('horse')); },                  // the horse chewing
  brush() { play('isle.brush'); },                               // one stroke of the brush or the sponge
  chop() { play('isle.chop'); },                                 // the knife on the board
  bubble() { play('isle.bubble'); },                             // the pot bubbling as it is stirred
  clop() { play('isle.clop', at('horse')); },                    // a hoof on the trail
  leap() { play('isle.leap'); },                                 // a jump over a log, onto the swing
  fanfare() { run([0, 4, 7, 12], 0.12); },                       // a rosette, a round won: a short, gentle chime run
  splash(p) { play('isle.splash', p ? { at: { x: p.x, y: 0, z: p.z } } : {}); }, // the float dipping, a fish landed or let go: from the float
  cast() { play('isle.cast'); },                                 // the rod swung
  tick() { play('isle.tick'); },                                 // a job ticked on today's board
  flip() { play('isle.flip'); },                                 // a card turned over
  swish() { play('isle.swish'); },                               // the bug net swung
  hop() { play('isle.hop'); },                                   // a missed bug hopping to another perch
  note(n = 0, first = true) { play('isle.run', { rate: Math.pow(2, [0, 2, 4, 7, 9, 12][n % 6] / 12), gain: first ? 1 : 0.75 }); },   // a coral played: one of six notes that sound well together; its neighbours answer softer
  drum(n = 1) { play('isle.thud'); play('isle.run', { rate: 0.5 * Math.pow(2, [0, 0, 4, 7, 12, 16, 19][Math.min(6, n)] / 12), gain: 0.7 }); },   // the whale's belly: a thud, and a note that climbs with each higher bounce
  pixel(n = 0) { play('isle.run', { rate: 1.5 * Math.pow(2, [0, 4, 7, 12, 16, 19, 24, 28, 31][Math.min(8, n)] / 12), gain: 0.55 }); },   // through the arcade machine's screen: up on the way in, down on the way out
  neigh() { play('isle.neigh', at('horse')); },                  // a soft whinny (synthesised: no CC0 file exists)
};

// The cat's paw landing on `surface` (soundscape.js surfaceAt).
export function footstep(surface) { play('isle.step.' + surface); }

// The place in view (soundscape.js placesFor): its beds blend as the cat walks; isl given when waves break on its shore.
let shore = null, waveInMs = 0, gullInMs = 4000;
export function setPlaces(places, isl) {
  sound.ambience(places.beds);
  shore = places.shore ? isl : null;
  if (places.music) playMusic(places.music);
}
// The place's playlist (sounds.js bank.music). The same place again is a no-op in the engine; a new one crossfades.
const MUSIC_BASE = new URL(bank.music.base, import.meta.url).href;
function playMusic(place) {
  const p = bank.music.places[place];
  if (p) sound.music.play(place, p.files, { base: MUSIC_BASE, formats: bank.music.formats, mode: p.mode });
}
// Each frame: the ears are on the cat, facing the way the camera looks, so sounds pan and fall off from where they
// happen. On a shore island a wave breaks every few seconds somewhere along the cat's side, and now and then a gull.
export function listen(pos, facing, dtMs) {
  sound.listener({ x: pos.x, y: 0, z: pos.z }, { x: facing.x, z: facing.z });
  if (!shore || !unlocked || sound.isMuted()) return;   // muted: idle, nothing is even asked for
  if ((waveInMs -= dtMs) <= 0) { waveInMs = 2200 + Math.random() * 2600; play('isle.wave', { at: { ...shorePoint(shore, pos.x, pos.z), y: 0 } }); }
  if ((gullInMs -= dtMs) <= 0) { gullInMs = 14000 + Math.random() * 20000; play('isle.gull', { at: { ...shorePoint(shore, pos.x, pos.z), y: 0 } }); }
}
