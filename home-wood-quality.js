// How finely the two wooden pages are drawn (plan docs/home/PROJECT-PLAN.md, W3). shared/quality.js watches the frames and
// picks a level; this file says what each level draws, and which frames count. No three.js and no DOM.
// Both pages share one remembered level: they cost about the same, and the child goes from one to the other.
//   ?quality=no-shadows   draw at that level and never change it (the speed check, frame checks)
import { Quality, TUNING as RULES, recall, keep } from './shared/quality.js';

export const KEY = 'ltw.homeWood.quality'; // localStorage: the level this device settled at
export const FULL = { id: 'full', dpr: 1.5, shadows: 2048 }; // dpr: pixels drawn for each of the page's own, at most. shadows: the shadow map's size, 0 for none
export const TUNING = {
  ...RULES,
  calibrate: 12,       // the refresh is timed while the picture loads, so it has to be quick
  fastest: 1 / 60,     // a faster screen is held to this: half of 144 a second is not a slow page
  fast: 1 / 70,        // a screen that refreshes quicker than this is a fast one, and shows a slow frame in smaller steps:
  late: 1.225,         // there a frame is missed from 20.4 ms, not 28 (at 120 Hz a slow one is 25 ms, and 47 a second went unseen).
                       // 50 a second on a 100 Hz screen is 20 ms and is fine; 48 on 144 Hz is 20.8 and is not
  lateMissed: 12,      // so there it takes this many late ones in windowS to step down: the laptop had 0 to 2 at its good levels, and
  lateTried: 6,        // 56 at the full picture. Three frames of 21 ms used to cost it its shadows for good. lateTried: while trying a step up
  slowest: 1 / 40,     // a slower reading is a busy page load, not the screen (the laptop on battery reads 41)
};
const EPS = 0.05; // a pixel ratio this close to 1 is the same picture

// Best picture first, in the order that shows least. A level the screen cannot tell from the one above it is left out.
export function levelsFor(screenDpr) {
  return [FULL, ...(screenDpr > 1 + EPS ? [{ id: 'dpr1', dpr: 1, shadows: FULL.shadows }] : []), { id: 'small-shadows', dpr: 1, shadows: 1024 }, { id: 'no-shadows', dpr: 1, shadows: 0 }];
}

// moves: false for a still or frozen picture, which is always drawn in full. Gives:
//   now()            the level to draw at
//   ready()          the refresh is known, so the picture may be drawn
//   wait(dt)         a frame with nothing drawn, while the picture loads
//   frame(dt, on)    a drawn frame, in seconds. on: it counts. Gives the new level when it changes, else null
//   rest()           forget the frames so far: something other than drawing was slow
export function watch({ store, query, screenDpr, moves }) {
  const levels = levelsFor(screenDpr), find = (id) => levels.find((l) => l.id === id), asked = find(query.get('quality'));
  if (asked || !moves) { const only = asked || FULL; return { now: () => only, ready: () => true, wait() {}, frame: () => null, rest() {}, log: [only.id] }; }
  const q = new Quality({ levels: levels.map((l) => l.id), start: FULL.id, saved: recall(store, KEY), save: (m) => keep(store, KEY, m), tuning: TUNING }), log = [q.level], seen = [];
  let off = false;
  return {
    log, now: () => find(q.level), ready: () => !q.calibrating, rest: () => q.rest(),
    wait(dt) {
      if (!q.calibrating) return;
      if (dt > 0) seen.push(dt);
      q.frame(dt); if (q.calibrating) return;
      // a busy load makes frames longer, never shorter: two short ones are a fast screen, whatever the other ten were
      if (seen.sort((a, b) => a - b)[1] < TUNING.fast) { q.T = { ...TUNING, missed: TUNING.late, maxMissed: TUNING.lateMissed, maxTried: TUNING.lateTried }; q.refresh = TUNING.fastest; }
      else q.refresh = Math.min(TUNING.slowest, Math.max(TUNING.fastest, q.refresh));
    },
    frame(dt, on) {
      if (!on) { off = true; return null; }
      if (off) { off = false; q.rest(); }
      const id = q.frame(dt); if (id) log.push(id); return id ? find(id) : null;
    },
  };
}
