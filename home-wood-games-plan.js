// The wooden Games page's places and picking rules (home-wood-games.html, plan docs/home/PROJECT-PLAN.md, G1). It draws
// nothing and touches no DOM, so the page, its picture and node --test (tests/home-wood-games.test.mjs) share it.
// Places are in world units, as in home-wood-plan.js: x to the right, y up, 0 the middle of the screen, u px to one unit.
import { PICS, PIC, kindOf } from './home-wood-plan.js';

export const GAMES = PICS; // skyhop, kart, isle, chess: round the ring, to the right
export const NAMES = { skyhop: 'Sky Hop', kart: 'Block Kart', isle: 'Pebble Isle', chess: 'Chess' };
export const BOARD = 0.95;                                // the name board hangs this far below its picture, at size 1
export const CARD = { w: PIC.w, h: PIC.h + BOARD };       // a card: the picture's frame and its name board
export const RIM = { w: 5.04, h: 4.4 };                    // the ring round the picked card's frame
export const T = {
  drop: 0.09,    // on arrival the cards come down on their ropes, one this much after the last
  moment: 1.7,   // the picked picture plays its moment this long...
  every: 4.6,    // ...and again this often while it stays picked
  sink: 0.26,    // the old scenery takes this long to go down
  rise: 0.5,     // and the new one this long to come up
};
const VIEW = { wide: [16.2, 10.1], short: [16.2, 10.1], tablet: [11.4, 15.2], tall: [7.1, 15.3] }; // what the screen must hold
const PRESS_PX = 76; // 2 cm: Home and the arrows
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const upright = (kind) => kind === 'tablet' || kind === 'tall';

// Home, in px: top left beside the row, or bottom left under the two by two
export function homeBox(W, H) {
  const d = Math.max(PRESS_PX, H * 0.08), up = upright(kindOf(W, H));
  return up ? { x: W * 0.04, y: H * 0.97 - d, w: d, h: d } : { x: W * 0.02, y: H * 0.02, w: d, h: d };
}

// The four cards stand on a ring that turns: the picked one large in front, one to each side, one small behind it.
// { kind, u, hw, hh, front, side, rear: [x, y, size] by card middle, turn: [x, y] of the right arrow, set: [y, size] the
//   scenery's ground line, band: [left y, right y] the top edge of the ground in front, cats: [[x, y, size]] }
export function layout(W, H) {
  const kind = kindOf(W, H), [vw, vh] = VIEW[kind], u = Math.min(W / vw, H / vh), hw = W / 2 / u, hh = H / 2 / u, home = homeBox(W, H), arrow = PRESS_PX / u;
  const base = { kind, W, H, u, hw, hh };
  if (upright(kind)) { // the three others in a row along the top, the picked one under them, the cats bottom right
    const k = Math.min((2 * hw - 1) / 3 / CARD.w, 0.62), top = hh - 0.3, x = CARD.w * k + 0.25, y = top - (CARD.h * k) / 2;
    const roof = top - CARD.h * k - 0.42, big = Math.min((2 * hw - 0.75) / RIM.w, (roof + hh * 0.3) / CARD.h, 1.35), foot = roof - CARD.h * big, room = foot + hh;
    const s = Math.min(1.1, kind === 'tall' ? (room - arrow - 0.25) / 3.72 : room / 3.9) /* on a phone Roxy's ears stay under the arrow */, right = (home.x + home.w) / u - hw + 0.15, roxy = hw - 1.4 * s, batman = Math.max(right + 1.2 * s, roxy - 2.3 * s);
    const beside = (CARD.w * big) / 2 + 0.3 + arrow / 2;
    return { ...base, front: [0, roof - (CARD.h * big) / 2, big], side: [x, y, k], rear: [0, y, k], turn: beside + arrow / 2 < hw - 0.1 ? [beside, foot + (CARD.h * big) / 2] : [hw - 0.35 - arrow / 2, foot - 0.12 - arrow / 2],
      set: [foot + 0.2, clamp(hw / 5.2, 0.75, 1.25)], band: [foot - room * 0.3, foot - room * 0.18], cats: [[batman, -hh + 0.75 * s, s * 0.9], [roxy, -hh + 0.42 * s, s]] };
  }
  // the picked one in the middle, a cat and a smaller card on each side of it, the fourth above
  const back = 0.5, roof = hh - 0.3 - CARD.h * back - 0.28, big = Math.min((roof + hh * 0.8) / 1.03 / CARD.h, 1.35), k = 0.64, out = Math.min(hw - 0.4 - (CARD.w * k) / 2, kind === 'short' ? 7.2 : 6.6);
  const y = Math.min(hh - 0.3 - (CARD.h * k) / 2, H / 2 / u - (home.y + home.h) / u - 0.2 - (CARD.h * k) / 2), s = clamp((y - (CARD.h * k) / 2 + hh - 0.75) / 3.6, 0.7, 1.05), cat = Math.min(hw - 1.85 * s, out);
  const front = roof - (CARD.h * big) / 2, half = (CARD.w * big * 1.03) / 2;
  return { ...base, front: [0, front, big], side: [out, y, k], rear: [0, hh - 0.3 - (CARD.h * back) / 2, back], turn: [(half + cat - 1.25 * s) / 2, y - (CARD.h * k) / 2 - 0.15 - arrow / 2],
    set: [-hh * 0.36, clamp(hh / 4.6, 0.9, 1.25)], band: [-hh * 0.52, -hh * 0.46], cats: [[-cat, -hh + 0.5 * s, s], [cat, -hh + 0.5 * s, s]] };
}

// Where a card is that stands r places round from the front, r any number: [x, y, size, near], near 1 in front to -1 behind
export function ringAt(L, r) {
  const a = (r * Math.PI) / 2, c = Math.cos(a), to = c >= 0 ? L.front : L.rear, n = Math.abs(c), mix = (i) => L.side[i] + (to[i] - L.side[i]) * n;
  return [Math.sin(a) * L.side[0], mix(1), mix(2), c];
}
// how many places round card i stands from the picked one, the short way: -1 left, 0 in front, 1 right, 2 behind
export const away = (i, picked) => { const r = (((i - picked) % 4) + 4) % 4; return r === 3 ? -1 : r; };

// The same places as px boxes: for the links laid over the drawn cards, and for the bots
export function boxes(L, picked = 0) {
  const box = (x, y, w, h) => ({ x: L.W / 2 + (x - w / 2) * L.u, y: L.H / 2 - (y + h / 2) * L.u, w: w * L.u, h: h * L.u }), d = PRESS_PX / L.u;
  return { home: homeBox(L.W, L.H), cards: GAMES.map((id, i) => { const [x, y, k] = ringAt(L, away(i, picked)); return { id, ...box(x, y, CARD.w * k, CARD.h * k) }; }),
    turns: [-1, 1].map((s) => box(s * L.turn[0], L.turn[1], d, d)), cats: L.cats.map(([x, y, s]) => box(x, y + 1.6 * s, 2.5 * s, 3.2 * s)) };
}

// Which way a key turns the ring, 0 for none
const STEP = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1, KeyA: -1, KeyD: 1, KeyW: -1, KeyS: 1 };
export const steps = (code) => STEP[code] || 0;
export const next = (now, by) => (((now + by) % GAMES.length) + GAMES.length) % GAMES.length;
