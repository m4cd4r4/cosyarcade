// Menu-only poses for the round 3D cat (shared/cats.js buildCatRound). The cats on the menu
// pages need not hold the gameplay poses, and they read as more 3D in livelier ones. The cat's coat, markings and face come from buildCatRound unchanged, so it is the
// same cat as in the 3D games; only the limbs, head and tail are posed here. No game uses this.
import { CATS } from './shared/cats.js';
import * as M from './home-motion.js';

// A leap towards the viewer: nose up, one front paw punched forward and high, the other reaching,
// back legs trailing, tail streaming up. Rotation about x swings a leg's foot forward (+z) when negative.
export const LEAP = {
  body: { x: 0.28 },                 // leaning into the jump, towards the viewer
  legs: [-2.1, -1.3, 1.45, 1.05],    // front left (the punch), front right, back left, back right
  head: { x: -0.3, z: 0.1 },         // chin up, so the face still looks at the viewer
  tail: { x: -0.55, z: 0.2 },
};

// Menu-only face: an open smile with a tongue, and brows, so the
// cat reads as excited the way a poster hero does. Head frame from buildCatRound: muzzle front at
// z about 0.57, eyes at (+-0.24, 0.06, 0.5). Call before cartoon() so the face gets the toon look.
const BROW = { batman: '#6b6b78', roxy: '#5a4636' };
export function addFace(THREE, g, id) {
  const u = g && g.userData;
  if (!u || !u.head) return g;
  const ball = new THREE.SphereGeometry(0.5, 20, 14);
  const put = (hex, x, y, z, sx, sy, sz, rz = 0) => {
    const m = new THREE.Mesh(ball, new THREE.MeshLambertMaterial({ color: new THREE.Color(hex) }));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz;
    m.userData.noOutline = true;
    u.head.add(m); return m;
  };
  // open grin: a D shape (flat top, round bottom) laid on the front of the muzzle, tongue in front
  const half = new THREE.CircleGeometry(0.5, 24, Math.PI, Math.PI);
  const decal = (hex, x, y, z, sx, sy) => {
    const m = new THREE.Mesh(half, new THREE.MeshLambertMaterial({ color: new THREE.Color(hex), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.rotation.x = -0.35;
    m.userData.noOutline = true;
    u.head.add(m); return m;
  };
  decal('#5a1622', 0, -0.25, 0.555, 0.34, 0.3);
  decal('#ff7f98', 0.02, -0.33, 0.585, 0.17, 0.11);
  // brows half sunk into the head (its surface at x 0.22, y 0.3 is about z 0.44), raised and excited
  for (const s of [-1, 1]) put(BROW[u.cat] || BROW.batman, s * 0.22, 0.3, 0.44, 0.18, 0.05, 0.1, s * 0.28);
  // home-polish: eyelids in the coat's colour, hidden until a blink draws them down over the eye (animatePose), and
  // the ears, so they can follow the head a beat late. buildCatRound itself is unchanged.
  const coat = (CATS[u.cat] || CATS.batman).coat.main;
  u.lids = [-1, 1].map((s) => { const m = put(coat, s * 0.24, 0.22, 0.5, 0.3, 0, 0.22); m.visible = false; return m; });
  u.ears = u.head.children.filter((m) => m.geometry && m.geometry.type === 'ConeGeometry').map((m) => ({ m, x: m.rotation.x }));
  return g;
}

export function poseCat(g, pose = LEAP) {
  const u = g && g.userData;
  if (!u || !u.legs) return g;
  u.body.rotation.x = pose.body.x;
  pose.legs.forEach((a, i) => { u.legs[i].rotation.x = a; });
  u.head.rotation.x = pose.head.x; u.head.rotation.z = pose.head.z;
  u.tail.rotation.x = pose.tail.x; u.tail.rotation.z = pose.tail.z;
  return g;
}

// Motion on top of the pose so the cat feels alive (home-polish, 2026-12-07): it breathes, blinks and glances about
// at uneven gaps (home-motion.js), so the idle never reads as a loop. hopU: 0..1 through a hop (the caller squashes and
// lifts the whole cat); the paws tuck in the crouch and reach as it leaves, and the tail and ears follow a beat late.
export function animatePose(g, t, pose = LEAP, seed = 0, hopU = -1) {
  const u = g && g.userData;
  if (!u || !u.legs) return;
  const now = M.hop(hopU), late = M.hop(hopU - 0.12), look = M.glance(t, seed), b = M.breathe(t, seed);
  const pump = Math.sin((t + seed) * 4.4) * (0.5 + 0.5 * M.breathe(t * 0.6, seed + 1)); // the paw pump comes and goes
  u.legs[0].rotation.x = pose.legs[0] + pump * 0.12 - now.sq * 1.4;
  u.legs[1].rotation.x = pose.legs[1] - now.sq * 0.9;
  u.legs[2].rotation.x = pose.legs[2] + Math.sin((t + seed) * 4.4 + 1) * 0.08 + now.sq * 0.8;
  u.head.rotation.x = pose.head.x + look.pitch + late.sq * 0.9;
  u.head.rotation.y = look.yaw;
  u.head.rotation.z = pose.head.z + b * 0.04 + look.yaw * 0.25;
  // the tail swings after the body's breath, and streams down as the cat rises, up as it lands
  u.tail.rotation.z = pose.tail.z + M.breathe(t - 0.3, seed) * 0.22 - look.yaw * 0.4;
  u.tail.rotation.x = pose.tail.x + late.lift * 0.45 - late.sq * 1.6;
  for (const e of u.ears || []) e.m.rotation.x = e.x - late.sq * 2.2 + M.breathe(t - 0.2, seed) * 0.04;
  const shut = M.blink(t, seed);
  for (const l of u.lids || []) { l.visible = shut > 0.02; l.position.y = 0.22 - 0.16 * shut; l.scale.y = 0.34 * shut + 0.001; }
}
