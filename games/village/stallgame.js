// Pebble Isle - mucking out the stable (phase 4), on screen. The rules are horsesim.js (care makes the piles when the
// hay is given, shovel, spreadStraw); the props are stableprops.js (muckPile, barrow, strawBed); the places are
// islands/stable.js. game.js hands this module what it needs (makeStall(ctx)) and calls placed / act / active / icon /
// step, as it does the house's. The save changes at the press; everything here is the show.
//   A pile: Action shovels it; the pile hops into the wheelbarrow, whose load grows.
//   The barrow, with every pile in: Action spreads fresh straw over the bed at the stable door (a sparkle, the care).
import * as THREE from '../../vendor/three.module.js';
import { shovel, spreadStraw } from './horsesim.js';
import { setBarrowLoad } from './stableprops.js';
import { CARE_ICONS } from './careui.js';

export const STALL_PLAY = {
  hopMs: 520, hopArc: 1.6, hopShrink: 0.35,      // a shovelled pile hops into the barrow: how long, how high, how small it lands
  spreadMs: 900, fluff: 0.22, burstMs: 800, burstR: 1.6, burstRise: 1.2,   // fresh straw: the bed puffs up this much, and a ring of sparkles
};
const SP = STALL_PLAY;

export function makeStall(ctx) {
  const { sfx } = ctx;
  const S = () => ctx.state;
  const propsOf = (kind) => ctx.props().filter((q) => q.p.kind === kind);
  const hops = [];                     // { q, from, to, t }
  let spread = -1, burstT = -1;
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);

  // The piles still to shovel show; the barrow carries what has gone in.
  function sync() {
    const st = S().horse.stall, n = ctx.isl.T.HORSE.MUCK_PILES;
    for (const q of propsOf('muckPile')) if (!hops.some((h) => h.q === q)) { q.pivot.visible = st.dirty && st.piles.includes(q.p.pile); q.pivot.position.set(q.p.x, ctx.groundY(q.p.x, q.p.z), q.p.z); q.owned.scale.setScalar(1); }
    for (const q of propsOf('barrow')) setBarrowLoad(q.owned, st.dirty ? (n - st.piles.length) / n : 0);
  }
  function placed() { hops.length = 0; spread = -1; burstT = -1; burst.visible = false; sync(); }

  function act(t) {
    if (t.act === 'muck') {
      const r = shovel(S(), t.q.p.pile);
      if (!r.ok) { sfx.no(); return true; }
      ctx.faceThing(t); ctx.persist();
      const barrow = propsOf('barrow')[0];
      hops.push({ q: t.q, from: t.q.pivot.position.clone(), to: new THREE.Vector3(barrow.p.x, ctx.groundY(barrow.p.x, barrow.p.z) + 0.7, barrow.p.z), t: 0 });
      sfx.rustle();
      return true;
    }
    if (t.act === 'barrow') {
      const r = spreadStraw(S(), ctx.isl.T);
      if (!r.ok) { sfx.no(); return true; }
      ctx.faceThing(t); ctx.persist(); sync();
      spread = 0; burstT = 0;
      const bed = propsOf('strawBed')[0];
      burst.position.set(bed.p.x, ctx.groundY(bed.p.x, bed.p.z) + 0.3, bed.p.z);
      sfx.rustle(); sfx.heart();
      ctx.cared('muck', r, ctx.toScreen(bed.p.x, ctx.groundY(bed.p.x, bed.p.z) + 1, bed.p.z));
      return true;
    }
    return false;
  }
  // A pile is a target while it is still there; the barrow once every pile is in it.
  function active(t) {
    const st = S().horse.stall;
    if (t.act === 'muck') return st.dirty && st.piles.includes(t.q.p.pile);
    if (t.act === 'barrow') return st.dirty && st.piles.length === 0;
    return true;
  }
  function icon(t) { return t.act === 'muck' ? CARE_ICONS.fork : t.act === 'barrow' ? CARE_ICONS.straw : ''; }

  function step(dt, dtMs) {
    for (let i = hops.length - 1; i >= 0; i--) {
      const h = hops[i], k = Math.min(1, (h.t += dtMs) / SP.hopMs);
      h.q.pivot.position.lerpVectors(h.from, h.to, k); h.q.pivot.position.y += Math.sin(Math.PI * k) * SP.hopArc;
      h.q.owned.scale.setScalar(1 - (1 - SP.hopShrink) * k);
      if (k >= 1) { hops.splice(i, 1); sync(); }
    }
    if (spread >= 0) {
      const k = Math.min(1, (spread += dtMs) / SP.spreadMs), bed = propsOf('strawBed')[0];
      if (bed) bed.owned.scale.set(1, 1 + SP.fluff * 10 * Math.sin(Math.PI * k), 1);
      if (k >= 1) spread = -1;
    }
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / SP.burstMs);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * SP.burstR * k, k * SP.burstRise, Math.sin(a) * SP.burstR * k * 0.6); m.scale.setScalar(Math.max(0.001, 1.6 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
  }
  function unload() { hops.length = 0; spread = -1; burstT = -1; burst.visible = false; }

  return {
    placed, act, active, icon, step, unload, sync,
    get test() { return { hopping: hops.length, spreading: spread >= 0, shown: propsOf('muckPile').filter((q) => q.pivot.visible).map((q) => q.p.pile).sort() }; },   // shown: the piles drawn
  };
}
