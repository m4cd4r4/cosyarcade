// Pebble Isle - the picture book on screen (phase 8, slice 3; docs/village/PROJECT-PLAN.md "Phase 8", "The picture book").
// The rules are booksim.js (what is found, how many); game.js opens it (the book stand in the house, the book button on the
// jobs board) and hands it the pictures. The look is style.css .gboard.book.
//   - Four pages (Bugs, Fish, Garden, Friends), each a big tab with a picture (no words). An entry not found yet is a grey
//     shape of its own picture; found, it is in colour with a little count ("9+" past 9).
//   - A tap (or Space, Enter, the pad's A on the yellow box) on a found entry shows it big in the middle with a bounce, and a
//     child who reads (year 1-2) its name under it (words.js book.<page>.<id>); a younger child gets no label element at all.
//     On a grey entry the shape only wiggles: finding it is the reveal.
//   - Pages: a tap on a tab, the arrow keys left and right, keys 1 to 4, the pad left and right. Up and down (keys or pad) move
//     the yellow box along the page's entries. Esc, B (key or pad) or the big cross close the big view, then the book; nothing
//     is lost. Esc is caught on the way down so it never pauses the World. The World's clock rests while the book is open.
import { makeBoardShell } from './pairsui.js';

const BOOK_UI = {
  card: 112,                    // an entry (px), smaller when the screen is; never under 64
  min: 64,
  gap: 14,
  frame: 48,                    // the board's padding and border, both sides
  edge: 12,
  top: 168,                     // on a tall screen the book starts under the World's two rows
  tab: 64,                      // a page's tab
  tabGap: 10,
  big: 220,                     // the big view's picture (px), smaller on a small screen
  nine: 9,                      // a count past this shows as "9+"
  wiggleMs: 600,
};
const P = BOOK_UI;
const INK = '#1b2a49';

// An open book, drawn in code: the book stand's hand picture, the jobs board's book button, the stand's sign.
export const BOOK_ICON = `<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><path d="M24 12 Q14 6 4 9 L4 39 Q14 36 24 42 Q34 36 44 39 L44 9 Q34 6 24 12 Z" fill="#4dabf7" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 14 Q15 9 7 11 L7 36 Q15 34 24 39 Z" fill="#fff"/><path d="M24 14 Q33 9 41 11 L41 36 Q33 34 24 39 Z" fill="#fff8e8"/><path d="M24 14 L24 39" stroke="${INK}" stroke-width="2"/><circle cx="15" cy="21" r="4" fill="#e8322e" stroke="${INK}" stroke-width="1.5"/><path d="M28 26 Q33 20 38 26 Q33 30 28 26 Z" fill="#ffa62b" stroke="${INK}" stroke-width="1.5"/></svg>`;

// The three critters' faces (Friends page), drawn in code in their cast colours (shared/cast palettes).
export function friendIcon(id, px = 48) {
  const svg = (body) => `<svg viewBox="0 0 48 48" width="${px}" height="${px}" aria-hidden="true">${body}</svg>`;
  if (id === 'quokka') return svg(`<circle cx="12" cy="15" r="4.5" fill="#a97c52" stroke="#5a3a22" stroke-width="2.5"/><circle cx="36" cy="15" r="4.5" fill="#a97c52" stroke="#5a3a22" stroke-width="2.5"/><ellipse cx="24" cy="27" rx="16" ry="17" fill="#a97c52" stroke="#5a3a22" stroke-width="2.5"/><ellipse cx="24" cy="33" rx="9" ry="7" fill="#d9b58a"/><circle cx="17" cy="23" r="2.6" fill="#1e140c"/><circle cx="31" cy="23" r="2.6" fill="#1e140c"/><ellipse cx="24" cy="29" rx="3" ry="2.2" fill="#3a2414"/><path d="M19 34 Q24 38 29 34" fill="none" stroke="#3a2414" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="30" r="3" fill="rgba(255,140,160,.6)"/><circle cx="35" cy="30" r="3" fill="rgba(255,140,160,.6)"/>`);
  if (id === 'kookaburra') return svg(`<path d="M10 22 Q12 6 26 6 Q38 7 40 20 L40 34 Q34 44 22 43 Q10 41 10 30 Z" fill="#f2ead6" stroke="#3a2814" stroke-width="2.5"/><path d="M12 14 Q22 3 36 10 L34 17 Q24 11 14 18 Z" fill="#9a7a55"/><path d="M14 22 L32 20" stroke="#4a3420" stroke-width="4" stroke-linecap="round"/><circle cx="18" cy="21" r="3" fill="#1a1208"/><circle cx="17" cy="20" r="1" fill="#fff"/><path d="M26 25 L46 28 L28 31 Z" fill="#2e2a26" stroke="#3a2814" stroke-width="1.5" stroke-linejoin="round"/><path d="M28 31 L44 29" stroke="#e6d8b8" stroke-width="2.5"/>`);
  if (id === 'emu') return svg(`<path d="M20 47 L20 30 Q20 24 24 22 Q28 24 28 30 L28 47" fill="#4c6fa0" stroke="#3a2210" stroke-width="2.5"/><ellipse cx="24" cy="16" rx="11" ry="10" fill="#5a4a3c" stroke="#3a2210" stroke-width="2.5"/><path d="M14 10 Q16 3 20 8 M22 7 Q24 1 27 7 M29 8 Q33 3 34 10" fill="none" stroke="#4a3c30" stroke-width="2.5" stroke-linecap="round"/><circle cx="19" cy="15" r="3.4" fill="#fff"/><circle cx="19.5" cy="15.5" r="1.7" fill="#1a0f05"/><circle cx="29" cy="15" r="3.4" fill="#fff"/><circle cx="28.5" cy="15.5" r="1.7" fill="#1a0f05"/><path d="M19 21 Q24 30 29 21 Z" fill="#e8b04a" stroke="#3a2210" stroke-width="2" stroke-linejoin="round"/>`);
  return svg(`<circle cx="24" cy="24" r="16" fill="#adb5bd" stroke="${INK}" stroke-width="2.5"/>`);
}

// pages: [{ id, ids, tab (its tab's picture), counts (false: no count, a friend is met once) }]; pic(page, id) = the entry's picture (svg or an emoji); count(page, id) = times
// found (0 = not yet); word(key) = a reader's label, or null for a child who does not read (then no label element is made).
export function makeBookUI({ pages, pic, count, word = () => null, onOpen = () => {}, onClose = () => {} }) {
  const { el, board, close } = makeBoardShell('book', 'Picture book', () => hide());
  const tabs = document.createElement('div'); tabs.className = 'book-tabs';
  const grid = document.createElement('div'); grid.className = 'book-grid';
  board.append(tabs, grid);
  const big = document.createElement('div'); big.className = 'book-big'; big.hidden = true;
  el.append(big);
  let isOpen = false, page = 0, sel = 0, bigId = null, cols = 3, wiggles = 0;

  tabs.innerHTML = pages.map((p, i) => `<button type="button" class="book-tab" data-page="${p.id}" data-i="${i}" aria-label="${p.id}"><span class="pic">${p.tab}</span></button>`).join('');
  const tabEls = [...tabs.querySelectorAll('.book-tab')];
  const label = (id) => word('book.' + pages[page].id + '.' + id);
  const shown = (n) => (n > P.nine ? P.nine + '+' : String(n));

  function render() {
    const pg = pages[page];
    tabEls.forEach((t, i) => t.classList.toggle('on', i === page));
    sel = Math.min(sel, pg.ids.length - 1);
    grid.innerHTML = pg.ids.map((id, i) => {
      const n = count(pg.id, id);
      return `<button type="button" class="bentry ${n ? 'found' : 'grey'}${i === sel ? ' sel' : ''}" data-id="${id}" data-i="${i}" aria-label="${n ? id : 'not found yet'}"><span class="pic">${pic(pg.id, id)}</span>${n && pg.counts !== false ? `<b class="count">${shown(n)}</b>` : ''}</button>`;
    }).join('');
    layout();
  }
  // As big as the screen allows: three across on a phone (two for four entries), up to five across wider.
  function layout() {
    if (!isOpen) return;
    const w = window.innerWidth, h = window.innerHeight, tall = w < h, n = pages[page].ids.length;
    el.classList.toggle('tall', tall);
    const colsOf = (k) => (tall ? (k === 4 ? 2 : Math.min(3, k)) : k <= 5 ? k : k === 6 ? 3 : 5);
    cols = colsOf(n);
    // the board keeps the size of its biggest page, so the tabs never jump as the pages turn
    const maxCols = Math.max(...pages.map((p) => colsOf(p.ids.length))), rows = Math.max(...pages.map((p) => Math.ceil(p.ids.length / colsOf(p.ids.length))));
    const availW = (tall ? w - 2 * P.edge : w * 0.9) - P.frame;
    const availH = (tall ? h - P.top - 2 * P.edge : h - 2 * P.edge - 120) - P.frame - P.tab - P.gap;
    const card = Math.floor(Math.max(P.min, Math.min(P.card, (availW - P.gap * (maxCols - 1)) / maxCols, (availH - P.gap * (rows - 1)) / rows)));
    board.style.setProperty('--card', card + 'px');
    grid.style.width = maxCols * card + (maxCols - 1) * P.gap + 'px';
    grid.style.minHeight = rows * card + (rows - 1) * P.gap + 'px';
    grid.style.setProperty('--cols', cols);
    big.style.setProperty('--big', Math.round(Math.min(P.big, w * 0.55, h * 0.4)) + 'px');
  }

  function setPage(i) {
    const to = (i + pages.length) % pages.length;
    if (to === page) return;
    page = to; sel = 0; hideBig(); render();
  }
  function moveSel(d) {
    const n = pages[page].ids.length;
    sel = (sel + d + n) % n;
    grid.querySelectorAll('.bentry').forEach((e, i) => e.classList.toggle('sel', i === sel));
  }
  // An entry pressed: found, its big view (a second press on it closes it); grey, a wiggle.
  function pressEntry(i) {
    const pg = pages[page], id = pg.ids[i];
    if (id === undefined) return;
    sel = i; moveSel(0);
    if (!count(pg.id, id)) {
      const e = grid.querySelector(`.bentry[data-i="${i}"]`);
      if (e) { e.classList.remove('wiggle'); void e.offsetWidth; e.classList.add('wiggle'); }
      wiggles++;
      return;
    }
    if (bigId === id) { hideBig(); return; }
    bigId = id;
    const t = label(id);
    big.innerHTML = `<span class="pic">${pic(pg.id, id)}</span>` + (t ? `<span class="word">${t}</span>` : '');
    big.dataset.id = id;
    big.hidden = false; big.classList.remove('in'); void big.offsetWidth; big.classList.add('in');
  }
  function hideBig() { bigId = null; big.hidden = true; big.innerHTML = ''; }   // its name goes with it (a label only while it shows)

  function open(at = null) {
    if (isOpen) return;
    if (at !== null) { const i = pages.findIndex((p) => p.id === at); if (i >= 0) page = i; }
    isOpen = true; el.hidden = false; hideBig(); render(); onOpen();
  }
  function hide() {
    if (!isOpen) return;
    isOpen = false; el.hidden = true; hideBig(); onClose();
  }
  // B, Esc: the big view first, then the book.
  const back = () => { if (bigId !== null) hideBig(); else hide(); };

  tabs.addEventListener('pointerdown', (e) => { const t = e.target.closest('.book-tab'); if (!t) return; e.preventDefault(); e.stopPropagation(); setPage(+t.dataset.i); });
  grid.addEventListener('pointerdown', (e) => { const t = e.target.closest('.bentry'); if (!t) return; e.preventDefault(); e.stopPropagation(); pressEntry(+t.dataset.i); });
  big.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); hideBig(); });
  el.addEventListener('pointerdown', (e) => { if (e.target === close) return; e.preventDefault(); e.stopPropagation(); if (bigId !== null) hideBig(); });   // a tap off the pages closes the big view only
  // The keys while the book is open: only its own are caught on the way down (so Esc never pauses the World and the walk keys
  // never move the cat); every other key (P, F5, Ctrl+R, F12, Tab) goes through untouched.
  const KEYS = {
    ArrowLeft: () => setPage(page - 1), KeyA: () => setPage(page - 1), ArrowRight: () => setPage(page + 1), KeyD: () => setPage(page + 1),
    ArrowUp: () => moveSel(-1), KeyW: () => moveSel(-1), ArrowDown: () => moveSel(1), KeyS: () => moveSel(1),
    Digit1: () => setPage(0), Digit2: () => setPage(1), Digit3: () => setPage(2), Digit4: () => setPage(3),
    Space: () => pressEntry(sel), Enter: () => pressEntry(sel), Escape: back, KeyB: back,
  };
  window.addEventListener('keydown', (e) => {
    if (!isOpen || !KEYS[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat || e.code.startsWith('Arrow')) KEYS[e.code]();
  }, { capture: true });
  window.addEventListener('resize', () => layout());

  return {
    open, close: hide,
    get isOpen() { return isOpen; },
    // The pad, from game.js's frame while the book is open: left and right turn the pages, up and down move the yellow box,
    // A presses the entry in it, B goes back.
    padStep(pad) {
      if (pad.pressed('left')) setPage(page - 1);
      if (pad.pressed('right')) setPage(page + 1);
      if (pad.pressed('up')) moveSel(-1);
      if (pad.pressed('down')) moveSel(1);
      if (pad.pressed('a')) pressEntry(sel);
      if (pad.pressed('b')) back();
    },
    get test() {
      const r = (x) => { const b = x.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
      return {
        open: isOpen, page: pages[page].id, sel, cols, wiggles,
        tabs: isOpen ? tabEls.map((t) => ({ page: t.dataset.page, on: t.classList.contains('on'), ...r(t) })) : [],
        entries: isOpen ? [...grid.querySelectorAll('.bentry')].map((e) => ({ id: e.dataset.id, found: e.classList.contains('found'), grey: e.classList.contains('grey'), count: e.querySelector('.count')?.textContent ?? null,
          wiggle: e.classList.contains('wiggle'), sel: e.classList.contains('sel'), filter: getComputedStyle(e.querySelector('.pic')).filter, ...r(e) })) : [],
        big: isOpen && !big.hidden ? { id: bigId, word: big.querySelector('.word')?.textContent ?? null, ...r(big) } : null,
        close: isOpen ? r(close) : null, board: isOpen ? r(board) : null,
        words: [...el.querySelectorAll('.word')].length,
      };
    },
  };
}
