// Parent setup rules for Cosy Arcade: pure logic, no DOM, so node --test can prove it.
// The setup screen (setup.js at the site root) draws the form; this file decides what a valid
// player is. Nothing here names a child: names are typed by a parent and stay in this browser.

import { CATS, PLAYABLE_IDS, normalise } from './cats.js';

export const NAME_MAX = 12;
export const MAX_PLAYERS = 4;
export const DAILY_STEP_MIN = 5;
export const COLOURS = ['#ff5fa2', '#ff4d4d', '#ff8c1a', '#ffd400', '#2fbf71', '#14b8a6', '#2f9bff', '#8b5cf6'];

// Age bands set the lesson level (WA / Australian Curriculum v9). `age` is the band's typical age. A parent sees the
// age only; the ids keep their school-year names, so saved players need no change.
export const LEVELS = [
  { id: 'kindy', label: 'Age 4', age: 4 },
  { id: 'pre-primary', label: 'Age 5', age: 5 },
  { id: 'year-1', label: 'Age 6', age: 6 },
  { id: 'year-2', label: 'Age 7', age: 7 },
];
export const levelOf = (id) => LEVELS.find((l) => l.id === id) || null;

export const cleanName = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

// A blank form for player number n (1-based): a default name so a gamepad-only parent can finish.
export function blankDraft(n = 1, taken = []) {
  const used = new Set(taken.map((c) => c));
  const free = COLOURS.find((c) => !used.has(c)) || COLOURS[(n - 1) % COLOURS.length];
  return {
    name: 'Player ' + n,
    level: 'year-1',
    colour: free,
    character: PLAYABLE_IDS[(n - 1) % PLAYABLE_IDS.length],
    characterName: '',
  };
}

// The welcome screen's Start (home-polish, 2026-12-07; "Skip" before it): one player with the blank form's defaults
// (Player 1, age 6) and the play clock off, its minutes at dailyMin for when a parent turns it on.
export function quickStart(dailyMin) {
  return { drafts: [blankDraft(1)], dailies: [dailyMin], ons: [false] };
}

// Where setup lands the child once n players exist (home-rulings, 2026-12-07, "Go straight to Games"): the welcome
// screen's Start (quick) opens the Games page with its one player picked, so the child presses Start once, not again on
// the home poster; the forms land one player on the home screen and more on "who's playing?".
export function landing(n, quick) {
  if (n !== 1) return 'who';
  return quick ? 'games' : 'hub';
}

// Validates a form. Returns null when the name is empty, else
// { profile: { name, age, colour, level }, character: { character, characterName? } }.
export function cleanDraft(d) {
  if (!d || typeof d !== 'object') return null;
  const name = cleanName(d.name);
  if (!name) return null;
  const level = levelOf(d.level) || levelOf('year-1');
  const colour = COLOURS.includes(d.colour) ? d.colour : COLOURS[0];
  const character = PLAYABLE_IDS.includes(normalise(d.character)) ? normalise(d.character) : PLAYABLE_IDS[0];
  const characterName = cleanName(d.characterName);
  const out = { character };
  if (characterName && characterName.toLowerCase() !== CATS[character].name.toLowerCase()) out.characterName = characterName;
  return { profile: { name, age: level.age, colour, level: level.id }, character: out };
}
