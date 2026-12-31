// kart3d: the characters beside the road, drawn (docs/kart3d/PROJECT-PLAN.md, slice C2). Where each one is comes from
// folk.js; this file draws it: the shared cast in few triangles, one draw call a character however many there are, one more
// for its legs or wings, and one each for the flags, the balloons and the soft shadows under their feet. They cast no real
// shadow, which would draw them all twice. Art is code. Reads the race and never feeds back.
import * as THREE from '../../vendor/three.module.js';
import { folkAt } from './folk.js';
import { batch, stuffOf } from './batch.js';
import { faces } from './hazard-vis.js';
import { CAST, coarse } from './kart-model.js';
import * as kangaroo from '../../shared/cast/kangaroo.js';
import * as swan from '../../shared/cast/swan.js';
import { paint, merged, pole, turned, cut } from './wake-style.js';

const MODELS = { ...CAST, kangaroo, swan }; // the drivers, and two who never drive
export const FVIS = {
  far: 135, balloon: 260, behind: 6,                       // metres: further off than this, or this far behind the camera, is not drawn
  round: 8,                                                // slices in a ball
  size: { emu: 0.8, goanna: 1.6, quokka: 1.8, 'cane-toad': 1.8, kookaburra: 1.5, magpie: 1.9, bee: 2.4, kangaroo: 1.7, swan: 2.4 },
  bigger: 1.4,                                             // a runner, against one of its kind that stands: it is seen over the wall, from behind
  stride: { emu: 5, goanna: 3.4, quokka: 5.5, kangaroo: 9 },            // metres to a full stride or hop
  rear: [0.85, 1.5],                                       // the goanna sprints on its back legs: how far it leans up (rad), and how much higher that puts its middle (m)
  hop: { kangaroo: 1.9, quokka: 1.1, emu: 0.3, goanna: 0.12 },            // how high it comes off the ground as it runs
  cheer: { up: 0.75, beat: 5.4, near: 95 },                // a hop on the spot: height, speed (rad/s), and how close the player is
  flap: { magpie: [10, 0.75, 0.1], bee: [42, 0.45, 0.25] }, // wings: speed (rad/s), reach (rad), and how far up they sit
  swim: { drift: 1.3, bob: 0.08, young: 0.62 },            // metres it wanders and bobs; the third in a group is a young one, this big
  shadow: 0.3,
};
const TAU = Math.PI * 2;
// Each look's flag and balloon: pole, flag, its spot; the balloon's plain gores and basket, and what the others are tinted.
const KITS = {
  felt: { flag: ['#c99a63', '#d6456b', '#ffe9c4'], gore: '#ffe9c4', basket: '#c99a63', tints: ['#d6456b', '#e8b23a', '#7a4fb0', '#f07f5a'], n: 16 },
  paper: { flag: ['#24365e', '#efa93b', '#fdf0d5'], gore: '#fdf0d5', basket: '#24365e', tints: ['#e2604a', '#1f7a78', '#efa93b', '#24365e'], n: 8 },
  wood: { flag: ['#c4935a', '#c9523f', '#f3ead8'], gore: '#f3ead8', basket: '#c4935a', tints: ['#2f8f8b', '#c9523f', '#e3a72f', '#38507f'], n: 16 },
  card: { flag: ['#c4a27c', '#d0402f', '#fbfaf4'], gore: '#f3ead8', basket: '#b8946c', tints: ['#d8574a', '#f0c04f', '#4c8fc9', '#5fa08f'], n: 16 },
  plain: { flag: ['#f4f1ea', '#ff6b2c', '#ffd23f'], gore: '#fff6e0', basket: '#a9713f', tints: ['#ff6b2c', '#3aa0ff', '#ffd23f', '#e0529c'], n: 16 },
};

// Every mesh under a group as one painted shape, in the group's parent's space.
function flat(g) {
  g.updateMatrixWorld(true);
  const parts = [];
  g.traverse((o) => { if (o.isMesh && o.visible) parts.push(paint(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material.color)); });
  return merged(...parts);
}
// A character's still shape, and its right leg or wing apart from it with where it is joined on (the left is the same one:
// a leg moved across, a wing turned round).
function shape(who) {
  const g = MODELS[who].build3D(coarse(FVIS.round)), u = g.userData, limbs = u.hips ? u.hips : u.air ? u.wings : null;
  if (u.wings && !u.air) { u.tick(0.5); limbs?.forEach((l) => l.rotation.set(0, 0, 0)); }
  if (!limbs) return { body: flat(g) };
  g.updateMatrixWorld(true);
  const right = limbs[1], joint = right.getWorldPosition(new THREE.Vector3());
  for (const l of limbs) l.removeFromParent();
  right.position.set(0, 0, 0); right.rotation.set(0, 0, 0);
  return { body: flat(g), limb: flat(right), joint, wing: !!u.air };
}

function balloon(K) {
  const top = turned([[0.55, 3.1], [1.1, 3.9], [2.2, 5.2], [2.75, 6.6], [2.6, 7.9], [1.7, 9.0], [0, 9.5]], K.n), ring = (r, y0, y1, hex) => paint(pole(r, r, y1 - y0, y0, 8), hex);
  return merged(faces(top, (x, y, z) => (Math.floor(((Math.atan2(z, x) + TAU) / TAU) * 8) % 2 ? K.gore : '#ffffff')),
    ring(0.95, -0.35, 0.75, K.basket), ring(1.04, 0.7, 0.9, K.gore), ...[0, 1, 2, 3].map((i) => { const a = (i + 0.5) * TAU / 4; return paint(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 4).translate(Math.cos(a) * 0.8, 2, Math.sin(a) * 0.8), K.basket); }));
}
const flag = ([stick, cloth, spot]) => merged(paint(pole(0.07, 0.06, 4, 0, 6), stick), paint(cut([[0, 3.95], [2, 3.3], [0, 2.6]], 0.08), cloth), ...[0, 1].map((i) => paint(new THREE.CircleGeometry(0.26, 10).translate(i ? -0.62 : 0.62, 3.28, 0.05).rotateY(i * Math.PI), spot)));

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _dir = new THREE.Vector3();

export function createFolkVis(look, scene, track) {
  const S = track.style || null, K = KITS[S ? S.name : track.kit || 'plain'], folk = track.folk;
  const mat = () => stuffOf(S, () => new THREE.MeshLambertMaterial({ vertexColors: true })), make = (geo, n) => batch(look, scene, geo, mat(), n, false);
  const count = (is) => folk.filter(is).length, cast = {};
  for (const who of new Set(folk.map((f) => f.who))) { const s = shape(who), n = count((f) => f.who === who); cast[who] = { ...s, all: make(s.body, n), limbs: s.limb ? make(s.limb, n * 2) : null }; }
  const flags = make(flag(K.flag), count((f) => f.how === 'cheer' && !f.i)), balloons = make(balloon(K), count((f) => f.how === 'float'));
  const dark = batch(look, scene, new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#101830', transparent: true, opacity: FVIS.shadow, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), folk.length, false);
  const all = [flags, balloons, dark, ...Object.values(cast).flatMap((c) => [c.all, ...(c.limbs ? [c.limbs] : [])])];
  let seen = 0;

  // One character: where it stands, how it is turned (pitch nose down, roll), stretched by `tall`; limbs: the two angles.
  function draw(who, x, y, z, yaw, { pitch = 0, roll = 0, tall = 1, limbs = null, size = 1 } = {}) {
    const c = cast[who], s = FVIS.size[who] * size;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ')), _s.set(s * (2 - tall), s * tall, s * (2 - tall)));
    c.all.put(_m, '#ffffff');
    if (!c.limbs) return;
    [1, -1].forEach((k, i) => {
      const a = limbs ? limbs[i] : 0;
      if (c.wing) _q2.setFromEuler(_e.set(0, k > 0 ? 0 : Math.PI, a, 'YXZ')); else _q2.setFromEuler(_e.set(a, 0, 0));
      c.limbs.put(_l.compose(_p.set(k * c.joint.x, c.joint.y, c.joint.z), _q2, _one).premultiply(_m), '#ffffff');
    });
  }
  const under = (x, y, z, r) => dark.add(_p.set(x, y + 0.08, z), _q.identity(), r, 1, r, '#ffffff');

  const DRAW = {
    run(f, p, t, still) {
      const a = (p.run / FVIS.stride[f.who]) * TAU, hop = FVIS.hop[f.who] * Math.abs(Math.sin(a / 2)) * p.go, wait = still || p.go > 0.3 ? 0 : Math.abs(Math.sin(t * 6 + f.n)) * 0.3; // on its toes, waiting
      const how = f.who === 'kangaroo' ? { pitch: (0.32 - 0.22 * Math.cos(a)) * p.go, limbs: Array(2).fill((0.5 + 0.55 * Math.cos(a)) * p.go), tall: 1 + 0.08 * (Math.abs(Math.sin(a / 2)) - 0.5) * p.go } // both legs together
        : f.who === 'emu' ? { limbs: [Math.sin(a) * 0.75 * p.go, -Math.sin(a) * 0.75 * p.go], pitch: 0.12 * p.go } : f.who === 'quokka' ? { pitch: -0.3 * Math.cos(a / 2) * Math.sign(Math.sin(a / 2) || 1) * p.go, tall: 1 + 0.12 * (Math.abs(Math.sin(a / 2)) - 0.5) * p.go } : { roll: 0.12 * Math.sin(a) * p.go, pitch: -FVIS.rear[0] * p.go };
      const up = f.who === 'goanna' ? FVIS.rear[1] * p.go : 0;
      draw(f.who, p.x, p.y + hop + wait + up, p.z, p.yaw + (up ? 0.22 * Math.sin(a) * p.go : 0), { ...how, size: FVIS.bigger }); under(p.x, p.y, p.z, (f.who === 'emu' || f.who === 'kangaroo' ? 1.1 : 0.9) * FVIS.bigger);
    },
    fly(f, p, t, still) {
      const [w, reach, up] = FVIS.flap[f.who], b = still ? 0 : Math.sin(t * w + f.n) * reach + up, sway = still ? 0 : Math.sin(t * 1.7 + f.n);
      draw(f.who, p.x, p.y + sway * 0.5, p.z, p.yaw, { roll: sway * 0.18, pitch: 0.08, limbs: [b, b] });
    },
    cheer(f, p, t, still, near) {
      const C = FVIS.cheer, a = still || near > C.near ? 0 : Math.abs(Math.sin(t * C.beat * (0.9 + (f.n % 4) * 0.07) + f.n * 1.3));
      draw(f.who, p.x, p.y + a * C.up, p.z, p.yaw, { roll: a ? Math.sin(t * 3 + f.n) * 0.1 : 0, tall: 1 + (a - 0.5) * 0.14 }); under(p.x, p.y, p.z, 0.95 - 0.3 * a);
      if (!f.i) flags.add(_p.set(p.x - Math.sin(f.h) * 1.7, p.y - 0.1, p.z - Math.cos(f.h) * 1.7), _q.setFromEuler(_e.set(0, p.yaw, still ? 0 : Math.sin(t * 5.5 + f.n) * 0.22, 'YXZ')), 1, 1, 1, '#ffffff');
    },
    float(f, p, t, still) {
      const y = p.y + (still ? 0 : Math.sin(t * 0.9 + f.n) * 0.6), a = still ? 0 : Math.abs(Math.sin(t * 4.6 + f.n));
      balloons.add(_p.set(p.x, y, p.z), _q.setFromEuler(_e.set(0, f.n, still ? 0 : Math.sin(t * 0.7 + f.n) * 0.05)), 1, 1, 1, K.tints[f.n % K.tints.length]);
      draw(f.who, p.x, y + 0.1 + a * 0.35, p.z, p.yaw, { tall: 1 + (a - 0.5) * 0.1 });
    },
    swim(f, p, t, still) { // side on to the road, looking towards it
      const W = FVIS.swim, k = still ? 0 : 1, u = t * 0.22 + f.n * 2.1, size = f.i % 3 === 2 ? W.young : 1, yaw = f.h - f.side * (Math.PI / 2 - 0.35 + (f.n % 3) * 0.3);
      draw(f.who, p.x + Math.sin(u) * W.drift * k, p.y - swan.SWIM * FVIS.size.swan * size + Math.sin(t * 1.6 + f.n) * W.bob * k, p.z + Math.cos(u * 0.8) * W.drift * k, yaw + Math.sin(u) * 0.25 * k, { roll: Math.sin(t * 1.3 + f.n) * 0.03 * k, size });
    },
  };

  return {
    // kart: the player's; camera: the page's; t: the clock; still: reduced motion (nobody hops or runs)
    update(kart, camera, t, still = false) {
      camera.getWorldDirection(_dir); seen = 0;
      for (const k of all) k.begin();
      for (const f of folk) {
        const p = folkAt(f, kart, still), x = p.x - camera.position.x, y = p.y - camera.position.y, z = p.z - camera.position.z, m = Math.hypot(x, y, z);
        if (m > (f.how === 'float' ? FVIS.balloon : FVIS.far) || x * _dir.x + y * _dir.y + z * _dir.z < -FVIS.behind) continue;
        DRAW[f.how](f, p, t, still, m); seen++;
      }
      for (const k of all) k.end();
    },
    // What the last frame drew (tests/kart3d-wake.mjs).
    get state() { return { drawn: seen, flags: flags.n, balloons: balloons.n, who: Object.fromEntries(Object.entries(cast).map(([n, c]) => [n, c.all.n])) }; },
  };
}
