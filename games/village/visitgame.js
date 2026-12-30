// Pebble Isle - a friend sails home with the cat (audit item 14), on screen. The rules are visitsim.js; the crossing seats it in the boat
// (looks/voyage.js, `rider`); game.js hands this module what it needs, as it does the village's.
//   On Home Isle it trots after the cat, in the cat's own footsteps. Through the door it dashes off (up the stairs, if its fun is up
//   there) and gets up to something silly: SHOWS below, one per visitsim.js SCENES. Action at it, or at the furniture it is in, joins
//   in: the cat has a go too, the first time for a heart. After that the bed, the bath and the sofa are the cat's again and the friend
//   stands by; the others can be played as often as the child likes.
import * as THREE from '../../vendor/three.module.js';
import { cartoon, disposeOwned } from '../../shared/toon.js';
import { standing } from './cafegame.js';
import { SCENES, invite, visitor, joinIn } from './visitsim.js';
import { HOUSE_VIS, buildToy, buildNightcap } from './houseprops.js';
import { buildHorseRound, animateHorseRound } from './horse.js';
import { toyOf, toysOut } from './housesim.js';
import { TUNING } from './sim.js';

export const VISIT_PLAY = {
  icon: '👋',
  follow: { back: 2.1, horse: 3.6, speed: 9.5, step: 0.25, keep: 40, hopH: 0.28, stride: 1.5 },   // how far behind the cat it trots; its place is on the cat's own path
  dash: { speed: 6.5, hopH: 0.5, stride: 1.6, from: { x: 0.3, z: 3.9 }, turn: { x: 4.2, z: 3.2 }, stairs: { x: 9.6, z: 2.4 } },   // indoors: in at the door and off, round the table's front to the stairs
  leaveMs: 620, leaveH: 1.7,                    // out of the bed, the bath or the sofa to where it stands
  duetMs: 2000, hops: 4, hopH: 0.75,            // the cat and its friend hop turn about
  bounceMs: 2800, bounces: 5, bounceH: 1.5,     // the two of them on the bed or the sofa
  toy: 0.78, toyMs: 1500, restackMs: 700,       // the tower: the toys' size; how long they lie about; how long the next tower takes
  pots: [[-0.72, 0.1, 0.5], [0.72, 0.1, 0.4]], beatMs: 520, earshot: 6,   // the drums: x, z, radius; a hop each beat; how near the cat must be to hear every beat
  sheetMs: 900, sheetBackMs: 1500,
  snore: { r: 0.3, ms: 2600 },
  burst: { ms: 800, r: 1.3, rise: 1.2 },
  cam: { y: 1.5, d: 12.5 }, beside: 1.75, glide: 7,   // joining in: the camera comes in on the two of them, and the cat goes beside its friend, facing the viewer
};
const P = VISIT_PLAY, Y = HOUSE_VIS.floorY, TAU = Math.PI * 2;
const clamp = (k) => Math.max(0, Math.min(1, k)), ease = (k) => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k;
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const hopOf = (k, n) => Math.abs(Math.sin(k * Math.PI * n));

// The top of a critter's head (or its crest): where a hat goes. In the group's own space, the mesh standing in it.
export function crown(g, m) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), v = new THREE.Vector3(), all = [];
  m.traverse((o) => { if (!o.isMesh || o.userData.outline || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position, M = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(M); all.push([v.x, v.y, v.z]); } });
  const top = Math.max(...all.map((a) => a[1])), near = all.filter((a) => a[1] > top - 0.12);
  return new THREE.Vector3(near.reduce((s, a) => s + a[0], 0) / near.length, top, near.reduce((s, a) => s + a[2], 0) / near.length);
}
function upturnedPot(r, colour) {
  const g = new THREE.Group(), h = r * 1.25;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, h, 24), mat(colour)); wall.position.y = h / 2; g.add(wall);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.09, 8, 28), mat(HOUSE_VIS.kitchen.potRim)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; g.add(rim);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(r * 0.24, r * 0.08, 8, 14), mat(HOUSE_VIS.kitchen.potRim)); e.position.set(s * r * 1.02, h * 0.45, 0); g.add(e); }
  g.userData.h = h;
  return cartoon(g);
}
// A sheet off the washing line over somebody: a dome with a wavy hem and two round eyes.
function sheet(r, h) {
  const N = 40, R = 14, pos = [], idx = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
    const k = i / R, a = (j / N) * TAU, dome = Math.min(1, k / 0.38), wave = clamp((k - 0.4) / 0.6);
    const rad = r * (dome < 1 ? Math.sin(dome * Math.PI / 2) * 0.72 : 0.72 + wave * 0.32) * (1 + wave * 0.1 * Math.sin(a * 7)), y = dome < 1 ? h - (1 - Math.cos(dome * Math.PI / 2)) * h * 0.3 : mix(h * 0.7, 0.05 + 0.06 * Math.sin(a * 7), (k - 0.38) / 0.62);
    pos.push(Math.cos(a) * rad, y, Math.sin(a) * rad);
    if (i < R && j < N) { const q = i * (N + 1) + j; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat(0xfbfbff, { side: THREE.DoubleSide })));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 14, 10), mat(0x23233a)); e.scale.set(0.8, 1.25, 0.45); e.position.set(s * r * 0.27, h * 0.74, r * 0.71); g.add(e); }
  return cartoon(g);
}
function bubble(r, alpha) {
  const g = new THREE.Group(), skin = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: alpha, roughness: 0.15, depthWrite: false }));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); dot.position.set(-r * 0.42, r * 0.5, r * 0.66);
  for (const m of [skin, dot]) Object.assign(m.userData, { noToon: true, noOutline: true });
  g.add(skin, dot); return g;
}

export function makeVisit(ctx) {
  const { sfx } = ctx, S = () => ctx.state, V = () => S().visit;
  const scene = () => SCENES[V().scene], prop = (kind) => ctx.props().find((q) => q.p.kind === kind);
  let f = null;                          // the friend in view: { g (at its feet), m, h, air, wide, horse, phase }
  let mode = 'none';                     // follow | dash | show | duet | by (standing by)
  let show = null, thing = null, dash = null, duet = null, rider = null;
  const trail = [];
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);
  let burstT = -1;
  const sparkle = (x, y, z) => { burst.position.set(x, y, z); burstT = 0; };

  function make(id) {
    const g = new THREE.Group();
    if (id === 'horse') { const m = cartoon(buildHorseRound(S().horse.coat), { rim: true }); g.add(m); ctx.dressHorse(m); m.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; }); return { g, m, h: 3.2, air: 0, wide: 2, horse: true, phase: 0, walk: 0, id }; }
    const s = standing(id, S()); s.m.position.y = s.air; g.add(s.m);
    return { g, ...s, horse: false, phase: 0, walk: 0, id };
  }
  const drop = (o) => { if (!o) return; o.g.parent?.remove(o.g); disposeOwned(o.g); };
  const pose = (dt, t, hop = 0) => { if (f.horse) animateHorseRound(f.m, t, f.phase, f.walk); else f.m.userData.tick?.(t, hop); };
  const face = (x, z, k = 1) => { const want = Math.atan2(x - f.g.position.x, z - f.g.position.z), d = Math.atan2(Math.sin(want - f.g.rotation.y), Math.cos(want - f.g.rotation.y)); f.g.rotation.y += d * Math.min(1, k); };

  // ---------------------------------------------------------------- the boat
  // The cat sets sail: does somebody hop aboard? (game.js startSail; the sail itself is sim.js sailTo)
  function sailing(to) {
    const from = ctx.isl.id, id = invite(S(), from, to, ctx.isl.T);
    drop(rider); rider = null;
    if (!id) return;
    ctx.away(id);
    if (!ctx.looks) return;              // the plain crossing is a picture of the sea: the friend is on the shore when it clears
    rider = make(id); rider.swims = rider.horse; rider.land = { x: ctx.walker.x, y: 0, z: ctx.walker.z }; rider.g.visible = false;
    rider.step = 0; ctx.scene.add(rider.g);
  }

  // ---------------------------------------------------------------- each scene as it loads
  function placed() {
    clear();
    const id = visitor(S());
    if (!id) return;
    const where = ctx.isl.id;
    if (where === 'home' && !V().inside) {
      f = make(id); mode = 'follow';
      const w = ctx.walker, p = ctx.settle(w.x + (f.horse ? 2.6 : 1.5), w.z + 0.4);
      f.g.position.set(p.x, ctx.groundY(p.x, p.z), p.z); f.at = { x: p.x, z: p.z };
      if (rider) { rider.land = { x: p.x, y: f.g.position.y, z: p.z }; f.g.visible = false; }
      ctx.scene.add(f.g);
      return;
    }
    if (where !== 'house' && where !== 'upstairs') return;
    const up = scene().floor === 'upstairs';
    if (where === 'house' && !V().inside) {
      V().inside = true;
      if (!scene().horse) {
        f = make(id); mode = 'dash';
        const D = P.dash, to = scene().host && !up ? hostSpot() : scene().at;
        const pts = up ? [D.from, D.turn, D.stairs] : [D.from, { x: to.x, z: Math.max(to.z, scene().host ? 0.4 : to.z) }];
        dash = { pts, i: 1, up };
        f.g.position.set(D.from.x, Y, D.from.z); ctx.isl.ground.add(f.g); sfx.hop();
        return;
      }
    }
    if (where !== scene().floor) return;
    f = make(id); ctx.isl.ground.add(f.g);
    if (scene().host && V().joined) standBy(); else begin();
    ctx.resolid();
  }
  function clear() {
    if (show) { show.end?.(); for (const o of show.own) { o.parent?.remove(o); disposeOwned(o); } }
    show = null; dash = null; duet = null; trail.length = 0; burstT = -1; burst.visible = false;
    if (thing && ctx.isl) { const i = ctx.isl.things.indexOf(thing); if (i >= 0) ctx.isl.things.splice(i, 1); }
    thing = null; drop(f); f = null; mode = 'none';
  }
  const hostSpot = () => { const q = ctx.props().find((o) => o.p.id === scene().host); return { x: q.p.x, z: q.p.z }; };
  function addThing(top, r = 0.7) { const a = scene().at; thing = { id: 'visitor', act: 'visitor', x: a.x, z: a.z, r, also: [], q: { p: { kind: 'visitor', r, ring: r + 0.35, solid: !f.horse }, top } }; ctx.isl.things.push(thing); }
  // Something the cat walks round: the friend on its own feet, once it stands there.
  function solids() {
    if (!f || !['show', 'by', 'duet'].includes(mode) || f.horse || (mode !== 'by' && scene().host)) return [];
    return [{ id: 'visitorSolid', kind: 'visitor', x: scene().at.x, z: scene().at.z, r: V().scene === 'drums' ? 1.0 : 0.65, solid: true }];
  }
  function begin() {
    mode = 'show'; f.g.rotation.set(0, 0, 0); f.g.scale.setScalar(1);
    show = { own: [], t: 0, ...SHOWS[V().scene]() };
    if (!scene().host) addThing(show.top ?? f.h + 0.2, V().scene === 'drums' ? 1.0 : 0.7);
  }
  function standBy() {
    mode = 'by'; const a = scene().at;
    f.g.position.set(a.x, Y, a.z); f.g.rotation.set(0, 0, 0); f.g.scale.setScalar(1);
    addThing(f.h + 0.2);
  }
  const own = (o, parent = ctx.isl.ground) => { parent.add(o); pending.own.push(o); return o; };
  const pending = { own: [] };           // what a show makes while it is being made
  const keep = () => pending.own.splice(0);
  function hat(o, sink = 0.1, tip = 0) { const c = crown(f.g, f.m); o.position.set(c.x, c.y - sink, c.z); o.rotation.z = tip; f.g.add(o); return o; }

  // ---------------------------------------------------------------- what it gets up to
  // Each: made when the friend gets there. idle(dt, dtMs, t) every frame; join() when the cat joins in; own: what goes with it.
  const SHOWS = {
    tower() {
      const a = scene().at, out = toysOut(S()), all = ['block', 'car', 'ball', 'duck', 'boat', 'star'].filter((id) => toyOf(id, TUNING)), free = all.filter((id) => !out.includes(id));
      const ids = (free.length >= 3 ? free : all).slice(0, 4), pivot = new THREE.Group(), toys = [];
      f.g.position.set(a.x, Y, a.z);
      const c = crown(f.g, f.m); pivot.position.set(c.x, c.y - 0.04, c.z); f.g.add(pivot);
      let parent = pivot, y = 0;
      for (const id of ids) { const j = new THREE.Group(), m = buildToy(id, toyOf(id, TUNING).colour); j.position.y = y; m.scale.setScalar(P.toy); parent.add(j); j.add(m); y = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).y * 0.96; toys.push({ j, m, v: null, r: 0 }); parent = j; }
      let fell = -1;
      return {
        own: keep(), top: f.h + ids.length * 0.55 + 0.3,
        idle(dt, dtMs, t) {
          const up = fell < 0 ? 1 : clamp((fell - P.toyMs) / P.restackMs);
          f.g.position.x = a.x + Math.sin(t * 1.7) * 0.12 * up; f.g.rotation.z = Math.sin(t * 1.7 + 0.6) * 0.035 * up; face(ctx.walker.x, ctx.walker.z, dt * 3);
          if (fell >= 0) {
            fell += dtMs;
            for (const q of toys) {
              if (fell < P.toyMs) { q.v.y -= 15 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < 0.02) { q.p.y = 0.02; if (q.v.y < -1.2) { q.v.y *= -0.52; if (q.v.y > 1.5) sfx.pop(); } else q.v.y = 0; q.v.x *= 0.7; q.v.z *= 0.7; } q.m.position.copy(q.j.worldToLocal(f.g.parent.localToWorld(q.p.clone().add(new THREE.Vector3(a.x, Y, a.z))))); q.m.rotation.x += q.v.x * dt * 2; q.m.rotation.z -= q.v.z * dt * 2; } else { q.m.position.lerp(ZERO, Math.min(1, dt * 9)); q.m.rotation.x *= 1 - Math.min(1, dt * 9); q.m.rotation.z *= 1 - Math.min(1, dt * 9); }
            }
            if (fell > P.toyMs + P.restackMs) { fell = -1; for (const q of toys) { q.m.position.set(0, 0, 0); q.m.rotation.set(0, 0, 0); } sfx.pop(); }
          }
          for (const [i, q] of toys.entries()) q.j.rotation.z = up * Math.sin(t * 1.7 - 0.5 - i * 0.45) * 0.09;
        },
        join() {
          if (fell >= 0) return;
          fell = 0; sfx.swish();
          toys.forEach((q, i) => { const w = q.m.getWorldPosition(new THREE.Vector3()); q.p = f.g.parent.worldToLocal(w).sub(new THREE.Vector3(a.x, Y, a.z)); const an = i * 2.1 + 0.4; q.v = new THREE.Vector3(Math.cos(an) * 1.9, 2.4 + i * 0.7, Math.sin(an) * 1.2 + 0.8); });
        },
      };
    },
    drums() {
      const a = scene().at, pots = P.pots.map(([x, z, r], i) => { const p = own(upturnedPot(r, i ? 0xd98a4a : HOUSE_VIS.kitchen.pot)); p.position.set(a.x + x, Y, a.z + z); return p; });
      f.g.position.set(a.x + P.pots[0][0], Y + pots[0].userData.h, a.z);
      const c = crown(f.g, f.m), hatPot = upturnedPot(0.34, 0x5a6a80); hatPot.position.set(c.x, c.y - 0.2, c.z); hatPot.rotation.z = 0.16; f.g.add(hatPot);
      let beat = -1;
      return {
        own: keep(), top: f.h + 1.2,
        idle(dt, dtMs, t) {
          const u = show.t / P.beatMs, n = Math.floor(u), k = u - n, i = n % 2, from = pots[i], to = pots[1 - i], hy = Math.sin(k * Math.PI) * 0.75;
          f.g.position.set(mix(from.position.x, to.position.x, k), Y + mix(from.userData.h, to.userData.h, k) + hy, mix(from.position.z, to.position.z, k));
          f.g.rotation.y = Math.sin(u * Math.PI / 2) * 0.3;
          from.scale.y = 1 - 0.22 * (1 - k) ** 5;
          if (n !== beat) { beat = n; if (duet || Math.hypot(ctx.walker.x - a.x, ctx.walker.z - a.z) < P.earshot) (i ? sfx.chop : sfx.thud)(); }
        },
        join() { },
      };
    },
    ghost() {
      const a = scene().at, r = Math.max(0.85, Math.min(1.25, f.wide * 0.5 + 0.2)), s = own(sheet(r, f.h + 0.3));
      f.g.position.set(a.x, Y, a.z); f.m.visible = false; let off = -1;
      return {
        own: keep(), top: f.h + 0.6,
        end() { f.m.visible = true; },
        idle(dt, dtMs, t) {
          if (off >= 0) off += dtMs;
          const up = off < 0 ? 0 : off < P.duetMs ? ease(clamp(off / P.sheetMs)) : 1 - ease(clamp((off - P.duetMs - 400) / P.sheetBackMs));
          f.m.visible = off >= 0; s.visible = up < 0.98;
          const drift = off < 0 ? 1 : 0;
          s.position.set(a.x + Math.sin(t * 0.9) * 0.3 * drift - up * 1.4, Y + 0.1 + Math.sin(t * 2.1) * 0.09 * drift + up * 3.4, a.z);
          s.rotation.set(0, Math.sin(t * 0.7) * 0.4 * drift, up * 1.1 + Math.sin(t * 1.8) * 0.05 * drift); s.scale.setScalar(1 - up * 0.55);
          if (!duet && f.m.visible) face(ctx.walker.x, ctx.walker.z, dt * 5);
          if (off > P.duetMs + 400 + P.sheetBackMs) { off = -1; f.g.rotation.y = 0; sfx.swish(); }
        },
        join() { if (off < 0) { off = 0; sfx.swish(); } },
      };
    },
    bed() {
      const q = prop('catBed'), len = f.h;
      f.g.position.set(q.p.x, Y + 0.95 + f.wide * 0.14, q.p.z - 2.1 + len); f.g.rotation.set(-Math.PI / 2, 0, 0);
      const nose = own(bubble(P.snore.r, 0.5)); hat(buildNightcap(), 0.14, 0.1);
      return {
        own: keep(), spot: { x: q.p.x, z: q.p.z - 0.4, y: Y + 0.9 },
        idle(dt, dtMs, t) {
          const k = (show.t % P.snore.ms) / P.snore.ms, puff = k < 0.72 ? ease(k / 0.72) : Math.max(0, 1 - (k - 0.72) / 0.1);
          f.m.scale.z = f.m.scale.x * (1 + 0.07 * Math.sin(k * TAU)); shut(true);
          nose.position.set(q.p.x + 0.12, f.g.position.y + f.wide * 0.42 + 0.2 + puff * P.snore.r, q.p.z - 2.1 + Math.min(0.75, len * 0.3)); nose.scale.setScalar(Math.max(0.01, puff));
        },
        join() { nose.visible = false; shut(false); f.m.scale.z = f.m.scale.x; sfx.pop(); },
      };
    },
    bath() {
      const q = prop('bath'), foam = [], duck = buildToy('duck', 'yellow');
      f.g.position.set(q.p.x, Y + 0.32, q.p.z); duck.scale.setScalar(0.75); hat(duck, 0.06);
      for (let i = 0; i < 9; i++) { const b = own(bubble(0.2 + (i % 3) * 0.09, 0.8)); const s = i / 8 * 2 - 1; b.position.set(q.p.x + s * 1.1, Y + 1.0 + (i % 2) * 0.12, q.p.z + (i % 2 ? 0.42 : -0.1)); foam.push(b); }
      const nose = own(bubble(P.snore.r, 0.5));
      return {
        own: keep(), spot: null,
        idle(dt, dtMs, t) {
          const k = (show.t % P.snore.ms) / P.snore.ms, puff = k < 0.72 ? ease(k / 0.72) : Math.max(0, 1 - (k - 0.72) / 0.1);
          f.g.position.y = Y + 0.32 + Math.sin(t * 1.6) * 0.05; f.g.rotation.z = 0.14 + Math.sin(t * 0.8) * 0.05; shut(true);
          foam.forEach((b, i) => { b.scale.setScalar(1 + Math.sin(t * 1.4 + i) * 0.08); });
          nose.position.set(q.p.x + 0.25, f.g.position.y + f.h * 0.72 + puff * 0.2, q.p.z + f.wide * 0.4 + 0.15); nose.scale.setScalar(Math.max(0.01, puff));
        },
        join() { nose.visible = false; shut(false); sfx.splash(); foam.forEach((b, i) => { const v = b.position.clone(); fly.push({ m: b, v: new THREE.Vector3((v.x - q.p.x) * 2.4, 4 + (i % 3), 2 + (i % 2) * 2), t: 0 }); }); },
      };
    },
    sofa() {
      const q = prop('sofa'), y = Y + 1.0;
      let n = -1;
      return {
        own: keep(), spot: { x: q.p.x, z: q.p.z + 0.15, y },
        idle(dt, dtMs, t) {
          const u = show.t / 760, k = u % 1;
          f.g.position.set(q.p.x + Math.sin(u * Math.PI) * 1.1, y + Math.sin(k * Math.PI) * 1.15, q.p.z + 0.15); f.g.rotation.y = Math.sin(u * Math.PI / 2) * 0.5;
          const sq = 1 - 0.18 * (1 - Math.sin(k * Math.PI)) ** 4; f.g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
          if (Math.floor(u) !== n) { n = Math.floor(u); if (Math.hypot(ctx.walker.x - q.p.x, ctx.walker.z - q.p.z) < P.earshot) sfx.hop(); }
        },
        join() { f.g.scale.setScalar(1); },
      };
    },
    window() {
      const x = HOUSE_VIS.window.at[1], z = ctx.isl.T.ROOM.z0;
      f.g.position.set(x, Y - 0.35, z - 1.15);
      let nuz = 0;
      return {
        own: keep(), top: 3.6,
        idle(dt, dtMs, t) { nuz += ((duet ? 1 : 0) - nuz) * Math.min(1, dt * 5); const look = clamp(Math.sin(t * 0.5) * 2 - 0.6); animateHorseRound(f.m, t, 0, 0, look * 0.22 * (1 - nuz), nuz * 0.8); f.g.rotation.y = Math.sin(t * 0.6) * 0.12; },
        join() { sfx.neigh(); },
      };
    },
  };
  const ZERO = new THREE.Vector3(), fly = [];
  // Its eyes: the small dark parts of its head, flattened to a line while it sleeps (after its own idle, which blinks them).
  function shut(on) {
    if (!f.eyes) { f.eyes = []; const hsl = {}; f.m.traverse((o) => { if (!o.isMesh || !o.userData.noOutline || !o.material.color) return; o.material.color.getHSL(hsl); if (hsl.l < 0.12 && o.scale.y < 0.25) f.eyes.push([o, o.scale.y]); }); }
    for (const [o, y] of f.eyes) o.scale.y = on ? y * 0.14 : y;
  }

  // ---------------------------------------------------------------- joining in
  const isHere = (t) => t === thing || (mode === 'show' && scene().host && t.id === scene().host);
  const active = () => true;
  const icon = (t) => (f && isHere(t) ? P.icon : null);
  function act(t) {
    if (!f || !isHere(t)) return false;
    if (duet) return true;
    ctx.halt(); ctx.faceThing(f.horse ? { x: scene().at.x, z: scene().at.z } : { x: f.g.position.x, z: f.g.position.z });
    const w = ctx.walker, r = joinIn(S(), ctx.isl.T), spot = mode === 'show' && show.spot;
    duet = { t: 0, ms: spot ? P.bounceMs : P.duetMs, spot, from: { x: w.x, y: Y, z: w.z }, me: f.g.position.clone(), roll: f.g.rotation.x, yaw: Math.atan2(Math.sin(f.g.rotation.y), Math.cos(f.g.rotation.y)), beat: -1, leaves: mode === 'show' && !!scene().host, r };
    if (!spot) { const c = f.horse ? scene().at : f.g.position, wide = V().scene === 'drums' ? 0.75 : 0, side = f.horse ? 1 : w.x >= c.x ? 1 : -1, a = [side, -side].map((s) => ctx.settle(c.x + s * (P.beside + wide), duet.leaves ? c.z + 1.9 : Math.max(c.z, scene().at.z) + (f.horse ? 1.75 : 0.35))).sort((p, q) => Math.hypot(p.x - w.x, p.z - w.z) - Math.hypot(q.x - w.x, q.z - w.z)); duet.beside = a[0]; }
    if (mode === 'show') show.join();
    ctx.persist();
    return true;
  }
  function endDuet() {
    const r = duet.r, leaves = duet.leaves;
    duet = null;
    if (leaves) { for (const o of show.own) { if (!fly.some((q) => q.m === o)) { o.parent?.remove(o); disposeOwned(o); } } show = null; standBy(); ctx.resolid(); }
    if (r.first) { const p = f.g.position, s = ctx.toScreen(scene().at.x, Y + f.h, scene().at.z); ctx.flyHearts(r.hearts, s.x, s.y); sfx.heart(); sparkle(p.x, Y + f.h * 0.6, p.z); ctx.levelDone({ stars: 1 }); }
  }
  function stepDuet(dt, dtMs, t) {
    const D = duet, a = scene().at; D.t += dtMs;
    const k = clamp(D.t / D.ms), out = D.leaves ? clamp((D.t - (D.ms - P.leaveMs)) / P.leaveMs) : 0, beat = Math.floor(k * (D.spot ? P.bounces : P.hops * 2));
    if (beat !== D.beat && k < 1) { D.beat = beat; sfx.hop(); }
    if (D.spot) {                                           // the two of them on the bed or the sofa
      const inn = clamp(D.t / 380), n = P.bounces, b = Math.sin(((k * n) % 1) * Math.PI);
      if (out <= 0) f.g.position.set(mix(D.me.x, D.spot.x + 0.75, inn), mix(D.me.y, D.spot.y, inn) + b * P.bounceH, mix(D.me.z, D.spot.z, inn));
      f.g.rotation.set(mix(D.roll, 0, ease(inn)), k > 0.4 && k < 0.6 ? (k - 0.4) * 5 * TAU : 0, 0);
    } else if (D.leaves) {                                  // out of the bath in one leap, streaming
      if (out <= 0) { f.g.position.y = D.me.y + hopOf(k, 6) * 0.5; f.g.rotation.z = Math.sin(D.t / 40) * 0.12; }
    } else if (!f.horse && V().scene !== 'drums') { f.g.position.y = Y + hopOf(k, P.hops) * P.hopH; f.g.rotation.y = D.yaw * (1 - Math.min(1, k * 4)) + (V().scene === 'ghost' ? ease(k) * TAU : 0); }
    if (D.beside) { const w = ctx.walker, g = Math.min(1, dt * P.glide); w.x += (D.beside.x - w.x) * g; w.z += (D.beside.z - w.z) * g; w.heading += Math.atan2(Math.sin((f.horse ? Math.PI * 0.8 : 0) - w.heading), Math.cos((f.horse ? Math.PI * 0.8 : 0) - w.heading)) * g; }
    if (out > 0) { if (!D.off) D.off = f.g.position.clone(); const e = out; f.g.position.set(mix(D.off.x, a.x, e), mix(D.off.y, Y, e) + Math.sin(e * Math.PI) * P.leaveH, mix(D.off.z, a.z, e)); f.g.rotation.set(0, 0, 0); }
    if (D.t >= D.ms) endDuet();
  }
  // The cat's part of it (after game.js has put the cat where it walks).
  function placeCat() {
    if (!duet) return;
    const D = duet, c = ctx.cat, k = clamp(D.t / D.ms);
    if (D.spot) {
      const inn = ease(clamp(D.t / 380)), back = ease(clamp((D.t - (D.ms - 420)) / 420)), on = inn * (1 - back), b = Math.sin(((k * P.bounces + 0.5) % 1) * Math.PI);
      c.position.set(mix(D.from.x, D.spot.x - 0.75, on), mix(D.from.y, D.spot.y, on) + b * P.bounceH * on + Math.sin(inn * Math.PI) * 0.8 * (1 - back), mix(D.from.z, D.spot.z, on));
      c.rotation.y = mix(c.rotation.y, 0, on) + (k > 0.4 && k < 0.6 ? (k - 0.4) * 5 * TAU : 0);
    } else if (f.horse) c.position.y += hopOf(k, 2) * 0.35;
    else c.position.y += Math.abs(Math.sin(k * Math.PI * P.hops + Math.PI / 2)) * P.hopH * Math.min(1, D.t / 200) * Math.min(1, (D.ms - D.t) / 200);
  }

  // ---------------------------------------------------------------- every frame
  function trot(dt, t, tx, tz, speed, V1) { // towards a point, hopping; how far is left
    const p = f.g.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), go = Math.min(d, speed * dt);
    if (d > 0.02) { p.x += dx / d * go; p.z += dz / d * go; face(tx, tz, dt * 10); }
    const fast = d > 0.05 ? 1 : 0; f.walk += (fast - f.walk) * Math.min(1, dt * 9); f.phase += go / V1.stride * Math.PI;
    return { left: d - go, hop: f.horse ? 0 : Math.abs(Math.sin(f.phase)) * V1.hopH * f.walk };
  }
  function step(dt, dtMs, t) {
    if (rider) { if (!ctx.sailing()) { drop(rider); rider = null; if (f && mode === 'follow') f.g.visible = true; } else if (rider.g.visible) { if (rider.horse) animateHorseRound(rider.m, t, t * 7, 1); else rider.m.userData.tick?.(t, 0); } }
    for (const q of [...fly]) { q.t += dtMs; q.v.y -= 9 * dt; q.m.position.addScaledVector(q.v, dt); q.m.scale.setScalar(Math.max(0.01, 1 - q.t / 900)); if (q.t > 900 || !q.m.parent) { q.m.parent?.remove(q.m); fly.splice(fly.indexOf(q), 1); } }
    if (burstT >= 0) {
      const B = P.burst, k = Math.min(1, (burstT += dtMs) / B.ms); burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * TAU; m.position.set(Math.cos(a) * B.r * k, k * B.rise, Math.sin(a) * B.r * k); m.scale.setScalar(Math.max(0.001, 1.6 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
    if (!f) return;
    if (mode === 'follow') {
      const w = ctx.walker, F = P.follow, last = trail[trail.length - 1];
      if (!f.g.visible) { trail.length = 0; return; }
      if (!last || Math.hypot(w.x - last.x, w.z - last.z) > F.step) { trail.push({ x: w.x, z: w.z }); if (trail.length > F.keep) trail.shift(); }
      const back = f.horse ? F.horse : F.back; let at = { x: f.g.position.x, z: f.g.position.z }, far = 0;
      if (Math.hypot(w.x - at.x, w.z - at.z) > back) for (let i = trail.length - 1; i >= 0; i--) { const a = i === trail.length - 1 ? w : trail[i + 1]; far += Math.hypot(a.x - trail[i].x, a.z - trail[i].z); at = trail[i]; if (far >= back) break; }
      const r = trot(dt, t, at.x, at.z, F.speed, F), p = f.g.position; p.y = ctx.groundY(p.x, p.z) + r.hop;
      if (f.walk < 0.2) face(w.x, w.z, dt * 4);
      pose(dt, t);
      return;
    }
    if (mode === 'dash') {
      const to = dash.pts[dash.i], r = trot(dt, t, to.x, to.z, P.dash.speed, P.dash); f.g.position.y = Y + r.hop; pose(dt, t);
      if (r.left < 0.05 && ++dash.i >= dash.pts.length) { const up = dash.up; dash = null; if (up) { drop(f); f = null; mode = 'none'; sfx.leap(); } else { begin(); ctx.resolid(); sfx.pop(); } }
      return;
    }
    if (!f.horse) pose(dt, t, duet ? 1 : 0);
    if (mode === 'show') { show.t += dtMs; if (!duet || !scene().host) show.idle(dt, dtMs, t); }
    if (mode === 'by' && !duet) face(ctx.walker.x, ctx.walker.z, dt * 5);
    if (duet) stepDuet(dt, dtMs, t);
  }

  return {
    sailing, placed, clear, solids, active, act, icon, step, placeCat, rider: () => rider,
    unload() { clear(); for (const q of fly.splice(0)) q.m.parent?.remove(q.m); },
    get busy() { return !!duet; },
    get focus() { if (!duet) return null; const a = duet.spot || (duet.leaves ? hostSpot() : scene().at); return { x: a.x, y: P.cam.y, z: a.z, d: P.cam.d }; },   // indoors: the camera comes in while they play
    get test() { return { ...V(), mode, f: f && { id: f.id, x: +f.g.position.x.toFixed(2), y: +f.g.position.y.toFixed(2), z: +f.g.position.z.toFixed(2), seen: f.g.visible }, rider: rider && { id: rider.id, seen: rider.g.visible }, thing: !!thing, eyes: f && f.eyes ? f.eyes.length : null }; },
  };
}
