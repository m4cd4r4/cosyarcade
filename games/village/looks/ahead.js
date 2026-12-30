// The next island, made ahead of time. An island with a look takes a second or two to make and to hand to the graphics card, all in
// one frame. So a worker (maker.js) makes the paintings and the shapes soon after the cat has landed: a slow machine needs all the
// time there is. When the cat walks up to a dock, tend() puts them together and gives them to the graphics card a little a frame;
// and makeIsle() hands over what is ready.
// No worker, or a fault in it: the island is made on the spot, as it was.
//   near(docks, x, z, open)   once a frame while the child plays: starts it
//   prepare(id), prepared(id), busy(), tend()
import * as THREE from '../../../vendor/three.module.js';
import { disposeOwned } from '../../../shared/toon.js';
import { ISLANDS, tuningFor, edgeR } from '../sim.js';
import { keeper, unpack } from './kit.js';

const FAR = 16, NEAR = 13, TRIS = 60000, REST = 2500;   // metres from a dock that arm and start it; about how many triangles go over in one frame; ms after landing that the worker starts
const asked = new Set(), sent = new Map();                // islands the worker is making, and what it has sent for the others
let looks = {}, gl = null, world = null, key = (id) => id, maker, job = null, armed = false, since = 0;   // armed by walking away from the dock: arriving starts nothing
const isleOf = (id) => id.split('@')[0];                 // 'home@felt' is Home Isle in felt (index.js)
export function setAhead(o) { looks = o.looks; key = o.key || key; gl = o.renderer; world = { scene: o.scene, sun: o.sun, animals: o.animals }; }
export function landed() { armed = false; since = performance.now(); }
const makes = (id) => !!looks[id] && !!ISLANDS[isleOf(id)] && !ISLANDS[isleOf(id)].indoor;

function worker() {
  if (maker !== undefined) return maker;
  const lost = (why) => { console.warn('the next island is made on the spot:', why); maker = null; job = null; };
  try {
    maker = new Worker(new URL('./maker.js', import.meta.url), { type: 'module' });
    maker.onerror = (e) => lost(e.message);
    maker.onmessage = ({ data }) => {
      if (data.error) { lost(data.error); return; }
      asked.delete(data.id); sent.set(data.id, data); if (job && job.id === data.id && !job.steps) begin();
    };
  } catch (e) { lost(e.message); }
  return maker;
}
function ask(id) { if (!worker() || asked.has(id) || sent.has(id)) return; asked.add(id); maker.postMessage({ id }); }
function begin() { // what the worker sent for this island is used up here
  const data = sent.get(job.id), { store } = looks[job.id]; sent.delete(job.id);
  for (const [k, v] of unpack(data.store)) if (!store.has(k)) store.set(k, v);
  job.parts = unpack(data.isle); job.steps = put(job);
}
export function prepare(id) {
  if (!makes(id) || (job && job.id === id) || !worker()) return;
  drop(); job = { id, steps: null, done: false }; if (sent.has(id)) begin(); else ask(id);
}
export function near(docks, x, z, open) { // open(to): that dock's boat may sail
  let d = 1e9, dock = null; for (const p of docks) { const k = Math.hypot(p.x - x, p.z - z); if (k < d) { d = k; dock = p; } }
  if (!dock) return;
  if (!asked.size && !job && performance.now() - since > REST) for (const p of docks) { const id = key(p.to); if (makes(id) && !sent.has(id) && open(p.to)) { ask(id); break; } }
  if (d > FAR) armed = true;
  if (armed && d < NEAR && open(dock.to)) prepare(key(dock.to));
}
export const busy = () => !!job && !job.done;
export const prepared = (id) => !makes(id) || maker === null || (!!job && job.id === id && job.done);
export function tend() { if (job && job.steps && !job.done && job.steps.next().done) job.done = true; }

// A tiny picture of a few shapes at a time: that is what makes the graphics card take them in and get ready to draw them. Only
// what is on the layer WARM is in it.
const WARM = 4, warm = { scene: null, cam: null, to: null };
function warmUp() {
  if (warm.scene) return;
  warm.scene = new THREE.Scene(); warm.to = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType });
  warm.cam = new THREE.PerspectiveCamera(50, 1, 0.5, 900); warm.cam.position.set(0, 30, 60); warm.cam.lookAt(0, 0, 0); warm.cam.layers.set(WARM);
  const sun = world.sun.clone(), sky = new THREE.HemisphereLight(); sun.shadow.mapSize.set(64, 64); sun.layers.set(WARM); sky.layers.set(WARM); warm.scene.add(sky, sun, sun.target);
}
function* put(j) {
  const look = looks[j.id], data = ISLANDS[isleOf(j.id)], T = tuningFor(data), all = new THREE.Group(), maps = new Set(), seen = new Set(), todo = [];
  j.isle = look.makeIsle({ data, edge: (a) => edgeR(a, T), beach: T.BEACH, keep: keeper(j.parts) });
  j.ground = j.isle.terrain(); all.add(j.ground.group); yield;
  j.plants = j.isle.planting(all); yield;
  for (const p of data.layout) if (look.kinds[p.kind] && !look.HERE.includes(p.kind)) all.add(look.kinds[p.kind](p));
  yield;
  all.traverse((o) => { if (!o.isMesh) return; const key = o.geometry.uuid + o.material.uuid; if (seen.has(key)) return; seen.add(key); todo.push(o); if (o.material.map) maps.add(o.material.map); });
  for (const m of maps) { gl.initTexture(m); yield; }
  warmUp(); warm.scene.environment = world.scene.environment; warm.scene.fog = new THREE.Fog(look.LIGHT.air, ...look.LIGHT.fog); warm.scene.add(all);
  try {
    for (let i = 0; i < todo.length;) {
      const some = [], first = todo[i].material; let n = 0;
      do { const o = todo[i++], g = o.geometry; some.push([o, o.frustumCulled]); n += (g.index || g.attributes.position).count / 3; } while (i < todo.length && n < TRIS && todo[i].material === first);
      for (const [o] of some) { o.layers.set(WARM); o.frustumCulled = false; }
      const was = gl.getRenderTarget(); gl.setRenderTarget(warm.to); gl.render(warm.scene, warm.cam); gl.setRenderTarget(was);
      for (const [o, cull] of some) { o.layers.set(0); o.frustumCulled = cull; }
      yield;
    }
  } finally { warm.scene.remove(all); }
  if (look.before && world.animals) yield* look.before(world.animals);      // what the look does to the cat and the horse
}
function drop() { // made ready, then not sailed to
  const j = job; job = null; if (!j || !j.ground) return;
  j.steps.return(); disposeOwned(j.ground.group); if (j.plants) j.isle.free(j.plants);
}
export function makeIsle(id, o) {
  const j = job; if (!j || j.id !== id || !j.steps) { drop(); return looks[id].makeIsle(o); }
  while (!j.plants) j.steps.next();
  j.steps.return(); job = null;
  return { ...j.isle, terrain: () => j.ground, planting: (scene) => { scene.add(j.plants); return j.plants; } };
}
