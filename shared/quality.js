// Auto graphics quality for the 3D games: pure logic, no three.js and no DOM, so node --test can prove it.
// It measures frames and never reads the machine's specs (the browser blurs those on purpose). A game gives it an
// ordered list of level names, best picture first, and one frame time per frame; it answers with the level to draw.
//
// Rules: start high, watch for missed frames, step down in the order that shows least, never
// step up during play, remember the settled level on the device, and try one level higher once per load.

export const TUNING = {
  calibrate: 30,  // frames timed with nothing drawn, to measure the screen's refresh (59 on the laptop, not 60)
  quantile: 0.25, // the refresh is this quantile of those frame times: page start-up makes a few of them long
  missed: 1.7,    // a frame longer than this many refreshes missed one (a miss is 2; a laptop on battery runs its screen at 1.46)
  windowS: 3,     // it looks at this many seconds of frames
  maxMissed: 3,   // this many missed frames inside the window: step down a level
  maxTried: 1,    // and this many while trying one level higher
  pauseS: 1,      // a frame longer than this is a pause (a hidden tab), and what came before it is forgotten
  holdS: 5,       // a level that has held this long with frames counting is remembered
  maxFails: 4,    // the wait before trying a step up again stops doubling here (15 loads)
  settleS: 2,     // after the start and after every step, frames do not count for this long (new shaders, a new shadow map)
};

export class Quality {
  // levels: names, best picture first. start: the level a first load draws at. saved: what save() was last given on
  // this device, or null. save(memory): called when there is something new to remember.
  constructor({ levels, start, saved = null, save = () => {}, tuning = TUNING }) {
    this.levels = levels; this.T = tuning; this.save = save;
    const known = saved && levels.indexOf(saved.level);
    const has = !!saved && known >= 0;
    // fails: how many loads have had to step down. skip: how many loads still to sit out before trying a step up.
    this.fails = has ? Math.max(0, saved.fails | 0) : 0;
    this.skip = has ? Math.max(0, saved.skip | 0) : 0;
    this.index = has ? known : Math.max(0, levels.indexOf(start));
    this.unsaved = !has;  // remember this level once it has held
    this.trying = false;  // this load is trying one level higher: kept only if no frame is missed
    this.stepped = false; // this load has stepped down
    if (has && this.skip > 0) { this.skip--; this.remember(); }
    else if (has && known > 0) { this.index = known - 1; this.trying = this.unsaved = true; }
    this.refresh = 0;     // seconds per screen refresh, once measured
    this.sample = [];
    this.rest();
  }
  get level() { return this.levels[this.index]; }
  get calibrating() { return !this.refresh; }

  // Call once a frame with the frame's time in seconds. Returns the new level's name when it changes, else null.
  frame(dt) {
    if (!(dt > 0)) return null;
    if (this.calibrating) {
      this.sample.push(dt);
      if (this.sample.length >= this.T.calibrate) this.refresh = this.sample.sort((a, b) => a - b)[Math.floor(this.sample.length * this.T.quantile)];
      return null;
    }
    if (dt > this.T.pauseS) { this.rest(); return null; } // a hidden tab coming back, not a slow frame
    if (this.wait > 0) { this.wait -= dt; return null; }
    // the last windowS seconds of frames: [frame time, was it a missed refresh]
    const missed = dt > this.refresh * this.T.missed;
    this.recent.push([dt, missed]); this.span += dt; if (missed) this.misses++;
    while (this.span > this.T.windowS) { const [d, m] = this.recent.shift(); this.span -= d; if (m) this.misses--; }
    if (this.misses >= (this.trying ? this.T.maxTried : this.T.maxMissed) && this.index < this.levels.length - 1) return this.down();
    this.held += dt;
    if (this.unsaved && this.held >= this.T.holdS) { this.trying = false; this.remember(); }
    return null;
  }

  // forget the frames seen so far and sit out settleS
  rest() { this.recent = []; this.span = 0; this.misses = 0; this.held = 0; this.wait = this.T.settleS; }

  remember() { this.unsaved = false; this.save({ level: this.level, fails: this.fails, skip: this.skip }); }

  // One level down, for the rest of this load. The wait before the next step up doubles with each load that had to.
  down() {
    this.index++; this.trying = false;
    if (!this.stepped) { this.stepped = true; this.fails = Math.min(this.T.maxFails, this.fails + 1); }
    this.skip = 2 ** this.fails - 1;
    this.rest(); this.remember();
    return this.level;
  }
}

// The remembered value, per device. Storage may be missing, blocked or full: the page must work without it.
export function recall(storage, key) {
  try { const v = JSON.parse(storage.getItem(key)); return v && typeof v === 'object' ? v : null; } catch (_) { return null; }
}
export function keep(storage, key, memory) {
  try { storage.setItem(key, JSON.stringify(memory)); return true; } catch (_) { return false; }
}
