// Pebble Isle - on the reef once it is an island (rules reefsim.js, shapes reefprops.js, spots islands/reef.js; docs/village/PROJECT-PLAN.md
// "The reef that becomes an island"). game.js hands this module what it needs (makeReefIsle(ctx)), as it does the furniture's (decorgame.js).
//   On the beach: the corals that came with the boat, BEACH of them at a time. A press takes one into the paw.
//   In the paw: every free spot shows a ring, and a press there plants it. On a full island the rings are round the corals: the one there
//     makes way and stands in the shallows from then on. Sailing off with one in the paw leaves it on the beach.
//   Empty-pawed, at a planted coral: a press plays it, and its neighbours answer, each moving in its own way. A second press while it
//     still moves lifts it. The hand button shows which of the two it will be.
//   The Queen's bed, once her chapter is done: the cat curls up in it till any press or step.
// The save changes at the press; everything here is the show. Nothing here pays.
import * as THREE from '../../vendor/three.module.js';
import { disposeOwned } from '../../shared/toon.js';
import { REEF } from './islands/reef.js';
import { edgeR, TUNING } from './sim.js';
import { land, lift, plant, tune, risen, freeSpots, pieceAt, onBeach } from './reefsim.js';
import { buildCoral, coralBed, coralMove, CORAL_VIS } from './reefprops.js';
import { coralPhoto } from './reefgame.js';
import { buildSquareRing } from './decorprops.js';

export const ISLE_PLAY = {
  beach: REEF.beach,                                           // where the ones to plant wait, clear of every spot
  size: 1, paw: 0.5, r: 0.8, top: 1.8,                         // a coral's size, and in the paw; how wide it is to walk round; where the arrow hangs
  popMs: 520, popOver: 0.18,
  moveMs: 1500, graceMs: 320,                                  // how long a played coral moves (a press then lifts it); a press sooner than that is the same press twice
  ring: { size: 1.7, thing: 0.6, round: 1.15, pulse: 3, deep: 0.72, opacity: 0.8, breathe: 0.15 },   // in the coral's own colour, deeper: white would not show on the sand
  aside: { ms: 280, gap: 0.2, front: 0.7, turn: 0.95 },        // the cat steps back from what it plants, and out of the way of the camera
  sea: { out: 2.6, step: 1.5, y: -0.3, clear: 0.6, size: 0.85 },   // in the shallows: how far out, in three rows; clear: this much of the round is kept free either side of the dock
  white: { n: 8, tint: 0xf4efe4, size: 0.85 },                 // plain corals that hold places on an island opened early ("Open every level")
  burst: { n: 8, ms: 760, r: 1.3, rise: 1.1 },
  nap: { inMs: 520, outMs: 380, hop: 0.9, y: 0.1, z: 0.2, turn: 0.45, step: 2.7 },   // into the bed, how low the cat lies, and where it hops out
  icons: { play: '🎵', lift: '✋', nap: '💤' },
};
const P = ISLE_PLAY, GOLD = (Math.sqrt(5) - 1) / 2, TAU = Math.PI * 2;
const KINDS = [['buds', 'clay'], ['tower', 'wood'], ['bubbles', 'clay'], ['pair', 'felt'], ['wings', 'clay'], ['cups', 'clay'], ['arch', 'paper'], ['bubbles', 'paper']];
const spot = (id) => REEF.spots.find((q) => q.id === id);
// Where the i-th piece of the save stands in the shallows: always the same place, and never in front of the dock.
export function seaPlace(i, T) {
  const a = Math.PI / 2 + P.sea.clear + ((i * GOLD) % 1) * (TAU - 2 * P.sea.clear), r = edgeR(a, T) + P.sea.out + (i % 3) * P.sea.step;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r };
}

export function makeReefIsle(ctx) {
  const { sfx } = ctx, S = () => ctx.state, here = () => !!ctx.isl && ctx.isl.id === 'reef', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const burst = ctx.sparkleGroup(P.burst.n); burst.visible = false; ctx.scene.add(burst);
  let held = null, heldMesh = null, whites = new Map(), slots = [], shown = new Map(), rings = new Map(), sea = [], queue = [], clock = 0, burstT = -1, ringT = 0, aside = null, nap = null, bed = null;

  // ---------------------------------------------------------------- the island shows the save
  const things = () => ctx.isl.things, drop = (t) => { const i = things().indexOf(t); if (i >= 0) things().splice(i, 1); };
  const thingOf = (key, act, x, z, more) => ({ id: key, act, x, z, r: P.r, also: [], q: { p: { r: P.r, ring: P.ring.round }, top: P.top }, ...more });
  function stand(piece, x, z, { size = P.size, tint = null, y = ctx.groundY(x, z), pop = false, turn = 0 } = {}) {
    const m = bed.add(piece, tint); m.position.set(x, y, z); m.rotation.y = turn; m.scale.setScalar(pop ? 0.001 : size);
    return m;
  }
  function show(key, piece, x, z, act, more, o = {}) {
    const turn = Math.sin(x * 1.7 + z) * 0.5, size = o.size || P.size;
    shown.set(key, { piece, size, turn, m: stand(piece, x, z, { ...o, turn }), popT: o.pop ? 0 : -1, moveT: -1, thing: thingOf(act + '-' + key, act, x, z, { solid: true, ...more }) });
    things().push(shown.get(key).thing);
  }
  function hide(key) { const e = shown.get(key); if (!e) return; shown.delete(key); bed.remove(e.m); drop(e.thing); queue = queue.filter((n) => n.key !== key); }
  const beachKey = (i) => 'beach' + i;
  function fillBeach(pop) { // each waiting coral keeps its place; the next one takes a place that has come free
    const wait = onBeach(S()).filter((p) => p !== held);
    for (let i = 0; i < P.beach.length; i++) if (slots[i] && !wait.includes(slots[i])) { slots[i] = null; hide(beachKey(i)); }
    for (const p of wait) { if (slots.includes(p)) continue; const i = P.beach.findIndex((_, j) => !slots[j]); if (i < 0) break; slots[i] = p; }
    P.beach.forEach(([x, z], i) => { if (slots[i] && !shown.has(beachKey(i))) show(beachKey(i), slots[i], x, z, 'coralBeach', { slot: i }, { pop }); });
  }
  function showSea() {
    for (const m of sea) bed.remove(m);
    sea = S().reef.pieces.map((p, i) => [p, i]).filter(([p]) => p.at === 'sea').map(([p, i]) => { const { x, z } = seaPlace(i, ctx.isl.T); return stand(p, x, z, { y: P.sea.y, size: P.sea.size, turn: i }); });
  }
  // The rings: where the coral in the paw can go. Round a free spot, or round every coral once no spot is free.
  const open = (id) => !pieceAt(S(), id) || !freeSpots(S()).length;
  function syncRings() {
    for (const [id, e] of rings) { e.m.removeFromParent(); e.m.geometry.dispose(); e.m.material.dispose(); if (e.thing) drop(e.thing); rings.delete(id); }
    if (!held) return;
    for (const q of REEF.spots) {
      if (!open(q.id)) continue;
      const m = buildSquareRing(); m.material.color.set(CORAL_VIS.tints[held.c]).multiplyScalar(P.ring.deep); m.position.set(q.x, ctx.groundY(q.x, q.z) + 0.05, q.z); m.scale.setScalar(P.ring.size); ctx.isl.ground.add(m);
      const thing = shown.has(q.id) ? null : thingOf('spot-' + q.id, 'coral', q.x, q.z, { sp: q.id, r: P.ring.thing, q: { p: { r: P.ring.thing, ring: P.ring.round }, top: 0.4 } });
      if (thing) things().push(thing);
      rings.set(q.id, { m, thing });
    }
  }
  // Before the cat stands on it: what the boat brought is on the beach (the save is written once the island is in view).
  function arrive() {
    if (!here()) return;
    land(S()); held = null; slots = []; whites = new Map();
    if (!risen(S())) REEF.spots.slice(0, P.white.n).forEach((q, i) => { if (!pieceAt(S(), q.id)) whites.set(q.id, { s: KINDS[i][0], m: KINDS[i][1], c: i % TUNING.REEF.COLOURS }); });
    P.beach.forEach((_, i) => { slots[i] = onBeach(S())[i] || null; });
  }
  function placed() { // every time the island's props are built
    clear();
    if (!here()) return;
    bed = coralBed(ctx.isl.ground);
    for (const q of REEF.spots) { const p = pieceAt(S(), q.id), w = whites.get(q.id); if (p) show(q.id, p, q.x, q.z, 'coral', { sp: q.id }); else if (w) show(q.id, w, q.x, q.z, 'coral', { sp: q.id }, P.white); }
    fillBeach(false); showSea(); syncRings(); bed.draw();
  }
  function clear() {
    for (const k of [...shown.keys()]) hide(k);
    if (bed) bed.clear(); bed = null; sea = [];
    for (const [, e] of rings) { e.m.removeFromParent(); e.m.geometry.dispose(); e.m.material.dispose(); if (e.thing && ctx.isl) drop(e.thing); }
    rings.clear(); queue = [];
  }
  function unload() {
    emptyPaw(); if (nap) wakeNow(); clear();
    whites = new Map(); slots = []; aside = null; burstT = -1; burst.visible = false;
  }
  function solids() {
    if (!here()) return [];
    const at = [...REEF.spots.filter((q) => (pieceAt(S(), q.id) || whites.has(q.id)) && !(aside && aside.sp === q.id)).map((q) => [q.id, q.x, q.z]), ...P.beach.map(([x, z], i) => [beachKey(i), x, z]).filter((_, i) => slots[i])];
    return at.map(([id, x, z]) => ({ id: 'coralSolid-' + id, kind: 'coral', x, z, r: P.r, solid: true }));
  }

  // ---------------------------------------------------------------- the paw
  function take(p) { held = p; heldMesh = buildCoral(p); ctx.setPaw(heldMesh, P.paw); fillBeach(true); syncRings(); ctx.resolid(); ctx.persist(); sfx.pop(); }
  function emptyPaw() { if (!held) return; held = null; ctx.setPaw(null); disposeOwned(heldMesh); heldMesh = null; }
  function leave() { if (!held) return; emptyPaw(); fillBeach(false); syncRings(); }   // the boat casts off: what was in the paw stays on the beach
  function putDown(id) {
    const p = held, q = spot(id), r = plant(S(), p, id);
    if (!r.ok) { sfx.no(); return; }
    emptyPaw(); hide(id); whites.delete(id);
    show(id, p, q.x, q.z, 'coral', { sp: id }, { pop: true });
    if (r.out) { showSea(); sfx.splash(); }
    stepBack(q, id); fillBeach(true); syncRings(); ctx.resolid(); ctx.persist();
    burst.position.set(q.x, ctx.groundY(q.x, q.z) + 0.9, q.z); burstT = 0; sfx.drop(); sfx.note(p.c);
  }
  // The cat stands where the coral goes, or in front of it: it slides back to beside it, and the coral is solid once it is out of the way.
  function stepBack(q, sp) {
    const w = ctx.walker, A = P.aside, need = P.r + ctx.isl.T.CAT_R + A.gap, dx = w.x - q.x, dz = w.z - q.z, d = Math.hypot(dx, dz);
    let a = d < 0.05 ? A.turn : Math.atan2(dx, dz);
    if (Math.abs(a) < A.front) a = a < 0 ? -A.turn : A.turn;
    const to = ctx.settle(q.x + Math.sin(a) * Math.max(need, d), q.z + Math.cos(a) * Math.max(need, d));
    w.target = null; aside = { sp, q, x0: w.x, z0: w.z, x1: to.x, z1: to.z, t: 0 };
  }

  // ---------------------------------------------------------------- the tune
  function play(id) {
    const list = pieceAt(S(), id) ? tune(S(), id) : [{ at: id, note: whites.get(id).c, ms: 0 }];
    clock = 0; queue = list.map((n) => ({ key: n.at, note: n.note, ms: n.ms }));
  }
  const moving = (e) => !!e && e.moveT >= 0;

  // ---------------------------------------------------------------- presses
  function act(t) {
    if (!here()) return false;
    if (t.act === 'nap') { ctx.halt(); nap = { t: 0, out: -1, from: { x: ctx.walker.x, z: ctx.walker.z }, at: { x: t.x, z: t.z } }; sfx.pop(); return true; }
    if (t.act === 'coralBeach') { if (held || ctx.pawFull() || !slots[t.slot]) sfx.no(); else take(slots[t.slot]); return true; }
    if (t.act !== 'coral') return false;
    if (held) { putDown(t.sp); return true; }
    const e = shown.get(t.sp); if (!e) return true;
    ctx.faceThing(t);
    if (!moving(e)) { play(t.sp); return true; }
    if (e.moveT < P.graceMs) return true;
    if (!canLift(t.sp)) { play(t.sp); return true; }
    const p = lift(S(), t.sp); hide(t.sp); take(p); return true;
  }
  const canLift = (id) => !!pieceAt(S(), id) && !ctx.pawFull();
  function active(t) {
    if (t.act === 'nap') return !held;
    if (t.act === 'coralBeach') return !held && !ctx.pawFull();
    if (t.act === 'coral') return !held || open(t.sp);
    return true;
  }
  function icon(t) {
    if (!here()) return '';
    if (t.act === 'nap') return P.icons.nap;
    if (t.act === 'coralBeach') return P.icons.lift;
    if (t.act !== 'coral') return '';
    if (held) return coralPhoto(held);
    const e = shown.get(t.sp); return moving(e) && e.moveT >= P.graceMs && canLift(t.sp) ? P.icons.lift : P.icons.play;
  }

  // ---------------------------------------------------------------- the Queen's bed
  const ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
  function wake() { if (nap && nap.out < 0 && nap.t > P.nap.inMs) { nap.out = 0; ctx.catBody.userData.sleep = 0; sfx.pop(); } }
  function wakeNow() { nap = null; ctx.catBody.userData.sleep = 0; }
  function placeCat(dtMs) { // after game.js has put the cat where it walks
    if (!nap) return;
    const N = P.nap, c = ctx.cat, at = { x: nap.at.x, y: ctx.groundY(nap.at.x, nap.at.z) + N.y, z: nap.at.z + N.z };
    nap.t += dtMs;
    if (nap.out < 0) {
      const k = Math.min(1, nap.t / N.inMs), e = ease(k), y = ctx.groundY(nap.from.x, nap.from.z);
      c.position.set(lerp(nap.from.x, at.x, e), lerp(y, at.y, e) + Math.sin(k * Math.PI) * N.hop, lerp(nap.from.z, at.z, e)); c.rotation.y = lerp(c.rotation.y, N.turn, e);
      if (k >= 1 && !ctx.catBody.userData.sleep) { ctx.catBody.userData.sleep = 1; sfx.sleep(); }
      return;
    }
    nap.out += dtMs;
    const k = Math.min(1, nap.out / N.outMs), e = ease(k), to = nap.to || (nap.to = ctx.settle(nap.at.x + N.step * 0.5, nap.at.z + N.step));
    c.position.set(lerp(at.x, to.x, e), lerp(at.y, ctx.groundY(to.x, to.z), e) + Math.sin(k * Math.PI) * N.hop, lerp(at.z, to.z, e)); c.rotation.y = N.turn;
    if (k >= 1) { ctx.walker.x = to.x; ctx.walker.z = to.z; ctx.walker.heading = N.turn; ctx.walker.target = null; wakeNow(); }
  }

  // ---------------------------------------------------------------- the frame
  function step(dt, dtMs) {
    if (!here()) return;
    if (aside) {
      const k = Math.min(1, (aside.t += dtMs) / P.aside.ms), e = ease(k), w = ctx.walker;
      w.x = lerp(aside.x0, aside.x1, e); w.z = lerp(aside.z0, aside.z1, e); ctx.faceThing(aside.q);
      if (k >= 1) { aside = null; ctx.resolid(); }
    }
    if (queue.length) {
      clock += dtMs;
      while (queue.length && queue[0].ms <= clock) { const n = queue.shift(), e = shown.get(n.key); if (e) { e.moveT = 0; sfx.note(n.note, n.ms === 0); } }
    }
    for (const e of shown.values()) {
      if (e.popT >= 0) { const k = Math.min(1, (e.popT += dtMs) / P.popMs); e.m.scale.setScalar(Math.max(0.001, e.size * (k < 1 ? k + Math.sin(Math.PI * k) * P.popOver : 1))); if (k >= 1) e.popT = -1; }
      if (e.moveT < 0) continue;
      const k = Math.min(1, (e.moveT += dtMs) / P.moveMs), v = coralMove(e.piece.s, k, still ? 0.3 : 1);
      e.m.rotation.set(v.rx, e.turn + v.ry, v.rz); e.m.scale.set(e.size * v.sx, e.size * v.sy, e.size * v.sz);
      if (k >= 1) e.moveT = -1;
    }
    if (bed) bed.draw();
    if (rings.size) { ringT += dt; const o = P.ring.opacity + P.ring.breathe * Math.sin(ringT * P.ring.pulse); for (const e of rings.values()) e.m.material.opacity = o; }
    if (burstT >= 0) {
      const B = P.burst, k = Math.min(1, (burstT += dtMs) / B.ms); burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / B.n) * TAU; m.position.set(Math.cos(a) * B.r * k, k * B.rise, Math.sin(a) * B.r * k); m.scale.setScalar(Math.max(0.001, 1.4 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
  }
  return {
    arrive, placed, unload, solids, act, active, icon, step, placeCat, leave, wake,
    get busy() { return !!nap; },
    get test() {
      return { held: held && { ...held }, rings: [...rings.keys()], whites: [...whites.keys()], beach: slots.filter(Boolean).length, sea: sea.length, moving: [...shown].filter(([, e]) => moving(e)).map(([k]) => k), left: queue.length,
        planted: S().reef.pieces.filter((p) => spot(p.at)).map((p) => ({ ...p })), tints: CORAL_VIS.tints.length, nap: nap && { asleep: !!ctx.catBody.userData.sleep, out: nap.out >= 0 } };
    },
  };
}
