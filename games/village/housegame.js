// Pebble Isle - the house in play (phase 3): the chores and the bedtime routine on screen. The rules are housesim.js,
// the rooms islands/house.js, the drawing houseprops.js, the screens houseui.js; game.js loads the scene and hands
// this module what it needs (makeHouse(ctx)). The save changes at the press; everything here is the show.
//   Bed: three presses make it (blanket, pillow, teddy); a made bed sleeps (game.js startSleep).
//   Toys: Action at a tub tips every toy out to play with; Action at a toy takes it in the paw; Action at the tub of
//   its colour puts it away (the wrong tub shakes and keeps nothing). All away = tidy.
//   Cook: Action at the stove brings up the recipe cards (dim = a thing is missing). Each press chops the thing on
//   the board; then hold (or tap) to stir. Esc, B or the World's pause leaves it and nothing is used up.
//   Eat: the meal on the table; eating puts the bowl and the pot in the sink.
//   Wash: hold the action to scrub each glowing spot; the arrows, the d-pad or a finger move the sponge.
//   Bedtime: the wardrobe (pyjamas and a nightcap), the bookshelf (a picture story), the lamp (lights out).
import * as THREE from '../../vendor/three.module.js';
import {
  HOUSE_VIS, buildShell, setWindows, buildExitDoor, buildBed, setBed, animateBed, buildLamp, setLamp, buildBookshelf, buildWardrobe,
  openWardrobe, animateWardrobe, buildRug, buildBin, buildToy, buildStove, buildCounter, buildSink, buildRack, buildTable, buildMeal,
  buildDish, animateSpots, buildNightcap,
} from './houseprops.js';
import { makeBed, bedAction, bedMade, toyOf, toysOut, binColours, tipToys, dropToy, recipeIds, canCook, cook, eat, Cooking, scrubber, washDish, wardrobe, readStory, switchLamp, choreDone, routineFor } from './housesim.js';
import { HOUSE_UI, makeRoutineStrip, makeStory, recipeItems } from './houseui.js';
import { buildStairs } from './upstairsprops.js';
import { buildBroomStand } from './pawsgame.js';
import { makePicker } from './picker.js';
import { TUNING } from './sim.js';
import { disposeOwned } from '../../shared/toon.js';

export const HOUSE_PLAY = {
  night: { hemi: 0.45, sun: 0.25 },   // lights out: the room's light (game.js VIS.hemi / VIS.sun by day)
  tipMs: 650, tipArc: 1.8,            // toys tumbling out of the tubs to the floor
  toy: { r: 0.5, ring: 0.9, top: 0.9, paw: 1.3 },   // a toy on the floor as a thing: reach radius, ring, the arrow's height; its size in the paw
  dropMs: 380, wiggleMs: 420,         // a toy into its tub; a tub shaking (the wrong colour, or a toy going in)
  chopMs: 170, chopShrink: 0.8, toPotMs: 420, stirSpeed: 9,
  eatCam: { y: 1.4, d: 10.5 },                        // eating: the camera comes in on the table
  cookCam: { x: 6.2, y: 2.6, z: -4.4, d: 11 },       // the camera comes in on the stove and the counter while cooking (the part wall out of frame)
  washCam: { x: 9.5, y: 2.8, z: -4.0, d: 9.5 },      // and on the sink while washing up
  cookStand: { x: 1.9, z: -3.0 }, washStand: { x: 6.7, z: -3.0 }, standGlide: 5,   // the cat steps aside so the pot and the dish stay in view
  dish: { y: 1.35, z: 0.95, tilt: 1.05, scale: 1.5 }, // the dish being washed: over the sink, tipped to face the camera
  sponge: { colour: 0xffd84a, lift: 0.12, scrub: 0.12, speed: 18, glide: 14, dragPx: 120, leavePx: 300 },
  rackMs: 450, plate: 0.13, sinkShow: 4,              // a clean dish to the rack; plates' spacing; most dirty dishes shown in the sink
  eatMs: 900,
  burst: { ms: 700, r: 0.9, rise: 1.0 },
};
const P = HOUSE_PLAY, Y = HOUSE_VIS.floorY;

export function makeHouse(ctx) {
  const { sfx, voice } = ctx;
  const S = () => ctx.state, T = () => ctx.isl.T;
  const prop = (kind) => ctx.props.find((q) => q.p.kind === kind);
  const at = (x, y, z) => ctx.toScreen(x, Y + y, z);
  const paid = (r, x, y, z) => { if (r.hearts) ctx.flyHearts(r.hearts, ...Object.values(at(x, y, z))); };
  let on = false, heldToy = null, cooking = null, washing = null, meal = null, eatT = -1, washed = 0, ptr = null;
  const toys = new Map();                     // toyId -> { mesh, thing, flying }
  const flights = [];                         // { m, from, to, t, ms, arc, s, end }
  const wiggles = new Map();                  // a tub's prop -> ms left
  const strip = makeRoutineStrip(), story = makeStory();
  const burst = ctx.sparkleGroup(6); burst.visible = false; ctx.scene.add(burst);
  let burstT = -1;
  const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.34), new THREE.MeshLambertMaterial({ color: P.sponge.colour }));
  sponge.visible = false; ctx.scene.add(sponge);
  let cap = null;
  const moves = [];

  const codeKinds = {
    shell: () => buildShell({ room: T().ROOM, part: ctx.isl.data.part }), exitDoor: buildExitDoor, catBed: buildBed, post: () => new THREE.Group(),
    lamp: buildLamp, bookshelf: buildBookshelf, wardrobe: buildWardrobe, rug: buildRug, bin: buildBin, stove: buildStove,
    counter: buildCounter, sink: buildSink, rack: buildRack, table: buildTable, stairs: buildStairs, broom: buildBroomStand,
  };

  // ---------------------------------------------------------------- the show of the state
  function fly(m, from, to, ms, arc, end) { flights.push({ m, from: from.clone(), to: to.clone(), t: 0, ms, arc, s: m.scale.x, end }); }
  function sparkle(x, y, z) { burst.position.set(x, Y + y, z); burstT = 0; }
  const binOf = (colour) => ctx.props.find((q) => q.p.kind === 'bin' && q.p.colour === colour);
  const binTop = (q) => new THREE.Vector3(q.p.x, Y + 1.0, q.p.z);
  function toyThing(id) {
    const s = ctx.isl.data.toySpots[S().house.toys[id]];
    return { id: 'toy-' + id, act: 'toy', toy: id, x: s.x, z: s.z, r: P.toy.r, also: [], q: { p: { r: P.toy.r, ring: P.toy.ring }, top: P.toy.top } };
  }
  function addToy(id, from = null) {
    const t = toyThing(id), mesh = buildToy(id, toyOf(id, T()).colour), e = { mesh, thing: t, flying: !!from };
    mesh.position.set(t.x, Y, t.z); mesh.rotation.y = ctx.rng() * 6.28;
    ctx.isl.ground.add(mesh);
    toys.set(id, e);
    if (from) { mesh.position.copy(from); fly(mesh, from, new THREE.Vector3(t.x, Y, t.z), P.tipMs, P.tipArc, () => { e.flying = false; ctx.isl.things.push(t); }); }
    else ctx.isl.things.push(t);
  }
  function dropToyMesh(id) { const e = toys.get(id); if (!e) return; toys.delete(id); if (e.mesh.parent) e.mesh.parent.remove(e.mesh); disposeOwned(e.mesh); }
  function syncSink() {
    const g = prop('sink').owned.userData.dishes;
    for (const c of [...g.children]) { g.remove(c); disposeOwned(c); }
    for (let i = 0; i < Math.min(P.sinkShow, S().house.dishes - (washing ? 1 : 0)); i++) { const d = buildDish(i); d.scale.setScalar(0.7); d.position.set((i % 2) * 0.3 - 0.15, i * 0.08, 0); d.rotation.z = (i % 2 ? 1 : -1) * 0.15; g.add(d); }
  }
  function syncMeal() {
    const g = prop('table').owned.userData.meal;
    if (meal) { g.remove(meal); disposeOwned(meal); meal = null; }
    if (S().house.meal) { meal = buildMeal(S().house.meal); g.add(meal); }
    eatT = -1;
  }
  function syncLights() {
    const dark = S().house.dark, L = ctx.lights;
    if (L.night) L.night(dark); else { L.hemi.intensity = dark ? P.night.hemi : L.hemiDay; L.sun.intensity = dark ? P.night.sun : L.sunDay; }
    setWindows(prop('shell').owned, dark); setLamp(prop('lamp').owned, !dark);
  }
  function syncCap() {
    const want = S().house.pj && on;
    if (want && !cap) {
      cap = buildNightcap();
      const head = ctx.catHead, b = new THREE.Box3().setFromObject(head), top = head.worldToLocal(new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2));
      cap.position.copy(top).add(new THREE.Vector3(0, -0.12, 0)); head.add(cap);
    } else if (!want && cap) { cap.parent.remove(cap); disposeOwned(cap); cap = null; }
  }
  // Every time the props are (re)built (the scene loads, the models arrive), the room shows what the save says.
  function placed() {
    on = true;
    setBed(prop('catBed').owned, S().house.bed, true);
    syncLights(); syncMeal(); syncSink(); syncCap();
    for (const id of toysOut(S())) { const e = toys.get(id); if (!e) addToy(id); else if (!e.flying && id !== heldToy) ctx.isl.things.push(e.thing); }
    strip.show(true);
  }
  // Leaving the house (the scene is replaced): the paw is emptied, every show stops, the daylight comes back.
  function unload() {
    stopCook(); stopWash(); story.close(); recipes.close();
    if (heldToy) { ctx.setPaw(null); heldToy = null; }
    for (const id of [...toys.keys()]) dropToyMesh(id);
    for (const f of flights.splice(0)) { if (f.m.parent) f.m.parent.remove(f.m); }
    on = false; syncCap(); strip.show(false); washed = 0; meal = null;
    if (ctx.lights.night) ctx.lights.night(false); else { ctx.lights.hemi.intensity = ctx.lights.hemiDay; ctx.lights.sun.intensity = ctx.lights.sunDay; }
  }
  // After a night's sleep (sim.js sleep unmade the bed, took the pyjamas off and put the lamp back on).
  function afterSleep() { if (!on) return; setBed(prop('catBed').owned, S().house.bed, true); syncLights(); syncCap(); }

  // A close-up: the cat glides to the side of the stove or sink and faces the work.
  function stand(at, look, dt) { ctx.slideCat(at.x, at.z, Math.min(1, dt * P.standGlide)); ctx.faceThing(look); }

  // ---------------------------------------------------------------- the stove
  const recipes = makePicker({
    className: 'seeds recipes', itemClass: 'seed recipe', dataKey: 'recipe', label: 'Recipes', anchor: ctx.anchor, gap: ctx.gap, onInput: ctx.onInput,
    items: recipeItems(TUNING.HOUSE.RECIPES, ctx.icons), onMove: () => sfx.heart(),
    onChoose: (i) => { const id = recipeIds()[i]; if (canCook(S(), id, T())) startCook(id); else sfx.no(); },
  });
  function openRecipes(t) {
    ctx.halt(); ctx.faceThing(t);
    const ids = recipeIds(), ok = ids.map((id) => canCook(S(), id, T()));
    recipes.els.forEach((b, i) => b.classList.toggle('dim', !ok[i]));
    recipes.open(Math.max(0, ok.indexOf(true)));
    voice.say('v.cook.pick');
    sfx.pop();
  }
  const boardAt = () => prop('counter').owned.localToWorld(prop('counter').owned.userData.board.clone());
  const potAt = () => prop('stove').owned.userData.pot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.4, 0));
  function nextItem() {
    const c = cooking, k = c.items[c.sim.item];
    if (!k) return;
    const it = ctx.itemMesh(k);
    c.mesh = it.mesh; c.mesh.scale.setScalar(it.size * 1.6); c.mesh.position.copy(boardAt()); ctx.isl.ground.add(c.mesh);
    sfx.pop();
  }
  function startCook(id) {
    ctx.halt();
    const items = T().HOUSE.RECIPES[id];
    cooking = { id, items, sim: new Cooking(items, T()), mesh: null, chopMs: 0, stir: 0 };
    const u = prop('stove').owned.userData;
    u.fill.visible = false; u.fill.material.color.setHex(HOUSE_VIS.meal[id] || HOUSE_VIS.meal.soup);
    nextItem();
  }
  function stopCook() {
    if (!cooking) return;
    if (cooking.mesh && cooking.mesh.parent) cooking.mesh.parent.remove(cooking.mesh);
    const u = prop('stove')?.owned.userData;
    if (u) { u.fill.visible = false; u.spoon.visible = false; }
    cooking = null;
  }
  function stepCook(dt, dtMs, inp) {
    const c = cooking, u = prop('stove').owned.userData, knife = prop('counter').owned.userData.knife;
    if (inp.back) { stopCook(); return; }
    stand(P.cookStand, prop('stove').p, dt);
    if (inp.pressed) {
      const r = c.sim.press();
      if (r.chop) { c.chopMs = P.chopMs; sfx.chop(); if (c.mesh) c.mesh.scale.multiplyScalar(P.chopShrink); }
      if (r.next && c.mesh) {
        const m = c.mesh; c.mesh = null;
        fly(m, m.position, potAt(), P.toPotMs, 0.8, () => { m.parent?.remove(m); u.fill.visible = true; sfx.bubble(); });
        nextItem();
      }
    }
    if (c.chopMs > 0) c.chopMs -= dtMs;
    knife.rotation.z = c.chopMs > 0 ? -0.6 * Math.sin(Math.PI * (1 - c.chopMs / P.chopMs)) : 0;
    u.fill.position.y = 0.1 + 0.3 * Math.min(1, c.sim.item / c.items.length);
    const stirring = c.sim.stage === 'stir';
    u.spoon.visible = stirring || c.sim.done;
    if (stirring && (inp.held || inp.pressed)) { c.stir += dt * P.stirSpeed; if (Math.floor(c.stir) !== Math.floor(c.stir - dt * P.stirSpeed)) sfx.bubble(); }
    u.spoon.rotation.y = c.stir;
    if (c.sim.step(dt, inp.held).done) finishCook();
  }
  function finishCook() {
    const id = cooking.id, r = cook(S(), id, T()), tb = prop('table').p;
    stopCook();
    if (!r.ok) { sfx.no(); return; }
    syncMeal(); ctx.renderPocket(); ctx.persist();
    paid(r, tb.x, 1.6, tb.z); sparkle(tb.x, 1.4, tb.z); sfx.heart();
    voice.say('v.cook.done');
    ctx.levelDone({ stars: 1 });
  }

  // ---------------------------------------------------------------- the sink
  function newDish() {
    const w = washing, s = prop('sink').p;
    if (w.dish) { w.dish.parent?.remove(w.dish); }
    w.b = scrubber(T());
    w.dish = buildDish(washed); w.dish.scale.setScalar(P.dish.scale);
    w.dish.position.set(s.x, Y + P.dish.y + 0.5, s.z + P.dish.z); w.dish.rotation.x = P.dish.tilt;
    ctx.isl.ground.add(w.dish);
    syncSink();
  }
  function startWash(t) {
    ctx.halt(); ctx.faceThing(t);
    washing = { b: null, dish: null, scrubMs: 0 };
    newDish();
    sponge.visible = true;
    washing.dish.updateMatrixWorld(true); sponge.position.copy(spot(0));
    sfx.pop();
  }
  const spot = (i) => washing.dish.userData.spots[i].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, P.sponge.lift, P.sponge.lift));
  function stopWash() {
    if (!washing) return;
    if (washing.dish) { washing.dish.parent?.remove(washing.dish); disposeOwned(washing.dish); }
    washing = null; sponge.visible = false; ptr = null;
    if (on) syncSink();
  }
  function stepWash(dt, dtMs, t, inp) {
    const w = washing, b = w.b;
    if (inp.back) { stopWash(); return; }
    stand(P.washStand, w.dish.position, dt);
    for (const d of moves.splice(0)) b.move(d);
    if (inp.padMove) b.move(inp.padMove);
    const held = inp.held || ptr !== null, was = b.at, r = b.step(dt, held);
    if (held && b.clean[was] < 1 && (w.scrubMs -= dtMs) <= 0) { w.scrubMs = 170; sfx.brush(); }
    w.dish.updateMatrixWorld(true);
    animateSpots(w.dish, b.clean, t);
    if (r.sparkled !== null) { const p = spot(r.sparkled); burst.position.copy(p); burstT = 0; sfx.heart(); }
    const to = spot(b.at), wig = held && b.clean[b.at] < 1 ? Math.sin(t * P.sponge.speed) * P.sponge.scrub : 0;
    to.x += wig;
    sponge.position.lerp(to, Math.min(1, dt * P.sponge.glide));
    if (!r.finished) return;
    const res = washDish(S(), T()), rack = prop('rack'), plates = rack.owned.userData.plates, dish = w.dish;
    w.dish = null; washed++;
    ctx.persist();
    const toP = new THREE.Vector3(rack.p.x - 0.4 + (washed % 6) * P.plate, Y + 1.8, rack.p.z);
    fly(dish, dish.position, toP, P.rackMs, 0.6, () => { dish.parent?.remove(dish); dish.scale.setScalar(0.75); dish.rotation.set(0, 0, Math.PI / 2); dish.position.set(-0.4 + ((washed - 1) % 6) * P.plate, 0.25, 0); plates.add(dish); });
    if (res.left > 0) { newDish(); return; }
    stopWash();
    const s = prop('sink').p;
    paid(res, s.x, 2.2, s.z); sparkle(s.x, 2, s.z);
    voice.say('v.wash.done');
    ctx.levelDone({ stars: 1 });
  }

  // ---------------------------------------------------------------- the actions
  const colourOf = (t) => t.q.p.colour;
  function act(t) {
    const st = S(), Tn = T(), p = t.q.p;
    if (t.act === 'bed') {
      if (bedAction(st, Tn) === 'sleep') { ctx.sleep(); return true; }
      const r = makeBed(st, Tn);
      setBed(t.q.owned, st.house.bed); sfx.pop(); ctx.persist();
      if (r.made) { paid(r, p.x, 1.5, p.z); sparkle(p.x, 1.2, p.z); voice.say('v.bed.made'); ctx.levelDone({ stars: 0 }); }
      return true;
    }
    if (t.act === 'bin') {
      wiggles.set(t.q, P.wiggleMs);
      if (heldToy) {
        const r = dropToy(st, heldToy, colourOf(t), Tn);
        if (!r.ok) { sfx.no(); ctx.shakeHead(); return true; }
        const e = toys.get(heldToy), from = new THREE.Vector3(); e.mesh.getWorldPosition(from);
        ctx.setPaw(null); ctx.isl.ground.add(e.mesh); e.mesh.position.copy(from);
        const id = heldToy; heldToy = null;
        fly(e.mesh, from, binTop(t.q), P.dropMs, 0.9, () => { dropToyMesh(id); sfx.drop(); });
        ctx.persist();
        if (r.tidy) { paid(r, p.x, 1.4, p.z); sparkle(p.x, 1.2, p.z); voice.say('v.toys.tidy'); ctx.levelDone({ stars: 0 }); }
        return true;
      }
      const out = tipToys(st, ctx.level(), ctx.rng, Tn, ctx.isl.data.toySpots);
      if (!out) { sfx.no(); return true; }
      for (const o of out) addToy(o.id, binTop(binOf(toyOf(o.id, Tn).colour) || t.q));
      sfx.rustle(); ctx.persist();
      return true;
    }
    if (t.act === 'toy') {
      const e = toys.get(t.toy);
      if (!e || e.flying || heldToy) return true;
      ctx.faceThing(t);
      ctx.isl.things.splice(ctx.isl.things.indexOf(e.thing), 1);
      heldToy = t.toy; e.mesh.position.set(0, 0, 0); e.mesh.rotation.set(0, 0, 0);
      ctx.setPaw(e.mesh, P.toy.paw); sfx.pop();
      return true;
    }
    if (t.act === 'cook') { openRecipes(t); return true; }
    if (t.act === 'eat') {
      const r = eat(st, Tn);
      if (!r.ok) { sfx.no(); return true; }
      ctx.faceThing(t); ctx.stepAside(prop('table').p); eatT = 0; sfx.munch(); ctx.persist(); syncSink();
      return true;
    }
    if (t.act === 'wash') { if (st.house.dishes) startWash(t); else sfx.no(); return true; }
    if (t.act === 'pyjamas') {
      const r = wardrobe(st, Tn);
      openWardrobe(t.q.owned); syncCap(); sfx.pop(); ctx.persist();
      if (r.on) { paid(r, p.x, 2.5, p.z); voice.say('v.pj'); }
      return true;
    }
    if (t.act === 'story') {
      ctx.halt(); ctx.faceThing(t); sfx.pop();
      story.open(() => { const r = readStory(st, Tn); ctx.persist(); paid(r, p.x, 2.5, p.z); sfx.heart(); voice.say('v.story'); ctx.levelDone({ stars: 0 }); });
      return true;
    }
    if (t.act === 'lamp') {
      const r = switchLamp(st, Tn);
      syncLights(); sfx.drop(); ctx.persist();
      if (r.dark) { paid(r, p.x, 2.2, p.z); voice.say('v.lamp'); }
      return true;
    }
    return false;
  }
  // Is a house thing worth the arrow now (a tub when it can take the toy in the paw, or tip when all are tidy).
  function active(t) {
    const st = S();
    if (t.act === 'bin') return binColours(st, ctx.level(), T()).includes(colourOf(t)) && (heldToy ? true : toysOut(st).length === 0);
    if (t.act === 'toy') return !heldToy;
    if (t.act === 'cook') return !st.house.meal;
    if (t.act === 'eat') return !!st.house.meal && eatT < 0;
    if (t.act === 'wash') return st.house.dishes > 0;
    return true;
  }
  function icon(t) {
    const I = HOUSE_UI.icons;
    if (t.act === 'bed') return bedMade(S(), T()) ? I.sleep : I.bed;
    if (t.act === 'bin') return heldToy ? HOUSE_UI.binIcons[colourOf(t)] : I.tip;
    return I[t.act] || '';
  }

  // ---------------------------------------------------------------- the frame
  // inp = { pressed, held, back, padMove }: the action pressed this frame, held down, B pressed, the d-pad's step (-1, 0, 1).
  function step(dt, dtMs, t, inp) {
    if (!on) return;
    if (story.isOpen) { if (inp.back) story.close(); else if (inp.pressed) { story.next(); sfx.pop(); } }
    else if (cooking) stepCook(dt, dtMs, inp);
    else if (washing) stepWash(dt, dtMs, t, inp);
    animateBed(prop('catBed').owned, dtMs);
    animateWardrobe(prop('wardrobe').owned, dtMs);
    for (const [q, ms] of wiggles) { const k = ms - dtMs; q.pivot.rotation.z = k > 0 ? Math.sin(k * 0.05) * 0.12 * (k / P.wiggleMs) : 0; if (k > 0) wiggles.set(q, k); else wiggles.delete(q); }
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i], k = Math.min(1, (f.t += dtMs) / f.ms);
      f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(Math.PI * k) * f.arc;
      f.m.rotation.y += dt * 6;
      if (k >= 1) { flights.splice(i, 1); f.end?.(); }
    }
    if (meal && eatT >= 0) {
      const k = Math.min(1, (eatT += dtMs) / P.eatMs);
      meal.scale.setScalar(Math.max(0.001, 1 - k));
      if (k >= 1) { syncMeal(); sfx.heart(); }
    }
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / P.burst.ms);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burst.r * k, k * P.burst.rise, Math.sin(a) * P.burst.r * k); m.scale.setScalar(Math.max(0.001, 1.5 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
    const steps = routineFor(S(), T());
    strip.set(steps, Object.fromEntries(steps.map((k) => [k, choreDone(S(), k)])));
  }
  // A close-up for the stove and the sink: { x, y, z, d } the camera looks at from d away (game.js keeps the slope).
  function focus() { return cooking ? P.cookCam : washing ? P.washCam : eatT >= 0 ? { ...P.eatCam, x: prop('table').p.x, z: prop('table').p.z } : null; }
  // What the big button shows while a job is up: its tool, and for a job done by holding, how much is done (0 to 1).
  function tool() {
    const I = HOUSE_UI.icons, H = T().HOUSE;
    if (cooking) return cooking.sim.stage === 'chop' ? { icon: I.cook } : { icon: I.cook, k: Math.min(1, cooking.sim.stir / H.STIR_S) };
    if (washing) return { icon: I.wash, k: washing.b ? washing.b.clean.reduce((a, c) => a + Math.min(1, c), 0) / washing.b.clean.length : 0 };
    return null;
  }
  // A finger on the screen while busy: the story turns, the knife chops, the sponge goes to the spot under it.
  function pointer(e, down) {
    if (!down) { if (ptr === e.pointerId) ptr = null; return; }
    if (story.isOpen) { story.next(); sfx.pop(); return; }
    if (cooking) { ctx.pushAct(); return; }
    if (!washing) return;
    let best = -1, bestD = P.sponge.dragPx;
    washing.dish.userData.spots.forEach((m, i) => { if (washing.b.clean[i] >= 1) return; const p = m.getWorldPosition(new THREE.Vector3()), s = ctx.toScreen(p.x, p.y, p.z), d = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (d < bestD) { best = i; bestD = d; } });
    const c = ctx.toScreen(washing.dish.position.x, washing.dish.position.y, washing.dish.position.z);
    if (best < 0 && Math.hypot(c.x - e.clientX, c.y - e.clientY) > P.sponge.leavePx) { stopWash(); return; }
    if (best >= 0) washing.b.moveTo(best);
    ptr = e.pointerId;
  }
  window.addEventListener('pointerup', (e) => pointer(e, false));
  window.addEventListener('pointercancel', (e) => pointer(e, false));
  // Esc leaves a close-up or the book (caught on the way down, as the picker does, so the World does not also pause); arrows move the sponge.
  window.addEventListener('keydown', (e) => {
    if (!on) return;
    if (e.code === 'Escape' && (cooking || washing || story.isOpen)) { stopCook(); stopWash(); story.close(); e.preventDefault(); e.stopPropagation(); }
    else if (washing && !e.repeat && /^Arrow|^Key[WASD]$/.test(e.code)) moves.push(e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'KeyA' || e.code === 'KeyW' ? -1 : 1);
  }, { capture: true });

  return {
    codeKinds, placed, unload, afterSleep, act, active, icon, tool, step, focus, pointer,
    picker: recipes,
    get busy() { return !!(cooking || washing || story.isOpen); },
    get heldToy() { return heldToy; },
    get test() {
      return {
        on, heldToy, busy: !!(cooking || washing || story.isOpen),
        toys: [...toys.entries()].map(([id, e]) => ({ id, x: e.thing.x, z: e.thing.z, flying: e.flying })),
        cooking: cooking ? { id: cooking.id, stage: cooking.sim.stage, item: cooking.sim.item, stir: +cooking.sim.stir.toFixed(2) } : null,
        washing: washing ? { at: washing.b.at, clean: [...washing.b.clean], left: S().house.dishes } : null,
        story: story.page, recipes: { open: recipes.isOpen, idx: recipes.idx, dim: recipes.els.map((b) => b.classList.contains('dim')) },
        dark: S().house.dark, cap: !!cap, bed: prop('catBed')?.owned.userData.shown ?? -1, meal: !!meal,
      };
    },
  };
}
