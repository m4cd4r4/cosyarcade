// kart3d: the characters beside the road (docs/kart3d/PROJECT-PLAN.md, slice C2), so that there is always
// somebody doing something in view. They are not in the
// race and never on the road. Five ways to be there:
//   run    waits beside the road, then runs along it ahead of the player, who catches it: emu, goanna, quokka
//   fly    the same, in the air, for the bridges, where there is no ground: magpie, bee
//   cheer  stands on the verge, turns to watch the player and hops; the first of a group has a flag
//   float  rides a balloon beside a bridge
//   swim   drifts on the water beside the road: black swans
// Where one is depends only on where the player is (folkAt), so there is nothing to step, keep or reset.
// Pure: no three.js, no DOM. The level's list is wake.js FOLK; folk-vis.js draws them; tests/kart3d-crowd.test.mjs.
import { pointOn, heightOn } from './graph.js';
import { ground, inside } from './wake-ground.js';

export const FOLK_AT = {
  verge: 4.8, air: 5.6, float: 9.5,        // metres past the road's edge: on foot, flying, a balloon
  up: 2.4, high: 0.4,                      // how far over the road a flier and a balloon's basket are
  gap: 3.2,                                // metres between the ones in a group
  swim: { out: 14, gap: 6, stray: 3 },     // swimmers: metres past the road's edge, further apart, and every second one this much further out
  run: { from: -38, to: 110, share: 0.6, ease: 12 }, // the player's metres past its spot from which it runs, and to which; its speed as a share of theirs; metres it takes to get going
  step: 2, level: 12,                      // metres between a path's points; a flier's height is evened out over this many either way
};

const mix = (a, b, u) => a + (b - a) * u, turn = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
const going = (s, Q) => Q.share * (s - Q.ease * (1 - Math.exp(-s / Q.ease)));

// rows: [metres along the road, how, who (one or a list), side (-1 left, 1 right), which road (0 the main loop),
// a swimmer's metres past the edge].
export function openFolk(track, rows, A = FOLK_AT) {
  const lands = track.islands.map((isl) => (isl.area === 'meadow' ? ground(track, isl) : { at: () => isl.h }));
  const out = [];
  rows.forEach(([d0, how, who, side, r = 0, wide = A.swim.out], row) => [].concat(who).forEach((one, i) => {
    const R = track.graph.ribbons[r], L = R.length, off = how === 'swim' ? wide + (i % 2) * A.swim.stray : A[how === 'fly' ? 'air' : how === 'float' ? 'float' : 'verge'];
    const wrap = (d) => (R.closed ? ((d % L) + L) % L : Math.max(0, Math.min(L, d)));
    const on = (d) => { // the place beside the road at d
      const p = pointOn(R, wrap(d), side * (pointOn(R, wrap(d), 0).s.hw + off));
      if (how === 'fly') { let y = 0, n = 0; for (let e = -A.level; e <= A.level; e += A.step, n++) y += heightOn(R, wrap(d + e)); return [p.x, y / n + A.up, p.z]; }
      if (how === 'float') return [p.x, p.s.y + A.high, p.z];
      if (track.groundAt) { // a level on one land, not islands
        const y = track.groundAt(p.x, p.z);
        if (how === 'swim') { if (y >= 0) throw new Error(`folk: no water beside road ${r} at ${d.toFixed(0)} m, side ${side}`); return [p.x, 0, p.z]; }
        if (y < 0) throw new Error(`folk: water beside road ${r} at ${d.toFixed(0)} m, side ${side}`);
        return [p.x, y, p.z];
      }
      const isl = track.islands.findIndex((q) => inside(q, p.x, p.z) > 0);
      if (isl < 0) throw new Error(`folk: no ground beside road ${r} at ${d.toFixed(0)} m, side ${side}`);
      return [p.x, lands[isl].at(p.x, p.z), p.z];
    };
    const d = d0 + i * (how === 'swim' ? A.swim.gap : A.gap), [x, y, z] = on(d), f = { n: out.length, row, i, how, who: one, r, d, side, x, y, z, h: pointOn(R, wrap(d), 0).h, len: R.closed ? L : 0 };
    if (how === 'run' || how === 'fly') f.path = Array.from({ length: Math.ceil(going(A.run.to - A.run.from, A.run) / A.step) + 2 }, (_, j) => on(d + j * A.step));
    out.push(f);
  }));
  return out;
}

// Where one is for the player's kart k: { x, y, z, yaw, run (metres it has run), go (0 waiting to 1 at full pace) }.
// still: reduced motion, everybody stays where they wait.
export function folkAt(f, k, still = false, A = FOLK_AT) {
  const watch = Math.atan2(k.x - f.x, k.z - f.z), here = { x: f.x, y: f.y, z: f.z, yaw: watch, run: 0, go: 0 };
  if (!f.path || still || k.r !== f.r) return here;
  const Q = A.run; let rel = k.d - f.d;
  if (f.len) rel = (((rel + f.len / 2) % f.len) + f.len) % f.len - f.len / 2;
  const s = Math.max(0, Math.min(Q.to, rel) - Q.from);
  if (!s) return here;
  const run = going(s, Q), at = run / A.step, i = Math.min(f.path.length - 2, Math.floor(at)), u = at - i, [a, b] = [f.path[i], f.path[i + 1]], go = 1 - Math.exp(-s / Q.ease);
  return { x: mix(a[0], b[0], u), y: mix(a[1], b[1], u), z: mix(a[2], b[2], u), yaw: turn(watch, Math.atan2(b[0] - a[0], b[2] - a[2]), Math.min(1, go * 1.6)), run, go };
}

// The ground they stand and run on, [x, z, radius], for the plants to keep off.
export const folkGround = (folk) => folk.filter((f) => f.how === 'run' || f.how === 'cheer').flatMap((f) => (f.path ? f.path.map(([x, , z]) => [x, z, 1.8]) : [[f.x, f.z, 3]]));
