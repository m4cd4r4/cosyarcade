// Pirate Ship pieces (Perth island, level 15): the playground ship on the beach at Cottesloe, a timber stump trail, a
// ninja frame, and a mermaid in a rock pool. Pure logic, no drawing: game.js draws them (pirate-draw.js),
// tests/skyhop-pirate.test.mjs proves the rules.
//  - Slide ('[' top, ']' foot): a yellow wavy tube from the deck past the bow down to the sand. A cat that walks (or
//    drops) into the top rides it down, out of the run and jump, and shoots out of the foot forward. Never hurts.
//    The k-th top leads to the k-th foot, left to right.
//  - Hull ('9'), yardarm ('-'), frame ('7'): terrain. shipsOf, mastsOf and framesOf find them whole for the drawing.
//  - Mermaid ('Z'): sits in a rock pool, half hidden in the scrub; the first time the cat reaches her she smiles,
//    waves and gives a seaweed flower (a gumnut). Never hurts, never blocks.
import { TUNING } from './hero.js';

// ---- the slide
// Each top pairs with a foot: x0, y0 = where the cat's feet start (the top tile's bottom middle), x1, y1 = where they
// end (the foot tile's bottom middle). tx, ty, w = the top tile, the spot that starts a ride.
export function slidesOf(rows, T) {
  const tops = [], feet = [];
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      if (r[x] === '[') tops.push({ tx: x * T, ty: y * T, w: T, x0: (x + 0.5) * T, y0: (y + 1) * T });
      if (r[x] === ']') feet.push({ x1: (x + 0.5) * T, y1: (y + 1) * T });
    }
  });
  if (tops.length !== feet.length) throw new Error('slides: ' + tops.length + ' tops but ' + feet.length + ' feet');
  tops.sort((a, b) => a.x0 - b.x0); feet.sort((a, b) => a.x1 - b.x1);
  return tops.map((t, k) => ({ ...t, ...feet[k], dir: Math.sign(feet[k].x1 - t.x0) || 1, used: 0 }));
}

// Where the cat's feet are k of the way down (0 the top, 1 the foot): the straight line, plus the tube's humps.
export function slidePoint(s, k, tu = TUNING) {
  return {
    x: s.x0 + (s.x1 - s.x0) * k,
    y: s.y0 + (s.y1 - s.y0) * k + Math.sin(k * Math.PI * tu.slideWaves) * tu.slideAmp,
  };
}

// The slide whose top the cat is at (its middle over the top tile, its feet about level with the deck, not rising).
export function slideAt(slides, p) {
  if (p.vy < 0 || p.slide) return null;
  const cx = p.x + p.w / 2, f = p.y + p.h;
  for (const s of slides) if (cx >= s.tx && cx <= s.tx + s.w && f >= s.y0 - 8 && f <= s.y0 + 12) return s;
  return null;
}

export function enterSlide(p, s) { p.slide = { s, k: 0 }; p.vx = 0; p.vy = 0; p.onGround = false; s.used = 1; }

// One step down the slide. Returns 'out' on the step the cat leaves the foot (moving forward with a little hop).
export function stepSlide(p, dt, tu = TUNING) {
  const r = p.slide;
  if (!r) return null;
  r.k = Math.min(1, r.k + dt / tu.slideS);
  const at = slidePoint(r.s, r.k, tu);
  p.x = at.x - p.w / 2; p.y = at.y - p.h; p.vx = 0; p.vy = 0;
  p.facing = r.s.dir;
  if (r.k < 1) return null;
  p.slide = null;
  p.vx = r.s.dir * tu.slideOutV; p.vy = tu.slideOutVy; p.onGround = false;
  return 'out';
}

// ---- the ship, its masts and the ninja frame (looks only)
// Column runs holding ch: each is one thing, from x0 to x1 (px), its top the highest ch tile, its foot the first
// ground tile ('#') under its first column.
function columnRuns(rows, ch, T) {
  const out = [];
  let run = null;
  for (let x = 0; x <= rows[0].length; x++) {
    let top = -1;
    if (x < rows[0].length) for (let y = 0; y < rows.length; y++) if (rows[y][x] === ch) { top = y; break; }
    if (top >= 0 && run) { run.x1 = (x + 1) * T; run.top = Math.min(run.top, top * T); continue; }
    if (top >= 0) { run = { x0: x * T, x1: (x + 1) * T, top: top * T, c: x }; continue; }
    if (run) {
      let g = run.top / T; while (g < rows.length && rows[g][run.c] !== '#') g++;
      run.ground = g * T;
      out.push(run); run = null;
    }
  }
  return out.map(({ c, ...r }) => r);
}

// The hull: x0..x1, deck = its top (the deck the cat walks on), ground = the sand under it.
export const shipsOf = (rows, T) => columnRuns(rows, '9', T).map((r) => ({ x0: r.x0, x1: r.x1, deck: r.top, ground: r.ground }));

// The ninja frame: x0..x1, top = its top bar, ground = the sand; levels = the y of each bar (px), top first.
export function framesOf(rows, T) {
  return columnRuns(rows, '7', T).map((r) => {
    const c = r.x0 / T, levels = [];
    for (let y = 0; y < rows.length; y++) if (rows[y][c] === '7') levels.push(y * T);
    return { ...r, levels };
  });
}

// Masts: every run of '-' is a yardarm; yardarms sharing a middle column hang on one mast. x = the mast's middle,
// top = its highest yardarm, foot = the first hull or ground tile under it; yards = [{ x0, x1, y }].
export function mastsOf(rows, T) {
  const byMid = new Map();
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      if (r[x] !== '-' || r[x - 1] === '-') continue;
      let e = x; while (r[e + 1] === '-') e++;
      const mid = (x + e) / 2;
      if (!byMid.has(mid)) byMid.set(mid, []);
      byMid.get(mid).push({ x0: x * T, x1: (e + 1) * T, y: y * T });
    }
  });
  const out = [];
  for (const [mid, yards] of byMid) {
    const c = Math.floor(mid), top = Math.min(...yards.map((d) => d.y));
    let f = Math.max(...yards.map((d) => d.y)) / T + 1;
    while (f < rows.length && rows[f][c] !== '9' && rows[f][c] !== '#') f++;
    out.push({ x: (mid + 0.5) * T, top, foot: f * T, yards: yards.sort((a, b) => a.y - b.y) });
  }
  return out.sort((a, b) => a.x - b.x);
}

// ---- the mermaid
// x, y: the middle of the rock pool's lip she sits in (the ground under her tile).
export function newMermaid(x, y, ph = 0, tu = TUNING) {
  return { x, y, t: ph, smile: 0, gave: false, w: tu.mermaidW, h: tu.mermaidH };
}

// One step. cx, cy: the middle of the cat. Returns 'wave' the moment the cat first reaches her.
export function stepMermaid(m, cx, cy, dt, tu = TUNING) {
  m.t += dt;
  if (m.smile > 0) m.smile = Math.max(0, m.smile - dt);
  if (m.gave || Math.abs(cx - m.x) > tu.mermaidMeetR || Math.abs(cy - (m.y - m.h / 2)) > tu.mermaidMeetR) return null;
  m.gave = true;
  m.smile = tu.mermaidSmileS;
  return 'wave';
}
