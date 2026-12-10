// Shared CC0 model loader (moved out of games/kart/visuals.js for wave 7, so Block Kart and
// Pebble Isle load models the same way). Packs are listed in assets/README.md.
//
// - loadRaw(paths): relit scenes (or null for a file that failed), in order. Never rejects.
// - loadModels({ name: path }): { name: grounded group } for every file that loaded. Never rejects.
// Call each once at module level, never inside a frame loop (wave 6's 4 fps bug).
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

export const BASE = new URL('../assets/third_party/', import.meta.url).href;

// One lit material per source material: the packs ship unlit or PBR materials, and the games
// light everything the same simple way.
const lambertFor = new Map();
function toLambert(m) {
  let l = lambertFor.get(m.uuid);
  if (!l) {
    l = new THREE.MeshLambertMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, side: m.side });
    if (m.opacity < 1) { l.transparent = true; l.opacity = m.opacity; }
    l.name = m.name;
    lambertFor.set(m.uuid, l);
  }
  return l;
}
export function relight(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(toLambert) : toLambert(o.material);
    o.userData.shared = true; // geometry belongs to the asset cache: never dispose it with a world
    o.castShadow = true;
  });
}
// Wrap a model so its base centre sits on the origin, whatever offset the pack gave it.
export function grounded(scene) {
  scene.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(scene);
  const c = b.getCenter(new THREE.Vector3());
  scene.position.set(-c.x, -b.min.y, -c.z);
  const wrap = new THREE.Group();
  wrap.add(scene);
  return wrap;
}

let loader = null;
const get = (path) => new Promise((done) => {
  loader = loader || new GLTFLoader();
  loader.load(BASE + path, (g) => { relight(g.scene); done(g.scene); }, undefined, () => done(null));
});

export const loadRaw = (paths) => Promise.all(paths.map(get));

export function loadModels(files) {
  const names = Object.keys(files);
  return loadRaw(names.map((n) => files[n])).then((scenes) => {
    const out = {};
    names.forEach((n, i) => { if (scenes[i]) out[n] = grounded(scenes[i]); });
    return out;
  });
}
