// Pebble Isle - the house's screens (phase 3): the hand button's pictures for the chores, the bedtime strip, the
// story book, the recipe cards for the stove's picker and the quick fade through a door. No words: pictures,
// colour and ticks. Visual numbers: HOUSE_UI. The rules are housesim.js; the wiring is housegame.js.

export const HOUSE_UI = {
  icons: { exit: '🚪', bed: '🛏️', sleep: '😴', toy: '🧸', tip: '🧸', cook: '🍳', eat: '🍽️', wash: '🧽', pyjamas: '👕', story: '📖', lamp: '💡', bath: '🛁', teeth: '🪥', gate: '🔒', paws: '🐾', load: '🧺', washer: '🫧', hang: '👕', fold: '✨', nap: '💤', jigsaw: '🧩' },
  binIcons: { red: '🔴', blue: '🔵', yellow: '🟡' },     // the hand at a tub with a toy in the paw: the tub's colour
  // The story: picture pages, each two or three pictures in a row (no words). One page turns on each press.
  pages: [['🐱', '🏡'], ['🌱', '💧', '🥕'], ['🐴', '💗'], ['⛵', '🌊', '🏝️'], ['🌙', '⭐', '😴']],
  fadeMs: 220,                                          // the door: fade to white this long, then back
};

// The bedtime strip: the steps of the routine as pictures (three in the bedroom; five once the bathroom is open, bath
// and teeth first), each ticked when done today, and the star they earn together. Shown indoors only, on both floors:
// one strip for the page, so going up or down the stairs keeps it as it was.
let theStrip = null;
export function makeRoutineStrip() {
  if (theStrip) return theStrip;
  const el = document.createElement('div');
  el.className = 'routine'; el.hidden = true; el.setAttribute('aria-label', 'Bedtime');
  const star = document.createElement('span'); star.className = 'star'; star.textContent = '⭐';
  el.appendChild(star);
  document.body.appendChild(el);
  let steps = [], order = '', shown = '';
  function build(keys) {
    for (const s of steps) s.remove();
    steps = keys.map((k) => {
      const s = document.createElement('span'); s.className = 'step'; s.dataset.step = k; s.textContent = HOUSE_UI.icons[k];
      el.insertBefore(s, star); return s;
    });
    order = keys.join(); shown = '';
  }
  theStrip = {
    el,
    show(on) { el.hidden = !on; },
    // keys = the routine's steps in order (housesim.js routineFor); done = { step: true } for the ones done today
    set(keys, done) {
      if (keys.join() !== order) build(keys);
      const key = keys.map((k) => (done[k] ? 1 : 0)).join('');
      if (key === shown) return;
      const was = shown; shown = key;
      steps.forEach((s, i) => { const on = key[i] === '1'; if (on && was[i] !== '1' && was) { s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); } s.classList.toggle('done', on); });
      star.classList.toggle('done', !key.includes('0'));
    },
  };
  return theStrip;
}

// The story book: a big page of pictures over the room. next() turns the page; after the last one onDone() runs.
export function makeStory() {
  const el = document.createElement('div');
  el.className = 'story'; el.hidden = true; el.setAttribute('aria-label', 'Story');
  const page = document.createElement('div'); page.className = 'page';
  const dots = document.createElement('div'); dots.className = 'dots';
  el.append(page, dots);
  document.body.appendChild(el);
  const P = HOUSE_UI.pages;
  let at = -1, onDone = null;
  const draw = () => {
    page.textContent = '';
    for (const p of P[at]) { const s = document.createElement('span'); s.textContent = p; page.appendChild(s); }
    page.classList.remove('turn'); void page.offsetWidth; page.classList.add('turn');
    dots.textContent = P.map((_, i) => (i <= at ? '●' : '○')).join(' ');
  };
  return {
    el,
    get isOpen() { return at >= 0; },
    get page() { return at; },
    get pages() { return P.length; },
    open(done) { at = 0; onDone = done; el.hidden = false; draw(); },
    // Returns true when that was the last page (the book closes).
    next() {
      if (at < 0) return false;
      if (at < P.length - 1) { at++; draw(); return false; }
      const d = onDone; this.close(); d?.();
      return true;
    },
    close() { at = -1; onDone = null; el.hidden = true; },
  };
}

// The stove's picker: one card per recipe, its three things as pictures. A recipe the child cannot cook yet (a
// thing missing from the basket and the pocket) is dimmed, so the card still shows what to grow.
export const recipeItems = (recipes, icons) => Object.entries(recipes).map(([id, things]) => ({
  id, tint: '#ffd8a8', html: `<span class="dish">${things.map((k) => `<i>${icons[k] || '?'}</i>`).join('')}</span>`,
}));

// The quick fade through a door: white over the screen, swap() at the middle, then back.
export function makeFade() {
  const el = document.createElement('div');
  el.className = 'fade'; el.hidden = true;
  document.body.appendChild(el);
  let run = null;
  return {
    get active() { return !!run; },
    start(swap) { if (run) return; run = { t: 0, swap, swapped: false }; el.hidden = false; el.style.opacity = '0'; },
    step(dtMs) {
      if (!run) return;
      run.t += dtMs;
      const F = HOUSE_UI.fadeMs, k = run.t / F;
      if (!run.swapped && k >= 1) { run.swapped = true; run.swap(); }
      el.style.opacity = String(Math.max(0, Math.min(1, k < 1 ? k : 2 - k)).toFixed(3));
      if (k >= 2) { run = null; el.hidden = true; }
    },
  };
}
