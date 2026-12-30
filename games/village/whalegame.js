// Pebble Isle - the wooden whale in play. The rules are whalesim.js, the room islands/whale.js, the drawing whaleprops.js (in wood:
// looks/woodwhale.js); game.js hands this module what it needs, with the same hooks as the café (cafegame.js).
//   Outside: Action at the pump, the crate or the box puts a pail, an apple or a ball in the paw (again: puts it back). It goes in
//   through the door with the cat, flies to its place, and changes the room till the next sleep; the blowhole shows what is in.
//   Inside: the tongue is a slide, the belly a drum that throws higher with every press, the rib a ladder to the blowhole, which
//   blows the cat out on to the drum. Each ride runs by itself; only the drum takes presses (Escape or B hops off).
import * as THREE from '../../vendor/three.module.js';
import { WHALE } from './islands/whale.js';
import { pick, bring, rode, holds, Bounce, Track, along } from './whalesim.js';
import { WHALE_VIS, buildWhale, buildPump, buildCrate, buildBallBox, buildShell, buildTongue, buildDrum, buildLadder, buildCarry, TONGUE_AT } from './whaleprops.js';
import { HOUSE_VIS, buildExitDoor } from './houseprops.js';
import { SLIDE_ICON } from './presentgame.js';
import { CARE_ICONS } from './careui.js';

const INK = '#1b2a49', svg = (s) => `<svg viewBox="0 0 40 40" width="52" height="52" aria-hidden="true">${s}</svg>`;
export const WHALE_PLAY = {
  icons: {
    ball: svg(`<circle cx="20" cy="20" r="15" fill="#f7c53d" stroke="${INK}" stroke-width="2.5"/><path d="M5.6 16 Q20 22 34.4 16 L34.4 24 Q20 30 5.6 24 Z" fill="#e0483a" stroke="${INK}" stroke-width="2"/>`),
    drum: svg(`<path d="M5 17 L8 33 Q20 38 32 33 L35 17" fill="#e0483a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="20" cy="17" rx="15" ry="5.5" fill="#fdf1d8" stroke="${INK}" stroke-width="2.5"/><path d="M20 13 L20 3 M15.5 7.5 L20 2.5 L24.5 7.5" fill="none" stroke="#3b80cf" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`),
    ladder: svg(`<path d="M12 37 L15 4 M28 37 L25 4" stroke="#8a5836" stroke-width="4" stroke-linecap="round"/><path d="M13 31 L27 31 M13.6 23.5 L26.4 23.5 M14.3 16 L25.7 16 M15 8.5 L25 8.5" stroke="#f08533" stroke-width="3.5" stroke-linecap="round"/>`),
  },
  paw: { water: 1.0, apple: 1.05, ball: 1.0 },
  bringMs: 950, bringArc: 1.3,
  slide: { upMs: 270, upArc: 0.42, ms: 2100, wetMs: 1350, offMs: 380, offArc: 0.55 },
  climb: { ms: 2300, waitMs: 260, popMs: 430, popUp: 1.9, fallMs: 620 },
  on: { ms: 430, arc: 0.9 }, off: { ms: 460, arc: 0.7, to: [1.4, 0, 2.3] },
  dip: { by: 0.13, spring: 190, damp: 9 },
  giggle: { every: 8, ms: 1100, turn: 0.012, hz: 34 },
  marbles: { rollMs: 7600, blowMs: 1500, up: 2.0 },
  water: 0.9, wetter: 1.7,                                  // how fast the picture runs down the tongue; and while the cat is on it
  pail: { tip: 0.95 }, burst: { ms: 700, r: 1.4, rise: 1.3 },
};
const P = WHALE_PLAY, Y = HOUSE_VIS.floorY, THINGS = { water: 'pump', apple: 'crate', ball: 'ballbox' };

export function makeWhale(ctx) {
  const { sfx } = ctx, S = () => ctx.state, T = () => ctx.isl.T;
  const prop = (kind) => ctx.props.find((q) => q.p.kind === kind), part = (kind) => prop(kind)?.owned.userData || {};
  let on = false, track = null, bounce = null, kind = '', back = false, dip = 0, dipV = 0, giggleAt = 3, giggle = -1, roll = 0, spin = 0, top = 0;
  const flights = [], rest = {}, lit = {}, carry = {};
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);
  let burstT = -1;
  const pawThing = (k) => (carry[k] ||= buildCarry(k));
  const codeKinds = { whaleShell: () => buildShell({ room: T().ROOM }), exitDoor: buildExitDoor, whaleTongue: buildTongue, whaleDrum: buildDrum, whaleLadder: buildLadder, whaleBlock: () => new THREE.Group() };

  // ---------------------------------------------------------------- what is carried in
  const syncPaw = () => { const k = S().whale.paw; if (k) ctx.setPaw(pawThing(k), P.paw[k]); };
  function settleIn(k) { // the thing is in its place: its part of the room runs
    lit[k] = true; const m = rest[k];
    if (k === 'water') { part('whaleTongue').water.visible = true; m.rotation.z = P.pail.tip; }
    else if (k === 'ball') { m.visible = false; roll = 0; }
    else giggleAt = 0.2;
  }
  function hang(k) { const m = buildCarry(k), [x, y, z] = WHALE.drops[k]; m.position.set(x, Y + y, z); ctx.isl.ground.add(m); rest[k] = m; return m; }
  function placed() {
    clear(); on = true;
    const k = bring(S());
    for (const q of T().WHALE.THINGS) if (holds(S(), q)) { const m = hang(q); if (q === k) flights.push({ k, m, from: new THREE.Vector3(ctx.walker.x, Y + 2.3, ctx.walker.z), to: m.position.clone(), t: 0 }); else settleIn(q); }
    for (const f of flights) f.m.position.copy(f.from);
    if (k) { ctx.setPaw(null); ctx.persist(); }
  }
  function clear() {
    if (ctx.catBody) ctx.catBody.rotation.x = 0;
    for (const k of Object.keys(rest)) { rest[k].parent?.remove(rest[k]); delete rest[k]; }
    for (const k of Object.keys(lit)) delete lit[k];
    flights.length = 0; track = bounce = null; back = false; dip = dipV = 0; giggle = -1; giggleAt = 3; burstT = -1; burst.visible = false;
  }
  function unload() { clear(); on = false; }
  // Any island, once it is loaded: what is in the paw shows on Games Isle, and is left behind when the cat goes anywhere but the whale.
  function arrive() { if (ctx.isl.id === 'games') syncPaw(); else if (ctx.isl.id !== 'whale' && S().whale.paw) S().whale.paw = null; }

  // ---------------------------------------------------------------- the rides
  const here = () => [ctx.walker.x, 0, ctx.walker.z], D = WHALE.drum, drumTop = [D.x, D.y, D.z];
  function go(k, legs) { ctx.halt(); kind = k; track = new Track(legs); }
  function slide() {
    const s = WHALE.steps, L = P.slide, end = WHALE.tongue.at(-1), wet = lit.water;
    go('slide', [{ way: [here(), s[0]], ms: 200 }, ...s.slice(1).map((p, i) => ({ way: [s[i], p], ms: L.upMs, arc: L.upArc, cue: 'hop' })), { way: [s.at(-1), WHALE.tongue[0]], ms: 180, face: -2 },
      { way: WHALE.tongue, ms: wet ? L.wetMs : L.ms, ease: 'in', lean: true, cue: 'whee' }, { way: [end, WHALE.off], ms: L.offMs, arc: L.offArc, cue: wet ? 'splash' : 'hop' }]);
  }
  const drop = (from) => ({ way: [from, drumTop], ms: P.climb.fallMs, ease: 'in' });
  function climb() {
    const C = P.climb, r = WHALE.rungs, h = WHALE.hole, up = [h[0], h[1] + C.popUp, h[2]];
    go('climb', [{ way: [here(), r[0]], ms: 200 }, { way: r, ms: C.ms, lean: true, cue: 'climb' }, { way: [r.at(-1), h], ms: C.waitMs, face: 0 }, { way: [h, up], ms: C.popMs, ease: 'out', face: 0, cue: 'pop' }, { ...drop(up), face: 0 }]);
  }
  const hopOn = () => go('drum', [{ way: [here(), drumTop], ms: P.on.ms, arc: P.on.arc, cue: 'hop' }]);
  const hopOff = () => { const y = bounce ? D.y + bounce.y : D.y; bounce = null; go('off', [{ way: [[D.x, y, D.z], P.off.to], ms: P.off.ms, arc: y > D.y + 0.3 ? 0 : P.off.arc, face: 0 }]); };
  const cue = { hop: () => sfx.hop(), whee: () => sfx.leap(), climb: () => sfx.hop(), splash: () => { sfx.splash(); spray(WHALE.off, 0.3); }, pop: () => { sfx.pop(); if (lit.water) sfx.splash(); spray(WHALE.hole, 0.4); } };
  function spray([x, y, z], up) { burst.position.set(x, Y + y + up, z); burstT = 0; }
  function land(level) { dipV -= P.dip.by * (3.4 + level * 1.5) * 4; sfx.drum(level); }
  function done(x, z) { // the ride is over: the cat stands on the floor again, and the day's first ride pays
    const p = ctx.settle(x, z); ctx.walker.x = p.x; ctx.walker.z = p.z; ctx.walker.target = null; ctx.catBody.rotation.x = 0; track = null;
    const n = rode(S(), T()); if (n) { const s = ctx.toScreen(p.x, Y + 2.2, p.z); ctx.flyHearts(n, s.x, s.y); ctx.levelDone({ stars: 1 }); }
    ctx.persist();
  }
  function stand(x, y, z, yaw, tilt = 0) { ctx.walker.x = x; ctx.walker.z = z; ctx.walker.heading = yaw; ctx.cat.position.set(x, Y + y, z); ctx.cat.rotation.y = yaw; ctx.catBody.rotation.x = tilt; }
  function stepRide(dt, dtMs, inp) {
    if (track) {
      const p = track.step(dtMs); if (p.began && p.began.cue) cue[p.began.cue]();
      stand(p.x, p.y, p.z, p.yaw, p.tip * 0.8);
      if (!track.done) return;
      if (kind === 'slide') done(WHALE.off[0], WHALE.off[2]); else if (kind === 'off') done(P.off.to[0], P.off.to[2]);
      else { bounce = new Bounce(kind === 'climb' ? T().WHALE.POP : 1, T()); track = null; back = false; spin = 0; land(bounce.level); }
      return;
    }
    if (inp.back) back = true;
    const r = bounce.step(dtMs, inp.pressed && !back); if (inp.pressed && !back) sfx.tick();
    if (lit.apple) spin += dt * (4 + bounce.level); else spin *= Math.max(0, 1 - dt * 6);
    if (r) { top = Math.max(top, r.level); if (r.out || back) { land(0); hopOff(); return; } land(r.level); }
    stand(D.x, D.y + bounce.y + Math.min(0, dip) * (bounce.y < 0.25 ? 1 : 0), D.z, spin);
  }

  function act(t) {
    if (t.act === 'carry') {
      const k = pick(S(), t.q.p.gives, T()); ctx.faceThing(t); ctx.setPaw(null);
      if (k) { syncPaw(); if (k === 'water') sfx.water(); else sfx.pop(); } else sfx.drop();
      ctx.persist(); return true;
    }
    if (!on) return false;
    if (t.act === 'slide') slide(); else if (t.act === 'climb') climb(); else if (t.act === 'drum') hopOn(); else return false;
    return true;
  }
  const active = () => !track && !bounce;
  const pics = () => ({ water: CARE_ICONS.bucket, apple: ctx.icons.apple, ball: P.icons.ball, slide: SLIDE_ICON, drum: P.icons.drum, climb: P.icons.ladder, exit: '🚪' });
  const icon = (t) => (t.act === 'carry' ? pics()[t.q.p.gives] : pics()[t.act] || '');

  // ---------------------------------------------------------------- the frame (after the walker has placed the cat)
  function step(dt, dtMs, t, inp) {
    if (!on) return;
    if (track || bounce) stepRide(dt, dtMs, inp);
    const skin = part('whaleDrum').skin; dipV += (-P.dip.spring * dip - P.dip.damp * dipV) * dt; dip += dipV * dt; if (skin) skin.scale.y = Math.max(0.02, -dip);
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i], k = Math.min(1, (f.t += dtMs) / P.bringMs); f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(Math.PI * k) * P.bringArc; f.m.rotation.y = k * Math.PI * 2;
      if (k >= 1) { flights.splice(i, 1); settleIn(f.k); if (f.k === 'water') sfx.water(); else sfx.pop(); burst.position.copy(f.to); burstT = 0; }
    }
    if (burstT >= 0) {
      const B = P.burst, k = Math.min(1, (burstT += dtMs) / B.ms); burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * B.r * k, k * B.rise, Math.sin(a) * B.r * k); m.scale.setScalar(Math.max(0.001, 1.4 * Math.sin(Math.PI * k))); }); if (k >= 1) burstT = -1;
    }
    if (lit.water) stepWater(dt, t); if (lit.ball) stepMarbles(dtMs); stepGiggle(dt, dtMs);
  }
  function stepWater(dt, t) {
    const u = part('whaleTongue'), end = WHALE.tongue.at(-1); u.water.material.map.offset.y -= dt * (kind === 'slide' && track ? P.wetter : P.water);
    u.splash.forEach((m, i) => { const k = (t * 1.5 + i / u.splash.length) % 1, a = i * 2.4; m.visible = true; m.position.set(end[0] - TONGUE_AT[0] + Math.cos(a) * 0.3 + k * (0.5 + 0.4 * Math.cos(a)), end[1] + 0.1 + k * 0.6 - k * k * 1.2, end[2] - TONGUE_AT[1] + 0.1 + k * (0.7 + 0.5 * Math.sin(a))); m.scale.setScalar(Math.max(0.01, Math.sin(Math.PI * Math.min(1, k * 1.05)))); });
  }
  // Down the run, blown out through the blowhole, back into the funnel, for ever.
  function stepMarbles(dtMs) {
    const M = P.marbles, all = M.rollMs + M.blowMs, a = WHALE.run.at(-1), b = WHALE.run[0], h = WHALE.hole; roll += dtMs;
    part('whaleShell').marbles.forEach((m, i) => {
      const t0 = roll - (i * all) / 3; m.visible = t0 > 0; if (t0 <= 0) return;
      const t = t0 % all;
      if (t < M.rollMs) { m.position.set(...along(WHALE.run, t / M.rollMs)); m.rotation.z = -t * 0.006; return; }
      const k = (t - M.rollMs) / M.blowMs, up = h[1] + M.up;
      if (k < 0.45) { const u = 1 - (1 - k / 0.45) ** 2; m.position.set(a[0], a[1] + (up - a[1]) * u, a[2]); } else { const u = (k - 0.45) / 0.55; m.position.set(a[0] + (b[0] - a[0]) * u, up + (b[1] - up) * u * u, a[2] + (b[2] - a[2]) * u); }
    });
  }
  // An apple in its belly: now and then the whale shakes with laughing, and everything in it.
  function stepGiggle(dt, dtMs) {
    const G = P.giggle;
    if (giggle < 0) { if (!lit.apple || (giggleAt -= dt) > 0) return; giggle = 0; giggleAt = G.every; sfx.bubble(); }
    giggle += dtMs; const k = Math.min(1, giggle / G.ms), a = Math.sin(Math.PI * k) * G.turn, s = Math.sin((giggle / 1000) * G.hz);
    for (const q of ctx.props) if (q.p.kind !== 'exitDoor') { q.pivot.rotation.z = a * s; q.pivot.position.y = Y + Math.abs(s) * a * 5; }
    if (rest.apple) rest.apple.rotation.z = a * s * 25;
    if (k >= 1) { giggle = -1; for (const q of ctx.props) { q.pivot.rotation.z = 0; q.pivot.position.y = Y; } }
  }
  // Outside, on the island: what is in the whale shows over its blowhole. (`shown`: the paw was emptied by another show, and is free again.)
  function outside(t) {
    const q = prop('whale'); if (!q) return;
    const k = S().whale.paw; if (k && !pawThing(k).parent && !ctx.playing()) syncPaw();
    const { hole, drops, ball } = q.owned.userData.whale, wet = holds(S(), 'water'), play = holds(S(), 'ball');
    drops.forEach((m, i) => { m.visible = wet; if (!wet) return; const u = (t * 0.75 + i / drops.length) % 1, a = i * 2.4; m.position.set(hole.x + Math.cos(a) * u * 0.95, hole.y + 0.1 + 6.4 * u * (1 - u) + u * (u > 0.5 ? -0.5 * (u - 0.5) * 2 : 0), hole.z + Math.sin(a) * u * 0.95); m.scale.setScalar(0.5 + Math.sin(Math.PI * u) * 1.1); });
    ball.visible = play; if (play) { const h = Math.abs(Math.sin(t * 2.6)); ball.position.set(hole.x, hole.y + 0.2 + h * (wet ? 0.5 : 1.3) + (wet ? 1.5 : 0), hole.z); ball.rotation.set(t * 2, 0, t * 3); }
    const G = P.giggle, u = (t % G.every) / (G.ms / 1000), a = holds(S(), 'apple') && u < 1 ? Math.sin(Math.PI * u) : 0; q.pivot.rotation.x = a * Math.sin(t * G.hz) * 0.03; q.pivot.position.y = ctx.groundY(q.p.x, q.p.z) + a * Math.abs(Math.sin(t * G.hz * 0.5)) * 0.1;
  }

  function pointer(e, down) { if (down && bounce) ctx.pushAct(); }
  window.addEventListener('keydown', (e) => { if (on && bounce && e.code === 'Escape') { back = true; e.preventDefault(); e.stopPropagation(); } }, { capture: true });
  return {
    codeKinds, placed, unload, arrive, act, active, icon, step, outside, pointer,
    focus: () => null,
    tool: () => ({ icon: bounce || kind === 'drum' ? P.icons.drum : kind === 'slide' ? SLIDE_ICON : P.icons.ladder }),
    get busy() { return on && !!(track || bounce); },
    get test() { return { on, paw: S().whale.paw, in: { ...S().whale.in }, lit: Object.keys(lit), ride: track ? kind : bounce ? 'bounce' : null, leg: track ? track.i : -1, level: bounce ? bounce.level : 0, top, y: +(ctx.cat.position.y - Y).toFixed(2), flying: flights.length, inPaw: !!Object.values(carry).find((m) => m.parent), marbles: on ? part('whaleShell').marbles.filter((m) => m.visible).length : 0 }; },
  };
}
export { buildWhale, buildPump, buildCrate, buildBallBox, WHALE_VIS };
