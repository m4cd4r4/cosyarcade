// Pebble Isle - upstairs on screen (phase 3b): the upstairs floor's props and, room by room, its chores. The same hooks
// as housegame.js: game.js calls whichever floor is loaded (`floor()`), so neither module knows about the other.
// Going down the stairwell is game.js's (act 'down'), like the front door.
//   Gates: a room still locked has a low gate across its open front (solid while locked, housesim.js gateSolids); a
//   press at it shows the hearts the room opens at (game.js refuseRoom, the boat's bubble). It goes the moment the
//   hearts reach that number, mid-visit too.
//   Bath: Action at the bath: the camera comes in, the cat slides into the tub and bubbles come up round it; hold the
//   action to scrub each glowing patch (the washing-up's sponge rules: arrows, the d-pad or a finger move the sponge).
//   Teeth: Action at the basin: a big smile in the mirror, hold to brush each spot off its teeth, the same rules.
//   Esc, B or a tap far away leaves either; what was scrubbed stays scrubbed until the cat walks off, and nothing is lost.
//   Laundry (open at 20 hearts): Action at the washer or the basket loads everything in the basket (it flies in); then
//   Action at the washer brings the camera in: hold (or tap) to wash, the drum spins and suds froth. Action at the airer
//   hangs one washed thing a press; a sleep dries them; Action at the dry airer folds them away (a sparkle, a star).
//   Living room (open at 30 hearts): Action at the sofa: the cat hops up and curls up for a short nap (any press wakes
//   it; not a night). Action at the coffee table: the jigsaw of the child's own island (jigsawui.js): drag a piece, or
//   arrows / the d-pad move the yellow box and the action drops the piece in the paw there; Esc, B or the cross leave.
import * as THREE from '../../vendor/three.module.js';
import { HOUSE_VIS } from './houseprops.js';
import { UP_VIS, buildUpShell, buildStairsDown, buildGate, buildBath, animateBubbles, buildBasin, animateTeeth, buildToothbrush, buildWasher, buildHamper, buildAirer, buildCloth, setClothWet, buildSofa, buildCoffeeTable } from './upstairsprops.js';
import { makeJigsawUI, drawIsland } from './jigsawui.js';
import { HOUSE_UI, makeRoutineStrip } from './houseui.js';
import { roomOpen, gatePosts, bathScrub, teethScrub, bathDone, teethDone, choreDone, routineFor, washPaws, washerAction, loadWasher, Washing, washDone, canHang, hangOne, canFold, foldLaundry, napDone, jigsawSize, Jigsaw, jigsawDone } from './housesim.js';

export const UP_PLAY = {
  bathCam: { x: 9.6, y: 1.5, z: -4.0, d: 7.5 },     // the camera comes in on the bath while bathing
  teethCam: { x: 6.3, y: 2.3, z: -4.8, d: 5.2 },      // and on the mirror while brushing teeth
  grinMs: 2200,                                      // the clean smile is looked at this long (any press or step ends it)
  bathStand: { x: 9.6, z: -2.5 }, teethStand: { x: 7.3, z: -3.3 }, standGlide: 5,   // where the cat's place is kept meanwhile (beside the work)
  tubMs: 380, hop: 0.9,                              // the cat slides into the tub, and hops out, this fast and this high
  sponge: { colour: 0xffd84a, lift: 0.15, scrub: 0.12, speed: 18, glide: 14, dragPx: 120, leavePx: 320 },
  brush: { out: 0.14, scrub: 0.08 },                 // the toothbrush rests this far in front of a spot, and wiggles this much
  burst: { ms: 700, r: 0.9, rise: 1.0 },
  paws: { ms: 1500, stream: 0x8fd8ff, bubbles: 6, bubbleR: 0.16, ring: 0.45 },   // muddy paws washed at the basin: tap water runs, bubbles round the paws
  washCam: { x: -1.5, y: 1.2, z: -4.2, d: 7.0 },     // the camera comes in on the washing machine while it washes
  washStand: { x: 0.6, z: -2.7 },                    // and the cat steps aside so the door stays in view
  clothMs: 450, clothArc: 0.9,                       // laundry flying: basket to drum, drum to airer, airer away
  spin: { held: 16, idle: 0.6, settle: 3 },          // the drum's turn speed (rad/s) while washing and at rest; how fast it eases
  foldMs: 650,
  napCam: { x: -8.2, y: 1.5, z: -4.0, d: 9.5 },     // the camera comes in on the sofa while the cat naps
  napStand: { x: -8.2, z: -2.2 },                    // the cat's place on the floor in front of the sofa meanwhile
  napHop: 1.0, napInMs: 420,                         // the hop up onto the sofa (and down again), this high and this fast
  curl: { squash: 0.28, spread: 0.14, tilt: 0.35 },  // curled up asleep: this much flatter, wider and tipped over
  zzzLift: 2.3,                                      // the Zzz float this high over the cat
};
const P = UP_PLAY, Y = HOUSE_VIS.floorY, CLEAN = [1, 1, 1];

export function makeUpstairs(ctx) {
  const S = () => ctx.state, T = () => ctx.isl.T, { sfx, voice } = ctx;
  const prop = (kind) => ctx.props.find((q) => q.p.kind === kind);
  const at = (x, y, z) => ctx.toScreen(x, Y + y, z);
  const paid = (r, x, y, z) => { if (r.hearts) ctx.flyHearts(r.hearts, ...Object.values(at(x, y, z))); };
  const gateOf = (room) => ctx.isl.data.gates.find((g) => g.room === room);
  let on = false, grin = 0, job = null, ptr = null, tubK = 0, burst = null, burstT = -1;
  const moves = [], gatesShut = new Map();          // room -> shut as last drawn (a gate opening mid-visit sparkles)
  const strip = makeRoutineStrip();
  let sponge = null, brush = null, pawsT = -1, pawsShow = null;
  let washing = null, spin = 0;                     // washing: { sim: Washing, ptr } while the camera is on the washer
  const flights = [], flying = new Set();           // cloths in the air ({ m, from, to, t, ms, arc, end }); kinds hidden until they land

  const codeKinds = {
    upShell: () => buildUpShell({ room: ctx.isl.T.ROOM, parts: ctx.isl.data.parts, rooms: ctx.isl.data.rooms }),
    stairsDown: buildStairsDown, post: () => new THREE.Group(),
    gate: (p) => buildGate(gateOf(p.room), p.z), bath: buildBath, basin: () => buildBasin(ctx.catBody.userData.cat),
    washer: buildWasher, hamper: buildHamper, airer: buildAirer, sofa: buildSofa, coffeeTable: buildCoffeeTable,
  };
  // The gates' posts for the walker: solid while their room is locked (read live, so a room opening mid-visit lets the cat through).
  function solids() {
    return ctx.isl.data.gates.flatMap((g) => gatePosts(g).map((p) => ({ ...p, get solid() { return !roomOpen(S(), g.room, T()); } })));
  }

  function sparkle(x, y, z) {
    if (!burst) { burst = ctx.sparkleGroup(6); burst.visible = false; ctx.scene.add(burst); }
    burst.position.set(x, Y + y, z); burstT = 0;
  }
  function tools() {
    if (sponge) return;
    sponge = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.34), new THREE.MeshLambertMaterial({ color: P.sponge.colour }));
    brush = buildToothbrush();
    sponge.visible = brush.visible = false;
    ctx.scene.add(sponge, brush);
  }
  function syncGates(first = false) {
    for (const q of ctx.props.filter((x) => x.p.kind === 'gate')) {
      const shut = !roomOpen(S(), q.p.room, T());
      q.owned.visible = shut;
      if (!first && gatesShut.get(q.p.room) && !shut) { sparkle(q.p.x, 1.2, q.p.z); sfx.heart(); }
      gatesShut.set(q.p.room, shut);
    }
  }
  function placed() { on = true; tools(); syncGates(true); syncLaundry(); strip.show(true); paintBoard(); }
  // The jigsaw's picture: the photograph of Home Isle taken as the cat last came in, or drawn from the save if it has not been out yet.
  const picture = () => ctx.homePhoto || drawIsland(S());
  function paintBoard() {
    const q = prop('coffeeTable'); if (!q) return;
    const m = q.owned.userData.board.material;
    if (m.map) m.map.dispose();
    m.map = new THREE.CanvasTexture(picture()); m.map.colorSpace = THREE.SRGBColorSpace; m.needsUpdate = true;
  }
  function unload() {
    stopJob(); stopWashing(); if (napT >= 0) { napT = -1; zzz.hidden = true; } napK = grin = 0; ctx.catBody.userData.sleep = 0; ctx.cat.scale.setScalar(1); ctx.cat.rotation.z = 0; jig.close();
    for (const f of flights.splice(0)) f.m.parent?.remove(f.m);
    flying.clear();
    if (pawsT >= 0) { pawsT = -1; pawsShow.g.visible = pawsShow.stream.visible = false; }
    on = false; tubK = 0; strip.show(false); gatesShut.clear();
  }

  // ---------------------------------------------------------------- the laundry
  const L = () => S().house.laundry;
  // The room shows what the save says: what pokes out of the basket, what is in the drum, what hangs on the airer (wet or dry).
  function syncLaundry() {
    const l = L(), hamper = prop('hamper').owned.userData, w = prop('washer').owned.userData, a = prop('airer');
    for (const [k, m] of Object.entries(hamper.items)) m.visible = l.basket.includes(k);
    for (const [k, m] of Object.entries(w.load)) m.visible = !!(l.washer && l.washer.items.includes(k)) && !flying.has('in:' + k);
    const hung = a.owned.userData.hung;
    for (const k of Object.keys(hung)) if (!l.airer.some((x) => x.k === k)) { a.owned.remove(hung[k]); delete hung[k]; }
    l.airer.forEach((x, i) => {
      let m = hung[x.k];
      if (!m) { m = buildCloth(x.k); m.scale.setScalar(UP_VIS.airer.cloth); a.owned.add(m); hung[x.k] = m; }
      m.position.copy(a.owned.userData.pegs[i]);
      m.visible = !flying.has('hang:' + x.k);
      setClothWet(m, !x.dry);
    });
  }
  const world = (q, v) => q.owned.localToWorld(v.clone());
  function flyCloth(k, from, to, tag, end) {
    const m = buildCloth(k); m.scale.setScalar(0.7); m.position.copy(from); ctx.scene.add(m);
    if (tag) flying.add(tag);
    flights.push({ m, from: from.clone(), to: to.clone(), t: 0, ms: P.clothMs, arc: P.clothArc, end: () => { ctx.scene.remove(m); if (tag) flying.delete(tag); syncLaundry(); end?.(); } });
  }
  function load(t) {
    const r = loadWasher(S());
    ctx.persist(); ctx.faceThing(t);
    const hq = prop('hamper'), wq = prop('washer'), from = world(hq, hq.owned.userData.top), to = world(wq, wq.owned.userData.door);
    r.items.forEach((k, i) => setTimeout(() => { if (on) flyCloth(k, from, to, 'in:' + k); }, i * 120));
    for (const k of r.items) flying.add('in:' + k);
    syncLaundry(); sfx.pop();
  }
  function startWashing(t) {
    ctx.halt(); ctx.faceThing(t);
    washing = { sim: new Washing(T()), ptr: null, sfxMs: 0 };
    sfx.pop();
  }
  function stopWashing() {
    if (!washing) return;
    washing = null;
    const w = prop('washer'); if (w) w.owned.userData.suds.visible = false;
  }
  function stepWashing(dt, dtMs, t, inp) {
    const W = washing, wq = prop('washer'), u = wq.owned.userData;
    if (inp.back) { stopWashing(); return; }
    ctx.slideCat(P.washStand.x, P.washStand.z, Math.min(1, dt * P.standGlide));
    const held = inp.held || W.ptr !== null;
    if (inp.pressed) W.sim.press();
    W.sim.step(dt, held);
    const going = held || inp.pressed;
    if (going && (W.sfxMs -= dtMs) <= 0) { W.sfxMs = 260; sfx.brush(); }
    spin += ((going ? P.spin.held : P.spin.idle) - spin) * Math.min(1, dt * P.spin.settle);
    u.suds.visible = true;
    u.suds.scale.setScalar(0.4 + W.sim.k * 0.9);
    u.suds.rotation.z = -t * 1.5;
    if (!W.sim.done) return;
    const r = washDone(S(), T());
    stopWashing();
    ctx.persist();
    const d = world(wq, u.door);
    paid(r, wq.p.x, 2.3, wq.p.z); sparkle(d.x, d.y - Y, d.z); sfx.heart();
    voice.say('v.laundry.wash');
    ctx.levelDone({ stars: 0 });
  }
  function hang(t) {
    const first = L().airer.length === 0 || L().airer.every((x) => x.dry), r = hangOne(S());
    ctx.persist(); ctx.faceThing(t);
    const wq = prop('washer'), a = prop('airer'), i = L().airer.findIndex((x) => x.k === r.k);
    flyCloth(r.k, world(wq, wq.owned.userData.door), world(a, a.owned.userData.pegs[i]), 'hang:' + r.k);
    syncLaundry(); sfx.pop();
    if (first) voice.say('v.laundry.hang');
    if (r.left === 0) ctx.levelDone({ stars: 0 });
  }
  function fold(t) {
    const a = prop('airer'), dry = L().airer.filter((x) => x.dry).map((x) => x.k), from = dry.map((k) => a.owned.userData.hung[k] && a.owned.localToWorld(a.owned.userData.hung[k].position.clone()));
    const r = foldLaundry(S(), T());
    ctx.persist(); ctx.faceThing(t);
    const c = ctx.cat.position, to = new THREE.Vector3(c.x, Y + 1.2, c.z);
    dry.forEach((k, i) => { if (from[i]) flyCloth(k, from[i], to); });
    syncLaundry();
    paid(r, a.p.x, 2.2, a.p.z); sparkle(a.p.x, 1.4, a.p.z); sfx.heart();
    voice.say('v.laundry.fold');
    ctx.levelDone({ stars: 1 });
  }
  function stepLaundry(dt, dtMs) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i], k = Math.min(1, (f.t += dtMs) / f.ms);
      f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(Math.PI * k) * f.arc;
      f.m.rotation.y += dt * 5;
      if (k >= 1) { flights.splice(i, 1); f.end(); }
    }
    const w = prop('washer');
    if (!w) return;
    if (!washing) spin += (0 - spin) * Math.min(1, dt * P.spin.settle);
    w.owned.userData.drum.rotation.z -= spin * dt;
  }

  // ---------------------------------------------------------------- the bath and the teeth
  const item = () => prop(job.kind === 'bath' ? 'bath' : 'basin').owned;
  const marks = () => (job.kind === 'bath' ? item().userData.bubbles : item().userData.spots);
  function spot(i) {
    const p = marks()[i].getWorldPosition(new THREE.Vector3());
    return job.kind === 'bath' ? p.add(new THREE.Vector3(0, P.sponge.lift, P.sponge.lift)) : p.add(new THREE.Vector3(0, 0, P.brush.out));
  }
  function startJob(kind, t) {
    ctx.halt(); ctx.faceThing(t);
    job = { kind, b: kind === 'bath' ? bathScrub(T()) : teethScrub(T()), scrubMs: 0, tool: kind === 'bath' ? sponge : brush };
    item().updateMatrixWorld(true);
    job.tool.position.copy(spot(0)); job.tool.visible = true;
    sfx.pop();
  }
  function stopJob() {
    if (!job) return;
    job.tool.visible = false;
    job = null; ptr = null;
  }
  function stepJob(dt, dtMs, t, inp) {
    const b = job.b, q = prop(job.kind === 'bath' ? 'bath' : 'basin');
    if (inp.back) { stopJob(); return; }
    const stand = job.kind === 'bath' ? P.bathStand : P.teethStand;
    ctx.slideCat(stand.x, stand.z, Math.min(1, dt * P.standGlide));
    for (const d of moves.splice(0)) b.move(d);
    if (inp.padMove) b.move(inp.padMove);
    const held = inp.held || ptr !== null, was = b.at, r = b.step(dt, held);
    if (held && b.clean[was] < 1 && (job.scrubMs -= dtMs) <= 0) { job.scrubMs = 170; sfx.brush(); }
    q.owned.updateMatrixWorld(true);
    if (r.sparkled !== null) { const p = spot(r.sparkled); sparkle(p.x, p.y - Y, p.z); sfx.heart(); }
    const to = spot(b.at), wig = held && b.clean[b.at] < 1 ? Math.sin(t * P.sponge.speed) * (job.kind === 'bath' ? P.sponge.scrub : P.brush.scrub) : 0;
    to.x += wig;
    job.tool.position.lerp(to, Math.min(1, dt * P.sponge.glide));
    if (!r.finished) return;
    const kind = job.kind, res = kind === 'bath' ? bathDone(S(), T()) : teethDone(S(), T());
    stopJob();
    if (kind === 'teeth') grin = P.grinMs;
    ctx.persist();
    paid(res, q.p.x, 2.2, q.p.z); sparkle(q.p.x, 1.6, q.p.z);
    voice.say(kind === 'bath' ? 'v.bath' : 'v.teeth');
    ctx.levelDone({ stars: 0 });
  }
  // The cat in the tub: game.js has put it where the walker is; while bathing (and hopping out) it is drawn in the tub.
  function poseCat(dtMs) {
    const want = job && job.kind === 'bath' ? 1 : 0;
    tubK = want ? Math.min(1, tubK + dtMs / P.tubMs) : Math.max(0, tubK - dtMs / P.tubMs);
    if (tubK <= 0) return;
    const q = prop('bath'), seat = q.owned.userData.seat.clone().add(q.pivot.position), cat = ctx.cat;
    const k = tubK * tubK * (3 - 2 * tubK);
    cat.position.lerp(seat, k);
    cat.position.y += Math.sin(Math.PI * k) * P.hop;
    cat.rotation.y *= 1 - k;
  }

  // ---------------------------------------------------------------- muddy paws at the basin
  // A short show (no holding): the tap runs, bubbles froth round the cat's paws, a sparkle. The save changes at the end.
  function startPaws(t) {
    ctx.halt(); ctx.faceThing(t); sfx.water();
    if (!pawsShow) {
      const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
      for (let i = 0; i < P.paws.bubbles; i++) g.add(new THREE.Mesh(new THREE.SphereGeometry(P.paws.bubbleR, 10, 8), m));
      const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), new THREE.MeshBasicMaterial({ color: P.paws.stream, transparent: true, opacity: 0.8 }));
      pawsShow = { g, stream };
      ctx.scene.add(g, stream);
    }
    const b = prop('basin').p, B = UP_VIS.basin;
    pawsShow.stream.position.set(b.x, Y + B.h + 0.15, b.z - B.r * 0.3);
    pawsShow.g.visible = pawsShow.stream.visible = true;
    pawsT = 0;
  }
  function stepPaws(dtMs, t) {
    const k = Math.min(1, (pawsT += dtMs) / P.paws.ms), c = ctx.cat.position;
    pawsShow.g.children.forEach((m, i) => { const a = (i / pawsShow.g.children.length) * Math.PI * 2 + t * 2; m.position.set(c.x + Math.cos(a) * P.paws.ring, Y + 0.15 + Math.abs(Math.sin(t * 6 + i)) * 0.2, c.z + Math.sin(a) * P.paws.ring); m.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * k) * 1.4)); });
    pawsShow.stream.scale.y = 0.6 + Math.sin(t * 30) * 0.1;
    if (k < 1) return;
    pawsT = -1; pawsShow.g.visible = pawsShow.stream.visible = false;
    const r = washPaws(S(), T()), q = prop('basin');
    ctx.persist();
    if (!r.ok) return;
    paid(r, q.p.x, 2.2, q.p.z); sparkle(c.x, 0.6, c.z); sfx.heart();
    voice.say('v.paws');
    ctx.levelDone({ stars: 0 });
  }

  // ---------------------------------------------------------------- the living room
  // The nap: the cat hops onto the sofa and curls up, Zzz drift up; NAP_MS later (or at any press) it wakes and hops down.
  let napT = -1, napK = 0, zzz = null;
  function startNap(t) {
    ctx.halt(); ctx.faceThing(t);
    if (!zzz) { zzz = document.createElement('div'); zzz.className = 'zzz'; zzz.textContent = '💤'; zzz.hidden = true; document.body.appendChild(zzz); }
    napT = 0; sfx.pop(); voice.say('v.nap');
  }
  function endNap() {
    if (napT < 0) return;
    napT = -1; zzz.hidden = true;
    const r = napDone(S(), T()), q = prop('sofa');
    ctx.persist();
    paid(r, q.p.x, 2.4, q.p.z); sparkle(q.p.x, 1.6, q.p.z); sfx.heart();
    ctx.levelDone({ stars: 0 });
  }
  function stepNap(dt, dtMs, inp) {
    if (inp.pressed || inp.back) { endNap(); return; }
    ctx.slideCat(P.napStand.x, P.napStand.z, Math.min(1, dt * P.standGlide));
    if ((napT += dtMs) >= T().HOUSE.NAP_MS) endNap();
  }
  function poseNap(dtMs) {
    napK = napT >= 0 ? Math.min(1, napK + dtMs / P.napInMs) : Math.max(0, napK - dtMs / P.napInMs);
    const cat = ctx.cat;
    ctx.catBody.userData.sleep = napK;                  // its eyes close as it curls up, and open as it wakes
    if (napK <= 0) { cat.scale.setScalar(1); cat.rotation.z = 0; return; }
    const q = prop('sofa'), seat = q.owned.userData.seat.clone().add(q.pivot.position), k = napK * napK * (3 - 2 * napK);
    cat.position.lerp(seat, k);
    cat.position.y += Math.sin(Math.PI * k) * P.napHop;
    cat.rotation.y *= 1 - k;
    cat.rotation.z = P.curl.tilt * k;
    cat.scale.set(1 + P.curl.spread * k, 1 - P.curl.squash * k, 1 + P.curl.spread * k);
    if (napT >= 0 && napK >= 1) {
      const s = ctx.toScreen(cat.position.x, cat.position.y + P.zzzLift, cat.position.z);
      zzz.style.left = s.x + 'px'; zzz.style.top = s.y + 'px'; zzz.hidden = false;
    }
  }
  // The jigsaw: the overlay is jigsawui.js; the pieces by the child's level (housesim.js jigsawSize).
  const jig = makeJigsawUI({ placed: () => sfx.pop(), wrong: () => sfx.no(), done: jigDone, leave: () => jig.close() });
  function startJigsaw(t) {
    ctx.halt(); ctx.faceThing(t);
    const n = jigsawSize(ctx.level(), T());
    jig.open(new Jigsaw(n, ctx.rng, T()), picture(), n <= 4);
    sfx.pop();
  }
  function jigDone() {
    const r = jigsawDone(S(), T()), q = prop('coffeeTable');
    ctx.persist();
    paid(r, q.p.x, 1.8, q.p.z); sparkle(q.p.x, 1.2, q.p.z); sfx.heart();
    voice.say('v.jigsaw');
    ctx.levelDone({ stars: 1 });
  }
  function stepJigsaw(inp) {
    if (inp.back) { jig.close(); return; }
    if (inp.padMove) jig.move(inp.padMove);
    if (inp.pressed) jig.dropHere();
  }

  // ---------------------------------------------------------------- the actions
  function act(t) {
    if (t.act === 'gate') {
      if (roomOpen(S(), t.q.p.room, T())) return false;
      ctx.refuseRoom(t, T().HOUSE.ROOM_HEARTS[t.q.p.room]);
      return true;
    }
    if (t.act === 'washer') {
      const a = washerAction(S());
      if (a === 'load') load(t);
      else if (a === 'wash' && t.id === 'washer') startWashing(t);
      else if (a === 'wash') { const w = ctx.isl.things.find((x) => x.id === 'washer'); startWashing(w || t); }
      else { ctx.shakeHead(); sfx.no(); }
      return true;
    }
    if (t.act === 'airer') {
      if (canHang(S()) || canFold(S())) ctx.stepAside(t);
      if (canHang(S())) hang(t); else if (canFold(S())) fold(t); else { ctx.shakeHead(); sfx.no(); }
      return true;
    }
    if (t.act === 'nap') { startNap(t); return true; }
    if (t.act === 'jigsaw') { startJigsaw(t); return true; }
    if (t.act === 'teeth' && S().house.muddy) { startPaws(t); return true; }
    if (t.act === 'bath' || t.act === 'teeth') { startJob(t.act, t); return true; }
    return false;
  }
  function active(t) {
    if (t.act === 'gate') return !roomOpen(S(), t.q.p.room, T());
    if (t.act === 'nap' || t.act === 'jigsaw') return roomOpen(S(), 'living', T());
    if (t.act === 'washer' || t.act === 'airer') {                  // the laundry's things only once it is open, and only with work to do
      if (!roomOpen(S(), 'laundry', T())) return false;
      if (t.act === 'airer') return canHang(S()) || canFold(S());
      const a = washerAction(S());
      return t.id === 'hamper' ? a === 'load' : a !== 'none';
    }
    return true;
  }
  function icon(t) {
    const I = HOUSE_UI.icons;
    if (t.act === 'washer') return washerAction(S()) === 'load' ? I.load : I.washer;
    if (t.act === 'airer') return canHang(S()) ? I.hang : I.fold;
    return (t.act === 'teeth' && S().house.muddy ? I.paws : I[t.act]) || '';
  }

  // ---------------------------------------------------------------- the frame
  function step(dt, dtMs, t, inp) {
    if (!on) return;
    syncGates();
    if (grin > 0) grin = inp.pressed || inp.back || job || ctx.moving() ? 0 : Math.max(0, grin - dtMs);
    if (job) stepJob(dt, dtMs, t, inp);
    else if (washing) stepWashing(dt, dtMs, t, inp);
    else if (napT >= 0) stepNap(dt, dtMs, inp);
    else if (jig.isOpen) stepJigsaw(inp);
    if (pawsT >= 0) stepPaws(dtMs, t);
    stepLaundry(dt, dtMs);
    poseCat(dtMs);
    poseNap(dtMs);
    animateBubbles(prop('bath').owned, job && job.kind === 'bath' ? job.b.clean : null, t);
    animateTeeth(prop('basin').owned, job && job.kind === 'teeth' ? job.b.clean : grin > 0 ? CLEAN : null, t, grin > 0 ? Math.min(1, (P.grinMs - grin) / 350) : 0);
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / P.burst.ms);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burst.r * k, k * P.burst.rise, Math.sin(a) * P.burst.r * k); m.scale.setScalar(Math.max(0.001, 1.5 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
    const steps = routineFor(S(), T());
    strip.set(steps, Object.fromEntries(steps.map((k) => [k, choreDone(S(), k)])));
  }
  function tool() {
    const I = HOUSE_UI.icons;
    if (job) return { icon: I[job.kind], k: job.b.clean.reduce((a, c) => a + Math.min(1, c), 0) / job.b.clean.length };
    if (washing) return { icon: I.washer, k: washing.sim.k };
    return napT >= 0 ? { icon: I.nap } : null;
  }
  function focus() { return job ? (job.kind === 'bath' ? P.bathCam : P.teethCam) : washing ? P.washCam : napT >= 0 ? P.napCam : grin > 0 ? P.teethCam : null; }
  // A finger while scrubbing: the sponge (or brush) goes to the patch under it; a tap far from the work leaves it.
  function pointer(e, down) {
    if (!down) { if (ptr === e.pointerId) ptr = null; if (washing && washing.ptr === e.pointerId) washing.ptr = null; return; }
    if (napT >= 0) { endNap(); return; }                                 // a tap wakes the cat
    if (washing) { ctx.pushAct(); washing.ptr = e.pointerId; return; }   // a finger on the screen washes: a tap is a press, held down it keeps going
    if (!job) return;
    let best = -1, bestD = P.sponge.dragPx;
    marks().forEach((m, i) => { if (job.b.clean[i] >= 1) return; const p = m.getWorldPosition(new THREE.Vector3()), s = ctx.toScreen(p.x, p.y, p.z), d = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (d < bestD) { best = i; bestD = d; } });
    const c = spot(job.b.at), cs = ctx.toScreen(c.x, c.y, c.z);
    if (best < 0 && Math.hypot(cs.x - e.clientX, cs.y - e.clientY) > P.sponge.leavePx) { stopJob(); return; }
    if (best >= 0) job.b.moveTo(best);
    ptr = e.pointerId;
  }
  window.addEventListener('pointerup', (e) => pointer(e, false));
  window.addEventListener('pointercancel', (e) => pointer(e, false));
  window.addEventListener('keydown', (e) => {
    if (!on) return;
    if (washing && e.code === 'Escape') { stopWashing(); e.preventDefault(); e.stopPropagation(); return; }
    if (jig.isOpen) {                                // arrows move the yellow box over the board, Esc leaves; Space (the action) drops
      const k = e.code, m = { ArrowLeft: [-1, false], KeyA: [-1, false], ArrowRight: [1, false], KeyD: [1, false], ArrowUp: [-1, true], KeyW: [-1, true], ArrowDown: [1, true], KeyS: [1, true] }[k];
      if (k === 'Escape') jig.close(); else if (m) { if (!e.repeat) jig.move(...m); } else return;
      e.preventDefault(); e.stopPropagation(); return;
    }
    if (!job) return;
    if (e.code === 'Escape') { stopJob(); e.preventDefault(); e.stopPropagation(); }
    else if (!e.repeat && /^Arrow|^Key[WASD]$/.test(e.code)) moves.push(e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'KeyA' || e.code === 'KeyW' ? -1 : 1);
  }, { capture: true });

  return {
    codeKinds, solids, placed, unload, afterSleep: () => {}, act, active, icon, tool, step, focus, pointer,
    get admiring() { return grin > 0; },                                 // the clean smile in the mirror: the pointer keeps out of the way
    get busy() { return !!job || !!washing || pawsT >= 0 || napT >= 0 || jig.isOpen; },
    get test() {
      return {
        on, busy: !!job || !!washing || pawsT >= 0 || napT >= 0 || jig.isOpen, washingPaws: pawsT >= 0, tub: +tubK.toFixed(2),
        nap: napT >= 0 ? { ms: Math.round(napT), k: +napK.toFixed(2) } : null,
        jigsaw: jig.isOpen ? { n: jig.sim.n, side: jig.sim.side, placed: [...jig.sim.placed], hand: jig.sim.hand, cursor: jig.sim.cursor, tray: [...jig.sim.tray], finishing: jig.finishing } : null,
        laundry: { washing: washing ? +washing.sim.k.toFixed(2) : null, spin: +spin.toFixed(2), flying: flights.length },
        job: job ? { kind: job.kind, at: job.b.at, clean: [...job.b.clean] } : null,
        gates: Object.fromEntries([...gatesShut.entries()]),
      };
    },
  };
}
