// R2f-3: storyboard B's beats 6 to 9, the cats' entrance, live in Three.js. Batman jumps through the torn page at the
// child and lands; Roxy follows; both turn to face the child; Batman waves; then they bob, and a tapped cat hops.
// Ported from the stopped mockup's place3D (docs/release/r2f/r2f-mock.js, concept "greet"); times and places from
// home-intro.js. The round 3D cats from the 3D games (shared/cats.js) in the menu pose (home-montage-pose.js), on
// their own transparent canvas over the 2D page, so the poster's own 3D canvas (home-poster-3d.js) is left alone.
// R2f-4: Pebble Isle's horse (games/village/horse.js) stands in its panel once the panel is in, and gallops in its
// moment.
import * as THREE from './vendor/three.module.js';
import { buildCatRound } from './shared/cats.js';
import { cartoon, setOutlineSize } from './shared/toon.js';
import { poseCat, animatePose, addFace } from './home-montage-pose.js';
import { buildHorseRound, animateHorseRound, HORSE_VIS } from './games/village/horse.js';
import * as I from './home-intro.js';
import * as M from './home-motion.js';
import { isleHorse } from './home-intro-panels.js';

export function startIntroCats(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  camera.position.set(0, 0, 10); camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9cc4e0, 1.25));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.6); sun.position.set(3, 6, 5); scene.add(sun);

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  // where a screen point (shares of the screen) meets the plane at depth z
  const at = (fx, fy, z) => { ray.setFromCamera(new THREE.Vector2(fx * 2 - 1, 1 - 2 * fy), camera); plane.constant = -z; return ray.ray.intersectPlane(plane, new THREE.Vector3()); };
  const spanAt = (z) => 2 * (camera.position.z - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  const heroes = ['batman', 'roxy'].map((id) => {
    const cat = poseCat(cartoon(addFace(THREE, buildCatRound(THREE, id), id), { rim: true }));
    const rig = new THREE.Group(); rig.add(cat); scene.add(rig);
    const box = new THREE.Box3().setFromObject(cat);
    return { id, cat, rig, h: box.max.y - box.min.y, seed: id === 'roxy' ? 1.9 : 0 };
  });
  // the horse: rig (on the island's ground, the panel's tilt, its size) > yaw (which way it walks) > pitch (about its
  // hind hooves, to rear) > the model
  const horse = cartoon(buildHorseRound('chestnut'), { rim: true });
  const horseRig = new THREE.Group(), horseYaw = new THREE.Group(), horsePitch = new THREE.Group();
  horseRig.add(horseYaw); horseYaw.add(horsePitch); horsePitch.add(horse); scene.add(horseRig);
  const hoofZ = horse.userData.legs[2].position.z * horse.scale.z;
  horsePitch.position.z = hoofZ; horse.position.z = -hoofZ;
  // its stride in its own units: a leg (hip to the lowest hoof) swung HORSE_VIS.swing each way covers 2 L sin(swing)
  // of ground, so scaling that to the island's stride (isleHorse's walk.stride) keeps every planted hoof still
  const horseBox = new THREE.Box3().setFromObject(horse);
  const horseH = horseBox.max.y - horseBox.min.y;
  const horseStride = 2 * (horse.userData.legs[0].position.y * horse.scale.y - horseBox.min.y) * Math.sin(HORSE_VIS.swing);
  const ISLE_I = I.PANELS.indexOf('isle');
  // R2f-7: build every shader now, while all three are still visible, not on Batman's first frame out of the hole
  // (that frame took 30 to 45 ms at 1.8 s, a visible hitch in the burst)
  renderer.compile(scene, camera);

  let W = 1, H = 1;
  function layout(w, h) {
    W = w; H = h;
    renderer.setSize(W, H, false); setOutlineSize(W, H);
    camera.aspect = W / H; // tall screens keep the wide view's width
    camera.fov = camera.aspect >= 1 ? 30 : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(15)) / camera.aspect));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }

  // Pebble Isle's horse (home-polish, 2026-12-07): strolls on the island's grass in its panel (isleHorse, from the
  // island's own numbers), riding the panel's slide and tilt, at the island's scale. act: when the panel's moment was
  // tapped: it rears and bucks where it stands.
  let horsePx = 0, horseFoot = null; // its height on screen and where its hooves meet the island, for the bot
  function placeHorse(L, clock, t, act) {
    const p = L.panels.find((q) => q.id === 'isle'), tin = I.panel(ISLE_I, clock);
    horseRig.visible = tin > 0;
    if (!horseRig.visible) return;
    const s = isleHorse(I.panelView(p), t), pt = I.panelPoint(p, tin, s.wx, s.wy, W);
    const since = t - act, on = since >= 0 && since < I.MOMENT, mo = on ? I.horseMoment(since / I.MOMENT) : null;
    // the stride in screen px (grown on a phone, so the horse stands at least ISLE.walk.minPx), scene units per px
    const px = s.walk.stride * pt.k, unit = spanAt(0.5) / H;
    const sc = (px * unit) / horseStride;
    horsePx = horseH * sc / unit; horseFoot = { x: pt.x, y: pt.y, yaw: s.yaw, moving: s.moving };
    const lift = mo ? mo.lift : 0;
    // the crouch before the rear is a squash, volume kept (lower and wider)
    const sq = Math.min(0, lift) * 2.5;
    horseRig.scale.set(sc * (1 - sq * 0.5), sc * (1 + sq), sc * (1 - sq * 0.5));
    const g = at(pt.x / W, pt.y / H, 0.5);
    horseRig.position.set(g.x, g.y + Math.max(0, lift) * horseH * sc, 0.5);
    horseRig.rotation.set(0, 0, -pt.rot);
    horseYaw.rotation.y = s.yaw;
    horsePitch.rotation.x = mo ? -mo.pitch : 0;
    // legs: the stroll's phase (pi per stride); in the moment the front legs pedal
    animateHorseRound(horse, t, s.phase + (mo ? mo.pedal * since * 14 : 0), mo ? Math.max(s.moving, mo.pedal) : s.moving, s.eat, 0);
  }

  // hops: { batman, roxy } 0..1, set by a tap and run down by the caller; acts: when each panel's moment was tapped
  function frame(L, clock, t, hops, acts) {
    placeHorse(L, clock, t, acts.isle);
    const hx = L.hole.x / W, hy = L.hole.y / H;
    for (const c of heroes) {
      const goal = L.cats[c.id], s = I.cat(c.id, clock), e = s.e;
      c.rig.visible = s.out;
      if (!s.out) continue;
      const gh = (goal.h / H) * spanAt(0);
      const p = at(hx + (goal.x / W - hx) * e, hy + (goal.y / H - hy) * e, s.z);
      // a tapped cat hops (home-motion.js): crouch, spring up stretched, land squashed, settle; volume kept. hops run
      // down from 1 (or a little over, to start late), so the hop is 1 - hops through it. At rest it breathes.
      const hu = 1 - (hops[c.id] || 0), h = M.hop(hu), sq = M.squash(h.sq + M.breathe(t, c.seed) * 0.012 * e), k = gh / c.h;
      c.rig.scale.set(k * sq.sx, k * sq.sy, k * sq.sz);
      c.rig.position.set(p.x, p.y - gh / 2 + M.breathe(t, c.seed) * 0.03 * e + h.lift * gh * 0.32, s.z);
      // flying out tipped toward the child, then turned to face them (beat 8)
      c.rig.rotation.set(0.15 * (1 - e), (c.id === 'batman' ? -0.25 : 0.35) * s.turn * 0.25, (c.id === 'batman' ? 0.1 : -0.12) * s.turn * 0.25);
      animatePose(c.cat, t, undefined, c.seed, hu);
      const legs = c.cat.userData.legs;
      if (s.waving && legs) legs[0].rotation.x = -2.2 + Math.sin(t * 6) * 0.35; // beat 9: Batman waves
    }
    renderer.render(scene, camera);
  }

  // a cat's (or the horse's) box on screen, CSS px (null while it is hidden): for taps and the bot
  const box3 = new THREE.Box3(), v = new THREE.Vector3();
  function box(id) {
    const rig = id === 'horse' ? horseRig : heroes.find((q) => q.id === id).rig;
    if (!rig.visible) return null;
    box3.setFromObject(rig);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box3.max.x : box3.min.x, i & 2 ? box3.max.y : box3.min.y, i & 4 ? box3.max.z : box3.min.z).project(camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  return { layout, frame, box, horse: () => ({ px: horsePx, foot: horseFoot }), info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }) };
}
