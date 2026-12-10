// Sculpture by the Sea drawings (Cottesloe Beach, level 13): stacked cubes, a giant ring half buried in the sand, a
// mirror wave on two posts and a big bright crab on its legs. Our own invented shapes, drawn in code, never copies of
// real artworks. sculpture.js finds them; game.js calls drawSculpture with its canvas context, before the water.
// Each one is drawn seen from a little above: its top faces show as a lit band DEPTH px tall over the standing
// surface, so a cat standing on a step of the ring's round band sits on that band, not in front of it.
import { TUNING } from './hero.js';

const T = TUNING.tile;
const DEPTH = 12;
const TAU = Math.PI * 2;

export function drawSculpture(c, s, t) {
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (s.kind === 'cubes') drawCubes(c, s, t);
  else if (s.kind === 'ring') drawRing(c, s, t);
  else if (s.kind === 'wave') drawWave(c, s, t);
  else drawCrab(c, s, t);
  c.restore();
}

// The sculpture's box in px, for culling: a little wider than its tiles (top faces, posts, legs).
export function sculptBox(s) {
  return { x0: s.x0 * T - 24, x1: (s.x1 + 1) * T + 24, y0: s.y0 * T - DEPTH - 4, y1: s.bed * T + 4 };
}

// A bright sweep of light across whatever is clipped, once every 4.5 s (ph staggers the sculptures).
function glint(c, x0, y0, x1, y1, t, ph) {
  const k = ((t + ph) % 4.5) / 1.1;
  if (k > 1) return;
  const h = y1 - y0, gx = x0 - h + k * (x1 - x0 + h);
  c.save();
  c.globalAlpha = 0.6 * Math.sin(k * Math.PI);
  c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(gx, y1); c.lineTo(gx + 16, y1); c.lineTo(gx + 16 + h, y0); c.lineTo(gx + h, y0); c.closePath(); c.fill();
  c.restore();
}

// A closed polygon with rounded corners (r px).
function roundPoly(c, pts, r) {
  const n = pts.length;
  c.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], m = mid(p, q);
    c.arcTo(p[0], p[1], m[0], m[1], r);
  }
  c.closePath();
}

// ---- stacked cubes: three glossy colours, each 2x2 tiles, drawn bottom first so a cube on top covers the top face
// of the one under it.
const CUBE_C = [['#ff5a9e', '#c4286e', '#ffb0d2'], ['#ffc72c', '#c98f12', '#ffe9a0'], ['#3d8ef7', '#1f58b5', '#a9ceff']];
function drawCubes(c, s, t) {
  const order = s.cubes.map((q, i) => ({ q, i })).sort((a, b) => b.q[1] - a.q[1] || a.q[0] - b.q[0]);
  for (const { q, i } of order) {
    const x = q[0] * T, y = q[1] * T, S = 2 * T, [mid, dark, lite] = CUBE_C[i % CUBE_C.length];
    c.fillStyle = lite; c.strokeStyle = dark; c.lineWidth = 2;
    c.beginPath(); c.roundRect(x + 1, y - DEPTH, S - 2, DEPTH + 6, 6); c.fill(); c.stroke(); // top face
    const g = c.createLinearGradient(x, y, x + S, y + S);
    g.addColorStop(0, lite); g.addColorStop(0.35, mid); g.addColorStop(1, dark);
    c.fillStyle = g;
    c.beginPath(); c.roundRect(x + 1, y, S - 2, S, 6); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2;                    // an inset bevel
    c.beginPath(); c.roundRect(x + 9, y + 9, S - 18, S - 18, 4); c.stroke();
    c.save(); c.beginPath(); c.roundRect(x + 1, y, S - 2, S, 6); c.clip();
    glint(c, x, y, x + S, y + S, t, i * 0.4 + q[0] * 0.05);
    c.restore();
  }
}

// ---- giant ring: a glossy red ring standing on its edge, its lower part buried in the sand. Clipped at the sand,
// with a little heap of sand where it goes in on each side.
function drawRing(c, s, t) {
  const R = ((s.x1 - s.x0 + 1) * T) / 2, cx = s.x0 * T + R, cy = s.y0 * T + R, bw = 1.25 * T, rm = R - bw / 2;
  const gy = s.bed * T;
  c.save();
  c.beginPath(); c.rect(cx - R - 8, cy - R - DEPTH - 8, 2 * R + 16, gy + 2 - (cy - R - DEPTH - 8)); c.clip();
  c.lineWidth = bw;
  for (let k = DEPTH; k > 0; k -= 3) { // the lit top of the band, stacked up behind the front face
    c.strokeStyle = k === DEPTH ? '#ffb39a' : '#ff8d6c';
    c.beginPath(); c.arc(cx, cy - k, rm, 0, TAU); c.stroke();
  }
  const g = c.createLinearGradient(0, cy - R, 0, cy + R);
  g.addColorStop(0, '#ff6b4f'); g.addColorStop(0.5, '#e4402c'); g.addColorStop(1, '#b52a1c');
  c.strokeStyle = g;
  c.beginPath(); c.arc(cx, cy, rm, 0, TAU); c.stroke();
  c.lineWidth = 2; c.strokeStyle = '#8f1f14';                                  // its edges
  c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
  c.beginPath(); c.arc(cx, cy, R - bw, 0, TAU); c.stroke();
  c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.55)';                    // a highlight along the upper left
  c.beginPath(); c.arc(cx, cy, R - bw * 0.3, -2.7, -1.2); c.stroke();
  c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.arc(cx, cy, R - bw, 0, TAU, true); c.clip();
  glint(c, cx - R, cy - R, cx + R, gy, t, 1.3);
  c.restore();
  const dy = gy - cy, dx = Math.sqrt(Math.max(0, rm * rm - dy * dy));         // sand heaps where it goes in
  for (const hx of [cx - dx, cx + dx]) {
    c.fillStyle = '#e3d3a6'; c.beginPath(); c.ellipse(hx, gy + 1, bw * 0.75, 7, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#f7efd8'; c.beginPath(); c.ellipse(hx, gy + 1, bw * 0.6, 5, 0, Math.PI, TAU); c.fill();
  }
}

// The outline of a sculpture's tiles, as polygon corners in px: along the tops left to right, down its right side,
// back along the bottoms. Works for any shape that is one run of columns, each column one run of cells.
function outline(s) {
  const top = [], bot = [];
  for (let x = s.x0; x <= s.x1; x++) {
    let a = Infinity, b = -Infinity;
    for (const [cx, cy] of s.cells) if (cx === x) { a = Math.min(a, cy); b = Math.max(b, cy + 1); }
    top.push(a); bot.push(b);
  }
  const pts = [];
  for (let i = 0; i < top.length; i++) { const x = (s.x0 + i) * T; pts.push([x, top[i] * T], [x + T, top[i] * T]); }
  for (let i = bot.length - 1; i >= 0; i--) { const x = (s.x0 + i) * T; pts.push([x + T, bot[i] * T], [x, bot[i] * T]); }
  return pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return p[0] !== q[0] || p[1] !== q[1]; });
}
const lift = (pts, k) => pts.map(([x, y]) => [x, y - k]);

// ---- mirror wave: polished steel swells rising to a crest with a curled lip, on two posts down to the sea bed.
// The steel shows the sky: pale at the top, sea blue below, with streaks of reflected light.
function drawWave(c, s, t) {
  const pts = outline(s), x0 = s.x0 * T, x1 = (s.x1 + 1) * T, y0 = s.y0 * T;
  const yb = Math.max(...pts.map((p) => p[1])), gy = s.bed * T;
  for (const px of [x0 + 1.5 * T, x1 - 2.5 * T]) {                             // posts
    c.fillStyle = '#5d7484'; c.fillRect(px - 5, yb - 4, 10, gy - yb + 6);
    c.fillStyle = '#b7c8d2'; c.fillRect(px - 3, yb - 4, 3, gy - yb + 6);
  }
  for (let k = DEPTH; k > 0; k -= 3) { c.fillStyle = k === DEPTH ? '#ffffff' : '#dff6fc'; roundPoly(c, lift(pts, k), 11); c.fill(); }
  const g = c.createLinearGradient(0, y0, 0, yb);
  g.addColorStop(0, '#f2fdff'); g.addColorStop(0.35, '#a8e3f3'); g.addColorStop(0.7, '#5ab6d6'); g.addColorStop(1, '#2f86aa');
  c.fillStyle = g; roundPoly(c, pts, 11); c.fill();
  c.lineWidth = 2.5; c.strokeStyle = '#3c6c84'; c.stroke();
  c.save(); roundPoly(c, pts, 11); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3;                     // reflected light, slanting
  for (let x = x0 + 14; x < x1; x += 38) { c.beginPath(); c.moveTo(x, yb); c.lineTo(x + 22, y0); c.stroke(); }
  c.strokeStyle = 'rgba(30,80,110,.25)'; c.lineWidth = 6;                       // and a dark reflection of the sea
  c.beginPath(); c.moveTo(x0, yb - 8); c.quadraticCurveTo((x0 + x1) / 2, yb - 22, x1, yb - 10); c.stroke();
  glint(c, x0, y0 - DEPTH, x1, yb, t, 2.6);
  c.restore();
  const lx = x1 - T / 2, ly = y0 + T / 2;                                       // the lip curls over
  c.strokeStyle = '#ffffff'; c.lineWidth = 3.5;
  c.beginPath(); c.arc(lx - 2, ly + 1, 9, -1.4, 2.4); c.stroke();
  c.beginPath(); c.arc(lx - 4, ly + 1, 4, -1.4, 2.6); c.stroke();
}

// ---- big bright crab: coral red with sunny spots, two claws held up, its shell between them, a face on the front,
// three legs a side down to the sea bed.
function drawCrab(c, s, t) {
  const X0 = s.x0 * T, X1 = (s.x1 + 1) * T, mx = (X0 + X1) / 2, gy = s.bed * T;
  const bodyY = (s.y1) * T, shellY = (s.y1 - 1) * T, clawY = s.y0 * T, by = (s.y1 + 1) * T; // rows: claws, shell, body
  c.strokeStyle = '#c8371f'; c.lineWidth = 7;                                   // legs
  for (let i = 0; i < 3; i++) for (const d of [-1, 1]) {
    const hx = mx + d * (0.8 + i * 0.6) * T, kx = hx + d * (0.4 + i * 0.15) * T, ky = by + 10 + i * 4; // feet stay in the sea
    c.beginPath(); c.moveTo(hx, by - 6); c.lineTo(kx, ky); c.lineTo(kx + d * 6, gy); c.stroke();
  }
  const claws = [s.x0, s.x1];
  const shape = (k) => {
    c.beginPath();
    c.roundRect(X0 + 3, bodyY - k, X1 - X0 - 6, T + 2, 15);                   // body
    c.roundRect(X0 + T, shellY - k, X1 - X0 - 2 * T, T + 10, [18, 18, 4, 4]); // shell
    for (const cx of claws) {
      c.roundRect(cx * T + 8, clawY + T - k, T - 16, T + 4, 6);                // arm
      c.roundRect(cx * T + 1, clawY - k, T - 2, T + 6, 13);                   // pincer
    }
  };
  for (let k = DEPTH; k > 0; k -= 3) { c.fillStyle = k === DEPTH ? '#ffc2ad' : '#ff9476'; shape(k); c.fill(); }
  const g = c.createLinearGradient(0, clawY, 0, by);
  g.addColorStop(0, '#ff8061'); g.addColorStop(0.6, '#f04f35'); g.addColorStop(1, '#c8371f');
  c.fillStyle = g; shape(0); c.fill();
  c.lineWidth = 2; c.strokeStyle = '#9c2814'; c.stroke();
  for (const cx of claws) {                                                     // the pincer's notch
    c.fillStyle = '#9c2814';
    c.beginPath(); c.moveTo(cx * T + T / 2 - 5, clawY + 1); c.lineTo(cx * T + T / 2, clawY + 9); c.lineTo(cx * T + T / 2 + 5, clawY + 1); c.closePath(); c.fill();
  }
  c.fillStyle = '#ffd23f';                                                      // sunny spots
  for (const [fx, fy, r] of [[0.28, 0.45, 5], [0.45, 0.25, 4], [0.62, 0.42, 5], [0.75, 0.22, 3.5], [0.2, 0.8, 4], [0.82, 0.78, 4.5]]) {
    c.beginPath(); c.arc(X0 + T + fx * (X1 - X0 - 2 * T), shellY + fy * (by - shellY), r, 0, TAU); c.fill();
  }
  const look = Math.sin(t * 0.9) * 2;                                           // googly eyes on the front, a smile
  for (const ex of [mx - 0.55 * T, mx + 0.55 * T]) {
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex, bodyY + 4, 7, 0, TAU); c.fill();
    c.lineWidth = 1.5; c.strokeStyle = '#9c2814'; c.stroke();
    c.fillStyle = '#26282d'; c.beginPath(); c.arc(ex + look, bodyY + 5, 3.4, 0, TAU); c.fill();
  }
  c.strokeStyle = '#7a1e0f'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(mx, bodyY + 12, 8, 0.25, Math.PI - 0.25); c.stroke();
  c.save(); shape(0); c.clip();
  glint(c, X0, clawY, X1, by, t, 3.4);
  c.restore();
}
