// Block Kart's sounds, played by the page's one engine (shared/sound/) from the bank in sounds.js. GameAudio keeps its
// method names, because the home shell's panel moment calls them too. Mute and pause need no code here: the engine
// starts no node while muted, and pause turns the game bus down (so the engine hum goes quiet on pause).
import * as sound from '../../shared/sound/index.js';
import { bank } from './sounds.js';

// At import: the engine registers the cues now and fetches the takes on the first tap. The base resolves against this
// module, not the page, because the home page imports it from another folder.
sound.useBank({ ...bank, base: new URL(bank.base, import.meta.url).href });

const BEEP_RATE = 1.7;
const MUSIC_BASE = new URL(bank.music.base, import.meta.url).href;

export class GameAudio {
  constructor() { this.hum = null; }

  // Call from a user gesture (first tap / key press). A sound asked for in the same tap waits for its takes in the
  // engine (the first-tap hold), so the home panel's kart moment is heard.
  unlock() { sound.unlock(); }

  play(id, opts) { sound.play(id, opts); }

  setMuted(m) { sound.setMuted(m); }

  // The racing playlist (sounds.js bank.music): on in the menu and the race, off at the finish. Asked for before the
  // first tap, it waits for it in the engine. Only the game page calls this, never the home panel.
  music(on) {
    if (!on) { sound.music.stop(); return; }
    const p = bank.music.places.kart;
    sound.music.play('kart', p.files, { base: MUSIC_BASE, formats: bank.music.formats, mode: p.mode });
  }

  // Every frame: the hum's pitch follows speed, and it is silent when not racing.
  engine(on, speed, boost) {
    if (!this.hum) this.hum = sound.loop('kart.engine', { gain: 0 }); // made on first use, so a page that never races never hums
    const f = 55 + speed * 3.6 + (boost ? 25 : 0);
    this.hum.set({ rate: Math.max(0.2, f / 55), gain: on ? Math.max(0, 0.2 + Math.min(0.16, speed * 0.0048)) : 0 });
  }

  // Every frame in the race: the ears sit at the camera, so a rival's coin comes from where it is.
  ears(pos, facing) { sound.listener(pos, facing); }

  ping(at) { if (at) this.play('kart.coin.far', { at }); else this.play('kart.coin'); }
  boost() { this.play('kart.boost'); }
  whoosh() { this.play('kart.whoosh'); }
  // start lights: the same plain beep, about 440 Hz for 3, 2, 1 and an octave up for Go (tone1.ogg sits at ~258 Hz)
  beep(go) { this.play(go ? 'kart.go' : 'kart.count', { rate: go ? BEEP_RATE * 2 : BEEP_RATE }); }
  hop() { this.play('kart.hop'); }
  land() { this.play('kart.land'); }
  bonk() { this.play('kart.bonk'); }
  gate() { this.play('kart.gate'); }
  // power-up bubbles (wave K1): a soap-bubble pop, then one short sound per power-up
  pop() { this.play('kart.pop'); }
  powerup(name) { const f = this['pu_' + name]; if (f) f.call(this); }
  pu_spring() { this.play('kart.pu.spring'); }
  pu_shield() { this.play('kart.pu.shield'); }
  pu_zoom() { this.play('kart.pu.zoom'); }
  pu_magnet() { this.play('kart.pu.magnet'); }
  pu_puddle() { this.play('kart.pu.puddle'); }
  splash() { this.play('kart.splash'); }
  fanfare() { this.play('kart.fanfare'); }
}
