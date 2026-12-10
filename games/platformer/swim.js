// Billabong swim (Sky Hop wave 3 step 10): a pool between two raised banks. In the water the cat swims:
// hold jump to swim up, let go to sink slowly, move slower than on land. Coming up to the surface with
// jump held, the cat leaps out. The cat never drowns: after airS seconds with its head under, it loses a heart and
// pops up out of the water (breathStep).
// Pure logic, no drawing: game.js draws the water, tests/skyhop-swim.test.mjs proves the numbers.
import { TUNING } from './hero.js';

// Water map from level rows: 'w' is water, and any non-solid tile between two water tiles in its row is water
// too (a gumnut or a gold coin in the pool). top[x] = the y (px) of the highest water tile in column x, or Infinity.
// 'l' is salt-lake water (Rottnest): wet too, and salt[] marks it, so the cat floats there (rottnest.js floatStep).
export function newWater(rows, T = 32) {
  const ny = rows.length, nx = rows[0].length, wet = new Uint8Array(nx * ny), salt = new Uint8Array(nx * ny), top = new Float64Array(nx).fill(Infinity);
  for (let y = 0; y < ny; y++) {
    const r = rows[y];
    for (let x = 0; x < nx; x++) if (r[x] === 'w' || r[x] === 'l' || r[x] === 'f' || r[x] === 'i' || r[x] === 'I' || r[x] === 's' || r[x] === 'j') { wet[y * nx + x] = 1; if (r[x] === 'l') salt[y * nx + x] = 1; } // 'f' ferry, 'i' swim ring: float on sea water; 's' a shark swims in it
    const rock = (c) => c === '#' || c === 'r'; // a creek stepping stone is rock too: water stops at it
    for (let x = 1; x < nx - 1; x++) {
      if (wet[y * nx + x] || rock(r[x])) continue;
      let a = x - 1; while (a >= 0 && !rock(r[a]) && !wet[y * nx + a]) a--;
      let b = x + 1; while (b < nx && !rock(r[b]) && !wet[y * nx + b]) b++;
      if (a >= 0 && b < nx && wet[y * nx + a] && wet[y * nx + b]) { wet[y * nx + x] = 1; salt[y * nx + x] = salt[y * nx + a]; }
    }
  }
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) if (wet[y * nx + x]) { top[x] = y * T; break; }
  return { nx, ny, wet, salt, top, T, any: wet.some((v) => v) };
}

// Salt-lake water at (x, y) px: the cat floats here.
export function saltAt(W, x, y) {
  const tx = Math.floor(x / W.T), ty = Math.floor(y / W.T);
  if (!W.salt || tx < 0 || tx >= W.nx || ty < 0 || ty >= W.ny) return false;
  return W.salt[ty * W.nx + tx] === 1;
}

export function wetAt(W, x, y) {
  const tx = Math.floor(x / W.T), ty = Math.floor(y / W.T);
  if (tx < 0 || tx >= W.nx || ty < 0 || ty >= W.ny) return false;
  return W.wet[ty * W.nx + tx] === 1;
}

// The cat swims while its middle is in the water.
export const inWater = (W, p) => W.any && wetAt(W, p.x + p.w / 2, p.y + p.h / 2);

// The water's surface over the cat's middle (px), or Infinity.
export function surfaceAt(W, x) {
  const tx = Math.floor(x / W.T);
  return tx >= 0 && tx < W.nx ? W.top[tx] : Infinity;
}

// One step of swimming. held = the jump button is down. Returns 'leap' when the cat leaps out of the water.
export function swimStep(p, held, surfY, dt, tu = TUNING) {
  if (p.dip > 0) { p.dip -= dt; held = false; } // just splashed in: it plunges under first, whatever the button
  if (held && p.vy < 0 && p.y < surfY + tu.swimLeapDepth) { // only on the way up: a cat diving in dips first
    p.vy = tu.swimLeapV;
    p.jumpsUsed = 1; // Batman keeps their air jump
    p.boost = true; // full height even if the button is let go, like a spring
    return 'leap';
  }
  const want = held ? -tu.swimUp : tu.swimSink;
  const k = Math.min(1, tu.swimEase * dt);
  p.vy += (want - p.vy) * k;
  return null;
}

// Holding its breath (a cat in water gets a 10 second countdown): the clock runs only while the
// cat's head is under the water, and fills right up again the moment its head is out (on top of the salt lake too).
export const headUnder = (p, surfY, tu = TUNING) => p.y > surfY + tu.airHeadPx;

// One step of the breath clock. Returns 'out' when it runs out: game.js then takes a heart (or a suit) and pops the cat
// up out of the water with a full breath. Never a drowning: the cat always comes up.
export function breathStep(p, under, dt, tu = TUNING) {
  if (p.air === undefined || !under) { p.air = tu.airS; return null; }
  p.air = Math.max(0, p.air - dt);
  if (p.air > 0) return null;
  p.air = tu.airS;
  return 'out';
}

// Bubbles left to show over the cat (airS of them, one pops each second).
export const bubblesLeft = (p, tu = TUNING) => Math.ceil((p.air === undefined ? tu.airS : p.air) - 1e-9);

// Falling into the water: the splash slows the cat down.
export function splashIn(p, tu = TUNING) { p.vy = Math.min(p.vy, tu.swimEnterV); p.dip = tu.swimDipS; }
