// Pebble Isle - decorating the house with the furniture bought at Critter Village's swap stall (phase 5, slice 4), on
// screen. The rules are critsim.js (place, turnPiece, liftPiece, inChest, squaresOn: each piece on one floor square, the
// first placing of a piece pays a heart); the squares are islands/house.js and upstairs.js `decor`; the drawing is
// decorprops.js. game.js hands this module what it needs (makeDecor(ctx)) and calls placed / unload / act / active / icon
// / step / solids, as it does the house's. The save changes at the press; everything here is the show.
//   Action at a furniture chest (the bedroom's, at the front of the room; the living room's): a row of the pieces in it (pictures,
//   no words). Choosing one puts it in the cat's paw; every free square on this floor shows a soft ring.
//   Action at a ring: the piece stands there, facing the room (the first time ever: a heart, a star, "That looks lovely!").
//   Action at a piece standing in a room: a row of two pictures, turn it (a quarter-turn) or lift it (into the paw, to move
//   it or put it back in the chest). With a piece already in the paw, another piece is in the way: the "no" sound.
//   Action at the chest with a piece in the paw puts it back. Leaving the floor with one in the paw puts it back too.
import * as THREE from '../../vendor/three.module.js';
import { disposeOwned } from '../../shared/toon.js';
import { HOUSE_VIS } from './houseprops.js';
import { DECOR_VIS, buildPiece, setLid, buildSquareRing } from './decorprops.js';
import { FURNITURE_TINT, furnitureIcon } from './villageprops.js';
import { place, turnPiece, liftPiece, inChest, squaresOn, pieceOn } from './critsim.js';
import { makePicker } from './picker.js';

export const DECOR_PLAY = {
  popMs: 520, popOver: 0.18,          // a piece landing on its square: grows in with a little overshoot
  turnRate: 9,                        // how fast a piece eases round to its new quarter-turn
  wiggleMs: 420,                      // a piece in the way shakes
  lidMs: 260, lidOpenMs: 700,         // the chest's lid: how fast it moves, how long it stays up after a piece goes in or out
  paw: 0.45,                          // a piece's size in the cat's paw
  burst: { ms: 800, r: 1.0, rise: 1.1 },
  square: { r: 0.6, ring: 0.9, top: 0.4 },   // a free square as a thing: reach radius, the marker's ring, the arrow's height
  ringPulse: 3,                       // the free squares' rings breathe while a piece is in the paw
  aside: { gap: 1.35, back: 0.5, ms: 650, rate: 7 },   // at a piece or a square the cat steps to its side (the fixed camera looks from the front: in front, the cat hid it)
  icons: { chest: '📦', turn: '🔄', lift: '✋' },
};
const P = DECOR_PLAY, Y = HOUSE_VIS.floorY;
const FLOORS = ['house', 'upstairs'];
const TOPS = { rug: 0.4, shelf: 2.0, lamp: 2.0, frame: 2.3, table: 1.1, beanbag: 1.0 };   // where the arrow sits over each piece
const OK_HOLDING = ['chest', 'decorSq', 'piece', 'exit', 'stairs', 'down'];   // with a piece in the paw only these are worth the arrow

export function makeDecor(ctx) {
  const { sfx, voice } = ctx;
  const S = () => ctx.state, T = () => ctx.isl.T;
  const here = () => !!ctx.isl && FLOORS.includes(ctx.isl.id);
  const floorId = () => ctx.isl.id;
  let holding = null, chestPicker = null, opsFor = null, lidK = 0, lidHoldMs = 0, burstT = -1, ringT = 0, aside = null;
  const pieces = new Map();             // square id -> { id, mesh, thing, popT, wiggle, a }
  const squares = new Map();            // square id -> { thing, ring }
  const burst = ctx.sparkleGroup(7); burst.visible = false; ctx.scene.add(burst);
  const chest = () => ctx.props().find((q) => q.p.kind === 'chest') || null;

  const ops = makePicker({
    className: 'seeds turns', itemClass: 'seed turn', dataKey: 'op', label: 'Turn or lift', anchor: ctx.anchor, gap: ctx.gap, onInput: ctx.unlock,
    items: [{ id: 'turn', tint: '#8fd0ff', pic: P.icons.turn }, { id: 'lift', tint: '#ffd166', pic: P.icons.lift }],
    onMove: () => sfx.heart(), onChoose: (i) => (i === 0 ? turn(opsFor) : lift(opsFor)), onClose: () => { opsFor = null; },
  });

  // ---------------------------------------------------------------- the room shows the save
  function pieceThing(sq, id) {
    const q = squareOfHere(sq), r = T().VILLAGE.PIECES[id].r;
    return { id: 'piece-' + sq, act: 'piece', sq, x: q.x, z: q.z, r, solid: T().VILLAGE.PIECES[id].solid, also: [], q: { p: { r, ring: r + 0.45 }, top: TOPS[id] ?? 1.4 } };
  }
  const squareOfHere = (sq) => squaresOn(S(), floorId(), T()).find((q) => q.id === sq) || ctx.isl.data.decor.find((q) => q.id === sq);
  function addPiece(sq, id, a, pop = false) {
    const q = squareOfHere(sq), mesh = buildPiece(id);
    mesh.position.set(q.x, Y, q.z); mesh.rotation.y = a * Math.PI / 2;
    mesh.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.castShadow = true; o.receiveShadow = true; } });
    if (pop) mesh.scale.setScalar(0.001);
    ctx.isl.ground.add(mesh);
    const e = { id, mesh, thing: pieceThing(sq, id), popT: pop ? 0 : -1, wiggle: 0, a };
    pieces.set(sq, e);
    ctx.isl.things.push(e.thing);
    return e;
  }
  function dropPiece(sq) {
    const e = pieces.get(sq); if (!e) return;
    pieces.delete(sq);
    if (e.mesh.parent) e.mesh.parent.remove(e.mesh);
    disposeOwned(e.mesh);
    const i = ctx.isl.things.indexOf(e.thing); if (i >= 0) ctx.isl.things.splice(i, 1);
  }
  // A free square: a thing (worth the arrow only with a piece in the paw) and its ring.
  function syncSquares() {
    for (const q of squaresOn(S(), floorId(), T())) {
      const free = !pieceOn(S(), q.id);
      let e = squares.get(q.id);
      if (free && !e) {
        const ring = buildSquareRing(); ring.position.set(q.x, Y + 0.02, q.z); ring.visible = !!holding; ctx.isl.ground.add(ring);
        e = { ring, thing: { id: 'sq-' + q.id, act: 'decorSq', sq: q.id, x: q.x, z: q.z, r: P.square.r, also: [], q: { p: { r: P.square.r, ring: P.square.ring }, top: P.square.top } } };
        squares.set(q.id, e); ctx.isl.things.push(e.thing);
      } else if (!free && e) {
        squares.delete(q.id);
        e.ring.parent?.remove(e.ring); e.ring.geometry.dispose(); e.ring.material.dispose();
        const i = ctx.isl.things.indexOf(e.thing); if (i >= 0) ctx.isl.things.splice(i, 1);
      }
    }
  }
  // Every time the floor's props are (re)built: what stands on its squares, the free squares, the chest shut.
  function placed() {
    clear();
    if (!here()) return;
    for (const p of S().village.placed) if (squaresOn(S(), floorId(), T()).some((q) => q.id === p.sq)) addPiece(p.sq, p.id, p.a);
    syncSquares();
    lidK = 0; const c = chest(); if (c) setLid(c.owned, 0);
  }
  function clear() {
    for (const sq of [...pieces.keys()]) dropPiece(sq);
    for (const [, e] of squares) { e.ring.parent?.remove(e.ring); e.ring.geometry.dispose(); e.ring.material.dispose(); }
    squares.clear();
  }
  // Leaving the floor: a piece in the paw goes back in the chest (it already is, in the save: lifted means not placed).
  function unload() {
    chestPicker?.close(); ops.close();
    if (holding) { holding = null; ctx.setPaw(null); }
    clear();
    burst.visible = false; burstT = -1; aside = null;
  }
  // The solids the cat walks round: every piece standing on this floor that is not flat (a rug is walked over).
  function solids() {
    if (!here()) return [];
    return S().village.placed.filter((p) => T().VILLAGE.PIECES[p.id]?.solid).map((p) => ({ p, q: squareOfHere(p.sq) }))
      .filter((x) => x.q && squaresOn(S(), floorId(), T()).some((q) => q.id === x.p.sq))
      .map(({ p, q }) => ({ id: 'pieceSolid-' + p.sq, kind: 'pieceSolid', x: q.x, z: q.z, r: T().VILLAGE.PIECES[p.id].r, solid: true }));
  }

  // ---------------------------------------------------------------- presses
  function holdPiece(id) {
    holding = id;
    const m = buildPiece(id);
    ctx.setPaw(m, P.paw);
    for (const [, e] of squares) e.ring.visible = true;
  }
  function emptyPaw() {
    holding = null; ctx.setPaw(null);
    for (const [, e] of squares) e.ring.visible = false;
  }
  function openChest(t) {
    ctx.halt(); ctx.faceThing(t);
    const ids = inChest(S());
    if (chestPicker) { chestPicker.close(); chestPicker.el.remove(); }
    chestPicker = makePicker({
      className: 'seeds chest', itemClass: 'seed chestpiece', dataKey: 'piece', label: 'Furniture chest', anchor: ctx.anchor, gap: ctx.gap, onInput: ctx.unlock,
      items: ids.map((id) => ({ id, tint: FURNITURE_TINT[id], html: furnitureIcon(id) })),
      onMove: () => sfx.heart(),
      onChoose: (i) => { holdPiece(ids[i]); sfx.pop(); lidHoldMs = P.lidOpenMs; },
      onClose: () => { if (!holding) lidHoldMs = 0; },
    });
    chestPicker.open(0);
    lidHoldMs = 1e9;                    // the lid stays up while the row is
    sfx.pop();
  }
  function sparkle(x, y, z) { burst.position.set(x, Y + y, z); burstT = 0; }
  // Step beside a square or a piece, on the side the cat is already nearer, a little in front of it, facing it.
  function stepAside(t, r) {
    const w = ctx.walker, side = w.x <= t.x ? -1 : 1, A = P.aside;
    const at = ctx.settle(t.x + side * (r + T().CAT_R + A.gap * 0.5), t.z + A.back);
    aside = { x: at.x, z: at.z, t, ms: A.ms };
  }
  function putDown(t) {
    const id = holding, r = place(S(), id, t.sq, T());
    if (!r.ok) { sfx.no(); ctx.shakeHead(); return; }
    emptyPaw();
    const e = addPiece(t.sq, id, 0, true);
    stepAside(t, T().VILLAGE.PIECES[id].r);
    syncSquares(); ctx.resolid(); ctx.persist();
    sparkle(e.thing.x, 0.9, e.thing.z);
    if (r.first) {
      const p = ctx.toScreen(e.thing.x, Y + 1.4, e.thing.z);
      ctx.flyHearts(r.hearts, p.x, p.y);
      sfx.heart(); voice.say('v.place');
      ctx.levelDone({ stars: 1 });     // a chair bought and placed: the World's level end (the phase's "done when")
    } else sfx.drop();
  }
  function turn(sq) {
    const e = pieces.get(sq), a = turnPiece(S(), sq);
    if (!e || a === null) return;
    e.a = a; sfx.pop(); ctx.persist();
  }
  function lift(sq) {
    const id = liftPiece(S(), sq);
    if (!id) return;
    dropPiece(sq); syncSquares(); ctx.resolid(); ctx.persist();
    holdPiece(id); sfx.pop();
  }

  function act(t) {
    if (!here()) return false;
    if (t.act === 'chest') {
      if (holding) { emptyPaw(); sfx.drop(); lidHoldMs = P.lidOpenMs; ctx.faceThing(t); return true; }   // back in the chest
      if (inChest(S()).length) openChest(t); else sfx.no();
      return true;
    }
    if (t.act === 'decorSq') { if (holding) putDown(t); else sfx.no(); return true; }
    if (t.act === 'piece') {
      const e = pieces.get(t.sq);
      if (!e) return true;
      ctx.faceThing(t);
      if (holding) { e.wiggle = P.wiggleMs; sfx.no(); ctx.shakeHead(); return true; }   // a piece in the way: not here
      ctx.halt(); opsFor = t.sq; ops.open(0); sfx.pop(); stepAside(t, e.thing.r);
      return true;
    }
    return false;
  }
  // Worth the arrow now: the chest while it has something (or a piece is going back); a free square only with a piece in
  // the paw; a piece standing in a room unless the paw holds a toy or the broom. With a piece in the paw, nothing else
  // in the house but the ways out (going out puts it back).
  function active(t) {
    if (!here()) return true;
    const other = ctx.otherPaw();
    if (t.act === 'chest') return !other && (!!holding || inChest(S()).length > 0);
    if (t.act === 'decorSq') return !!holding;
    if (t.act === 'piece') return !other;
    return !holding || OK_HOLDING.includes(t.act);
  }
  function icon(t) {
    if (!here()) return '';
    if (t.act === 'chest') return P.icons.chest;
    if (t.act === 'decorSq' && holding) return furnitureIcon(holding, 44);
    if (t.act === 'piece') return holding ? furnitureIcon(holding, 44) : P.icons.turn;
    return '';
  }

  // ---------------------------------------------------------------- the frame
  function step(dt, dtMs) {
    if (!here()) return;
    if (aside) {
      ctx.slideCat(aside.x, aside.z, Math.min(1, dt * P.aside.rate)); ctx.faceThing(aside.t);
      if ((aside.ms -= dtMs) <= 0) aside = null;
    }
    for (const [, e] of pieces) {
      if (e.popT >= 0) {
        const k = Math.min(1, (e.popT += dtMs) / P.popMs);
        e.mesh.scale.setScalar(Math.max(0.001, k < 1 ? k + Math.sin(Math.PI * k) * P.popOver : 1));
        if (k >= 1) e.popT = -1;
      }
      const want = e.a * Math.PI / 2;
      let d = want - e.mesh.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      e.mesh.rotation.y += d * Math.min(1, dt * P.turnRate);
      if (e.wiggle > 0) { e.wiggle -= dtMs; const k = Math.max(0, e.wiggle / P.wiggleMs); e.mesh.rotation.z = Math.sin(k * 30) * 0.12 * k; } else e.mesh.rotation.z = 0;
    }
    if (holding) { ringT += dt; for (const [, e] of squares) e.ring.material.opacity = DECOR_VIS.ring.opacity * (0.65 + 0.35 * Math.sin(ringT * P.ringPulse)); }
    const c = chest();
    if (c) {
      if (lidHoldMs > 0 && !chestPicker?.isOpen) lidHoldMs -= dtMs;
      const want = chestPicker?.isOpen || lidHoldMs > 0 ? 1 : 0;
      lidK += Math.sign(want - lidK) * Math.min(Math.abs(want - lidK), dtMs / P.lidMs);
      setLid(c.owned, lidK);
    }
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / P.burst.ms);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burst.r * k, k * P.burst.rise, Math.sin(a) * P.burst.r * k); m.scale.setScalar(Math.max(0.001, 1.5 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
  }

  return {
    placed, unload, solids, act, active, icon, step,
    get holding() { return holding; },
    get picker() { return chestPicker?.isOpen ? chestPicker : ops.isOpen ? ops : null; },
    get test() {
      return {
        holding, placed: JSON.parse(JSON.stringify(S().village.placed)), inChest: inChest(S()), placedOnce: [...S().village.placedOnce],
        chest: chestPicker?.isOpen ? { open: true, ids: chestPicker.els.map((b) => b.dataset.piece), idx: chestPicker.idx } : { open: false },
        ops: { open: ops.isOpen, for: opsFor },
        pieces: [...pieces.entries()].map(([sq, e]) => ({ sq, id: e.id, x: e.thing.x, z: e.thing.z, a: e.a, turned: +e.mesh.rotation.y.toFixed(2), shown: e.mesh.scale.x > 0.99 })),
        squares: [...squares.entries()].map(([sq, e]) => ({ sq, x: e.thing.x, z: e.thing.z, ring: e.ring.visible })),
        lid: +lidK.toFixed(2),
      };
    },
  };
}
