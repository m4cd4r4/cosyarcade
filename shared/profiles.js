// Profile store for Cosy Arcade: one record per child, kept in localStorage on this device only
// (no network, no accounts). A parent creates the players in the first-run setup (setup.js); the
// "who's playing?" screen sets the current child; games then read and write that child's stars,
// stickers and per-game progress through this module. No child's name lives in the code.
//
// Every function takes an optional `storage` (anything with getItem/setItem) so tests can pass a
// stand-in; pages use window.localStorage.

import { normalise, catFor } from './cats.js';
import { cleanDraft, MAX_PLAYERS } from './setup.js';

export const KEY = 'ltw.profiles'; // storage keys keep their old prefix: renaming would orphan saves
export const VERSION = 4;
export { MAX_PLAYERS };

// A profile: { id, name, age, colour, level, character, characterName?, stars, stickers, games }.
// level: the curriculum year the lessons start at (WA / Australian Curriculum v9).
// character: a playable cast id (shared/cats.js); characterName: a display-only rename of it.
const blank = (p) => ({ ...p, stars: 0, stickers: [], games: {} });

export function freshStore() {
  return { version: VERSION, current: null, profiles: {} };
}

const defaultStorage = () => {
  try { return window.localStorage; } catch (_) { return null; }
};

// Reads the store; a missing, unreadable or wrong-shaped value gives a fresh store (never throws).
// Migration: a version 1 save (seeded children, `cat` field) loads as is. Every profile keeps its
// id, stars, stickers, game progress and level, and `cat` is read as `character`; the play clock
// is keyed by the same ids and is untouched. Nothing is added back, so a fresh store is empty.
// Version 3: the game settings moved to the grown-ups' panel (shared/settings.js). Speeds were already kept per
// child and stay where they are; Chess "Two players" was on every child's screen, so a player saved before
// version 3 keeps it on (a player added later starts with it off).
// Version 4: levels lock for a new player (Sky Hop, Chess, Pebble Isle's islands) until they earn them, or a grown-up
// turns on "Open every level". Every player saved before version 4 gets it on, so nothing they reached locks.
export function load(storage = defaultStorage()) {
  let raw = null;
  try { raw = storage && storage.getItem(KEY); } catch (_) { raw = null; }
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch (_) { data = null; }
  if (!data || typeof data !== 'object' || typeof data.profiles !== 'object' || !data.profiles) return freshStore();
  const store = { version: VERSION, current: null, profiles: {} };
  for (const [id, p] of Object.entries(data.profiles)) {
    if (!p || typeof p !== 'object') continue;
    store.profiles[id] = {
      // A colour goes into style attributes, so only a plain hex colour is accepted.
      ...blank({ id, name: String(p.name || id), age: Number(p.age) || 0, colour: /^#[0-9a-fA-F]{6}$/.test(p.colour) ? p.colour : '#888888', level: String(p.level || '') }),
      stars: Math.max(0, Math.floor(Number(p.stars) || 0)),
      stickers: Array.isArray(p.stickers) ? p.stickers.filter((s) => typeof s === 'string') : [],
      games: p.games && typeof p.games === 'object' ? p.games : {},
    };
    const ch = normalise(p.character) || normalise(p.cat); // `cat` = version 1 field
    const q = store.profiles[id];
    if (ch) q.character = ch;
    else { q.character = catFor({}); q.characterFromDefault = true; } // frozen now; a private pack default may replace it once
    if (ch && p.characterFromDefault === true) q.characterFromDefault = true;
    if (typeof p.characterName === 'string' && p.characterName.trim()) q.characterName = p.characterName.trim();
    if (!(data.version >= 3) && typeof (q.games.chess || {}).two !== 'boolean') q.games.chess = { ...(q.games.chess || {}), two: true };
    if (!(data.version >= 4) && typeof (q.games.levels || {}).openAll !== 'boolean') q.games.levels = { ...(q.games.levels || {}), openAll: true };
  }
  store.current = store.profiles[data.current] ? data.current : null;
  if (data.version !== VERSION) save(store, storage); // migrate once: the effective hero is written down
  return store;
}

// The private voice pack's `characterDefaults` ({profileId: castId}) stands in for the old per-child
// defaults. It applies once, and only to a migrated profile that never chose a character (flagged
// `characterFromDefault`); a profile that chose, or was set up in v2, is untouched.
export function applyCharacterDefaults(map, storage) {
  if (!map || typeof map !== 'object') return 0;
  let n = 0;
  update((s) => {
    for (const [id, c] of Object.entries(map)) {
      const p = s.profiles[id], ch = normalise(c);
      if (p && ch && p.characterFromDefault === true) { p.character = ch; delete p.characterFromDefault; n++; }
    }
  }, storage);
  return n;
}

export function save(store, storage = defaultStorage()) {
  try { storage && storage.setItem(KEY, JSON.stringify(store)); return true; } catch (_) { return false; }
}

// Read-modify-write in one step, so two callers never overwrite each other's change.
export function update(fn, storage = defaultStorage()) {
  const store = load(storage);
  fn(store);
  save(store, storage);
  return store;
}

export const list = (storage) => Object.values(load(storage).profiles);
export function current(storage) {
  const s = load(storage);
  return s.current ? s.profiles[s.current] : null;
}
export function setCurrent(id, storage) {
  return update((s) => { s.current = id && s.profiles[id] ? id : null; }, storage).current;
}

// Changes to the current child; each is a no-op returning null when nobody is picked.
function onCurrent(fn, storage) {
  let out = null;
  update((s) => { const p = s.current && s.profiles[s.current]; if (p) out = fn(p); }, storage);
  return out;
}
export const addStars = (n, storage) => onCurrent((p) => (p.stars += Math.max(0, Math.floor(n))), storage);
export const addSticker = (sticker, storage) => onCurrent((p) => {
  if (!p.stickers.includes(sticker)) p.stickers.push(sticker);
  return p.stickers.length;
}, storage);
export function gameData(game, storage) {
  const p = current(storage);
  return p ? { ...(p.games[game] || {}) } : null;
}
// The character this child plays as (a playable cast id); shared/cats.js picks the first playable
// one when unset. Unknown ids are ignored.
export const setCharacter = (id, storage) => onCurrent((p) => {
  const c = normalise(id);
  if (c) delete p.characterFromDefault;
  if (c && c !== p.character) { p.character = c; delete p.characterName; } // a rename belongs to the character it was made for
  return p.character;
}, storage);
export const setCat = setCharacter; // the games' existing name for it
export const setGameData = (game, patch, storage) => onCurrent((p) => (p.games[game] = { ...(p.games[game] || {}), ...patch }), storage);
// The same for any child by id: the grown-ups' panel sets each child's game settings (shared/settings.js).
export function setGameDataFor(id, game, patch, storage) {
  let out = null;
  update((s) => { const p = s.profiles[id]; if (p) out = p.games[game] = { ...(p.games[game] || {}), ...patch }; }, storage);
  return out;
}

// ---------------------------------------------------------------- parent setup
// A draft is what the setup form holds: { name, level, colour, character, characterName }; see
// cleanDraft in shared/setup.js for the rules. Each function returns the profile, or null when it
// could not do it (full, unknown id, bad draft).
const nextId = (profiles) => { let n = 1; while (profiles['p' + n]) n++; return 'p' + n; };

export function addProfile(draft, storage) {
  const d = cleanDraft(draft);
  let out = null;
  update((s) => {
    if (!d || Object.keys(s.profiles).length >= MAX_PLAYERS) return;
    const id = nextId(s.profiles);
    out = s.profiles[id] = { ...blank({ id, ...d.profile }), ...d.character };
  }, storage);
  return out;
}
// Changes the fields of the form only; stars, stickers and game progress are kept.
export function updateProfile(id, draft, storage) {
  const d = cleanDraft(draft);
  let out = null;
  update((s) => {
    const p = s.profiles[id];
    if (!p || !d) return;
    const keepAge = p.level === d.profile.level ? p.age : d.profile.age; // a migrated player's own age stays while the band does
    Object.assign(p, d.profile, { age: keepAge });
    delete p.characterName;
    delete p.characterFromDefault; // the parent has now chosen
    Object.assign(p, d.character);
    out = p;
  }, storage);
  return out;
}
export function removeProfile(id, storage) {
  let ok = false;
  update((s) => {
    if (!s.profiles[id]) return;
    delete s.profiles[id];
    if (s.current === id) s.current = null;
    ok = true;
  }, storage);
  return ok;
}
// The draft that edits this profile.
export const draftOf = (p) => ({ name: p.name, level: p.level, colour: p.colour, character: catFor(p), characterName: p.characterName || '' });
