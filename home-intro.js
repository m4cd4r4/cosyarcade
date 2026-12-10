// The R2f home intro, storyboard B "burst, then greet" (approved 2026-12-05; the 12 beats are in
// docs/release/R2F-HOME-BRIEF.md, the board in docs/release/r2f/). This module is the timeline and the layout only:
// when each thing happens, where it sits, and whether today's intro plays. It draws nothing and touches no DOM, so
// the home's drawing modules (home-start.js and home-intro-*.js) share it, and node --test can check it
// (tests/home-intro.test.mjs).

// Seconds from the start of the intro. From the mockup's INTRO (docs/release/r2f/r2f-mock.js), with the board's times.
export const T = {
  wobble: 0.8,      // beat 2: the page starts to wobble
  crack: 0.92,      // beat 3: cracks start from the centre
  edge: 1.7,        // beat 4: the cracks reach the edges; the page bulges
  tear: 1.8,        // beat 5: the page tears open on a sunburst, scraps fly
  open: 0.3,        // the hole opens over this long
  scraps: 1.4,      // a scrap lives this long
  batman: 1.8,      // beat 6: Batman leaves the hole...
  batmanFly: 0.7,   // ...and lands this long after (beat 7)
  roxy: 2.3,        // beat 7: Roxy follows
  roxyFly: 0.9,
  panels: 3.0,      // beat 8: the first panel (Sky Hop) starts to slide in
  panelGap: 0.12,   // each next panel starts this much later (beat 9)
  panelIn: 0.7,     // a panel's slide lasts this long
  wave: 3.4,        // beat 9: Batman waves
  settle: 4.1,      // beat 10: everything is in place; the calm loop. A skip jumps here
};
export const PANELS = ['skyhop', 'kart', 'isle', 'chess']; // slide-in order: Sky Hop first (beat 8)
export const MOMENT = 1.6; // a tapped panel's moment lasts this long (beat 11)

// The board's beats, for labels and frame checks: [number, ?t= time to freeze at, short name]. Beat 11 is a tap and
// beat 12 is the phone, both on the settled frame.
export const BEATS = [
  [1, 0.05, 'blank page'], [2, 0.85, 'wobble'], [3, 1.3, 'cracks'], [4, 1.72, 'cracks reach the edges'],
  [5, 1.86, 'tear and sunburst'], [6, 2.15, 'Batman jumps through'], [7, 2.6, 'Batman lands, Roxy follows'],
  [8, 3.1, 'cats turn, Sky Hop slides in'], [9, 3.45, 'Batman waves, panels slide in'], [10, 9, 'settled'],
  [11, 9, 'a panel moment'], [12, 9, 'phone, settled'],
];
export function beatAt(clock) {
  let b = BEATS[0];
  for (const x of BEATS.slice(0, 10)) if (clock + 1e-6 >= x[1] - 0.06) b = x;
  return b;
}

// ---------------------------------------------------------------- once a day per device
// The intro plays on the first open of the day on this device (the 2 Dec ruling), whoever is playing. The key is
// device-wide, beside ltw.mute; the value is the local date it last played.
export const DAY_KEY = 'ltw.homeIntro';
export const today = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
function read(store) { try { return store ? store.getItem(DAY_KEY) : null; } catch (_) { return null; } }
export function markPlayed(store, now = new Date()) { try { if (store) store.setItem(DAY_KEY, today(now)); } catch (_) {} }

// How this open starts. frozen: ?t= holds the clock there (frame checks), whatever the day. reduced motion: the
// settled frame, still. ?intro plays it again (a look on localhost). Otherwise: the intro if it has not played today.
// A store that cannot be read (private window) plays it: a short intro too often beats never.
export function startState({ store, now = new Date(), query = new URLSearchParams(), reducedMotion = false } = {}) {
  if (query.has('t')) {
    const t = Number(query.get('t'));
    return { clock: Number.isFinite(t) ? Math.max(0, t) : T.settle, frozen: true, still: false, plays: false };
  }
  if (reducedMotion) return { clock: T.settle, frozen: false, still: true, plays: false };
  const plays = query.has('intro') || read(store) !== today(now);
  return { clock: plays ? 0 : T.settle, frozen: false, still: false, plays };
}

// Any press during the intro jumps to the settled frame (Start still works: the caller lets its press through).
export const skip = (clock) => Math.max(clock, T.settle);

// The intro's sounds, the board's "existing" ones (beats 2 to 5): a rumble as the page starts to wobble and again as
// it cracks, a thud as it tears. cues(prev, clock) names the ones the clock passed this frame. A jump bigger than a
// frame (a skip) passes none: a skipped intro is silent. Then a sparkle as the first panel slides in (beat 8).
export const SOUNDS = [[T.wobble, 'rumble'], [1.25, 'rumble'], [T.tear, 'thud'], [T.panels, 'sparkle']];
export const cues = (prev, clock) =>
  clock - prev > 0.1 ? [] : SOUNDS.filter(([at]) => prev < at && clock >= at).map(([, name]) => name);

// ---------------------------------------------------------------- what is happening at a given clock
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const back = (u) => { u = clamp(u); const s = 1.7; return 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };

// the page's wobble in px (times the page width), 0 outside beats 2 to 4
export function wobble(clock) {
  if (clock <= T.wobble || clock >= T.tear) return 0;
  const g = (clock - T.wobble) / (T.tear - T.wobble);
  return Math.sin(clock * 70) * 0.013 * Math.sin(g * Math.PI);
}
// how far the cracks have run, 0 to 1 (1 = the page edge), gone once the page tears
export const cracks = (clock) => (clock < T.crack || clock >= T.tear ? 0 : clamp((clock - T.crack) / (T.edge - T.crack)));
// the page's bulge toward the viewer just before it tears (beat 4), 0 to 1
export const bulge = (clock) => (clock < T.edge || clock >= T.tear ? 0 : clamp((clock - T.edge) / (T.tear - T.edge)));
// the hole's size, 0 to a little over 1 (it springs open)
export const hole = (clock) => (clock < T.tear ? 0 : back((clock - T.tear) / T.open));

// A cat's flight from the hole to its spot: u 0..1 (0 = not out yet), e eased, z its depth (negative = behind the
// page, far and small; Batman's arc comes past 0, toward the child), turn 0..1 (facing the child).
export function cat(id, clock) {
  const t0 = id === 'batman' ? T.batman : T.roxy, dur = id === 'batman' ? T.batmanFly : T.roxyFly;
  const u = clamp((clock - t0) / dur), e = ease(u);
  const z = -40 * Math.pow(1 - e, 1.3) + (id === 'batman' ? Math.sin(u * Math.PI) * 1.2 : 0);
  return { out: clock > t0, u, e, z, turn: e, waving: id === 'batman' && clock >= T.wave };
}
// a panel's slide, 0 (off screen) to 1 (in place)
export const panel = (i, clock) => ease((clock - T.panels - i * T.panelGap) / T.panelIn);
export const settled = (clock) => clock >= T.settle;
// the panel whose moment is playing at loop time t (beat 11), or null; acts: when each panel was tapped
export const moment = (acts, t) => PANELS.find((id) => t - acts[id] >= 0 && t - acts[id] < MOMENT) || null;

// ---------------------------------------------------------------- a panel's picture (home-intro-panels.js drawPanel)
// The picture inside a torn panel: an m px margin, then a world 450 units tall scaled by k, vw units wide.
export function panelView(p) {
  const m = Math.min(p.w, p.h) * 0.05, k = (p.h - 2 * m) / 450;
  return { m, k, vw: (p.w - 2 * m) / k };
}
// Where a point of panel p's picture (world units) is on screen at slide tin (W: the screen's width), and the panel's
// tilt there: the same moves as drawPanel (slid in from its side, tilted, then the margin and the scale).
export function panelPoint(p, tin, wx, wy, W) {
  const { m, k } = panelView(p), rot = p.rot * (2 - tin);
  const lx = m + wx * k - p.w / 2, ly = m + wy * k - p.h / 2, c = Math.cos(rot), s = Math.sin(rot);
  return { x: p.x + p.w / 2 + (1 - tin) * p.side * W * 0.4 + lx * c - ly * s, y: p.y + p.h / 2 + lx * s + ly * c, rot, k };
}

// ---------------------------------------------------------------- Pebble Isle's horse (home-polish, 2026-12-07)
// It strolls on the island's grass, back and forth, turning at each end, from the island's own numbers (walk:
// home-montage-worlds.js ISLE.walk, island units from its centre). lo, hi: the room the panel leaves on screen.
// The walk is a whole number of strides, so the legs stand straight at each end.
export function strollPath(walk, lo = -Infinity, hi = Infinity) {
  const a = Math.max(walk.x0, lo), b = Math.min(walk.x1, hi);
  const n = Math.max(2, Math.floor((b - a) / walk.stride + 1e-9)), mid = (a + b) / 2;
  return { a: mid - (n * walk.stride) / 2, b: mid + (n * walk.stride) / 2, n };
}

// Where the horse is at loop time t (seconds). A cycle is two rounds: a pause at the left end, a walk right, a pause,
// a walk left, and again. Each walk eases in and out over RAMP s, so it never moves at a constant rate from a standing
// start; the legs follow the ground covered (phase: pi per stride). The four pauses differ (walk.pauses): a quick turn,
// a look at the child, a quick turn, a graze then a turn, so the idle does not read as a loop.
// yaw: 0 faces the child, +SIDE walks right (three-quarters to the child), -SIDE walks left.
const RAMP = 0.8;
export const SIDE = Math.PI / 2 - 0.45;
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const bumpIn = (x, a, b, f = 0.5) => smooth((x - a) / f) * smooth((b - x) / f); // 0..1, up after a, down before b
export function stroll(t, walk, path) {
  const len = path.b - path.a, V = walk.speed, T = len / V + RAMP, P = walk.pauses;
  const C = P.reduce((s, p) => s + p, 0) + 4 * T;
  const cyc = Math.floor(t / C);
  let u = t - cyc * C, k = 0;
  // walked: whole walks so far (4 per cycle) plus this one's distance
  const done = (n) => (cyc * 4 + n) * len;
  const pos = (s) => (s < RAMP ? V * (s / 2 - (RAMP / (2 * Math.PI)) * Math.sin((Math.PI * s) / RAMP)) : s > T - RAMP ? len - (V * ((T - s) / 2 - (RAMP / (2 * Math.PI)) * Math.sin((Math.PI * (T - s)) / RAMP))) : V * RAMP / 2 + V * (s - RAMP));
  for (k = 0; k < 4; k++) {
    const dir = k % 2 ? -1 : 1, from = -dir * SIDE, to = dir * SIDE, at = dir > 0 ? path.a : path.b;
    if (u < P[k]) { // standing at an end: turn (through the child on a look), graze on the long one
      const p = P[k];
      let yaw = to, eat = 0, look = 0;
      if (k === 1) { const a = smooth((u - 0.25) / 0.6), b = smooth((u - (p - 0.9)) / 0.7); yaw = from * (1 - a) + to * b; look = a * (1 - b); }
      else if (k === 3) { eat = bumpIn(u, 0.3, p - 1.2, 0.6); yaw = from + (to - from) * smooth((u - (p - 1.1)) / 0.9); }
      else yaw = from + (to - from) * smooth((u - 0.25) / 0.9);
      const w = done(k);
      return { x: at, dir: yaw >= 0 ? 1 : -1, yaw, moving: 0, walked: w, phase: (w / walk.stride) * Math.PI, eat, look, pause: k };
    }
    u -= P[k];
    if (u < T) {
      const d = pos(u), w = done(k) + d;
      return { x: at + dir * d, dir, yaw: to, moving: 1, walked: w, phase: (w / walk.stride) * Math.PI, eat: 0, look: 0, pause: -1 };
    }
    u -= T;
  }
  return stroll(0, walk, path); // never reached: u < C
}

// A tapped horse's moment, u 0..1 through it: a small crouch, it rears (pitch: radians, nose up), drops its front past
// level with a little buck (lift: a share of its height), then settles. Starts and ends at rest.
export function horseMoment(u) {
  u = clamp(u);
  const rear = Math.sin(Math.PI * smooth(clamp((u - 0.08) / 0.52)));      // up and back down over 0.08..0.6
  const settle = clamp((u - 0.55) / 0.45);
  const pitch = 0.62 * rear - 0.16 * Math.sin(Math.PI * settle) * (1 - settle) * 1.6;
  const lift = 0.1 * Math.sin(Math.PI * clamp((u - 0.56) / 0.24)) - 0.03 * Math.sin(Math.PI * clamp(u / 0.1));
  return { pitch, lift, pedal: rear };
}

// ---------------------------------------------------------------- layout (CSS px)
// From the mockup's layout(): wide (a laptop) and tall (a phone upright). Start and the title are the poster's own
// DOM (home-poster.css), so the page's foot meets Start's top. Shares of the screen, then px.
// Tall screens (R2f-6) fit between the child's strip and Start, measured by the caller: top = the strip's bottom
// (one row on a tablet, two on a phone, three on a narrow one), foot = Start's top. Without them, a phone's usual.
// Short wide screens (a phone sideways, under 520 px high): the page between the strip and Start, the two panel
// columns between the strip and the child's pills (low = the pills' top), and the cats sized to the page.
// Wide: where the child's name and stars (edge = their right side) reach over the page, it starts below the strip.
export function layout(W, H, { top = 0.165 * H, foot = 0.6 * H, low = 0.92 * H, edge = 0 } = {}) {
  const tall = W < H;
  const P = (id, x, y, w, h, rot, side) => ({ id, x: x * W, y: y * H, w: w * W, h: h * H, rot: rot * Math.PI / 180, side });
  if (!tall && H < 520) {
    const y0 = top + 4, y1 = low - 4, gap = 0.04 * (y1 - y0), row = (y1 - y0 - gap) / 2;
    const page = { x: 0.28 * W, y: y0, w: 0.44 * W, h: Math.max(40, foot - 2 - y0) };
    const at = (u) => page.y + u * page.h;
    return {
      tall, short: true, W, H, page,
      hole: { x: 0.5 * W, y: at(0.52), r: Math.min(0.16 * W, 0.45 * page.h) },
      ground: page.y + page.h,
      panels: [P('skyhop', 0.015, y0 / H, 0.25, row / H, -3, -1), P('kart', 0.735, y0 / H, 0.25, row / H, 3, 1),
        P('isle', 0.015, (y1 - row) / H, 0.25, row / H, 2.5, -1), P('chess', 0.735, (y1 - row) / H, 0.25, row / H, -2, 1)],
      cats: { batman: { x: 0.56 * W, y: at(0.62), h: 0.78 * page.h }, roxy: { x: 0.43 * W, y: at(0.7), h: 0.62 * page.h } },
    };
  }
  if (!tall) {
    return {
      tall, W, H,
      page: (() => { const y = edge > 0.27 * W - 8 ? Math.max(0.04 * H, top + 4) : 0.04 * H; return { x: 0.27 * W, y, w: 0.46 * W, h: 0.6 * H - y }; })(),
      hole: { x: 0.5 * W, y: 0.33 * H, r: Math.min(0.16 * W, 0.24 * H) },
      ground: 0.6 * H,
      // below the child's strip (top 8%) and clear of its bottom pills (from 92%), unlike the mockup, which had no strip
      panels: [P('skyhop', 0.025, 0.1, 0.27, 0.37, -3, -1), P('kart', 0.705, 0.11, 0.27, 0.37, 3, 1),
        P('isle', 0.03, 0.52, 0.27, 0.36, 2.5, -1), P('chess', 0.7, 0.51, 0.27, 0.36, -2, 1)],
      cats: { batman: { x: 0.56 * W, y: 0.42 * H, h: 0.34 * H }, roxy: { x: 0.43 * W, y: 0.46 * H, h: 0.27 * H } },
    };
  }
  // a row of two panels, the page, a row of two panels; the page's edges overlap the rows a little (a collage)
  const y0 = top + 6, A = foot - 6 - y0, row = 0.27 * A, ov = 0.04 * A;
  const page = { x: 0.06 * W, y: y0 + row - ov, w: 0.88 * W, h: A - 2 * (row - ov) }, yb = y0 + A - row;
  const at = (u) => page.y + u * page.h; // a height on the page
  return {
    tall, W, H, page,
    hole: { x: 0.5 * W, y: at(0.5), r: Math.min(0.26 * W, 0.4 * page.h) },
    ground: page.y + page.h + 0.015 * H,
    panels: [P('skyhop', -0.03, y0 / H, 0.52, row / H, -3, -1), P('kart', 0.51, y0 / H, 0.52, row / H, 3, 1),
      P('isle', -0.02, yb / H, 0.5, row / H, 2.5, -1), P('chess', 0.52, yb / H, 0.5, row / H, -2, 1)],
    cats: { batman: { x: 0.62 * W, y: at(0.55), h: 0.68 * page.h }, roxy: { x: 0.37 * W, y: at(0.66), h: 0.55 * page.h } },
  };
}
