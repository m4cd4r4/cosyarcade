// The sound engine's pure maths: no audio nodes here, so node --test proves every number the engine uses.

export const DUCK_DB = -8;            // a voice line pulls the game and ambience buses down this far
export const SCALES = {
  pentatonic: [0, 2, 4, 7, 9],
  major: [0, 2, 4, 5, 7, 9, 11],
};
const DUCKED = new Set(['game', 'ambience', 'music']);
const PAUSED = new Set(['game', 'ambience']);
// Music keeps playing under the pause screen, this much quieter (the other two buses go silent).
export const MUSIC_PAUSE_DB = -6;
// A bus's own level before the duck and the pause. Music starts about -16 dB under an effect at gain 1 (docs/music/PROJECT-PLAN.md).
export const LEVELS = { music: 0.16 };
export const MUSIC_FADE_IN_S = 2;       // a track fades in over this long
export const MUSIC_CROSSFADE_S = 3;     // a place change fades the old track out and the new one in over this long
export const MUSIC_GAP_S = [30, 90];    // the quiet between two tracks of a playlist
const MIME = { ogg: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', wav: 'audio/wav', webm: 'audio/webm', flac: 'audio/flac' };

export const dbToGain = (db) => Math.pow(10, db / 20);
// A volume slider's position p (0..1; 1 is the arcade's usual level) to a gain: p squared, so the quiet half of the
// slider has room to work. Out of range or unreadable p is clamped (unreadable: 1).
export const volumeGain = (p) => { const v = Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 1; return v * v; };
export const centsToRate = (c) => Math.pow(2, c / 1200);
// A uniform random value in [-range, +range]; random() returns [0, 1).
export const spread = (random, range) => (range ? (random() * 2 - 1) * range : 0);

// Semitones for the step-th repeat of a scaled cue: up through the scale's notes, then back to the bottom.
export function scaleSemis(scale, step) {
  const notes = Array.isArray(scale) ? scale : SCALES[scale];
  if (!notes || !notes.length) return 0;
  return notes[((step % notes.length) + notes.length) % notes.length];
}

// Inverse distance fall-off (as Web Audio's 'inverse' model) with a floor, so nothing important goes inaudible.
export function distanceGain(d, { near = 2, roll = 1, floor = 0.15 } = {}) {
  if (!Number.isFinite(d) || d <= near) return 1;
  return Math.max(floor, near / (near + roll * (d - near)));
}

const dist2 = (a, b) => Math.hypot((a.x || 0) - (b.x || 0), (a.z || 0) - (b.z || 0));
const smooth = (t) => t * t * (3 - 2 * t);

// Ambience beds blended by the listener's distance from each place (x and z only: beds are about ground position).
// Each place gives smoothstep(1 - d / radius); a bed listed twice takes its nearer place; a bed with no place is 1
// everywhere. When the weights add up to more than 1 they are scaled down to add up to 1, so overlaps never get louder.
export function ambienceWeights(entries, listener = {}) {
  const w = new Map();
  for (const e of entries || []) {
    if (!e || !e.bed) continue;
    let v = 1;
    if (e.at) {
      const r = e.radius > 0 ? e.radius : 1;
      v = smooth(Math.max(0, Math.min(1, 1 - dist2(e.at, listener) / r)));
    }
    w.set(e.bed, Math.max(w.get(e.bed) || 0, v));
  }
  let sum = 0;
  for (const v of w.values()) sum += v;
  if (sum > 1) for (const [k, v] of w) w.set(k, v / sum);
  return w;
}

// The gain a bus aims for: ducked under a voice line (game, ambience, music), paused (game and ambience go to 0, music
// drops 6 dB) on top of its level (1, or LEVELS for music).
export function busTarget(bus, { level = LEVELS[bus] === undefined ? 1 : LEVELS[bus], ducked = false, paused = false } = {}) {
  let g = level;
  if (ducked && DUCKED.has(bus)) g *= dbToGain(DUCK_DB);
  if (paused && PAUSED.has(bus)) g = 0;
  else if (paused && bus === 'music') g *= dbToGain(MUSIC_PAUSE_DB);
  return g;
}

// The next track of a playlist of n: a uniform pick that is never `last` (the index just played; -1 for none), so a
// track never plays twice in a row. n of 1 or less has nothing else to pick. random() returns [0, 1).
export function nextTrackIndex(n, last, random) {
  if (!(n > 1)) return 0;
  const r = (v) => Math.min(Math.max(0, Math.floor(v * (n - 1))), n - 2);
  if (!(last >= 0 && last < n)) return Math.min(Math.floor(random() * n), n - 1);
  const k = r(random());          // one of the n - 1 other tracks
  return k >= last ? k + 1 : k;
}

// The quiet between two tracks, in seconds: uniform in [30, 90).
export function musicGapS(random, [lo, hi] = MUSIC_GAP_S) {
  return lo + Math.min(Math.max(0, random()), 0.999999) * (hi - lo);
}

// Which copy of a file to load. formats: extensions in order of preference (a bank's `formats`, e.g. ['ogg', 'm4a'];
// the copies sit beside each other with the same name). A file whose own format is not in `formats` (a WAV or FLAC
// take, which has no twins) is tried as listed. canPlay: the browser's canPlayType. Null: none plays here.
export function pickFile(file, formats, canPlay) {
  const m = /^(.*)\.([a-z0-9]+)$/i.exec(file);
  if (!m || typeof canPlay !== 'function') return file;
  const own = m[2].toLowerCase();
  const twins = formats && formats.some((f) => f.toLowerCase() === own);
  const list = twins ? formats : [own];
  for (const ext of list) {
    const type = MIME[ext.toLowerCase()] || 'audio/' + ext.toLowerCase();
    let ok = '';
    try { ok = canPlay(type); } catch (_) { ok = ''; }
    if (ok) return m[1] + '.' + ext;
  }
  return null;
}
