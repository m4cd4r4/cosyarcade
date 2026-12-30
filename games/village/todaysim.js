// Pebble Isle - today's jobs, the pure rules (phase 7, docs/village/PROJECT-PLAN.md "Phase 7: design"). No DOM, no
// three.js, so node --test can prove it. Numbers: sim.js TUNING.TODAY; the kinds and their islands: sim.js TODAY_JOBS.
//
// Rules (rulings 2026-11-23 and 2026-11-24, design revised after the cold review):
//   - One board per REAL calendar day per child (the World clock's day, shared/clock.js dayOf), drawn the first time the
//     village loads that day. A sleep never touches it; an unfinished board is simply not there tomorrow. Nothing counts down.
//   - 2 jobs for kindy and pre-primary, 3 for year 1-2. Each job is one picture and one thing the child already knows,
//     finishable inside one session.
//   - A job is done when its tally (sim.js bump, counted inside the rules that do the thing) goes past where it stood when
//     the board was drawn: anything done before the board does not count, and any order is fine.
//   - jobPossible is checked when the board is drawn and on every check after: a job that can no longer be done (its things
//     spent elsewhere, the critter helped) is swapped quietly for one that can; a ticked job is never swapped.
//   - Free play pays exactly what it pays without the board; finishing it is the only extra (the present, slice 2).
import { TUNING, TODAY_JOBS, GAMES, isGrown, canSail, DECOR_SQUARES } from './sim.js';
import { careDone, treatIn } from './horsesim.js';
import { rideOpen } from './ridesim.js';
import { bedMade, toysOut, canCook, recipeIds, roomOpen, washerAction, canFold } from './housesim.js';
import { arrive, partsOf, have, canBuy, inChest, squareOpen, pieceOn } from './critsim.js';
import { finish } from './reefsim.js';
import { label } from './words.js';

const TD = (T) => T.TODAY;
export const KINDS = Object.keys(TODAY_JOBS);
export const AWAY = ['stable', 'village', 'games'];
export const jobsFor = (level, T = TUNING) => TD(T).JOBS_BY_LEVEL[level] || TD(T).JOBS_DEFAULT;
// The day's loose shape the board is listed in (sim.js TODAY_JOBS, the one table per kind).
export const SHAPE = Object.fromEntries(KINDS.map((k) => [k, TODAY_JOBS[k].shape]));

const count = (state, k) => (state.tally && state.tally[k]) || 0;
// How far job k's count has got. A job is done once this passes its base (the count when the board was drawn).
export function mark(state, k) {
  switch (k) {
    case 'crop': return count(state, 'harvest');
    case 'feed': return count(state, 'horse-hay') + count(state, 'horse-treat');   // hay or a treat
    case 'drink': return count(state, 'horse-water');
    case 'brush': return count(state, 'horse-brush');
    case 'wash': return count(state, 'horse-wash');
    case 'muck': return count(state, 'horse-muck');
    case 'swap': return count(state, 'buy');
    case 'play': return GAMES.reduce((n, g) => n + (state.games.done[g] || 0), 0);   // any round of any game
    default: return count(state, k);                    // plant, water, fruit, bed, toys, cook, dishes, bath, laundry, ride, help, place
  }
}
export const jobDone = (state, job) => !!job.done || mark(state, job.k) > job.base;

// A critter can be helped now: as if the cat arrived (the first resident moves in, each gets its next request), some
// request has every part the child has in hand. A request for a crop still growing does not count.
function helpPossible(state, level, T) {
  const s = { ...state, village: structuredClone(state.village) };
  arrive(s, level, T);
  return Object.values(s.village.residents).some((r) => r.req && partsOf(r.req).every((p) => have(s, p.k) >= p.n - p.got));
}
const squares = (state) => Object.values(state.garden || {});
// Can job k be done now, inside one session, by this child? Its island must be open (by hearts, or reached).
// board = the other jobs on the board (kinds): a ride needs the day's brush first (the stable's rule), so it is a job only
// once today's brush is done or is on the same board.
export function jobPossible(state, k, level, T = TUNING, board = []) {
  const isl = TODAY_JOBS[k]?.island;
  if (!isl || !canSail(state, isl, T)) return false;
  switch (k) {
    case 'plant': return squares(state).some((s) => s === 'empty');
    case 'water': return squares(state).some((s) => s && s !== 'empty' && !s.watered && !isGrown(s));
    case 'crop': return squares(state).some(isGrown);
    case 'fruit': return Object.values(state.trees).some((t) => t === 'full') || state.ground.length > 0;
    case 'bed': return !bedMade(state, T);
    case 'toys': return toysOut(state).length > 0;                       // mess from play only: the tubs were tipped out
    case 'cook': return recipeIds(T).some((id) => canCook(state, id, T));
    case 'dishes': return state.house.dishes > 0;
    case 'place': return inChest(state).length > 0 && DECOR_SQUARES.some((q) => squareOpen(state, q.id, T) && !pieceOn(state, q.id));
    case 'bath': return roomOpen(state, 'bath', T);
    case 'laundry': return roomOpen(state, 'laundry', T) && (washerAction(state) !== 'none' || canFold(state));
    case 'feed': return !careDone(state, 'hay') || (!careDone(state, 'treat') && !!treatIn(state, T));
    case 'drink': return !careDone(state, 'water');
    case 'brush': return !careDone(state, 'brush');
    case 'wash': return !!state.horse.coat && !careDone(state, 'wash');
    case 'muck': return state.horse.stall.dirty && !careDone(state, 'muck');
    case 'ride': return rideOpen(state, T) && (careDone(state, 'brush') || board.includes('brush'));
    case 'help': return helpPossible(state, level, T);
    case 'swap': return T.VILLAGE.FURNITURE.some((id) => canBuy(state, id, level, T));
    case 'play': return true;
    case 'bug-home': case 'bug-stable': return true;                    // bugs are always out on the island (booksim.js drawBugs)
    default: return false;
  }
}

// A small seeded random from a string (the day and the child), so a bot can fix a board.
export function rngOf(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Best first: not what the child does anyway, then the one on a board least recently, then the seeded draw.
function ranker(state, rnd, T) {
  const D = TD(T), r = new Map(KINDS.map((k) => [k, rnd()]));
  const key = (k) => [D.EVERYDAY.includes(k) ? 1 : 0, state.today.seen[k] || '', r.get(k)];
  return (a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; } return 0; };
}
// A job that spends the basket's things: cooking, helping a critter, a swap, and feeding when only a treat can do it (the hay
// is done today), since the treat comes out of the same basket.
const isSpender = (state, k, T) => TD(T).SPENDERS.includes(k) || (k === 'feed' && careDone(state, 'hay'));
const islandOf = (k) => TODAY_JOBS[k].island;
// The two bug jobs are one kind of thing to do: never both on one board.
const isBug = (k) => k.startsWith('bug-');
const bugClash = (k, ks) => isBug(k) && ks.some(isBug);

// The day's jobs, by the drawing rules: at least one away from Home once another island has something to do, at most
// AWAY_MAX islands away, never two on one island while another island has something, at most SPEND_MAX jobs that spend
// the basket's things, listed in the day's loose shape. A brand-new island's first board is the garden's first steps.
export function pickJobs(state, level, today, seed = '', T = TUNING) {
  const D = TD(T), n = jobsFor(level, T), rnd = rngOf(today + '|' + seed);
  const possible = KINDS.filter((k) => jobPossible(state, k, level, T, ['brush']));   // a ride is checked against the board as it is picked (fits)
  const cmp = ranker(state, rnd, T);
  if (state.today.drawn === 0 && state.hearts === 0) {
    const first = D.FIRST.filter((k) => possible.includes(k)).slice(0, n);
    if (first.length === n) return first;
  }
  const picked = [];
  const fits = (k) => !picked.includes(k) && !bugClash(k, picked) && (!isSpender(state, k, T) || picked.filter((x) => isSpender(state, x, T)).length < D.SPEND_MAX)
    && (k !== 'ride' || jobPossible(state, k, level, T, picked));
  const best = (isl) => possible.filter((k) => islandOf(k) === isl && fits(k)).sort(cmp)[0] || null;
  // the island longest without a job of any kind goes first. By its newest job, not its oldest: a job that can hardly ever be
  // drawn (a ride needs the horse brushed that day) would read as never seen and send the child to that island every day.
  const islandSeen = (isl) => KINDS.filter((k) => islandOf(k) === isl).map((k) => state.today.seen[k] || '').sort().pop() ?? '';
  const isl = new Map(AWAY.map((i) => [i, rnd()]));
  const away = AWAY.filter((i) => best(i)).sort((a, b) => (islandSeen(a) < islandSeen(b) ? -1 : islandSeen(a) > islandSeen(b) ? 1 : isl.get(a) - isl.get(b)));
  const kAway = Math.min(away.length, D.AWAY_MAX, Math.max(1, n - (best('home') ? 1 : 0)));
  const chosen = away.slice(0, kAway);
  for (const i of chosen) { const k = best(i); if (k && picked.length < n) picked.push(k); }
  for (let k = best('home'); k && picked.length < n; k = best('home')) picked.push(k);
  for (const i of chosen) for (let k = best(i); k && picked.length < n; k = best(i)) picked.push(k);
  return picked.map((k, i) => [k, i]).sort((a, b) => SHAPE[a[0]] - SHAPE[b[0]] || a[1] - b[1]).map(([k]) => k);
}

// A job that can no longer be done gives way to one that can: from its own island first, else an island not yet on the
// board (Home included), else one already on it (within AWAY_MAX); never one already on the board, never a second spender.
function replacement(state, jobs, j, level, today, seed, T) {
  const D = TD(T), others = jobs.filter((x) => x !== j).map((x) => x.k);
  const spent = others.filter((k) => isSpender(state, k, T)).length;
  const awayNow = new Set(others.map(islandOf).filter((i) => i !== 'home'));
  const ok = (k) => k !== j.k && !others.includes(k) && !bugClash(k, others) && (!isSpender(state, k, T) || spent < D.SPEND_MAX)
    && (islandOf(k) === 'home' || awayNow.has(islandOf(k)) || awayNow.size < D.AWAY_MAX) && jobPossible(state, k, level, T, others);
  const cmp = ranker(state, rngOf(`${today}|swap|${seed}|${j.k}`), T);
  const used = new Set(others.map(islandOf));
  const tier = (k) => (islandOf(k) === j.island ? 0 : !used.has(islandOf(k)) ? 1 : 2);
  return KINDS.filter(ok).sort((a, b) => tier(a) - tier(b) || cmp(a, b))[0] || null;
}

// The check run on every load and after every action. today = 'YYYY-MM-DD' (the real day); seed = the child.
// Returns { drew, ticked: [kinds just done], swapped: [[from, to]], dropped: [kinds with no stand-in], finished }.
export function refresh(state, level, today, seed = '', T = TUNING) {
  const Y = state.today, out = { drew: false, ticked: [], swapped: [], dropped: [], finished: false };
  if (Y.day !== today || !Y.jobs.length) {             // a new day (or no board yet): a fresh board
    const ks = pickJobs(state, level, today, seed, T);
    Y.jobs = ks.map((k) => ({ k, island: islandOf(k), base: mark(state, k), done: false }));
    Y.day = ks.length ? today : '';
    if (ks.length) { Y.drawn++; for (const k of ks) Y.seen[k] = today; out.drew = true; }
    return out;
  }
  const wasDone = Y.jobs.every((j) => j.done);
  for (const j of Y.jobs) if (!j.done && jobDone(state, j)) { j.done = true; out.ticked.push(j.k); }
  for (const j of [...Y.jobs]) {
    if (j.done || jobPossible(state, j.k, level, T, Y.jobs.filter((x) => x !== j).map((x) => x.k))) continue;
    const k = replacement(state, Y.jobs, j, level, today, seed, T);
    if (k) { out.swapped.push([j.k, k]); Object.assign(j, { k, island: islandOf(k), base: mark(state, k) }); Y.seen[k] = today; }
    else { out.dropped.push(j.k); Y.jobs.splice(Y.jobs.indexOf(j), 1); }
  }
  if (!wasDone && Y.jobs.length && Y.jobs.every((j) => j.done)) { Y.boards++; finish(state, Y.jobs.map((j) => j.k), T); out.finished = true; }   // its coral waits with its present (reefsim.js)
  return out;
}

// ----------------------------------------------------------------- the present (slice 2) --
// A finished board leaves a wrapped box by the house door; walking into it opens it: a star and the next present-only
// thing (never the stall's furniture). A box waits until it is opened, however many days later: nothing is lost. Every
// BIG_EVERY presents opened (any days) builds the next big present. Endless: once every gift is owned, each present gives
// the next one in turn a new colour.
export const presentsWaiting = (state) => Math.max(0, state.today.boards - state.today.opened);
export const bigsEarned = (state, T = TUNING) => Math.floor(state.today.opened / TD(T).BIG_EVERY);
// The big presents standing on the island (a later phase's are earned now and built when that phase adds them).
export const bigsBuilt = (state, T = TUNING) => TD(T).BIG.slice(0, bigsEarned(state, T));
// The five boxes along the board's top: how many are filled (boards finished since the last big present, at most five).
export const boxesFilled = (state, T = TUNING) => Math.min(TD(T).BIG_EVERY, state.today.boards - TD(T).BIG_EVERY * bigsEarned(state, T));
export const owns = (state, gift) => state.today.gifts.includes(gift);
export const tintOf = (state, gift) => state.today.tint[gift] || 0;
// What the next box holds: the first gift not owned yet; once all are, the next in turn (by presents opened) gets a new colour.
export function nextGift(state, T = TUNING) {
  const G = TD(T).GIFTS, Y = state.today, fresh = G.find((g) => !Y.gifts.includes(g));
  if (fresh) return { gift: fresh, tint: 0, first: true };
  const gift = G[(((Y.opened - G.length) % G.length) + G.length) % G.length];   // never a negative index, whatever a damaged save says
  return { gift, tint: (tintOf(state, gift) + 1) % TD(T).TINTS, first: false };
}
// Open the waiting box. Returns null with none waiting, else { gift, tint, first, stars, big: the big present built now or
// null, extra: a second gift or null }. A BIG_EVERY-th present with no big present listed for it yet (a later phase builds
// the next) is a big box instead: two gifts at once and one more star, so the five boxes never fill for nothing.
export function openPresent(state, T = TUNING) {
  if (!presentsWaiting(state)) return null;
  const D = TD(T), Y = state.today, give = (g) => { if (g.first) Y.gifts.push(g.gift); else Y.tint[g.gift] = g.tint; return g; };
  const g = give(nextGift(state, T));
  Y.opened++;
  const due = Y.opened % D.BIG_EVERY === 0, big = due ? D.BIG[Y.opened / D.BIG_EVERY - 1] || null : null;
  const extra = due && !big ? give(nextGift(state, T)) : null;
  return { ...g, stars: D.PRESENT_STARS + (extra ? 1 : 0), big, extra };
}

// ------------------------------------------------------------- for grown-ups (slice 4) --
// What the World's pause screen lists for a parent, any level: today's jobs in plain words (words.js wording, a capital
// first letter), each done or not; presents opened so far; boxes waiting by the house door; boards to the next big present.
export function grownUpsList(state, T = TUNING) {
  const Y = state.today, cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return {
    jobs: Y.jobs.map((j) => ({ k: j.k, text: cap(label(TODAY_JOBS[j.k].word)), done: !!j.done })),
    opened: Y.opened, waiting: presentsWaiting(state), toBig: TD(T).BIG_EVERY - boxesFilled(state, T),
  };
}
