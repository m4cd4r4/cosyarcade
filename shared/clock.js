// Play clock for Cosy Arcade: pure logic, no DOM, so node --test can prove it.
//
// Rules: a parent sets the time; it counts down only while a child is
// actually playing (not in menus, not paused); at 2 minutes left a warning shows; at zero the
// child finishes the level or race they are on, then the games lock until a parent adds time.
// Each child has their own clock, and each new day starts again from that child's daily minutes.
//
// The clock is off until a parent sets it (`on: false`): then play never uses time and nothing locks. A clock saved
// before the switch existed has no `on` field and keeps running, so a family that already used it loses nothing.

export const TUNING = {
  DEFAULT_DAILY_MIN: 30,   // a child's daily minutes until a parent changes them
  WARN_MS: 2 * 60 * 1000,  // warning shows when this much time is left
  GRACE_MS: 4 * 60 * 1000, // most extra play time to finish a level after zero, then lock anyway
  MAX_DAILY_MIN: 180,
  STEP_MIN: 5,             // parent's +/- step for the daily minutes
};

export const KEY = 'ltw.clock';

// Local calendar day, YYYY-MM-DD.
export function dayOf(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

// One child's clock. phase: open | warn | finishing | locked (always open while the clock is off).
export function fresh(dailyMin = TUNING.DEFAULT_DAILY_MIN, date = new Date(), on = false) {
  return { day: dayOf(date), dailyMin, leftMs: dailyMin * 60000, overMs: 0, phase: !on || dailyMin > 0 ? 'open' : 'locked', on: !!on };
}

// Repairs a stored value and starts a new day when the date has changed.
export function roll(c, date = new Date()) {
  const dailyMin = clampMin(c && c.dailyMin);
  const on = !!c && typeof c === 'object' && c.on !== false; // no field = saved before the switch: on
  if (!c || typeof c !== 'object' || c.day !== dayOf(date)) return fresh(dailyMin, date, on);
  const leftMs = Math.max(0, Number(c.leftMs) || 0);
  const overMs = Math.max(0, Number(c.overMs) || 0);
  const phase = !on ? 'open' : ['open', 'warn', 'finishing', 'locked'].includes(c.phase) ? c.phase : phaseFor(leftMs);
  return { day: c.day, dailyMin, leftMs, overMs, phase, on };
}

function clampMin(m) {
  const n = Number(m);
  if (!Number.isFinite(n)) return TUNING.DEFAULT_DAILY_MIN;
  return Math.max(0, Math.min(TUNING.MAX_DAILY_MIN, Math.round(n)));
}
const phaseFor = (leftMs) => (leftMs <= 0 ? 'locked' : leftMs <= TUNING.WARN_MS ? 'warn' : 'open');

// Time passes. `active` = a child is in a level or race. Menus never use time.
// `paused` freezes everything: a pause in the last level must not count as leaving it.
// Returns a new clock; the page compares phases to show the warning or the lock.
export function tick(c, ms, active, paused = false) {
  if (!c.on || c.phase === 'locked' || paused) return c;
  if (!active) {
    // Out of play once time is up (back in a menu, results card): lock now.
    return c.phase === 'finishing' ? { ...c, phase: 'locked' } : c;
  }
  if (c.phase === 'finishing') {
    const overMs = c.overMs + ms;
    return { ...c, overMs, phase: overMs >= TUNING.GRACE_MS ? 'locked' : 'finishing' };
  }
  const leftMs = Math.max(0, c.leftMs - ms);
  return { ...c, leftMs, phase: leftMs <= 0 ? 'finishing' : phaseFor(leftMs) };
}

// The level or race just ended: if time is up, lock.
export function levelDone(c) {
  return c.phase === 'finishing' ? { ...c, phase: 'locked' } : c;
}

// Parent actions.
export function addMinutes(c, min) {
  const leftMs = Math.max(0, c.leftMs + min * 60000);
  return { ...c, leftMs, overMs: 0, phase: phaseFor(leftMs) };
}
export function setDaily(c, min) {
  return { ...c, dailyMin: clampMin(min) };
}
export const lockNow = (c) => ({ ...c, leftMs: 0, overMs: 0, phase: 'locked' });
// The parent turns the clock on (today starts with the full daily minutes) or off (no limit; a lock lifts).
export function setOn(c, on) {
  if (!on) return { ...c, on: false, overMs: 0, phase: 'open' };
  const leftMs = c.dailyMin * 60000;
  return { ...c, on: true, leftMs, overMs: 0, phase: phaseFor(leftMs) };
}

// Minutes shown to a child: rounded up, so "1" shows until the very last second.
export const minutesLeft = (c) => Math.ceil(c.leftMs / 60000);

// Storage helpers: { [childId]: clock } under one key.
export function remove(id, storage) {
  const all = loadAll(storage);
  if (!(id in all)) return false;
  delete all[id];
  try { storage.setItem(KEY, JSON.stringify(all)); return true; } catch (_) { return false; }
}
export function loadAll(storage, date = new Date()) {
  let data = {};
  try { data = JSON.parse(storage.getItem(KEY) || '{}') || {}; } catch (_) { data = {}; }
  if (typeof data !== 'object' || Array.isArray(data)) data = {};
  const out = {};
  for (const [id, c] of Object.entries(data)) out[id] = roll(c, date);
  return out;
}
export function get(id, storage, date = new Date()) {
  return loadAll(storage, date)[id] || fresh(TUNING.DEFAULT_DAILY_MIN, date, false);
}
export function put(id, c, storage, date = new Date()) {
  const all = loadAll(storage, date);
  all[id] = c;
  try { storage.setItem(KEY, JSON.stringify(all)); return true; } catch (_) { return false; }
}
