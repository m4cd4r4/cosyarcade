// Pebble Isle - the press house in play. The rules are presssim.js, the room islands/press.js, the drawing pressprops.js (in card:
// looks/presshouse.js); game.js hands this module what it needs, with the same hooks as the café (cafegame.js).
//   The press: Action brings up the row of things; each one chosen flies from its pigeon hole on to the bed. With two in, the board comes
//   down on them. Action: the cat hops on to it, and every landing squeezes it lower and colour out at the sides. A press in the air
//   counts too. After the third the board goes up, and a sheet of patterned paper comes out, is held up, and is in the paw.
//   The models: Action hangs the sheet on the boat, the horse or the stable. The real ones wear it too, on every island (dressIsland).
//   Escape or B on the board hops off; what is in the press stays there, in the save too.
import * as THREE from '../../vendor/three.module.js';
import { PRESS } from './islands/press.js';
import { lay, squash, hang, bedFull, INK } from './presssim.js';
import { Track } from './whalesim.js';
import { TUNING } from './sim.js';
import { PRESS_VIS, WEAR, MODELS, MODEL_AT, buildPressShell, buildFlowerPress, buildPressModel, buildThing, buildSheet, shelfSpot, thingPic, sheetPic } from './pressprops.js';
import { HOUSE_VIS, buildExitDoor } from './houseprops.js';
import { makePicker } from './picker.js';

const INKY = '#1b2a49', svg = (s) => `<svg viewBox="0 0 40 40" width="52" height="52" aria-hidden="true">${s}</svg>`;
export const PRESS_PLAY = {
  icons: {
    press: svg(`<path d="M8 5 V35 M32 5 V35" stroke="#8a5a32" stroke-width="4" stroke-linecap="round"/><rect x="3" y="11" width="34" height="7" rx="2" fill="#d9a066" stroke="${INKY}" stroke-width="2.5"/><rect x="3" y="28" width="34" height="7" rx="2" fill="#c98d55" stroke="${INKY}" stroke-width="2.5"/><circle cx="16" cy="23" r="3.4" fill="#e0527c"/><circle cx="24" cy="23" r="3.4" fill="#3f9255"/>`),
    jump: svg(`<rect x="3" y="27" width="34" height="8" rx="2" fill="#d9a066" stroke="${INKY}" stroke-width="2.5"/><path d="M20 4 V20 M12.5 13.5 L20 21.5 L27.5 13.5" fill="none" stroke="#e0483a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
  },
  cam: { x: 0, y: 1.5, z: -1.4, d: 12.5 },
  flyMs: 620, flyArc: 1.5, nextMs: 140,
  lid: { drop: 9, rise: 2.6 },                       // metres a second
  on: { ms: 480, arc: 1.0 }, jump: { ms: 520, h: 1.25 }, off: { ms: 460, arc: 0.7 },
  flat: 0.1, wobble: { by: 0.09, spring: 210, damp: 10 },
  squirt: { n: 14, ms: 760, out: 1.5, up: 1.3, r: 0.13 },
  show: { upMs: 700, holdMs: 750, pawMs: 420, at: [0, 2.5, 0.9], size: 1.25 },
  paw: 0.62, hangMs: 620, hangArc: 1.1, hop: { ms: 620, h: 0.4 },
};
const P = PRESS_PLAY, Y = HOUSE_VIS.floorY, D = PRESS.press, THINGS = TUNING.PRESS.THINGS, smooth = (k) => k * k * (3 - 2 * k);

export function makePress(ctx) {
  const { sfx } = ctx, S = () => ctx.state, T = () => ctx.isl.T;
  const prop = (kind) => ctx.props.find((q) => q.p.kind === kind), press = () => prop('flowerPress');
  let on = false, mode = null, track = null, clock = 0, queued = false, lidY = D.open, lidTo = D.open, dip = 0, dipV = 0, sheet = null, again = 0, squirtT = -1, hung = null;
  const bed = [], flights = [], models = {};
  // the colour that comes out at the sides: soft drops in the two inks
  const drops = new THREE.Group(), inks = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0xffffff })), bead = new THREE.SphereGeometry(P.squirt.r, 10, 8);
  for (let i = 0; i < P.squirt.n; i++) { const m = new THREE.Mesh(bead, inks[i % 2]); Object.assign(m.userData, { noToon: true, noOutline: true }); drops.add(m); } drops.visible = false; ctx.scene.add(drops);
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst); let burstT = -1;

  const codeKinds = { pressShell: () => buildPressShell({ room: T().ROOM }), exitDoor: buildExitDoor, flowerPress: buildFlowerPress, pressModel: buildPressModel };

  // ---------------------------------------------------------------- the show of the state
  const level = () => (bedFull(S(), T()) ? D.top[S().press.jumps] : D.open), flat = () => 1 - (1 - P.flat) * (S().press.jumps / T().PRESS.JUMPS);
  const bedSpot = (i) => { const q = press().p, [x, z] = D.beds[i]; return new THREE.Vector3(q.x + x, Y + D.bed, q.z + z); };
  function rest(k, i) { const m = buildThing(k); m.position.copy(bedSpot(i)); m.rotation.y = i ? -0.3 : 0.25; ctx.isl.ground.add(m); bed[i] = m; return m; }
  function toPaw() { if (sheet) ctx.setPaw(null); sheet = S().press.sheet ? buildSheet(S().press.sheet) : null; if (sheet) ctx.setPaw(sheet, P.paw); }
  function placed() {
    clear(); on = true;
    S().press.bed.forEach((k, i) => { rest(k, i).scale.y *= flat(); });
    lidY = lidTo = level(); setLid();
    const kinds = { ...MODELS, ...(ctx.isl.look && ctx.isl.look.models) };
    for (const q of ctx.props) if (q.p.act === 'hang') {
      const A = MODEL_AT[q.p.place], m = kinds[q.p.place](S().horse.coat || 'chestnut'); m.scale.multiplyScalar(A.s); m.rotation.y = A.yaw; m.position.y = q.owned.userData.stand; m.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.castShadow = true; o.receiveShadow = true; } });
      q.owned.add(m); models[q.p.place] = m; WEAR[q.p.place](m, S().press.on[q.p.place]);
    }
    toPaw();
  }
  function clear() {
    picker.close(); clearTimeout(again); mode = track = hung = null; queued = false; clock = 0; dip = dipV = 0; squirtT = burstT = -1; drops.visible = burst.visible = false;
    for (const m of bed.splice(0)) m?.parent?.remove(m); for (const f of flights.splice(0)) f.m.parent?.remove(f.m); for (const k of Object.keys(models)) delete models[k];
  }
  function unload() { clear(); if (sheet) { ctx.setPaw(null); sheet = null; } on = false; }   // a sheet not hung yet is in the save: it is in the paw again next time
  // Any island, once its props stand: the boats' sails and the stable's walls. The horse is dressed when it is made (dressHorse).
  function dressIsland() { const w = S().press.on; for (const q of ctx.props) if (q.owned) { if (q.p.kind === 'dock') WEAR.sail(q.owned.userData.boat, w.sail); if (q.p.kind === 'stable') WEAR.walls(q.owned, w.walls); } }
  const dressHorse = (mesh) => WEAR.blanket(mesh, S().press.on.blanket), dressBoat = (boat) => WEAR.sail(boat, S().press.on.sail);

  // ---------------------------------------------------------------- laying things on the bed
  const picker = makePicker({
    className: 'seeds press', itemClass: 'seed', dataKey: 'thing', label: 'Press', anchor: ctx.anchor, gap: ctx.gap, onInput: ctx.onInput, onMove: () => sfx.heart(),
    items: THINGS.map((k) => ({ id: k, tint: '#fdf3df', html: thingPic(k) })), onChoose: (i) => layDown(THINGS[i]),
  });
  function openRow() { ctx.halt(); ctx.faceThing(press().p); picker.open(0); sfx.pop(); }
  function layDown(k) {
    const i = S().press.bed.length; if (!lay(S(), k, T())) { sfx.no(); return; }
    ctx.persist(); const m = rest(k, i), to = m.position.clone(), [x, y, z] = shelfSpot(THINGS.indexOf(k)), from = new THREE.Vector3(x, Y + y, z + 0.4); m.position.copy(from);
    flights.push({ m, from, to, t: 0, ms: P.flyMs, arc: P.flyArc, spin: m.rotation.y, tilt: true, done: () => {
      sfx.pop(); if (bedFull(S(), T())) { lidTo = level(); return; }
      again = setTimeout(() => { const q = press(); if (on && !mode && q && !picker.isOpen && !ctx.fading?.() && !ctx.moving() && Math.hypot(ctx.walker.x - q.p.x, ctx.walker.z - q.p.z) <= q.p.r + T().REACH + 0.3) openRow(); }, P.nextMs);
    } });
  }

  // ---------------------------------------------------------------- jumping on the board
  const onTop = () => { const q = press().p; return [q.x, lidY, q.z]; };
  function hopOn() { if (flights.length || Math.abs(lidY - lidTo) > 0.01) { lidY = lidTo = level(); for (const f of flights) f.t = f.ms; } ctx.halt(); mode = 'on'; queued = false; const top = onTop(); track = new Track([{ way: [[ctx.walker.x, 0, ctx.walker.z], top], ms: P.on.ms, arc: P.on.arc }]); sfx.hop(); }
  function hopOff(next) { mode = next; track = new Track([{ way: [onTop(), [D.hop[0], 0, D.hop[1]]], ms: P.off.ms, arc: P.off.arc, face: 0 }]); sfx.hop(); }
  function stand(x, y, z, yaw) { ctx.walker.x = x; ctx.walker.z = z; ctx.walker.heading = yaw; ctx.cat.position.set(x, Y + y, z); ctx.cat.rotation.y = yaw; }
  function land() {
    const [a, b] = S().press.bed, r = squash(S(), T()); if (!r) { hopOff('off'); return; }
    ctx.persist(); inks[0].color.set(INK[a].ink); inks[1].color.set(INK[b].ink); squirtT = 0; lidTo = r.sheet ? D.top[T().PRESS.JUMPS] : level(); dipV -= P.wobble.by * 30; sfx.thud(); sfx.bubble();
    if (r.sheet) { hopOff('print'); return; }
    mode = 'stand'; clock = 0;
  }
  // The paper: the board goes up, the sheet rises from the bed to face the child, then into the paw. A press moves it on.
  function print(dtMs, inp) {
    if (track) return;
    if (!hung) { lidTo = D.open; for (const m of bed.splice(0)) m?.parent?.remove(m); const q = press().p; hung = { m: buildSheet(S().press.sheet), t: 0, from: new THREE.Vector3(q.x, Y + D.bed + 0.05, q.z), at: new THREE.Vector3(...P.show.at).setY(Y + P.show.at[1]) }; ctx.isl.ground.add(hung.m); sfx.swish(); }
    const W = P.show, h = hung, end = W.upMs + W.holdMs; h.t += dtMs; if (inp.pressed && h.t > W.upMs && h.t < end) h.t = end;
    const up = smooth(Math.min(1, h.t / W.upMs)), go = smooth(Math.max(0, Math.min(1, (h.t - end) / W.pawMs)));
    h.m.position.lerpVectors(h.from, h.at, up); h.m.rotation.set(-Math.PI / 2 + up * 0.85, 0, Math.sin(h.t * 0.004) * 0.05 * up); h.m.scale.setScalar(0.8 + (W.size - 0.8) * up);
    if (h.t - dtMs < W.upMs && h.t >= W.upMs) { sfx.heart(); burst.position.copy(h.at); burstT = 0; }
    if (go > 0) { h.m.position.lerp(new THREE.Vector3(ctx.walker.x, Y + 1.9, ctx.walker.z), go); h.m.scale.setScalar(W.size + (P.paw - W.size) * go); }
    if (h.t >= end + W.pawMs) { h.m.parent?.remove(h.m); hung = null; mode = null; toPaw(); sfx.pop(); }
  }
  function stepPress(dtMs, inp) {
    if (inp.pressed && (mode === 'on' || mode === 'jump')) queued = true;
    if (track) {
      const p = track.step(dtMs); stand(p.x, p.y, p.z, p.yaw); if (!track.done) return; track = null;
      if (mode === 'on') land(); else { const s = ctx.settle(D.hop[0], D.hop[1]); ctx.walker.x = s.x; ctx.walker.z = s.z; ctx.walker.target = null; if (mode === 'off') mode = null; } return;
    }
    if (mode === 'print') { print(dtMs, inp); return; }
    const [x, y, z] = onTop();
    if (mode === 'stand') { stand(x, y + dip, z, 0); if (inp.back) hopOff('off'); else if (inp.pressed || queued) { queued = false; mode = 'jump'; clock = 0; sfx.leap(); } return; }
    clock += dtMs; const k = Math.min(1, clock / P.jump.ms); stand(x, y + 4 * k * (1 - k) * P.jump.h, z, 0); if (k >= 1) land();
  }

  // ---------------------------------------------------------------- hanging the sheet
  function hangUp(t) {
    const place = t.q.p.place, r = hang(S(), place, T()); if (!r.ok) { sfx.no(); return; }
    ctx.faceThing(t); ctx.setPaw(null); ctx.persist(); const m = sheet; sheet = null; m.rotation.set(-0.7, 0, 0); m.scale.setScalar(P.paw); ctx.isl.ground.add(m);
    const to = new THREE.Vector3(t.q.p.x, Y + 1.8, t.q.p.z); sfx.swish();
    flights.push({ m, from: new THREE.Vector3(ctx.walker.x, Y + 1.9, ctx.walker.z), to, t: 0, ms: P.hangMs, arc: P.hangArc, done: () => {
      m.parent?.remove(m); WEAR[place](models[place], r.sheet); models[place].userData.hop = 0; burst.position.copy(to); burstT = 0; sfx.pop();
      if (r.hearts) { const s = ctx.toScreen(to.x, Y + 2.8, to.z); ctx.flyHearts(r.hearts, s.x, s.y); ctx.levelDone({ stars: 1 }); }
    } });
  }
  function act(t) { if (t.act === 'press') { if (bedFull(S(), T())) hopOn(); else openRow(); return true; } if (t.act === 'hang') { hangUp(t); return true; } return false; }
  const active = (t) => (t.act === 'press' ? !S().press.sheet && !flights.some((f) => f.tilt) : t.act === 'hang' ? !!S().press.sheet && !!sheet : true);
  const icon = (t) => (t.act === 'press' ? (bedFull(S(), T()) ? P.icons.jump : P.icons.press) : t.act === 'hang' && S().press.sheet ? sheetPic(S().press.sheet) : t.act === 'exit' ? '🚪' : '');

  // ---------------------------------------------------------------- the frame (after the walker has placed the cat)
  function setLid() { const u = press()?.owned.userData; if (!u) return; u.lid.position.y = lidY + Math.min(0, dip); for (const n of u.nuts) n.rotation.y = lidY * 5; const k = flat(); for (const m of bed) if (m && !flights.some((f) => f.m === m)) m.scale.y += (PRESS_VIS.thing * k - m.scale.y) * 0.35; }
  function step(dt, dtMs, t, inp) {
    if (!on) return;
    if (mode) stepPress(dtMs, inp);
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i], k = Math.min(1, (f.t += dtMs) / f.ms); f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(Math.PI * k) * f.arc; if (f.tilt) f.m.rotation.set((1 - k) * (Math.PI / 2), f.spin + (1 - k) * 5, 0);
      if (k >= 1) { flights.splice(i, 1); f.done(); }
    }
    if (lidY !== lidTo) { const v = (lidTo < lidY ? P.lid.drop : P.lid.rise) * dt, was = lidY; lidY = Math.abs(lidTo - lidY) <= v ? lidTo : lidY + Math.sign(lidTo - lidY) * v; if (lidY === lidTo && was > lidY && !mode) { sfx.thud(); dipV -= P.wobble.by * 12; } }
    dipV += (-P.wobble.spring * dip - P.wobble.damp * dipV) * dt; dip += dipV * dt; setLid();
    if (squirtT >= 0) {
      const Q = P.squirt, q = press().p, k = Math.min(1, (squirtT += dtMs) / Q.ms), B = PRESS_VIS.board; drops.visible = k < 1; drops.position.set(q.x, Y + D.bed + 0.05, q.z);
      drops.children.forEach((m, i) => { const a = ((i + 0.5) / Q.n) * Math.PI * 2, r = Q.out * k * (0.7 + 0.3 * Math.sin(i * 5)); m.position.set(Math.cos(a) * (B.w / 2 + r), Q.up * 4 * k * (1 - k) * (0.6 + 0.4 * Math.sin(i * 3.3)) - D.bed * k * k, Math.sin(a) * (B.d / 2 + r)); m.scale.setScalar(Math.max(0.001, (1 + 0.5 * Math.sin(i * 7)) * (1 - k * k))); }); if (k >= 1) squirtT = -1;
    }
    if (burstT >= 0) { const k = Math.min(1, (burstT += dtMs) / 760); burst.visible = k < 1; burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * 1.5 * k, k * 1.1, Math.sin(a) * 1.5 * k); m.scale.setScalar(Math.max(0.001, 1.4 * Math.sin(Math.PI * k))); }); if (k >= 1) burstT = -1; }
    for (const m of Object.values(models)) if (m.userData.hop >= 0) { const k = Math.min(1, (m.userData.hop += dtMs) / P.hop.ms); m.position.y = PRESS_VIS.table.h + Math.abs(Math.sin(k * Math.PI * 2)) * P.hop.h * (1 - k * 0.5); if (k >= 1) { m.userData.hop = -1; m.position.y = PRESS_VIS.table.h; } }
  }
  function pointer(e, down) { if (down && mode) ctx.pushAct(); }
  window.addEventListener('keydown', (e) => { if (on && mode === 'stand' && e.code === 'Escape') { hopOff('off'); e.preventDefault(); e.stopPropagation(); } }, { capture: true });
  return {
    codeKinds, placed, unload, act, active, icon, step, pointer, picker, dressIsland, dressHorse, dressBoat,
    focus: () => (mode ? P.cam : null), tool: () => ({ icon: mode === 'print' && S().press.sheet ? sheetPic(S().press.sheet) : P.icons.jump }),
    get busy() { return on && !!mode; },
    get test() { return { on, mode, bed: [...S().press.bed], jumps: S().press.jumps, sheet: S().press.sheet, wears: { ...S().press.on }, inPaw: !!(sheet && sheet.parent), lid: +lidY.toFixed(2), flying: flights.length, picker: { open: picker.isOpen, shown: picker.els.length } }; },
  };
}
