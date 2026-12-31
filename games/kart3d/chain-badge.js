// kart3d: the chain on screen (docs/kart3d/PROJECT-PLAN.md, slice A2; it is D5's drift meter too): one round badge left of the
// item slot, opposite the coin total. The numeral is the chain's links. The ring round it runs down with the chain's clock,
// and during a drift fills with the drift's score in the colour of the sparks. Only shapes and numerals: no words on screen.
// badgeOf is pure (tests/kart3d-chain.test.mjs runs it in Node).
import { CHAIN } from './chain.js';
import { DRIFT } from './drift.js';

export const BADGE = {
  tints: ['pale', 'blue', 'orange', 'purple'], // the sparks' own (sparks.js FX.colours; style.css has the colours)
  gone: 0.6,                                   // a chain that ended stays this long, faded (s)
};

// What the badge shows of a kart, or null for nothing: { n, ring (0 to 1), tint, drift }.
export function badgeOf(k) {
  const drift = k.slide.on && k.slide.score > 0;
  if (!drift && !k.chain) return null;
  if (drift) return { n: k.chain, ring: Math.min(1, k.slide.score / DRIFT.best), tint: BADGE.tints[k.slide.tier], drift };
  return { n: k.chain, ring: Math.max(0, k.chainT / k.chainOf), tint: BADGE.tints[CHAIN.tiers.filter((t) => k.chain >= t).length], drift };
}

const RING = '<svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="30" class="track"/><circle cx="38" cy="38" r="30" class="run" pathLength="100" transform="rotate(-90 38 38)"/>'
  + '<path class="spark" d="M38 21 L42.6 33.4 L55 38 L42.6 42.6 L38 55 L33.4 42.6 L21 38 L33.4 33.4 Z"/></svg>';

// Mounted by hud.js into the HUD. update() every frame: the player's kart, whether it is still racing, seconds since the last.
export function mountBadge() {
  const box = document.createElement('div'), num = document.createElement('b');
  box.className = 'hud-chain hidden'; box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Chain 0');
  box.innerHTML = RING; box.append(num);
  const run = box.querySelector('.run');
  let n = 0, goneT = 0, tint = '', ring = -1;
  const hide = () => { goneT = 0; box.classList.add('hidden'); box.classList.remove('gone', 'bump'); };
  return {
    box,
    clear() { n = 0; hide(); },
    update(k, on, dt) {
      const b = on ? badgeOf(k) : null;
      if (!b) {
        if (on && n > 0 && !goneT) { goneT = BADGE.gone; box.classList.remove('bump'); box.classList.add('gone'); } // it ended: seen to go
        else if (!on || (goneT > 0 && (goneT -= dt) <= 0)) hide();
        n = 0; return;
      }
      goneT = 0; box.classList.remove('hidden', 'gone');
      if (b.n !== n) {
        if (b.n > n) { box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump'); }
        n = b.n; num.textContent = n || ''; box.classList.toggle('bare', !n); box.setAttribute('aria-label', `Chain ${n}`);
      } else if (!n) { num.textContent = ''; box.classList.add('bare'); } // a drift with no chain yet: the ring round a spark
      if (b.tint !== tint) { tint = b.tint; box.dataset.tint = tint; }
      const r = Math.round(b.ring * 200) / 2;
      if (r !== ring) { ring = r; run.style.strokeDasharray = `${r} 100`; }
    },
    // What is on screen (the browser bots).
    get state() { return box.classList.contains('hidden') ? null : { n: +num.textContent || 0, ring, tint, gone: box.classList.contains('gone') }; },
  };
}
