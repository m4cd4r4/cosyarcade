// Pebble Isle - the press house's rules (Stable Isle; the room is islands/press.js, the show pressgame.js). Pure: no DOM, tested.
// Two things are laid on a giant flower press, the cat jumps on it, and a sheet of patterned paper comes out. The first thing gives the
// big print and its colour, the second the small print and the paper's colour, so no pair is wrong and every order is a new paper.
// The child then chooses where it goes. It stays there, inside and out on the islands, until another sheet takes its place.
//   state.press = { bed: [things lying in the press], jumps: how far it is pressed, sheet: [big, small] in the paw or null,
//                   on: { sail | blanket | walls: [big, small] }, paid: the last day a sheet gave a heart }
import { TUNING } from './sim.js';

const P = (T) => (T || TUNING).PRESS;

export const bedFull = (state, T = TUNING) => state.press.bed.length >= P(T).BED;
// One thing on to the bed. The shelf never runs out. False: nothing changed.
export function lay(state, k, T = TUNING) {
  if (state.press.sheet || bedFull(state, T) || !P(T).THINGS.includes(k)) return false;
  state.press.bed.push(k);
  return true;
}
// The cat lands on the board. Returns null (nothing to press), or { left: jumps still to go, sheet: the paper, once it is done }.
export function squash(state, T = TUNING) {
  const S = state.press; if (!bedFull(state, T)) return null;
  S.jumps++;
  if (S.jumps < P(T).JUMPS) return { left: P(T).JUMPS - S.jumps, sheet: null };
  S.sheet = S.bed; S.bed = []; S.jumps = 0;
  return { left: 0, sheet: S.sheet };
}
// The sheet in the paw goes on the sail, the blanket or the walls. The first one of a day gives a heart. Returns { ok, sheet, hearts }.
export function hang(state, where, T = TUNING) {
  const S = state.press; if (!S.sheet || !P(T).PLACES.includes(where)) return { ok: false };
  const sheet = S.sheet, hearts = S.paid === state.day ? 0 : P(T).HEARTS;
  S.on[where] = sheet; S.sheet = null; S.paid = state.day; state.hearts += hearts;
  return { ok: true, sheet, hearts };
}

// What each thing leaves on the paper: the ink of its print, and the paper it dyes when it is the second.
export const INK = {
  tulip: { ink: '#d8436f', paper: '#fbdbe2' }, daisy: { ink: '#d98a12', paper: '#fff0bf' }, fern: { ink: '#2f7d4f', paper: '#d5ebcb' }, gumleaf: { ink: '#4b8f8c', paper: '#cfe9e6' },
  feather: { ink: '#3f6fcb', paper: '#d3e3fb' }, horseshoe: { ink: '#8a5a34', paper: '#ecd8bd' }, apple: { ink: '#cf3b2e', paper: '#fbd5c5' }, shell: { ink: '#8a5cb8', paper: '#e8daf6' },
};
// The same thing twice prints its own colour on its own paper: still easy to see, as an ink is always darker than any paper.
export const paperLook = ([a, b]) => ({ big: a, small: b, bigInk: INK[a].ink, smallInk: INK[b].ink, paper: INK[b].paper });
