// Pebble Isle - the sorting board on screen (phase 6, Games Isle): things in a row over three baskets, in the pairs
// board's frame (pairsui.js makeBoardShell). No words: the pictures, the baskets (painted their colour, or a badge with
// a shape or dots), a yellow box for what the keys point at, a glow on the thing taken, and the big cross to leave.
// The rules are gamessim.js SortGame; the wiring (keys, the pad, paying) is gamesgame.js. Visual numbers: SORT_UI.
import { makeBoardShell } from './pairsui.js';

export const SORT_UI = {
  gap: 14,                      // px between things
  rowGap: 26,                   // px between the things and the baskets
  maxT: 150,                    // the widest a thing gets (a big screen)
  basketW: { wide: 1.6, tall: 1.0 },   // a basket's width over a thing's
  basketH: 0.95,                // a basket's height over its width
  peek: 0.2,                    // room over the baskets (in things' widths) for what is in them to peek out
  dots: 34,                     // the old child's round dots over the things (px, with their margin)
  cols: { wide: 6, tall: 3 },   // things per row
  top: 168, bars: 100, frame: 48, edge: 12,   // as PAIRS_UI: clear of the World's bars, the board's own frame
  wrongMs: 520,                 // a thing sent back hops this long
  roundMs: 900,                 // a finished round glows this long before the next is dealt
  doneMs: 1100,                 // the last round glows this long before the board closes
  ink: '#1b2a49', wicker: '#d9a05b', wickerDark: '#b9803f',
  colours: { red: '#ff4d4d', yellow: '#ffd43b', green: '#51cf66', purple: '#9775fa' },
  tints: ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#b197fc', '#ff922b', '#f783ac', '#a9714b'],   // the shape round's things: every one a different colour
  pics: { strawberry: '🍓', lemon: '🍋', banana: '🍌', greenApple: '🍏', broccoli: '🥦', grapes: '🍇', aubergine: '🍆' },   // colour things the pocket has no picture for
};
const U = SORT_UI;

// A shape drawn in code: 'round', 'long', 'star' or 'triangle', filled `fill`, outlined in ink (a badge's shape is ink on white).
export function shapeSvg(kind, fill, px) {
  const s = `fill="${fill}" stroke="${U.ink}" stroke-width="5" stroke-linejoin="round"`;
  let d;
  if (kind === 'round') d = `<circle cx="50" cy="50" r="34" ${s}/>`;
  else if (kind === 'long') d = `<rect x="8" y="34" width="84" height="32" rx="16" ${s}/>`;
  else if (kind === 'triangle') d = `<path d="M50 14 L88 82 H12 Z" ${s}/>`;
  else {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 17 : 40; pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(53 + Math.sin(a) * r).toFixed(1)}`); }
    d = `<polygon points="${pts.join(' ')}" ${s}/>`;
  }
  return `<svg viewBox="0 0 100 100" width="${px}" height="${px}" aria-hidden="true">${d}</svg>`;
}
// The basket: a wicker tub (or one painted its colour) with a white badge on its front for a shape or dots.
function basketSvg(sort, b) {
  const k = sort.baskets[b], colour = sort.kind === 'colour' ? U.colours[k.key] : null;
  const body = colour || U.wicker, rim = colour ? U.ink : U.wickerDark;
  let badge = '';
  if (sort.kind === 'shape') badge = `<circle cx="60" cy="58" r="25" fill="#fff" stroke="${U.ink}" stroke-width="4"/><g transform="translate(38 36) scale(0.44)">${shapeSvg(k.key, U.ink, 100).replace(/<\/?svg[^>]*>/g, '')}</g>`;
  else if (sort.kind === 'count') {
    const n = k.key, xs = n === 1 ? [60] : n === 2 ? [50, 70] : n === 3 ? [44, 60, 76] : [40, 53, 67, 80];
    badge = `<rect x="30" y="42" width="60" height="32" rx="16" fill="#fff" stroke="${U.ink}" stroke-width="4"/>${xs.map((x) => `<circle cx="${x}" cy="58" r="${n > 3 ? 5.5 : 7}" fill="${U.ink}"/>`).join('')}`;
  }
  const weave = colour ? '' : [40, 52, 64, 76].map((y) => `<path d="M${14 + (y - 30) * 0.12} ${y} H${106 - (y - 30) * 0.12}" stroke="${U.wickerDark}" stroke-width="3"/>`).join('');
  return `<svg viewBox="0 0 120 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M8 26 H112 L100 94 Q99 97 95 97 H25 Q21 97 20 94 Z" fill="${body}" stroke="${U.ink}" stroke-width="5" stroke-linejoin="round"/>${weave}
    <rect x="4" y="18" width="112" height="14" rx="7" fill="${rim}" stroke="${U.ink}" stroke-width="5"/>${badge}</svg>`;
}

// hooks: { took(), dropped(r), refused(), roundDone(), done(), leave() }. icons: { kind: picture } for the things.
export function makeSortUI(hooks, icons) {
  const { el, board } = makeBoardShell('sorting', 'Sort the baskets', () => hooks.leave());
  const pics = { ...icons, ...U.pics };
  let game = null, cur = { row: 0, i: 0 }, wrongT = null, roundT = null, doneT = null, hop = -1, cols = U.cols.wide, tw = 100;
  const sort = () => game.sort;

  function layout() {
    const w = window.innerWidth, h = window.innerHeight, tall = w < h, shape = tall ? 'tall' : 'wide';
    el.classList.toggle('tall', tall);
    cols = U.cols[shape];
    const rows = Math.ceil(sort().things.length / cols), bw = U.basketW[shape], dots = game.kinds.length > 1 ? U.dots : 0, k = sort().baskets.length;
    const availW = (tall ? w - 2 * U.edge : w * 0.8) - U.frame, availH = (tall ? h - U.top - 2 * U.edge : h - 2 * U.bars) - U.frame;
    tw = Math.floor(Math.min(U.maxT, (availW - U.gap * (cols - 1)) / cols, (availW - U.gap * (k - 1)) / (k * bw),
      (availH - dots - U.rowGap - U.gap * (rows - 1)) / (rows + bw * U.basketH + U.peek)));
    board.style.setProperty('--tw', tw + 'px');
    board.style.setProperty('--cols', cols);
    board.style.setProperty('--bw', Math.round(tw * bw) + 'px');
    board.style.setProperty('--bh', Math.round(tw * bw * U.basketH) + 'px');
    board.style.setProperty('--gap', U.gap + 'px');
    board.style.setProperty('--rowgap', U.rowGap + 'px');
    board.style.setProperty('--peek', Math.round(tw * U.peek) + 'px');
  }
  function thingHtml(t) {
    return t.key && sort().kind === 'shape' ? shapeSvg(t.pic, U.tints[t.tint % U.tints.length], Math.round(tw * 0.78)) : `<span class="pic">${pics[t.pic] || '?'}</span>`;
  }
  function build() {
    board.textContent = '';
    const s = sort();
    if (game.kinds.length > 1) {
      const dots = document.createElement('div'); dots.className = 'rounds';
      game.kinds.forEach((_, i) => { const d = document.createElement('span'); d.className = 'round' + (i < game.round ? ' past' : i === game.round ? ' now' : ''); dots.appendChild(d); });
      board.appendChild(dots);
    }
    const row = document.createElement('div'); row.className = 'things';
    s.things.forEach((t, i) => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'thing'; c.dataset.i = i;
      c.innerHTML = thingHtml(t);
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); takeAt(i); });
      row.appendChild(c);
    });
    const bs = document.createElement('div'); bs.className = 'baskets';
    s.baskets.forEach((_, b) => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'basket'; c.dataset.b = b;
      c.innerHTML = `<span class="in"></span>${basketSvg(s, b)}`;
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); dropAt(b); });
      bs.appendChild(c);
    });
    board.append(row, bs);
  }
  function render() {
    if (!game) return;
    const s = sort(), busy = !!(roundT || doneT);
    board.querySelectorAll('.thing').forEach((c, i) => {
      c.classList.toggle('gone', s.where[i] >= 0);
      c.classList.toggle('held', s.held === i);
      c.classList.toggle('hop', hop === i);
      c.classList.toggle('cursor', !busy && cur.row === 0 && cur.i === i);
    });
    board.querySelectorAll('.basket').forEach((c, b) => {
      c.classList.toggle('cursor', !busy && cur.row === 1 && cur.i === b);
      c.classList.toggle('full', s.kind === 'count' && s.baskets[b].got >= s.baskets[b].need);
      const inside = s.things.map((t, i) => (s.where[i] === b ? i : -1)).filter((i) => i >= 0);
      c.querySelector('.in').innerHTML = inside.map((i) => `<span class="one">${thingHtml(s.things[i])}</span>`).join('');
    });
  }
  // the next thing still in the row from i on (wrapping), or -1
  function nextThing(i, d = 1) {
    const s = sort(), n = s.things.length;
    for (let k = 0; k < n; k++) { const j = (((i + d * k) % n) + n) % n; if (s.where[j] < 0) return j; }
    return -1;
  }
  function takeAt(i) {
    if (!game || roundT || doneT) return null;
    const r = sort().take(i);
    if (!r.ok) { hooks.refused(); render(); return r; }
    cur = { row: 1, i: 1 };
    hooks.took(); render();
    return r;
  }
  function dropAt(b) {
    if (!game || roundT || doneT) return null;
    const s = sort(), t = s.held, r = s.drop(b);
    if (!r.ok && !r.wrong) { hooks.refused(); render(); return r; }
    if (r.wrong) {
      if (wrongT) clearTimeout(wrongT);
      hop = r.thing;
      wrongT = setTimeout(() => { wrongT = null; hop = -1; render(); }, U.wrongMs);
      cur = { row: 0, i: t };
    } else cur = { row: 0, i: Math.max(0, nextThing(t)) };
    hooks.dropped(r); render();
    if (r.done) {
      board.classList.add('done');
      if (game.finished) doneT = setTimeout(() => { doneT = null; api.close(); hooks.done(); }, U.doneMs);
      else roundT = setTimeout(() => { roundT = null; game.next(); board.classList.remove('done'); cur = { row: 0, i: 0 }; layout(); build(); render(); hooks.roundDone(); }, U.roundMs);
    }
    return r;
  }
  const api = {
    el,
    get isOpen() { return !!game; },
    get game() { return game; },
    get cursor() { return { ...cur }; },
    get finishing() { return !!(roundT || doneT); },
    get cols() { return cols; },
    open(g) {
      api.close();
      game = g; cur = { row: 0, i: 0 };
      el.hidden = false; board.classList.remove('done');
      layout(); build(); render();
    },
    close() {
      for (const t of [wrongT, roundT, doneT]) if (t) clearTimeout(t);
      wrongT = roundT = doneT = null; game = null; hop = -1;
      el.hidden = true; board.textContent = '';
    },
    // The keys or the pad: left/right along the row (the things still out, or the baskets), up to the things, down to the
    // baskets; the press takes the thing or drops into the basket.
    move(d, row = false) {
      if (!game || roundT || doneT) return;
      if (row) {
        const to = d < 0 ? 0 : 1;
        if (to !== cur.row) cur = to ? { row: 1, i: 1 } : { row: 0, i: Math.max(0, nextThing(sort().held >= 0 ? sort().held : 0)) };
      } else if (cur.row === 1) cur.i = (cur.i + d + sort().baskets.length) % sort().baskets.length;
      else { const j = nextThing(cur.i + d, d); if (j >= 0) cur.i = j; }
      render();
    },
    pickHere() { if (!game) return null; return cur.row === 0 ? takeAt(cur.i) : dropAt(cur.i); },
    take: (i) => takeAt(i),
    drop: (b) => dropAt(b),
    resize() { if (game) { layout(); build(); render(); } },
  };
  window.addEventListener('resize', () => api.resize());
  return api;
}
