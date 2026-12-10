// Block Kart laptop check (?check=1): a self-running benchmark for a parent, on the laptop the children use.
// Brief: docs/prompts/laptop-check.md. game.js imports this only with the flag; no screen links to it.
// It runs every variant (check-report.js VARIANTS) on the same stretch of Sunny Loop and Sky Zigzag, in alternating
// order with the game's defaults as the control, then shows the answers, a table and the report text with a copy
// button. No network of any kind: the report stays on screen and on the clipboard.
// URL overrides (for tests/laptop-check.mjs): frames, warm, rounds, pre.
import { plan, summarise, answers, rows, reportText, byId, VARIANTS } from './check-report.js';

const Q = new URLSearchParams(location.search);
const num = (k, d, lo, hi) => { const v = parseInt(Q.get(k), 10); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
export const CHECK = {
  frames: num('frames', 180, 10, 1000), // measured frames per sample
  warm: num('warm', 30, 2, 300),        // frames drawn and thrown away after a switch (shader builds, a new shadow map)
  rounds: num('rounds', 2, 1, 4),
  pre: num('pre', 300, 0, 3000),        // sim steps run unrendered before each sample: 5 s into the race
  dt: 1 / 60,
  seed: 20261120,
};

// ---- the counters: the same WebGL wrap as tests/perf-audit.mjs INIT, without a debugger
const M = { calls: 0, tris: 0, cpu: 0 };
// While a sample runs, Math.random is reseeded before each game frame: the sim draws on it, and so does anything
// built lazily on its first use (three.js ids), so one shared stream would drift between the first sample and later ones.
const R = { on: false, seed: 0, n: 0 };
function meter() {
  const wrap = (proto) => {
    if (!proto) return;
    const de = proto.drawElements, da = proto.drawArrays, dei = proto.drawElementsInstanced, dai = proto.drawArraysInstanced;
    proto.drawElements = function (mode, count) { M.calls++; if (mode === 4) M.tris += count / 3; return de.apply(this, arguments); };
    proto.drawArrays = function (mode, first, count) { M.calls++; if (mode === 4) M.tris += count / 3; return da.apply(this, arguments); };
    if (dei) proto.drawElementsInstanced = function (mode, count, type, off, n) { M.calls++; if (mode === 4) M.tris += count / 3 * n; return dei.apply(this, arguments); };
    if (dai) proto.drawArraysInstanced = function (mode, first, count, n) { M.calls++; if (mode === 4) M.tris += count / 3 * n; return dai.apply(this, arguments); };
  };
  wrap(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  wrap(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
  // the game's own frame work: every animation-frame callback the page asks for is timed (the check's own loop is not)
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (R.on) Math.random = seeded(R.seed + 7919 * R.n++);
    const a = performance.now();
    try { cb(t); } finally { M.cpu += performance.now() - a; }
  });
  return raf;
}

function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
  e.append(...kids);
  return e;
}

function machine(api) {
  const gl = api.renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  let gpu = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || 'unknown');
  // Brave (and some others) hide the chip behind a generic name to stop fingerprinting
  if (!/\s/.test(gpu) || /^webkit webgl$/i.test(gpu)) gpu += ' (the browser hides the chip\'s name; Edge or Chrome on the same laptop shows it)';
  const brands = navigator.userAgentData?.brands?.map((b) => b.brand + ' ' + b.version).join(', ');
  const c = api.renderer.domElement;
  return {
    gpu: String(gpu), screen: `${screen.width}x${screen.height}`, window: `${innerWidth}x${innerHeight}`,
    dpr: +(window.devicePixelRatio || 1).toFixed(2), drawnAt: +api.renderer.getPixelRatio().toFixed(2), canvas: `${c.width}x${c.height}`,
    browser: (brands ? brands + '; ' : '') + navigator.userAgent, cores: navigator.hardwareConcurrency || 'unknown',
    memory: navigator.deviceMemory ? navigator.deviceMemory + ' GB (a browser reports 8 at most)' : 'not reported',
  };
}
const two = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;

export function mount(api) {
  const raf = meter();
  const link = el('link', { rel: 'stylesheet', href: new URL('check.css', import.meta.url).href });
  document.head.appendChild(link);
  const tracks = api.TRACKS.map((t, i) => ({ i, t })).filter(({ t }) => !t.graph); // Cottesloe has no scenery bake
  const steps = plan(tracks.map(({ i }) => i), CHECK.rounds);
  const perSample = CHECK.warm + CHECK.frames;
  const mins = Math.max(1, Math.round((steps.length * perSample) / 60 / 60 + steps.length * 0.6 / 60));

  const go = el('button', { type: 'button', class: 'chk-go', id: 'check-go', text: 'Start the check' });
  const card = el('section', { class: 'chk-ov', id: 'check' },
    el('div', { class: 'chk-card' },
      el('h1', { text: 'Laptop check' }),
      el('p', { text: 'This finds out which picture settings run best on this laptop. Block Kart drives itself while the check measures it.' }),
      el('p', { text: `It takes about ${mins} to ${mins * 2} minutes. Plug the laptop in, close other programs, and leave it alone until the results appear.` }),
      el('p', { class: 'chk-small', text: 'Nothing is sent anywhere. The results stay on this screen, with a button to copy them.' }),
      go));
  const barText = el('span', { text: '' }), barFill = el('i');
  const bar = el('div', { class: 'chk-bar hidden', id: 'check-bar' }, barText, el('b', {}, barFill));
  document.body.append(card, bar);

  const wait = () => new Promise((ok) => { const t = () => (api.ready ? ok() : setTimeout(t, 100)); t(); });
  // n frames from the check's own loop: [{ dt, cpu, calls, tris }]; frames over a second (a hidden tab) are flagged
  const frames = (n) => new Promise((ok) => {
    const out = []; let last = 0;
    const tick = (t) => {
      if (last) out.push({ dt: t - last, cpu: M.cpu, calls: M.calls, tris: M.tris });
      last = t; M.calls = M.tris = M.cpu = 0;
      if (out.length >= n) ok(out); else raf(tick);
    };
    raf(tick);
  });

  async function run() {
    card.classList.add('hidden'); bar.classList.remove('hidden');
    await wait();
    const t0 = performance.now(), real = Math.random, results = [];
    api.hold(true);
    try {
      const sample = async (track, v) => {
        for (let tries = 0; tries < 3; tries++) {
          api.variant(v.bake, v.shadows);
          api.track(track);
          // seeded after any building (three.js ids draw on Math.random), so every variant starts the same race
          Math.random = seeded(CHECK.seed + track);
          R.on = true; R.seed = CHECK.seed + track * 1000003; R.n = 0;
          api.race(CHECK.pre, CHECK.dt, CHECK.seed + track);
          await frames(CHECK.warm);
          const got = await frames(CHECK.frames);
          if (got.every((f) => f.dt < 1000)) return got; // the tab was hidden part way: run that sample again
        }
        return null;
      };
      let lastTrack = -1;
      for (let k = 0; k < steps.length; k++) {
        const st = steps[k], v = byId(st.variant), name = api.TRACKS[st.track].name;
        barText.textContent = `Laptop check running: ${k + 1} of ${steps.length}. Please leave the laptop alone.`;
        barFill.style.width = ((k / steps.length) * 100).toFixed(1) + '%';
        // a first run on each track, not counted: on 2026-11-20 the first round read 20% slower than the second
        // (code and shaders still warming up), which no comparison should inherit
        if (st.track !== lastTrack) { await sample(st.track, byId('today')); lastTrack = st.track; }
        const fr = await sample(st.track, v);
        if (fr) results.push({ track: api.TRACKS[st.track].id, trackName: name, variant: st.variant, round: st.round, s: summarise(fr) });
      }
    } finally {
      R.on = false; Math.random = real;
      api.variant('world', 1024);
      api.hold(false);
      api.stop();
    }
    const secs = Math.round((performance.now() - t0) / 1000);
    const meta = { when: stamp(new Date()), ...machine(api), tracks: tracks.map(({ t }) => t.name).join(', '), rounds: CHECK.rounds,
      warm: CHECK.warm, frames: CHECK.frames, speed: api.speed, took: `${Math.floor(secs / 60)} min ${secs % 60} s` };
    bar.classList.add('hidden');
    show(meta, results);
  }

  function show(meta, results) {
    const text = reportText(meta, results);
    const box = el('textarea', { class: 'chk-text', id: 'check-text', readonly: '', rows: '10', spellcheck: 'false', 'aria-label': 'The full report' });
    box.value = text;
    const status = el('p', { class: 'chk-status', id: 'check-status', 'aria-live': 'polite', text: '' });
    const copy = el('button', { type: 'button', class: 'chk-go', id: 'check-copy', text: 'Copy the report' });
    copy.addEventListener('click', async () => {
      try { // a browser can leave the clipboard promise waiting on a permission: give it a moment, then fall back
        await Promise.race([navigator.clipboard.writeText(text), new Promise((_, no) => setTimeout(no, 1500))]);
        status.textContent = 'Copied. Paste it into a message.'; return;
      } catch (_) { /* fall back below */ }
      box.focus(); box.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      status.textContent = ok ? 'Copied. Paste it into a message.' : 'The browser would not copy it. The report is selected in the box: press Ctrl+C.';
    });
    const again = el('button', { type: 'button', class: 'chk-again', text: 'Run it again' });
    again.addEventListener('click', () => location.reload());
    const head = el('tr', {}, ...['Track', 'Setting', 'Frames a second', 'Slow frames (ms)', 'Draw calls', 'Triangles'].map((h) => el('th', { text: h })));
    const body = rows(results).map((r) => el('tr', r.variant === 'today' ? { class: 'chk-today' } : {},
      el('td', { text: r.trackName }), el('td', { text: r.label }), el('td', { text: r.fpsText }), el('td', { text: r.p95Text }),
      el('td', { text: String(r.calls) }), el('td', { text: r.tris.toLocaleString('en-AU') })));
    const done = el('section', { class: 'chk-ov', id: 'check-done' },
      el('div', { class: 'chk-card chk-wide' },
        el('h1', { text: 'Laptop check: done' }),
        el('ul', { class: 'chk-answers' }, ...answers(results).map((a) => el('li', { text: a.text }))),
        el('div', { class: 'chk-row' }, copy, again), // on the first screen: the report is what the parent sends back
        status,
        el('table', { class: 'chk-table' }, el('thead', {}, head), el('tbody', {}, ...body)),
        el('p', { class: 'chk-small', text: `Graphics chip: ${meta.gpu}. Screen ${meta.screen}, pixel ratio ${meta.dpr}. Took ${meta.took}.` }),
        box));
    document.body.append(done);
  }

  go.addEventListener('click', () => { run(); });
  return { CHECK, VARIANTS };
}
