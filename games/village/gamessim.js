// Pebble Isle - Games Isle's rules (phase 6; docs/village/PROJECT-PLAN.md, "Phase 6: design"). No DOM, no three.js,
// so node --test proves them. The island is islands/games.js; the boards on screen are pairsui.js (and the later games'
// own files); the wiring is gamesgame.js. Every number is TUNING.GAMES.
//
// Each game has a ladder of sizes (TUNING.GAMES.<GAME>.SIZES). The child's profile level says where on it they start and
// the furthest they go: young (kindy, pre-primary) or old (year 1, year 2). Every GROW_EVERY rounds finished, a step up.
// Nothing in any game can be failed: a wrong move turns back or hops back, and leaving costs nothing.
import { TUNING } from './sim.js';

const G = (T) => T.GAMES;
export const bandOf = (level, T = TUNING) => G(T).BAND[level] || G(T).BAND_DEFAULT;

// The size this child plays now: never under where their level starts, so a child who moves up a year starts there at least.
function rungOf(state, game, level, T) {
  const [from, to] = G(T).RUNGS[game][bandOf(level, T)];
  return Math.min(to, Math.max(from, state?.games?.size?.[game] ?? 0));
}
export const sizeOf = (state, game, level, T = TUNING) => G(T)[game.toUpperCase()].SIZES[rungOf(state, game, level, T)];

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ------------------------------------------------------------------ the rewards --
// A round finished: always a star (the World's level end, given by the caller) and a cheer. The first round of this
// game today also pays a heart (once a day, as the first ride of a day gives a rosette), so replaying one game cannot
// open every island. The first round ever of a game gives its sticker. Returns { hearts, stars, sticker }.
// Every GROW_EVERY rounds the game grows a step for this child, from the next round on.
export function roundDone(state, game, T = TUNING, level = undefined) {
  const g = state.games, firstEver = !(g.done[game] >= 1);
  g.done[game] = (g.done[game] || 0) + 1;
  if (g.done[game] % G(T).GROW_EVERY === 0) g.size[game] = Math.min(G(T).RUNGS[game][bandOf(level, T)][1], rungOf(state, game, level, T) + 1);
  let hearts = 0;
  if (g.day[game] !== state.day) { g.day[game] = state.day; hearts = G(T).HEARTS; state.hearts += hearts; }
  return { hearts, stars: 1, sticker: firstEver ? G(T).STICKERS[game] ?? null : null };
}

// ------------------------------------------------------------------ pairs --
// Cards face down in a grid. Turn two: the same stay up; different stay up until hideMiss (the board waits
// PAIRS.MISS_MS), or until the next card is turned, which turns them back first. The round ends when all are up.
export const pairsPreview = (level, T = TUNING) => G(T).PAIRS.PREVIEW_MS[bandOf(level, T)];

export class Pairs {
  // n cards (even), pictures picked at random from PAIRS.KINDS, two of each, shuffled. rng() is 0..1.
  constructor(n, rng = Math.random, T = TUNING) {
    const kinds = shuffle(G(T).PAIRS.KINDS.slice(), rng).slice(0, n / 2);
    this.cards = shuffle([...kinds, ...kinds], rng);
    this.matched = this.cards.map(() => false);
    this.open = [];                // face up, not matched: one card turned, or two that differ (a miss showing)
    this.cursor = 0;               // the card the keys and the pad point at
    this.turns = 0;                // pairs turned so far
  }
  get n() { return this.cards.length; }
  get done() { return this.matched.every(Boolean); }
  get missShowing() { return this.open.length === 2; }
  faceUp(i) { return this.matched[i] || this.open.includes(i); }
  // Turn card i. A miss still showing is turned back first. A card already up, or past the end: { ok: false },
  // nothing changes. Else { ok, first } for the first of two, { ok, match, pair, done } for the same, { ok, miss, pair }.
  pick(i) {
    if (this.done || !Number.isInteger(i) || i < 0 || i >= this.n) return { ok: false };
    if (this.open.length === 2) this.open = [];
    if (this.matched[i] || this.open.includes(i)) return { ok: false };
    this.open.push(i);
    if (this.open.length === 1) return { ok: true, first: true };
    this.turns++;
    const [a, b] = this.open;
    if (this.cards[a] === this.cards[b]) {
      this.matched[a] = this.matched[b] = true;
      this.open = [];
      return { ok: true, match: true, pair: [a, b], done: this.done };
    }
    return { ok: true, miss: true, pair: [a, b] };
  }
  hideMiss() { if (this.open.length === 2) this.open = []; }
  // The keys and the pad: along the row (wrapping through the whole grid), or a row up or down (wrapping in the column).
  move(d) { this.cursor = (this.cursor + d + this.n) % this.n; }
  moveRow(d, cols) {
    const rows = Math.ceil(this.n / cols), c = this.cursor % cols;
    let r = (Math.floor(this.cursor / cols) + d + rows) % rows;
    if (r * cols + c >= this.n) r = d > 0 ? 0 : rows - 2;
    this.cursor = r * cols + c;
  }
  pickHere() { return this.pick(this.cursor); }
}

// ------------------------------------------------------------------ sort the baskets --
// Things in a row, three baskets. Take a thing, then a basket: the right basket keeps it, a wrong one sends it back to
// the row (nothing lost). A colour round sorts by colour (each basket painted its colour), a shape round by shape (round,
// long, star; every thing a different colour, so colour is no help), a counting round fills each basket with as many as
// its dots (1, 2, 3; any thing fits until the basket is full). The size says which rounds follow one another on one board
// (together they are one round for the rewards) and whether a fourth basket stands there.

export class Sort {
  // kind: 'colour' | 'shape' | 'count'. rng() is 0..1.
  constructor(kind, rng = Math.random, T = TUNING, baskets = 3) {
    const S = G(T).SORT;
    this.kind = kind;
    if (kind === 'count') {
      const pic = S.COUNT_KINDS[Math.floor(rng() * S.COUNT_KINDS.length)];
      const counts = S.COUNTS.slice(0, baskets);
      this.baskets = counts.map((n) => ({ key: n, need: n, got: 0 }));
      this.things = Array.from({ length: counts.reduce((a, b) => a + b, 0) }, () => ({ key: null, pic }));
    } else {
      const keys = (kind === 'colour' ? Object.keys(S.COLOURS) : S.SHAPES).slice(0, baskets), each = S.EACH;
      this.baskets = keys.map((k) => ({ key: k, need: each, got: 0 }));
      this.things = [];
      for (const k of keys) {
        const pics = kind === 'colour' ? shuffle(S.COLOURS[k].slice(), rng) : [];
        for (let i = 0; i < each; i++) this.things.push({ key: k, pic: kind === 'colour' ? pics[i % pics.length] : k });
      }
      shuffle(this.things, rng);
      if (kind === 'shape') { const tints = shuffle(this.things.map((_, i) => i), rng); this.things.forEach((t, i) => { t.tint = tints[i]; }); }
    }
    this.where = this.things.map(() => -1);   // the basket each thing is in, or -1 (still in the row)
    this.held = -1;                           // the thing taken, waiting for a basket
    this.wrong = 0;                           // things sent back
  }
  get done() { return this.where.every((b) => b >= 0); }
  fits(t, b) { const k = this.baskets[b]; return this.kind === 'count' ? k.got < k.need : this.things[t].key === k.key; }
  // Take thing i from the row (a thing already held is put down first). In a basket already, or past the end: { ok: false }.
  take(i) {
    if (this.done || !Number.isInteger(i) || i < 0 || i >= this.things.length || this.where[i] >= 0) return { ok: false };
    this.held = i;
    return { ok: true };
  }
  // Put the held thing in basket b. Nothing held or no such basket: { ok: false }. The wrong basket (or a full one when
  // counting): { ok: false, wrong: true, thing }, and the thing goes back to the row. Else { ok, thing, basket, full, done }.
  drop(b) {
    if (this.held < 0 || !Number.isInteger(b) || b < 0 || b >= this.baskets.length) return { ok: false };
    const t = this.held;
    this.held = -1;
    if (!this.fits(t, b)) { this.wrong++; return { ok: false, wrong: true, thing: t }; }
    this.where[t] = b;
    const k = this.baskets[b];
    k.got++;
    return { ok: true, thing: t, basket: b, full: k.got >= k.need, done: this.done };
  }
}

// ------------------------------------------------------------------ pattern copy (pebbles in a row) --
// A row of coloured pebbles to copy, a row of empty dents under it, a tray with one pebble of each colour. Each pick from
// the tray goes to the next dent: the colour the row has there is kept, any other bounces back (nothing lost). The round
// ends when every dent is filled. No two pebbles side by side in the row are the same colour, so every step is a change
// a child can see.
export const patternColours = (size, T = TUNING) => G(T).PATTERN.KINDS.slice(0, size.colours);

export class Pattern {
  // len pebbles from `colours` (ids, e.g. ['red', 'blue', 'yellow']). rng() is 0..1.
  constructor(len, colours, rng = Math.random) {
    this.colours = colours.slice();          // the tray, in this order
    this.model = [];
    for (let i = 0; i < len; i++) {
      const can = this.colours.filter((c) => c !== this.model[i - 1]);
      this.model.push(can[Math.floor(rng() * can.length) % can.length]);
    }
    this.filled = 0;                         // dents filled so far, from the left
    this.cursor = 0;                         // the tray pebble the keys and the pad point at
    this.wrong = 0;                          // pebbles bounced back
  }
  get len() { return this.model.length; }
  get done() { return this.filled >= this.model.length; }
  get next() { return this.done ? null : this.model[this.filled]; }   // the colour the next dent wants
  // Put tray pebble c in the next dent. Done already or no such pebble: { ok: false }. The wrong colour:
  // { ok: false, wrong: true, colour: c }. Else { ok, dent, done }.
  place(c) {
    if (this.done || !Number.isInteger(c) || c < 0 || c >= this.colours.length) return { ok: false };
    if (this.colours[c] !== this.model[this.filled]) { this.wrong++; return { ok: false, wrong: true, colour: c }; }
    this.filled++;
    return { ok: true, dent: this.filled - 1, done: this.done };
  }
  move(d) { const n = this.colours.length; this.cursor = (this.cursor + d + n) % n; }
  placeHere() { return this.place(this.cursor); }
}

// ------------------------------------------------------------------ fishing (VILLAGE-PLAN's rule) --
// On the pier: a cast puts the float in the water; a fish's shadow swims to it (FISH.WAIT_MS, picked each cast); the
// float dips and a pull within the bite window (by level) lands the fish. The window running out: the fish swims off
// (a miss, nothing lost) and the next one sets out after FISH.AGAIN_MS, the float still in the water. A fish landed is
// held up and let go; then the next cast. The size says how many fish are a round. A pull at any other time does nothing.
//   idle --cast--> wait --(timer)--> bite --pull--> landed --letGo--> idle (or done after the last fish)
//                                     bite --(timer)--> gone --(timer)--> wait

export class Fishing {
  // win: the bite window in ms; round: how many fish. rng() is 0..1.
  constructor({ win, round }, rng = Math.random, T = TUNING) {
    this.F = G(T).FISH; this.win = win; this.need = round; this.rng = rng;
    this.phase = 'idle';
    this.timer = 0;              // ms left in this phase (wait, bite, gone)
    this.caught = 0;
    this.misses = 0;
    this.kind = null;            // the fish just landed
  }
  get done() { return this.phase === 'done'; }
  waitMs() { const [a, b] = this.F.WAIT_MS; return Math.round(a + (b - a) * this.rng()); }
  // Cast: only with the line in (idle). { ok, wait } or { ok: false }.
  cast() {
    if (this.phase !== 'idle') return { ok: false };
    this.phase = 'wait'; this.timer = this.waitMs();
    return { ok: true, wait: this.timer };
  }
  // Time passing. Returns what happened this step: 'bite' (the float dips), 'missed' (the window ran out, the fish
  // swims off), 'again' (the next fish sets out), or null.
  step(dtMs) {
    if (!['wait', 'bite', 'gone'].includes(this.phase)) return null;
    this.timer -= dtMs;
    if (this.timer > 0) return null;
    if (this.phase === 'wait') { this.phase = 'bite'; this.timer = this.win; return 'bite'; }
    if (this.phase === 'bite') { this.phase = 'gone'; this.timer = this.F.AGAIN_MS; this.misses++; return 'missed'; }
    this.phase = 'wait'; this.timer = this.waitMs();
    return 'again';
  }
  // Pull: during a bite lands the fish ({ ok, caught, kind, done }); at any other time nothing changes ({ ok: false }).
  pull() {
    if (this.phase !== 'bite') return { ok: false };
    this.caught++;
    this.kind = this.F.KINDS[Math.floor(this.rng() * this.F.KINDS.length) % this.F.KINDS.length];
    this.phase = 'landed'; this.timer = 0;
    return { ok: true, caught: this.caught, kind: this.kind, done: this.caught >= this.need };
  }
  // The fish held up is let go: the line comes in for the next cast, or the round is done. { ok, done } or { ok: false }.
  letGo() {
    if (this.phase !== 'landed') return { ok: false };
    this.phase = this.caught >= this.need ? 'done' : 'idle';
    return { ok: true, done: this.done };
  }
}

// The rounds on one board: a Sort for each kind in size.rounds, in order. next() deals the following round once
// this one is done; finished once the last is done.
export class SortGame {
  constructor({ rounds, baskets }, rng = Math.random, T = TUNING) {
    this.kinds = rounds.slice(); this.baskets = baskets; this.rng = rng; this.T = T;
    this.round = 0;
    this.sort = new Sort(this.kinds[0], rng, T, baskets);
  }
  get last() { return this.round >= this.kinds.length - 1; }
  get finished() { return this.last && this.sort.done; }
  next() {
    if (!this.sort.done || this.last) return false;
    this.round++;
    this.sort = new Sort(this.kinds[this.round], this.rng, this.T, this.baskets);
    return true;
  }
}
