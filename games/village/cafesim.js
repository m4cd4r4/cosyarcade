// Pebble Isle - the café's rules (Critter Village; the room is islands/cafe.js, the show cafegame.js). Pure: no DOM, tested.
// No recipe is wrong. Two or three things go in the pot; the first gives the dish its colour, the second its pattern, a third a
// second colour. Whoever eats it wears that pattern until the next sleep, and burps a bubble that stays under the ceiling.
//   state.cafe = { pot: [kinds in it], dish: [kinds] or null (cooked, in the cat's paw), day: the day `wears` belongs to,
//                  wears: { critter id or 'cat': [kinds] }, burps: [[kinds], ...] oldest first, paid: the last day a heart was given }
// The café's own shelf always has apples, oranges and pears, so there is always something to cook; crops are the child's own.
import { FRUITS, CROPS } from './sim.js';
import { have, take, residentsIn } from './critsim.js';
import { TUNING } from './sim.js';

const C = (T) => (T || TUNING).CAFE;

// What can go in the pot now: the shelf's fruit, then every crop the child holds.
export const larder = (state) => [...FRUITS, ...CROPS.filter((k) => have(state, k) > 0)];
export const canStir = (state, T = TUNING) => !state.cafe.dish && state.cafe.pot.length >= C(T).MIN;
export const potFull = (state, T = TUNING) => state.cafe.pot.length >= C(T).MAX;

// One thing into the pot: a crop is taken from the basket or the pocket, the shelf's fruit costs nothing. False: nothing changed.
export function drop(state, k, T = TUNING) {
  if (state.cafe.dish || potFull(state, T) || !larder(state).includes(k)) return false;
  if (!FRUITS.includes(k)) take(state, k);
  state.cafe.pot.push(k);
  return true;
}

// The stirring is done: what was in the pot is the dish.
export function serve(state, T = TUNING) {
  if (!canStir(state, T)) return null;
  state.cafe.dish = state.cafe.pot;
  state.cafe.pot = [];
  return state.cafe.dish;
}

// Who sits at the tables today: up to SEATS of the critters who live here, another first each day.
export function guests(state, T = TUNING) {
  const ids = residentsIn(state), n = ids.length;
  return Array.from({ length: Math.min(n, C(T).SEATS) }, (_, i) => ids[(state.day - 1 + i) % n]);
}

// The dish `id` wears today (a critter, or 'cat'), or null.
export const wearOf = (state, id) => (state.cafe.day === state.day && state.cafe.wears[id]) || null;

// A burp: its bubble goes up to the ceiling. True: the ceiling was full, so the oldest one popped.
export function bubble(state, dish, T = TUNING) {
  const B = state.cafe.burps;
  B.push(dish);
  if (B.length <= C(T).BURPS) return false;
  B.shift();
  return true;
}

// `id` eats the dish in the cat's paw. The first dish eaten each day pays a heart. Returns { ok, dish, hearts, popped }: popped =
// the ceiling was full, so the oldest bubble goes.
export function eatDish(state, id, T = TUNING) {
  const S = state.cafe, dish = S.dish;
  if (!dish || !(id === 'cat' || guests(state, T).includes(id))) return { ok: false };
  if (S.day !== state.day) { S.day = state.day; S.wears = {}; }
  S.dish = null;
  S.wears[id] = dish;
  const popped = bubble(state, dish, T);
  const hearts = S.paid === state.day ? 0 : C(T).HEARTS;
  S.paid = state.day;
  state.hearts += hearts;
  return { ok: true, dish, hearts, popped };
}

// The stirring: hold the action, or tap it; k goes 0 to 1.
export class Stir {
  constructor(T = TUNING) { this.t = 0; this.H = T.HOUSE; }
  get k() { return Math.min(1, this.t / this.H.STIR_S); }
  step(dt, held, pressed) { this.t += (held ? dt : 0) + (pressed ? this.H.STIR_TAP_S : 0); return this.k >= 1; }
}

// What a dish looks like, from what went in: the things' own colours, and one pattern each.
export const LOOK = {
  apple: { colour: 0xd9342f, pattern: 'dots' }, orange: { colour: 0xf58a1f, pattern: 'rings' }, pear: { colour: 0x9cc23a, pattern: 'waves' },
  carrot: { colour: 0xff6a2a, pattern: 'bands' }, pumpkin: { colour: 0xd96a12, pattern: 'ribs' }, tomato: { colour: 0xc4213f, pattern: 'spots' },
  lettuce: { colour: 0x4aa84a, pattern: 'zigzag' }, sunflower: { colour: 0xffc81f, pattern: 'checks' }, tulip: { colour: 0xe85c9e, pattern: 'diamonds' },
};
export const dishLook = ([a, b, c]) => ({ a: LOOK[a].colour, b: LOOK[c || a].colour, pattern: LOOK[b].pattern });
