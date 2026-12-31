// kart3d: every sound drawn in code with Web Audio. Copied from games/kart/audio.js (not imported, so Block Kart can be
// retired without touching this game), trimmed to the sounds kart3d plays and given the new ones its events need
// (sounds.js SOUND_FOR names them). Nothing plays until unlock() runs from a key, pad or pointer press, and nothing
// errors before it. The engine is the Go-kart voice (engine.js); where the browser cannot run it, the old hum plays. Its
// last state is kept in `hum`, the page's read-back: pitch (firings a second, or the hum's Hz), gain, gear, view, voice.
import { createEngine } from './engine.js';

// The sounds play() can name (each a method below).
export const SOUNDS = ['ping', 'boost', 'whoosh', 'hop', 'land', 'bonk', 'gate', 'jackpot', 'pop', 'fanfare', 'beep', 'beepGo', 'zoom', 'bump', 'wall', 'roll', 'skid', 'sparkBlue', 'sparkOrange', 'uhoh', 'swoosh', 'magpie'];

export class GameAudio {
  constructor() {
    this.ctx = null; this.master = null; this.muted = false; this.level = 1; this.eng = null; this.noiseBuf = null;
    this.hum = { pitch: 0, gain: 0, gear: 0, view: 'far', voice: null };
  }

  // How loud everything here is: nothing when muted, else the usual level turned down by the arcade's Sound Effects slider
  // (`level`, 0 to 1, set by game.js as the page opens).
  loud() { return this.muted ? 0 : 0.7 * this.level; }

  // Call from a user gesture (the first key press, pad press or tap).
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.loud();
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    createEngine(this.ctx, this.master).then((e) => { this.eng = e; this.hum.voice = 'kart'; }, () => { this.eng = this.oldHum(); this.hum.voice = 'hum'; });
  }

  // The hum from before the Go-kart voice, for a browser with no AudioWorklet: it follows the kart's speed.
  oldHum() {
    const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60;
    const o2 = this.ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 30;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = this.ctx.createGain(); g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.master);
    o.start(); o2.start();
    return { set: (on, s) => {
      const pitch = 55 + s.speed * 3.6 + (s.boost ? 25 : 0), t = this.ctx.currentTime;
      o.frequency.setTargetAtTime(pitch, t, 0.08); o2.frequency.setTargetAtTime(pitch * 0.5, t, 0.08);
      g.gain.setTargetAtTime(on ? 0.05 + Math.min(0.04, s.speed * 0.0012) : 0, t, 0.12);
      return { gear: 0, rate: pitch };
    } };
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(this.loud(), this.ctx.currentTime, 0.03);
  }

  // The engine, every frame (engine.js set() says what s holds); `on` false (and no audio yet, or muted) silences it.
  engine(on, s) {
    const live = !!(on && this.eng && !this.muted), now = this.eng ? this.eng.set(live, s) : { gear: 0, rate: 0 };
    this.hum = { pitch: now.rate, gain: live ? 1 : 0, gear: now.gear, view: s.view, voice: this.hum.voice };
  }

  // One named sound. Returns true when it played (audio started, not muted, a sound of that name).
  play(name) {
    if (!this.ctx || this.muted || !SOUNDS.includes(name)) return false;
    this[name]();
    return true;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noise(dur, f0, f1, vol = 0.25, q = 1.2) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const b = this.ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + dur + 0.05);
  }

  // From Block Kart
  ping() { this.tone(988, 0.12, 'sine', 0.18); this.tone(1480, 0.2, 'sine', 0.16, 0.07); }
  boost() { this.noise(0.7, 400, 3000, 0.3); this.tone(220, 0.5, 'sawtooth', 0.07, 0, 660); }
  whoosh() { this.noise(0.9, 2400, 250, 0.3, 0.8); this.tone(500, 0.8, 'triangle', 0.06, 0, 120); }
  hop() { this.tone(300, 0.18, 'triangle', 0.12, 0, 600); }
  land() { this.tone(120, 0.12, 'triangle', 0.14, 0, 70); }
  bonk() { this.tone(180, 0.25, 'square', 0.12, 0, 70); this.tone(90, 0.3, 'triangle', 0.15); }
  gate() { this.tone(660, 0.1, 'sine', 0.12); this.tone(880, 0.15, 'sine', 0.12, 0.08); }
  jackpot() { [660, 880, 1109, 1319, 1760].forEach((f, i) => this.tone(f, i === 4 ? 0.42 : 0.16, 'sine', 0.13, i * 0.07)); } // a big coin; a new best
  pop() { this.tone(820, 0.09, 'sine', 0.2, 0, 1900); this.noise(0.14, 3200, 7000, 0.13); }
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.15, i * 0.14)); }
  beep() { this.tone(440, 0.22, 'square', 0.12); }                                             // K3b: the countdown's 3, 2, 1
  beepGo() { this.tone(880, 0.55, 'square', 0.12); }                                           // and its Go
  zoom() { this.noise(0.55, 500, 4800, 0.3); this.tone(170, 0.5, 'sawtooth', 0.08, 0.02, 950); } // a rocket start (Block Kart's zoom power-up)
  // New for kart3d
  bump() { this.tone(110, 0.14, 'triangle', 0.2, 0, 60); this.noise(0.12, 600, 200, 0.18); }     // a soft thud
  wall() { this.tone(80, 0.18, 'square', 0.1, 0, 45); this.noise(0.16, 900, 250, 0.22); }         // a duller knock
  roll() { this.tone(260, 0.22, 'triangle', 0.14, 0, 520); this.noise(0.25, 800, 1800, 0.1); }   // a ball rolled off
  skid() { this.tone(340, 0.14, 'triangle', 0.1, 0, 560); this.noise(0.3, 2600, 1400, 0.08, 2); } // the slide's hop
  sparkBlue() { this.tone(1320, 0.12, 'sine', 0.1); this.tone(1760, 0.14, 'sine', 0.08, 0.06); }
  sparkOrange() { this.tone(1760, 0.12, 'sine', 0.1); this.tone(2350, 0.16, 'sine', 0.08, 0.06); }
  uhoh() { this.tone(520, 0.16, 'triangle', 0.14); this.tone(390, 0.26, 'triangle', 0.14, 0.16); } // facing the wrong way
  // The magpie's carol: a warble of falling and rising pairs, two voices a little apart.
  magpie() { [[1150, 760], [820, 1240], [1320, 900], [980, 1420], [1240, 700]].forEach(([a, b], i) => { this.tone(a, 0.13, 'triangle', 0.13, i * 0.12, b); this.tone(a * 1.26, 0.12, 'sine', 0.07, i * 0.12 + 0.03, b * 1.26); }); }
  swoosh() { this.noise(0.4, 1500, 4200, 0.2, 0.7); this.tone(620, 0.3, 'sine', 0.05, 0.05, 980); } // K3b: out of a wake (not the reset's whoosh)
}
