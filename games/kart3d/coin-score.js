// kart3d: the coin score (docs/kart3d/PROJECT-PLAN.md, "Coins that count"): on a
// track with big coins, a running total beside the item slot, "+10" as a big one is taken, and on the results card the
// total counted up beside the child's best on that track. Only shapes and numerals: no words on screen.
// counted, keepBest and changeShown are pure sums (tests/kart3d-coins.test.mjs runs them in Node).

export const SCORE = {
  wait: 0.35, count: 1.3,  // on the card: seconds before the count starts, and how long it takes
  ticks: 9,                // soft coin notes while it counts, at most
  pop: 0.9,                // how long "+10" shows (s)
};

// The number shown t seconds after the card came in: it slows down towards the total. still: reduced motion, no counting.
export function counted(total, t, still = false, S = SCORE) {
  const u = still ? 1 : Math.min(1, Math.max(0, (t - S.wait) / S.count));
  return Math.round(total * (1 - (1 - u) ** 2));
}

// bests: { track: coins } as saved (anything unreadable counts as none). Returns { had, best, beaten, bests } after a race with
// `total` coins on `track`; beaten only when it is more than the best before it, so a race with none is never one.
export function keepBest(bests, track, total) {
  const had = bests && Number.isFinite(bests[track]) ? Math.max(0, bests[track]) : 0, beaten = total > had;
  return { had, best: beaten ? total : had, beaten, bests: beaten ? { ...bests, [track]: total } : { ...bests } };
}

// What pops up over the slot when the total goes from a to b: ten or more gained, or any lost (the magpie); else nothing.
export const changeShown = (a, b) => (b - a >= 10 ? `+${b - a}` : b < a ? `−${a - b}` : null);

const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (k === 'text') e.textContent = v; else e.setAttribute(k, v); e.append(...kids); return e; };
const COIN = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13.5" fill="#ffc400" stroke="#1b2a49" stroke-width="3"/>'
  + '<path d="M16 7.5 l2.5 5.4 5.9.7 -4.4 4 1.2 5.8 -5.2-2.9 -5.2 2.9 1.2-5.8 -4.4-4 5.9-.7z" fill="#e39a00"/></svg>';
const CUP = '<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="#1b2a49" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'
  + '<path d="M8 7 H3.5 Q3.5 15 10 15.5 M24 7 H28.5 Q28.5 15 22 15.5" fill="none"/><path d="M8 4 H24 V11 Q24 19 16 19.5 Q8 19 8 11 Z" fill="#ffc400"/>'
  + '<path d="M16 19.5 V24" fill="none"/><path d="M10 28 Q10 24 16 24 Q22 24 22 28 Z" fill="#ffc400"/></g></svg>';
const pic = (svg) => { const s = el('span', { class: 'coin-pic' }); s.innerHTML = svg; return s; };
const again = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }; // play its animation from the start

// Mounted by hud.js into the HUD. Returns the parts and what drives them.
export function mountScore() {
  const n = el('b', { text: '0' }), pill = el('div', { class: 'hud-score hidden', role: 'img', 'aria-label': 'Coins 0' }, pic(COIN), n);
  const pop = el('div', { class: 'hud-pop hidden', 'aria-hidden': 'true' });
  const total = el('b', { text: '0' }), best = el('b', { text: '0' });
  const mine = el('span', { class: 'r-coins', role: 'img' }, pic(COIN), total), top = el('span', { class: 'r-best', role: 'img' }, pic(CUP), best);
  const row = el('div', { class: 'results-coins hidden' }, mine, top);
  let was = 0, popT = 0, shown = 0, ended = false;
  return {
    pill, pop, row,
    clear() { was = 0; popT = 0; shown = 0; ended = false; n.textContent = '0'; pill.setAttribute('aria-label', 'Coins 0'); pop.classList.add('hidden'); row.classList.add('hidden'); row.classList.remove('beaten'); },
    // In the race, every frame: the total, and what just changed.
    update(coins, on, dt) {
      pill.classList.toggle('hidden', !on);
      if (coins !== was) {
        const text = on ? changeShown(was, coins) : null;
        if (text) { pop.textContent = text; pop.classList.toggle('lost', coins < was); pop.classList.remove('hidden'); again(pop, 'go'); popT = SCORE.pop; }
        was = coins; n.textContent = String(coins); pill.setAttribute('aria-label', `Coins ${coins}`); again(pill, 'bump');
      }
      if (popT > 0 && (popT -= dt) <= 0 || !on) { popT = 0; pop.classList.add('hidden'); }
    },
    // On the results card, t seconds after it came in. kept: keepBest()'s. Returns 'tick' as the count passes a note,
    // 'best' once when a new best is reached, else null.
    card(coins, kept, t, still) {
      const v = counted(coins, t, still), step = Math.max(1, Math.ceil(coins / SCORE.ticks)), tick = Math.floor(v / step) > Math.floor(shown / step);
      row.classList.remove('hidden');
      shown = v; total.textContent = String(v);
      mine.setAttribute('aria-label', `Coins ${coins}`); top.setAttribute('aria-label', `Best ${kept.best}`);
      best.textContent = String(kept.beaten ? Math.max(kept.had, v) : kept.best); // a new best climbs with the count
      if (v < coins || ended) return tick && !ended ? 'tick' : null;
      ended = true; row.classList.toggle('beaten', kept.beaten);
      return kept.beaten ? 'best' : tick ? 'tick' : null;
    },
    // What is on screen (the browser bots).
    get state() { return { total: pill.classList.contains('hidden') ? null : +n.textContent, pop: pop.classList.contains('hidden') ? null : pop.textContent, card: row.classList.contains('hidden') ? null : { coins: +total.textContent, best: +best.textContent, beaten: row.classList.contains('beaten') } }; },
  };
}
