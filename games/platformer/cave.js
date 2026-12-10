// Sky Hop caves (docs/skyhop/ROOT-CAVE-PLAN.md): a hollow stump 't' takes the cat down into a cave room, and it comes
// back up out of an exit stump 'V' further along the level. The room is its own tile rows (levels.js CAVES), swapped
// in behind a dark circle that closes on the cat and opens again. In the room, roots hang from the roof: glowing ones
// swing like the rope, grey ones snap after one grab, and a reeling one pulls the cat up and out.
// Pure logic, no drawing: game.js swaps the rooms and draws them, tests/skyhop-cave.test.mjs proves the rules.
import { TUNING } from './hero.js';

// Stumps: the top-left tile of each block of 't' (way down) and 'V' (way out). x, w: px; y: the stump's top.
// Paired left to right: the k-th stump down comes back up out of the k-th exit stump.
export function stumpsOf(rows, T) {
  const ins = [], outs = [];
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const c = r[x];
      if ((c !== 't' && c !== 'V') || r[x - 1] === c || (y > 0 && rows[y - 1][x] === c)) continue;
      let e = x; while (r[e + 1] === c) e++;
      (c === 't' ? ins : outs).push({ x: x * T, y: y * T, w: (e - x + 1) * T });
    }
  });
  if (ins.length !== outs.length) throw new Error('stumps: ' + ins.length + ' ways down but ' + outs.length + ' ways out');
  ins.sort((a, b) => a.x - b.x); outs.sort((a, b) => a.x - b.x);
  return ins.map((s, k) => ({ ...s, out: outs[k] }));
}

// The stump the cat stands on (on the ground, its middle over the hole, feet on the top), or null.
export function stumpAt(stumps, p) {
  if (!p.onGround) return null;
  const cx = p.x + p.w / 2;
  for (const s of stumps) if (cx >= s.x + 2 && cx <= s.x + s.w - 2 && Math.abs(p.y + p.h - s.y) < 2) return s;
  return null;
}

// Where the cat stands on top of a stump: its middle over the stump's middle.
export function onStump(s, p) { return { x: s.x + (s.w - p.w) / 2, y: s.y - p.h }; }

// The dark circle: 'close' shrinks the hole around the cat to nothing, then the rooms swap, then 'open' grows it.
export function newIris(act) { return { t: 0, phase: 'close', act }; }

// Advances it; returns 'swap' once as it finishes closing, 'done' as it finishes opening, else null.
export function stepIris(ir, dt, tu = TUNING) {
  ir.t += dt;
  if (ir.phase === 'close' && ir.t >= tu.irisS) { ir.phase = 'open'; ir.t = 0; return 'swap'; }
  if (ir.phase === 'open' && ir.t >= tu.irisS) return 'done';
  return null;
}

// How open the circle is: 1 = the whole screen shows, 0 = all dark.
export function irisOpen(ir, tu = TUNING) {
  const k = Math.min(1, ir.t / tu.irisS);
  return ir.phase === 'close' ? 1 - k : k;
}

// ---- roots (ropes with a kind: 'glow' swings like the rope, 'snap' holds rootSnapS then breaks, 'reel' pulls up)
// Called each step while the cat holds root r. Returns 'snap' when a grey root breaks, 'top' when a reeling root has
// pulled the cat to its tie (the hole in the roof), else null.
export function holdRoot(r, dt, tu = TUNING) {
  if (r.kind === 'snap') {
    r.snapT = (r.snapT ?? tu.rootSnapS) - dt;
    if (r.snapT <= 0) { r.dead = true; return 'snap'; }
  } else if (r.kind === 'reel') {
    r.len = Math.max(r.topLen, r.len - tu.reelV * dt);
    if (r.len <= r.topLen) return 'top';
  }
  return null;
}

// A grey root grows back whole (after a fall, or coming back into the cave); a reeling root lets itself down again.
export function mendRoot(r) {
  r.dead = false; r.snapT = undefined;
  if (r.kind === 'reel') r.len = r.fullLen;
}
