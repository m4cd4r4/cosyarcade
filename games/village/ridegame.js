// Pebble Isle - the trail ride (phase 4), on screen. The rules are ridesim.js (Ride, finishRide); the trail and its
// logs are islands/stable.js `trail` (drawn by stableprops.js buildTrail, buildTrailLog); game.js hands this module
// what it needs (makeRide(ctx)) and calls start / press / drive / placeCat / step, as it does the stall's.
//   Mount: the cat hops up onto the saddle. The horse walks the trail by itself; the camera follows it.
//   The one button: trot or walk; while a log glows, a press jumps it. No press: the horse slows and steps over.
//   The loop's end, back in the yard: the first ride of a day pops a rosette over the horse, a heart flies up and a
//   star is won (a level end); then the cat hops down beside the horse, and the horse ambles on as before.
// The save changes once, at the loop's end; a ride half done is not saved (a reload is back in the yard, nothing lost).
import * as THREE from '../../vendor/three.module.js';
import { Ride, finishRide, jumpWindow } from './ridesim.js';
import { buildRosette } from './stableprops.js';

export const RIDE_VIS = {
  mountMs: 650, dismountMs: 600, hopH: 1.4,          // the cat's hop up onto the saddle and down beside the horse
  seat: 1.92,                                        // the cat's feet on the saddle, in the saddle's own space (the seat's top is about 2.1)
  side: 2.5,                                         // the cat lands this far to the horse's side
  turn: 5,                                           // radians per second the horse turns along the trail
  trotBob: 0.13,                                     // the horse's bounce at a trot
  pitch: 0.32,                                       // nose up taking off, down landing (radians)
  endMs: 2600,                                       // the rosette's show before the cat hops down
  rosette: { lift: 1.5, size: 1.5, spin: 1.6, popMs: 420, outMs: 500 },
  glow: { speed: 9, low: 0.35, high: 0.9 },          // the log a press would jump: its glow pulses
  clopEvery: 0.55,                                   // a hoof clop every this far along the trail (world units)
  cam: { up: 13, back: 15, portraitUp: 19, portraitBack: 23, north: [-9, -14], swing: -Math.PI / 2 },   // the camera while riding: a little steeper than walking; behind the stable (z from north[0] to north[1]) it swings round to the horse's west side, so the stable is never between it and the horse
};
const RV = RIDE_VIS;

const INK = '#1b2a49';
const svg = (body) => `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">${body}</svg>`;
// The hand button while riding (no words): jump = a log with an arc over it; trot = a horseshoe with speed lines; walk = a horseshoe.
const shoe = `<path d="M18 52 V30 Q18 12 32 12 Q46 12 46 30 V52" fill="none" stroke="#8a93a3" stroke-width="9" stroke-linecap="round"/>
  <path d="M18 52 V30 Q18 12 32 12 Q46 12 46 30 V52" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" transform="translate(0 0)"/>
  <circle cx="20" cy="30" r="1.8" fill="${INK}"/><circle cx="44" cy="30" r="1.8" fill="${INK}"/><circle cx="24" cy="18" r="1.8" fill="${INK}"/><circle cx="40" cy="18" r="1.8" fill="${INK}"/>`;
export const RIDE_ICONS = {
  jump: svg(`<path d="M8 40 Q32 -2 56 40" fill="none" stroke="#ffd84a" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 6"/>
    <path d="M50 34 L57 42 L47 44" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="10" y="44" width="44" height="13" rx="6.5" fill="#8a5a32" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="51" cy="50.5" rx="4" ry="5.5" fill="#e8c48a" stroke="${INK}" stroke-width="2"/>`),
  trot: svg(`<g transform="translate(8 0)">${shoe}</g><path d="M4 22 H14 M2 32 H12 M4 42 H14" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`),
  walk: svg(shoe),
};

export function makeRide(ctx) {
  const { sfx, voice } = ctx;
  let ride = null;                     // the Ride while riding
  let phase = null;                    // 'mount' | 'ride' | 'end' | 'dismount' | null
  let ms = 0, heading = 0, clopAt = 0, result = null;
  const hopFrom = new THREE.Vector3(), hopTo = new THREE.Vector3(), seat = new THREE.Vector3();
  const rosette = buildRosette(); rosette.visible = false; ctx.scene.add(rosette);
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);
  let rosetteMs = -1;

  const H = () => ctx.horse();
  const logProps = () => ctx.props().filter((q) => q.p.kind === 'trailLog');
  // The saddle's seat in the world (the cat sits there); falls back to over the horse's back.
  function seatPoint(out) {
    const h = H();
    if (h.saddle) { h.saddle.updateWorldMatrix(true, false); return h.saddle.localToWorld(out.set(0, RV.seat, 0.08)); }
    return out.set(h.sim.x, ctx.groundY(h.sim.x, h.sim.z) + 2.7, h.sim.z);
  }
  const ease = (k) => k * k * (3 - 2 * k);

  // Action at the saddled horse with riding open: the cat hops up.
  function start() {
    const h = H();
    if (!h || phase) return false;
    ctx.halt(); ctx.emptyPaw();
    ride = new Ride({ from: { x: h.sim.x, z: h.sim.z }, trail: ctx.isl.data.trail, tuning: ctx.isl.T, window: jumpWindow(ctx.level(), ctx.isl.T) });
    phase = 'mount'; ms = 0; heading = h.sim.heading; clopAt = 0; result = null;
    hopFrom.copy(ctx.cat.position);
    sfx.pop(); sfx.neigh();
    return true;
  }

  // The one button while riding.
  function press() {
    if (phase !== 'ride') return;
    const r = ride.press();
    if (r === 'jump') sfx.pop(); else if (r === 'trot' || r === 'walk') sfx.clop();
  }

  // The horse on the trail (called in place of Horse.step while riding): its place, heading and stride.
  function drive(dt) {
    const s = H().sim;
    if (phase === 'ride') {
      const e = ride.step(dt);
      if (e.landed) { sfx.thud(); }
      if (e.stepped) sfx.clop();
      if (ride.jumping && !drive.wasJumping) sfx.leap();
      drive.wasJumping = ride.jumping;
      if (ride.s - clopAt >= RV.clopEvery * (ride.gait === 'trot' ? 1.6 : 1)) { clopAt = ride.s; if (!ride.jumping) sfx.clop(); }
      if (e.finished) finish();
    }
    const p = ride.at();
    const want = phase === 'mount' ? ride.at(Math.min(ride.len, 1.5)).heading : phase === 'end' || phase === 'dismount' ? 0 : p.heading;   // home: it turns to face the child for the rosette
    let d = want - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    heading += Math.sign(d) * Math.min(Math.abs(d), RV.turn * dt);
    const moved = Math.hypot(p.x - s.x, p.z - s.z);
    s.x = p.x; s.z = p.z; s.heading = heading;
    s.speed = phase === 'ride' ? ride.speed : 0;
    s.walked += moved;
    s.goal = null; s.greeting = false;
  }
  drive.wasJumping = false;

  // The rise off the trail (a jump, a step over, the trot's bounce) and the nose up or down.
  function lift() {
    if (!ride || phase !== 'ride') return 0;
    const bob = ride.gait === 'trot' && !ride.jumping ? Math.abs(Math.sin(H().sim.walked / 1.1 * Math.PI)) * RV.trotBob : 0;
    return ride.lift + bob;
  }
  function pitch() {
    if (!ride || phase !== 'ride') return 0;
    const g = ride.logs.find((l) => l.how === 'jump' && ride.s >= l.from && ride.s < l.to);
    return g ? -Math.cos(Math.PI * (ride.s - g.from) / (g.to - g.from)) * RV.pitch : 0;
  }

  function finish() {
    result = finishRide(ctx.state, ctx.isl.T);
    ctx.persist();
    phase = 'end'; ms = 0;
    const h = H(), top = ctx.groundY(h.sim.x, h.sim.z) + h.thing.q.top;
    if (result.rosette) {
      rosette.visible = true; rosetteMs = 0;
      rosette.position.set(h.sim.x, top + RV.rosette.lift, h.sim.z);
      burst.visible = true; burst.position.copy(rosette.position); burst.userData.t = 0;
      sfx.fanfare();
      ctx.flyHearts(result.hearts, ctx.toScreen(h.sim.x, top, h.sim.z));
    } else sfx.neigh();
    voice.say('v.horse.ride');
    ctx.levelDone({ stars: result.stars });              // the loop is a level: the first of the day is worth a star
  }

  // The cat: on the saddle while riding, hopping up or down at either end. Called after the game has placed it.
  function placeCat() {
    if (!phase) return;
    const h = H(), cat = ctx.cat;
    seatPoint(seat);
    if (phase === 'mount') {
      const k = ease(Math.min(1, ms / RV.mountMs));
      cat.position.lerpVectors(hopFrom, seat, k); cat.position.y += Math.sin(k * Math.PI) * RV.hopH;
    } else if (phase === 'dismount') {
      const k = ease(Math.min(1, ms / RV.dismountMs));
      cat.position.lerpVectors(seat, hopTo, k); cat.position.y += Math.sin(k * Math.PI) * RV.hopH;
    } else cat.position.copy(seat);
    cat.rotation.y = h.sim.heading;
    const w = ctx.walker;                                  // the walker goes along under the cat (the camera's light, the save)
    w.x = h.sim.x; w.z = h.sim.z; w.heading = h.sim.heading; w.target = null;
  }

  function step(dt, dtMs, t) {
    if (rosette.visible) {
      const R = RV.rosette;
      rosetteMs += dtMs;
      const out = phase === 'dismount' || !phase ? Math.min(1, ms / R.outMs) : 0;
      const k = Math.min(1, rosetteMs / R.popMs), s = R.size * (k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 6) : 1) * (1 - out);
      rosette.scale.setScalar(Math.max(0.001, s));
      rosette.rotation.y = Math.sin(t * R.spin) * 0.5;
      const h = H(); if (h) rosette.position.set(h.sim.x, ctx.groundY(h.sim.x, h.sim.z) + h.thing.q.top + R.lift + out * 1.5, h.sim.z);
      if (out >= 1) rosette.visible = false;
    }
    if (burst.visible) {
      const k = (burst.userData.t += dtMs) / 900;
      burst.children.forEach((m, i) => { const a = i / burst.children.length * Math.PI * 2 + k * 2; m.position.set(Math.cos(a) * (0.6 + k * 1.6), k * 1.2, Math.sin(a) * (0.6 + k * 1.6)); m.scale.setScalar(Math.max(0.001, 1 - k)); });
      if (k >= 1) burst.visible = false;
    }
    // the log a press would jump glows
    const next = ride && phase === 'ride' && ride.inWindow() ? ride.next : null;
    for (const q of logProps()) {
      const glow = next && Math.hypot(q.p.x - next.x, q.p.z - next.z) < 0.01;
      const u = q.owned.userData;
      u.bark.emissive.copy(u.glow).multiplyScalar(glow ? RV.glow.low + (RV.glow.high - RV.glow.low) * (0.5 + 0.5 * Math.sin(t * RV.glow.speed)) : 0);
    }
    if (!phase) return;
    ms += dtMs;
    if (phase === 'mount' && ms >= RV.mountMs) { phase = 'ride'; ms = 0; }
    else if (phase === 'end' && ms >= RV.endMs) {
      phase = 'dismount'; ms = 0;
      const h = H(), side = { x: Math.cos(h.sim.heading), z: -Math.sin(h.sim.heading) };
      const p = ctx.settle(h.sim.x + side.x * RV.side, h.sim.z + side.z * RV.side);
      hopTo.set(p.x, ctx.groundY(p.x, p.z), p.z);
      sfx.pop();
    } else if (phase === 'dismount' && ms >= RV.dismountMs) {
      const h = H(), w = ctx.walker;
      w.x = hopTo.x; w.z = hopTo.z; w.heading = Math.atan2(h.sim.x - hopTo.x, h.sim.z - hopTo.z); w.target = null;
      h.sim.restS = h.sim.pause(); h.sim.goal = null;
      phase = null; ride = null;
      ctx.persist();
    }
  }

  // The camera's swing round the horse (radians about y, 0 = from the south as when walking): behind the stable the
  // camera comes round to the west, the way the horse is heading there, so it sees the horse coming and the stable
  // stays out of the way. Eased in and out by how far north the horse is.
  function camYaw() {
    const h = H(), [a, b] = RV.cam.north;
    if (!h || !phase) return 0;
    const k = Math.max(0, Math.min(1, (h.sim.z - a) / (b - a)));
    return k * k * (3 - 2 * k) * RV.cam.swing;
  }

  function unload() {
    phase = null; ride = null; rosette.visible = false; burst.visible = false;
  }

  // The hand button: what a press does now.
  function icon() {
    if (phase !== 'ride') return null;
    return ride.inWindow() ? RIDE_ICONS.jump : ride.gait === 'walk' ? RIDE_ICONS.trot : RIDE_ICONS.walk;
  }

  return {
    start, press, drive, placeCat, step, unload, icon, lift, pitch, camYaw,
    get on() { return !!phase; },
    get riding() { return phase === 'ride'; },
    get test() {
      return {
        on: !!phase, phase, gait: ride ? ride.gait : null, s: ride ? +ride.s.toFixed(2) : 0, len: ride ? +ride.len.toFixed(2) : 0,
        window: !!ride && phase === 'ride' && ride.inWindow(), next: ride ? ride.logs.indexOf(ride.next) : -1,
        logs: ride ? ride.logs.map((l) => l.how) : [], lift: ride ? +ride.lift.toFixed(3) : 0, jumping: !!ride && ride.jumping,
        rosette: rosette.visible, result, seat: phase ? { x: +seat.x.toFixed(2), y: +seat.y.toFixed(2), z: +seat.z.toFixed(2) } : null,
        glowing: logProps().filter((q) => q.owned.userData.bark.emissive.r > 0).map((q) => q.p.id),
      };
    },
  };
}
