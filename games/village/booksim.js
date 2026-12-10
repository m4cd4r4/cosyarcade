// Pebble Isle - the picture book's rules (phase 8; docs/village/PROJECT-PLAN.md "Phase 8"). Pure: no DOM, no three.js, so
// node --test proves it (tests/village-book.test.mjs). The show is bookgame.js; the numbers are sim.js TUNING.BOOK; the save's
// shape (book, bookOpened, bookPaid) and its back-fill are sim.js newBook and migrate.
//   - Bugs sit on perches (each island file's `perches: [{ x, z, prop }]`); each kind sits on its own props (TUNING.BOOK.BUGS).
//   - Which are out: a seeded draw from the game day and the island, kinds not yet in the book first. At most OUT_MAX on an
//     island and never so many that a bug out has no free perch it can use, so a miss always has somewhere to hop to.
//   - One button: Action near a bug swings the net. Within the net's reach (by level) it is caught: recorded, and the first of
//     each kind ever pays a heart; the very first bug also gives a sticker. Further out it is a miss: the bug hops to the
//     nearest free perch it can use, on the same island. Nothing is ever lost.
//   - Bugs are never saved: a caught one comes back on a free perch a little later (RESPAWN_MS, the game's own timer).
import { TUNING, TALLY, bump, bookIds } from './sim.js';
import { rngOf } from './todaysim.js';

const B = (T) => T.BOOK;
// The kinds of bug on an island, in the catalogue's order.
export const bugsOf = (island, T = TUNING) => Object.keys(B(T).BUGS).filter((k) => B(T).BUGS[k].island === island);
// The perches (their index in the island's list) a kind can sit on.
const usable = (kind, perches, T = TUNING) => perches.map((p, i) => (B(T).BUGS[kind].on.includes(p.prop) ? i : -1)).filter((i) => i >= 0);
// Most bugs out on an island at once: OUT_MAX, and one fewer than its perches.
const capOf = (perches, T = TUNING) => Math.max(0, Math.min(B(T).OUT_MAX, perches.length - 1));
// The free perches a kind can use (out: [{ k, at }], the bugs out now).
export const freeFor = (kind, out, perches, T = TUNING) => usable(kind, perches, T).filter((i) => !out.some((b) => b.at === i));
// Every bug out has a free perch it can use (so a miss can always hop).
export const roomy = (out, perches, T = TUNING) => out.every((b) => freeFor(b.k, out, perches, T).length > 0);

// The net's reach, where the hand shows the net, and how far a bug wanders round its perch, by the child's level.
export const netReach = (level, T = TUNING) => B(T).NET_REACH_BY_LEVEL[level] ?? B(T).NET_REACH_DEFAULT;
export const noticeReach = (level, T = TUNING) => netReach(level, T) + B(T).NOTICE;
export const wanderOf = (level, T = TUNING) => B(T).WANDER_BY_LEVEL[level] ?? B(T).WANDER_DEFAULT;

const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// The bugs out on `island` today: [{ k, at: perch index }]. Seeded from the game day and the island (the same all day on every
// load, a new mix after a sleep). Kinds not yet in the book come first; then one of each kind in turn until the island's cap, each
// on a random free perch it can use, never leaving a bug out with no free perch.
export function drawBugs(state, island, perches, T = TUNING) {
  const rnd = rngOf(`${state.day}|bugs|${island}`), found = (state.book && state.book.bugs) || {};
  const kinds = bugsOf(island, T).filter((k) => usable(k, perches, T).length >= 2);   // a kind with one perch could not hop
  const order = [...shuffle(kinds.filter((k) => !found[k]), rnd), ...shuffle(kinds.filter((k) => found[k]), rnd)];
  const cap = capOf(perches, T), out = [];
  for (let more = true; more && out.length < cap; ) {
    more = false;
    for (const k of order) {
      if (out.length >= cap) break;
      const at = shuffle(freeFor(k, out, perches, T), rnd).find((i) => roomy([...out, { k, at: i }], perches, T));
      if (at === undefined) continue;
      out.push({ k, at }); more = true;
    }
  }
  return out;
}

// A miss: bug `i` hops to the free perch it can use nearest its own (a short chase for a small child). Returns the new perch
// index (the bug's `at` is changed), or null when there is none (never, while the draw's rule holds).
export function hop(out, i, perches, T = TUNING) {
  const b = out[i], from = perches[b.at];
  const free = freeFor(b.k, out, perches, T).sort((x, y) => Math.hypot(perches[x].x - from.x, perches[x].z - from.z) - Math.hypot(perches[y].x - from.x, perches[y].z - from.z));
  if (!free.length) return null;
  b.at = free[0];
  return b.at;
}

// A caught bug comes back: kind `k` on a random free perch it can use, keeping every bug out roomy. Returns the bug or null.
export function respawn(out, k, perches, T = TUNING, rnd = Math.random) {
  const at = shuffle(freeFor(k, out, perches, T), rnd).find((i) => roomy([...out, { k, at: i }], perches, T));
  if (at === undefined) return null;
  const b = { k, at };
  out.push(b);
  return b;
}

// Something found for the book: its count goes up. The first of a bug or a fish ever pays HEARTS (the Garden and Friends pages pay
// nothing: they come with actions that already pay). Returns { n, first, hearts }.
export function record(state, page, id, T = TUNING) {
  const pg = state.book[page], n = (pg[id] || 0) + 1, first = n === 1;
  pg[id] = page === 'friends' ? 1 : n;
  const hearts = first && (page === 'bugs' || page === 'fish') ? B(T).HEARTS : 0;
  state.hearts += hearts;
  return { n: pg[id], first, hearts };
}

// The Garden and Friends pages (slice 3) fill themselves from things the child already does, paying nothing (record's rule).
// The game calls these after the real action, never inside the rules that may run on a copy (todaysim jobPossible runs arrive):
//   findGarden: a crop picked from a bed or a fruit picked up off the grass (each pick counts). Returns record's result, or null
//     for anything that is not one of the garden's crops or fruit.
//   findFriends: the horse once its coat is chosen (met); each critter that has moved in, once the cat is in the village to
//     meet it (after the island's arrival, and after a hand-over that moves one in). Returns the ids met just now.
export function findGarden(state, k, T = TUNING) {
  return bookIds('garden', T).includes(k) ? record(state, 'garden', k, T) : null;
}
export function findFriends(state, island, T = TUNING) {
  const met = [], F = state.book.friends;
  if (state.horse && state.horse.coat && !F.horse) met.push('horse');
  if (island === 'village') for (const id of bookIds('friends', T)) if (id !== 'horse' && state.village.residents[id] && !F[id]) met.push(id);
  for (const id of met) record(state, 'friends', id, T);
  return met;
}

// A whole page (slice 4): every entry on it found at least once. The Fish page counts against the kinds there are now (FISH.KINDS).
// Its star and sticker are paid once per page ever (bookPaid, saved): the game asks after each find on that page, and for every
// page at the book's first open (a page already full from the back-fill pays then).
export const PAGE_STICKERS = { bugs: 'book-bugs', fish: 'book-fish', garden: 'book-garden', friends: 'book-friends' };
export const pageFull = (state, page, T = TUNING) => bookIds(page, T).every((id) => (state.book[page][id] || 0) > 0);
// Pay the pages of `pages` that are full and not yet paid. Returns [{ page, sticker, stars }] (the game gives them to the child).
export function payPages(state, pages, T = TUNING) {
  const paid = [];
  for (const page of pages) {
    if (state.bookPaid.includes(page) || !pageFull(state, page, T)) continue;
    state.bookPaid.push(page);
    paid.push({ page, sticker: PAGE_STICKERS[page], stars: B(T).PAGE_STARS });
  }
  return paid;
}
// The book opened: the first open is saved (and said); every open pays any full page not yet paid (a back-filled one included).
// Returns { first, paid } (paid as payPages).
export function openBook(state, T = TUNING) {
  const first = !state.bookOpened;
  state.bookOpened = true;
  return { first, paid: payPages(state, B(T).PAGES, T) };
}
// How much of the book is found, for the grown-ups' pause list: { found, of } entries across every page.
export function bookTotals(state, T = TUNING) {
  let found = 0, of = 0;
  for (const page of B(T).PAGES) for (const id of bookIds(page, T)) { of++; if ((state.book[page][id] || 0) > 0) found++; }
  return { found, of };
}

// The net swung at bug `i` of `out`, `d` from the cat. Within the net's reach: caught (taken off its perch; the game brings it back
// later with respawn), recorded, the tally's bug-<island> counted; the first bug ever also names its sticker. Further out: a miss,
// the bug hops. Returns { caught, k, n, first, hearts, sticker } or { caught: false, k, to }.
export function swing(state, out, i, d, level, perches, island, T = TUNING) {
  const b = out[i];
  if (d > netReach(level, T)) return { caught: false, k: b.k, to: hop(out, i, perches, T) };
  const firstBug = Object.keys(state.book.bugs).length === 0;
  out.splice(i, 1);
  const r = record(state, 'bugs', b.k, T);
  if (TALLY.includes('bug-' + island)) bump(state, 'bug-' + island);   // today's bug jobs count Home and Stable catches (slice 4)
  return { caught: true, k: b.k, ...r, sticker: firstBug ? B(T).FIRST_BUG : null };
}
