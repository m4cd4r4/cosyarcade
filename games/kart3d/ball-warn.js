// kart3d: a Bonk from behind, seen coming (docs/kart3d/PROJECT-PLAN.md, slice A3). A small red ball over the item slot, on the
// side the real one is on, growing as it nears. A hop as it arrives lets it roll under (fight.js). Only a picture: no words.
// behind() is pure (tests/kart3d-fight.test.mjs runs it in Node).
import { gapTo } from './fight.js';

export const WARN = { from: 45, side: 5, wide: 34, small: 0.45 }; // metres behind at which it shows; metres to one side that move it all the way over; px it moves; its size far off (1 as it arrives)

// The nearest ball rolling up behind this kart with nobody in between: { side (-1 left to 1 right), near (0 to 1) }, or null.
export function behind(race, k, W = WARN) {
  if (!race.fight || k.finished || k.safe > 0) return null;
  let best = null;
  for (const b of race.balls) {
    if (b.by === k.i || b.under === k.i || (b.r || 0) !== k.r) continue;
    const m = gapTo(race, k, { d: b.d, r: b.r || 0 });
    if (m <= 0 || m > W.from || (best && best.m < m)) continue;
    if (race.karts.some((q) => q !== k && q.i !== b.by && q.r === k.r && q.safe <= 0 && !q.finished && gapTo(race, q, { d: b.d, r: k.r }) > 0 && gapTo(race, q, k) < 0)) continue; // it will hit that one first
    best = { m, side: Math.max(-1, Math.min(1, (b.lat - k.lat) / W.side)), near: 1 - m / W.from };
  }
  return best && { side: best.side, near: best.near };
}

const BALL = '<svg viewBox="0 0 64 84" aria-hidden="true"><g stroke="#1b2a49" stroke-width="6" stroke-linecap="round"><path d="M18 66 V76 M32 68 V81 M46 66 V76"/></g>'
  + '<circle cx="32" cy="32" r="27" fill="#ff4a3d" stroke="#fff" stroke-width="5"/><circle cx="32" cy="32" r="30" fill="none" stroke="#1b2a49" stroke-width="3.5"/><circle cx="23" cy="22" r="7" fill="#ffb3a8"/></svg>';

// Mounted by hud.js into the HUD; update() every frame.
export function mountWarn() {
  const box = document.createElement('div');
  box.className = 'hud-warn hidden'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = BALL;
  let shown = null;
  return {
    box,
    clear() { shown = null; box.classList.add('hidden'); },
    update(race, k, on) {
      shown = on ? behind(race, k) : null;
      box.classList.toggle('hidden', !shown);
      if (shown) box.style.transform = `translate(calc(-50% + ${(shown.side * WARN.wide).toFixed(1)}px), 0) scale(${(WARN.small + (1 - WARN.small) * shown.near).toFixed(3)})`;
    },
    // What is on screen (the browser bots).
    get state() { return shown; },
  };
}
