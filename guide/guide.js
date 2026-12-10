// Cosy Arcade guide: the scroll flipbook and the looping diagrams. No outside requests, nothing stored.
// The frames are a numbered list in the page (that is what a reader without script, or with reduced motion, sees);
// with motion allowed, the list becomes one sticky stage and the parent's scroll turns its frames.
const still = matchMedia('(prefers-reduced-motion: reduce)');

function flipbook(flip) {
  const items = [...flip.querySelectorAll('.frames > li')];
  if (items.length < 2) return;
  const meter = flip.querySelector('.meter');
  const ticks = items.map(() => meter.insertBefore(document.createElement('i'), meter.lastElementChild));
  const count = meter.querySelector('.count');
  const stage = flip.querySelector('.stage');
  let cur = -1;
  const show = (i) => {
    if (i === cur) return;
    cur = i;
    items.forEach((li, k) => li.classList.toggle('now', k === i));
    ticks.forEach((t, k) => t.classList.toggle('on', k <= i));
    count.textContent = `${i + 1} of ${items.length}`;
  };
  const measure = () => flip.style.setProperty('--stage-h', stage.offsetHeight + 'px');
  const onScroll = () => {
    const r = flip.getBoundingClientRect();
    const run = Math.max(1, flip.offsetHeight - stage.offsetHeight - 24);
    const p = Math.min(1, Math.max(0, (24 - r.top) / run));
    show(Math.min(items.length - 1, Math.floor(p * items.length)));
  };
  const on = () => {
    flip.classList.add('on');
    flip.style.setProperty('--n', items.length);
    measure();
    onScroll();
  };
  const off = () => { flip.classList.remove('on'); items.forEach((li) => li.classList.remove('now')); cur = -1; };
  const apply = () => (still.matches ? off() : on());
  addEventListener('scroll', () => { if (!still.matches) onScroll(); }, { passive: true });
  addEventListener('resize', () => { if (!still.matches) { measure(); onScroll(); } });
  still.addEventListener('change', apply);
  apply();
}

// Looping SMIL diagrams hold one telling frame when motion is reduced.
function loops() {
  for (const svg of document.querySelectorAll('svg[data-hold]')) {
    if (!svg.pauseAnimations) continue;
    if (still.matches) { svg.setCurrentTime(Number(svg.dataset.hold)); svg.pauseAnimations(); } else svg.unpauseAnimations();
  }
}

document.querySelectorAll('.flip').forEach(flipbook);
loops();
still.addEventListener('change', loops);
