// The corals of the reef, each in the material of the island it was earned on: clay, paper, felt or wood (docs/village/PROJECT-PLAN.md
// "The reef that becomes an island"). The same nine models as the plain ones (reefprops.js), painted pale: their colour is laid over them,
// so one model serves all six. A detail paler than 1 comes out as a light touch of the same colour.
//   shape(s, m), cloth(m, hex)   a model and what it is made of; both are made once and shared, so nobody can throw them away
//   build(piece, tint)           one coral, for the paw, the boat and its photo
//   bed(parent)                  the corals of the island: one draw for each model, however many stand there
//   store, mouldAll              for the worker that makes the island ahead of time (maker.js)
import * as THREE from '../../../vendor/three.module.js';
import { stuff, lumpy, join, ball, sausage } from '../../../shared/looks/stuff.js';
import { clay } from '../../../shared/looks/clay.js';
import { felt, sew, pompom, around } from '../../../shared/looks/felt.js';
import { bare, ring, bead } from '../../../shared/looks/wood.js';
import { TAU, clamp, mix } from '../../../shared/looks/maths.js';
import { PAPER } from './pressed.js';
import { coralParts, BUBBLES, CORAL_VIS } from '../reefprops.js';

const LIGHT = 1.75, MOST = 100;                           // how pale a detail is; the most corals of one model (TUNING.REEF.MAX and the white ones)
const FOOT = CORAL_VIS.foot, RISE = CORAL_VIS.tall * 0.75;

// ---------------------------------------------------------------- paint: how bright each point is, darker at the foot of the coral
function shade(g, k = 1) { // k: a number, or (x, y, z, i) => number; a shape that is painted already keeps its own tones under it
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, had = g.attributes.color, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), v = (typeof k === 'function' ? k(p.getX(i), y, p.getZ(i), i) : k) * mix(FOOT, 1, clamp(y / RISE)) * (had ? had.getX(i) : 1); c.fill(v, i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const moulded = (g, i, amp = 0.05) => lumpy(g, amp, 2.6, i);
const sharp = (g, k) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('normal'); return shade(q, k); };
const folds = (g) => sharp(g, (x, y, z, i) => 0.86 + 0.13 * ((((i / 3) | 0) * 5) % 4));   // paper: flat faces, each caught by the light in its own way
const dot = (r, x, y, z, k = LIGHT) => shade(ball(r, 1, 1, 1, 8, 6).translate(x, y, z), k);

// ---------------------------------------------------------------- the nine models
const budAt = [[0, 0, 1.3, 0.3], ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + 0.4, o = 0.62 + (i % 2) * 0.1; return [Math.sin(a) * o, Math.cos(a) * o, 0.62 + (i % 3) * 0.2, 0.2 + (i % 2) * 0.05]; })];
const buds = () => [...coralParts('buds', 'clay').map((g, i) => shade(moulded(g, i, 0.03), i % 2 ? 1 : 0.8)),            // a stalk, then its bud; pale seeds pressed into each
  ...budAt.flatMap(([x, z, h, r]) => [[0, 0], ...Array.from({ length: 6 }, (_, i) => [0.85, (i / 6) * TAU])].map(([t, a]) => dot(r * 0.2, x + Math.sin(t) * Math.cos(a) * r * 0.97, h + r * 0.4 + Math.cos(t) * r * 0.97, z + Math.sin(t) * Math.sin(a) * r * 0.97)))];
const cups = () => [...coralParts('cups', 'clay').map((g, i) => shade(moulded(g, i, 0.05), [0.86, 1, 0.9, 1][i])),        // a rolled snake round the rim of each
  ...[[1.3, 0, 0, 0, 0.04], [1.05, -0.03, 0.55, 0, -0.14], [0.82, 0.08, 1.02, 0, 0.16], [0.6, 0.72, 0, 0.3, -0.18]].map(([s, x, y, z, roll], i) => shade(moulded(new THREE.TorusGeometry(0.5, 0.075, 8, 28).rotateX(Math.PI / 2).translate(0, 0.69, 0).scale(s, s, s).rotateZ(roll).translate(x, y, z), i, 0.04), 1.45))];
const bubbles = () => [...coralParts('bubbles', 'clay').map((g, i) => shade(moulded(g, i, 0.06), 0.88 + (i % 3) * 0.12)),
  ...BUBBLES.flatMap(([r, x, y, z = 0], i) => Array.from({ length: 5 }, (_, j) => { const a = j * 1.5 + i, u = 0.15 + ((j * 0.37 + i * 0.21) % 0.7), k = Math.sqrt(1 - u * u); return dot(r * (0.1 + (j % 3) * 0.035), x + Math.sin(a) * k * r, y + u * r, z + Math.cos(a) * k * r); }))];
const SPOTS = [[0.17, 0.62, 1.24], [0.075, 0.84, 1.42], [0.07, 0.34, 1.1], [0.11, 0.45, 0.56], [0.055, 0.63, 0.5]];
const wings = () => [...coralParts('wings', 'clay').map((g, i) => shade(moulded(g, i, 0.03), i < 2 ? 0.62 : i % 2 ? 0.9 : 1)),   // a dark body, two feelers, spots on the wings, back and front
  ...[-1, 1].flatMap((s) => [shade(sausage([[s * 0.05, 1.5, 0], [s * 0.14, 1.72, 0.02], [s * 0.27, 1.82, 0.04]], 0.035, 0.03, { seg: 5, round: 6 }), 0.62), dot(0.06, s * 0.28, 1.84, 0.04),
    ...[-1, 1].flatMap((f) => SPOTS.map(([r, x, y]) => shade(ball(r, 1, 1, 0.3, 12, 8).translate(s * x, y, f * 0.117), LIGHT)))])];

function shoes() { // horseshoes cut from three sheets of card, the middle one a little larger and paler; nail holes in the front
  const end = 2.45, n = 26, at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  const cut = (out, inn, e) => new THREE.Shape([...Array.from({ length: n + 1 }, (_, i) => at(out, -e + (i / n) * e * 2)), ...Array.from({ length: n + 1 }, (_, i) => at(inn, e - (i / n) * e * 2))].map(([u, v]) => new THREE.Vector2(u, v)));
  const sheet = (out, inn, e, z, thick) => new THREE.ExtrudeGeometry(cut(out, inn, e), { depth: thick, bevelEnabled: false }).translate(0, 0, z);
  const shoe = (s, x, z, yaw, lean) => {
    const put = (g, k) => sharp(g.translate(0, -Math.cos(end) * 0.86, 0).scale(s, s, s).rotateX(lean).rotateY(yaw).translate(x, 0, z), k);
    return [put(sheet(0.86, 0.5, end, -0.17, 0.11), 0.95), put(sheet(0.9, 0.46, end + 0.02, -0.05, 0.1), 1.6), put(sheet(0.86, 0.5, end, 0.06, 0.11), 1),
      ...Array.from({ length: 7 }, (_, i) => { const [u, v] = at(0.68, -2 + (i / 6) * 4); return put(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10).rotateX(Math.PI / 2).translate(u, v, 0.175), 0.42); })];
  };
  return [...shoe(1.1, 0, -0.1, 0, 0), ...shoe(0.56, -0.56, 0.42, 0.55, -0.16), ...shoe(0.46, 0.52, 0.46, -0.6, -0.16)];
}
const WOOL = ['#8c8c8c', '#e2e2e2', '#ffffff', '#c9c9c9'];
function pair() { // two stuffed friends with a woolly head each, sewn up the front, on a cushion
  const one = (h, r, x, roll, seed) => {
    const w = r * 0.78, body = moulded(new THREE.CapsuleGeometry(w, h, 8, 20).translate(0, h / 2 + r * 0.5, 0), seed, 0.03);
    const seam = sew(Array.from({ length: 7 }, (_, i) => [0, 0.2 + (i / 6) * (h * 0.86), w + 0.012]), { step: 0.13, long: 0.55, r: 0.026 }), belt = sew(around(16, w + 0.01, h * 0.42), { closed: true, step: 0.17, long: 0.6, r: 0.026 });
    return [shade(body, seed % 2 ? 1 : 0.84), ...[...seam, ...belt].map((g) => shade(g, LIGHT)), ...pompom(r * 0.98, WOOL, seed, { thick: 0.72 }).map((g) => shade(g.translate(0, h + r * 1.05, 0), 1.25))].map((g) => g.rotateZ(roll).translate(x, 0, 0));
  };
  const hem = sew(around(20, 1, 0).map(([x, , z]) => [x * 0.79, 0.05, z * 0.51]), { closed: true, step: 0.2, long: 0.55, r: 0.028 });
  return [...one(0.95, 0.42, -0.5, -0.2, 3), ...one(0.66, 0.36, 0.52, 0.3, 4), shade(moulded(ball(0.62, 1.25, 0.3, 0.8, 22, 12).translate(0, 0.02, 0), 5, 0.03), 0.8), ...hem.map((g) => shade(g, LIGHT + 0.4))];
}
const tower = () => [ring(0.7, 0.4, '#ffffff'), bead(0.38, '#ffffff').translate(0, 0.62, 0), ring(0.52, 0.32, '#ffffff').translate(0, 0.84, 0), bead(0.27, '#ffffff').translate(0, 1.3, 0), bead(0.15, '#ffffff').translate(0, 1.6, 0)].map((g, i) => shade(g, [1, LIGHT, 0.92, LIGHT, 0.8][i]));
const MODELS = { buds, cups, 'bubbles-clay': bubbles, 'bubbles-paper': () => coralParts('bubbles', 'paper').map(folds), arch: shoes, pair, tower, 'wings-clay': wings, 'wings-paper': () => coralParts('wings', 'paper').map(folds) };

// ---------------------------------------------------------------- made once, and shared
export const store = new Map();
const keyOf = (s, m) => (MODELS[s] ? s : s + '-' + m), ours = (x) => { x.dispose = () => {}; return x; };   // the paw, a boat and a photo each clear up after themselves
export function shape(s, m) {
  const k = keyOf(s, m), key = 'coral-' + k; if (!store.has(key)) store.set(key, join(MODELS[k]()));
  return ours(store.get(key));
}
export const mouldAll = () => { for (const k of Object.keys(MODELS)) shape(...k.split('-')); };
const paper = (o) => stuff({ vertexColors: true, roughness: 0.88, envMapIntensity: 0.3, ...o }, { grain: PAPER, scale: 0.5, bump: 1.1, tone: 0.16, glow: 0.28 });
const CLOTH = { clay, felt, wood: (o) => bare(o, { scale: 0.8, tone: 0.75, bump: 1 }), paper }, cloths = new Map();
export function cloth(m, hex = 0xffffff) {
  const k = m + hex; if (!cloths.has(k)) { const c = CLOTH[m]({ color: hex }); c.userData.dressed = true; cloths.set(k, ours(c)); }
  return cloths.get(k);
}
export function build({ s, m, c }, tint = null) { const g = new THREE.Group(); g.add(new THREE.Mesh(shape(s, m), cloth(m, tint ?? CORAL_VIS.tints[c]))); return g; }

// ---------------------------------------------------------------- many of them
export function bed(parent) {
  const sets = new Map(), C = new THREE.Color();
  return {
    add({ s, m, c }, tint = null) { // gives back what stands for it: move, turn and stretch that
      const k = s + '-' + m, o = new THREE.Object3D();
      if (!sets.has(k)) {
        const im = new THREE.InstancedMesh(shape(s, m), cloth(m), MOST); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.setColorAt(0, C.set(0xffffff));
        parent.add(im); sets.set(k, { im, list: [] });
      }
      o.userData.tint = tint ?? CORAL_VIS.tints[c]; o.userData.set = sets.get(k); o.userData.set.list.push(o); return o;
    },
    remove(o) { const { list } = o.userData.set, i = list.indexOf(o); if (i >= 0) list.splice(i, 1); },
    draw() {
      for (const { im, list } of sets.values()) {
        list.forEach((o, i) => { o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C.set(o.userData.tint)); });
        im.count = list.length; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
      }
    },
    clear() { for (const { im } of sets.values()) { im.removeFromParent(); im.dispose(); } sets.clear(); },
  };
}
