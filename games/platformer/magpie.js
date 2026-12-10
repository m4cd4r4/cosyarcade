// Swooping magpies and the bike helmet (Sky Hop wave 3 step 9). A magpie sits on a post. When the cat
// comes near, it flaps and calls (the warning), then swoops down through the spot where the cat is at the
// end of the warning, and climbs back to its post. A cat that keeps moving is gone from that spot: the
// magpie misses. A cat that stops is hit. A bike helmet with cable ties on top blocks every swoop: the
// magpie bonks off it and flies home. A magpie is never knocked out (stomps, boomerangs and the opal pass
// it by); a shimmering cat is safe like a helmeted one. A knock or a fall loses the helmet.
// Pure logic, no drawing: game.js draws them, tests/skyhop-magpie.test.mjs proves the timing is fair.
import { TUNING } from './hero.js';

// x, y = the top of the post, where the magpie's feet are.
export function newMagpie(x, y, ph = 0, diff = 1, tu = TUNING) {
  const mul = tu.diffMag[Math.max(1, Math.min(5, diff)) - 1];
  return { px: x, py: y, x, y, state: 'perch', t: 0, cool: 0, ph, swoopS: tu.magSwoopS / mul, warnS: tu.magWarnS / mul, facing: -1, flap: 0 };
}

// Moves the magpie. cx, cy = the cat's middle. Returns 'warn' or 'swoop' on the step that state starts.
export function stepMagpie(m, cx, cy, dt, tu = TUNING) {
  m.t += dt;
  if (m.state === 'perch') {
    m.x = m.px; m.y = m.py;
    if (m.cool > 0) { m.cool -= dt; return null; }
    if (Math.abs(cx - m.px) < tu.magRange && cy > m.py && cy - m.py < tu.magReachY) {
      m.state = 'warn'; m.t = 0; m.facing = Math.sign(cx - m.px) || 1;
      return 'warn';
    }
    return null;
  }
  if (m.state === 'warn') {
    m.facing = Math.sign(cx - m.px) || m.facing;
    if (m.t < m.warnS) return null;
    // aim: through the cat's middle now, out the far side to the post's height. Bezier P0 (post),
    // P1 (control), P2 (mirror of the post through the aim point); x moves evenly, y dips to the aim.
    m.state = 'swoop'; m.t = 0;
    m.ax = cx; m.ay = cy;
    m.ex = 2 * cx - m.px; m.ey = m.py;
    m.facing = Math.sign(cx - m.px) || m.facing;
    return 'swoop';
  }
  if (m.state === 'swoop') {
    const u = Math.min(1, m.t / m.swoopS);
    m.x = m.px + (m.ex - m.px) * u;
    m.y = m.py + 4 * u * (1 - u) * (m.ay - m.py);
    if (u >= 1) { m.state = 'back'; m.t = 0; }
    return null;
  }
  // back: straight home to the post, then a rest before it can swoop again
  const dx = m.px - m.x, dy = m.py - m.y, d = Math.hypot(dx, dy), s = tu.magBackV * dt;
  if (d <= s) { m.state = 'perch'; m.t = 0; m.cool = tu.magCool; m.x = m.px; m.y = m.py; return null; }
  m.x += (dx / d) * s; m.y += (dy / d) * s;
  m.facing = Math.sign(dx) || m.facing;
  return null;
}

// True when a swooping magpie touches a box {x, y, w, h}. Only the swoop is dangerous.
export function magpieHits(m, b, tu = TUNING) {
  if (m.state !== 'swoop') return false;
  const r = tu.magR;
  return m.x + r > b.x && m.x - r < b.x + b.w && m.y + r > b.y && m.y - r < b.y + b.h;
}

// The swoop met a helmet (or a shimmering cat): it bounces up off it and flies home.
export function bonkMagpie(m) { m.state = 'back'; m.t = 0; m.y -= 6; }

// ---- the bike helmet
export function newHelmet(x, y, ph = 0) { return { x, y, got: false, ph }; }

export function takeHelmet(h, p) {
  if (h.got) return false;
  h.got = true;
  p.helmet = true;
  return true;
}

export const blocksSwoop = (p) => !!p.helmet;

// A knock or a fall: the helmet comes off.
export function helmetOff(p) { p.helmet = false; }
