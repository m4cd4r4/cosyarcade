// Sky Hop map: the small picture inside each level dot, so a child who cannot read yet can find "the ship one"
// (a code-drawn picture on every dot, the number on a small badge, no emoji). Flat cartoon
// shapes with the map's dark outline; animals come from the shared cast, shrunk. Keyed by level name, so a level
// slotted in later keeps its own picture. game.js calls drawLevelArt from drawMap; nothing here keeps state.
import { draw2D as kangaroo } from '../../shared/cast/kangaroo.js';
import { draw2D as magpie } from '../../shared/cast/magpie.js';
import { draw2D as emu } from '../../shared/cast/emu.js';
import { draw2D as goanna } from '../../shared/cast/goanna.js';
import { draw2D as quokka } from '../../shared/cast/quokka.js';
import { draw2D as swan } from '../../shared/cast/swan.js';

const INK = '#5a2d0c'; // the map's outline colour
const TAU = Math.PI * 2;

// Each picture is drawn round (0, 0) inside about +-20 px, for a dot of radius 30. The lower-left of that box is kept
// light: the number badge sits on the dot's rim there.
function shape(c, fill, lw, pts) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
}
function disc(c, x, y, r, fill, lw = 2.5) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
function cloud(c, x, y, k) {
  c.fillStyle = '#ffffff'; c.strokeStyle = '#7fb6dc'; c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(x - 17 * k, y + 6 * k);
  c.arc(x - 10 * k, y + 1 * k, 7 * k, Math.PI * 0.75, Math.PI * 1.6);
  c.arc(x + 1 * k, y - 4 * k, 10 * k, Math.PI * 1.1, Math.PI * 1.9);
  c.arc(x + 11 * k, y + 1 * k, 7 * k, Math.PI * 1.4, Math.PI * 0.3);
  c.closePath(); c.fill(); c.stroke();
}
function wave(c, y, fill) {
  c.beginPath(); c.moveTo(-19, y);
  for (let i = 0; i < 4; i++) c.quadraticCurveTo(-19 + i * 9.5 + 4.75, y - 4, -19 + (i + 1) * 9.5, y);
  c.lineTo(17, y + 7); c.lineTo(-17, y + 7); c.closePath();
  c.fillStyle = fill; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
}
// a shared cast animal, shrunk by k with its middle at (dx, dy)
function cast(c, k, dx, dy, draw, o) { c.save(); c.translate(dx, dy); c.scale(k, k); draw(c, o); c.restore(); }

const ART = {
  'Red Dirt Run': (c) => cast(c, 0.64, -1, 0, kangaroo, { x: 0, y: 30 }), // the kangaroo coin appears here first
  'Gum Tree Gully': (c) => {
    shape(c, '#efe6d6', 2.5, [[-4, 19], [-2, -2], [2, -2], [4, 19]]);
    for (const [x, y, r] of [[-9, -4, 9], [9, -6, 10], [0, -14, 10]]) disc(c, x, y, r, '#7f9f52');
  },
  'Spinifex Hills': (c) => {
    shape(c, '#c4562a', 2.5, [[-20, 15], [-14, 2], [-6, -10], [2, 2], [8, 15]]);
    shape(c, '#e07a3a', 2.5, [[-6, 16], [2, 4], [10, -4], [17, 4], [21, 16]]);
    c.strokeStyle = '#8c7a20'; c.lineWidth = 2; c.lineCap = 'round';
    for (const [x, y] of [[-6, -10], [10, -4]]) for (let k = -2; k <= 2; k++) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + k * 3, y - 8 + Math.abs(k) * 1.5); c.stroke();
    }
  },
  'Dusty Track': (c) => cast(c, 1.05, 2, 3, magpie, { x: 0, y: 0, facing: 1, state: 'perch', t: 0, swoopS: 1 }), // the magpies come here first
  'Big Emu': (c) => cast(c, 0.44, -2, 6, emu, { x: -22, y: -30, w: 44, h: 60, dir: 1, t: 0, state: 'tell', flash: 0 }),
  'Cloud Hop': (c) => { cloud(c, -2, 4, 1.05); },
  'Windy Heights': (c) => { // the boomerang appears here first
    c.lineCap = 'round'; c.lineJoin = 'round';
    const v = () => { c.beginPath(); c.moveTo(-15, 11); c.quadraticCurveTo(-4, -15, 2, -14); c.quadraticCurveTo(10, -12, 17, 10); };
    v(); c.lineWidth = 12; c.strokeStyle = INK; c.stroke();
    v(); c.lineWidth = 7; c.strokeStyle = '#e0913c'; c.stroke();
    for (const [x, y] of [[-10, 2], [-5, -7], [7, -7], [12, 2]]) disc(c, x, y, 1.6, '#fff7d6', 0);
  },
  'Glow-Worm Night': (c) => { // a night sky, the moon and the glow-worms
    disc(c, 0, 0, 20, '#24346a');
    c.beginPath(); c.arc(4, -6, 8, 0, TAU); c.fillStyle = '#ffe58a'; c.fill();
    c.beginPath(); c.arc(8, -9, 7, 0, TAU); c.fillStyle = '#24346a'; c.fill();
    for (const [x, y] of [[-10, 6], [-3, 11], [6, 8], [-11, -5], [12, 5]]) {
      disc(c, x, y, 3.5, 'rgba(200,255,110,.35)', 0); disc(c, x, y, 1.8, '#d8ff7a', 0);
    }
  },
  'Top of the Sky': (c) => { // the flag on the highest cloud
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(1, 6); c.lineTo(1, -19); c.stroke();
    shape(c, '#e8433a', 2, [[1, -19], [16, -14], [1, -8]]);
    cloud(c, 0, 10, 0.95);
  },
  'Big Goanna': (c) => cast(c, 0.54, 1, 0, goanna, { x: -33, y: -15, w: 66, h: 30, dir: 1, t: 0, onGround: true, flash: 0 }),
  'Kings Park': (c) => { // a boab, the fat-trunked tree in the park
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 3;
    for (const [x, y] of [[-15, -12], [-5, -19], [6, -19], [15, -12]]) { c.beginPath(); c.moveTo(x * 0.25, -8); c.lineTo(x, y); c.stroke(); }
    for (const [x, y] of [[-15, -13], [-5, -20], [6, -20], [15, -13]]) disc(c, x, y, 4.5, '#6fae4a', 2);
    c.beginPath(); c.moveTo(-11, 19); c.bezierCurveTo(-19, 8, -16, -2, -4, -9); c.lineTo(4, -9);
    c.bezierCurveTo(16, -2, 19, 8, 11, 19); c.closePath();
    c.fillStyle = '#a8876a'; c.fill(); c.lineWidth = 2.5; c.stroke();
  },
  'Rottnest Island': (c) => cast(c, 1, 0, 0, quokka, { x: 0, y: 18, face: 1, hop: 0, smile: 1 }),
  'Cottesloe Beach': (c) => { // a swim ring on the sea
    wave(c, 9, '#4a98d2');
    c.save(); c.translate(1, -2);
    disc(c, 0, 0, 14, '#e8433a');
    c.fillStyle = '#ffffff';
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.35; c.beginPath(); c.arc(0, 0, 12.8, a, a + 0.6); c.arc(0, 0, 7, a + 0.6, a, true); c.closePath(); c.fill(); }
    c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    disc(c, 0, 0, 6, '#4a98d2', 2);
    c.restore();
  },
  'Cottesloe Terraces': (c) => { // a beach umbrella on the grass
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(1, -6); c.lineTo(4, 18); c.stroke();
    c.beginPath(); c.moveTo(-19, -2); c.quadraticCurveTo(-14, -20, 1, -20); c.quadraticCurveTo(16, -20, 21, -2); c.closePath();
    c.fillStyle = '#ffffff'; c.fill();
    c.save(); c.clip();
    c.fillStyle = '#e8433a'; for (const x of [-15, -1, 13]) { c.beginPath(); c.moveTo(1, -22); c.lineTo(x - 4, 0); c.lineTo(x + 3, 0); c.closePath(); c.fill(); }
    c.restore();
    c.lineWidth = 2.5; c.stroke();
    shape(c, '#7fc65a', 2, [[-12, 15], [16, 15], [18, 20], [-14, 20]]);
  },
  'Pirate Ship': (c) => {
    wave(c, 12, '#4a98d2');
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(1, 4); c.lineTo(1, -21); c.stroke();
    shape(c, '#ffffff', 2, [[3, -18], [18, 1], [3, 1]]);
    shape(c, '#ffffff', 2, [[-1, -14], [-1, 1], [-14, 1]]);
    shape(c, '#2a2a2a', 1.5, [[1, -21], [-9, -19], [1, -15]]);
    shape(c, '#9a6a3c', 2.5, [[-20, 2], [21, 2], [14, 13], [-14, 13]]);
    for (const x of [-7, 2, 11]) disc(c, x, 7.5, 1.8, '#fff7d6', 0);
  },
  'Fremantle': (c) => { // the port: stacked containers under a crane
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(14, 18); c.lineTo(14, -16); c.lineTo(-16, -16); c.stroke();
    c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, -16); c.lineTo(-6, -8); c.stroke();
    const box = (x, y, w, fill) => {
      c.fillStyle = fill; c.fillRect(x, y, w, 9); c.lineWidth = 2; c.strokeStyle = INK; c.strokeRect(x, y, w, 9);
      c.lineWidth = 1; c.beginPath(); for (let k = x + 4; k < x + w - 1; k += 4) { c.moveTo(k, y + 2); c.lineTo(k, y + 7); } c.stroke();
    };
    box(-16, 9, 15, '#3f7fd0'); box(-1, 9, 14, '#e8433a');
    box(-12, 0, 16, '#58b04f');
    box(-14, -9, 15, '#ffb23f');
  },
  'Black Swan': (c) => cast(c, 0.56, -2, 2, swan, { x: -32, y: -18, w: 64, h: 36, dir: 1, t: 0, state: 'walk', flash: 0, dazed: 0 }),
};

export const hasArt = (name) => Object.hasOwn(ART, name);

function paint(c, draw, x, y, k) {
  c.save();
  c.translate(x, y); c.scale(k, k);
  c.lineJoin = 'round';
  draw(c);
  c.restore();
}

// Each picture is drawn once into a small bitmap at the screen's scale and copied after that, so the map pays 17
// image copies a frame, not 17 drawings (about 1.7 ms a frame drawn live, measured 2026-11-29). A new screen size
// draws them again. Without a DOM (the node tests) it draws straight onto c.
const HALF = 26; // the bitmap covers +-26 picture px round the middle
const bitmaps = new Map();
function bitmap(name, draw, px) {
  const key = name + '|' + px;
  let b = bitmaps.get(key);
  if (!b) {
    if (bitmaps.size > 120) bitmaps.clear(); // after several resizes
    const n = Math.ceil(HALF * 2 * px);
    b = document.createElement('canvas'); b.width = b.height = n;
    paint(b.getContext('2d'), draw, n / 2, n / 2, px);
    bitmaps.set(key, b);
  }
  return b;
}

// The picture for a level, centred on (x, y), for a dot of radius r.
export function drawLevelArt(c, name, x, y, r) {
  const draw = ART[name];
  if (!draw) return;
  const k = r / 30;
  if (typeof document === 'undefined' || !c.getTransform) { paint(c, draw, x, y, k); return; }
  // device px per picture px, to a quarter, so the cursor dot's small pulse reuses one or two bitmaps
  const t = c.getTransform(), px = Math.max(0.5, Math.round(Math.hypot(t.a, t.b) * k * 4) / 4);
  const s = HALF * k;
  c.drawImage(bitmap(name, draw, px), x - s, y - s, s * 2, s * 2);
}
