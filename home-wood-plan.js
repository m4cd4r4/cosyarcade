// The wooden homepage's timeline and layout (index.html, plan docs/home/PROJECT-PLAN.md): when each thing happens,
// where it stands, and whether today's opening plays. It draws nothing and touches no DOM, so the drawing modules
// (home-wood-*.js) share it and node --test can check it (tests/home-wood.test.mjs).
// Places are in world units: x to the right, y up, 0 the middle of the screen, u px to one unit.
import * as I from './home-intro.js';

export const { markPlayed } = I; // once a day per device, the same key as the old page's

// Seconds from the start of the opening
export const T = {
  wobble: 0.45,  // the blank page starts to shake
  crack: 0.6,    // cracks run out from its middle
  edge: 1.2,     // they reach the edge of the hole to come
  tear: 1.3,     // the page tears open on a sunburst, scraps fly, the bulbs light one by one
  batman: 1.32,  // Batman bursts out...
  roxy: 1.62,    // ...then Roxy
  fly: 0.62,     // a cat is in the air this long
  pics: 2.15,    // the first picture slides in
  gap: 0.13,     // each next one starts this much later
  wave: 2.8,     // Batman waves
  settle: 4.6,   // the wave ends: the calm loop. A skip jumps here
  first: 7.5,    // the first picture plays its moment on its own...
  every: 5.2,    // ...and then one more this often
  moment: 1.7,   // how long a moment lasts
};
export const PICS = ['skyhop', 'kart', 'isle', 'chess']; // slide-in order
export const GAME = { skyhop: 'games/platformer/index.html', kart: 'games/kart/index.html', isle: 'games/village/index.html', chess: 'games/chess/index.html' }; // what a tapped picture opens

// How this open starts: home-intro.js's rule (once a day, ?intro again, ?t= frozen, reduced motion still), on this
// page's own times.
export function startState(o = {}) {
  const s = I.startState(o), at = o.query && o.query.has('t') ? Number(o.query.get('t')) : NaN;
  return { ...s, clock: s.plays ? 0 : s.frozen && Number.isFinite(at) ? s.clock : T.settle };
}
export const skip = (clock) => Math.max(clock, T.settle);

// The opening's sounds. A jump bigger than a frame (a skip) passes none, so a skipped opening is silent.
export const SOUNDS = [[T.wobble, 'rumble'], [T.tear, 'thud'], ...PICS.map((_, i) => [T.pics + i * T.gap, i ? 'click' : 'sparkle'])];
export const cues = (prev, clock) => (clock - prev > 0.1 ? [] : SOUNDS.filter(([at]) => prev < at && clock >= at).map(([, name]) => name));

// ---------------------------------------------------------------- left alone
// Nobody has pressed or moved anything for a while: the cats get up to small things (home-wood-acts.js), one at a time.
export const IDLE = {
  after: 9,      // seconds of quiet before the first
  gap: [3, 6.5], // and between one and the next, never the same twice running
  acts: { butterfly: 9, washBatman: 4.8, washRoxy: 4.8, nuzzle: 4.4, doze: 9 }, // how long each lasts
};
export const hash = (n, s = 0) => { const x = Math.sin(n * 127.1 + s * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); }; // a number 0..1 that looks random and is always the same for n and s
// Gives a function: seconds of quiet, and a number that makes this wait unlike the last -> { act, u: how far through, n }
// or null. Every act comes once before any comes again, and none twice running, not even across two waits.
export function waiting() {
  let was = Infinity, at = 0, n = 0, bag = [], act = null, last = null, s = 0;
  return (quiet, seed = 0) => {
    if (quiet < was) { at = IDLE.after; n = 0; bag = []; act = null; s = seed; } was = quiet;
    while (quiet >= at) {
      if (!act) { if (!bag.length) bag = Object.keys(IDLE.acts); let i = Math.floor(hash(n, s) * bag.length); if (bag[i] === last) i = (i + 1) % bag.length; [act] = bag.splice(i, 1); last = act; }
      const long = IDLE.acts[act]; if (quiet <= at + long) return { act, u: (quiet - at) / long, n };
      at += long + IDLE.gap[0] + hash(n++, s + 5) * (IDLE.gap[1] - IDLE.gap[0]); act = null;
    }
    return null;
  };
}

// ---------------------------------------------------------------- layout
export const PIC = { w: 4.62, h: 3.98 };   // a picture with its frame, at size 1
export const PAGE = { w: 6.3, h: 4.5 };    // the school page, at size 1
export const WORDS = { cosy: 3.17, arcade: 5.03, gap: 0.45 }; // the title's words, how wide at letter height 1
const VIEW = { wide: [16.2, 10.1], short: [16.2, 10.1], tablet: [11.4, 15.2], tall: [7.1, 15.3] }; // what the screen must hold
const START_PX = 80;                       // Start is never smaller than this across (2 cm is 76)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const kindOf = (W, H) => (W >= H ? (H < 520 ? 'short' : 'wide') : W / H > 0.62 ? 'tablet' : 'tall');

// The child's strip, measured in px by the caller: top = its bottom edge; left and right = the free gap in its middle
// (after the name and stars, before the sound button); low and lowRight = the top and
// the right edge of the three buttons at the bottom left.
// Gives { kind, u, page, start, title, pics, horizon } in units and boxes() in px.
export function layout(W, H, { top = 76, low = H - 76, lowRight = 0, left = 0, right = W } = {}) {
  const kind = kindOf(W, H), [vw, vh] = VIEW[kind], u = Math.min(W / vw, H / vh);
  const hw = W / 2 / u, hh = H / 2 / u, yt = hh - top / u, yl = hh - low / u;
  const base = { kind, W, H, u, hw, hh, yt, yl }, least = START_PX / 2 / u;
  const one = (y, h, x = 0) => { const all = WORDS.cosy + WORDS.gap + WORDS.arcade; return [[0, x + (WORDS.cosy - all) / 2 * h, y, h], [1, x + (all - WORDS.arcade) / 2 * h, y, h]]; };

  if (kind === 'wide' || kind === 'short') { // two pictures each side; the page, Start and the title down the middle
    const short = kind === 'short', k = Math.min(0.95, (yt - yl - 0.37) / (2 * PIC.h)), dy = (PIC.h * k) / 2 + 0.085;
    const c = clamp(0.075, yl + 0.1 + 2 * dy, Math.max(yl + 0.1 + 2 * dy, yt - 0.1 - 2 * dy));
    const x = Math.min(hw - (PIC.w * k) / 2 - 0.28, 3.3 + (PIC.w * k) / 2 + (short ? 1.1 : 0.6));
    const clear = left < W / 2 - 3.35 * u && right > W / 2 + 3.35 * u; // nothing of the strip's over the page: it may go up beside it
    const foot = short ? -1.12 : 0.18, head = Math.min(foot + PAGE.h, clear ? hh - 0.35 : yt - 0.12), p = (head - foot) / PAGE.h;
    const r = Math.max(least, short ? 1.14 : 1.12), sy = short ? -2.42 : -0.92;
    return { ...base, page: [0, foot + (PAGE.h * p) / 2, p], start: [0, sy, r],
      title: short ? one(-4.3, 0.76, Math.max(0, lowRight / u - hw + 0.3 + (WORDS.cosy + WORDS.gap + WORDS.arcade) * 0.38)) : [[0, 0, -2.58, 0.84], [1, 0, -3.86, 1.16]],
      pics: [[-x, c + dy, k], [x, c + dy, k], [-x, c - dy, k], [x, c - dy, k]], horizon: short ? -2.2 : H / W > 0.7 ? -1.7 : -1.35 };
  }

  // upright: rows from under the strip to over the buttons, all scaled by one number to fit
  const tablet = kind === 'tablet', G = 0.08, K = tablet ? 0.88 : 0.74, Pg = tablet ? 1 : 0.82, Rs = 1.12, Th = tablet ? 1.04 : 0.76, line = Th * 1.42; // the letters, and room for the y's tail over the buttons
  const need = 2 * PIC.h * K + PAGE.h * Pg + (tablet ? 0 : 2 * Rs + G) + line + 4 * G, room = yt - yl, s = Math.min(1.12, room / need);
  const k = Math.min(K * s, (hw - 0.12) / PIC.w), spare = Math.max(0, room - need * s) / 2;
  let y = yt - spare - G * s; const take = (h) => { y -= h; return y + h / 2; }, gap = () => { y -= G * s; };
  const row1 = take(PIC.h * K * s); gap(); const page = take(PAGE.h * Pg * s); gap(); const row2 = take(PIC.h * K * s); gap();
  const sy = tablet ? row2 : take(2 * Rs * s); if (!tablet) gap(); const ty = take(line * s);
  const x = tablet ? hw - (PIC.w * k) / 2 - 0.22 : hw / 2 - 0.01;
  return { ...base, page: [0, page, Pg * s], start: [0, sy, Math.max(least, Rs * Math.min(1, s))], title: one(ty + 0.1, Math.min(Th * s, (2 * hw - 0.4) / 8.9)),
    pics: [[-x, row1, k], [x, row1, k], [-x, row2, k], [x, row2, k]], horizon: row2 + (tablet ? 0.2 : -0.4) };
}

// The same places as px boxes, for placing Start over the drawn one, for taps and for the bots
export function boxes(L) {
  const box = (x, y, w, h) => ({ x: L.W / 2 + (x - w / 2) * L.u, y: L.H / 2 - (y + h / 2) * L.u, w: w * L.u, h: h * L.u });
  const [px, py, p] = L.page, [sx, sy, r] = L.start, t = L.title.map(([i, x, y, h]) => box(x, y, (i ? WORDS.arcade : WORDS.cosy) * h, h * 1.1));
  const x0 = Math.min(...t.map((b) => b.x)), x1 = Math.max(...t.map((b) => b.x + b.w)), y0 = Math.min(...t.map((b) => b.y)), y1 = Math.max(...t.map((b) => b.y + b.h));
  return { page: box(px, py, PAGE.w * p, PAGE.h * p), start: box(sx, sy, 2 * r, 2 * r), title: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
    pics: L.pics.map(([x, y, k], i) => ({ id: PICS[i], ...box(x, y, PIC.w * k, PIC.h * k) })) };
}
