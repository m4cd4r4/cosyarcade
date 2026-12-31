// kart3d: many of one shape in one draw call, filled afresh each frame (hazard-vis.js, folk-vis.js): begin(), then
// add(place, turn, size, tint) or put(matrix, tint) for each, then end(). The materials are the level's own stuff.
import * as THREE from '../../vendor/three.module.js';
import { kitMat } from './wake-style.js';

const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _c = new THREE.Color();

// The look's own stuff over a painted shape. S: the level's style, or none.
export const stuffOf = (S, plain) => (S ? kitMat(S, { vertexColors: true, side: S.twoSided ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!S.folded }, S.treeGrain) : plain());

export function batch(look, scene, geo, mat, n, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, _c.set('#ffffff'));
  im.castShadow = im.receiveShadow = shadow; im.frustumCulled = false; im.count = 0; im.visible = false;
  look.swap(im); scene.add(im);
  let c = 0;
  const put = (m, tint) => { im.setMatrixAt(c, m); im.setColorAt(c++, _c.set(tint)); };
  return {
    im, put,
    begin() { c = 0; },
    add(p, q, x, y, z, tint) { put(_m.compose(p, q, _s.set(x, y, z)), tint); },
    end() { im.count = c; im.visible = c > 0; if (c) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } },
    get n() { return c; },
  };
}
