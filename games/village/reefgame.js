// Pebble Isle - the reef in play (rules reefsim.js, shapes reefprops.js; docs/village/PROJECT-PLAN.md "The reef that becomes an island").
// game.js hands this module what it needs (makeReef(ctx)), as it does the presents'.
//   The row: a present has been opened, its card has gone and the cat stands still: two or three corals come up over the hand button, one
//     for each job of that board. Pictures only: photos of the corals themselves. Leaving the row takes the first one, so nothing is lost;
//     the board or the book opened over it puts it off till that has closed.
//   The piece: held up over the cat, then it flies to the nearest boat. It is saved at the press, before any of that shows.
//   The boats: what waits for the next crossing stands at the prow of every boat, as the paint and the paper sail are on every boat.
import * as THREE from '../../vendor/three.module.js';
import { disposeOwned } from '../../shared/toon.js';
import { makePicker } from './picker.js';
import { photoOf } from './looks/photo.js';
import { due, choices, choose, dropAll, risen, stage } from './reefsim.js';
import { buildCoral, CORAL_VIS } from './reefprops.js';
import { DOCK_VIS } from './dock.js';

export const REEF_PLAY = {
  slots: 3, quietMs: 700, graceMs: 450,           // the most corals in a row; how long all is quiet before it comes up; presses this soon after are not meant for it
  held: { popMs: 320, ms: 1150, over: 0.35, size: 0.95, sway: 0.5, spin: 5 },   // it sways facing the child (a flat one edge-on is a line), and spins as it flies
  fly: { ms: 950, arc: 4.2 },
  prow: { spots: [[0, -1.5, 0.46], [-0.52, -0.75, 0.36], [0.52, -0.75, 0.36]], y: DOCK_VIS.boat.h + 0.08, popMs: 420 },   // [x, z, size] in the boat: the newest piece at the tip, clear of the sail
  burst: { n: 8, ms: 760, r: 1.3, rise: 1.1 },
};
const P = REEF_PLAY, hex = (c) => '#' + c.toString(16).padStart(6, '0');

// A coral's picture: on its button in the row, and on the hand while it is in the paw.
export const coralPhoto = (p) => photoOf(['coral', p.s, p.m, p.c].join('-'), () => ({ model: buildCoral(p), yaw: 0.3, pitch: 0.24 }));

export function makeReef(ctx) {
  const { sfx } = ctx, S = () => ctx.state, boats = () => ctx.props().filter((q) => q.p.kind === 'dock' && q.owned && q.owned.userData.boat).map((q) => q.owned.userData.boat);
  const burst = ctx.sparkleGroup(P.burst.n); burst.visible = false; ctx.scene.add(burst);
  let quiet = 0, burstT = -1, fly = null;

  // ---------------------------------------------------------------- the boats
  function load(boat) { // what this boat should carry; one already carrying it is left alone
    const own = S().reef.boat.slice(-P.prow.spots.length).reverse(), key = own.map((p) => p.s + p.m + p.c).join(), had = boat.userData.corals;
    if (had && had.userData.key === key) { had.visible = true; return; }
    if (had) { had.removeFromParent(); disposeOwned(had); boat.userData.corals = null; }
    if (!own.length) return;
    const g = new THREE.Group(); g.userData.key = key;
    own.forEach((p, i) => { const m = buildCoral(p), [x, z, s] = P.prow.spots[i]; m.position.set(x, P.prow.y, z); m.rotation.y = -Math.PI / 2; m.scale.setScalar(s); g.add(m); });   // turned to the viewer when the boat lies at its dock
    boat.add(g); boat.userData.corals = g;
  }
  const placed = () => { if (!fly) boats().forEach(load); };

  // ---------------------------------------------------------------- the row
  const picker = makePicker({
    className: 'seeds corals', itemClass: 'seed', dataKey: 'coral', label: 'Coral', anchor: ctx.anchor, gap: ctx.gap, grace: P.graceMs, onInput: ctx.onInput, onMove: () => sfx.heart(),
    items: Array.from({ length: P.slots }, (_, i) => ({ id: i, pic: '' })), onChoose: (i) => pick(i), onClose: (put) => { if (!put) pick(0); },
  });
  function openRow() {
    const row = choices(S(), ctx.child());
    picker.els.forEach((b, i) => {
      const p = row[i]; b.hidden = !p; if (!p) return;
      b.querySelector('.pic').innerHTML = coralPhoto(p); b.dataset.shape = p.s + '-' + p.m; b.style.setProperty('--tint', hex(CORAL_VIS.tints[p.c]));
    });
    ctx.halt(); picker.open(0); sfx.pop();
  }
  function pick(i) {
    const p = choose(S(), i, ctx.child()); if (!p) return;
    ctx.persist(); land();
    const m = buildCoral(p); m.scale.setScalar(0.001); ctx.scene.add(m);
    fly = { m, t: 0, from: null, to: null, boat: null }; ctx.showOff(); sfx.heart();
  }

  // ---------------------------------------------------------------- over the cat, then away to the boat
  function nearest() {
    let best = null, d = Infinity; const v = new THREE.Vector3();
    for (const b of boats()) { b.updateWorldMatrix(true, false); b.localToWorld(v.set(P.prow.spots[0][0], P.prow.y, P.prow.spots[0][1])); const e = Math.hypot(v.x - ctx.walker.x, v.z - ctx.walker.z); if (e < d) { d = e; best = { boat: b, at: v.clone() }; } }
    return best;
  }
  function land() { // the piece is aboard, whatever still flew
    if (!fly) return;
    fly.m.removeFromParent(); disposeOwned(fly.m); fly = null; boats().forEach(load);
  }
  function stepFly(dtMs) {
    const f = fly, H = P.held; f.t += dtMs;
    if (f.t < H.ms) {
      const k = Math.min(1, f.t / H.popMs), s = k < 1 ? 1 - (1 - k) ** 3 : 1; f.m.scale.setScalar(Math.max(0.001, H.size * s * (1 + 0.18 * Math.sin(Math.PI * k))));
      f.m.rotation.y = Math.sin((f.t / H.ms) * Math.PI * 2) * H.sway; f.m.position.set(ctx.walker.x, ctx.catHead() + H.over, ctx.walker.z); return;
    }
    if (!f.to) { const n = nearest(); if (!n) { land(); return; } f.from = f.m.position.clone(); f.to = n.at; f.boat = n.boat; sfx.swish(); }
    f.m.rotation.y += (dtMs / 1000) * H.spin;
    const k = Math.min(1, (f.t - H.ms) / P.fly.ms), e = k * k * (3 - 2 * k);
    f.m.position.lerpVectors(f.from, f.to, e); f.m.position.y += Math.sin(Math.PI * k) * P.fly.arc; f.m.scale.setScalar(H.size + (P.prow.spots[0][2] - H.size) * e);
    if (k < 1) return;
    const { boat, to } = f; land(); boat.userData.corals.userData.pop = 0; burst.position.copy(to); burstT = 0; sfx.bubble();
  }

  // A crossing passes over the reef: what is aboard goes down on it, saved at once. Gives the sea's window (looks/seawindow.js) what to show:
  // the pieces, how many of them are new, and how high the reef stood and stands now; null once the reef is an island.
  function cross() {
    if (risen(S())) return null;
    const was = stage(S()), down = dropAll(S()).length;
    if (down) { ctx.persist(); placed(); }
    return { pieces: S().reef.pieces, down, was, now: stage(S()) };
  }

  function step(dtMs) {
    if (fly) stepFly(dtMs);
    quiet = ctx.isl.id === 'home' && !fly && due(S()) && !ctx.busy() ? quiet + dtMs : 0;
    if (quiet >= P.quietMs) { quiet = 0; openRow(); }
    for (const b of boats()) {
      const g = b.userData.corals; if (!g || !(g.userData.pop >= 0)) continue;
      const k = Math.min(1, (g.userData.pop += dtMs) / P.prow.popMs); g.children[0].scale.setScalar(P.prow.spots[0][2] * (1 + 0.35 * Math.sin(Math.PI * k) * (1 - k * 0.5))); if (k >= 1) g.userData.pop = -1;
    }
    if (burstT >= 0) {
      const B = P.burst, k = Math.min(1, (burstT += dtMs) / B.ms); burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / B.n) * Math.PI * 2; m.position.set(Math.cos(a) * B.r * k, k * B.rise, Math.sin(a) * B.r * k); m.scale.setScalar(Math.max(0.001, 1.4 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
  }
  function unload() { picker.close(true); if (fly) { fly.m.removeFromParent(); disposeOwned(fly.m); fly = null; } quiet = 0; burstT = -1; burst.visible = false; }
  return {
    picker, placed, unload, step, dressBoat: load, cross, plop: () => sfx.splash(), landed: () => sfx.bubble(),
    get test() {
      const R = S().reef;
      return { wait: R.wait.length, boat: R.boat.map((p) => ({ ...p })), down: R.pieces.length, flying: !!fly, aboard: boats().map((b) => (b.userData.corals ? b.userData.corals.children.length : 0)),
        picker: { open: picker.isOpen, idx: picker.idx, shown: picker.els.filter((b) => !b.hidden).map((b) => b.dataset.shape), pics: picker.els.filter((b) => !b.hidden && b.querySelector('img')).length } };
    },
  };
}
