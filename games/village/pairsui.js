// Pebble Isle - the pairs board on screen (phase 6, Games Isle): cards face down in a grid over the island, the
// island jigsaw's pattern (jigsawui.js). No words: the card backs, the pictures, a yellow box for the card the keys
// point at, a sparkle on a pair, and a big cross to leave. The rules are gamessim.js Pairs; the wiring (keys, the pad,
// paying) is gamesgame.js. Visual numbers: PAIRS_UI.
export const PAIRS_UI = {
  aspect: 1.25,                 // card height over width
  gap: 14,                      // px between cards
  maxW: 190,                    // the widest a card gets (a big screen)
  cols: { wide: { 6: 3, 8: 4, 10: 5, 12: 4, 16: 4, 18: 6 }, tall: { 6: 2, 8: 2, 10: 2, 12: 3, 16: 4, 18: 3 } },   // columns by screen shape and card count
  top: 168,                     // on a tall screen the board starts under the World's two rows (style.css .pairs.tall)
  bars: 100,                    // on a wide screen this much is kept clear at the top (the World's row) and at the bottom (the pocket)
  frame: 48,                    // the board's own padding and border, both sides (style.css .pairs-board)
  edge: 12,                     // and at least this much screen either side of it
  back: '🐾',                   // the card back's picture
  doneMs: 1100,                 // the finished board glows this long before it closes
};
const P = PAIRS_UI;

// hooks: { turned(r), refused(), done(), leave() }; level-free: the caller deals the Pairs (gamessim.js) and its look time.
// icons: { kind: picture } for the card faces.
// The shell every Games Isle board shares (pairs, sorting, ...): the dimmed screen over the island, the board in the
// jigsaw's frame, the big cross that leaves. cls names the game (`pairs` gives .pairs, .pairs-board, .pairs-close); the
// look is style.css .gboard.
export function makeBoardShell(cls, label, leave) {
  const el = document.createElement('div');
  el.className = `gboard ${cls}`; el.hidden = true; el.setAttribute('aria-label', label);
  const board = document.createElement('div'); board.className = `gboard-board ${cls}-board`;
  const close = document.createElement('button'); close.className = `jig-close ${cls}-close`; close.type = 'button'; close.textContent = '✖'; close.setAttribute('aria-label', 'Close');
  el.append(board, close);
  document.body.appendChild(el);
  close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); leave(); });
  return { el, board, close };
}

export function makePairsUI(hooks, icons) {
  const { el, board } = makeBoardShell('pairs', 'Pairs', () => hooks.leave());
  let sim = null, cards = [], cols = 3, previewT = null, missT = null, doneT = null, missMs = 1000, sparkles = new Set();

  function layout() {
    const w = window.innerWidth, h = window.innerHeight, tall = w < h, n = sim.n;
    el.classList.toggle('tall', tall);
    cols = P.cols[tall ? 'tall' : 'wide'][n] || Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);
    const availW = (tall ? w - 2 * P.edge : w * 0.8) - P.frame, availH = (tall ? h - P.top - 2 * P.edge : h - 2 * P.bars) - P.frame;
    const cw = Math.floor(Math.min(P.maxW, (availW - P.gap * (cols - 1)) / cols, (availH - P.gap * (rows - 1)) / rows / P.aspect));
    board.style.setProperty('--cols', cols);
    board.style.setProperty('--cw', cw + 'px');
    board.style.setProperty('--ch', Math.round(cw * P.aspect) + 'px');
    board.style.gap = P.gap + 'px';
  }
  function build() {
    board.textContent = '';
    cards = sim.cards.map((k, i) => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'card'; c.dataset.i = i;
      c.innerHTML = `<span class="inner"><span class="back">${P.back}</span><span class="face">${icons[k] || '?'}</span></span>`;
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); pickAt(i); });
      board.appendChild(c);
      return c;
    });
  }
  function render() {
    const showAll = !!previewT;
    cards.forEach((c, i) => {
      c.classList.toggle('up', showAll || sim.faceUp(i));
      c.classList.toggle('matched', sim.matched[i]);
      c.classList.toggle('cursor', i === sim.cursor && !doneT);
      c.classList.toggle('sparkle', sparkles.has(i));
    });
  }
  function endPreview() { if (previewT) { clearTimeout(previewT); previewT = null; } }
  function pickAt(i) {
    if (!sim || doneT) return null;
    endPreview();
    sim.cursor = i;
    const r = sim.pick(i);
    if (!r.ok) { hooks.refused(); render(); return r; }
    if (missT) { clearTimeout(missT); missT = null; }
    if (r.match) {
      for (const j of r.pair) sparkles.add(j);
      setTimeout(() => { for (const j of r.pair) sparkles.delete(j); render(); }, 700);
    }
    if (r.miss) missT = setTimeout(() => { missT = null; sim.hideMiss(); render(); }, missMs);
    render();
    hooks.turned(r);
    if (r.done) {
      board.classList.add('done');
      doneT = setTimeout(() => { doneT = null; api.close(); hooks.done(); }, P.doneMs);
    }
    return r;
  }
  const api = {
    el,
    get isOpen() { return !!sim; },
    get sim() { return sim; },
    get cols() { return cols; },
    get previewing() { return !!previewT; },
    get finishing() { return !!doneT; },
    // pairs: a gamessim Pairs; lookMs: how long every card shows its face first (0: none); miss: how long two that
    // differ stay up.
    open(pairs, lookMs, miss) {
      api.close();
      sim = pairs; missMs = miss;
      el.hidden = false; board.classList.remove('done');
      layout(); build();
      if (lookMs > 0) previewT = setTimeout(() => { previewT = null; render(); }, lookMs);
      render();
    },
    close() {
      for (const t of [previewT, missT, doneT]) if (t) clearTimeout(t);
      previewT = missT = doneT = null; sim = null; sparkles = new Set();
      el.hidden = true; board.textContent = ''; cards = [];
    },
    // The keys or the pad: move the yellow box (d = -1 or 1 along the row, or a row up or down) and turn its card.
    move(d, row = false) { if (!sim || doneT) return; if (row) sim.moveRow(d, cols); else sim.move(d); render(); },
    pickHere() { return sim ? pickAt(sim.cursor) : null; },
    pick: (i) => pickAt(i),
    resize() { if (sim) { layout(); render(); } },
  };
  window.addEventListener('resize', () => api.resize());
  return api;
}
