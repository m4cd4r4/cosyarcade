// Block Kart - bakes a computer kart's critter driver into one mesh (round 2: 8 karts on the grid).
// A shared/cast build3D critter is 24 to 80 small meshes, each with its own outline hull: seven of them doubled the
// track's draw calls and dropped Sunny Loop under 50 fps. Baked, a critter is 2 draw calls (its body, its outline),
// plus any see-through parts (the bee's wings) kept as they are. The pose is frozen (the kart's own bob and lean
// still move it); colours stay the critter's own palette, carried as vertex colours.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { toonMaterial, addOutlines } from '../../shared/toon.js';

const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
const BASE = new THREE.MeshLambertMaterial({ vertexColors: true });

// raw = an un-cartooned build3D group. Returns a group; userData.own lists what to free with freeBaked().
export function bakeCritter(raw) {
  raw.updateMatrixWorld(true);
  _inv.copy(raw.matrixWorld).invert();
  const body = [], hull = [], keep = [];
  raw.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (Array.isArray(m) || m.transparent || !m.color || !o.visible) { keep.push(o); return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    g.applyMatrix4(_m.multiplyMatrices(_inv, o.matrixWorld));
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([m.color.r, m.color.g, m.color.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    body.push(g);
    if (!o.userData.noOutline) { const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position); hull.push(h); }
  });
  const group = new THREE.Group();
  const own = [];
  const merged = mergeGeometries(body);
  const mesh = new THREE.Mesh(merged, toonMaterial(BASE, { rim: true }));
  mesh.castShadow = true;
  own.push(merged);
  // the outline: a hull of the outlined parts only (eyes and small details stay clean), parked on the body mesh
  if (hull.length) {
    const hg = mergeGeometries(hull);
    const src = new THREE.Mesh(hg, BASE);
    addOutlines(src);
    const h = src.children[0];
    if (h) { src.remove(h); mesh.add(h); own.push(h.geometry); }
    own.push(hg);
  }
  for (const g of body) g.dispose();
  group.add(mesh);
  // see-through parts stay as they were, in their place
  for (const o of keep) {
    const c = new THREE.Mesh(o.geometry, o.material);
    _m.multiplyMatrices(_inv, o.matrixWorld);
    _m.decompose(c.position, c.quaternion, c.scale);
    group.add(c);
    own.push(o.geometry, o.material);
  }
  group.userData = { critter: raw.userData.critter, baked: true, own };
  return group;
}

// Free a baked critter: its merged geometries, its hull, its see-through parts (never the shared toon material).
export function freeBaked(g) { for (const x of g.userData.own || []) x.dispose(); g.userData.own = []; }
