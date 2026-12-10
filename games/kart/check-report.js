// Block Kart laptop check: the plan, the sums and the words (pure, no DOM; tests/check-report.test.mjs).
// laptop-check.js runs the plan in the page and hands its frames here. The rule: measure on the
// laptop the children use before choosing settings; results stay on screen, never sent anywhere.

import { summarise, compare, FLOOR, median, r1 } from '../../shared/check-stats.js';
export { summarise, compare, FLOOR };

export const CHECK_VERSION = 1;

// Every variant the check measures. 'today' is the game's default and the control.
export const VARIANTS = [
  { id: 'today', bake: 'world', shadows: 1024, label: "today's settings", what: 'whole-world scenery, 1024 shadows' },
  { id: 'bake-off', bake: 'off', shadows: 1024, label: 'unbaked scenery', what: 'scenery not baked, 1024 shadows' },
  { id: 'bake-island', bake: 'island', shadows: 1024, label: 'per-island scenery', what: 'each island baked alone, 1024 shadows' },
  { id: 'shadow-512', bake: 'world', shadows: 512, label: 'smaller shadows', what: 'whole-world scenery, 512 shadows' },
  { id: 'shadow-off', bake: 'world', shadows: 0, label: 'no shadows', what: 'whole-world scenery, no shadows' },
];
export const byId = (id) => VARIANTS.find((v) => v.id === id);

// One round runs the control first and last; the next round runs the same list backwards (A B C, then C B A), so a
// laptop that slows as it heats up does not always penalise the same variant.
const ROUND = ['today', 'bake-off', 'bake-island', 'shadow-512', 'shadow-off', 'today'];
export function plan(tracks, rounds = 2) {
  const out = [];
  for (const track of tracks) {
    for (let r = 1; r <= rounds; r++) for (const variant of r % 2 ? ROUND : [...ROUND].reverse()) out.push({ track, variant, round: r });
  }
  return out;
}

const range = (a) => { const lo = Math.round(Math.min(...a)), hi = Math.round(Math.max(...a)); return lo === hi ? String(lo) : lo + ' to ' + hi; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// results: [{ track, trackName, variant, round, s: summarise(...) }]. rows: one per track and variant.
export function rows(results) {
  const out = [];
  for (const track of [...new Set(results.map((r) => r.track))]) {
    for (const v of VARIANTS) {
      const rs = results.filter((r) => r.track === track && r.variant === v.id);
      if (!rs.length) continue;
      const S = rs.map((r) => r.s);
      out.push({
        track, trackName: rs[0].trackName, variant: v.id, label: v.label, runs: rs.length,
        fps: S.map((s) => s.fps), fpsText: range(S.map((s) => s.fps)), p95Text: range(S.map((s) => s.p95)),
        worst: Math.max(...S.map((s) => s.worst)), slow: S.reduce((a, s) => a + s.slow, 0), frames: S.reduce((a, s) => a + s.n, 0),
        cpu: r1(median(S.map((s) => s.cpu))), frame: r1(median(S.map((s) => s.frame))),
        calls: Math.round(median(S.map((s) => s.calls))), tris: Math.round(median(S.map((s) => s.tris))),
      });
    }
  }
  return out;
}

const QUESTIONS = [
  { variant: 'bake-island', faster: 'Per-island scenery is faster on this laptop', slower: 'Per-island scenery is slower on this laptop' },
  { variant: 'bake-off', faster: 'Unbaked scenery is faster on this laptop', slower: 'Unbaked scenery is slower on this laptop' },
  { variant: 'shadow-512', faster: 'Smaller shadows (512) are faster on this laptop', slower: 'Smaller shadows (512) are slower on this laptop' },
  { variant: 'shadow-off', faster: 'No shadows is faster on this laptop', slower: 'No shadows is slower on this laptop' },
];

// One plain sentence per question, plus today's frame rate and where the time goes.
export function answers(results) {
  const R = rows(results), tracks = [...new Set(R.map((r) => r.track))];
  const row = (t, v) => R.find((r) => r.track === t && r.variant === v);
  const name = (t) => row(t, 'today')?.trackName || t;
  const out = [];
  const today = tracks.map((t) => ({ t, r: row(t, 'today') })).filter((x) => x.r);
  if (today.length) {
    out.push({ q: 'today', text: "Today's settings: " + today.map(({ t, r }) => r.fpsText + ' frames a second on ' + name(t)).join(', ') + ' (the aim is 50 or more).' });
    const busy = today.map(({ r }) => (r.frame ? r.cpu / r.frame : 0));
    const smooth = today.every(({ r }) => Math.min(...r.fps) >= 50);
    out.push({ q: 'limit', text: smooth ? 'It reaches the aim here at today\'s settings.'
      : Math.max(...busy) < 0.5 ? 'The graphics chip is probably what holds it back: the processor is busy for less than half of each frame.'
        : Math.min(...busy) > 0.8 ? 'The processor is probably what holds it back: it is busy for most of each frame.'
          : 'The processor and the graphics chip both seem to share the load.' });
  }
  for (const Q of QUESTIONS) {
    const per = tracks.map((t) => {
      const v = row(t, Q.variant), c = row(t, 'today');
      if (!v || !c) return null;
      const k = compare(v.fps, c.fps);
      const nums = `${v.fpsText} fps against ${c.fpsText} today`;
      return { t, verdict: k.verdict, nums, k };
    }).filter(Boolean);
    if (!per.length) continue;
    const say = (verdict) => (verdict === 'same' ? 'No clear difference for ' + byId(Q.variant).label : Q[verdict]);
    let text;
    if (per.every((p) => p.verdict === per[0].verdict)) text = say(per[0].verdict) + ' (' + per.map((p) => name(p.t) + ' ' + p.nums).join('; ') + ').';
    else text = per.map((p) => name(p.t) + ': ' + say(p.verdict).replace(/^./, (c) => c.toLowerCase()) + ' (' + p.nums + ')').join('. ') + '.';
    out.push({ q: Q.variant, text: cap(text), per });
  }
  return out;
}

const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);

// The whole report as plain text, for the copy button and the box beside it.
export function reportText(meta, results) {
  const L = [];
  L.push(`BLOCK KART LAPTOP CHECK (version ${CHECK_VERSION})`);
  L.push('When: ' + meta.when);
  L.push('Graphics chip: ' + meta.gpu);
  L.push(`Screen: ${meta.screen}, window ${meta.window}, pixel ratio ${meta.dpr} (drawn at ${meta.drawnAt}), canvas ${meta.canvas}`);
  L.push('Browser: ' + meta.browser);
  L.push(`Processor threads: ${meta.cores}, memory: ${meta.memory}`);
  L.push(`Run: ${meta.tracks}, ${meta.rounds} rounds, ${meta.warm} + ${meta.frames} frames per sample, speed ${meta.speed}, took ${meta.took}`);
  L.push('');
  L.push('ANSWERS');
  for (const a of answers(results)) L.push('- ' + a.text);
  L.push('');
  L.push('RESULTS (fps: lowest to highest run; slow ms: 95th percentile frame; worst: slowest frame; over 25 ms: frames)');
  L.push(pad('Track', 13) + pad('Setting', 22) + lpad('runs', 5) + lpad('fps', 11) + lpad('slow ms', 11) + lpad('worst', 7) + lpad('over 25 ms', 12) + lpad('CPU ms', 8) + lpad('draws', 7) + lpad('triangles', 11));
  for (const r of rows(results)) {
    L.push(pad(r.trackName, 13) + pad(r.label, 22) + lpad(r.runs, 5) + lpad(r.fpsText, 11) + lpad(r.p95Text, 11) + lpad(r.worst, 7)
      + lpad(r.slow + '/' + r.frames, 12) + lpad(r.cpu, 8) + lpad(r.calls, 7) + lpad(r.tris, 11));
  }
  L.push('');
  L.push('NOISE (spread of today\'s settings across its own runs, per track)');
  for (const r of rows(results).filter((x) => x.variant === 'today')) L.push(`- ${r.trackName}: ${r.fpsText} fps over ${r.runs} runs`);
  L.push('');
  L.push('SAMPLES (in the order they ran)');
  results.forEach((r, i) => L.push(`${lpad(i + 1, 2)} ${pad(r.trackName, 12)} ${pad(r.variant, 12)} round ${r.round}: ${r.s.fps} fps, slow ${r.s.p95} ms, worst ${r.s.worst} ms, over 25 ms ${r.s.slow}/${r.s.n}, CPU ${r.s.cpu} ms, draws ${r.s.calls}, triangles ${r.s.tris}`));
  L.push('');
  L.push('Settings: ' + VARIANTS.map((v) => `${v.id} = ${v.what}`).join('; ') + '.');
  return L.join('\n');
}
