// Sky Hop's sound effects on the page's one sound engine (shared/sound/): calm recorded takes from games/platformer/
// sounds.js, a different take each time with a little pitch and volume spread, gaps so a burst never stacks up.
// The face is unchanged (unlock, setMuted, isMuted, sfx.<name>()): the home shell and skyhop3d import it as it was.
//
// Things on screen sound from where they are: a positional sfx takes the thing's world x (px), placed left or right
// of the view's centre (setView, called by the game's camera). With no view or no x, it plays centred.
import * as sound from '../../shared/sound/index.js';
import { bank } from './sounds.js';

// base is relative to Sky Hop's page; this module is also imported by the home page and skyhop3d, so resolve it here
const cues = { ...bank.cues };
const BANK = { ...bank, base: new URL(bank.base, import.meta.url).href, cues };
sound.useBank(BANK); // the engine registers the cues now and fetches the takes on the first tap

export function unlock() { sound.unlock(); }
export function setMuted(m) { sound.setMuted(m); }
export function isMuted() { return sound.isMuted(); }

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

// The synthesised few: the old tone shapes, built into the engine's voice (so mute, gaps and caps apply).
function tones(list) {
  return (ctx, out, { t, rate = 1 }) => {
    const oscs = list.map(([f, dur, o = {}]) => {
      const t0 = t + (o.delay || 0), osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(f * rate, t0);
      if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo * rate, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.1, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(out);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
      return osc;
    });
    return { stop: (when) => oscs.forEach((o) => { try { o.stop(when); } catch (_) { /* ignore */ } }) };
  };
}
const SYNTH = {
  // magpie: a warbling call as it warns
  'sky.magWarn': [[880, 0.09, { slideTo: 1180, type: 'triangle', gain: 0.16 }], [1320, 0.09, { slideTo: 990, type: 'triangle', gain: 0.16, delay: 0.1 }], [1170, 0.09, { slideTo: 1400, type: 'triangle', gain: 0.16, delay: 0.2 }]],
  // kookaburra: a rising-and-tumbling chuckle (triangle now: the old square was the harshest sound in the game)
  'sky.kooka': [520, 640, 760, 900, 820, 1000, 900, 1150, 1020].map((f, i) => [f, 0.07, { type: 'triangle', gain: 0.1, delay: i * 0.06 }]),
  // black swan: a soft two-note honk
  'sky.honk': [[620, 0.16, { slideTo: 520, type: 'sawtooth', gain: 0.08 }], [660, 0.22, { slideTo: 540, type: 'sawtooth', gain: 0.08, delay: 0.22 }]],
  // a sunbather's grumpy hum
  'sky.grumble': [[170, 0.18, { slideTo: 140, type: 'sawtooth', gain: 0.06 }], [150, 0.22, { slideTo: 120, type: 'sawtooth', gain: 0.06, delay: 0.2 }]],
};
for (const [id, list] of Object.entries(SYNTH)) cues[id] = { ...cues[id], synth: tones(list) };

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
  grumble(x) { play('sky.grumble', x); },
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
