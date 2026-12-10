// Pebble Isle - today's jobs on screen (phase 7, slice 1): the board button at the top and the full-screen board it opens.
// Each job is its picture, a green tick when done; a child who reads (year 1-2, words.js) also gets a short label under each
// picture on the board, and beside the button's one picture in its no-board / present / done states. The rules are todaysim.js; game.js wires it (when to check,
// the sign by the house door, the voice). Visual numbers: TODAY_UI; the look is style.css .today-btn and .gboard.today.
//   - The button: one 64px pill with the jobs' pictures small inside it. It sits right of the hearts pill at every width
//     (on a phone both are on the second row: the top row right of home is the shared top bar). Clear of the bedtime strip and the bar.
//   - The board: the same pictures large, over the island in the Games Isle boards' frame (pairsui.js makeBoardShell). A tap
//     anywhere, the cross, Esc, Space, Enter or the pad's A or B closes it; Esc is caught so it never pauses the World.
//   - The button's states, each a picture: no board yet (a closed box), jobs to do (their pictures; a little wrapped box
//     beside them while an older present waits), the board finished with its present waiting (a wrapped box with a bow), the
//     present opened (a big tick). The board shows five boxes along its top that fill toward the big present (slice 2).
//   - Under the board's corner (phase 8): the picture book's button, a tap or click only; it closes the board and opens the book.
import { makeBoardShell } from './pairsui.js';

export const TODAY_UI = {
  gap: 12,                      // px between the button and what it sits beside
  noBoard: '📦',                // no board yet: a closed box
  present: '🎁',                // the board finished, its present waiting by the house door (a box with a bow)
  done: '✔',                    // the present opened: nothing more today
  card: 112,                    // a job's card on the board (px), smaller when the screen is
  cardGap: 14,
  frame: 48,                    // the board's padding and border, both sides
  edge: 12,
  top: 168,                     // on a tall screen the board starts under the World's two rows
};
const P = TODAY_UI;

// pic(k) = the picture for job kind k (an emoji, or svg markup drawn in code). heartsEl: what the button sits beside.
// word(key) = the label for a words.js key, or null for a child who does not read (then no label element is made at all).
// book = { icon, open } (phase 8): the picture book's button in the board's bottom corner (tap or click only, never the
// board's tap-anywhere close); open() is game.js's, which closes the board first.
export function makeTodayUI({ pic, heartsEl, word = () => null, onOpen = () => {}, book = null }) {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'today-btn'; btn.setAttribute('aria-label', "Today's jobs");
  document.body.appendChild(btn);
  const { el, board, close } = makeBoardShell('today', "Today's jobs", () => hide());
  let jobs = [], shown = '', isOpen = false;
  let bookBtn = null;
  if (book) {
    bookBtn = document.createElement('button');
    bookBtn.type = 'button'; bookBtn.className = 'today-book'; bookBtn.setAttribute('aria-label', 'Picture book'); bookBtn.innerHTML = book.icon;
    bookBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); book.open(); });
  }

  const tick = (done) => (done ? '<b class="tick" aria-hidden="true">✔</b>' : '');
  let gifts = { waiting: 0, filled: 0, every: 5 };
  // extra (slice 2): { waiting: boxes by the house door, filled: of the five boxes toward the big present, every: five }
  function render(today, extra = gifts) {
    jobs = today.jobs.map((j) => ({ k: j.k, done: !!j.done }));
    gifts = { waiting: extra.waiting || 0, filled: extra.filled || 0, every: extra.every || 5 };
    const key = JSON.stringify([jobs, gifts]);
    if (key === shown) return;
    const grew = shown && jobs.filter((j) => j.done).length > JSON.parse(shown)[0].filter((j) => j.done).length;
    shown = key;
    const all = jobs.length > 0 && jobs.every((j) => j.done);
    btn.classList.toggle('all', all);
    btn.classList.toggle('gift', all && gifts.waiting > 0);
    const w = (key) => { const t = word(key); return t ? `<span class="word">${t}</span>` : ''; };
    const one = (cls, p, key) => `<span class="job ${cls}" data-k="${cls}"><span class="pic">${p}</span></span>${w(key)}`;
    btn.innerHTML = !jobs.length ? one('none', P.noBoard, 'today.none')
      : all ? (gifts.waiting ? one('present', P.present, 'today.present') : one('finished', `<b class="bigtick">${P.done}</b>`, 'today.done'))
        : jobs.map((j) => `<span class="job${j.done ? ' done' : ''}" data-k="${j.k}"><span class="pic">${pic(j.k)}</span>${tick(j.done)}</span>`).join('')
          + (gifts.waiting ? `<span class="job waiting" data-k="waiting"><span class="pic">${P.present}</span></span>` : '');
    const five = `<span class="today-five" aria-hidden="true">${Array.from({ length: gifts.every }, (_, i) => `<span class="box${i < gifts.filled ? ' on' : ''}">${P.present}</span>`).join('')}</span>`;
    board.innerHTML = five + (jobs.length
      ? jobs.map((j) => `<span class="tjob${j.done ? ' done' : ''}" data-k="${j.k}"><span class="pic">${pic(j.k)}</span>${tick(j.done)}${w('job.' + j.k)}</span>`).join('')
      : `<span class="tjob none"><span class="pic">${P.noBoard}</span>${w('today.none')}</span>`);
    if (bookBtn) board.append(bookBtn);   // re-added after each render (the board's cards are rebuilt)
    board.classList.toggle('worded', !!word('today.none'));   // a reader's board: the cards grow to fit a label under the picture (style.css)
    if (grew) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
    layout();
  }
  // Beside the hearts (on a phone they sit on the second row: the top row's right side is the shared top bar); the
  // board's cards as big as the screen allows.
  function layout() {
    const by = heartsEl.getBoundingClientRect();
    btn.style.left = Math.round(by.right + P.gap) + 'px';
    btn.style.top = Math.round(by.top + by.height / 2 - 32) + 'px';
    const w = window.innerWidth, h = window.innerHeight, tall = w < h, n = Math.max(1, jobs.length);
    el.classList.toggle('tall', tall);
    const availW = Math.min(w * 0.92, w - 2 * P.edge) - P.frame, availH = (tall ? h - P.top - 2 * P.edge : h - 200) - P.frame;
    const card = Math.floor(Math.max(64, Math.min(P.card, (availW - P.cardGap * (n - 1)) / n, availH)));
    board.style.setProperty('--card', card + 'px');
    board.style.gap = P.cardGap + 'px';
  }
  function open() {
    if (isOpen) return;
    isOpen = true; el.hidden = false; layout(); onOpen();
  }
  function hide() {
    if (!isOpen) return;
    isOpen = false; el.hidden = true;
  }
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (isOpen) hide(); else open(); });
  el.addEventListener('pointerdown', (e) => { if (e.target === close) return; e.preventDefault(); e.stopPropagation(); hide(); });   // a tap anywhere closes it (it is only a look)
  // The keys while the board is up, as the Games Isle boards take theirs (gamesgame.js): only the board's own keys are caught on
  // the way down (Esc, Space and Enter close it, so Esc never pauses the World; the walk keys do nothing, so the cat stays
  // put); every other key (P, F5, Ctrl+R, F12, Tab) goes through untouched.
  const OWN = new Set(['Escape', 'Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
  window.addEventListener('keydown', (e) => {
    if (!isOpen || !OWN.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') hide();
    e.preventDefault(); e.stopPropagation();
  }, { capture: true });
  window.addEventListener('resize', () => layout());

  return {
    render, layout, open, close: hide,
    get isOpen() { return isOpen; },
    get test() {
      const r = (x) => { const b = x.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
      return { open: isOpen, btn: r(btn), jobs: [...btn.querySelectorAll('.job')].map((s) => ({ k: s.dataset.k || null, done: s.classList.contains('done') })),
        state: !jobs.length ? 'none' : jobs.every((j) => j.done) ? (gifts.waiting ? 'present' : 'finished') : 'jobs', five: isOpen ? [...board.querySelectorAll('.today-five .box')].map((b) => b.classList.contains('on')) : [],
        cards: isOpen ? [...board.querySelectorAll('.tjob')].map((s) => ({ k: s.dataset.k || null, done: s.classList.contains('done'), ...r(s), word: s.querySelector('.word')?.textContent ?? null })) : [], close: isOpen ? r(close) : null,
        book: isOpen && bookBtn ? r(bookBtn) : null,
        words: [...btn.querySelectorAll('.word'), ...(isOpen ? board.querySelectorAll('.word') : [])].map((e) => ({ text: e.textContent, px: parseFloat(getComputedStyle(e).fontSize), ...r(e) })) };
    },
  };
}

// For grown-ups (slice 4): the list the World's pause screen shows under its buttons (world.setPausePanel), any level.
// list = todaysim.js grownUpsList(state). Plain words for a parent; the look is style.css .pause-list.
export function pausePanel(list) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const box = el('div', 'pause-list');
  box.append(el('p', 'pause-list-title', "Today's jobs"));
  if (!list.jobs.length) box.append(el('p', null, 'No jobs drawn yet today.'));
  else {
    const ul = el('ul');
    for (const j of list.jobs) {
      const li = el('li', j.done ? 'done' : 'todo');
      li.append(el('span', 'mark', j.done ? '✓' : '–'), el('span', null, j.text + (j.done ? '' : ' (not yet)')));
      ul.append(li);
    }
    box.append(ul);
  }
  const p = list.opened === 1 ? '1 present' : list.opened + ' presents';
  box.append(el('p', null, `Presents opened so far: ${p}.` + (list.waiting ? ' A present is waiting by the house door.' : '')));
  box.append(el('p', null, list.toBig > 0
    ? `Boards to the next big present: ${list.toBig}.`
    : 'The next big present comes with the next present opened.'));
  if (list.book) box.append(el('p', 'pause-book', `Picture book: ${list.book.found} of ${list.book.of} found.`));   // phase 8 (booksim.js bookTotals)
  return box;
}
