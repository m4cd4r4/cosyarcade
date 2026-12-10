// Home montage: one backdrop per game, and the few props the 3D games lend to the stage.
// Sky Hop's backdrop is the game's own (home-montage-art.js). The three 3D games get simple code-drawn
// stand-ins here for the mock; a snapshot of their real three.js models is a later step.
// Every draw(c, vw, vh, t) fills a view vw x vh logical px (vh is 450, as in Sky Hop).
import * as art from './home-montage-art.js';
import { drawHero } from './games/platformer/hero.js';
import { drawPiece } from './games/chess/pieces.js';

const INK = '#2b2233';
function hills(c, vw, base, amp, f, seed, fill) {
  c.beginPath(); c.moveTo(0, 460);
  for (let x = 0; x <= vw + 10; x += 10) c.lineTo(x, base - Math.sin(x * f + seed) * amp - Math.sin(x * f * 2.7 + seed * 2) * amp * 0.4);
  c.lineTo(vw + 10, 460); c.closePath(); c.fillStyle = fill; c.fill();
}
function sky(c, vw, vh, top, bot, sunX, sun) {
  const g = c.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(0, 0, vw, vh);
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(vw * sunX, 80, 60, 0, 7); c.fill();
  c.fillStyle = sun; c.beginPath(); c.arc(vw * sunX, 80, 42, 0, 7); c.fill();
}
function puffs(c, vw, t, y, fill) {
  for (let i = 0; i < 5; i++) {
    const x = ((i * 290 + t * 9) % (vw + 240)) - 120;
    art.drawCloud(x, y + (i * 47) % 80, 0.8 + (i % 3) * 0.2, fill, 'rgba(120,150,210,.3)');
  }
}

function kartWorld(c, vw, vh, t) {
  sky(c, vw, vh, '#7c6cf0', '#ffd9f0', 0.2, '#fff3a0');
  art.bind(c, vw, vh, t); puffs(c, vw, t, 30, '#ffffff');
  hills(c, vw, 250, 34, 0.006, 1, '#b9a4f2'); hills(c, vw, 290, 22, 0.011, 4, '#7ed0a0'); hills(c, vw, 320, 12, 0.02, 2, '#5fc47f');
  // the track winding back to a chequered arch
  const mid = (u) => vw * (0.62 - 0.34 * Math.sin(u * 3.2)) , y = (u) => 300 + u * u * 170, half = (u) => 14 + u * 120;
  for (const [k, col] of [[1.18, '#ffffff'], [1, '#666b80']]) {
    c.beginPath();
    for (let u = 0; u <= 1.001; u += 0.05) c.lineTo(mid(u) - half(u) * k, y(u));
    for (let u = 1; u >= -0.001; u -= 0.05) c.lineTo(mid(u) + half(u) * k, y(u));
    c.closePath(); c.fillStyle = col; c.fill();
  }
  c.fillStyle = '#e8452c';
  for (let u = 0.03; u < 1; u += 0.1) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mid(u) + s * half(u) * 1.02, y(u)); c.lineTo(mid(u) + s * half(u) * 1.18, y(u)); c.lineTo(mid(u + 0.05) + s * half(u + 0.05) * 1.18, y(u + 0.05)); c.lineTo(mid(u + 0.05) + s * half(u + 0.05) * 1.02, y(u + 0.05)); c.closePath(); c.fill(); }
  const ax = mid(0.12), ay = y(0.12), aw = half(0.12) * 1.5;
  c.fillStyle = INK; c.fillRect(ax - aw - 4, ay - 62, 5, 62); c.fillRect(ax + aw, ay - 62, 5, 62);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#ffffff' : INK; c.fillRect(ax - aw + i * (aw * 2 / 12), ay - 64 + j * 9, aw * 2 / 12 + 0.5, 9); }
}

// Pebble Isle's island, in world units (450 tall), x from the island's centre (cx, a share of the view's width). The
// home's horse strolls on it (home-intro-cats.js, home-intro.js stroll), so its path comes from these numbers too:
// move the grass and the path moves with it.
export const ISLE = {
  cx: 0.56,
  layers: [[250, 46, 330, '#f3e3b8'], [205, 60, 308, '#7ed06a'], [150, 52, 292, '#5fc45a']], // [rx, ry, y, colour]: beach, grass, top
  palms: [[-130, 80], [-60, 110], [95, 95], [150, 70]], palmFoot: 300,                       // [dx, trunk height]
  // the horse's walk: feet on the grass at y, between x0 and x1 (the right end stops short of the home's page, which
  // covers the panel's right edge on a laptop); stride: ground covered per leg swing, so the horse is scaled to it (a
  // pony a little under the palms); speed in units a second; pauses between walks, in turn
  // home-rulings (2026-12-07, "At least 28 px"): minPx, the least the horse stands on screen (isleWalk); tall, its
  // height in strides (the model's own, checked in tests/home-stroll.test.mjs)
  walk: { y: 326, x0: -150, x1: 118, stride: 30, speed: 34, pauses: [1.6, 3.4, 2.2, 4.2], shadow: 36, minPx: 28, tall: 3 },
};
// The walk in a panel drawn k screen px per island unit. On a small panel (a phone) the horse would stand under minPx,
// so its stride grows until it stands minPx tall (the stride sizes it), its shadow with it, and the path's ends draw in
// by the shadow's growth so the shadow stays on the grass. On a bigger panel it is the island's own walk.
export function isleWalk(k) {
  const w = ISLE.walk, g = w.minPx / (w.tall * w.stride * k);
  if (!(g > 1)) return w;
  const pull = w.shadow * (g - 1);
  return { ...w, stride: w.stride * g, shadow: w.shadow * g, x0: w.x0 + pull, x1: w.x1 - pull };
}
// the grass's half-width at height y (0 off the grass), for the path's ends and its test
export function isleGrassHalf(y) { const [rx, ry, gy] = ISLE.layers[1], d = (y - gy) / ry; return Math.abs(d) >= 1 ? 0 : rx * Math.sqrt(1 - d * d); }

function isleWorld(c, vw, vh, t) {
  sky(c, vw, vh, '#39b5ee', '#e2f8ff', 0.84, '#fff4b0');
  art.bind(c, vw, vh, t); puffs(c, vw, t, 24, '#ffffff');
  c.fillStyle = '#1aa6d9'; c.fillRect(0, 285, vw, 180);
  c.strokeStyle = '#c9f3ff'; c.lineWidth = 2.5; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = ((i * 97 + t * 7) % (vw + 40)) - 20, y = 296 + (i * 29) % 110; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y); c.stroke(); }
  // the island: pebble beach, a round green top, a few palms and a hut
  const cx = vw * ISLE.cx;
  for (const [rx, ry, dy, col] of ISLE.layers) { c.beginPath(); c.ellipse(cx, dy, rx, ry, 0, 0, 7); c.fillStyle = col; c.fill(); }
  for (const [dx, h] of ISLE.palms) palm(c, cx + dx, ISLE.palmFoot, h / 60);
  c.fillStyle = '#f6e0b0'; c.fillRect(cx + 10, 262, 44, 30); c.fillStyle = '#e8452c'; c.beginPath(); c.moveTo(cx + 2, 264); c.lineTo(cx + 32, 240); c.lineTo(cx + 62, 264); c.closePath(); c.fill();
  c.fillStyle = '#b8b0a6'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(cx - 220 + i * 34, 352 + (i % 3) * 5, 7, 4.5, 0, 0, 7); c.fill(); }
}

// Sky Hop: the game's own Cottesloe backdrop, held where the teahouse shows, drifting a little.
function skyhopWorld(c, vw, vh, t) {
  art.bind(c, vw, vh, t);
  art.drawBackground('cottesloe', -1333 + (vw * 0.22) / 0.3 + Math.sin(t * 0.25) * 30, 0);
}

// Chess: a giant chequered meadow running back to the hills, as the game's own board colours.
function chessWorld(c, vw, vh, t) {
  sky(c, vw, vh, '#7fcdf7', '#e4f6ff', 0.78, '#fff3a0');
  art.bind(c, vw, vh, t); puffs(c, vw, t, 26, '#ffffff');
  hills(c, vw, 262, 26, 0.007, 3, '#a9e08f'); hills(c, vw, 286, 14, 0.015, 1, '#86cf6e');
  const top = 280, bot = 470, cx = vw * 0.5, w0 = vw * 0.32, w1 = vw * 1.25, rows = 8;
  for (let r = 0; r < rows; r++) {
    const y0 = top + (bot - top) * Math.pow(r / rows, 1.6), y1 = top + (bot - top) * Math.pow((r + 1) / rows, 1.6);
    const a0 = w0 + (w1 - w0) * ((y0 - top) / (bot - top)), a1 = w0 + (w1 - w0) * ((y1 - top) / (bot - top));
    for (let f = 0; f < 8; f++) {
      c.beginPath();
      c.moveTo(cx - a0 / 2 + (a0 * f) / 8, y0); c.lineTo(cx - a0 / 2 + (a0 * (f + 1)) / 8, y0);
      c.lineTo(cx - a1 / 2 + (a1 * (f + 1)) / 8, y1); c.lineTo(cx - a1 / 2 + (a1 * f) / 8, y1); c.closePath();
      c.fillStyle = (r + f) % 2 ? '#fdf1d2' : '#93cf7f'; c.fill();
    }
  }
  drawPiece(c, 'r', vw * 0.36, 300, 46, { t }); drawPiece(c, 'b', vw * 0.62, 302, 50, { t });
}

// band: the diagonal ground the cast stands on (fill, the lighter strip along its top).
export const WORLDS = {
  skyhop: { draw: skyhopWorld, band: ['#f4e7c4', '#fffaf0'] },
  kart: { draw: kartWorld, band: ['#5fc47f', '#b8f2a0'] },
  isle: { draw: isleWorld, band: ['#f3e3b8', '#fff6da'] },
  chess: { draw: chessWorld, band: ['#93cf7f', '#fdf1d2'] },
};

// ---------------------------------------------------------------- props (feet at 0, 0; about cat-sized)
export function palm(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  c.strokeStyle = '#8a5a2c'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -34, 2, -60); c.stroke();
  c.strokeStyle = '#b98850'; c.lineWidth = 4; c.stroke();
  for (const a of [-2.7, -2.1, -1.5, -0.9, -0.3]) {
    c.beginPath(); c.moveTo(2, -60); c.quadraticCurveTo(2 + Math.cos(a) * 26, -66 + Math.sin(a) * 22, 2 + Math.cos(a) * 40, -52 + Math.sin(a) * 16);
    c.lineWidth = 10; c.strokeStyle = '#2f8a3c'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#5fcf5a'; c.stroke();
  }
  c.restore();
}
function wheel(c, x) {
  c.beginPath(); c.arc(x, -8, 9, 0, 7); c.fillStyle = '#26262e'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#000'; c.stroke();
  c.beginPath(); c.arc(x, -8, 3.5, 0, 7); c.fillStyle = '#d7dbe6'; c.fill();
}
function box(c, x, y, w, h, r, fill, stroke) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.lineWidth = 2.5; c.strokeStyle = stroke; c.stroke();
}
const sit = (c, id, y) => drawHero(c, id, { x: -2, y, facing: 1, t: 0.4, vx: 0, vy: 0, onGround: true, scale: 1 });
// A block kart with a cat at the wheel (Block Kart).
export function kartCat(c, id, col, dark) {
  sit(c, id, -16);
  box(c, -34, -27, 14, 8, 3, dark, INK);                    // rear wing
  box(c, -32, -22, 68, 16, 7, col, INK);                    // body
  box(c, 22, -19, 18, 11, 5, dark, INK);                    // nose
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -14, 5.5, 0, 7); c.fill();
  wheel(c, -20); wheel(c, 24);
}
export function cone(c) {
  c.beginPath(); c.moveTo(-9, -4); c.lineTo(-3, -34); c.lineTo(3, -34); c.lineTo(9, -4); c.closePath(); c.fillStyle = '#ff8a2a'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#8a3a08'; c.stroke();
  c.fillStyle = '#fff'; c.fillRect(-6, -22, 12, 6);
  box(c, -14, -5, 28, 6, 2, '#ff8a2a', '#8a3a08');
}
