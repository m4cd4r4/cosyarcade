// Pebble Isle - the pattern board on screen (phase 6, Games Isle): a row of coloured pebbles to copy, a stone with empty
// dents under it, and a tray with one pebble of each colour, in the pairs board's frame (pairsui.js makeBoardShell). No
// words: the pebbles (each colour with its own ink mark, so colour-weak eyes can tell them apart), a glow on the dent
// to fill next, a yellow box for the tray pebble the keys point at, and the big cross to leave. The rules are gamessim.js
// Pattern; the wiring (keys, the pad, paying) is gamesgame.js. Visual numbers: PATTERN_UI.
import { makeBoardShell } from './pairsui.js';

export const PATTERN_UI = {
  gap: { wide: 14, tall: 8 },   // px between pebbles in a row (a phone's row of 5 needs the room)
  rowGap: 24,                   // px between the rows
  maxP: 130,                    // the biggest a pebble gets (a big screen)
  trayMin: 72,                  // px: and never smaller than a finger wants, however long the row
  trayMax: 1.4,                 // a tray pebble may be this much bigger than the row's (on a phone the row of 5 is small, the tray stays 64px+)
  pad: { wide: 12, tall: 8 },   // the row's and the stone's own padding (style.css .pattern .model, .dents, .tray)
  top: 168, bars: 100, frame: 48, edge: 12,   // as PAIRS_UI: clear of the World's bars, the board's own frame
  wrongMs: 520,                 // a wrong pebble hops this long
  doneMs: 1100,                 // the finished row glows this long before the board closes
  ink: '#1b2a49',
  // each colour and its mark (ink on the pebble): a dot, a stripe, a ring, a triangle
  pebbles: {
    red: { fill: '#ff5f5f', mark: 'dot' },
    blue: { fill: '#4dabf7', mark: 'stripe' },
    yellow: { fill: '#ffd43b', mark: 'ring' },
    green: { fill: '#51cf66', mark: 'tri' },
  },
};
const U = PATTERN_UI;

// A pebble drawn in code: a round stone in its colour, a shine, and its mark in ink.
export function pebbleSvg(colour) {
  const p = U.pebbles[colour] || { fill: '#ccc', mark: '' }, ink = U.ink;
  const mark = {
    dot: `<circle cx="50" cy="58" r="11" fill="${ink}"/>`,
    stripe: `<rect x="27" y="52" width="46" height="12" rx="6" fill="${ink}"/>`,
    ring: `<circle cx="50" cy="58" r="13" fill="none" stroke="${ink}" stroke-width="7"/>`,
    tri: `<path d="M50 43 L65 69 H35 Z" fill="${ink}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`,
  }[p.mark] || '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="56" rx="44" ry="37" fill="${p.fill}" stroke="${ink}" stroke-width="5"/>`
    + `<ellipse cx="33" cy="38" rx="11" ry="6" fill="#fff" opacity="0.55" transform="rotate(-20 33 38)"/>${mark}</svg>`;
}
// An empty dent in the stone.
const dentSvg = () => `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="56" rx="42" ry="34" fill="#7d8792" stroke="#5c6670" stroke-width="5"/><ellipse cx="50" cy="62" rx="32" ry="22" fill="#6a747e"/></svg>`;

// hooks: { placed(r), refused(), done(), leave() }.
export function makePatternUI(hooks) {
  const { el, board } = makeBoardShell('pattern', 'Copy the pebbles', () => hooks.leave());
  let sim = null, hop = -1, wrongT = null, doneT = null, pop = -1;

  function layout() {
    const w = window.innerWidth, h = window.innerHeight, tall = w < h, L = sim.len, n = sim.colours.length;
    el.classList.toggle('tall', tall);
    const shape = tall ? 'tall' : 'wide', gap = U.gap[shape], pad = U.pad[shape];
    const availW = (tall ? w - 2 * U.edge : w * 0.8) - U.frame - 2 * pad, availH = (tall ? h - U.top - 2 * U.edge : h - 2 * U.bars) - U.frame;
    const rowsH = availH - 2 * U.rowGap - 6 * pad;
    const pw = Math.floor(Math.min(U.maxP, (availW - gap * (L - 1)) / L, rowsH / (2 + U.trayMax)));
    const tw = Math.floor(Math.min(U.maxP, (availW - gap * (n - 1)) / n, Math.max(U.trayMin, pw * U.trayMax)));
    board.style.setProperty('--pw', pw + 'px');
    board.style.setProperty('--tw', tw + 'px');
    board.style.setProperty('--gap', gap + 'px');
    board.style.setProperty('--rowgap', U.rowGap + 'px');
    board.style.setProperty('--pad', pad + 'px');
  }
  function build() {
    board.textContent = '';
    const model = document.createElement('div'); model.className = 'model';
    sim.model.forEach((c) => { const p = document.createElement('span'); p.className = 'peb'; p.dataset.c = c; p.innerHTML = pebbleSvg(c); model.appendChild(p); });
    const dents = document.createElement('div'); dents.className = 'dents';
    sim.model.forEach((_, i) => { const d = document.createElement('span'); d.className = 'dent'; d.dataset.i = i; dents.appendChild(d); });
    const tray = document.createElement('div'); tray.className = 'tray';
    sim.colours.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'peb pick'; b.dataset.c = c; b.dataset.i = i;
      b.innerHTML = pebbleSvg(c);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); placeAt(i); });
      tray.appendChild(b);
    });
    board.append(model, dents, tray);
  }
  function render() {
    if (!sim) return;
    board.querySelectorAll('.dent').forEach((d, i) => {
      const full = i < sim.filled;
      if (d.dataset.full !== String(full)) { d.innerHTML = full ? pebbleSvg(sim.model[i]) : dentSvg(); d.dataset.full = String(full); }
      d.classList.toggle('next', !doneT && i === sim.filled);
      d.classList.toggle('pop', i === pop);
    });
    board.querySelectorAll('.tray .pick').forEach((b, i) => {
      b.classList.toggle('cursor', !doneT && i === sim.cursor);
      b.classList.toggle('hop', i === hop);
    });
  }
  function placeAt(c) {
    if (!sim || doneT) return null;
    sim.cursor = Number.isInteger(c) && c >= 0 && c < sim.colours.length ? c : sim.cursor;
    const r = sim.place(c);
    if (r.wrong) {
      if (wrongT) clearTimeout(wrongT);
      hop = c;
      wrongT = setTimeout(() => { wrongT = null; hop = -1; render(); }, U.wrongMs);
    } else if (r.ok) {
      pop = r.dent;
      setTimeout(() => { if (pop === r.dent) { pop = -1; render(); } }, 500);
    }
    if (!r.ok && !r.wrong) hooks.refused(); else hooks.placed(r);
    render();
    if (r.done) {
      board.classList.add('done');
      doneT = setTimeout(() => { doneT = null; api.close(); hooks.done(); }, U.doneMs);
      render();
    }
    return r;
  }
  const api = {
    el,
    get isOpen() { return !!sim; },
    get sim() { return sim; },
    get finishing() { return !!doneT; },
    open(p) {
      api.close();
      sim = p;
      el.hidden = false; board.classList.remove('done');
      layout(); build(); render();
    },
    close() {
      for (const t of [wrongT, doneT]) if (t) clearTimeout(t);
      wrongT = doneT = null; sim = null; hop = -1; pop = -1;
      el.hidden = true; board.textContent = '';
    },
    // The keys or the pad: left/right along the tray (up and down have nowhere to go); the press places the pebble.
    move(d, row = false) { if (!sim || doneT || row) return; sim.move(d); render(); },
    pickHere() { return sim ? placeAt(sim.cursor) : null; },
    place: (c) => placeAt(c),
    resize() { if (sim) { layout(); render(); } },
  };
  window.addEventListener('resize', () => api.resize());
  return api;
}
