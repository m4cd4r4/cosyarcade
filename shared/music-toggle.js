// Music on or off for the whole device (not per child), kept apart from mute (shared/mute.js) so the effects can stay on
// without it. Default on; mute still silences everything. Since 2026-12-10 it lives in the Sound button's menu
// (shared/volume.js): the Music slider at 0 is music off, and moving it up turns the music back on.
// The pure part (isOn, setOn, toggle) has no DOM, so node --test can prove it.

export const KEY = 'ltw.music';

// '0' is off; absent or anything else is on (a new device has music on).
export function isOn(storage) {
  try { return !storage || storage.getItem(KEY) !== '0'; } catch (_) { return true; }
}
export function setOn(on, storage) {
  try { storage.setItem(KEY, on ? '1' : '0'); return true; } catch (_) { return false; }
}
export function toggle(storage) {
  const on = !isOn(storage);
  setOn(on, storage);
  return on;
}
