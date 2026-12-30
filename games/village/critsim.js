// Pebble Isle - Critter Village's residents and their picture requests (phase 5): pure rules, no DOM, no three.js.
// The island is islands/village.js; the show is villagegame.js. Plan: docs/village/PROJECT-PLAN.md, "Phase 5: design".
//
// state.village.residents = { castId: { friend, req: { k, n, got } | null, doneDay, wish } }
//   friend: friendship points, one per errand, up to FRIEND_MAX (only ever go up)
//   req: the request open now: n of thing k, got of them handed in so far (a half-filled request waits for ever)
//   doneDay: the day the last errand was finished (0 = never): the next request comes after a sleep
//   wish: where in its wish list the next request starts looking
//   asked: how many requests it has made (left out while 0): every second one is an odd wish, k = 'is-red', 'is-round' ... (TUNING.VILLAGE.ODD):
//     anything on that list is right. kept: the last KEEP things it was given for those (left out while empty), shown by its hut
// state.village.bag = [furnitureId]: the pieces bought at the swap stall, each once (slice 2; placed in the house in slice 4)
// Requests only ask for what the child can make: a fruit (the trees always give), or a crop the child has (basket or
// pocket) or is growing in a bed right now. Handing over takes from the basket first, then the pocket (the cooking rule).
import { TUNING, FRUITS, DECOR_SQUARES, bump } from './sim.js';
import { roomOpen } from './housesim.js';

const V = (T) => T.VILLAGE;

// The cat arrives on Critter Village: the first resident moves in on the first visit, and every resident without a
// request (and none finished today) gets its next one. `level` = the child's profile level (the request's size).
export function arrive(state, level, T = TUNING) {
  const R = state.village.residents;
  if (!Object.keys(R).length) R[V(T).RESIDENTS[0]] = { friend: 0, req: null, doneDay: 0, wish: 0 };
  moveIn(state, level, T);                             // a friend with nobody after it yet (a save from mid-way): the next one comes now
  for (const id of Object.keys(R)) nextRequest(state, id, level, T);
  return state;
}

// Friendship (slice 3): each critter moves in after MOVE_IN errands for the one before it, in RESIDENTS order.
// Moves in everyone due, each with its first request at once. Returns the ids that moved in ([] = nobody).
export function moveIn(state, level, T = TUNING) {
  const R = state.village.residents, order = V(T).RESIDENTS, moved = [];
  for (let i = 1; i < order.length; i++) {
    const id = order[i], before = R[order[i - 1]];
    if (R[id] || !before || before.friend < V(T).MOVE_IN) continue;
    R[id] = { friend: 0, req: null, doneDay: 0, wish: 0 };
    nextRequest(state, id, level, T);
    moved.push(id);
  }
  return moved;
}
export const isFull = (state, id, T = TUNING) => (state.village.residents[id]?.friend ?? 0) >= V(T).FRIEND_MAX;

export const residentsIn = (state) => Object.keys(state.village.residents);
export const requestOf = (state, id) => state.village.residents[id]?.req ?? null;

// How many of thing k the child has: the basket and the pocket together.
// An odd wish counts everything that fits it.
const O = TUNING.VILLAGE.ODD;
export const isOdd = (k) => !!O[k];
const holds = (state, k) => (state.basket[k] || 0) + state.pocket.filter((s) => s.k === k).reduce((n, s) => n + s.n, 0);
export const have = (state, k) => (O[k] ? O[k].reduce((n, x) => n + holds(state, x), 0) : holds(state, k));
const growing = (state, k) => Object.values(state.garden).some((sq) => sq && sq !== 'empty' && sq.crop === k);
export const canMake = (state, k) => (O[k] ? O[k].some((x) => canMake(state, x)) : FRUITS.includes(k) || have(state, k) > 0 || growing(state, k));

// The resident's next request, if it has none open and has not finished one today. Returns the request or null.
export function nextRequest(state, id, level, T = TUNING) {
  const r = state.village.residents[id];
  if (!r) return null;
  if (r.req) return r.req;
  if (r.doneDay >= state.day) return null;
  const wishes = V(T).WISHES[id] || [], [least, most] = V(T).REQ_BY_LEVEL[level] || V(T).REQ_DEFAULT, asked = r.asked || 0;
  if (asked % 2 === 1) {                               // every second request is an odd wish: "something round"
    const odd = (V(T).ODD_WISHES[id] || []).filter((k) => canMake(state, k));
    if (odd.length) { r.asked = asked + 1; r.req = { k: odd[((asked - 1) / 2) % odd.length], n: least + (r.friend % (most - least + 1)), got: 0 }; return r.req; }
  }
  for (let i = 0; i < wishes.length; i++) {
    const at = (r.wish + i) % wishes.length, k = wishes[at];
    if (!canMake(state, k)) continue;
    r.req = { k, n: least + (r.friend % (most - least + 1)), got: 0 };
    r.asked = asked + 1;
    r.wish = (at + 1) % wishes.length;
    if (V(T).TWO_KINDS.includes(level) && asked % 4 === 2) {        // year 1-2, every second plain request: one of a second thing too
      for (let j = 1; j < wishes.length; j++) {
        const k2 = wishes[(at + j) % wishes.length];
        if (k2 !== k && canMake(state, k2)) { r.req.and = { k: k2, n: 1, got: 0 }; break; }
      }
    }
    return r.req;
  }
  return null;
}

// Take one of thing k: from the basket first, then the pocket. For an odd wish, one of what the child has most of. Returns what was taken.
export function take(state, k) {
  if (O[k]) k = O[k].reduce((a, b) => (holds(state, b) > holds(state, a) ? b : a));
  if (state.basket[k]) { if (--state.basket[k] === 0) delete state.basket[k]; return k; }
  const i = state.pocket.findIndex((s) => s.k === k);
  if (--state.pocket[i].n === 0) state.pocket.splice(i, 1);
  return k;
}

// A request's parts: the thing it asks for, and (year 1-2, slice 4) a second thing. The bubble shows them in a row:
// the first part's pictures, then the second's, so slot i of the row is part 0's i-th, then part 1's.
export const partsOf = (req) => (req ? (req.and ? [req, req.and] : [req]) : []);
export const isFilled = (req) => partsOf(req).every((p) => p.got >= p.n);

// Action at a resident: hand over as many of its request's things as the child has. Nothing to give (or no
// request): { ok: false }, nothing changes. Otherwise { ok, gave, slots, done, hearts, sticker, movedIn }: slots = the
// bubble's pictures filled now; done = the last one is in, the errand is finished (a heart, a friendship point, no new
// request until after a sleep). The errand that fills the meter gives the critter's sticker (once); the MOVE_INth brings the
// next critter (`level` sizes its first request).
export function handOver(state, id, T = TUNING, level = null) {
  const r = state.village.residents[id], req = r?.req;
  if (!req) return { ok: false };
  const parts = partsOf(req), give = parts.map((p) => Math.min(p.n - p.got, have(state, p.k)));
  const gave = give.reduce((a, b) => a + b, 0);
  if (gave <= 0) return { ok: false };
  const slots = [], kinds = [];                        // kinds[i]: the very thing that filled picture slots[i]
  let base = 0;
  parts.forEach((p, i) => {
    for (let j = 0; j < give[i]; j++) { const k = take(state, p.k); kinds.push(k); slots.push(base + p.got + j); if (O[p.k]) r.kept = [...(r.kept || []), k].slice(-V(T).KEEP); }
    p.got += give[i]; base += p.n;
  });
  if (!isFilled(req)) return { ok: true, gave, slots, kinds, done: false, hearts: 0, sticker: null, movedIn: [] };
  r.req = null; r.doneDay = state.day;
  bump(state, 'help');
  const was = r.friend;
  r.friend = Math.min(V(T).FRIEND_MAX, r.friend + 1);
  state.hearts += V(T).HEARTS;
  const filled = was < V(T).FRIEND_MAX && r.friend >= V(T).FRIEND_MAX;
  return { ok: true, gave, slots, kinds, done: true, hearts: V(T).HEARTS, sticker: filled ? V(T).STICKERS[id] ?? null : null, movedIn: moveIn(state, level, T) };
}

// ------------------------------------------------------------------ the swap stall (slice 2) --
// Furniture for things: each piece's price is a few things (pictures to count), by the child's level; hearts are
// thresholds and never spent. Paid from the basket first, then the pocket. Each piece can be bought once.
export const priceOf = (id, level, T = TUNING) => V(T).PRICES[V(T).PRICE_BAND[level] || V(T).PRICE_DEFAULT][id];
export const owns = (state, id) => state.village.bag.includes(id);
export const canPay = (state, id, level, T = TUNING) => Object.entries(priceOf(id, level, T)).every(([k, n]) => have(state, k) >= n);
export const canBuy = (state, id, level, T = TUNING) => !owns(state, id) && canPay(state, id, level, T);
// Buy a piece: { ok: false, why: 'owned' | 'short' } changes nothing; { ok: true, paid } took the things and bagged it.
export function buy(state, id, level, T = TUNING) {
  if (owns(state, id)) return { ok: false, why: 'owned' };
  if (!canPay(state, id, level, T)) return { ok: false, why: 'short' };
  const paid = Object.entries(priceOf(id, level, T)).map(([k, n]) => { for (let i = 0; i < n; i++) take(state, k); return { k, n }; });
  state.village.bag.push(id);
  bump(state, 'buy');
  return { ok: true, paid };
}

// ------------------------------------------------------------------ decorating (slice 4) --
// The pieces in the bag go on floor squares in the house (sim.js DECOR_SQUARES: the bedroom and the kitchen downstairs,
// the living room upstairs once it is open). Each piece on one square at most, each square one piece; `a` = quarter-turns
// from facing the room. A piece placed for the first time ever pays PLACE_HEARTS (the show adds the World's star).
export const squareOf = (sq) => DECOR_SQUARES.find((q) => q.id === sq) || null;
export const squareOpen = (state, sq, T = TUNING) => { const q = squareOf(sq); return !!q && (q.room !== 'living' || roomOpen(state, 'living', T)); };
export const squaresOn = (state, floor, T = TUNING) => DECOR_SQUARES.filter((q) => q.f === floor && squareOpen(state, q.id, T));
export const pieceOn = (state, sq) => state.village.placed.find((p) => p.sq === sq) || null;
export const isPlaced = (state, id) => state.village.placed.some((p) => p.id === id);
export const inChest = (state) => state.village.bag.filter((id) => !isPlaced(state, id));   // bought and not standing anywhere
// Put piece `id` (from the chest) on square `sq`: { ok: false, why: 'notOwned' | 'placed' | 'closed' | 'taken' } changes
// nothing; { ok: true, first, hearts } stood it there, facing the room.
export function place(state, id, sq, T = TUNING) {
  const V = state.village;
  if (!V.bag.includes(id)) return { ok: false, why: 'notOwned' };
  if (isPlaced(state, id)) return { ok: false, why: 'placed' };
  if (!squareOpen(state, sq, T)) return { ok: false, why: 'closed' };
  if (pieceOn(state, sq)) return { ok: false, why: 'taken' };
  V.placed.push({ id, sq, a: 0 });
  bump(state, 'place');
  const first = !V.placedOnce.includes(id);
  if (first) { V.placedOnce.push(id); state.hearts += T.VILLAGE.PLACE_HEARTS; }
  return { ok: true, first, hearts: first ? T.VILLAGE.PLACE_HEARTS : 0 };
}
// A quarter-turn of the piece on `sq`: its new turn, or null (nothing there).
export function turnPiece(state, sq) {
  const p = pieceOn(state, sq);
  if (!p) return null;
  p.a = (p.a + 1) % 4;
  return p.a;
}
// Lift the piece off `sq` (into the paw; it is back in the chest until it is placed again): its id, or null.
export function liftPiece(state, sq) {
  const i = state.village.placed.findIndex((p) => p.sq === sq);
  if (i < 0) return null;
  return state.village.placed.splice(i, 1)[0].id;
}
