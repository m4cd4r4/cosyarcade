// R2f-4: storyboard B's four torn-paper panels, one per game, drawn by the games' own code: each world's picture
// (home-montage-worlds.js), Sky Hop's ship, Chess's board and knight, the kart. They slide in from the sides on
// beats 8 and 9 and keep a calm loop once settled (the rope swings, the kart idles, the knight bounces); a tapped
// panel plays its moment (beat 11). Pebble Isle's horse is 3D (home-intro-cats.js). Ported from the stopped mockup
// (docs/release/r2f/r2f-mock.js: tornPath, drawPanel, BACKS, ACTS); times from home-intro.js. No image files.
import * as I from './home-intro.js';
import * as M from './home-motion.js';
import { WORLDS, ISLE, isleWalk, kartCat, cone } from './home-montage-worlds.js';
import { drawPiece } from './games/chess/pieces.js';
import { drawShip } from './games/platformer/pirate-draw.js';

const INK = '#2b2233', PAPER = '#fffaf0';

// Pebble Isle's horse on its island at loop time t, in the picture's world units: its walk (home-intro.js stroll) on
// the path the island's numbers give (ISLE.walk, grown to its floor on a small panel: isleWalk), kept inside the
// picture's width vw. The 3D horse (home-intro-cats.js) and its shadow here both read it, so they never part.
// view: the panel's picture (home-intro.js panelView: vw, and k, screen px per unit).
export function isleHorse(view, t) {
  const walk = isleWalk(view.k), cx = ISLE.cx * view.vw, room = walk.shadow + 8;
  const s = I.stroll(t, walk, I.strollPath(walk, room - cx, view.vw - cx - room));
  return { ...s, wx: cx + s.x, wy: walk.y, walk };
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function rnd(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// A torn-paper outline round a w x h box, the same every frame (seeded).
function tornPath(c, w, h, seed, amp) {
  const r = rnd(seed), pts = [];
  const edge = (x0, y0, x1, y1) => {
    const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14));
    for (let i = 0; i < n; i++) {
      const u = i / n, nx = -(y1 - y0), ny = x1 - x0, k = Math.hypot(nx, ny);
      const j = (r() - 0.5) * amp * 2;
      pts.push([x0 + (x1 - x0) * u + (nx / k) * j, y0 + (y1 - y0) * u + (ny / k) * j]);
    }
  };
  edge(0, 0, w, 0); edge(w, 0, w, h); edge(w, h, 0, h); edge(0, h, 0, 0);
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
}

// Panel i at this clock; act: when its moment was tapped (t). Returns false while it is still off screen.
export function drawPanel(c, L, p, i, clock, t, act) {
  const tin = I.panel(i, clock);
  if (tin <= 0) return false;
  const since = t - act, on = since >= 0 && since < I.MOMENT, u = clamp(since / I.MOMENT);
  c.save();
  c.translate(p.x + p.w / 2 + (1 - tin) * p.side * L.W * 0.4, p.y + p.h / 2); c.rotate(p.rot * (2 - tin)); c.translate(-p.w / 2, -p.h / 2);
  const amp = Math.min(p.w, p.h) * 0.018;
  c.save(); c.translate(8, 9); tornPath(c, p.w, p.h, i + 3, amp); c.fillStyle = 'rgba(43,34,51,.35)'; c.fill(); c.restore();
  tornPath(c, p.w, p.h, i + 3, amp); c.fillStyle = PAPER; c.fill();
  const { m, k, vw } = I.panelView(p); // the world is drawn 450 units tall (home-intro-cats.js maps the horse the same way)
  c.save(); c.translate(m, m); tornPath(c, p.w - 2 * m, p.h - 2 * m, i + 11, amp * 0.6); c.clip();
  c.save(); c.scale(k, k); WORLDS[p.id].draw(c, vw, 450, t); BACKS[p.id]?.(c, vw, t, act, k); c.restore();
  c.restore();
  c.lineWidth = 3; c.strokeStyle = INK; tornPath(c, p.w, p.h, i + 3, amp); c.stroke();
  ACTS[p.id](c, p, m, u, on, t); // after the clip, so it breaks over the torn edge
  c.restore();
  return true;
}

// things inside the picture (clipped), in world units (450 tall)
const BACKS = {
  skyhop(c, vw, t) {
    // The ship was once hidden behind the characters. On a laptop the page covers this panel's
    // last tenth, so the ship (260 units, bow included) starts at 0.42 and shrinks if it would pass 0.88 of the width.
    const s = Math.min(1, (vw * 0.46) / 260);
    // home-polish: it rides a slow swell, rocking about its keel by uneven amounts (home-motion.js breathe)
    c.save(); c.translate(vw * 0.42 + 115 * s, 372 + M.breathe(t * 0.6, 5) * 3); c.rotate(M.breathe(t * 0.45, 2) * 0.025); c.translate(-115 * s, 0); c.scale(s, s);
    drawShip(c, { x0: 0, x1: 230, deck: -72, ground: 0 }, t);
    c.restore();
  },
  chess(c, vw) {
    const sq = 70, x0 = vw / 2 - sq * 2.5, y0 = 450 - sq * 2.3;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) {
      c.fillStyle = (r + q) % 2 ? '#7b80d6' : '#fff6da'; c.fillRect(x0 + q * sq, y0 + r * sq, sq, sq);
    }
    c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(x0, y0, sq * 5, sq * 3);
  },
  isle(c, vw, t, act, k) {
    // the horse's soft shadow on the grass, under the 3D horse; it shrinks and fades as the horse leaves the ground
    const h = isleHorse({ vw, k }, t), since = t - act, on = since >= 0 && since < I.MOMENT;
    const up = on ? Math.max(0, I.horseMoment(since / I.MOMENT).lift) : 0;
    const r = h.walk.shadow * (1 - up * 1.5) * (0.62 + 0.38 * Math.abs(Math.sin(h.yaw))); // shorter as it turns to the child
    c.fillStyle = `rgba(31,58,40,${(0.34 * clamp(1 - up * 2)).toFixed(3)})`;
    c.beginPath(); c.ellipse(h.wx, h.wy + 1, Math.max(0, r), Math.max(0, r) * 0.3, 0, 0, 7); c.fill();
  },
};

// the calm loop and the moments, in panel px (the panel's top-left is 0,0); u: 0..1 through a moment, on: one plays
const ease = I.ease;
const ACTS = {
  skyhop(c, p, m, u, on, t) {
    // a rope swings from the canopy, a tyre on the end; in its moment it swings wide over the edge.
    // z: the mockup drew this at a 360 px tall panel; smaller panels shrink it to match
    // home-polish: at rest it swings as if pushed now and then (its reach grows and dies away); the moment adds a big
    // push that swings past and back, dying to nothing, so it hands back to the rest swing with no jump. The tyre
    // follows the rope a beat late.
    const z = p.h / 360, ax = p.w * 0.32, ay = m * 0.6, len = p.h * 0.62;
    const swing = (s, v) => Math.sin(s * 1.4) * (0.2 + 0.18 * (0.5 + 0.5 * Math.sin(s * 0.31))) - 0.25
      + (v > 0 && v < 1 ? Math.sin(v * Math.PI * 3) * 1.1 * (1 - v) ** 1.5 : 0);
    const a = swing(t, on ? u : -1), lag = swing(t - 0.12, on ? u - 0.12 / I.MOMENT : -1);
    const ex = ax + Math.sin(a) * len, ey = ay + Math.cos(a) * len;
    c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 7 * z; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + ex) / 2 + 6 * z, (ay + ey) / 2, ex, ey); c.stroke();
    c.strokeStyle = '#c9965a'; c.lineWidth = 4 * z; c.stroke();
    c.beginPath(); c.ellipse(ex, ey + 14 * z, 18 * z, 22 * z, lag, 0, 7); c.lineWidth = 11 * z; c.strokeStyle = INK; c.stroke(); c.lineWidth = 7 * z; c.strokeStyle = '#3a3a46'; c.stroke();
    for (const [dx, dy, r, col] of [[-30, -6, 30, '#2f8a3c'], [8, -14, 34, '#3fa04a'], [40, -4, 26, '#5fcf5a'], [-6, 8, 22, '#5fcf5a']]) {
      c.beginPath(); c.arc(ax + dx * z, ay + dy * z, r * z, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    }
  },
  kart(c, p, m, u, on, t) {
    // the kart is in the air off the ramp, over the top-right torn edge; in its moment it jumps again
    const s = p.h / 150, rx = p.w * 0.5, ry = p.h * 0.8;
    const arc = (v) => ({ x: rx + v * p.w * 0.62, y: ry - Math.sin(Math.min(1, v) * Math.PI * 0.85) * p.h * 0.72, r: -0.5 + v * 0.55 });
    // at rest it hangs just off the ramp, lower than the mockup's 0.5, so it clears the mute and key buttons above it.
    // home-polish: at rest the engine idles and now and then revs (a squash and a hop, home-motion.js); in its moment
    // it rises easing out, drops back and overshoots its spot, and lands squashed.
    // the rest motion fades out over the moment's first tenth, so a tap mid-rev hands over with no jump
    const rev = M.hop(M.beat(t, 3.4, 0.6, 2)), fade = on ? 1 - M.smooth(u / 0.1) : 1;
    const back = on ? M.overshoot((u - 0.5) / 0.5) : 0;
    const v = 0.3 + (M.breathe(t * 1.5, 3) * 0.008 + rev.lift * 0.025) * fade + (on ? (u < 0.5 ? 1 - (1 - u / 0.5) ** 2 : 1 - back) * 0.42 : 0);
    const ks = M.squash(rev.sq * 0.6 * fade + (on ? M.hop(u).sq : 0));
    c.beginPath(); c.moveTo(rx - p.w * 0.22, ry + 10 * s); c.lineTo(rx, ry - 4 * s); c.lineTo(rx, ry + 10 * s); c.closePath();
    c.fillStyle = '#ffc928'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    for (const cx of [0.3, 0.4]) { c.save(); c.translate(p.w * cx, ry + 10 * s); c.scale(s * 0.8, s * 0.8); cone(c); c.restore(); }
    const k = arc(v);
    for (let d = 1; d <= 3; d++) { // dust puffs behind
      const q = arc(Math.max(0, v - d * 0.07));
      c.beginPath(); c.arc(q.x - 20 * s, q.y + 4 * s, (9 - d * 2) * s + 4, 0, 7); c.fillStyle = `rgba(255,246,218,${0.9 - d * 0.22})`; c.fill();
    }
    c.save(); c.translate(k.x, k.y); c.rotate(k.r); c.scale(s * 1.25 * ks.sx, s * 1.25 * ks.sy); kartCat(c, 'batman', '#e8452c', '#a22a1a'); c.restore();
  },
  isle() { /* the horse is 3D: home-intro-cats.js */ },
  chess(c, p, m, u, on, t) {
    // the knight bounces on the board; in its moment it leaps its L out of it: two up (over the top edge), one across, down
    const sq = (70 * (p.h - 2 * m)) / 450, bx = p.w / 2, by = p.h - m - sq * 0.3;
    // home-polish: at rest it hops now and then at uneven gaps (crouch, stretch, land squashed, home-motion.js); in its
    // moment it squashes before the leap and as it lands, and the last step overshoots its square and settles back
    let x = bx, y = by, sz = sq * 1.9, lift = 0, squash = 0;
    if (on) {
      if (u < 0.55) { const v = ease(u / 0.55); y = by - v * sq * 2.6; lift = Math.sin(v * Math.PI) * sq * 0.8; }
      else if (u < 0.8) { const v = M.overshoot((u - 0.55) / 0.25); y = by - sq * 2.6; x = bx + v * sq; }
      else { const v = ((u - 0.8) / 0.2) ** 2; y = by - sq * 2.6 * (1 - v); x = bx + sq * (1 - M.overshoot((u - 0.8) / 0.2)); }
      sz *= 1 + Math.sin(u * Math.PI) * 0.35;
      squash = M.hop(u).sq;
    }
    // the rest hop fades out over the moment's first tenth, so a tap mid-hop hands over with no jump
    const rest = M.hop(M.beat(t, 2.4, 0.75, 4)), fade = on ? 1 - M.smooth(u / 0.1) : 1;
    lift += rest.lift * sq * 0.35 * fade; squash += rest.sq * fade;
    // squash about the piece's base (drawPiece stands it on y)
    const k = M.squash(squash);
    c.save(); c.translate(x, y); c.scale(k.sx, k.sy);
    drawPiece(c, 'N', 0, -lift / k.sy, sz, { t, shadow: !on });
    c.restore();
  },
};
