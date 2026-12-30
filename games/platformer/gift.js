// A present from a friendly animal (a quokka's gumnut, the trampoline kangaroo's heart): it flies in an arc from the
// friend to the cat, so a child sees who gave it. It follows the cat, so it always arrives. Pure logic: game.js draws it.
import { TUNING } from './hero.js';

export function newGift(kind, x, y) { return { kind, x0: x, y0: y, x, y, t: 0, k: 0 }; }

// cx, cy: the middle of the cat. Returns true on the step it arrives.
export function stepGift(g, cx, cy, dt, tu = TUNING) {
  g.t += dt;
  const k = g.k = Math.min(1, g.t / tu.giftS);
  g.x = g.x0 + (cx - g.x0) * k;
  g.y = g.y0 + (cy - g.y0) * k - Math.sin(Math.PI * k) * tu.giftArc;
  return k >= 1;
}

// ---- the trampoline kangaroo
// It hops on its mat with a heart in its pouch. The first time the cat comes near, it gives the heart (newGift), waits
// until it has arrived, then bounces off to the right over the cliff and away. The trampoline stays.
// x, y: where its feet are. state: 'hop' -> 'gave' -> 'leave' -> 'gone'. The caller sets y while it is on the mat.
export function newRooFriend(x, y) { return { x, y, vx: 0, vy: 0, state: 'hop', t: 0 }; }

// Returns 'give' on the step it hands over the heart, 'leave' on the step it sets off.
// floorAt(x, y): the top of the ground at or below y. right: the screen's right edge (px in the level).
export function stepRooFriend(r, cx, cy, dt, floorAt, right, tu = TUNING) {
  if (r.state === 'gone') return null;
  if (r.state === 'hop') {
    if (Math.abs(cx - r.x) > tu.rooGiveR || Math.abs(cy - r.y) > tu.rooGiveR) return null;
    r.state = 'gave'; r.t = 0;
    return 'give';
  }
  r.t += dt;
  if (r.state === 'gave') {
    if (r.t < tu.giftS + tu.rooStayS) return null;
    r.state = 'leave'; r.vx = tu.rooLeaveV; r.vy = tu.rooLeaveUp;
    return 'leave';
  }
  const fromY = r.y;
  r.vy += tu.gravity * dt; r.x += r.vx * dt; r.y += r.vy * dt;
  if (r.vy > 0) {
    const f = floorAt(r.x, fromY - 1);
    if (r.y >= f) { r.y = f; r.vy = floorAt(r.x + 90, f - 1) === Infinity ? tu.rooLeaveUp * 0.85 : tu.rooLeaveHop; } // a big hop over a pit
  }
  if (r.x > right + 60 || r.t > 12) r.state = 'gone';
  return null;
}

// A roo trampoline, its left end at the tile (cx, cy), with its kangaroo. The pixel gallery builds one too.
export function newTramp(cx, cy, ph, tu = TUNING) {
  return { x: cx, y: cy, w: tu.trampTiles * tu.tile, squash: 0, cool: 0, ph, roo: newRooFriend(cx + 24, cy + tu.tile - 10) };
}

// A heart for the cat: it refills a lost one, or with full hearts is one extra, until a knock or the end of the level.
export function gainHeart(p, tu = TUNING) {
  const had = p.hearts;
  p.hearts = Math.min(tu.hearts + 1, p.hearts + 1);
  return p.hearts > had;
}
