// Pebble Isle - Critter Village's swap stall (phase 5, slice 2), on screen. The rules are critsim.js (priceOf, canPay,
// owns, buy: furniture for things, paid basket first, each piece once, into the furniture bag); the stall is
// villageprops.js (buildSwapStall, furnitureIcon); its place is islands/village.js. game.js hands this module what it
// needs (makeSwap(ctx)) and calls placed / unload / act / active / icon / step, as it does the board's and the village's.
// The save changes at the choice; everything here is the show.
//   The buddy cat (the other playable cat, shared/cats.js buddyOf) minds the stall from behind the counter.
//   Action at the stall: a row of the furniture, each with its price under it as pictures to count (2 apples: two apple
//   pictures). What the child can pay for is bright; the rest is dim; a piece already bought has a green tick.
//   Choosing a bright one pays (the things fly off the pocket row), the piece flies to the cat (into the bag), the
//   buddy hops and the stall sparkles. A dim or ticked one: the "no" sound and the row stays up. Nothing is lost.
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';
import { buildCatRound, animateCatRound } from '../../shared/cats.js';
import { priceOf, canPay, owns, buy } from './critsim.js';
import { SWAP_VIS, FURNITURE_TINT, furnitureIcon } from './villageprops.js';
import { makePicker } from './picker.js';

export const SWAP_PLAY = {
  hopMs: 600, hopH: 0.55, hops: 2,     // the buddy's thank-you hops
  flyMs: 700,                          // the piece bought flies from the row to the cat
  burstMs: 900, burstR: 1.5, burstRise: 1.3, burstY: 1.6,   // sparkles over the counter
  faceNear: 8, turnRate: 4,            // the buddy turns to the cat within this far
};
const P = SWAP_PLAY;

export function makeSwap(ctx) {
  const S = () => ctx.state;
  const V = () => ctx.isl.T.VILLAGE;
  const here = () => !!ctx.isl?.data.huts;
  const FURN = ctx.furniture;          // TUNING.VILLAGE.FURNITURE, fixed for the game's life (the row is built once)
  let buddy = null, stall = null, hopT = -1, burstT = -1, heading = 0;
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);

  // The price under a piece: each thing's picture, as many times as it costs (pictures to count, never a numeral).
  const priceHtml = (id) => Object.entries(priceOf(id, ctx.level(), ctx.isl.T)).flatMap(([k, n]) => Array.from({ length: n }, () => `<i>${ctx.icons[k] || '?'}</i>`)).join('');

  const picker = makePicker({
    className: 'seeds swaps', itemClass: 'seed swap', dataKey: 'piece', label: 'Swap stall', anchor: ctx.anchor, gap: ctx.gap, onInput: ctx.unlock,
    items: FURN.map((id) => ({ id, tint: FURNITURE_TINT[id], html: furnitureIcon(id) })),
    onChoose: (i) => choose(i),
  });
  for (const b of picker.els) { const pr = document.createElement('span'); pr.className = 'price'; b.appendChild(pr); }

  function placed() {
    unload();
    if (!here()) return;
    stall = ctx.props().find((q) => q.p.kind === 'swapStall') || null;
    if (!stall) return;
    buddy = cartoon(buildCatRound(THREE, ctx.buddyId()), { rim: true });
    buddy.scale.multiplyScalar(ctx.catScale * SWAP_VIS.buddy.scale);
    buddy.position.set(0, SWAP_VIS.buddy.y, SWAP_VIS.buddy.z);
    buddy.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
    stall.owned.add(buddy);
  }
  function unload() {
    picker.close();
    if (buddy && buddy.parent) buddy.parent.remove(buddy);
    buddy = null; stall = null; hopT = -1; burstT = -1; burst.visible = false; heading = 0;
  }

  // Fill each button's price and mark what can be paid for (bright), what cannot (dim) and what is already in the bag (ticked).
  function mark() {
    picker.els.forEach((b, i) => {
      const id = FURN[i], got = owns(S(), id);
      b.querySelector('.price').innerHTML = priceHtml(id);
      b.classList.toggle('owned', got);
      b.classList.toggle('dim', !got && !canPay(S(), id, ctx.level(), ctx.isl.T));
    });
  }
  function open(at) {
    ctx.halt();
    mark();
    picker.open(at);
  }
  // The first piece the child can buy now, else the first not yet bought, else the first.
  function firstPick() {
    const lv = ctx.level(), T = ctx.isl.T;
    const i = FURN.findIndex((id) => !owns(S(), id) && canPay(S(), id, lv, T));
    if (i >= 0) return i;
    const j = FURN.findIndex((id) => !owns(S(), id));
    return Math.max(0, j);
  }

  function choose(i) {
    const id = FURN[i], from = picker.els[i].getBoundingClientRect();
    const r = buy(S(), id, ctx.level(), ctx.isl.T);
    if (!r.ok) { ctx.sfx.no(); open(i); return; }        // a dim or ticked piece: the row stays up, nothing changes
    ctx.persist(); ctx.renderPocket();
    ctx.sfx.heart();
    flyToCat(id, { x: from.left + from.width / 2, y: from.top + from.height / 2 });
    hopT = 0;
    if (stall) { burst.position.set(stall.p.x, ctx.groundY(stall.p.x, stall.p.z) + P.burstY, stall.p.z); burstT = 0; }
  }
  function flyToCat(id, from) {
    const to = ctx.catScreen();
    const el = document.createElement('div');
    el.className = 'flyitem flypiece'; el.innerHTML = furnitureIcon(id, 64);
    el.style.left = from.x + 'px'; el.style.top = from.y + 'px';
    document.body.appendChild(el);
    const tx = to.x - from.x, ty = to.y - from.y;
    const a = el.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${tx * 0.5}px), calc(-50% + ${ty * 0.5 - 90}px)) scale(1.3)`, opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.3)`, opacity: 0.2 },
    ], { duration: P.flyMs, easing: 'ease-in-out', fill: 'both' });
    const end = () => { el.remove(); ctx.sfx.pop(); };
    a.onfinish = end; a.oncancel = end;
  }

  function act(t) {
    if (t.act !== 'swap') return false;
    ctx.faceThing(t);
    ctx.sfx.pop();
    ctx.voice.say('v.stall');
    open(firstPick());
    return true;
  }
  const active = () => true;
  function icon(t) { return t.act === 'swap' ? furnitureIcon('chair', 56) : ''; }

  function step(dt, dtMs, t, cat) {
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / P.burstMs);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burstR * k, k * P.burstRise, Math.sin(a) * P.burstR * k * 0.5); m.scale.setScalar(Math.max(0.001, 1.6 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
    if (!buddy || !stall) return;
    const dx = cat.x - stall.p.x, dz = cat.z - (stall.p.z + SWAP_VIS.buddy.z);
    const want = Math.hypot(dx, dz) < P.faceNear ? Math.max(-1.1, Math.min(1.1, Math.atan2(dx, dz))) : 0;   // it looks the cat's way, never right round behind the counter
    let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    heading += Math.sign(d) * Math.min(Math.abs(d), P.turnRate * dt);
    buddy.rotation.y = heading;
    animateCatRound(buddy, t, 0, 0);
    let lift = 0;
    if (hopT >= 0) {
      hopT += dtMs;
      const k = Math.min(1, hopT / P.hopMs);
      lift = Math.abs(Math.sin(k * Math.PI * P.hops)) * P.hopH * (1 - k * 0.4);
      if (k >= 1) hopT = -1;
    }
    buddy.position.y = SWAP_VIS.buddy.y + lift;
  }

  return {
    placed, unload, act, active, icon, step, picker,
    get test() {
      return {
        open: picker.isOpen, idx: picker.idx, items: FURN.slice(),
        dim: picker.els.map((e) => e.classList.contains('dim')), owned: picker.els.map((e) => e.classList.contains('owned')),
        prices: picker.els.map((e) => [...e.querySelectorAll('.price i')].map((i) => i.textContent)),
        bag: S().village.bag.slice(), buddy: !!buddy, hopping: hopT >= 0, sparkling: burstT >= 0,
      };
    },
  };
}
