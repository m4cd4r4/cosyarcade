// Pebble Isle - the café in play. The rules are cafesim.js, the room islands/cafe.js, the drawing cafeprops.js (in felt:
// looks/feltcafe.js); game.js loads the scene and hands this module what it needs, with the same hooks as the house (housegame.js).
//   The pot: Action brings up a row of pictures, the shelf's fruit and the child's own crops. Each one chosen hops into the pot and the
//   row comes back; from two things on a spoon stands first in it. The third thing, or the spoon, starts the stirring: hold or tap.
//   The dish: a bowl in the cat's paw wearing its pattern. Action at a table gives it to whoever sits there; the cat has its own.
//   Eating: the bowl empties, the eater wears the pattern till the next sleep, and a burp floats up and stays under the ceiling.
import * as THREE from '../../vendor/three.module.js';
import { MODULES } from '../../shared/cast/index.js';
import { cartoon, disposeOwned } from '../../shared/toon.js';
import { wearOn, wearOff } from '../../shared/wear.js';
import { ITEMS } from './sim.js';
import { larder, drop, canStir, potFull, serve, guests, wearOf, eatDish, Stir, LOOK, dishLook } from './cafesim.js';
import { CAFE_VIS, buildCafeShell, buildCafePot, buildCafeShelf, buildCafeTable, buildBowl } from './cafeprops.js';
import { HOUSE_VIS, buildExitDoor } from './houseprops.js';
import { VILLAGE_VIS } from './villageprops.js';
import { makePicker } from './picker.js';
import { perch } from './villagefun.js';

export const CAFE_PLAY = {
  icons: { spoon: '🥄', bowl: '🥣', hello: '👋' },
  potCam: { x: 0, y: 1.3, z: -2.4, d: 10.5 }, stand: { x: 2.6, z: -1.6 }, glide: 5,
  dropMs: 460, dropArc: 1.6, item: 1.5, stirSpeed: 7,
  bowlPaw: 1.15, eatMs: 1100, hopMs: 650, hopH: 0.5,
  burp: { r: 0.5, ms: 2600, sway: 0.35, bob: 0.07, popMs: 260, skin: 0xffffff, alpha: 0.42, size: 5 },
  burst: { ms: 800, r: 1.5, rise: 1.2 },
  soup: 0xfff3d6, marks: 6, wear: 7,          // the soup under its pattern; marks across a bowl, across a critter
};
const P = CAFE_PLAY, Y = HOUSE_VIS.floorY, ease = (k) => 1 - (1 - k) ** 3;

// A critter or the cat puts on what it ate today (or takes it off).
export function showWear(root, state, id) {
  const d = wearOf(state, id);
  if (d) wearOn(THREE, root, { ...dishLook(d), size: P.wear }); else wearOff(root);
}

// A critter of the village standing on its own feet: its mesh (feet at 0, or `air` over it for one made in the air) and how tall it is.
export function standing(id, state) {
  const bare = MODULES[id].build3D(THREE); perch(bare);
  const m = cartoon(bare, { rim: true }), box = new THREE.Box3().setFromObject(m), h = VILLAGE_VIS.heights[id] || 1.5, s = h / Math.max(0.1, box.max.y - Math.min(0, box.min.y));
  m.scale.setScalar(s);
  m.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  showWear(m, state, id);
  return { m, h, air: m.userData.air ? -box.min.y * s : 0, wide: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * s };
}

export function makeCafe(ctx) {
  const { sfx, voice } = ctx, S = () => ctx.state, T = () => ctx.isl.T;
  const prop = (kind) => ctx.props.find((q) => q.p.kind === kind);
  let on = false, stir = null, spin = 0, bowl = null, ptr = null;
  const flights = [], sitting = [], bubbles = [], meals = [];
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);
  let burstT = -1;
  const at = (x, y, z) => ctx.toScreen(x, Y + y, z);

  const codeKinds = { cafeShell: () => buildCafeShell({ room: T().ROOM }), exitDoor: buildExitDoor, cafePot: buildCafePot, cafeShelf: buildCafeShelf, cafeTable: buildCafeTable };

  // ---------------------------------------------------------------- the show of the state
  function syncPot() {
    const pot = S().cafe.pot, u = prop('cafePot').owned.userData;
    wearOff(u.fill);
    u.fill.visible = pot.length > 0;
    if (!pot.length) return;
    u.fill.material.color.setHex(pot.length > 1 ? P.soup : LOOK[pot[0]].colour);
    if (pot.length > 1) wearOn(THREE, u.fill, { ...dishLook(pot), size: P.marks, all: true });
  }
  function syncBowl() {
    if (bowl) { ctx.setPaw(null); disposeOwned(bowl); bowl = null; }
    if (!S().cafe.dish) return;
    bowl = buildBowl();
    wearOn(THREE, bowl.userData.soup, { ...dishLook(S().cafe.dish), size: P.marks, all: true });
    ctx.setPaw(bowl, P.bowlPaw);
  }
  function seatGuests() {
    guests(S(), T()).forEach((id, i) => {
      const q = ctx.props.find((o) => o.p.seat === i), { m, h, air } = standing(id, S());
      m.position.copy(q.owned.userData.seat); m.position.y += air;
      q.owned.add(m);
      sitting[i] = { id, m, h, y: m.position.y, hop: -1 };
    });
  }
  function addBubble(dish, from = null) {
    const B = P.burp, g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: B.skin, transparent: true, opacity: B.alpha, roughness: 0.15, depthWrite: false });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(B.r, 28, 20), skin), shine = new THREE.Mesh(new THREE.SphereGeometry(B.r * 0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(-B.r * 0.42, B.r * 0.5, B.r * 0.66); g.add(ball, shine);
    for (const m of [ball, shine]) Object.assign(m.userData, { noToon: true, noOutline: true });
    wearOn(THREE, ball, { ...dishLook(dish), size: B.size, all: true });
    const slot = ctx.isl.data.slots[Math.min(bubbles.filter((b) => b.pop < 0).length, ctx.isl.data.slots.length - 1)];
    const b = { g, ball, at: new THREE.Vector3(slot.x, Y + slot.y, slot.z), from, t: from ? 0 : B.ms, pop: -1, seed: slot.x * 1.7 };
    g.position.copy(from || b.at); g.scale.setScalar(from ? 0.05 : 1);
    ctx.isl.ground.add(g); bubbles.push(b);
  }
  const dropBubble = (b) => { b.g.parent?.remove(b.g); bubbles.splice(bubbles.indexOf(b), 1); };

  function placed() {
    clear(); on = true;
    syncPot(); syncBowl(); seatGuests();
    for (const d of S().cafe.burps) addBubble(d);
  }
  function clear() {
    stopStir(); picker.close(); clearTimeout(again);
    for (const f of flights.splice(0)) f.m.parent?.remove(f.m);
    for (const b of [...bubbles]) dropBubble(b);
    for (const m of meals.splice(0)) m.bowl.parent?.remove(m.bowl);
    sitting.length = 0; ptr = null; burstT = -1; burst.visible = false;
  }
  function unload() { clear(); if (bowl) { ctx.setPaw(null); disposeOwned(bowl); bowl = null; } on = false; }   // a dish not eaten yet is in the save: it is in the paw again next time

  // ---------------------------------------------------------------- the pot
  let again = 0;
  const pic = (k) => ctx.icons[k] || '?';
  const picker = makePicker({
    className: 'seeds cafe', itemClass: 'seed', dataKey: 'food', label: 'Pot', anchor: ctx.anchor, gap: ctx.gap, onInput: ctx.onInput, onMove: () => sfx.heart(),
    items: [{ id: 'spoon', tint: '#ffe08a', pic: P.icons.spoon }, ...ITEMS.map((k) => (pic(k)[0] === '<' ? { id: k, tint: '#fdf3df', html: pic(k) } : { id: k, tint: '#fdf3df', pic: pic(k) }))],
    onChoose: (i) => (i === 0 ? startStir() : putIn(ITEMS[i - 1])),
  });
  function openPot() {
    ctx.halt(); ctx.faceThing(prop('cafePot').p);
    if (potFull(S(), T())) { startStir(); return; }
    const can = larder(S());
    picker.els.forEach((b, i) => { b.hidden = i === 0 ? !canStir(S(), T()) : !can.includes(ITEMS[i - 1]); });
    picker.open(picker.els.findIndex((b) => !b.hidden));
    sfx.pop();
  }
  function putIn(k) {
    if (!drop(S(), k, T())) { sfx.no(); return; }
    ctx.persist(); ctx.renderPocket();
    const it = ctx.itemMesh(k), q = prop('cafePot'), from = new THREE.Vector3(ctx.walker.x, Y + 2.2, ctx.walker.z), to = new THREE.Vector3(q.p.x, Y + CAFE_VIS.pot.fill, q.p.z);
    it.mesh.scale.setScalar(it.size * P.item); it.mesh.position.copy(from); ctx.isl.ground.add(it.mesh);
    flights.push({ m: it.mesh, from, to, t: 0 });
    again = setTimeout(() => {                                        // the row comes back while the cat is still at the pot
      if (!on || stir || ctx.fading?.()) return;
      if (potFull(S(), T())) startStir(); else if (!ctx.moving() && Math.hypot(ctx.walker.x - q.p.x, ctx.walker.z - q.p.z) <= T().REACH + 0.3) openPot();
    }, P.dropMs + 120);
  }
  function startStir() { if (!canStir(S(), T()) || stir) return; ctx.halt(); stir = new Stir(T()); prop('cafePot').owned.userData.spoon.visible = true; sfx.pop(); }
  function stopStir() { if (!stir) return; stir = null; ptr = null; const q = prop('cafePot'); if (q) q.owned.userData.spoon.visible = false; }
  function stepStir(dt, inp) {
    if (inp.back) { stopStir(); return; }
    const u = prop('cafePot').owned.userData, held = inp.held || ptr !== null;
    ctx.slideCat(P.stand.x, P.stand.z, Math.min(1, dt * P.glide)); ctx.faceThing(prop('cafePot').p);
    if (held || inp.pressed) { const was = spin; spin += (held ? dt : 0.12) * P.stirSpeed; if (Math.floor(spin) !== Math.floor(was)) sfx.bubble(); }
    u.spoon.rotation.y = -spin; u.fill.rotation.y = -spin * 0.5;
    if (!stir.step(dt, held, inp.pressed)) return;
    stopStir(); serve(S(), T()); syncPot(); syncBowl(); ctx.persist();
    const q = prop('cafePot').p; burst.position.set(q.x, Y + 1.9, q.z); burstT = 0; sfx.heart(); voice.say('v.cook.done');
    ctx.levelDone({ stars: 1 });
  }

  // ---------------------------------------------------------------- the tables
  const who = (p) => (p.seat === 'cat' ? 'cat' : sitting[p.seat]?.id || null);
  function feed(t) {
    const p = t.q.p, id = who(p), g = sitting[p.seat];
    ctx.faceThing(t);
    if (!S().cafe.dish) { if (g) { g.hop = 0; sfx.pop(); } return; }
    const r = eatDish(S(), id, T());
    if (!r.ok) { sfx.no(); return; }
    ctx.setPaw(null); ctx.persist(); if (id !== 'cat') ctx.stepAside(p);
    const m = { bowl, id, g, q: t.q, r, t: 0 }; bowl = null;
    m.bowl.position.copy(t.q.owned.userData.plate); m.bowl.rotation.set(0, 0, 0); m.bowl.scale.setScalar(1); t.q.owned.add(m.bowl);
    meals.push(m); sfx.munch();
  }
  function finishMeal(m) {
    m.bowl.parent?.remove(m.bowl); disposeOwned(m.bowl);
    if (m.g) { showWear(m.g.m, S(), m.id); m.g.hop = 0; } else { ctx.showWear(); ctx.showOff(); }
    if (m.r.popped) { const old = bubbles.find((b) => b.pop < 0); if (old) old.pop = 0; bubbles.filter((b) => b.pop < 0).forEach((b, i) => { const s = ctx.isl.data.slots[i]; b.at.set(s.x, Y + s.y, s.z); }); }
    const p = m.q.p, from = m.g ? new THREE.Vector3(p.x, Y + m.g.y + m.g.h * 0.75, p.z + 0.2) : new THREE.Vector3(ctx.walker.x, Y + 1.6, ctx.walker.z + 0.5);
    addBubble(m.r.dish, from); sfx.bubble(); setTimeout(() => sfx.pop(), 160);
    if (m.r.hearts) { const s = at(p.x, 2.2, p.z); ctx.flyHearts(m.r.hearts, s.x, s.y); }
  }

  function act(t) {
    if (t.act === 'pot') { openPot(); return true; }
    if (t.act === 'feed') { feed(t); return true; }
    return false;
  }
  function active(t) {
    if (t.act === 'pot') return !S().cafe.dish;
    if (t.act === 'feed') return S().cafe.dish ? !!who(t.q.p) : !!sitting[t.q.p.seat];
    return true;
  }
  const icon = (t) => (t.act === 'pot' ? P.icons.spoon : t.act === 'feed' ? (S().cafe.dish ? P.icons.bowl : P.icons.hello) : t.act === 'exit' ? '🚪' : '');

  // ---------------------------------------------------------------- the frame
  function step(dt, dtMs, t, inp) {
    if (!on) return;
    if (stir) stepStir(dt, inp);
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / P.burst.ms); burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burst.r * k, k * P.burst.rise, Math.sin(a) * P.burst.r * k); m.scale.setScalar(Math.max(0.001, 1.5 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i], k = Math.min(1, (f.t += dtMs) / P.dropMs);
      f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(Math.PI * k) * P.dropArc; f.m.rotation.x += dt * 5;
      if (k >= 1) { f.m.parent?.remove(f.m); flights.splice(i, 1); syncPot(); sfx.bubble(); }
    }
    for (const g of sitting) {
      if (!g) continue;
      const eats = meals.some((m) => m.g === g); let lift = 0;
      if (g.hop >= 0) { g.hop += dtMs; const k = Math.min(1, g.hop / P.hopMs); lift = Math.abs(Math.sin(k * Math.PI * 2)) * P.hopH * (1 - k * 0.4); if (k >= 1) g.hop = -1; }
      g.m.userData.tick?.(t, g.hop >= 0 ? 1 : 0);
      g.m.position.y = g.y + lift; g.m.rotation.x = eats ? 0.16 + Math.sin(t * 16) * 0.08 : 0;
    }
    for (let i = meals.length - 1; i >= 0; i--) { const m = meals[i], k = Math.min(1, (m.t += dtMs) / P.eatMs); m.bowl.userData.soup.scale.setScalar(Math.max(0.001, 1 - k)); if (k >= 1) { meals.splice(i, 1); finishMeal(m); } }
    for (const b of [...bubbles]) {
      const B = P.burp;
      if (b.pop >= 0) { b.pop += dtMs; const k = b.pop / B.popMs; b.g.scale.setScalar(1 + k * 0.6); b.ball.material.opacity = B.alpha * (1 - k); if (k >= 1) { dropBubble(b); sfx.pop(); } continue; }
      const k = Math.min(1, (b.t += dtMs) / B.ms), e = ease(k), bob = Math.sin(t * 1.1 + b.seed) * B.bob;
      if (k < 1 && b.from) { b.g.position.lerpVectors(b.from, b.at, e); b.g.position.x += Math.sin(k * 9) * B.sway * (1 - k); b.g.scale.setScalar(0.05 + 0.95 * Math.min(1, k * 2.6) * (1 + 0.12 * Math.sin(k * 30) * (1 - k))); }
      else { b.g.position.lerp(b.at, Math.min(1, dt * 2)); b.g.position.y += bob * dt * 3; b.g.scale.setScalar(1); }
      b.g.rotation.y = Math.sin(t * 0.4 + b.seed) * 0.4;
    }
  }
  // Outside, on the island: the steam from the teapot's spout.
  function outside(t) {
    const q = ctx.props.find((o) => o.p.kind === 'cafe'), V = CAFE_VIS.steam; if (!q) return;
    q.owned.userData.steam.forEach((m, i) => { const k = ((t * 1000) / V.ms + i / V.n) % 1; m.visible = true; m.position.set(V.at[0] + k * 0.7 + Math.sin(k * 7 + i) * 0.14, V.at[1] + k * V.rise, V.at[2]); m.scale.setScalar(Math.sin(Math.PI * Math.min(1, k * 1.15)) * (0.5 + k)); });
  }

  // A finger on the screen while stirring: held is held, a tap is a tap.
  function pointer(e, down) { if (!down) { if (ptr === e.pointerId) ptr = null; return; } if (stir) { ptr = e.pointerId; ctx.pushAct(); } }
  window.addEventListener('pointerup', (e) => pointer(e, false)); window.addEventListener('pointercancel', (e) => pointer(e, false));
  window.addEventListener('keydown', (e) => { if (on && stir && e.code === 'Escape') { stopStir(); e.preventDefault(); e.stopPropagation(); } }, { capture: true });

  return {
    codeKinds, placed, unload, act, active, icon, step, outside, pointer, picker,
    focus: () => (stir ? P.potCam : null),
    tool: () => (stir ? { icon: P.icons.spoon, k: stir.k } : null),
    get busy() { return !!stir; },
    get test() {
      return { on, stirring: stir ? +stir.k.toFixed(2) : null, pot: [...S().cafe.pot], dish: S().cafe.dish, bowl: !!bowl, guests: sitting.map((g) => g && g.id), eating: meals.length, bubbles: bubbles.length, rising: bubbles.filter((b) => b.t < P.burp.ms).length,
        picker: { open: picker.isOpen, idx: picker.idx, shown: picker.els.filter((b) => !b.hidden).map((b) => b.dataset.food) } };
    },
  };
}
