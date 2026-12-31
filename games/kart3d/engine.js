// kart3d: the engine you hear, and where you hear it from. The Go-kart voice (engine-worklet.js) with a gearbox, the
// nearest rival's engine, wind and tyres, through one microphone per camera: far off it is muffled with a little echo;
// onboard it is clean and brighter, the wind is up and the rival almost gone. The voice and the onboard camera were
// chosen by ear, and so was every number below.
// shift, firing and rivalHeard are pure sums (tests/kart3d-engine.test.mjs runs them in Node).

export const ENGINE = {
  gears: [8, 15, 23, 33, 46],  // each gear's top speed (m/s)
  up: 0.98, down: 0.82,        // up a gear at this share of its top; down at this share of the gear below's
  idle: 27, top: 96,           // firings a second: standing still, and at the top of a gear
  dip: 0.16, dipLoad: 0.15,    // the foot comes off this long for a gear change (s), down to this share
  level: 0.27 / 1.12,          // as loud as the hum it replaced (measured on the page: 0.27 for this, 1.12 for the hum)
  full: 30,                    // the speed at which wind and tyres are at full (m/s)
  cut: 0.02,                   // how fast the microphone changes at a camera cut (s): quick, with no click
};
// One microphone per camera: engine = its level, lp = how muffled (Hz), air = lift above 1.2 kHz (dB), then the levels of
// the wind, the tyres, the nearest rival and the echo off the land.
export const MICS = {
  far: { engine: 0.68, lp: 850, air: -4, wind: 0.04, tyre: 0.3, rival: 0.45, echo: 0.2 },
  near: { engine: 1, lp: 1700, air: 0, wind: 0.07, tyre: 0.26, rival: 0.32, echo: 0.14 },
  onboard: { engine: 1.18, lp: 6500, air: 7, wind: 0.22, tyre: 0.08, rival: 0.04, echo: 0 },
};
export const RIVAL = { full: 5, near: 40 }; // a rival's engine is at full within `full` metres and gone at `near`

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// The gear for speed v (m/s), coming from `gear`: it holds a gear on the way down for longer than on the way up, so a
// steady speed never hunts between two.
export function shift(gear, v, E = ENGINE) {
  while (gear < E.gears.length - 1 && v > E.gears[gear] * E.up) gear++;
  while (gear > 0 && v < E.gears[gear - 1] * E.down) gear--;
  return gear;
}
// Firings a second in a gear at speed v.
export const firing = (gear, v, E = ENGINE) => Math.max(E.idle, E.top * v / E.gears[gear]);

// The nearest rival as the listening kart hears it: { speed, near: 0 to 1, pan: -1 left to 1 right }, or null with none.
export function rivalHeard(me, karts, R = RIVAL) {
  let best = null, at = Infinity;
  for (const k of karts) { const d = Math.hypot(k.x - me.x, k.z - me.z); if (k !== me && d < at) { best = k; at = d; } }
  if (!best) return null;
  const x = best.x - me.x, z = best.z - me.z, right = z * Math.sin(me.heading) - x * Math.cos(me.heading); // facing +z, +x is on its left
  return { speed: Math.abs(best.speed), near: clamp(1 - (at - R.full) / (R.near - R.full), 0, 1) ** 2, pan: clamp(right / Math.max(at, 4), -1, 1) * 0.7 };
}

// Builds the graph into `dest`; set() is called every frame. Rejects where there is no AudioWorklet (an old browser, or a
// page served over plain http from another machine), and audio.js then keeps its hum.
export async function createEngine(ctx, dest) {
  await ctx.audioWorklet.addModule(new URL('./engine-worklet.js', import.meta.url));
  const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filter = (type, hz, q = 0.5, db = 0) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.gain.value = db; return f; };
  const chain = (...n) => n.reduce((a, b) => (a.connect(b), b));
  const M = MICS.far, E = ENGINE;
  const voice = () => {
    const n = new AudioWorkletNode(ctx, 'kart3d-engine', { numberOfInputs: 0, outputChannelCount: [1] });
    let gear = 0, dip = -1;
    return { n, set(on, v, load, t) {
      const g = shift(gear, v);
      if (g !== gear) { gear = g; dip = t + E.dip; }
      const rate = firing(gear, v), P = n.parameters;
      P.get('rate').setTargetAtTime(rate, t, 0.05);
      P.get('load').setTargetAtTime(t < dip ? load * E.dipLoad : load, t, 0.05);
      P.get('on').setTargetAtTime(on ? 1 : 0, t, 0.05);
      return { gear: gear + 1, rate };
    } };
  };
  // three seconds of noise, looped: the wind and the tyres
  const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = (from) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, from); return s; };

  const out = gain(), own = gain(E.level), mine = voice(), other = voice();
  const tone = filter('lowpass', M.lp), shelf = filter('highshelf', 1200, 0.5, M.air), pan = ctx.createStereoPanner();
  const g = { engine: gain(M.engine), rival: gain(), echo: gain(M.echo), wind: gain(), tyre: gain() };
  const windF = filter('bandpass', 350, 0.6), delay = ctx.createDelay(0.3);
  delay.delayTime.value = 0.085;
  chain(mine.n, own, g.engine, tone, shelf, out, dest);
  chain(other.n, pan, g.rival, tone);
  chain(own, delay, filter('lowpass', 700), g.echo, out);
  chain(noise(0.3), windF, filter('lowpass', 1800), g.wind, out);
  chain(noise(1.7), filter('bandpass', 240, 0.8), g.tyre, out);
  const even = 1 / 1.12; // the wind and the tyres come down with the engine, so the mix is the page's

  let mic = null;
  return {
    // s: { speed, load: 0 to 1, bend: 0 to 1, air: off the road, rival: rivalHeard() or null, view: a key of MICS }
    set(on, s) {
      const t = ctx.currentTime, V = MICS[s.view] || MICS.far, f = s.speed / E.full, to = (p, v, k = 0.1) => p.setTargetAtTime(v, t, k);
      const now = mine.set(on, s.speed, s.load, t), r = s.rival;
      other.set(on && !!r && r.near > 0, r ? r.speed : 0, 0.8, t);
      if (mic !== s.view) {
        mic = s.view;
        to(g.engine.gain, V.engine, E.cut); to(tone.frequency, V.lp, E.cut); to(shelf.gain, V.air, E.cut); to(g.echo.gain, V.echo, E.cut);
      }
      to(g.rival.gain, r ? V.rival * E.level * r.near : 0, E.cut * 2); to(pan.pan, r ? r.pan : 0);
      to(g.wind.gain, 0.5 * f * f * V.wind * even, E.cut * 2); to(windF.frequency, 350 + 350 * f, 0.15);
      to(g.tyre.gain, s.air ? 0 : (0.35 + 0.3 * s.bend) * Math.min(1, f) * V.tyre * even, E.cut * 2);
      to(out.gain, on ? 0.8 + 0.2 * Math.min(1, f) : 0, 0.08);
      return now;
    },
  };
}
