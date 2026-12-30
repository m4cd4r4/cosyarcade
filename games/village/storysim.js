// Pebble Isle - the story's rules (docs/village/STORY-PLAN.md). Pure: no DOM, no three.js, tested (tests/village-story.test.mjs).
// The chapters are data (story/); the save's shape and its reader are sim.js newStory and readStory.
//   state.story = { ch: the chapter under way or null, beat: which of its beats, got: [jobs of that beat done],
//     picks: { chapter: { job: choice } }, ate: the dish its Maker was given or null, done: [chapters finished],
//     turned: the day a finished chapter's visit turned Home Isle to its material (0 = never), by: that chapter,
//     read: the reading level a grown-up set, or null }
// Rules (docs/CANON-HEALTHY-PLAY.md): nothing starts until the child opens the letter, nothing is timed or lost, a wrong press
// changes nothing, and no part of it pays hearts. A child who never opens the letter keeps the whole game.
import { TUNING } from './sim.js';
import { CHAPTERS, chapterOf } from './story/index.js';
import { bubble } from './cafesim.js';

export const LEVELS = ['listen', 'sound', 'read', 'story'];
const BY_YEAR = { kindy: 'listen', 'pre-primary': 'sound', 'year-1': 'read', 'year-2': 'story' };
// How much of the words a child gets: what a grown-up set, else a start from the school year (none known: listen).
export const readingLevel = (state, year) => state.story.read || BY_YEAR[year] || 'listen';
export const setReading = (state, level) => { state.story.read = LEVELS.includes(level) ? level : null; return state.story.read; };

// The lines of a moment of a chapter at a reading level: { who, pic, lines } (no lines: nothing is said there at that level).
// about: whom or what it is about (the hat's wearer, the hat chosen), for a moment with `about`.
export function linesFor(chapter, moment, level, about = null) {
  const m = chapterOf(chapter)?.lines[moment]; if (!m) return { who: 'story', pic: '', lines: [] };
  const fill = m.about ? m.about[about] : {};
  return { who: m.who, pic: m.pic || '👑', lines: m[level].map((l) => l.replace(/\{(\w+)\}/g, (_, k) => fill[k])) };
}

// The chapter whose letter is waiting: the next one not done, once its island is reached and its friend lives there. One at a time.
export function letterDue(state) {
  if (state.story.ch) return null;
  const c = CHAPTERS.find((x) => !state.story.done.includes(x.id));
  return c && state.reached[c.opens.reached] && state.village.residents[c.opens.resident] ? c.id : null;
}

export const chapterNow = (state) => chapterOf(state.story.ch);
export const beatNow = (state) => chapterNow(state)?.beats[state.story.beat] ?? null;
const left = (state) => (beatNow(state)?.jobs ?? []).filter((j) => !state.story.got.includes(j.id));
// The jobs the child can do now: all that are left of a beat in any order, else the next one.
export const jobsNow = (state) => (beatNow(state)?.any ? left(state) : left(state).slice(0, 1));
export const jobIs = (state, beat, id) => beatNow(state)?.id === beat && jobsNow(state).some((j) => j.id === id);
// Is a beat of the chapter under way over? With a job's id: is that job done?
export function isPast(state, beat, id = null) {
  const c = chapterNow(state), i = c ? c.beats.findIndex((b) => b.id === beat) : -1;
  return i >= 0 && (i < state.story.beat || (i === state.story.beat && id !== null && state.story.got.includes(id)));
}

// Open the letter (on Home Isle): the chapter begins, its first beat done. Returns the chapter's id, or null (no letter here).
export function openLetter(state) {
  const id = letterDue(state), first = id && chapterOf(id).beats[0].jobs[0];
  if (!first || state.island !== first.on) return null;
  Object.assign(state.story, { ch: id, beat: 0, got: [], ate: null });
  doJob(state, first.id);
  return id;
}

// Do job `id` of the beat under way. { ok: false, why: 'notNow' | 'place' | 'needs' | 'pick' } changes nothing;
// { ok: true, beat, pick, dish, beatDone, chapterDone } did it. pick = the child's choice, for a job that has one.
export function doJob(state, id, pick = null, T = TUNING) {
  const S = state.story, beat = beatNow(state), job = jobsNow(state).find((j) => j.id === id);
  if (!job) return { ok: false, why: 'notNow' };
  if (state.island !== job.on) return { ok: false, why: 'place' };
  if (job.needs === 'dish' && !state.cafe.dish) return { ok: false, why: 'needs' };
  if (job.pick && !job.pick.includes(pick)) return { ok: false, why: 'pick' };
  const c = chapterNow(state), out = { ok: true, beat: beat.id, pick: job.pick ? pick : null, dish: null, beatDone: false, chapterDone: false };
  if (job.needs === 'dish') { out.dish = S.ate = state.cafe.dish; state.cafe.dish = null; bubble(state, out.dish, T); }
  if (job.pick) S.picks[c.id] = { ...S.picks[c.id], [id]: pick };
  S.got.push(id);
  if (S.got.length < beat.jobs.length) return out;
  out.beatDone = true;
  S.got = []; S.beat++;
  if (S.beat < c.beats.length) return out;
  out.chapterDone = true;
  S.done.push(c.id);
  Object.assign(S, { ch: null, beat: 0, ate: null, turned: state.day, by: c.id });
  return out;
}

// The Maker sails home with the cat: call as the boat leaves for `to`, before sim.js sailTo moves the cat. True = aboard.
export const sailsAlong = (state, to) => to === 'home' && jobIs(state, 'gift', 'sail') && doJob(state, 'sail').ok;

// Where a Maker is: the chapter's island once the letter is read, Home Isle once the boat has brought them. The day the gift goes into
// the sea they stay until the next sleep; after that they live on the chapter's island for good. Null = not come yet.
export function makerAt(state, maker) {
  const c = CHAPTERS.find((x) => x.maker === maker), S = state.story;
  if (!c) return null;
  if (S.ch === c.id) return isPast(state, 'gift', 'sail') ? 'home' : c.home;
  if (!S.done.includes(c.id)) return null;
  return S.by === c.id && S.turned === state.day ? 'home' : c.home;
}
// The material a visit has turned Home Isle to, or null (its own). It ends with a sleep, but never before the gift is in the sea.
export function homeLook(state) {
  const c = chapterNow(state) || (state.story.turned === state.day ? chapterOf(state.story.by) : null);
  return c && makerAt(state, c.maker) === 'home' ? c.look : null;
}
// The same, for a boat about to leave: Home Isle as it will be when the cat steps ashore there.
export const homeLookNext = (state) => (jobIs(state, 'gift', 'sail') ? chapterNow(state).look : homeLook(state));
// How puffy the Queen is, 0 (all her wool given away) to 1: a third for each tuft back, none again once she has made the cat a hat of
// it, all of it once she has eaten something hot, and for good after that.
export function puff(state) {
  const S = state.story;
  if (S.done.includes('queen') || isPast(state, 'warm')) return 1;
  return S.ch === 'queen' && beatNow(state).id === 'tufts' ? S.got.length / beatNow(state).jobs.length : 0;
}
