// Pebble Isle - the boat's two screens (phase 2), DOM only, no words:
//   the crossing: sea and sky over everything while one island is swapped for the next (like the night fade);
//   the hearts-needed bubble: a row of heart icons over the boat, filled for each heart the child has.
// Their visual numbers live here (BOAT_VIS), not in game.js VIS: game.js is long enough. Styles: style.css.
import { houseSvg } from '../../shared/home-icon.js';

// home is the same yellow house as every Home button; the other places are emoji.
function placePic(el, id) { const p = BOAT_VIS.places[id] || ''; if (p === '🏠') el.innerHTML = houseSvg('1em'); else el.textContent = p; }

export const BOAT_VIS = {
  crossing: { in: 0.3, hold: 0.4, armMs: 350, fadeEase: 9, boat: '⛵', waves: 3, frameMs: 100 },   // frameMs: the most one frame counts for (building an island is one long frame and must not use up the crossing); share of SAIL_MS fading in and sailing (the rest fades out on the new island); a press this soon after starting is not a skip; fade speed; the boat; rows of waves
  places: { home: '🏠', stable: '🐴', village: '🛖', games: '🧩', reef: '🐚' },                                           // the picture of each island: where the boat leaves from and where it is going
  need: { ms: 2800, full: '❤️', empty: '🤍', edge: 10, catPad: 30, perRow: 10, each: [[65, 10], [20, 5]] },                 // how long the bubble stays, its two hearts, the gap it keeps from the screen edge (px), half the room it leaves the cat across (px), hearts in a row
};

const div = (cls, text = '') => { const el = document.createElement('div'); el.className = cls; el.textContent = text; return el; };

// The crossing. start(from, to, onMid): the screen fades to the sea, the boat sails from one island's picture
// to the other's, onMid() runs once while the screen is covered (swap the islands there), then it fades out.
// skip() (any press) jumps to the arrival; step(dtMs) runs it, once a frame. `ms` is the whole crossing.
export function makeCrossing(ms) {
  const V = BOAT_VIS.crossing, el = div('sail');
  const from = div('place from'), to = div('place to'), boat = div('boat', V.boat);
  el.append(from, to);
  for (let i = 0; i < V.waves; i++) el.appendChild(div('wave w' + i));
  el.appendChild(boat);
  el.hidden = true;
  document.body.appendChild(el);
  let run = null, opacity = 0;
  const mid = () => { run.mid = true; run.onMid(); };
  return {
    get active() { return !!run; },
    get t() { return run ? Math.round(run.t) : -1; },
    start(fromId, toId, onMid) {
      if (run) return;
      run = { t: 0, mid: false, onMid };
      placePic(from, fromId); placePic(to, toId);
      opacity = 0; el.style.opacity = '0'; el.style.setProperty('--k', '0');
      el.hidden = false;
    },
    skip() {
      if (!run || run.t < V.armMs) return;
      if (!run.mid) mid();
      run.t = Math.max(run.t, ms);                    // the sea fades out at its usual speed
    },
    step(dtMs) {
      if (!run) return;
      dtMs = Math.min(dtMs, V.frameMs);
      run.t += dtMs;
      if (!run.mid && run.t >= ms * V.in) mid();
      const sailing = ms * (V.in + V.hold), covered = run.t < sailing;
      opacity += ((covered ? 1 : 0) - opacity) * Math.min(1, dtMs / 1000 * V.fadeEase);
      el.style.opacity = opacity.toFixed(3);
      el.style.setProperty('--k', Math.min(1, run.t / sailing).toFixed(3));   // how far across the boat is
      if (run.t >= ms && opacity < 0.02) { run = null; el.hidden = true; }
    },
  };
}

// The bubble over the boat when the island is still closed: `need` hearts in a row, the first `have` filled.
// show(have, need) starts it; step(dtMs, x, y, cat) keeps its tail on the screen point (x, y), once a frame.
// `cat` = the screen point of the top of the cat's head: on a narrow screen the bubble is pushed in from the
// edge and would sit on the cat, so it rises above the head instead (the cat's head shake must be seen).
export function makeNeedBubble() {
  const V = BOAT_VIS.need, el = div('need');
  el.hidden = true;
  document.body.appendChild(el);
  let left = 0, shown = { have: 0, need: 0 };
  return {
    get showing() { return left > 0; },
    get hearts() { return { ...shown }; },
    // word (phase 7, slice 3): a reader's label under the pictures ("need 25 hearts", words.js), or null for no label element
    show(have, need, icons = V, word = null) {    // icons: { full, empty } (the saddle stand shows bond hearts); html: true = pictures drawn in code (svg: the stall board's rosettes)
      shown = { have, need, word };
      const each = V.each.find(([over]) => need > over)?.[1] || 1, n = Math.ceil(need / each);   // a far-off island: each heart drawn stands for 5 or 10, and fills from the bottom as they come in
      el.style.setProperty('--cols', Math.min(n, V.perRow));       // rows of ten
      el.replaceChildren(...Array.from({ length: n }, (_, i) => {
        const s = document.createElement('span'), k = Math.max(0, Math.min(1, (have - i * each) / each)), put = (to, pic) => { to[icons.html ? 'innerHTML' : 'textContent'] = pic; };
        put(s, k === 1 ? icons.full : icons.empty); s.className = k === 1 ? 'full' : k > 0 ? 'part' : 'empty'; s.style.setProperty('--i', i);
        if (k > 0 && k < 1) { const p = document.createElement('i'); put(p, icons.full); p.style.setProperty('--k', k); s.appendChild(p); }
        return s;
      }));
      if (word) { const w = document.createElement('span'); w.className = 'word'; w.textContent = word; el.appendChild(w); }
      el.hidden = false;                                           // shown before measuring: a phone gets fewer hearts a row until the bubble fits the screen (25 in rows of ten did not at 390)
      el.classList.toggle('many', n > V.perRow);               // a phone: two rows or more get smaller hearts (style.css), so the bubble stays clear of the top bar
      for (let cols = Math.min(n, V.perRow); cols > 1 && el.offsetWidth > window.innerWidth - 2 * V.edge; cols--) el.style.setProperty('--cols', cols - 1);
      left = V.ms;
      el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    },
    hide() { left = 0; el.hidden = true; },
    // minTop: the bottom of the top bar on screen; the bubble never goes under it (a tall bubble on a phone did)
    step(dtMs, x, y, cat = null, minTop = 0) {
      if (left <= 0) return;
      left -= dtMs;
      if (left <= 0) { el.hidden = true; return; }
      const half = el.offsetWidth / 2, cx = Math.max(half + V.edge, Math.min(window.innerWidth - half - V.edge, x));
      const over = cat && Math.abs(cat.x - cx) < half + V.catPad;             // the cat stands under the bubble
      el.style.left = cx + 'px'; el.style.top = Math.max(el.offsetHeight + V.edge + minTop, over ? Math.min(y, cat.y) : y) + 'px';
      el.style.setProperty('--tail', (x - cx) + 'px');
    },
  };
}
