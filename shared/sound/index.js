// The page's one sound engine. Games describe their sounds in a bank and play them by id; they never make nodes.
// Contract and rules: docs/sound/PROJECT-PLAN.md ("The engine"). Every game and the home share this instance, so a
// page holds one AudioContext, made by the first unlock() (call it from the first tap or key).
//
// Music (shared/sound/music.js): `music.play(place, files, { mode, base })`, `music.stop()`, `music.setEnabled(on)`. Its on/off is
// the device's `ltw.music` (shared/music-toggle.js), read once here and kept in step by the toggle on each tap.
//
// Volume: the Sound Effects slider is `setEffectsVolume(p)` (every bus but music), the Music slider is `setMusicVolume(p)`
// (the music bus only); p is 0..1, stored as `ltw.effectsVolume` / `ltw.musicVolume` (shared/volume.js), read once here.
//
// Tests read `window.__sound` (only with ?test=1): { log, dropped, active(), clear(), muted, paused, effectsVolume, musicVolume, meter, music }, as window.__voice.

import { createEngine } from './engine.js';
import { isMuted as storedMute } from '../mute.js';
import { isOn as storedMusic } from '../music-toggle.js';
import { KEYS as VOLUME_KEYS, level as storedLevel } from '../volume.js';

const inBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
const store = (() => { try { return inBrowser ? window.localStorage : null; } catch (_) { return null; } })();
const testMode = inBrowser && (() => { try { return new URLSearchParams(location.search).has('test'); } catch (_) { return false; } })();

let probe = null;
const canPlay = (type) => { probe = probe || document.createElement('audio'); return probe.canPlayType ? probe.canPlayType(type) : ''; };

const engine = createEngine({
  makeContext: inBrowser ? () => { const AC = window.AudioContext || window.webkitAudioContext; return AC ? new AC() : null; } : null,
  fetch: inBrowser && typeof fetch === 'function' ? (url) => fetch(url) : null,
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  later: Object.assign((fn, ms) => setTimeout(fn, ms), { cancel: (id) => clearTimeout(id) }),
  pageUrl: inBrowser ? document.baseURI : 'http://localhost/',
  canPlay: inBrowser ? canPlay : null,
  muted: storedMute(store),   // the device's sound button (ltw.mute); mountWorld keeps it in step on each tap
  musicOn: storedMusic(store), // the device's music switch (ltw.music, default on)
  effectsVolume: storedLevel(store, VOLUME_KEYS.effects), // the Sound Effects slider (ltw.effectsVolume, default 1)
  musicVolume: storedLevel(store, VOLUME_KEYS.music),     // the music slider (ltw.musicVolume, default 1)
  makeAudio: inBrowser && typeof Audio === 'function' ? () => new Audio() : null,
  test: testMode,
});
if (testMode) {
  // defineProperties, not Object.assign: assign would copy the getters once as snapshots.
  window.__sound = Object.defineProperties({}, {
    log: { get: () => engine.log },
    dropped: { get: () => engine.dropped },
    active: { value: () => engine.active() },
    clear: { value: () => engine.clear() },
    muted: { get: () => engine.isMuted() },
    paused: { get: () => engine.paused },
    effectsVolume: { get: () => engine.effectsVolume() }, // the Sound Effects slider, 0..1
    musicVolume: { get: () => engine.musicVolume() },   // the music slider, 0..1
    context: { get: () => engine.context },
    music: { get: () => engine.music.state() },   // { enabled, place, mode, phase ('idle' | 'playing' | 'gap'), playing, file, url, elements (<audio> alive), leaving, gapMs, done }
    meter: { get: () => engine.meter },     // { peak (dBFS, master, since clear()), limited (25 ms reads in which the limiter worked) }
  });
}

export const { unlock, setMuted, isMuted, setEffectsVolume, setMusicVolume, useBank, play, listener, pauseGame, duck, loop, ambience, music } = engine;
