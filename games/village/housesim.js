// Pebble Isle - the house's pure logic (phase 3): the chores and the bedtime routine. No DOM, no three.js, so
// node --test can prove it. Numbers: sim.js TUNING.HOUSE; the rooms: islands/house.js; the look: houseprops.js.
//
// Rules (plan, rulings 2026-11-22):
//   - Every chore ends on a visible "done" and pays TUNING.HOUSE.HEARTS. The bed, the toys and each bedtime step pay
//     once a day (state.house.done[chore] = the day); cooking and the washing-up pay each time, and they are bounded
//     by what the garden grows.
//   - Mess comes from play, never from absence: sleeping unmakes the bed (sim.js sleep), tipping the tubs puts the
//     toys out, eating a meal puts dishes in the sink. Nothing reads the clock, and being away changes nothing.
//   - The bedtime routine is optional: pressing a made bed always sleeps. Each step done today is a heart; all of
//     them done is a star on the night's sleep.
import { TUNING, soil, bump } from './sim.js';
import { HOUSE } from './islands/house.js';
import { UPSTAIRS } from './islands/upstairs.js';
import { Brushing } from './horsesim.js';

export const choreDone = (state, k) => state.house.done[k] === state.day;
// The once-a-day heart for chore k: given (and counted) the first time today, 0 after that.
function payOnce(state, k, T) {
  if (choreDone(state, k)) return 0;
  state.house.done[k] = state.day;
  state.hearts += T.HOUSE.HEARTS;
  return T.HOUSE.HEARTS;
}
function pay(state, T) { state.hearts += T.HOUSE.HEARTS; return T.HOUSE.HEARTS; }

// ------------------------------------------------------------------ the bed --
// Three presses make it (blanket up, pillow fluffed, teddy on); a made bed is where the cat sleeps.
export const bedMade = (state, T = TUNING) => state.house.bed >= T.HOUSE.BED_STEPS;
export const bedAction = (state, T = TUNING) => (bedMade(state, T) ? 'sleep' : 'make');
// One step of making the bed. Returns { ok, step (1..BED_STEPS), made, hearts }, or { ok: false } on a made bed.
export function makeBed(state, T = TUNING) {
  if (bedMade(state, T)) return { ok: false };
  const step = ++state.house.bed, made = step >= T.HOUSE.BED_STEPS;
  if (made) bump(state, 'bed');
  return { ok: true, step, made, hearts: made ? payOnce(state, 'bed', T) : 0 };
}

// ------------------------------------------------------------------ the toys --
// The toys this child sorts (a younger child has fewer, in two colours), and every toy now on the floor.
export const toysFor = (level, T = TUNING) => T.HOUSE.TOYS.slice(0, T.HOUSE.TOYS_BY_LEVEL[level] || T.HOUSE.TOYS_DEFAULT);
export const toyOf = (id, T = TUNING) => T.HOUSE.TOYS.find((t) => t.id === id) || null;
export const toysOut = (state) => Object.keys(state.house.toys);
// The tubs in the room: one per colour among this child's toys, and any colour a toy on the floor has (a toy left out
// when the child moved up a level still has its tub).
export function binColours(state, level, T = TUNING) {
  const want = new Set([...toysFor(level, T), ...toysOut(state).map((id) => toyOf(id, T)).filter(Boolean)].map((t) => t.colour));
  return T.HOUSE.TOYS.map((t) => t.colour).filter((c, i, a) => a.indexOf(c) === i && want.has(c));
}
// Play: the tubs tip out and every toy lands on a floor spot of its own. Only when all are tidy (null otherwise).
// rnd() is 0..1. Returns [{ id, at }].
export function tipToys(state, level, rnd, T = TUNING, spots = HOUSE.toySpots) {
  if (toysOut(state).length) return null;
  const free = spots.map((_, i) => i);
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  const out = toysFor(level, T).slice(0, free.length).map((t, i) => ({ id: t.id, at: free[i] }));
  for (const o of out) state.house.toys[o.id] = o.at;
  return out;
}
// The cat drops the toy it carries into a tub. The wrong colour is refused and nothing changes (the toy stays in the
// paw). Returns { ok, tidy: the last one went in, hearts } or { ok: false, why: 'none' | 'colour' }.
export function dropToy(state, id, colour, T = TUNING) {
  const toy = toyOf(id, T);
  if (!toy || !Object.hasOwn(state.house.toys, id)) return { ok: false, why: 'none' };
  if (toy.colour !== colour) return { ok: false, why: 'colour' };
  delete state.house.toys[id];
  const tidy = toysOut(state).length === 0;
  if (tidy) bump(state, 'toys');
  return { ok: true, tidy, hearts: tidy ? payOnce(state, 'toys', T) : 0 };
}

// ------------------------------------------------------------------ cooking --
// A recipe is three things, one of each, taken from the basket first and then the pocket.
export const recipeIds = (T = TUNING) => Object.keys(T.HOUSE.RECIPES);
export const have = (state, k) => (state.basket[k] || 0) + state.pocket.filter((s) => s.k === k).reduce((n, s) => n + s.n, 0);
export const canCook = (state, id, T = TUNING) => Object.hasOwn(T.HOUSE.RECIPES, id) && !state.house.meal && T.HOUSE.RECIPES[id].every((k) => have(state, k) >= 1);
function takeOne(state, k) {
  if (state.basket[k]) { if (--state.basket[k] === 0) delete state.basket[k]; return; }
  const i = state.pocket.findIndex((s) => s.k === k);
  state.pocket = state.pocket.map((s, j) => (j === i ? { ...s, n: s.n - 1 } : s)).filter((s) => s.n > 0);
}
// The meal is cooked (the chopping and stirring are done): its things are used up and it is served on the table.
// Refused (nothing changes) without every thing, or while a meal is still on the table. Returns { ok, hearts }.
export function cook(state, id, T = TUNING) {
  if (!canCook(state, id, T)) return { ok: false };
  for (const k of T.HOUSE.RECIPES[id]) takeOne(state, k);
  state.house.meal = id;
  bump(state, 'cook');
  return { ok: true, hearts: pay(state, T) };
}
// The cat eats the meal on the table: the bowl and the pot go to the sink. Returns { ok, meal }.
export function eat(state, T = TUNING) {
  const meal = state.house.meal;
  if (!meal) return { ok: false };
  state.house.meal = null;
  state.house.dishes = Math.min(T.HOUSE.DISH_MAX, state.house.dishes + T.HOUSE.DISHES_PER_MEAL);
  return { ok: true, meal };
}

// At the stove: CHOPS presses chop each thing on the board, then the pot is stirred (hold the action for STIR_S,
// or press it, each press STIR_TAP_S). Letting go loses nothing. Nothing is used up until it is done (cook, above),
// so a child who walks away mid-way keeps every carrot.
export class Cooking {
  constructor(items, T = TUNING) { this.T = T; this.items = items; this.item = 0; this.chops = 0; this.stir = 0; }
  get stage() { return this.item < this.items.length ? 'chop' : this.stir < this.T.HOUSE.STIR_S ? 'stir' : 'done'; }
  get done() { return this.stage === 'done'; }
  // A press of the action. Returns { chop: true when it chopped, next: the thing was all chopped, done }.
  press() {
    const out = { chop: false, next: false, done: false };
    if (this.stage === 'chop') {
      out.chop = true;
      if (++this.chops >= this.T.HOUSE.CHOPS) { this.chops = 0; this.item++; out.next = true; }
    } else if (this.stage === 'stir') this.stir += this.T.HOUSE.STIR_TAP_S;
    out.done = this.done;
    return out;
  }
  // dt seconds, held = the action is down. Returns { done } (true from the step the stirring finishes).
  step(dt, held) {
    if (this.stage === 'stir' && held) this.stir += dt;
    return { done: this.done };
  }
}

// ------------------------------------------------------------------ washing up --
// Each dish has SPOTS dirty spots, scrubbed as the horse is brushed (hold the action; a held sponge moves on).
export const scrubber = (T = TUNING) => new Brushing(T, { patches: T.HOUSE.SPOTS, cleanS: T.HOUSE.SCRUB_S, glideS: T.HOUSE.SCRUB_GLIDE_S });
// One dish clean onto the rack. The last one pays the heart. Returns { ok, left, hearts } or { ok: false } on an empty sink.
export function washDish(state, T = TUNING) {
  if (!state.house.dishes) return { ok: false };
  const left = --state.house.dishes;
  if (left === 0) bump(state, 'dishes');
  if (left === 0) soil(state, 'teatowel', T);          // dried with the tea towel: to the laundry basket (once it is open)
  return { ok: true, left, hearts: left === 0 ? pay(state, T) : 0 };
}

// ------------------------------------------------------------------ bedtime --
// The steps in the bedroom (phase 3); bath and teeth join with the bathroom (phase 3b): once it is open the routine is
// five steps, bath and teeth first (routineFor).
export const ROUTINE = ['pyjamas', 'story', 'lamp'];
export const BATH_ROUTINE = ['bath', 'teeth', ...ROUTINE];
export const routineFor = (state, T = TUNING) => (roomOpen(state, 'bath', T) ? BATH_ROUTINE : ROUTINE);
export const routineDone = (state, T = TUNING) => routineFor(state, T).every((k) => choreDone(state, k));
// Any bedtime step done today: the house's music turns to the night tracks (soundscape.js musicFor) until the new day.
export const bedtimeBegun = (state, T = TUNING) => routineFor(state, T).some((k) => choreDone(state, k));
// The wardrobe: pyjamas on (the day's heart the first time), or off again. Returns { on, hearts }.
export function wardrobe(state, T = TUNING) {
  state.house.pj = !state.house.pj;
  return { on: state.house.pj, hearts: state.house.pj ? payOnce(state, 'pyjamas', T) : 0 };
}
// A bedtime story read to the end. Returns { hearts } (the day's heart the first time).
export const readStory = (state, T = TUNING) => ({ hearts: payOnce(state, 'story', T) });
// The lamp: lights out (the day's heart the first time), or on again. Returns { dark, hearts }.
export function switchLamp(state, T = TUNING) {
  state.house.dark = !state.house.dark;
  return { dark: state.house.dark, hearts: state.house.dark ? payOnce(state, 'lamp', T) : 0 };
}
// Stars for the night's sleep: 1, and 1 more with the whole routine done today.
export const sleepStars = (state, T = TUNING) => 1 + (routineDone(state, T) ? 1 : 0);

// ---------------------------------------------------------------- upstairs (phase 3b)
// Each upstairs room opens at its heart threshold (a threshold, never spent, like the boat); the stairs open with the first.
export const roomsOpen = (state, T = TUNING) => Object.entries(T.HOUSE.ROOM_HEARTS).filter(([, n]) => state.hearts >= n).map(([k]) => k);
export const canClimb = (state, T = TUNING) => roomsOpen(state, T).length > 0;
export function roomOpen(state, room, T = TUNING) { return state.hearts >= T.HOUSE.ROOM_HEARTS[room]; }
// The gates across the rooms still locked (islands/upstairs.js gates), and their posts as solids for the walker. A gate
// line's posts stand GATE_STEP apart (too close for the cat to squeeze between) from its part wall's end to the front.
const GATE_R = 0.32, GATE_STEP = 0.55;
export const lockedGates = (state, T = TUNING, gates = UPSTAIRS.gates) => gates.filter((g) => !roomOpen(state, g.room, T));
export function gatePosts(g) {
  const out = [];
  for (let z = g.z0 + GATE_STEP * 0.7; z <= g.z1 + 1e-6; z += GATE_STEP) out.push({ kind: 'gatePost', room: g.room, x: g.x, z: +z.toFixed(2), r: GATE_R, solid: true });
  return out;
}
export const gateSolids = (state, T = TUNING, gates = UPSTAIRS.gates) => lockedGates(state, T, gates).flatMap(gatePosts);

// ---------------------------------------------------------------- the bathroom (phase 3b)
// The bath (bubbles scrubbed off the cat) and the teeth (spots brushed off a big smile in the mirror) are scrubbed as
// the dishes are (hold the action; a held sponge or brush moves on). Each is a bedtime step: the day's heart once.
export const bathScrub = (T = TUNING) => new Brushing(T, { patches: T.HOUSE.BATH_SPOTS, cleanS: T.HOUSE.SCRUB_S, glideS: T.HOUSE.SCRUB_GLIDE_S });
export const teethScrub = (T = TUNING) => new Brushing(T, { patches: T.HOUSE.TEETH_SPOTS, cleanS: T.HOUSE.SCRUB_S, glideS: T.HOUSE.SCRUB_GLIDE_S });
export const bathDone = (state, T = TUNING) => { soil(state, 'towel', T); bump(state, 'bath'); return { hearts: payOnce(state, 'bath', T) }; };   // the towel goes in the laundry basket
export const teethDone = (state, T = TUNING) => ({ hearts: payOnce(state, 'teeth', T) });

// ---------------------------------------------------------------- muddy paws and the broom (phase 3b)
// Mess from play, never from absence (ruling 4): working a garden square muddies the paws, but only once the bathroom
// is open, so the child can always wash them. Muddy paws walked indoors leave prints (game.js counts PRINT_GAP walked);
// washing paws at the basin stops new ones, and the broom sweeps them away, SWEEP_PASSES presses a print.
// Nothing here reads the clock or the number of sleeps: prints and mud stay exactly as left.
export function gardenMud(state, T = TUNING) {
  if (!roomOpen(state, 'bath', T)) return false;
  state.house.muddy = true;
  return true;
}
// One print on floor f at (x, z), while muddy and under PRINTS_MAX. Returns the print, or null.
export function addPrint(state, f, x, z, T = TUNING) {
  if (!state.house.muddy || state.house.prints.length >= T.HOUSE.PRINTS_MAX) return null;
  const p = { f, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
  state.house.prints.push(p);
  return p;
}
// Paws washed at the basin: clean again, the day's heart the first time. { ok: false } when they were clean.
export function washPaws(state, T = TUNING) {
  if (!state.house.muddy) return { ok: false };
  state.house.muddy = false;
  return { ok: true, hearts: payOnce(state, 'paws', T) };
}
// One print swept away (the broom's last pass on it). The last print in the house pays the day's heart.
// Returns { ok, clean: no prints left, hearts } or { ok: false } for a print that is not in the save.
export function sweepPrint(state, print, T = TUNING) {
  const i = state.house.prints.indexOf(print);
  if (i < 0) return { ok: false };
  state.house.prints.splice(i, 1);
  const clean = state.house.prints.length === 0;
  return { ok: true, clean, hearts: clean ? payOnce(state, 'sweep', T) : 0 };
}

// ---------------------------------------------------------------- the laundry (phase 3b)
// The basket fills only from play (sim.js soil: a night in pyjamas, a bath, the washing-up), once the laundry is open.
// Load the washer (everything in the basket at once), wash (hold or tap, the stove's stir rules), hang each thing on the
// airer (a press each), a sleep dries it (sim.js sleep, never the clock), fold it away. The wash and the fold each pay
// the day's heart once. Nothing here reads the clock; the washing waits exactly where it was left.
// What the washer's action does now: 'load' (things in the basket, the washer not yet washed), 'wash' (loaded), 'none'.
export function washerAction(state) {
  const L = state.house.laundry;
  if (L.basket.length && !(L.washer && L.washer.washed)) return 'load';
  if (L.washer && !L.washer.washed) return 'wash';
  return 'none';
}
// Everything in the basket into the washer (added to a load not washed yet). Returns { ok, items: what went in }.
export function loadWasher(state) {
  const L = state.house.laundry;
  if (washerAction(state) !== 'load') return { ok: false };
  const items = L.basket.splice(0);
  L.washer = { items: [...(L.washer ? L.washer.items : []), ...items], washed: false };
  return { ok: true, items };
}
// At the washer: hold the action WASH_S, or tap it (each tap WASH_TAP_S). Letting go loses nothing.
export class Washing {
  constructor(T = TUNING) { this.T = T; this.s = 0; }
  get done() { return this.s >= this.T.HOUSE.WASH_S; }
  get k() { return Math.min(1, this.s / this.T.HOUSE.WASH_S); }
  press() { if (!this.done) this.s += this.T.HOUSE.WASH_TAP_S; return { done: this.done }; }
  step(dt, held) { if (held && !this.done) this.s += dt; return { done: this.done }; }
}
// The load is washed. Returns { ok, hearts } (the day's heart the first time), { ok: false } with nothing to wash.
export function washDone(state, T = TUNING) {
  const L = state.house.laundry;
  if (!L.washer || L.washer.washed) return { ok: false };
  L.washer.washed = true;
  bump(state, 'laundry');
  return { ok: true, hearts: payOnce(state, 'wash-clothes', T) };
}
export const canHang = (state) => !!(state.house.laundry.washer && state.house.laundry.washer.washed);
// One washed thing from the washer onto the airer (wet). Returns { ok, k, left: still in the washer }.
export function hangOne(state) {
  const L = state.house.laundry;
  if (!canHang(state)) return { ok: false };
  const k = L.washer.items.shift();
  L.airer.push({ k, dry: false });
  if (!L.washer.items.length) L.washer = null;
  return { ok: true, k, left: L.washer ? L.washer.items.length : 0 };
}
export const canFold = (state) => state.house.laundry.airer.some((a) => a.dry);
// Everything dry on the airer folded away (into the wardrobe). Returns { ok, n, hearts } (the day's heart the first time).
export function foldLaundry(state, T = TUNING) {
  const L = state.house.laundry;
  if (!canFold(state)) return { ok: false };
  const n = L.airer.filter((a) => a.dry).length;
  L.airer = L.airer.filter((a) => !a.dry);
  bump(state, 'laundry');
  return { ok: true, n, hearts: payOnce(state, 'fold', T) };
}

// ---------------------------------------------------------------- the living room (phase 3b)
// The sofa: a short nap (sim.js TUNING.HOUSE.NAP_MS on screen). It is not a night: no day passes, nothing grows or dries.
export const napDone = (state, T = TUNING) => ({ hearts: payOnce(state, 'nap', T) });
// The island jigsaw on the coffee table: the child's own Home Isle cut into a square grid (4 or 9 pieces by level).
// Piece i belongs in slot i (reading order). A piece dropped within SNAP slot widths of its slot snaps in; anywhere
// else it slides back to the tray, nothing lost. The piece in the paw is the first unplaced one in the tray; a tap on a
// tray piece puts that one in the paw. Keyboard and pad: the cursor moves over the slots, the action drops the piece
// in the paw on the highlighted slot. Progress inside one go is not saved (a short puzzle).
export const jigsawSize = (level, T = TUNING) => T.HOUSE.JIGSAW_BY_LEVEL[level] || T.HOUSE.JIGSAW_DEFAULT;
export class Jigsaw {
  constructor(n, rnd = Math.random, T = TUNING) {
    this.T = T; this.n = n; this.side = Math.round(Math.sqrt(n));
    this.placed = Array(n).fill(false);
    const tray = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [tray[i], tray[k]] = [tray[k], tray[i]]; }
    if (n > 1 && tray.every((v, i) => v === i)) tray.push(tray.shift());   // never handed out already in order
    this.tray = tray; this.cursor = 0;
  }
  get hand() { const i = this.tray.find((p) => !this.placed[p]); return i === undefined ? -1 : i; }
  get done() { return this.placed.every(Boolean); }
  // Piece i let go with its middle at (x, y), in slot widths from the board's top left corner. Returns { ok: snapped in, done }.
  drop(i, x, y) {
    if (!(i >= 0 && i < this.n) || this.placed[i]) return { ok: false, done: this.done };
    const sx = (i % this.side) + 0.5, sy = Math.floor(i / this.side) + 0.5;
    if (Math.hypot(x - sx, y - sy) > this.T.HOUSE.SNAP) return { ok: false, done: false };
    this.placed[i] = true;
    return { ok: true, done: this.done };
  }
  // The piece in the paw onto the highlighted slot.
  dropAt() { const s = this.cursor; return this.drop(this.hand, (s % this.side) + 0.5, Math.floor(s / this.side) + 0.5); }
  move(d) { this.cursor = (this.cursor + d + this.n) % this.n; }
  moveRow(d) { this.cursor = (this.cursor + d * this.side + this.n) % this.n; }
  pick(i) { const k = this.tray.indexOf(i); if (k > 0 && !this.placed[i]) { this.tray.splice(k, 1); this.tray.unshift(i); } }
}
export const jigsawDone = (state, T = TUNING) => ({ hearts: payOnce(state, 'jigsaw', T) });
