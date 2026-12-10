// R2f-2: storyboard B's beats 1 to 5 drawn for real: the sky and the grass, the paper page, its wobble, the cracks,
// the bulge, the tear onto a sunburst and the paper scraps flying at the child. Ported from the stopped mockup's
// concept "greet" (docs/release/r2f/r2f-mock.js: drawBackdrop, drawGround, drawWall, holePath, spray). Times and
// places come from home-intro.js. Everything is drawn in code; no image files.
import * as I from './home-intro.js';

const INK = '#2b2233', PAPER = '#fffaf0';
function rnd(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// It never changes for a given size, so it is painted once per size at device pixels and copied in each frame
// (R2f-7: the sky's dots alone were about 5,000 canvas calls a frame at 1440).
let cache = null;
export function drawBackdrop(c, L) {
  const { W, H } = L, k = c.getTransform().a, key = `${W}x${H}@${k}:${L.ground}`;
  if (cache?.key !== key) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(W * k)); cv.height = Math.max(1, Math.round(H * k));
    const g = cv.getContext('2d'); g.scale(k, k); paintBackdrop(g, L);
    cache = { key, cv };
  }
  c.drawImage(cache.cv, 0, 0, W, H);
}

function paintBackdrop(c, L) {
  const { W, H } = L;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6cc0f2'); g.addColorStop(1, '#bfe6ff');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.28)'; const st = 22;
  for (let y = 0; y < H; y += st) for (let x = (y / st) % 2 ? st / 2 : 0; x < W; x += st) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
  const top = L.ground;
  c.beginPath(); c.moveTo(-10, top + H * 0.06); c.quadraticCurveTo(W / 2, top - H * 0.04, W + 10, top + H * 0.06);
  c.lineTo(W + 10, H + 10); c.lineTo(-10, H + 10); c.closePath();
  const gg = c.createLinearGradient(0, top, 0, H); gg.addColorStop(0, '#7fd35a'); gg.addColorStop(1, '#3f9e36');
  c.fillStyle = gg; c.fill(); c.lineWidth = H * 0.01; c.strokeStyle = '#b8f28c'; c.stroke();
}

// the torn hole: a jagged star the same every frame, r its size
function holePath(c, h, r, fresh = true) {
  const n = 22, rr = rnd(7);
  if (fresh) c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = r * (i % 2 ? 0.78 + rr() * 0.12 : 1 + rr() * 0.12);
    const x = h.x + Math.cos(a) * k * 1.12, y = h.y + Math.sin(a) * k * 0.92;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
}

// the page; t is the calm loop's time (the sunburst turns with it)
export function drawPage(c, L, clock, t) {
  const p = L.page, h = L.hole, open = I.hole(clock), bul = I.bulge(clock);
  c.save();
  c.translate(I.wobble(clock) * p.w, 0);
  c.translate(h.x, h.y); c.scale(1 + bul * 0.04, 1 + bul * 0.04); c.translate(-h.x, -h.y);
  if (open > 0) { // behind the hole: a comic sunburst
    c.save(); holePath(c, h, h.r * open); c.clip();
    const g = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r * 1.2);
    g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffc928'); g.addColorStop(1, '#ff8a2a');
    c.fillStyle = g; c.fillRect(h.x - h.r * 2, h.y - h.r * 2, h.r * 4, h.r * 4);
    c.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + t * 0.15;
      c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(h.x + Math.cos(a) * h.r * 2, h.y + Math.sin(a) * h.r * 2);
      c.lineTo(h.x + Math.cos(a + 0.12) * h.r * 2, h.y + Math.sin(a + 0.12) * h.r * 2); c.fill();
    }
    c.restore();
  }
  // the paper, ruled, with the hole cut out
  c.save();
  c.beginPath(); c.rect(p.x, p.y, p.w, p.h); if (open > 0) holePath(c, h, h.r * open, false); c.clip('evenodd');
  c.fillStyle = PAPER; c.fillRect(p.x, p.y, p.w, p.h);
  const bh = p.h / 9;
  c.strokeStyle = 'rgba(43,34,51,.12)'; c.lineWidth = 2;
  for (let y = p.y + bh; y < p.y + p.h; y += bh * 0.6) { c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x + p.w, y); c.stroke(); }
  const g = I.cracks(clock); // the cracks run from the centre to the page edges
  if (g > 0) {
    const r = rnd(3), reach = Math.hypot(p.w, p.h) / 2;
    c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * Math.PI * 2 + r(), x = h.x, y = h.y; c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 4; s++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * reach * 0.25 * g; y += Math.sin(a) * reach * 0.25 * g; c.lineTo(x, y); }
      c.stroke();
    }
  }
  c.restore();
  if (open > 0) { holePath(c, h, h.r * open); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); }
  c.lineWidth = 5; c.strokeStyle = INK; c.strokeRect(p.x, p.y, p.w, p.h);
  c.restore();
}

// paper scraps flying at the child: worked out from the clock alone, so a frozen ?t= frame shows them in place
export function drawScraps(c, L, clock) {
  const a = clock - I.T.tear;
  if (a <= 0 || a >= I.T.scraps) return 0;
  const { W, H } = L, h = L.hole, r = rnd(11), m = Math.min(W, H), sz = L.page.h / 9;
  for (let i = 0; i < 28; i++) {
    const ang = r() * Math.PI * 2, sp = (0.6 + r() * 0.9) * m, rot0 = r() * 6, vr = (r() - 0.5) * 10;
    const s = (0.35 + r() * 0.4) * sz, col = r() < 0.5 ? PAPER : '#ffe9b8';
    const x = h.x + Math.cos(ang) * h.r * 0.8 + Math.cos(ang) * sp * a;
    const y = h.y + Math.sin(ang) * h.r * 0.7 + (Math.sin(ang) - 0.3) * sp * a + 0.8 * m * a * a;
    const k = 1 + a * 0.8; // toward the viewer
    c.save(); c.globalAlpha = Math.min(1, (I.T.scraps - a) / 0.4); c.translate(x, y); c.rotate(rot0 + vr * a); c.scale(k, k);
    c.beginPath(); c.roundRect(-s * 1.1, -s / 2, s * 2.2, s, 3); c.fillStyle = col; c.fill();
    c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore();
  }
  return 28;
}
