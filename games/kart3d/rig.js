// kart3d rigs: a kart and its driver made cheap to draw, in the game only (docs/kart3d/PROJECT-PLAN.md, "Islands wake up",
// W1). Every piece that never moves on its own joins its neighbours in one mesh per moving part, with shared/static.js
// bake(): same triangles, same picture, a third of the draw calls. The K0 check page (look-scene.js) draws the karts loose,
// as it always has, because the laptop's figures were taken on that load.
import * as THREE from '../../vendor/three.module.js';
import { bake } from '../../shared/static.js';

export const RIG = {
  ear: { y: 0.36, x: 0.36, z: -0.02 }, // where an ear joins the head (buildCatRound's head space)
  eyes: { y: 0.06, z: 0.5 },           // the middle of both eyes: a blink closes them towards it
};

// Move some of a parent's meshes under a new group at (x, y, z), without moving them on screen.
function pivot(parent, meshes, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  for (const m of meshes) { m.position.sub(g.position); g.add(m); }
  parent.add(g);
  return g;
}

// The parts of a driver that move on their own. A cat's ears and eyes get a pivot each (userData.ears, userData.eyes),
// so it can flatten its ears and blink (the eyelids stay open: act.js blinks); each joint of its tail swishes; its hind legs
// never move in a kart, so they join its body. A critter's are the
// ones its own tick turns (shared/cast/quokka.js, emu.js).
function movers(driver) {
  const u = driver.userData;
  if (u.legs) {
    const part = (name) => u.head.children.filter((m) => m.userData.part === name);
    const E = RIG.ear, sides = [-1, 1].map((s) => part('ear').filter((m) => Math.sign(m.position.x) === s)); // both split before either moves
    u.ears = [-1, 1].map((s, i) => pivot(u.head, sides[i], s * E.x, E.y, E.z));
    u.eyes = pivot(u.head, part('eye'), 0, RIG.eyes.y, RIG.eyes.z);
    return [u.body, u.head, u.tail, ...(u.tailBones || []), u.legs[0], u.legs[1], ...u.ears, u.eyes];
  }
  const own = [u.body, u.head, u.neck, u.tail, ...(u.wings || []), u.tongue, ...(u.hips ? [u.hips[1]] : [])].filter(Boolean);
  if (u.critter === 'quokka') u.head.children.forEach((m) => { if (m.isMesh && Math.abs(m.scale.y - 0.15) < 1e-6 && Math.abs(m.position.x) === 0.2) own.push(m); }); // its eyes: the tick blinks them one by one
  return own;
}

// Bake a kart from buildKart, before anything else is hung on it. Returns it.
export function bakeKart(kart) {
  const parts = [kart.driver, ...movers(kart.driver), ...kart.wheels];
  for (const p of parts) p.userData.moves = true;
  for (const p of parts) if (!p.isMesh) bake(p);
  bake(kart.root);
  return kart;
}
