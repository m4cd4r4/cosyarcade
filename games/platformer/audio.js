// Sky Hop's sound effects on the page's one sound engine (shared/sound/): calm recorded takes from games/platformer/
// sounds.js, a different take each time with a little pitch and volume spread, gaps so a burst never stacks up.
// The face is unchanged (unlock, setMuted, isMuted, sfx.<name>()): the home shell and skyhop3d import it as it was.
//
// Things on screen sound from where they are: a positional sfx takes the thing's world x (px), placed left or right
// of the view's centre (setView, called by the game's camera). With no view or no x, it plays centred.
import * as sound from '../../shared/sound/index.js';
import { bank } from './sounds.js';

// base is relative to Sky Hop's page; this module is also imported by the home page and skyhop3d, so resolve it here
const MUSIC_BASE = new URL(bank.music.base, import.meta.url).href;
sound.useBank({ ...bank, base: new URL(bank.base, import.meta.url).href }); // the engine registers the cues now and fetches the takes on the first tap

export function unlock() { sound.unlock(); }
export function setMuted(m) { sound.setMuted(m); }
export function isMuted() { return sound.isMuted(); }

// The island's track (sounds.js bank.music): on in its levels, off with no island. Only the game calls this, never the home
// page or skyhop3d. Asked for before the first tap, it waits for it in the engine; asked for again, it plays on.
export function islandMusic(island) {
  const id = 'sky.' + island, p = bank.music.places[id];
  if (p) sound.music.play(id, p.files, { base: MUSIC_BASE, formats: bank.music.formats, mode: p.mode }); else sound.music.stop();
}

// The view: its centre in world px and its width. Half a view is HALF_M metres, so the screen's edge pans part way.
let view = null;
const HALF_M = 1.5;
export function setView(centreX, width) { view = { cx: centreX, w: width }; }
function at(x) {
  if (!Number.isFinite(x) || !view || !(view.w > 0)) return undefined; // a NaN would throw in the panner
  const m = ((x - view.cx) / (view.w / 2)) * HALF_M;
  return { x: Math.max(-2, Math.min(2, m)), z: -1 };
}
const play = (id, x, o = {}) => sound.play(id, { at: at(x), ...o });

// A short run of plucked notes: semitones above the take's own pitch, `gap` seconds apart (the old arpeggios, calmer).
function run(semis, gap, o = {}) {
  semis.forEach((s, i) => sound.play('sky.note', { rate: Math.pow(2, s / 12), delay: (o.delay || 0) + i * gap, gain: o.gain }));
}

// The names the game (and the home shell) call. A world x (px) places a sound left or right; everything else is centred.
export const sfx = {
  jump() { play('sky.jump'); },
  airJump() { play('sky.airJump'); },
  collect() { play('sky.collect'); },
  stomp(x) { play('sky.stomp', x); },
  hurt() { play('sky.hurt'); },
  spring() { play('sky.spring'); },
  tramp() { play('sky.spring', undefined, { rate: 0.8, gain: 1.1 }); },      // the roo trampoline: deeper than a spring
  ropeGrab() { play('sky.ropeGrab'); },
  ropeLetGo() { play('sky.whoosh'); },
  rooOn() { run([0, 2, 4, 7, 9], 0.06); },
  rooJump() { play('sky.spring', undefined, { rate: 0.85 }); },
  opalOn() { run([0, 4, 7, 12, 16], 0.05); play('sky.glow', undefined, { delay: 0.25 }); },
  opalEnd() { run([12, 7, 0], 0.08); },
  opalRescue() { play('sky.whoosh', undefined, { rate: 1.2 }); run([0, 7, 12], 0.07, { delay: 0.1 }); },
  boomThrow() { play('sky.whoosh'); },
  boomCatch() { play('sky.clack'); },
  magWarn(x) { play('sky.magWarn', x); },
  magSwoop(x) { play('sky.swoop', x); },
  nope() { play('sky.nope'); },
  bonk(x) { play('sky.bonk', x); },
  helmetOn() { play('sky.tock'); run([0, 4, 7], 0.07, { delay: 0.05 }); },
  kookaLaugh(x) { play('sky.kooka', x); },
  honk(x) { play('sky.honk', x); },
  gust(x) { play('sky.gust', x); },
  splash(x) { play('sky.splash', x); },
  glow(x) { play('sky.glow', x); },
  selfie(x) { play('sky.camera', x); run([0, 4, 7], 0.07, { delay: 0.14 }); },
  dolphinOn() { play('sky.splash'); run([0, 4, 7, 12], 0.06, { delay: 0.1 }); },
  dolphinJump() { play('sky.splash', undefined, { rate: 1.15 }); },
  rooOff() { play('sky.pop', undefined, { rate: 0.8 }); },
  checkpoint() { play('sky.bell'); },
  oneUp() { run([0, 4, 7, 12], 0.07); },
  respawn() { play('sky.respawn'); },
  land(big) { play(big ? 'sky.landBig' : 'sky.land'); },
  zoom() { play('sky.zoom'); },
  climb() { play('sky.climb'); },
  drainIn() { play('sky.gurgle'); },
  drainOut() { play('sky.plopOut'); },
  rootSnap() { play('sky.rootSnap'); },
  basketPop(x) { play('sky.pop', x); run([0, 4, 7], 0.07, { delay: 0.06, gain: 0.8 }); },
  gullCall(x) { play('sky.gull', x); },
  chipsThrow() { play('sky.rustle'); },
  ballBoing(x) { play('sky.boing', x); },
  slide() { play('sky.slide'); },
  mermaid(x) { run([0, 2, 4, 7, 9], 0.08, { gain: 0.8 }); play('sky.glow', x, { delay: 0.35 }); },  // a soft harp run as she waves
  umbrella(x) { play('sky.boing', x, { rate: 0.75, gain: 1.1 }); },             // a soft deep boing off the canopy
  click() { play('sky.click'); },
  jingle() { run([0, 4, 7, 12, 7, 12, 16], 0.13); play('sky.bell', undefined, { delay: 7 * 0.13 }); },
};
