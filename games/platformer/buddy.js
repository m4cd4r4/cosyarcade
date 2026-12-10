// Buddy cat (the other cat, played along by a younger child): always with the hero, doing the same move a step behind
// (if the hero backflips, so does the buddy; if the hero is on a swinging log, so is the buddy, and so on. It used to
// wait on the ground while the hero rode a log.)
//
// How: the buddy replays where the hero was TUNING.buddyLag seconds ago. A place on something that moves (a log, a
// moving platform, a crane, a ferry, a ring, a rope) is kept relative to that thing, so the buddy rides the same log
// where it is now, never in the air where it was. Standing, it settles buddyBehind px behind the hero, only on the
// same floor (never over a pit, into the water or a wall). Purely visual: it never touches the level, so it cannot
// change whether a level is beatable. Pure logic, no drawing: hero.js draws it, tests/skyhop-buddy.test.mjs proves it.
import { TUNING } from './hero.js';

// Buddy state: x, y = feet (world px, centre); pose = what drawBuddy draws (the replayed hero pose).
export function newBuddy(x, y) {
  return { x, y, vx: 0, facing: 1, still: 0, hint: false, t: 0, trail: [], ex: 0, ey: 0, cx: 0, cy: 0, on: null, hidden: false, vy: 0, onGround: true, gliding: false, flip: 0 };
}

// Straight to the hero, nothing to replay (a level start, a respawn, a cave door): it appears where the hero is and
// steps back behind it over the next few frames, only where there is floor (so never over a pit).
export function snapBuddy(b, p) {
  b.trail.length = 0;
  b.x = p.x + p.w / 2; b.y = p.y + p.h;
  b.vx = 0; b.vy = 0; b.ex = 0; b.ey = 0; b.cx = 0; b.cy = 0; b.on = null; b.hidden = false; b.onGround = true; b.flip = 0;
  b.facing = p.facing || 1;
}

// Where a remembered pose is now: on a rope it hangs a little above the hero's paws; on a moving thing it rides along.
function placeOf(s, tu) {
  if (s.rope) {
    const r = s.rope, l = r.len - tu.buddyRopeUp;
    return { x: r.px + Math.sin(r.a) * l, y: r.py + Math.cos(r.a) * l - tu.ropeHangY + tu.heroH };
  }
  if (s.on) return { x: s.on.x + s.rx, y: s.on.y + s.ry };
  return { x: s.x, y: s.y };
}

// The furthest the buddy can step sideways by d from x without leaving the floor the pose stands on: the same
// platform, or ground at the same height (w.floorAt) with no wall in the way. Checked every 4 px.
function reach(s, x, y, d, w) {
  const n = Math.ceil(Math.abs(d) / 4), st = d / (n || 1);
  let ok = 0;
  for (let i = 1; i <= n; i++) {
    const nx = x + st * i;
    const safe = s.on ? nx >= s.on.x + 4 && nx <= s.on.x + s.on.w - 4 : Math.abs(w.floorAt(nx, y - 4) - y) < 1;
    if (!safe) break;
    ok = st * i;
  }
  return ok;
}

// Every step, after the hero has moved. p = the hero; goal = the flag (or null); w = { floorAt(x, y), flip } where
// flip is the backflip angle the hero is drawn with this step.
export function updateBuddy(b, p, goal, dt, w, tu = TUNING) {
  b.t += dt;
  const moving = Math.abs(p.vx) > 5 || !p.onGround;
  b.still = moving ? 0 : b.still + dt;
  b.hint = !!goal && b.still >= tu.buddyHintS;
  const hx = p.x + p.w / 2, hy = p.y + p.h;
  // remember this step's pose (a jump of more than buddyCut px in one step is a teleport: a drain's exit; nothing that
  // carries the cat moves that far in a step)
  const s = { t: b.t, x: hx, y: hy, facing: p.facing, vx: p.vx, vy: p.vy, onGround: !!p.onGround, gliding: !!p.gliding, flip: w.flip || 0,
    hidden: !!p.drain, rope: p.rope || null, on: !p.rope && p.riding ? p.riding : null, rx: 0, ry: 0, ld: p.climb || null, cut: false };
  if (s.on) { s.rx = hx - s.on.x; s.ry = hy - s.on.y; }
  const last = b.trail[b.trail.length - 1];
  if (last && Math.hypot(hx - last.x, hy - last.y) > tu.buddyCut) s.cut = true;
  b.trail.push(s);
  // the pose from buddyLag ago (the oldest kept); older ones are dropped (a teleport in them is kept)
  while (b.trail.length > 1 && b.trail[1].t <= b.t - tu.buddyLag) { if (b.trail[0].cut) b.trail[1].cut = true; b.trail.shift(); }
  const r = b.trail[0], cut = r.cut;
  if (cut) { r.cut = false; b.cx = 0; b.cy = 0; b.ex = 0; b.ey = 0; } // straight there
  const at = placeOf(r, tu);
  // a step behind the hero when standing (or ahead, pointing the way); none in the air, it follows the jump's own arc
  let want = 0;
  if (r.onGround) {
    if (b.hint) want = hx + Math.sign(goal.x - hx || 1) * tu.buddyHintAhead - at.x;
    else if (p.facing * (hx - at.x) < tu.buddyBehind) {
      want = hx - p.facing * tu.buddyBehind - at.x;
      // no room behind (the end of a log, a pit): the other side of the hero, so it is never hidden under the hero
      const alt = hx + p.facing * tu.buddyBehind - at.x;
      if (Math.abs(hx - at.x - reach(r, at.x, at.y, want, w)) < tu.buddyBehind / 2 && Math.abs(reach(r, at.x, at.y, alt, w)) > Math.abs(reach(r, at.x, at.y, want, w))) want = alt;
    }
  }
  const ex0 = b.ex, k = Math.min(1, dt * tu.buddyFollow);
  b.ex += (want - b.ex) * k;
  b.ex = r.onGround ? reach(r, at.x, at.y, b.ex, w) : b.ex;
  // on a ladder: just below the hero, never below its foot
  let wantY = 0;
  if (r.ld && p.climb === r.ld) wantY = Math.max(0, Math.min(hy + tu.buddyBehind, r.ld.bot) - at.y);
  b.ey += (wantY - b.ey) * k;
  if (!r.ld) b.ey = 0;
  // stepping on or off something that moves: ease out the jump in where it stands, never a pop
  const nx = at.x + b.ex, ny = at.y + b.ey, carrier = r.rope || r.on;
  if (carrier !== b.on && !cut) { b.cx = b.x - nx; b.cy = b.y - ny; }
  b.on = carrier;
  const e = Math.exp(-dt * tu.buddyEase);
  b.cx *= e; b.cy *= e;
  if (Math.abs(b.cx) < 0.5) b.cx = 0;
  if (Math.abs(b.cy) < 0.5) b.cy = 0;
  const ox = b.x;
  b.x = nx + b.cx; b.y = ny + b.cy;
  b.vx = r.vx + (dt > 0 ? (b.ex - ex0) / dt : 0);
  b.vy = r.vy; b.onGround = r.onGround && !b.cy; b.gliding = r.gliding; b.flip = r.flip; b.hidden = r.hidden;
  if (b.hint) b.facing = Math.sign(goal.x - hx || 1);
  else if (r.onGround && Math.abs(b.x - ox) < 0.5) b.facing = p.facing; // standing: looks the way the hero looks
  else b.facing = r.facing;
}
