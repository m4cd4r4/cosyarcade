// Cottesloe Terraces drawings (level 14): limestone block walls under the lawn, ladders, drain tunnels, sunbathers,
// picnic baskets and sandwiches, seagulls on beach light poles, chips, beach balls and umbrella trampolines.
// Our own simple shapes, drawn in code. The logic is in terraces.js; game.js calls these with its canvas context.
import { TUNING } from './hero.js';

const T = TUNING.tile;
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const dot = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };

// Mortar lines over one '#' tile: two courses of limestone blocks, each course offset by half a block.
export function limestoneBlocks(c, x, y, tx, ty) {
  c.strokeStyle = 'rgba(120,98,58,.45)'; c.lineWidth = 1.5;
  for (let r = 0; r < 2; r++) {
    const yy = y + r * 16, off = ((ty * 2 + r) % 2) * 10;
    c.beginPath(); c.moveTo(x, yy + 16); c.lineTo(x + T, yy + 16); c.stroke();
    for (let bx = off - 20; bx < T; bx += 20) if (bx > 0) { c.beginPath(); c.moveTo(x + bx, yy); c.lineTo(x + bx, yy + 16); c.stroke(); }
  }
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 2, y + 2, T - 4, 3);
  c.fillStyle = 'rgba(150,120,70,.25)'; // a few shell pits in the stone
  const h = (tx * 73856093) ^ (ty * 19349663);
  dot(c, x + 6 + (h & 15), y + 9 + ((h >> 4) & 7), 1.6, c.fillStyle); dot(c, x + 24 - ((h >> 7) & 7), y + 24, 1.3, c.fillStyle);
}

// A stone step ('e'): a pale limestone slab with a worn top, no lawn.
export function drawStep(c, x, y) {
  c.fillStyle = '#d9cba0'; c.fillRect(x, y, T, T);
  c.fillStyle = '#f2e9cc'; c.fillRect(x, y - 2, T, 7);
  c.fillStyle = '#b8a674'; c.fillRect(x, y + 5, T, 2);
  c.strokeStyle = 'rgba(120,98,58,.45)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(x + 16, y + 7); c.lineTo(x + 16, y + T); c.moveTo(x, y + 20); c.lineTo(x + T, y + 20); c.stroke();
}

// A ladder: two galvanised rails standing a little above the top rung, rungs every 8 px.
export function drawLadder(c, ld) {
  const x0 = ld.x + 5, x1 = ld.x + T - 5, top = ld.top - 12, bot = ld.bot;
  c.lineCap = 'round';
  c.strokeStyle = '#4f5964'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(x0, top); c.lineTo(x0, bot); c.moveTo(x1, top); c.lineTo(x1, bot); c.stroke();
  c.strokeStyle = '#c3ccd5'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(x0, top); c.lineTo(x0, bot); c.moveTo(x1, top); c.lineTo(x1, bot); c.stroke();
  c.strokeStyle = '#4f5964'; c.lineWidth = 4;
  for (let y = ld.top + 2; y < bot - 2; y += 8) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
  c.strokeStyle = '#e3e8ee'; c.lineWidth = 1.5;
  for (let y = ld.top + 2; y < bot - 2; y += 8) { c.beginPath(); c.moveTo(x0 + 1, y - 1); c.lineTo(x1 - 1, y - 1); c.stroke(); }
}

// A drain: the concrete pipe mouth in the lawn, and the round outlet in the foot of the lower wall.
export function drawDrain(c, d, t) {
  const mx = d.x + d.w / 2, my = d.y - 1, rx = d.w / 2 - 3;
  c.fillStyle = '#8d8a80'; c.beginPath(); c.ellipse(mx, my, rx + 3, 9, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c9c5b8'; c.beginPath(); c.ellipse(mx, my - 2, rx + 2, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#26282d'; c.beginPath(); c.ellipse(mx, my - 2, rx - 4, 5, 0, 0, Math.PI * 2); c.fill();
  if (d.used > 0) { c.fillStyle = `rgba(255,255,255,${(d.used * 1.5).toFixed(2)})`; c.beginPath(); c.ellipse(mx, my - 2, rx, 7, 0, 0, Math.PI * 2); c.fill(); }
  const ox = d.ox - 4, oy = d.oy - 15;
  c.fillStyle = '#8d8a80'; c.beginPath(); c.arc(ox, oy, 15, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c9c5b8'; c.beginPath(); c.arc(ox, oy, 13, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#26282d'; c.beginPath(); c.arc(ox, oy, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(120,200,255,.5)'; c.fillRect(ox - 6, oy + 6, 12, 2 + Math.sin(t * 3) * 0.8); // a trickle
}

// A bobbing arrow over the cat: up at a ladder, down on a drain mouth (no reading needed).
export function drawHintArrow(c, x, y, dir, t) {
  const b = Math.sin(t * 6) * 3, yy = y + b;
  c.save(); c.translate(x, yy); if (dir > 0) c.scale(1, -1);
  c.fillStyle = '#ffffff'; c.strokeStyle = '#2b3a55'; c.lineWidth = 3; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, -10); c.lineTo(10, 2); c.lineTo(4, 2); c.lineTo(4, 10); c.lineTo(-4, 10); c.lineTo(-4, 2); c.lineTo(-10, 2); c.closePath();
  c.stroke(); c.fill();
  c.restore();
}

const TOWELS = [['#ff6f91', '#ffffff'], ['#3d8be0', '#ffd23f'], ['#5fd3a0', '#ffffff'], ['#ff9a3c', '#fff1c2']];
const SKIN = ['#e0b48a', '#8a5a3c', '#c98f62', '#f0caa0'];
const SUIT = ['#e2574c', '#2f6fb8', '#f2b233', '#7a4fd0'];

// A sunbather: lying on a striped towel; bumped, they sit up and frown, with a little grey cloud over their head.
export function drawBather(c, b, t) {
  const k = Math.abs(Math.round(b.ph * 10)) % 4, gy = b.y + b.h, [t1, t2] = TOWELS[k];
  c.fillStyle = t1; rr(c, b.x - 2, gy - 4, b.w + 4, 4, 1.5); c.fill();
  c.fillStyle = t2; for (let s = 0; s < b.w + 4; s += 10) c.fillRect(b.x - 2 + s, gy - 4, 4, 4);
  const skin = SKIN[k], suit = SUIT[(k + 1) % 4], hx = b.x + b.w - 8;
  if (b.sit > 0) { // sitting up: legs along the towel, body upright, a frown
    c.fillStyle = skin; rr(c, b.x + 4, gy - 9, b.w - 22, 5, 2.5); c.fill();
    c.fillStyle = suit; rr(c, hx - 7, gy - 22, 11, 16, 4); c.fill();
    dot(c, hx - 1.5, gy - 28, 6, skin);
    c.strokeStyle = '#3a2a20'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(hx - 1.5, gy - 24, 2.4, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); // frown
    dot(c, hx - 3.5, gy - 29, 1, '#3a2a20'); dot(c, hx + 0.5, gy - 29, 1, '#3a2a20');
    const cy = gy - 44 + Math.sin(t * 8) * 1.5; // the grumble: a small grey cloud
    c.fillStyle = '#9aa3ad'; dot(c, hx - 6, cy, 5, '#9aa3ad'); dot(c, hx + 1, cy - 3, 6, '#9aa3ad'); dot(c, hx + 7, cy, 4.5, '#9aa3ad');
    c.fillRect(hx - 6, cy, 13, 4.5);
  } else { // lying down, sunglasses on, one arm behind the head
    c.fillStyle = skin; rr(c, b.x + 3, gy - 12, b.w - 14, 9, 4.5); c.fill();
    c.fillStyle = suit; rr(c, b.x + 16, gy - 14, 20, 11, 4); c.fill();
    c.strokeStyle = skin; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx - 12, gy - 11); c.lineTo(hx - 4, gy - 17); c.lineTo(hx + 2, gy - 15); c.stroke();
    dot(c, hx, gy - 10, 7, skin);
    c.fillStyle = '#5a3a24'; c.beginPath(); c.arc(hx + 1, gy - 11, 7, Math.PI * 0.95, Math.PI * 1.75); c.lineTo(hx + 1, gy - 11); c.fill(); // hair
    c.fillStyle = '#1f2630'; c.fillRect(hx - 1, gy - 14, 8, 3);
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.7; dot(c, hx + 4, gy - 13, 1, '#ffffff'); c.globalAlpha = 1;
    c.strokeStyle = '#b5573a'; c.lineWidth = 1.5; c.beginPath(); c.arc(hx + 2, gy - 8, 2.4, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); // smile
  }
}

// A picnic basket: wicker, a gingham cloth peeking out, a handle; the lid flips back once it has been opened.
export function drawBasket(c, k, t) {
  const x = k.x + 2, w = k.w - 4, top = k.y + 10, bot = k.y + k.h;
  c.strokeStyle = '#6b4418'; c.lineWidth = 3; c.beginPath(); c.arc(x + w / 2, top, w / 2 - 5, Math.PI, 0); c.stroke(); // handle
  c.fillStyle = '#c98a3c'; rr(c, x, top, w, bot - top, 4); c.fill();
  c.save(); c.clip(); // the weave stays inside the basket
  c.strokeStyle = '#8a5a22'; c.lineWidth = 1.2;
  for (let s = -w; s < w; s += 6) { c.beginPath(); c.moveTo(x + s, bot); c.lineTo(x + s + (bot - top), top); c.moveTo(x + s + (bot - top), bot); c.lineTo(x + s, top); c.stroke(); }
  c.restore();
  c.strokeStyle = '#6b4418'; c.lineWidth = 2; rr(c, x, top, w, bot - top, 4); c.stroke();
  if (k.open) {
    c.save(); c.translate(x + 2, top); c.rotate(-1.1 - (k.pop > 0 ? Math.sin(k.pop * 9) * 0.2 : 0));
    c.fillStyle = '#b97a30'; rr(c, 0, -5, w, 5, 2); c.fill(); c.restore();
    c.fillStyle = '#e2574c'; c.fillRect(x + 3, top - 3, w - 6, 4);
    c.fillStyle = '#ffffff'; for (let s = 0; s < w - 6; s += 6) c.fillRect(x + 3 + s, top - 3, 3, 4);
  } else {
    c.fillStyle = '#b97a30'; rr(c, x - 1, top - 4, w + 2, 6, 2); c.fill();
    c.fillStyle = '#e2574c'; c.fillRect(x + 5, top + 1, 8, 5); c.fillStyle = '#ffffff'; c.fillRect(x + 5, top + 1, 4, 2.5); c.fillRect(x + 9, top + 3.5, 4, 2.5);
  }
}

export function drawSandwich(c, s, t) {
  const x = s.x + s.w / 2, y = s.y + s.h / 2 + (s.vy === 0 ? Math.sin(t * 3) * 2 : 0);
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2) * 0.15);
  c.lineJoin = 'round'; c.lineWidth = 2; c.strokeStyle = '#8a5a22';
  c.fillStyle = '#f3d79a'; c.beginPath(); c.moveTo(-10, 6); c.lineTo(10, 6); c.lineTo(0, -9); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#5fbf3a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-7, 2); c.lineTo(7, 2); c.stroke();
  c.strokeStyle = '#e2574c'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, -1); c.lineTo(5, -1); c.stroke();
  c.restore();
}

// A beach light pole for a seagull: a slim grey pole, a lamp head on top (the gull stands on the lamp).
export function drawGullPole(c, m) {
  const x = m.px, top = m.py, gy = m.gy;
  c.fillStyle = '#7d858e'; c.fillRect(x - 2.5, top + 6, 5, gy - top - 6);
  c.fillStyle = '#5d646c'; c.fillRect(x - 5, gy - 6, 10, 6);
  c.fillStyle = '#9aa2ab'; rr(c, x - 11, top, 22, 7, 3); c.fill();
  c.fillStyle = '#fff6c0'; c.fillRect(x - 8, top + 6, 16, 2);
}

// A silver gull: white head and body, grey back and wings with black tips, red legs and beak. Wings fold on the pole,
// flap when it calls, spread in a swoop; its head bobs when it pecks at chips.
export function drawGull(c, m, t) {
  const f = m.facing || -1, st = m.state;
  c.save(); c.translate(m.x, m.y); c.scale(f, 1);
  const peck = st === 'peck' ? Math.max(0, Math.sin(t * 14)) * 5 : 0;
  if (st === 'perch' || st === 'peck') { c.strokeStyle = '#e2574c'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -2); c.lineTo(-2, 0); c.moveTo(3, -2); c.lineTo(3, 0); c.stroke(); }
  const flying = st === 'swoop' || st === 'back' || st === 'toChips' || st === 'warn';
  const by = st === 'perch' || st === 'peck' ? -9 : -2;
  if (flying) { // wings
    const a = st === 'swoop' || st === 'toChips' ? 0.15 : Math.sin(t * 22) * 0.9;
    for (const s of [-1, 1]) {
      c.save(); c.translate(0, by - 2); c.rotate(s * 0 + a * -1); c.scale(1, s === 1 ? 1 : 0.7);
      c.fillStyle = '#b8c0c8'; c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(-8, -14, -22, -12); c.lineTo(6, 0); c.closePath(); c.fill();
      c.fillStyle = '#1f2328'; c.beginPath(); c.moveTo(-22, -12); c.lineTo(-15, -12.5); c.lineTo(-17, -9); c.closePath(); c.fill();
      c.restore();
    }
  }
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, by, 11, 6.5, 0, 0, Math.PI * 2); c.fill(); // body
  c.strokeStyle = '#9aa2ab'; c.lineWidth = 1; c.stroke();
  if (!flying) { c.fillStyle = '#b8c0c8'; c.beginPath(); c.ellipse(-2, by - 2, 8, 4, -0.15, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1f2328'; c.fillRect(-12, by - 3, 4, 2.5); }
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-12, by); c.lineTo(-17, by - 2); c.lineTo(-12, by + 3); c.closePath(); c.fill(); // tail
  const hx = 9, hy = by - 6 + peck;
  dot(c, hx, hy, 5, '#ffffff');
  c.fillStyle = '#e2574c'; c.beginPath(); c.moveTo(hx + 4, hy - 1); c.lineTo(hx + 11, hy + 1 + peck * 0.2); c.lineTo(hx + 4, hy + 2); c.closePath(); c.fill(); // beak
  dot(c, hx + 1.5, hy - 1.5, 1.4, '#1f2328');
  if (st === 'warn') { c.strokeStyle = '#ffffff'; c.lineWidth = 2; for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(hx + 12, hy - 2, 5 + k * 5 + Math.sin(t * 20) * 1.5, -0.6, 0.6); c.stroke(); } } // the squawk
  c.restore();
}

// A paper cup of hot chips: red and white stripes, golden chips poking out.
export function drawChips(c, x, y, s = 1, t = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#f2c230';
  for (let k = -2; k <= 2; k++) { c.save(); c.translate(k * 2.6, -6); c.rotate(k * 0.18); c.fillRect(-1.4, -6, 2.8, 8); c.restore(); }
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-7, -6); c.lineTo(7, -6); c.lineTo(5, 7); c.lineTo(-5, 7); c.closePath(); c.fill();
  c.fillStyle = '#e2574c'; for (const sx of [-4.5, 0, 4.5]) { c.beginPath(); c.moveTo(sx - 1.4, -6); c.lineTo(sx + 1.4, -6); c.lineTo(sx * 0.7 + 1, 7); c.lineTo(sx * 0.7 - 1, 7); c.closePath(); c.fill(); }
  c.strokeStyle = '#8a2b22'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-7, -6); c.lineTo(7, -6); c.lineTo(5, 7); c.lineTo(-5, 7); c.closePath(); c.stroke();
  c.restore();
}

// The chips in the cat's paw, in front of it and as big as they looked on the ground. from: where they were picked up;
// k: 0-1, how far along they are from there to the paw.
export function drawChipsHeld(c, x, y, from, k, t) {
  const e = 1 - (1 - k) * (1 - k);
  const px = from ? from.x + (x - from.x) * e : x, py = from ? from.y + (y - from.y) * e - Math.sin(k * Math.PI) * 26 : y;
  drawChips(c, px, py + (k >= 1 ? Math.sin(t * 5) * 1.2 : 0), 1.3);
}

// Where a throw would land (terraces.js aimChips): dots along the arc and a ring on the ground.
export function drawChipsAim(c, aim, t) {
  c.save(); c.strokeStyle = 'rgba(43,58,85,.75)'; c.lineWidth = 1.5;
  aim.pts.forEach((q, i) => {
    if (i < 1) return; // the first dot sits on the bag itself
    dot(c, q.x, q.y, 3 + 1.4 * Math.max(0, Math.sin(t * 7 - i * 0.7)), '#ffffff'); c.stroke();
  });
  const r = 14 + Math.sin(t * 7) * 2;
  c.beginPath(); c.ellipse(aim.x, aim.y - 2, r, 5, 0, 0, Math.PI * 2); c.strokeStyle = '#2b3a55'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.stroke();
  c.restore();
}

// The button that throws, over the cat's head: the X key, or the pad's round X.
export function drawThrowKey(c, x, y, isPad, t) {
  const down = Math.sin(t * 6) > 0.3 ? 2 : 0;
  c.save(); c.translate(x, y); c.lineWidth = 2.5; c.strokeStyle = '#2b3a55';
  if (isPad) { dot(c, 0, 4, 12, '#2b3a55'); dot(c, 0, down, 11, '#3d8be0'); c.stroke(); }
  else { c.fillStyle = '#2b3a55'; rr(c, -12, -8, 24, 24, 6); c.fill(); c.fillStyle = '#ffffff'; rr(c, -12, -12 + down, 24, 23, 6); c.fill(); c.stroke(); }
  c.strokeStyle = isPad ? '#ffffff' : '#2b3a55'; c.lineWidth = 3.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-4, down - 4); c.lineTo(4, down + 4); c.moveTo(4, down - 4); c.lineTo(-4, down + 4); c.stroke();
  c.restore();
}

// Chips thrown on the lawn: the cup tipped over, chips spilt in front of it.
export function drawChipsDown(c, ch, t) {
  if (ch.state === 'fly') { c.save(); c.translate(ch.x + ch.w / 2, ch.y + ch.h / 2); c.rotate(t * 10); drawChips(c, 0, 0, 0.9); c.restore(); return; }
  const x = ch.x + ch.w / 2, gy = ch.y + ch.h, left = 1 - ch.t / TUNING.chipsS;
  c.fillStyle = '#f2c230';
  for (let k = 0; k < Math.ceil(6 * left); k++) { c.save(); c.translate(x - 10 + k * 4, gy - 1.5); c.rotate(k * 0.9); c.fillRect(-3, -1, 6, 2.4); c.restore(); }
  c.save(); c.translate(x + 9, gy - 5); c.rotate(1.3); drawChips(c, 0, 0, 0.7); c.restore();
}

const BALL_C = ['#e2574c', '#ffd23f', '#3d8be0', '#ffffff', '#5fd3a0', '#ffffff'];
export function drawBall(c, b) {
  c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
  for (let k = 0; k < 6; k++) { c.fillStyle = BALL_C[k]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, b.r, (k / 6) * Math.PI * 2, ((k + 1) / 6) * Math.PI * 2); c.closePath(); c.fill(); }
  dot(c, 0, 0, 3.5, '#ffffff');
  c.restore();
  c.strokeStyle = '#2b3a55'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(b.x - 4, b.y - 5, 4, 2.5, -0.6, 0, Math.PI * 2); c.fill();
}

// The ball spawner: a mesh beach bag full of balls, slumped on the top tier.
export function drawBallBag(c, sp, t) {
  const x = sp.x + T / 2, gy = sp.y + T, wob = sp.t > TUNING.ballEveryS - 0.3 ? Math.sin(t * 40) * 1.5 : 0;
  for (const [dx, dy, col] of [[-6, -8, '#ffd23f'], [6, -9, '#3d8be0'], [0, -18, '#e2574c']]) dot(c, x + dx + wob, gy + dy, 8, col);
  c.strokeStyle = 'rgba(40,60,90,.7)'; c.lineWidth = 1;
  for (let k = -12; k <= 12; k += 4) { c.beginPath(); c.moveTo(x + k + wob, gy); c.lineTo(x + k * 0.6 + wob, gy - 26); c.stroke(); }
  for (let k = 0; k < 26; k += 5) { c.beginPath(); c.moveTo(x - 13 + wob, gy - k); c.lineTo(x + 13 + wob, gy - k); c.stroke(); }
  c.strokeStyle = '#2f6fb8'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 8 + wob, gy - 26); c.quadraticCurveTo(x + wob, gy - 36, x + 8 + wob, gy - 26); c.stroke();
}

const UMB_C = [['#e2574c', '#ffffff'], ['#3d8be0', '#ffffff'], ['#ffd23f', '#ff6f91'], ['#5fd3a0', '#ffffff']];
// An umbrella trampoline: a striped canopy on a pole stuck in the lawn; it squashes when the cat lands.
export function drawUmbrella(c, u) {
  const cx = u.x + u.w / 2, top = u.y, sq = u.squash, h = 18 * (1 - 0.45 * sq), [a, b] = UMB_C[Math.abs(Math.round(u.ph)) % 4];
  c.strokeStyle = '#5a5f66'; c.lineWidth = 4; c.beginPath(); c.moveTo(u.poleX, top - 2); c.lineTo(u.poleX + 3, u.gy); c.stroke();
  c.strokeStyle = '#c9ced4'; c.lineWidth = 2; c.beginPath(); c.moveTo(u.poleX, top - 2); c.lineTo(u.poleX + 3, u.gy); c.stroke();
  const n = 6, w = u.w + 8 * sq, x0 = cx - w / 2;
  for (let k = 0; k < n; k++) {
    const xa = x0 + (k / n) * w, xb = x0 + ((k + 1) / n) * w;
    c.fillStyle = k % 2 ? b : a;
    c.beginPath(); c.moveTo(cx, top - h); c.lineTo(xa, top + 4); c.quadraticCurveTo((xa + xb) / 2, top + 9, xb, top + 4); c.closePath(); c.fill();
  }
  c.strokeStyle = '#2b3a55'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x0, top + 4); c.quadraticCurveTo(cx - w * 0.3, top - h * 0.9, cx, top - h); c.quadraticCurveTo(cx + w * 0.3, top - h * 0.9, x0 + w, top + 4); c.stroke();
  dot(c, cx, top - h - 2, 3, '#2b3a55');
}
