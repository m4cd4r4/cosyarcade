// kart3d: the Go-kart engine, run sample by sample in an AudioWorklet (engine.js builds it). The numbers in KART
// were chosen by ear.
// An oscillator hum moves its whole tone up and down with the speed, which is why it reads as a honk. Here only the beat
// speeds up: every firing is a small thump into a body that keeps its own tone, as a real engine sits in the same metal at
// any speed. Watch the crest (peak over RMS): driven too hard, the last stage flattens it into a square wave, a honk again.
// A thumping engine is 9 dB or more (tests/kart3d-engine.test.mjs).
//
// Parameters (all smoothed): rate = firings a second, load = 0 coasting to 1 pulling, on = 0 to 1, its level.

const TAU = Math.PI * 2;
const KART = {
  bodies: [[190, 1.6, 0.45], [420, 2.2, 1], [940, 2.2, 0.8]], // the metal: [Hz, how much it rings, level]
  soft: 0.0007,                 // how long a firing pushes (s)
  air: 0.3, airHz: 1900,        // the breath with each firing, and how dark it is
  uneven: 0.2, jitter: 0.03,    // how much firings differ in size and in timing
  lope: 0.36,                   // every other firing is this much smaller
  low: 3600,                    // the top of its voice (Hz)
};

// A ringing band-pass: hz stays put while the firing rate moves.
class Body {
  constructor(hz, q, gain) {
    const w = TAU * hz / sampleRate, r = Math.exp(-w / (2 * q));
    this.a = 2 * r * Math.cos(w); this.b = -r * r; this.g = gain * (1 - r * r) / 2;
    this.x1 = this.x2 = this.y = this.z = 0;
  }
  run(x) {
    const y = (x - this.x2) * this.g + this.a * this.y + this.b * this.z;
    this.x2 = this.x1; this.x1 = x; this.z = this.y; this.y = y;
    return y;
  }
}
class Low {
  constructor(hz) { this.set(hz); this.y = 0; }
  set(hz) { this.k = 1 - Math.exp(-TAU * hz / sampleRate); }
  run(x) { return (this.y += this.k * (x - this.y)); }
}

class KartEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rate', defaultValue: 27, minValue: 1, maxValue: 400, automationRate: 'k-rate' },
      { name: 'load', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'on', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }

  constructor() {
    super();
    const v = KART, soft = 1 / (TAU * v.soft);
    this.bodies = v.bodies.map((b) => new Body(...b));
    this.out = new Low(v.low); this.push = new Low(soft); this.push2 = new Low(soft);
    this.airLow = new Low(v.airHz); this.airLow2 = new Low(v.airHz); this.airSlow = new Low(160);
    this.airEnv = 0; this.phase = 0; this.next = 1; this.n = 0;
    this.rate = 27; this.load = 0; this.on = 0;
  }

  process(_in, outs, P) {
    const y = outs[0][0], v = KART, k = 1 - Math.exp(-1 / (0.03 * sampleRate));
    this.out.set(v.low * (0.55 + 0.45 * this.load)); // coasting is darker as well as quieter
    for (let i = 0; i < y.length; i++) {
      this.rate += (P.rate[0] - this.rate) * k; this.load += (P.load[0] - this.load) * k; this.on += (P.on[0] - this.on) * k;
      this.phase += this.rate / sampleRate;
      const pull = 0.6 + 0.4 * this.load;
      let kick = 0;
      if (this.phase >= this.next) { // a firing
        this.phase -= this.next; this.n++;
        this.next = 1 + (Math.random() * 2 - 1) * v.jitter;
        const hit = 1 + (Math.random() * 2 - 1) * v.uneven - (this.n % 2 ? v.lope : 0);
        // the same size whatever the sample rate, and gentler as firings crowd together, so speed is not loudness
        kick = hit * pull * (sampleRate / 100) * Math.sqrt(20 / (12 + this.rate));
        this.airEnv = hit;
      }
      this.airEnv *= 1 - Math.min(0.5, (this.rate * 1.6 + 14) / sampleRate);
      let air = this.airLow2.run(this.airLow.run(Math.random() * 2 - 1)); air -= this.airSlow.run(air);
      const push = this.push2.run(this.push.run(kick));
      let s = air * this.airEnv * v.air * pull;
      for (const b of this.bodies) s += b.run(push);
      y[i] = Math.tanh(this.out.run(s)) * this.on; // tanh only rounds off a rare big thump
    }
    for (let c = 1; c < outs[0].length; c++) outs[0][c].set(y);
    return true;
  }
}
registerProcessor('kart3d-engine', KartEngine);
