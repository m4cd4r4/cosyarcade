// Pebble Isle - the stall board and the yard's bunting (phase 4), on screen. The rules are ridesim.js (buntingOpen,
// chooseBunting; finishRide gives the rosettes); the props are stableprops.js (buildStallBoard, setBoardRosettes,
// buildBunting); the places are islands/stable.js (the board on the yard's east rim, the bunting along the fence and
// across the stable's front). game.js hands this module what it needs (makeBoard(ctx)) and calls placed / act / active /
// icon / step, as it does the stall's. The save changes at the choice; everything here is the show.
//   The board: every rosette won hangs on it (up to TUNING.HORSE.ROSETTES_SHOWN); a new one sparkles as it goes up.
//   Action at the board: once ROSETTES_PER_BUNTING rosettes are won, a row of bunting colours (those not open yet are
//   dim); the yard wears each as the choice moves along, and the one chosen stays up. It can be changed any time.
//   Before that the bubble over the board shows the rosettes it opens at, filled for each won, and the cat shakes its head.
import { BUNTING } from './sim.js';
import { buntingOpen, chooseBunting } from './ridesim.js';
import { buildBunting, setBoardRosettes, STABLE_VIS } from './stableprops.js';
import { makePicker } from './picker.js';

export const BOARD_PLAY = { burstMs: 900, burstR: 1.3, burstRise: 1.1, burstY: 2.0 };   // a rosette going up on the board: a ring of sparkles
const BP = BOARD_PLAY;

const INK = '#1b2a49';
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
// A rosette as a picture (svg, no words): blue petals round a gold middle, two tails. on = false: a grey one (not won yet).
export function rosetteIcon(on = true, px = 60) {
  const R = STABLE_VIS.rosette, a = on ? hex(R.ribbon[0]) : '#d5d9e2', b = on ? hex(R.ribbon[1]) : '#b9bfcc', c = on ? hex(R.centre) : '#eef0f4';
  const petals = Array.from({ length: 12 }, (_, i) => {
    const t = i / 12 * Math.PI * 2;
    return `<circle cx="${(32 + Math.cos(t) * 15).toFixed(1)}" cy="${(26 + Math.sin(t) * 15).toFixed(1)}" r="7" fill="${i % 2 ? b : a}" stroke="${INK}" stroke-width="2"/>`;
  }).join('');
  return `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true">
    <path d="M24 34 L16 60 L23 56 L27 61 L31 36 Z M40 34 L48 60 L41 56 L37 61 L33 36 Z" fill="${a}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    ${petals}<circle cx="32" cy="26" r="11" fill="${c}" stroke="${INK}" stroke-width="2.5"/></svg>`;
}
// Bunting as a picture: a sagging string with five flags in that colour's turns.
export function buntingIcon(id, px = 56) {
  const cols = (STABLE_VIS.bunting[id] || STABLE_VIS.bunting.red).map(hex);
  const flags = [8, 20, 32, 44, 56].map((x, i) => {
    const y = 12 + 14 * (1 - Math.pow((x - 32) / 28, 2));        // on the string's curve
    return `<path d="M${x - 5.5} ${y.toFixed(1)} L${x + 5.5} ${y.toFixed(1)} L${x} ${(y + 16).toFixed(1)} Z" fill="${cols[i % cols.length]}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  }).join('');
  return `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true">
    <path d="M2 10 Q32 38 62 10" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>${flags}</svg>`;
}

export function makeBoard(ctx) {
  const { sfx } = ctx;
  const S = () => ctx.state;
  const propsOf = (kind) => ctx.props().filter((q) => q.p.kind === kind);
  const shownN = () => Math.min(S().horse.rosettes, ctx.isl.T.HORSE.ROSETTES_SHOWN);
  let worn = null;                     // the bunting colour drawn now (the save's, or the one tried on in the row)
  let hung = -1;                       // the rosettes on the board now (-1: not placed yet)
  let burstT = -1;
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);

  // Draw the bunting in colour id (null: none), rebuilt only when it changes.
  function wear(id) {
    for (const q of propsOf('bunting')) {
      if (worn === id && q.owned.children.length === (id ? 1 : 0)) continue;
      for (const c of [...q.owned.children]) { q.owned.remove(c); c.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } }); }
      if (id) q.owned.add(buildBunting(q.p, id));
    }
    worn = id;
  }
  // The board shows the rosettes won (up to ROSETTES_SHOWN), the yard the bunting chosen.
  function sync() {
    for (const q of propsOf('stallBoard')) setBoardRosettes(q.owned, shownN());
    hung = shownN();
    if (!picker.isOpen) wear(S().horse.bunting);
  }
  function placed() { worn = undefined; burstT = -1; burst.visible = false; sync(); }

  const picker = makePicker({
    className: 'seeds buntings', itemClass: 'seed bunting', dataKey: 'bunting', label: 'Bunting', anchor: ctx.anchor, gap: ctx.gap, onInput: ctx.unlock,
    items: BUNTING.map((id) => ({ id, tint: hex(STABLE_VIS.bunting[id][0]), html: buntingIcon(id) })),
    onMove: (i) => tryOn(i),
    onChoose: (i) => {
      if (!chooseBunting(S(), BUNTING[i], ctx.isl.T)) { sfx.no(); open(i); return; }   // a dim colour (not open yet): the row stays
      ctx.persist(); wear(BUNTING[i]); sfx.heart();
      const b = propsOf('stallBoard')[0];
      if (b) { burst.position.set(0, ctx.groundY(0, -7) + 2.6, -6.6); burstT = 0; }      // sparkles over the stable's front, where the new bunting hangs
    },
    onClose: () => wear(S().horse.bunting),
  });
  function tryOn(i) {
    const id = BUNTING[i];
    if (buntingOpen(S(), ctx.isl.T).includes(id)) { sfx.heart(); wear(id); } else wear(S().horse.bunting);
  }
  function open(at) {
    ctx.halt();
    const ok = buntingOpen(S(), ctx.isl.T);
    picker.els.forEach((b, i) => b.classList.toggle('dim', !ok.includes(BUNTING[i])));
    picker.open(at);
    tryOn(at);
  }

  function act(t) {
    if (t.act !== 'board') return false;
    ctx.faceThing(t);
    const ok = buntingOpen(S(), ctx.isl.T), per = ctx.isl.T.HORSE.ROSETTES_PER_BUNTING;
    if (!ok.length) {                  // no bunting yet: the rosettes it opens at
      ctx.refuse(t, Math.min(S().horse.rosettes, per), per, { html: true, full: rosetteIcon(true, 34), empty: rosetteIcon(false, 34) }, 'rosettes');
      return true;
    }
    sfx.pop();
    open(Math.max(0, BUNTING.indexOf(S().horse.bunting)));
    return true;
  }
  // The board is a target once the horse is met, with nothing in the paw (as the saddle stand is).
  function active(t) { return t.act !== 'board' || (!!S().horse.coat && !ctx.holding()); }
  function icon(t) { return t.act === 'board' ? buntingIcon(S().horse.bunting || BUNTING[0]) : ''; }

  function step(dt, dtMs) {
    if (hung >= 0 && shownN() > hung) {            // a rosette won (the ride's end): it goes up on the board with a sparkle
      sync();
      const b = propsOf('stallBoard')[0];
      if (b) { burst.position.set(b.p.x, ctx.groundY(b.p.x, b.p.z) + BP.burstY, b.p.z); burstT = 0; sfx.heart(); }
    }
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / BP.burstMs);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * BP.burstR * k, k * BP.burstRise, Math.sin(a) * BP.burstR * k * 0.4); m.scale.setScalar(Math.max(0.001, 1.6 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
  }
  function unload() { picker.close(); burstT = -1; burst.visible = false; hung = -1; worn = undefined; }

  return {
    placed, act, active, icon, step, unload, sync, picker,
    get test() {
      const b = propsOf('stallBoard')[0], u = propsOf('bunting')[0];
      return {
        open: picker.isOpen, idx: picker.idx, dim: picker.els.map((e) => e.classList.contains('dim')), colours: buntingOpen(S(), ctx.isl.T),
        hung: b ? b.owned.userData.shown : null, worn: worn ?? null, drawn: !!(u && u.owned.children.length), sparkling: burstT >= 0,
      };
    },
  };
}
