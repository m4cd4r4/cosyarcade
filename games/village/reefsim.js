// Pebble Isle - the reef's rules (audit item 18; docs/village/PROJECT-PLAN.md "The reef that becomes an island"). Pure: no DOM, tested.
// Every finished board becomes one piece of coral. The child picks which of that board's jobs it is made from, once the present has
// been opened; the piece goes into the boat, and the next crossing drops it on the reef. With TUNING.REEF.RISE pieces down, the reef
// is an island, and from then on the child plants each new piece where they like, and moves the old ones.
//   state.reef = { wait: [[the kinds of a finished board], ...], boat: [pieces], pieces: [piece] }
//   piece = { s: shape, m: material, c: colour, at: a spot's id, 'sea' (the shallows round a full island), or null (on the beach) }
// Rules (docs/CANON-HEALTHY-PLAY.md): the count is never shown and no island is promised; nothing expires, fades or is taken
// away; no hearts, stars or jobs come from it. The save's reader is sim.js readReef.
import { TUNING, TODAY_JOBS, risen } from './sim.js';
import { REEF } from './islands/reef.js';
import { rngOf, presentsWaiting } from './todaysim.js';

const P = (T) => (T || TUNING).REEF;
const taken = (state) => new Set(state.reef.pieces.map((p) => p.at));
export const freeSpots = (state) => { const t = taken(state); return REEF.spots.filter((q) => !t.has(q.id)); };
export const pieceAt = (state, id) => state.reef.pieces.find((p) => p.at === id) || null;
export const onBeach = (state) => state.reef.pieces.filter((p) => p.at === null);

// What a job leaves on the reef: its shape by the kind of thing done, its material by the island it was done on.
export const coralOf = (k, T = TUNING) => ({ s: P(T).SHAPE[k], m: P(T).MATERIAL[TODAY_JOBS[k].island] });

export { risen };                                      // in sim.js, beside the other islands' openings
// How far the reef has come up while still under water: 0 (nothing there), then 1 to 5, a step every fifth of the way.
export const stage = (state, T = TUNING) => Math.min(5, Math.ceil((state.reef.pieces.length / P(T).RISE) * 5));

// The day's board is finished (todaysim.js refresh): its jobs wait with its present. A reef with no room left takes no more.
export function finish(state, kinds, T = TUNING) {
  const R = state.reef;
  if (R.pieces.length + R.boat.length + R.wait.length < P(T).MAX) R.wait.push([...kinds]);
}
// Has a present been opened whose coral is not picked yet? True again after a reload, so no piece is lost between the two.
export const due = (state) => state.reef.wait.length > presentsWaiting(state);

// What this child has done most, best first: for a board whose jobs were never written down (a save from before the reef).
export const usual = (state) => Object.keys(TODAY_JOBS).filter((k) => state.tally[k]).sort((a, b) => state.tally[b] - state.tally[a]);

// The corals to pick from, one for each job of the board, no two the same. The same child and the same board always give the same row.
export function choices(state, seed = '', T = TUNING) {
  if (!due(state)) return [];
  const R = state.reef, D = P(T), n = R.pieces.length + R.boat.length, first = R.wait[0].length ? R.wait[0] : usual(state).slice(0, D.LEAST);
  const kinds = first.length >= D.LEAST ? first : [...first, ...D.PLAIN.filter((k) => !first.includes(k))].slice(0, D.LEAST), rnd = rngOf(`${seed}|reef|${n}`), out = [];
  for (const k of kinds) {
    let c = Math.floor(rnd() * D.COLOURS);
    while (out.some((x) => x.c === c)) c = (c + 1) % D.COLOURS;
    out.push({ ...coralOf(k, T), c, at: null });
  }
  return out;
}
// The child picks the i-th: it goes into the boat. Returns the piece, or null (nothing to pick, or no such one).
export function choose(state, i, seed = '', T = TUNING) {
  const piece = choices(state, seed, T)[i];
  if (!piece) return null;
  state.reef.wait.shift(); state.reef.boat.push(piece);
  return piece;
}

// A crossing: what lies in the boat goes down on the reef, each piece on the next spot. Once the reef is an island the pieces stay
// aboard until the boat ties up there (land). Returns the pieces that went down.
export function dropAll(state, T = TUNING) {
  const down = [];
  while (state.reef.boat.length && !risen(state, T)) {
    const p = state.reef.boat.shift();
    p.at = freeSpots(state)[0].id; state.reef.pieces.push(p); down.push(p);
  }
  return down;
}
// The boat ties up at the island: its pieces are put on the beach, for the child to plant.
export function land(state) {
  const new_ = state.reef.boat.splice(0);
  state.reef.pieces.push(...new_);
  return new_;
}

// Lift the coral on a spot. Until it is planted again it counts as lying on the beach, so a reload in between loses nothing.
export function lift(state, id) {
  const p = REEF.spots.some((q) => q.id === id) ? pieceAt(state, id) : null;
  if (p) p.at = null;
  return p;
}
// Plant a piece from the beach (or the paw) on a spot. A taken spot is refused while another is free; on a full island the coral
// there makes way and stands in the shallows. Returns { ok, out: the one that made way or null }.
export function plant(state, piece, id) {
  if (!state.reef.pieces.includes(piece) || piece.at !== null || !REEF.spots.some((q) => q.id === id)) return { ok: false, out: null };
  const out = pieceAt(state, id);
  if (out && freeSpots(state).length) return { ok: false, out: null };
  if (out) out.at = 'sea';
  piece.at = id;
  return { ok: true, out };
}

// The tune a coral starts: itself, then its neighbours one after another, nearest first. Each sounds the note of its colour.
export function tune(state, id, T = TUNING) {
  const D = P(T).TUNE, from = REEF.spots.find((q) => q.id === id);
  if (!from || !pieceAt(state, id)) return [];
  return REEF.spots.map((q) => ({ q, p: pieceAt(state, q.id), d: Math.hypot(q.x - from.x, q.z - from.z) }))
    .filter((e) => e.p && e.d <= D.REACH)
    .sort((a, b) => a.d - b.d || Math.atan2(a.q.z - from.z, a.q.x - from.x) - Math.atan2(b.q.z - from.z, b.q.x - from.x))
    .slice(0, D.NOTES).map((e, i) => ({ at: e.q.id, note: e.p.c, ms: i * D.GAP_MS }));
}
