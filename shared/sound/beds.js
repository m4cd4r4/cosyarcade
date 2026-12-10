// Ambience beds: each place's background (beach waves, meadow birds, room tone) loops on the ambience bus, and the
// beds blend by the listener's distance from each place (mix.ambienceWeights). A bed starts when its weight first
// rises above silence, glides to each new weight, and stops a few seconds after it falls back to silence.

import { ambienceWeights } from './mix.js';

export const BED_TC = 0.6;        // time constant of a bed's glide to its new weight (about 2 s to settle)
export const BED_STOP_MS = 4000;  // a bed silent this long stops its source
const SILENT = 0.001;

export function createBeds(io) {
  const defs = new Map();         // id -> { url, gain }
  const running = new Map();      // id -> { src, g, w, stopJob }
  let entries = [];

  function startBed(id, def) {
    const ctx = io.ctx, buffer = io.bufferOf(def.url);
    if (!buffer) return null;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(io.bus('ambience'));
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    src.connect(g);
    src.start(ctx.currentTime, io.random() * (buffer.duration || 0));
    io.record({ id, take: 0, bus: 'ambience', t: Math.round(io.now()), kind: 'bed' });
    const b = { src, g, w: 0, stopJob: null };
    running.set(id, b);
    return b;
  }
  function stopBed(id, fadeS) {
    const b = running.get(id), ctx = io.ctx;
    if (!b) return;
    running.delete(id);
    if (b.stopJob && io.later.cancel) io.later.cancel(b.stopJob);
    try { b.g.gain.cancelScheduledValues(ctx.currentTime); b.g.gain.setTargetAtTime(0, ctx.currentTime, fadeS / 5); b.src.stop(ctx.currentTime + fadeS); } catch (_) { /* ignore */ }
    io.later(() => { try { b.g.disconnect(); } catch (_) { /* ignore */ } }, fadeS * 1000 + 100);
  }

  function update() {
    const ctx = io.ctx;
    if (!ctx || io.muted) return;
    const weights = ambienceWeights(entries, io.ears());
    const ids = new Set([...weights.keys(), ...running.keys()]);
    for (const id of ids) {
      const def = defs.get(id);
      if (!def) continue;
      const w = weights.get(id) || 0;
      let b = running.get(id);
      if (w > SILENT) {
        if (!b) b = startBed(id, def);
        if (!b) continue; // not loaded yet
        if (b.stopJob) { if (io.later.cancel) io.later.cancel(b.stopJob); b.stopJob = null; }
        if (Math.abs(w - b.w) > 0.005 || b.w === 0) b.g.gain.setTargetAtTime(w * (def.gain === undefined ? 1 : def.gain), ctx.currentTime, BED_TC);
        b.w = w;
      } else if (b && !b.stopJob) {
        b.g.gain.setTargetAtTime(0, ctx.currentTime, BED_TC);
        b.w = 0;
        b.stopJob = io.later(() => { const cur = running.get(id); if (cur === b && b.w === 0) stopBed(id, 0.05); }, BED_STOP_MS);
      }
    }
  }

  return {
    define(id, def) { defs.set(id, def); },
    set(list) { entries = Array.isArray(list) ? list.slice() : []; update(); },
    update,
    sleep() { for (const id of [...running.keys()]) stopBed(id, 0.05); },
    weights() { return ambienceWeights(entries, io.ears()); },
    active() { return [...running.entries()].map(([id, b]) => ({ id, take: 0, bus: 'ambience', kind: 'bed', weight: b.w })); },
  };
}
