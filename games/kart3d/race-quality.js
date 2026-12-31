// kart3d: keeps a race at 50 frames a second. The auto pick (auto-look.js) times two seconds at the start line, and a race
// is heavier than that: on a modest laptop Perth read 58 at the line and 48 in the race. So the countdown and the race
// are watched too (shared/quality.js), and a slow one is drawn with fewer pixels, then with a smaller shadow map. The look
// itself never changes in a race, so nothing is compiled again. No three.js and no DOM: tests/kart3d-race-quality.test.mjs.
import { Quality, TUNING as RULES, recall, keep } from '../../shared/quality.js';

export const RACE_KEY = 'ltw.kart3d.raceQuality'; // localStorage: { '<course>/<look id>': what Quality remembers }
export const TUNING = {
  ...RULES,
  fastest: 1 / 60,  // a faster screen is held to this: half of 144 a second is not a slow race
  slowest: 1 / 40,  // a slower reading is a busy page load, not the screen (the laptop on battery reads 41)
  missed: 1.225,    // at 60 a second a frame is late from 20.4 ms: under 50 a second, on any screen
  maxMissed: 12,    // this many late frames in windowS: one level down
  maxTried: 6,      // and this many while trying one level higher
  settleS: 1,       // no level compiles a shader, so a step is over sooner than shared/quality.js allows for
};
const EPS = 0.05; // a pixel ratio this close to 1 is the same picture
export const SMALL = 1024; // the smaller shadow map

// Best picture first. dpr: the most pixels drawn for each of the page's own. shadows: the shadow map's size.
// A level that would look the same as the one above it is left out.
export function levelsFor(row, screenDpr) {
  const out = [{ id: 'own', dpr: Infinity, shadows: row.shadows }];
  if (row.dpr !== 1 && screenDpr > 1 + EPS) out.push({ id: 'dpr1', dpr: 1, shadows: row.shadows });
  if (row.shadows > SMALL) out.push({ id: 'small-shadows', dpr: 1, shadows: SMALL });
  return out;
}

// The screen's refresh from frames with nothing drawn, timed while the game loads. A busy load makes frames longer, never
// shorter, so the second shortest is the screen's. Too few to tell: 60 a second.
export function refreshOf(sample) {
  const s = sample.filter((dt) => dt > 0).sort((a, b) => a - b);
  return Math.min(TUNING.slowest, Math.max(TUNING.fastest, s.length > 1 ? s[1] : 0));
}

// One race's watch, made as its countdown starts. course: remembered apart, since one course is heavier than another.
//   level            what to draw at now
//   frame(dt, on)    a drawn frame, in seconds; on: it counts (not paused). Gives the new level when it steps, else null
export function watchRace({ store, course, row, screenDpr, refresh }) {
  const levels = levelsFor(row, screenDpr), id = `${course}/${row.id}`, find = (x) => levels.find((l) => l.id === x);
  const all = () => (store && recall(store, RACE_KEY)) || {};
  const q = new Quality({ levels: levels.map((l) => l.id), start: 'own', saved: all()[id] || null, tuning: TUNING,
    save: (m) => { if (store) keep(store, RACE_KEY, { ...all(), [id]: m }); } });
  q.refresh = refresh;
  const log = [q.level];
  let off = false;
  return {
    log,
    get level() { return find(q.level); },
    frame(dt, on) {
      if (!on) { off = true; return null; }
      if (off) { off = false; q.rest(); }
      const to = q.frame(dt);
      if (to) log.push(to);
      return to ? find(to) : null;
    },
  };
}
