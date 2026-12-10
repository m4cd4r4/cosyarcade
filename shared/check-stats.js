// Frame-rate sums for the laptop checks (Block Kart games/kart/check-report.js, Sky Hop 3D games/skyhop3d/check-report.js).
// Pure, no DOM.

export const sorted = (a) => a.slice().sort((x, y) => x - y);
export const median = (a) => { const s = sorted(a); return s.length ? s[Math.floor(s.length / 2)] : 0; };
export const pct = (a, p) => { const s = sorted(a); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };
export const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export const r1 = (x) => Math.round(x * 10) / 10;

// frames: [{ dt, cpu, calls, tris }] for each measured frame (dt = time since the frame before, ms).
export function summarise(frames) {
  const dts = frames.map((f) => f.dt), total = dts.reduce((a, b) => a + b, 0) || 1;
  return {
    n: frames.length,
    fps: r1((frames.length * 1000) / total),
    p95: r1(pct(dts, 0.95)),
    worst: Math.round(Math.max(0, ...dts)),
    slow: dts.filter((d) => d > 25).length,
    cpu: r1(median(frames.map((f) => f.cpu))),
    frame: r1(median(dts)),
    calls: Math.round(median(frames.map((f) => f.calls))),
    tris: Math.round(median(frames.map((f) => f.tris))),
  };
}

// Is a variant's frame rate clearly different from the control's? The control's spread across its own runs is the
// noise; a gap inside it, or under 3% (a screen caps the frame rate, so two capped readings differ by nothing real),
// is no clear difference.
export const FLOOR = 0.03;
export function compare(v, c) {
  const noise = c.length ? Math.max(...c) - Math.min(...c) : 0;
  const gap = mean(v) - mean(c);
  const bar = Math.max(noise, FLOOR * mean(c));
  return { verdict: Math.abs(gap) > bar ? (gap > 0 ? 'faster' : 'slower') : 'same', gap: r1(gap), noise: r1(noise) };
}
