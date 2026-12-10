// Loops: a cue that keeps sounding until stopped (the kart engine hum, a washing machine). sound.loop(id) always
// returns a handle, so a game never null-checks; the handle is dormant (no nodes) while muted, before the first tap or
// before its file has loaded, and starts by itself when it can.

const FADE_IN_TC = 0.05;
const SET_TC = 0.05;

export function createLoops(io) {
  const recs = new Set();

  function gainOf(rec) {
    const cue = io.cue(rec.id) || {};
    const at = rec.opts.at;
    return (cue.gain === undefined ? 1 : cue.gain) * (rec.opts.gain === undefined ? 1 : rec.opts.gain) * (at ? distFor(cue, at) : 1);
  }
  const distFor = (cue, at) => io.distanceGain(io.dist(at), cue);

  function start(rec) {
    const ctx = io.ctx, cue = io.cue(rec.id);
    if (rec.nodes || rec.stopped || io.muted || !ctx || !cue) return;
    const bus = io.bus(cue.bus || 'game');
    let src = null, made = null;
    const buffer = cue.synth ? null : io.bufferOf((cue.urls || [])[0]);
    if (!cue.synth && !buffer) return; // not loaded yet: wake() tries again once it is
    const t = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.value = 0;
    const out = rec.opts.at ? io.panner(rec.opts.at) : null;
    if (out) { g.connect(out); out.connect(bus); } else g.connect(bus);
    if (cue.synth) {
      try { made = cue.synth(ctx, g, { t, rate: rec.opts.rate || 1, loop: true }) || null; } catch (_) { made = null; }
    } else {
      src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      src.playbackRate.value = rec.opts.rate || 1;
      src.connect(g);
      src.start(t, io.random() * (buffer.duration || 0)); // a random way in, so two loops of one file never phase
    }
    g.gain.setTargetAtTime(gainOf(rec), t, FADE_IN_TC);
    rec.nodes = { g, out, src, made };
    io.record({ id: rec.id, take: 0, bus: cue.bus || 'game', t: Math.round(io.now()), kind: 'loop' });
  }

  function halt(rec, fadeS) {
    const n = rec.nodes, ctx = io.ctx;
    if (!n || !ctx) { rec.nodes = null; return; }
    rec.nodes = null;
    const t = ctx.currentTime;
    try { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, fadeS / 5); } catch (_) { /* ignore */ }
    try { n.src && n.src.stop(t + fadeS); } catch (_) { /* ignore */ }
    try { n.made && n.made.stop && n.made.stop(t + fadeS); } catch (_) { /* ignore */ }
    io.later(() => { try { n.g.disconnect(); n.out && n.out.disconnect(); } catch (_) { /* ignore */ } }, fadeS * 1000 + 100);
  }

  function apply(rec) {
    const n = rec.nodes, ctx = io.ctx;
    if (!n || !ctx) return;
    const t = ctx.currentTime;
    n.g.gain.setTargetAtTime(gainOf(rec), t, SET_TC);
    if (n.src) n.src.playbackRate.setTargetAtTime(rec.opts.rate || 1, t, SET_TC);
    if (n.made && n.made.set) { try { n.made.set({ rate: rec.opts.rate || 1, gain: rec.opts.gain === undefined ? 1 : rec.opts.gain }, t); } catch (_) { /* ignore */ } }
    if (n.out && rec.opts.at) io.setPos(n.out, rec.opts.at);
  }

  function loop(id, opts = {}) {
    const rec = { id, opts: { ...opts }, nodes: null, stopped: false };
    if (!io.cue(id)) io.drop(id, 'unknown');
    recs.add(rec);
    start(rec);
    return {
      set(o = {}) { Object.assign(rec.opts, o); apply(rec); },
      stop(fadeMs = 200) { rec.stopped = true; recs.delete(rec); halt(rec, Math.max(0.01, fadeMs / 1000)); },
      get playing() { return !!rec.nodes; },
    };
  }

  return {
    loop,
    wake() { for (const r of recs) start(r); },
    sleep() { for (const r of recs) halt(r, 0.05); },
    moved() { for (const r of recs) if (r.opts.at) apply(r); },
    active() { return [...recs].filter((r) => r.nodes).map((r) => ({ id: r.id, take: 0, bus: (io.cue(r.id) || {}).bus || 'game', kind: 'loop' })); },
  };
}
