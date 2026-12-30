// Eyes for the sculpted animals (cat-model.js, games/village/horse.js): a painted ball, two glints, and an upper and a lower
// lid that meet in a smiling line when they close.
import { shapeOf, eyeball } from './sculpt.js';

const LID = { open: -1.0, shut: 0.5 }, UNDER = { open: 1.3, shut: 0.5 }, FLAT = 0.42;   // how far each lid is turned (radians); how much flatter a closed eye lies
export const BLINK = { every: 4.3, s: 0.16 };                                              // seconds
const made = new Map();

// key: this kind of eye (its shapes are made once). s: -1 its right eye, 1 its left. rings: see eyeball(). lid, lash: hex colours.
// plain(hex): the caller's material for one colour; painted: its material for painted points. Returns { eye, lid, under, deep }: eye is a Group.
export function buildEye(THREE, { key, s, rings, lid: lidHex, lash: lashHex, plain, painted, soft = 0.16 }) {
  const f = THREE.facet || 1, parts = 'parts' + f, ball = key + f;   // a coarser cat has its own shapes, never the near one's
  if (!made.has(parts)) made.set(parts, { glint: new THREE.SphereGeometry(0.5, 10, 8), lid: new THREE.SphereGeometry(0.5, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2), edge: new THREE.TorusGeometry(0.505, 0.035, 5, 20, Math.PI).rotateX(Math.PI / 2) });
  if (!made.has(ball)) made.set(ball, shapeOf(THREE, eyeball(rings, Math.ceil(28 / f))));
  const G = made.get(parts), eye = new THREE.Group();
  const put = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.noOutline = true; parent.add(m); return m; };
  const group = (parent) => { const p = new THREE.Group(); parent.add(p); return p; };
  put(eye, made.get(ball), painted);
  put(eye, G.glint, plain('#ffffff'), 0.12 - s * 0.03, 0.17, 0.4).scale.set(0.22, 0.2, 0.1);
  put(eye, G.glint, plain('#ffffff'), -0.12 - s * 0.03, -0.14, 0.44).scale.set(0.1, 0.09, 0.06);
  const lash = group(eye), lid = group(lash), under = group(lash);
  lash.scale.set(1.07, 1.07, 1.16); lash.rotation.z = -s * soft;               // the outer corner a little lower: a soft look, not a cross one
  put(lid, G.lid, plain(lidHex)); put(lid, G.edge, plain(lashHex));
  put(under, G.lid, plain(lidHex)).rotation.z = Math.PI;
  return { eye, lid, under, deep: 1 };
}

// The eyelids of every eye in the list: 0 open, 1 closed.
export function shutEyes(lids, k) {
  for (const l of lids) { l.lid.rotation.x = LID.open + (LID.shut - LID.open) * k; l.under.rotation.x = UNDER.open + (UNDER.shut - UNDER.open) * k; l.eye.scale.z = l.deep * (1 - FLAT * k); }
}
// How far closed at t seconds: a blink now and then, or shut for as long as it sleeps (0..1).
export function blinkAt(t, sleep = 0) { const k = (t % BLINK.every) / BLINK.s; return Math.max(sleep, k < 1 ? Math.sin(k * Math.PI) : 0); }
