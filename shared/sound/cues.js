// The cue player: which take a cue plays next and what a busy moment drops or cuts. Pure logic (a clock and a random
// are passed in), so node --test proves it; shared/sound/engine.js turns its decisions into nodes.
//
// decide(id) looks and changes nothing the ear can hear; begin(id, d) commits the play (the take is used, the gap
// starts, the voice counts towards `max` and the page cap); end(voice) frees it.

import { centsToRate, dbToGain, spread, scaleSemis } from './mix.js';

export const PAGE_CAP = 12;
export const SCALE_RESET_MS = 1500;   // a scaled cue quiet this long starts again on its bottom note

export function createCuePlayer({ now, random = Math.random, pageCap = PAGE_CAP } = {}) {
  const cues = new Map();      // id -> cue
  const state = new Map();     // id -> { bag, last, lastAt }
  const voices = [];           // sounding one-shots, oldest first: { id, bus, take, t }

  function define(id, cue) {
    cues.set(id, cue);
    state.set(id, { bag: [], last: -1, lastAt: -Infinity });
  }
  const takeCount = (cue) => (cue.synth ? 1 : (cue.files || []).length);

  // A shuffled round of every take; refilled when used up. A take is never the one just played (when another exists).
  function refill(st, n) {
    const b = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    st.bag = b;
  }
  function pickTake(st, n, loaded) {
    const ok = (k) => loaded(k) && (k !== st.last || n === 1);
    for (let round = 0; round < 2; round++) {
      const pos = st.bag.findIndex(ok);
      if (pos >= 0) return { take: st.bag[pos], pos };
      refill(st, n);
    }
    // Only the last take is loaded: better it than silence.
    return loaded(st.last) ? { take: st.last, pos: -1 } : null;
  }

  function decide(id, { loaded = () => true } = {}) {
    const cue = cues.get(id), st = state.get(id);
    if (!cue) return { ok: false, why: 'unknown' };
    const n = takeCount(cue);
    if (!n) return { ok: false, why: 'no-takes' };
    if (cue.gapMs && now() - st.lastAt < cue.gapMs) return { ok: false, why: 'gap' };
    const pick = pickTake(st, n, loaded);
    if (!pick) return { ok: false, why: 'loading' };
    const step = cue.scale && now() - st.lastAt <= SCALE_RESET_MS ? st.step + 1 : 0;
    const rate = centsToRate(spread(random, cue.pitch || 0) + 100 * scaleSemis(cue.scale, step));
    const gain = (cue.gain === undefined ? 1 : cue.gain) * dbToGain(spread(random, cue.vol || 0));
    return { ok: true, take: pick.take, pos: pick.pos, step, rate, gain, bus: cue.bus || 'game', evict: evictions(id, cue) };
  }

  // Voices to cut so this play fits: the oldest copies of this cue over its `max`.
  function evictions(id, cue) {
    const out = [];
    if (cue.max > 0) {
      const mine = voices.filter((v) => v.id === id);
      for (let i = 0; i <= mine.length - cue.max; i++) out.push(mine[i]);
    }
    // Then the page cap: the oldest sounds that are not ui (a button's answer is never cut), else the oldest.
    const rest = voices.filter((v) => !out.includes(v));
    let over = rest.length + 1 - pageCap;
    for (const v of rest) { if (over <= 0) break; if (v.bus !== 'ui') { out.push(v); over--; } }
    for (const v of rest) { if (over <= 0) break; if (!out.includes(v)) { out.push(v); over--; } }
    return out;
  }

  function begin(id, d) {
    const st = state.get(id);
    if (d.pos >= 0) st.bag.splice(d.pos, 1);
    st.last = d.take; st.lastAt = now(); st.step = d.step || 0;
    const v = { id, bus: d.bus, take: d.take, t: now() };
    voices.push(v);
    return v;
  }
  function end(v) { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); }

  return { define, decide, begin, end, voices, get pageCap() { return pageCap; } };
}
