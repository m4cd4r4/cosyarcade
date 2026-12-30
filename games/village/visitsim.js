// Pebble Isle - a friend sails home with the cat (audit item 14): pure rules, no DOM, no three.js. The show is visitgame.js.
//
// state.visit = { n, day, who, scene, here, inside, joined }
//   n: visits so far; who, scene: the last friend and what it got up to (each visit takes the next of both lists)
//   day: the day of the last visit; here: that friend is on the boat, on Home Isle or in the house now
//   inside: it has gone into the house; joined: the cat has joined in (the day's heart is given, and the day's visit is had)
// A friend comes on the first sail home each day from an island where the cat has one: Critter Village (anybody it has done an errand
// for) or Stable Isle (the horse, once it knows the cat, and never twice running). It stays until the cat sleeps or sails off.
import { TUNING } from './sim.js';
import { roomOpen } from './housesim.js';

// What a friend gets up to. floor: where; room: which must be open; host: the furniture it is in (a press there joins in, and after
// that it stands at `at` and the furniture is the cat's again); at: where it stands.
export const SCENES = {
  tower: { floor: 'house', at: { x: -1.5, z: -0.7 } },                                       // the toys stacked on its head
  bath: { floor: 'upstairs', room: 'bath', host: 'bath', at: { x: 6.6, z: -0.9 } },          // fast asleep in the bath
  drums: { floor: 'house', at: { x: 2.9, z: 1.5 } },                                         // hopping on upturned pots, one on its head
  ghost: { floor: 'upstairs', room: 'laundry', at: { x: -1.6, z: 0.9 } },                    // under a sheet from the washing
  bed: { floor: 'house', host: 'bed', at: { x: -1.5, z: -0.7 } },                            // snoring in the cat's bed, in its nightcap
  sofa: { floor: 'upstairs', room: 'living', host: 'sofa', at: { x: -5.3, z: -1.5 } },       // the sofa for a trampoline
  window: { floor: 'house', at: { x: 6.2, z: -4.6 }, horse: true },                          // the horse, its head in at the kitchen window
};
const ORDER = Object.keys(SCENES).filter((k) => !SCENES[k].horse);   // the same ids as TUNING.VISIT.SCENES, which reads the save (tested)

export const sceneOpen = (state, id, T = TUNING) => !SCENES[id].room || roomOpen(state, SCENES[id].room, T);
// The friends who would come: on Critter Village everybody who has had an errand done, on Stable Isle the horse.
export function callers(state, from, T = TUNING) {
  if (from === 'village') return T.VILLAGE.RESIDENTS.filter((id) => (state.village.residents[id]?.friend ?? 0) >= T.VISIT.FRIEND);
  if (from === 'stable') return state.horse.coat && state.horse.bond >= T.VISIT.BOND && state.visit.who !== 'horse' ? ['horse'] : [];
  return [];
}
// The next of `can` after `last`, round the whole list: seven friends and six silly things go round out of step, so a pair is weeks coming back.
function after(list, last, can) {
  const i = list.indexOf(last);
  for (let k = 1; k <= list.length; k++) { const id = list[(i + k) % list.length]; if (can.includes(id)) return id; }
  return can[0];
}
// The cat sails from `from` to `to`: who comes along (null: nobody). Today's friend, not joined in with yet, comes again.
export function invite(state, from, to, T = TUNING) {
  const V = state.visit;
  if (to !== 'home') return null;
  if (V.day === state.day) {
    if (V.joined || (V.who === 'horse') !== (from === 'stable') || (from !== 'stable' && from !== 'village')) return null;
    V.here = true; V.inside = false;
    return V.who;
  }
  const can = callers(state, from, T);
  if (!can.length) return null;
  const who = after(T.VILLAGE.RESIDENTS, V.who, can), horse = who === 'horse';
  Object.assign(V, { day: state.day, who, scene: horse ? 'window' : after(ORDER, V.scene, ORDER.filter((id) => sceneOpen(state, id, T))), here: true, inside: false, joined: false });
  V.n++;
  return V.who;
}
export const visitor = (state) => (state.visit.here && state.visit.day === state.day ? state.visit.who : null);
export const leave = (state) => { state.visit.here = false; };
// The cat joins in: the first time each visit pays hearts.
export function joinIn(state, T = TUNING) {
  const V = state.visit;
  if (!visitor(state)) return { ok: false, hearts: 0 };
  const hearts = V.joined ? 0 : T.VISIT.HEARTS;
  V.joined = true; state.hearts += hearts;
  return { ok: true, first: hearts > 0, hearts };
}
