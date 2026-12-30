// Cottesloe Terraces pieces (Perth island, level 14): the land twin of the water level. Grass tiers held by limestone
// walls step down to the sand; the cat gets about by ladders and drain tunnels, not boxes or clouds.
// Pure logic, no drawing: game.js draws them (terraces-draw.js), tests/skyhop-terraces.test.mjs proves the rules.
//  - Ladder ('x'): a column of rungs up a wall. Hold up to climb, down to climb down; nothing held, the cat hangs on.
//    The top rung is a ledge to stand on (game.js makes it a cloud tile), level with the wall's top.
//  - Drain tunnel ('D' mouth, 'O' exit): a concrete pipe mouth in a tier's lawn. Stand on it and press down: the cat
//    goes under (out of sight for drainS) and pops out of the exit, a round drain in the foot of a lower wall. The k-th
//    mouth leads to the k-th exit, left to right (the stump-and-cave idea, as a drain).
import { TUNING } from './hero.js';
import { newMagpie, stepMagpie, magpieHits } from './magpie.js';

// ---- ladders
// Each run of 'x' down one column is one ladder: x = its column's left edge, top = the top of its highest rung's tile,
// bot = the bottom of its lowest (px).
export function laddersOf(rows, T) {
  const out = [];
  for (let x = 0; x < rows[0].length; x++) {
    for (let y = 0; y < rows.length; y++) {
      if (rows[y][x] !== 'x' || (y > 0 && rows[y - 1][x] === 'x')) continue;
      let e = y; while (e + 1 < rows.length && rows[e + 1][x] === 'x') e++;
      out.push({ x: x * T, top: y * T, bot: (e + 1) * T, w: T });
    }
  }
  return out;
}

// The ladder the cat is on (its middle inside the column, its feet below the top and its head above the foot), or null.
export function ladderAt(ladders, p, tu = TUNING) {
  const cx = p.x + p.w / 2;
  for (const ld of ladders) {
    if (cx >= ld.x + tu.climbIn && cx <= ld.x + ld.w - tu.climbIn && p.y + p.h > ld.top + 0.5 && p.y < ld.bot) return ld;
  }
  return null;
}

// One step on a ladder. dir: -1 up, 1 down, 0 hang still. Returns 'top' when the feet reach the top (the cat stands on
// it), 'bottom' when they reach the foot, else null.
export function climbStep(p, ld, dir, dt, tu = TUNING) {
  p.vx = 0; p.vy = 0;
  const mid = ld.x + ld.w / 2 - p.w / 2;
  p.x += (mid - p.x) * Math.min(1, dt * tu.climbSnap);
  if (Math.abs(mid - p.x) < 0.5) p.x = mid;
  p.y += dir * tu.climbV * dt;
  if (p.y + p.h <= ld.top) { p.y = ld.top - p.h; return 'top'; }
  if (p.y + p.h >= ld.bot) { p.y = ld.bot - p.h; return 'bottom'; }
  return null;
}

// ---- drain tunnels
// Each run of 'D' along a row is one mouth (x, w px; y = the top of the ground it sits on); each 'O' is one exit (ox, oy:
// the tile the cat comes out into). Paired left to right.
export function drainsOf(rows, T) {
  const mouths = [], exits = [];
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      if (r[x] === 'D' && r[x - 1] !== 'D') { let e = x; while (r[e + 1] === 'D') e++; mouths.push({ x: x * T, y: (y + 1) * T, w: (e - x + 1) * T }); }
      if (r[x] === 'O') exits.push({ ox: x * T, oy: (y + 1) * T });
    }
  });
  if (mouths.length !== exits.length) throw new Error('drains: ' + mouths.length + ' mouths but ' + exits.length + ' exits');
  mouths.sort((a, b) => a.x - b.x); exits.sort((a, b) => a.ox - b.ox);
  return mouths.map((m, k) => ({ ...m, ...exits[k], used: 0 }));
}

// The drain whose mouth the cat stands on (on the ground, its middle over the mouth), or null.
export function drainAt(drains, p) {
  if (!p.onGround) return null;
  const cx = p.x + p.w / 2;
  for (const d of drains) if (cx >= d.x + 2 && cx <= d.x + d.w - 2 && Math.abs(p.y + p.h - d.y) < 2) return d;
  return null;
}

export function enterDrain(p, d) { p.drain = { d, t: 0 }; p.vx = 0; p.vy = 0; d.used = 0.4; }

// The cat in the tunnel: out of sight until drainS, then out of the exit standing on the lower tier. Returns 'out' then.
export function stepDrain(p, dt, tu = TUNING) {
  const k = p.drain;
  if (!k) return null;
  k.t += dt;
  p.vx = 0; p.vy = 0;
  if (k.t + 1e-9 < tu.drainS) return null;
  const T = tu.tile;
  p.x = k.d.ox + (T - p.w) / 2; p.y = k.d.oy - p.h;
  p.vx = tu.drainOutV;
  p.drain = null;
  return 'out';
}

// ---- sunbathers ('a')
// Someone lying on a towel on the lawn, 2 tiles long. A bump (walking into them) makes them sit up and grumble and
// nudges the cat back; landing on them bounces the cat off. Never a heart.
export function newBather(x, groundY, ph = 0, tu = TUNING) {
  return { x: x + 2, y: groundY - tu.batherH, w: 2 * tu.tile - 4, h: tu.batherH, sit: 0, ph };
}

export function stepBather(b, dt) { if (b.sit > 0) b.sit = Math.max(0, b.sit - dt); }

// The cat touches a sunbather: 'top' (it came down on them: bounced off), 'side' (walked into them: nudged back), or
// null (not touching, or they are still sitting up from the last bump). p.prevBottom: the cat's feet last step.
export function bumpBather(b, p, tu = TUNING) {
  if (b.sit > 0) return null;
  if (!(p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y)) return null;
  b.sit = tu.batherSitS;
  if (p.vy > 0 && p.prevBottom <= b.y + 4) { p.vy = tu.batherBounceV; p.onGround = false; return 'top'; }
  nudge(p, b.x + b.w / 2, tu);
  return 'side';
}

// Pushed back away from x (a sunbather or a beach ball), with a little hop; no heart.
export function nudge(p, x, tu = TUNING) {
  p.vx = (p.x + p.w / 2 < x ? -1 : 1) * tu.nudgeV;
  p.vy = tu.nudgeHopV;
  p.stun = tu.nudgeStunS;
  p.onGround = false;
}

// ---- picnic baskets ('P')
// A wicker basket on the lawn: solid, 1 tile wide, a hurdle to hop. Landing on its lid pops it open once, and a
// sandwich pops out (worth one gumnut).
export function newBasket(x, groundY, tu = TUNING) {
  return { x, y: groundY - tu.basketH, w: tu.tile, h: tu.basketH, open: false, pop: 0 };
}

// The cat stands on the lid: opens it the first time, returning the sandwich; else null.
export function landBasket(k, p, tu = TUNING) {
  if (k.open || !p.onGround) return null;
  if (Math.abs(p.y + p.h - k.y) > 2 || p.x + p.w <= k.x || p.x >= k.x + k.w) return null;
  k.open = true; k.pop = 1;
  const sw = 16;
  return { x: k.x + (k.w - sw) / 2, y: k.y - 10, w: sw, h: 10, vy: tu.sandwichPopV, rest: k.y - tu.sandwichRest, got: false };
}

// The sandwich flies up, then settles at its rest height and bobs there.
export function stepSandwich(s, dt, tu = TUNING) {
  if (s.vy === 0) return;
  s.vy += tu.gravity * dt; s.y += s.vy * dt;
  if (s.vy > 0 && s.y + s.h >= s.rest) { s.y = s.rest - s.h; s.vy = 0; }
}

export function takeSandwich(s, p) {
  if (s.got) return false;
  const pad = 8;
  if (!(p.x < s.x + s.w + pad && p.x + p.w > s.x - pad && p.y < s.y + s.h + pad && p.y + p.h > s.y - pad)) return false;
  s.got = true;
  return true;
}

// ---- seagulls ('m') and the chips decoy ('c')
// A gull perches on a beach light pole and swoops like a magpie (magpie.js; a swoop costs a heart). Chips are picked
// up and thrown on purpose: they land on the lawn and lie there chipsS, and every gull whose pole is within
// gullDecoyRange flies down to peck at them instead of swooping at the cat. Then the chips are gone and they fly home.
export function newGull(x, y, ph = 0, diff = 1, tu = TUNING) { return { ...newMagpie(x, y, ph, diff, tu), gull: true }; }

// The gulls go for the chips the moment they leave the cat's paw (still flying) and while they lie on the lawn, so
// chips thrown during a gull's warning call always save the cat.
const lying = (c) => c && (c.state === 'fly' || c.state === 'lie');

// One step. chips: the thrown chips (or null). Returns 'warn' / 'swoop' (magpie.js), or 'decoy' on the step a gull
// turns for the chips.
export function stepGull(m, cx, cy, chips, dt, tu = TUNING) {
  if (lying(chips) && Math.abs(chips.x + chips.w / 2 - m.px) < tu.gullDecoyRange) {
    const first = m.state !== 'toChips' && m.state !== 'peck';
    if (first) { m.state = 'toChips'; m.t = 0; }
    m.t += dt;
    const tx = chips.x + chips.w / 2, ty = chips.y + chips.h;
    if (m.state === 'toChips') {
      const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), s = tu.gullDiveV * dt;
      if (d <= s) { m.x = tx; m.y = ty; m.state = 'peck'; m.t = 0; }
      else { m.x += (dx / d) * s; m.y += (dy / d) * s; m.facing = Math.sign(dx) || m.facing; }
    }
    return first ? 'decoy' : null;
  }
  if (m.state === 'toChips' || m.state === 'peck') { m.state = 'back'; m.t = 0; }
  return stepMagpie(m, cx, cy, dt, tu);
}

export const gullHits = (m, b, tu = TUNING) => magpieHits(m, b, tu);

// Throws the chips the cat holds, forward the way it faces. Returns the flying chips, or null when it has none.
export function throwChips(p, tu = TUNING) {
  if (!p.chips) return null;
  p.chips = false;
  return bagFrom(p, tu);
}
function bagFrom(p, tu) {
  const f = p.facing < 0 ? -1 : 1, w = 14, h = 10;
  return { x: p.x + p.w / 2 - w / 2, y: p.y + 6, w, h, vx: f * tu.chipsThrowV, vy: tu.chipsThrowVy, state: 'fly', t: 0 };
}

// Where a throw from here would go: flown with the throw's own steps, so the dots never lie. Null unless the cat holds
// chips, a gull is within gullDecoyRange of the cat and the landing spot would bring a gull down.
// floorAt(x, y): the top of the ground at or below y. Returns { pts: middles of the bag on its way, x, y: where it lands }.
export function aimChips(p, gulls, floorAt, tu = TUNING) {
  if (!p.chips) return null;
  const mid = p.x + p.w / 2;
  if (!gulls.some((m) => Math.abs(m.px - mid) < tu.gullDecoyRange)) return null;
  const c = bagFrom(p, tu), pts = [], at = (x) => floorAt(x, c.y);
  for (let i = 0; i < 120; i++) {
    const r = stepChips(c, 1 / 60, at, tu);
    if (i % 4 === 3) pts.push({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
    if (r !== 'land') continue;
    const x = c.x + c.w / 2;
    return gulls.some((m) => Math.abs(x - m.px) < tu.gullDecoyRange) ? { pts, x, y: c.y + c.h } : null;
  }
  return null; // over a pit
}

// floorAt(x): the top of the ground under x (px). Returns 'land' on the step they land, 'gone' when eaten.
export function stepChips(c, dt, floorAt, tu = TUNING) {
  if (c.state === 'fly') {
    c.vy += tu.gravity * dt; c.x += c.vx * dt; c.y += c.vy * dt;
    const f = floorAt(c.x + c.w / 2);
    if (c.vy > 0 && c.y + c.h >= f) { c.y = f - c.h; c.vx = 0; c.vy = 0; c.state = 'lie'; c.t = 0; return 'land'; }
    return null;
  }
  if (c.state === 'lie') {
    c.t += dt;
    if (c.t >= tu.chipsS) { c.state = 'gone'; return 'gone'; }
  }
  return null;
}

// ---- beach balls ('R' spawner)
// The spawner sits at the top of a run of tiers and rolls a ball out to the left every ballEveryS. A ball bounces
// down each tier it drops off. A touch nudges the cat back (nudge(), no heart); landing on one bounces the cat.
// x, y of the spawner = its tile's top left; ball x, y = its middle.
export function newBallSpawner(x, y, ph = 0) { return { x, y, t: 0, ph }; }

export function stepSpawner(sp, dt, tu = TUNING) {
  sp.t += dt;
  if (sp.t + 1e-9 < tu.ballEveryS) return null;
  sp.t = 0;
  return { x: sp.x + tu.tile / 2, y: sp.y + tu.tile - tu.ballR, r: tu.ballR, vx: -tu.ballV, vy: 0, rot: 0, hit: 0, ph: sp.ph };
}

// floorAt(x): the top of the ground under x.
export function stepBall(b, dt, floorAt, tu = TUNING) {
  if (b.hit > 0) b.hit = Math.max(0, b.hit - dt);
  b.vy += tu.gravity * dt; b.x += b.vx * dt; b.y += b.vy * dt;
  b.rot += (b.vx * dt) / b.r;
  const f = floorAt(b.x);
  if (b.y + b.r >= f && b.vy > 0) {
    b.y = f - b.r;
    b.vy = b.vy > tu.ballMinBounce ? -b.vy * tu.ballBounceK : 0;
  }
}

// The cat touches a ball: 'top' (came down on it: bounced), 'side' (nudged back), or null.
export function hitBall(b, p, tu = TUNING) {
  if (b.hit > 0) return null;
  if (!(p.x < b.x + b.r && p.x + p.w > b.x - b.r && p.y < b.y + b.r && p.y + p.h > b.y - b.r)) return null;
  b.hit = tu.ballHitS;
  if (p.vy > 0 && p.prevBottom <= b.y - b.r + 6) { p.vy = tu.ballBounceV; p.onGround = false; return 'top'; }
  nudge(p, b.x, tu);
  return 'side';
}

// ---- umbrella trampolines ('u')
// A beach umbrella stuck in the lawn: a 3-tile canopy on a pole, its middle over the 'u' tile. Land on the canopy from
// above and it bounces the cat high (full height without the jump held, like the roo trampoline). From below or
// beside it is only looks: the pole never blocks.
export function newUmbrella(x, y, ph = 0, tu = TUNING) {
  const T = tu.tile;
  return { x: x + T / 2 - 1.5 * T, y: y + tu.umbDrop, w: 3 * T, poleX: x + T / 2, squash: 0, cool: 0, ph };
}

export function stepUmbrella(u, dt) {
  if (u.cool > 0) u.cool = Math.max(0, u.cool - dt);
  if (u.squash > 0) u.squash = Math.max(0, u.squash - dt * 4);
}

// The cat comes down onto the canopy: bounces it and returns true.
export function landUmbrella(u, p, tu = TUNING) {
  if (u.cool > 0 || !(p.vy > 0) || p.prevBottom > u.y + 1 || p.y + p.h < u.y) return false;
  if (p.x + p.w <= u.x + 2 || p.x >= u.x + u.w - 2) return false;
  p.y = u.y - p.h; p.vy = tu.umbV; p.onGround = false; p.boost = true;
  u.squash = 1; u.cool = tu.umbCool;
  return true;
}
