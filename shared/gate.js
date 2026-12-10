// The grown-ups' gate: the key button opens the grown-ups' panel only after it is held for HOLD_MS.
// A tap or a short press does nothing a child would see; past SHOW_MS a ring starts filling, so a
// grown-up knows to keep holding. Pure logic with an injectable clock, so node --test can prove it.
//
// Several things can hold at once (a finger, the Enter key, the pad's A button): each is a named
// source, and the hold runs while any of them is down.

export const TUNING = {
  HOLD_MS: 3000, // how long the key must be held
  SHOW_MS: 600,  // nothing shows before this; a quick tap stays invisible
};

export function createHold({ holdMs = TUNING.HOLD_MS, showMs = TUNING.SHOW_MS, now = () => performance.now() } = {}) {
  const down = new Set();
  let since = null;
  const held = () => (since === null ? 0 : now() - since);
  const api = {
    press(src = 'pointer') { if (!down.size) since = now(); down.add(src); },
    release(src = 'pointer') { down.delete(src); if (!down.size) since = null; },
    cancel() { down.clear(); since = null; },
    get holding() { return since !== null; },
    // 0 until SHOW_MS, then 0..1 to the end of the hold: what the ring draws.
    ring() { const t = held(); return t < showMs ? 0 : Math.min(1, (t - showMs) / Math.max(1, holdMs - showMs)); },
    // True once, the moment the hold reaches holdMs; the hold then resets, so it cannot fire twice.
    done() { if (since !== null && held() >= holdMs) { api.cancel(); return true; } return false; },
  };
  return api;
}
