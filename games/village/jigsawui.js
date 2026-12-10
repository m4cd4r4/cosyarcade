// Pebble Isle - the island jigsaw's screen (phase 3b, the living room): a picture of the child's own Home Isle drawn in
// code (sea, sand, grass, the house, the trees with their fruit, the garden beds with what grows in them, the dock), cut
// into a square grid of pieces in a tray beside the board. No words: the pieces, a yellow box for the slot the keys
// point at, a yellow glow on the piece in the paw, and a big cross to leave. The rules are housesim.js Jigsaw; the
// wiring (keys, the pad, the action, paying) is upstairsgame.js. Visual numbers: JIG_UI.
import { ISLANDS, tuningFor, edgeR } from './sim.js';

export const JIG_UI = {
  picPx: 600,                              // the island picture's size in canvas pixels (square)
  margin: 4,                               // world units of sea round the island's widest point
  sea: '#4fb8e8', seaDeep: '#2f8fd0', sand: '#f6d98b', grass: '#7cc95a', grassDark: '#62b04a',
  house: { wall: '#fff2dc', roof: '#e8742c', ridge: '#b9541a', door: '#2f9bff' },
  tree: { leaf: '#3f9e3a', leafLight: '#5fbf4f', trunk: '#8a5a2b' },
  fruit: { apple: '#ff4f4f', orange: '#ff9f1c', pear: '#c6e04a' },
  bed: '#8a5a2b', soil: '#6b4220', sprout: '#7ed957',
  crop: { carrot: '#ff8a1c', pumpkin: '#ff9f1c', tomato: '#ff4f4f', lettuce: '#7ed957', sunflower: '#ffd84a', tulip: '#ff6fa8' },
  rock: '#a9a9a9', bush: '#4fa84a', dock: '#b07a43', boat: '#ffffff',
  flower: { flowerRed: '#ff4f6f', flowerYellow: '#ffd84a', flowerPurple: '#b86fff' },
  ghost: 0.22,                             // the faint picture under the empty board for the 4-piece puzzle (a helping hand for a 4-year-old)
  trayGap: 12,
  slideMs: 260,                            // a piece let go far from its slot slides back this fast
  doneMs: 900,                             // the finished picture glows this long before the jigsaw closes
};
const J = JIG_UI;

// The child's Home Isle from above, on a new canvas. state: the save (trees full or bare, the garden squares).
export function drawIsland(state) {
  const home = ISLANDS.home, T = tuningFor(home), px = J.picPx;
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d'), s = px / 2 / (T.ISLAND_R * 1.12 + J.margin), X = (x) => px / 2 + x * s, Z = (z) => px / 2 + z * s;
  const sea = g.createRadialGradient(px / 2, px / 2, px * 0.2, px / 2, px / 2, px * 0.75);
  sea.addColorStop(0, J.sea); sea.addColorStop(1, J.seaDeep);
  g.fillStyle = sea; g.fillRect(0, 0, px, px);
  const blob = (inset, fill) => {
    g.beginPath();
    for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, r = edgeR(a, T) - inset; g[i ? 'lineTo' : 'moveTo'](X(Math.cos(a) * r), Z(Math.sin(a) * r)); }
    g.closePath(); g.fillStyle = fill; g.fill();
  };
  blob(0, J.sand); blob(T.BEACH, J.grass);
  const dot = (x, z, r, fill) => { g.beginPath(); g.arc(X(x), Z(z), r * s, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); };
  for (const p of home.layout) {
    if (p.kind.startsWith('flower')) dot(p.x, p.z, 0.7, J.flower[p.kind] || J.flower.flowerRed);
    else if (p.kind.startsWith('rock')) dot(p.x, p.z, p.r, J.rock);
    else if (p.kind.startsWith('bush')) dot(p.x, p.z, p.r * 1.2, J.bush);
  }
  for (const p of home.layout.filter((q) => q.kind === 'bed')) {
    g.fillStyle = J.bed; g.fillRect(X(p.x - p.w / 2 - 0.3), Z(p.z - p.d / 2 - 0.3), (p.w + 0.6) * s, (p.d + 0.6) * s);
  }
  for (const p of home.layout.filter((q) => q.kind === 'soil')) {
    g.fillStyle = J.soil; g.fillRect(X(p.x - p.r + 0.1), Z(p.z - p.r + 0.1), (p.r * 2 - 0.2) * s, (p.r * 2 - 0.2) * s);
    const sq = state.garden && state.garden[p.id];
    if (sq && sq.crop) dot(p.x, p.z, 0.25 + 0.15 * sq.stage, sq.stage >= 3 ? J.crop[sq.crop] || J.sprout : J.sprout);
  }
  const dock = home.layout.find((q) => q.kind === 'dock');
  if (dock) { g.fillStyle = J.dock; g.fillRect(X(dock.x - 1.2), Z(dock.z - 5), 2.4 * s, 9 * s); dot(dock.x + 2.6, dock.z + 3, 1.4, J.boat); }
  const house = home.layout.find((q) => q.kind === 'house');
  if (house) {
    const r = house.r * 1.05, H = J.house;
    g.fillStyle = H.wall; g.fillRect(X(house.x - r), Z(house.z - r), r * 2 * s, r * 2 * s);
    g.fillStyle = H.roof; g.fillRect(X(house.x - r - 0.4), Z(house.z - r - 0.4), (r * 2 + 0.8) * s, (r * 1.7) * s);
    g.fillStyle = H.ridge; g.fillRect(X(house.x - r - 0.4), Z(house.z - r * 0.15), (r * 2 + 0.8) * s, 0.5 * s);
    g.fillStyle = H.door; g.fillRect(X(house.x - 0.6), Z(house.z + r - 0.9), 1.2 * s, 1.1 * s);
  }
  for (const p of home.layout.filter((q) => q.kind.startsWith('tree'))) {
    dot(p.x + 0.4, p.z + 0.5, 2.6, 'rgba(0,0,0,0.15)');
    dot(p.x, p.z, 2.6, J.tree.leaf); dot(p.x - 0.7, p.z - 0.7, 1.4, J.tree.leafLight);
    if (p.fruit && state.trees && state.trees[p.id] !== 'bare') for (const [dx, dz] of [[1.1, 0.2], [-0.6, 1.1], [0.3, -1.2]]) dot(p.x + dx, p.z + dz, 0.5, J.fruit[p.fruit]);
  }
  return c;
}

// The jigsaw overlay. hooks: { placed(i), wrong(i), done(), leave() } - sounds and paying live with the caller.
export function makeJigsawUI(hooks) {
  const el = document.createElement('div');
  el.className = 'jigsaw'; el.hidden = true; el.setAttribute('aria-label', 'Jigsaw');
  const wrap = document.createElement('div'); wrap.className = 'jig-wrap';
  const board = document.createElement('div'); board.className = 'jig-board';
  const tray = document.createElement('div'); tray.className = 'jig-tray';
  const cursorEl = document.createElement('div'); cursorEl.className = 'jig-cursor';
  const close = document.createElement('button'); close.className = 'jig-close'; close.type = 'button'; close.textContent = '✖'; close.setAttribute('aria-label', 'Close');
  wrap.append(board, tray); el.append(wrap, close);
  document.body.appendChild(el);
  let sim = null, url = '', ghost = false, S = 0, cell = 0, tp = 0, pieces = [], drag = null, doneT = null;
  close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); hooks.leave(); });

  function bg(e, i, size) {
    const side = sim.side, k = size / (S / side);
    e.style.backgroundImage = `url(${url})`;
    e.style.backgroundSize = `${S * k}px ${S * k}px`;
    e.style.backgroundPosition = `${-(i % side) * size}px ${-Math.floor(i / side) * size}px`;
  }
  // Sizes from the window: the board as big as fits, the tray beside it (wide screens) or under it (tall ones).
  function layout() {
    const w = window.innerWidth, h = window.innerHeight, side = sim.side, rows = Math.ceil(sim.n / side), wide = w >= h;
    el.classList.toggle('tall', !wide);
    S = Math.floor(wide ? Math.min(h * 0.74, w * 0.5) : Math.min(w * 0.86, h * 0.42));
    cell = S / side;
    const room = wide ? w - S - 120 : h - S - 168 - 20 - 36;   // tall: the board sits under the World's rows (style.css .jigsaw.tall)
    const across = wide ? Math.min(room, S) : S;
    tp = Math.floor(Math.min(cell * 0.86, (across - J.trayGap * (side - 1)) / side, ((wide ? S : room) - J.trayGap * (rows - 1)) / rows));
    board.style.width = board.style.height = S + 'px';
    tray.style.width = (tp * side + J.trayGap * (side - 1)) + 'px';
    tray.style.gap = J.trayGap + 'px';
    tray.style.setProperty('--grid', side);
  }
  function render() {
    board.textContent = ''; tray.textContent = '';
    if (ghost) { const g = document.createElement('div'); g.className = 'jig-ghost'; g.style.backgroundImage = `url(${url})`; g.style.opacity = J.ghost; board.appendChild(g); }
    for (let i = 0; i < sim.n; i++) {                              // each empty slot's outline
      const o = document.createElement('div'); o.className = 'jig-slot';
      o.style.width = o.style.height = cell + 'px'; o.style.left = (i % sim.side) * cell + 'px'; o.style.top = Math.floor(i / sim.side) * cell + 'px';
      board.appendChild(o);
    }
    for (let i = 0; i < sim.n; i++) {
      if (!sim.placed[i]) continue;
      const p = document.createElement('div'); p.className = 'jig-piece placed'; p.dataset.i = i;
      p.style.width = p.style.height = cell + 'px';
      p.style.left = (i % sim.side) * cell + 'px'; p.style.top = Math.floor(i / sim.side) * cell + 'px';
      bg(p, i, cell); board.appendChild(p);
    }
    const c = sim.cursor;
    cursorEl.style.width = cursorEl.style.height = cell + 'px';
    cursorEl.style.left = (c % sim.side) * cell + 'px'; cursorEl.style.top = Math.floor(c / sim.side) * cell + 'px';
    cursorEl.hidden = sim.done;
    board.appendChild(cursorEl);
    const hand = sim.hand;
    for (const i of sim.tray) {
      if (sim.placed[i]) continue;
      const p = document.createElement('div'); p.className = 'jig-piece' + (i === hand ? ' hand' : ''); p.dataset.i = i;
      p.style.width = p.style.height = tp + 'px';
      bg(p, i, tp);
      p.addEventListener('pointerdown', (e) => grab(e, i, p));
      tray.appendChild(p);
    }
  }
  // A finger (or the mouse) on a tray piece: it goes in the paw and follows the finger at board size until let go.
  function grab(e, i, p) {
    if (doneT || drag) return;
    e.preventDefault(); e.stopPropagation();
    sim.pick(i);
    const r = p.getBoundingClientRect();
    const f = p.cloneNode(); f.className = 'jig-piece hand dragging'; f.style.width = f.style.height = cell + 'px';
    bg(f, i, cell); document.body.appendChild(f);
    drag = { i, f, id: e.pointerId, home: r };
    p.style.visibility = 'hidden';
    follow(e);
  }
  function follow(e) { if (drag && e.pointerId === drag.id) { drag.f.style.left = (e.clientX - cell / 2) + 'px'; drag.f.style.top = (e.clientY - cell / 2) + 'px'; } }
  function letGo(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    const b = board.getBoundingClientRect(), x0 = b.left + board.clientLeft, y0 = b.top + board.clientTop;   // inside the frame
    const r = sim.drop(d.i, (e.clientX - x0) / cell, (e.clientY - y0) / cell);
    if (r.ok) { d.f.remove(); render(); hooks.placed(d.i); if (r.done) finish(); return; }
    d.f.style.transition = `left ${J.slideMs}ms ease-out, top ${J.slideMs}ms ease-out, width ${J.slideMs}ms, height ${J.slideMs}ms`;
    d.f.style.left = d.home.left + 'px'; d.f.style.top = d.home.top + 'px'; d.f.style.width = d.f.style.height = tp + 'px';
    setTimeout(() => { d.f.remove(); render(); }, J.slideMs);
    hooks.wrong(d.i);
  }
  window.addEventListener('pointermove', follow);
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);
  function finish() {
    board.classList.add('done');
    doneT = setTimeout(() => { doneT = null; board.classList.remove('done'); api.close(); hooks.done(); }, J.doneMs);
  }
  const api = {
    el,
    get isOpen() { return !!sim; },
    get sim() { return sim; },
    get finishing() { return !!doneT; },
    // jig: a housesim Jigsaw; pic: the island canvas; withGhost: the faint picture on the empty board.
    open(jig, pic, withGhost) { sim = jig; url = pic.toDataURL(); ghost = withGhost; el.hidden = false; layout(); render(); },
    close() { if (drag) { drag.f.remove(); drag = null; } if (doneT) { clearTimeout(doneT); doneT = null; } sim = null; el.hidden = true; board.classList.remove('done'); },
    // The keys or the pad: move the highlighted slot (d = -1 or 1 along the row, or a row up or down) and drop.
    move(d, row = false) { if (!sim || doneT) return; if (row) sim.moveRow(d); else sim.move(d); render(); },
    dropHere() {
      if (!sim || doneT || drag) return null;
      const i = sim.hand, r = sim.dropAt();
      render();
      if (r.ok) { hooks.placed(i); if (r.done) finish(); } else hooks.wrong(i);
      return r;
    },
    resize() { if (sim) { layout(); render(); } },
  };
  window.addEventListener('resize', () => api.resize());
  return api;
}
