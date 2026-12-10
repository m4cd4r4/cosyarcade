// Pirate Ship drawings (level 15): the playground ship on the beach at Cottesloe (white steel ribs over brown slats,
// white picket rails, rope swags, a blank plaque, three masts with T-yardarms, a mesh cabin with a yellow door, a
// yellow wavy slide off the bow, blue rope nets), timber stumps and a grey plank, the ninja frame, seaweed flowers and
// the mermaid in her rock pool. Our own simple cartoon shapes, drawn in code, with the cats' thick dark outline.
// The logic is in pirate.js; game.js calls these with its canvas context.
import { TUNING } from './hero.js';
import { slidePoint } from './pirate.js';

const T = TUNING.tile;
const INK = '#3a2a1c'; // the outline round every shape
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const dot = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

const DRAWN_WHOLE = new Set(['9', '7', '-']);
export const isPirate = (lk) => lk === '5' || lk === '_' || DRAWN_WHOLE.has(lk);

// One tile: a timber stump ('5', its ringed top only on the highest tile) or the grey plank ('_'). The hull, frame
// bars and yardarms are drawn whole. at(dx, dy): the look of a nearby tile.
export function drawTile(c, lk, x, y, at) {
  if (DRAWN_WHOLE.has(lk)) return;
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (lk === '5') {
    const top = at(0, -1) !== '5';
    c.fillStyle = '#9a6a3c'; c.fillRect(x + 3, y + (top ? 6 : 0), T - 6, T - (top ? 6 : 0));
    c.fillStyle = '#7f5530'; c.fillRect(x + T - 11, y + (top ? 6 : 0), 8, T - (top ? 6 : 0)); // the shady side
    line(c, [[x + 11, y + 10], [x + 11, y + T]], 1.5, '#6e4826'); line(c, [[x + 18, y + 4], [x + 18, y + T - 6]], 1.5, '#6e4826');
    c.strokeStyle = INK; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x + 3, y + (top ? 6 : 0)); c.lineTo(x + 3, y + T); c.moveTo(x + T - 3, y + (top ? 6 : 0)); c.lineTo(x + T - 3, y + T); c.stroke();
    if (top) {
      c.fillStyle = '#e0b47a'; c.beginPath(); c.ellipse(x + T / 2, y + 6, T / 2 - 3, 6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = '#b8864c'; c.lineWidth = 1.2;
      for (const r of [3, 7]) { c.beginPath(); c.ellipse(x + T / 2, y + 6, r * 1.6, r * 0.55, 0, 0, Math.PI * 2); c.stroke(); }
    }
    return;
  }
  // '_': a grey plank lying across, with a bolt at each end
  rr(c, x - 1, y, T + 2, 11, 2); c.fillStyle = '#a3a9ad'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#c8cdd0'; c.fillRect(x + 1, y + 2, T - 2, 3);
  if (at(-1, 0) !== '_') dot(c, x + 5, y + 6, 1.8, '#5d6266');
  if (at(1, 0) !== '_') dot(c, x + T - 5, y + 6, 1.8, '#5d6266');
}

// A mast: a white pole from the deck up past its highest yardarm to an antenna tip; each yardarm a white T-bar the
// cat stands on.
export function drawMast(c, m) {
  c.lineCap = 'round';
  line(c, [[m.x, m.foot], [m.x, m.top - 20]], 9, INK); line(c, [[m.x, m.foot], [m.x, m.top - 20]], 5.5, '#f4f2ea');
  line(c, [[m.x, m.top - 20], [m.x, m.top - 44]], 2, INK); dot(c, m.x, m.top - 45, 3, '#e2574c');
  for (const y of m.yards) {
    rr(c, y.x0 + 1, y.y - 1, y.x1 - y.x0 - 2, 10, 5); c.fillStyle = '#f4f2ea'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#d7d4c8'; c.fillRect(y.x0 + 5, y.y + 5, y.x1 - y.x0 - 10, 2);
  }
}

// The hull: brown slats behind white steel ribs, a pointed bow on the right, rails along the deck (white pickets at
// the stern and the bow, white rope swags between), a blank brown plaque, and the mesh cabin with its yellow door.
export function drawShip(c, s, t) {
  const { x0, x1, deck, ground } = s, H = ground - deck, bow = x1 + 30;
  c.lineJoin = 'round'; c.lineCap = 'round';
  const hull = () => {
    c.beginPath(); c.moveTo(x0 - 4, deck); c.lineTo(x1, deck); c.lineTo(bow, deck - 8);
    c.quadraticCurveTo(x1 + 10, deck + H * 0.6, x1 - 18, ground); c.lineTo(x0 + 6, ground); c.quadraticCurveTo(x0 - 6, ground - H * 0.4, x0 - 4, deck); c.closePath();
  };
  hull(); c.fillStyle = '#a8683a'; c.fill();
  c.save(); hull(); c.clip();
  for (let y = deck + 10; y < ground; y += 14) { c.fillStyle = (y / 14) % 2 < 1 ? '#93582f' : '#b5753f'; c.fillRect(x0 - 10, y, bow - x0 + 20, 12); }
  for (let x = x0 + 22; x < x1 + 10; x += 44) { // white steel ribs, curving in toward the keel
    c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(x, deck); c.quadraticCurveTo(x + 6, deck + H * 0.6, x - 2, ground); c.stroke();
    c.strokeStyle = '#f4f2ea'; c.lineWidth = 5.5; c.stroke();
  }
  c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x0 - 10, ground - 12, bow - x0 + 20, 12); // shade on the sand
  c.restore();
  hull(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  // the deck edge: a white gunwale
  rr(c, x0 - 6, deck - 3, bow - x0 + 2, 8, 4); c.fillStyle = '#f4f2ea'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  // a blank brown plaque on the side
  const px = x0 + (x1 - x0) * 0.42;
  rr(c, px - 40, deck + H * 0.35, 80, 30, 6); c.fillStyle = '#7a4a26'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  rr(c, px - 34, deck + H * 0.35 + 5, 68, 20, 4); c.strokeStyle = '#c9965a'; c.lineWidth = 1.5; c.stroke();
  // rails: pickets at each end, rope swags along the middle
  const pick = (a, b) => {
    for (let x = a; x <= b; x += 11) line(c, [[x, deck - 3], [x, deck - 20]], 3.5, '#f4f2ea');
    line(c, [[a, deck - 20], [b, deck - 20]], 4, '#f4f2ea');
  };
  pick(x0, x0 + 4 * T); pick(x1 - 3 * T, x1 + 10);
  for (let x = x0 + 4 * T; x < x1 - 3 * T; x += 2 * T) {
    const e = Math.min(x + 2 * T, x1 - 3 * T);
    line(c, [[e, deck - 3], [e, deck - 22]], 4, '#f4f2ea');
    c.strokeStyle = '#fffdf6'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, deck - 19); c.quadraticCurveTo((x + e) / 2, deck - 6, e, deck - 19); c.stroke();
  }
  drawCabin(c, x1 - 6.5 * T, deck, 3.5 * T);
}

// The mesh cabin on the deck: grey posts, a see-through mesh, a flat roof, and a yellow door frame in the middle.
function drawCabin(c, x, deck, w) {
  const h = 2 * T - 4, y = deck - h;
  rr(c, x, y - 8, w, 10, 3); c.fillStyle = '#3d8be0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); // roof
  c.save(); c.globalAlpha = 0.55; c.strokeStyle = '#8b959c'; c.lineWidth = 1;
  for (let k = -h; k < w; k += 8) { c.beginPath(); c.moveTo(x + k, deck); c.lineTo(x + k + h, y); c.moveTo(x + k + h, deck); c.lineTo(x + k, y); c.stroke(); }
  c.restore();
  c.fillStyle = 'rgba(0,0,0,.04)'; c.fillRect(x, y, w, h);
  for (const px of [x + 2, x + w - 2]) { line(c, [[px, deck], [px, y]], 6, INK); line(c, [[px, deck], [px, y]], 3.5, '#9aa3a9'); }
  const dx = x + w / 2 - 12; // the yellow door frame
  c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(dx, deck); c.lineTo(dx, y + 6); c.lineTo(dx + 24, y + 6); c.lineTo(dx + 24, deck); c.stroke();
  c.strokeStyle = '#f7c531'; c.lineWidth = 4; c.stroke();
}

// The ninja frame: blue posts, grey steel bars at each level, black nets between them, yellow monkey bars on top.
export function drawFrame(c, f) {
  const { x0, x1, top, ground, levels } = f;
  c.lineCap = 'round';
  c.save(); c.strokeStyle = 'rgba(30,30,30,.55)'; c.lineWidth = 1.3; // the nets
  for (let i = 0; i < levels.length; i++) {
    const a = levels[i] + 8, b = i + 1 < levels.length ? levels[i + 1] : ground;
    for (let x = x0 + 6; x < x1 - 4; x += 10) { c.beginPath(); c.moveTo(x, a); c.lineTo(x + 5, b); c.moveTo(x + 10, a); c.lineTo(x + 5, b); c.stroke(); }
  }
  c.restore();
  for (const px of [x0 + 4, x1 - 4]) { line(c, [[px, ground], [px, top - 14]], 9, INK); line(c, [[px, ground], [px, top - 14]], 5.5, '#2f6fd0'); }
  for (const y of levels) { rr(c, x0, y, x1 - x0, 9, 3); c.fillStyle = '#a7adb2'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); }
  line(c, [[x0 + 4, top - 12], [x1 - 4, top - 12]], 6, INK); line(c, [[x0 + 4, top - 12], [x1 - 4, top - 12]], 3.5, '#f7c531');
  for (let x = x0 + 14; x < x1 - 8; x += 14) { line(c, [[x, top - 12], [x, top]], 5, INK); line(c, [[x, top - 12], [x, top]], 2.5, '#f7c531'); }
}

// A blue rope net (the playground's ladders): two side ropes, crossing ropes, knots where they meet.
export function drawNet(c, ld) {
  const x0 = ld.x + 4, x1 = ld.x + T - 4, top = ld.top - 10, bot = ld.bot;
  c.lineCap = 'round';
  for (let y = top + 6; y < bot; y += 12) {
    line(c, [[x0, y], [x1, y + 6]], 3, '#1f4f99'); line(c, [[x1, y], [x0, y + 6]], 3, '#1f4f99');
    line(c, [[x0, y], [x1, y + 6]], 1.6, '#4f8fe0'); line(c, [[x1, y], [x0, y + 6]], 1.6, '#4f8fe0');
    dot(c, (x0 + x1) / 2, y + 3, 2.4, '#1f4f99');
  }
  for (const x of [x0, x1]) { line(c, [[x, top], [x, bot]], 5, '#1f4f99'); line(c, [[x, top], [x, bot]], 2.5, '#4f8fe0'); }
}

// The slide: a yellow wavy tube following the ride's path, just under the cat's feet, a mouth at the foot.
export function drawSlide(c, s) {
  const pts = [];
  const sink = (k) => 7 - 16 * k * k; // the tube's middle below the cat's feet, rising at the foot to rest on the sand
  for (let k = 0; k <= 1.0001; k += 0.04) { const a = slidePoint(s, k); pts.push([a.x, a.y + sink(k)]); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  line(c, pts, 22, INK); line(c, pts, 17, '#f7c531');
  line(c, pts.map(([x, y]) => [x, y - 4]), 4, '#fff1a8');
  c.fillStyle = '#e0a91e'; c.strokeStyle = INK; c.lineWidth = 2.5;
  c.beginPath(); c.ellipse(s.x1 + 4, s.y1 + sink(1), 5, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  for (const k of [0.35, 0.7]) { const a = slidePoint(s, k), top = a.y + sink(k) + 9; line(c, [[a.x, top], [a.x, s.y1]], 5, INK); line(c, [[a.x, top], [a.x, s.y1]], 2.5, '#2f6fd0'); } // blue legs
}

// A seaweed flower: a sea-green stalk with two leaves and coral petals round a yellow middle (a gumnut).
export function drawWeedFlower(c, x, y, t) {
  const sw = Math.sin(t * 2) * 1.5;
  line(c, [[x, y + 11], [x + sw, y]], 3.5, INK); line(c, [[x, y + 11], [x + sw, y]], 2, '#2fae8e');
  c.fillStyle = '#2fae8e';
  c.beginPath(); c.ellipse(x - 4, y + 7, 4, 2, -0.6, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(x + 4, y + 5, 4, 2, 0.6, 0, Math.PI * 2); c.fill();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + t * 0.4;
    c.beginPath(); c.arc(x + sw + Math.cos(a) * 5, y - 3 + Math.sin(a) * 5, 4, 0, Math.PI * 2); c.fillStyle = '#ff7f6e'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  }
  dot(c, x + sw, y - 3, 3, '#ffd23f');
}

// The mermaid in her rock pool where the scrub meets the beach posts: scrub on her left (half hiding her), a ring of
// rocks and the pool, then the timber posts. Our own design: dark hair with pink shell clips, a sea-green tail, a
// sunny shell top. She flicks her tail now and then, and waves (with a big smile) after giving her flower.
export function drawMermaid(c, m, t) {
  const { x, y } = m, waving = m.smile > 0;
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const [dx, h] of [[38, 38], [52, 30], [66, 42]]) { // the beach posts
    rr(c, x + dx - 5, y - h, 10, h, 3); c.fillStyle = '#9a6a3c'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#e0b47a'; c.fillRect(x + dx - 3, y - h + 2, 6, 3);
  }
  c.fillStyle = '#5fa8c8'; c.beginPath(); c.ellipse(x, y - 2, 26, 7, 0, 0, Math.PI * 2); c.fill(); // the pool
  c.fillStyle = '#d4fbfb'; c.fillRect(x - 12, y - 4, 10, 2);
  // the tail out of the water on her right, curling up; it flicks every few seconds
  const flick = Math.max(0, Math.sin(t * 1.3)) ** 8 * 0.5;
  c.save(); c.translate(x + 8, y - 4); c.rotate(-0.35 - flick);
  c.beginPath(); c.moveTo(-6, 2); c.quadraticCurveTo(8, -4, 20, -18); c.lineTo(26, -13); c.quadraticCurveTo(12, 4, 6, 6); c.closePath();
  c.fillStyle = '#2fae8e'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = 'rgba(20,90,70,.55)'; c.lineWidth = 1.5; for (const k of [4, 11]) { c.beginPath(); c.arc(k, -k * 0.55, 4, 0.2, Math.PI - 0.2); c.stroke(); } // scales
  c.beginPath(); c.moveTo(22, -16); c.quadraticCurveTo(26, -32, 36, -30); c.quadraticCurveTo(32, -20, 26, -14); c.quadraticCurveTo(38, -16, 42, -8); c.quadraticCurveTo(32, -6, 24, -12); c.closePath();
  c.fillStyle = '#5fd0b0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  c.restore();
  // her long hair, hanging down behind her shoulders
  const by = y - 6, bob = Math.sin(t * 2 + m.t) * 1.2, hy = by - 30 + bob;
  c.beginPath(); c.moveTo(x - 10, hy - 4); c.quadraticCurveTo(x - 15, hy + 14, x - 12, by - 6); c.lineTo(x + 12, by - 6); c.quadraticCurveTo(x + 15, hy + 14, x + 10, hy - 4); c.closePath();
  c.fillStyle = '#5a3622'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  // her body, rising out of the pool
  c.beginPath(); c.moveTo(x - 9, by); c.quadraticCurveTo(x - 10, by - 16 + bob, x - 4, by - 20 + bob); c.lineTo(x + 4, by - 20 + bob); c.quadraticCurveTo(x + 10, by - 16 + bob, x + 9, by); c.closePath();
  c.fillStyle = '#f2c7a0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  for (const sx of [-4, 4]) { c.beginPath(); c.arc(x + sx, by - 14 + bob, 4.2, 0, Math.PI * 2); c.fillStyle = '#ffb347'; c.fill(); c.stroke(); } // shell top
  // arms: one waving high when she is smiling, else both resting on the rocks
  const wave = waving ? Math.sin(t * 12) * 0.5 : 0;
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 8, by - 16 + bob); c.lineTo(x - 18, by - 2); c.stroke();
  c.strokeStyle = '#f2c7a0'; c.lineWidth = 3; c.stroke();
  const ax = waving ? x + 14 + Math.sin(wave) * 6 : x + 18, ay = waving ? by - 36 + bob : by - 2;
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 8, by - 16 + bob); c.lineTo(ax, ay); c.stroke();
  c.strokeStyle = '#f2c7a0'; c.lineWidth = 3; c.stroke();
  // head, a fringe on top, shell clips, a smile
  c.beginPath(); c.arc(x, hy, 9.5, 0, Math.PI * 2); c.fillStyle = '#f2c7a0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  c.beginPath(); c.arc(x, hy + 1, 10.5, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(x, hy - 6, x - 10.5, hy); c.closePath(); c.fillStyle = '#5a3622'; c.fill(); c.stroke();
  for (const [sx, sy] of [[-9, -6], [9, -6]]) { c.beginPath(); c.arc(x + sx, hy + sy, 3.2, Math.PI, 0); c.closePath(); c.fillStyle = '#ff9ad2'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); }
  dot(c, x - 3.5, hy + 1, 1.6, INK); dot(c, x + 3.5, hy + 1, 1.6, INK);
  c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(x, hy + 3, waving ? 4.5 : 3, 0.2, Math.PI - 0.2); c.stroke();
  dot(c, x - 6, hy + 4, 1.8, 'rgba(255,120,120,.5)'); dot(c, x + 6, hy + 4, 1.8, 'rgba(255,120,120,.5)');
  // the rocks round the pool, then the scrub in front of her left side
  for (const [dx, r] of [[-24, 7], [-14, 6], [16, 6], [26, 7]]) { c.beginPath(); c.ellipse(x + dx, y - 3, r + 2, r, 0, 0, Math.PI * 2); c.fillStyle = '#b9b4a5'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
  for (const [dx, dy, r] of [[-38, -10, 12], [-26, -16, 10], [-30, -4, 11], [-46, -4, 9]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, Math.PI * 2); c.fillStyle = dx % 4 ? '#6f9a4a' : '#5f8a3e'; c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x - 26, y - 16, 10, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
}
