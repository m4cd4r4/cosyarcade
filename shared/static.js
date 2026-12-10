// Still scenery, made cheap (perf audit 2026-11-19: no file froze anything, and updateMatrixWorld topped every
// 3D profile; Sunny Loop and Zigzag drew one object per prop).
// - freeze(root): work out the matrices of root and everything under it once, then stop three.js recomposing
//   them every frame. Call it after the last move. Moved it again? Call freeze again.
// - thaw(o): an object inside a frozen tree that does move (a spinner bar). Its children stay frozen to it.
// - bake(root): every still mesh under root becomes part of one mesh per material (one draw call each), baked
//   in root's space. Same triangles, same picture. Plain flat-coloured Lambert materials (no texture, no glow)
//   all share one mesh: each triangle carries its material's colour as a vertex colour, as shared/places/merge.js
//   does, so 70 materials cost one draw call. Mark anything that moves, or that code keeps a handle on, with
//   userData.moves = true first: it and everything under it is left alone (root itself may be a mover: its
//   children are baked in its own space). See-through meshes and ones already baked are left alone too.
// Neither changes how anything looks. Both are for scenery only, never a character rig.
import * as THREE from '../vendor/three.module.js';

export function freeze(root) {
  root.updateWorldMatrix(true, false);
  root.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  root.updateMatrixWorld(true);
  return root;
}
export function thaw(o) { o.matrixAutoUpdate = true; return o; }

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _nm = new THREE.Matrix3();

// Append one mesh's triangles (the index range start..start+count, or all of it) to a bucket, in root's space.
function pour(bucket, mesh, toRoot, start, count, tint) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
  if (!P || !N) return false;
  const I = g.index, total = I ? I.count : P.count;
  const from = start || 0, to = Math.min(total, count == null || count === Infinity ? total : from + count);
  _m.multiplyMatrices(toRoot, mesh.matrixWorld);
  _nm.getNormalMatrix(_m);
  const flip = _m.determinant() < 0; // a mirrored prop: swap two corners so the face still points out
  for (let t = from; t + 2 < to; t += 3) {
    for (const k of flip ? [0, 2, 1] : [0, 1, 2]) {
      const i = I ? I.getX(t + k) : t + k;
      _v.fromBufferAttribute(P, i).applyMatrix4(_m);
      _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
      bucket.pos.push(_v.x, _v.y, _v.z); bucket.nor.push(_n.x, _n.y, _n.z);
      if (bucket.uv) bucket.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      if (tint) bucket.col.push(tint.r, tint.g, tint.b);
      else if (bucket.col) bucket.col.push(C ? C.getX(i) : 1, C ? C.getY(i) : 1, C ? C.getZ(i) : 1);
    }
  }
  return true;
}

// A material whose whole look is its colour: the same picture as white with that colour on every vertex.
const plain = (m) => m.isMeshLambertMaterial && !m.map && !m.vertexColors && !m.transparent && m.opacity === 1 && !m.alphaTest
  && !m.flatShading && !m.wireframe && m.fog === true && m.toneMapped === true && m.depthWrite && m.depthTest && !m.polygonOffset
  && m.blending === THREE.NormalBlending && m.emissive.getHex() === 0 && !m.emissiveMap && !m.alphaMap && !m.aoMap && !m.lightMap
  && !m.envMap && !m.specularMap;
const colourMats = new Map(); // one shared vertex-coloured material per side
function colourMat(side) {
  let m = colourMats.get(side);
  if (!m) { m = new THREE.MeshLambertMaterial({ vertexColors: true, side }); m.name = 'baked-colours'; colourMats.set(side, m); }
  return m;
}

export function bake(root) {
  root.updateWorldMatrix(true, true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), done = [];
  // left as they are: instanced and skinned meshes, a mesh with children, and one flagged for the toon pass
  const still = (o) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.morphTargetInfluences && o.geometry.attributes.normal
    && o.children.length === 0 && !o.userData.noToon && !o.userData.outline && !o.userData.baked
    && ![].concat(o.material).some((m) => m.transparent);
  const walk = (o) => {
    if (!o.visible || (o !== root && o.userData.moves)) return;
    if (o !== root && still(o)) {
      const mats = [].concat(o.material), groups = Array.isArray(o.material) ? o.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
      for (const gr of groups) {
        const mat = mats[gr.materialIndex];
        if (!mat) continue;
        const flat = plain(mat);
        const key = (flat ? 'flat' + mat.side : mat.uuid) + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '') + o.renderOrder;
        let b = buckets.get(key);
        if (!b) {
          b = { mat: flat ? colourMat(mat.side) : mat, cast: o.castShadow, receive: o.receiveShadow, order: o.renderOrder, pos: [], nor: [],
            uv: !flat && mat.map ? [] : null, col: flat || mat.vertexColors ? [] : null };
          buckets.set(key, b);
        }
        pour(b, o, toRoot, gr.start, gr.count, flat ? mat.color : null);
      }
      done.push(o);
      return;
    }
    for (const c of o.children.slice()) walk(c);
  };
  walk(root);
  for (const o of done) o.removeFromParent();
  // groups that held nothing but baked meshes are empty now: drop them, deepest first
  const empty = [];
  root.traverse((o) => { if (o !== root && !o.isMesh && !o.isLight && !o.isCamera && !o.userData.moves) empty.push(o); });
  for (const o of empty.reverse()) if (o.children.length === 0) o.removeFromParent();
  for (const b of buckets.values()) {
    if (!b.pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    if (b.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    if (b.col) g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.receive; m.renderOrder = b.order;
    m.userData.baked = true;
    root.add(m);
  }
  return root;
}

// bakeApart(root, parts): the per-island variant (laptop check, 2026-11-20). bake(root) makes one world-sized mesh
// that is never fully off screen, so islands behind the camera are drawn anyway. Here each part (a floating island)
// is baked on its own, in its own space: its mesh is island-sized and three.js skips it when it is out of view. The
// rest of root bakes as bake(root) does (already-baked meshes are left alone). More draw calls, fewer triangles.
export function bakeApart(root, parts) {
  for (const p of parts) bake(p);
  return bake(root);
}
