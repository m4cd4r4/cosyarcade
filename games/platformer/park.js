// Kings Park pieces (Perth island): the giant boab, the Federation Walkway and the DNA Tower.
// Pure logic and layout, no drawing: game.js draws them, tests/skyhop-park.test.mjs proves the rules.
//  - Boab: a 1-up sits in its hollow behind a dark cover. The cover lifts as the cat comes close and
//    settles back as it walks on, never quite shut (a faint twinkle hints there is something inside).
//  - Walkway: runs of 'F' deck tiles in one row; game.js draws the glass rail, steel arch and treetops.
//  - DNA Tower: its mast stands on the ground at the 'N' tile's left edge; the 'n' treads around it are
//    plain one-way platforms. towerTop finds the lookout (the highest tread row over the mast).
import { TUNING } from './hero.js';

// A boab whose trunk stands on the ground at (x, y) = bottom middle. hx, hy = the middle of its hollow.
export function newBoab(x, y, tu = TUNING) {
  return { x, y, hx: x, hy: y - 1.5 * tu.tile, cover: 1 };
}

// cover: 1 = the hollow is dark (the 1-up hidden), down to boabPeek = wide open. p: the cat's box.
export function stepBoab(b, p, dt, tu = TUNING) {
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  const near = Math.hypot(cx - b.hx, cy - b.hy) < tu.boabRevealR;
  const want = near ? tu.boabPeek : 1;
  const rate = near ? tu.boabOpen : tu.boabClose;
  if (b.cover > want) b.cover = Math.max(want, b.cover - rate * dt);
  else b.cover = Math.min(want, b.cover + rate * dt);
  return b.cover;
}

// Contiguous runs of a tile character in level rows: [{ y, x0, x1 }] in tile units, x1 inclusive.
export function runsOf(rows, ch) {
  const out = [];
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      if (r[x] !== ch) continue;
      let e = x; while (e + 1 < r.length && r[e + 1] === ch) e++;
      out.push({ y, x0: x, x1: e });
      x = e;
    }
  });
  return out;
}

// The DNA Tower lookout: the highest row of treads ('n') that spans the mast column mx (tile units). -1 if none.
export function towerTop(rows, mx) {
  // the mast stands on the line between columns mx - 1 and mx
  for (let y = 0; y < rows.length; y++) if (rows[y][mx] === 'n' || rows[y][mx - 1] === 'n') return y;
  return -1;
}
