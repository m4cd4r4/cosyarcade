// A pattern worn on a coat: spots, stripes, zigzags and the rest, laid through the whole shape so nothing needs unwrapping, and over
// whatever the thing is made of (plain toon, felt, clay, real fur). Eyes, noses and small parts keep their own look.
//   wearOn(THREE, root, { a, b, pattern, size, all })   a, b: the marks' two colours (hex); size: marks across its height;
//                                                       all: small parts too (a bowl of soup, a bubble)
//   wearOff(root)                                       its own coat again
export const PATTERNS = ['spots', 'dots', 'bands', 'ribs', 'waves', 'checks', 'zigzag', 'rings', 'diamonds'];
const FACE = /eye|lid|nose|mouth|smile|tongue|whisker|teeth/;
const SMALL = 0.13;                       // a part smaller than this share of the whole height is left alone

const MARKS = `
  float wearCell(vec3 q, out vec3 f) { vec3 c = floor(q); f = q - c - 0.5; return fract(sin(dot(c, vec3(12.99, 78.23, 37.72))) * 43758.5); }
  float wearLine(float v, float half_) { float d = abs(fract(v) - 0.5), w = fwidth(v) * 0.75 + 0.02; return 1.0 - smoothstep(half_ - w, half_ + w, d); }
  float wearMask(vec3 q) {
    vec3 f; float h;
    #if WEAR == 0
      h = wearCell(q * 1.25, f); return 1.0 - smoothstep(0.36, 0.42, length(f) + h * 0.1);
    #elif WEAR == 1
      wearCell(q * 0.72, f); return 1.0 - smoothstep(0.44, 0.48, length(f));
    #elif WEAR == 2
      return wearLine(q.y * 0.85, 0.24);
    #elif WEAR == 3
      return wearLine(atan(q.x, q.z) * 1.5915, 0.24);
    #elif WEAR == 4
      return wearLine(q.y * 0.8 + 0.22 * sin(q.x * 2.6 + q.z * 2.6), 0.23);
    #elif WEAR == 5
      { vec3 s = sin(q * 2.7); return smoothstep(-0.03, 0.03, s.x * s.y * s.z); }
    #elif WEAR == 6
      return wearLine(q.y * 0.8 + abs(fract((q.x + q.z) * 0.55) - 0.5) * 1.1, 0.22);
    #elif WEAR == 7
      { wearCell(q * 0.62, f); float d = length(f); return max(1.0 - smoothstep(0.14, 0.18, d), smoothstep(0.27, 0.31, d) * (1.0 - smoothstep(0.42, 0.46, d))); }
    #else
      wearCell(q * 0.95, f); f = abs(f); return 1.0 - smoothstep(0.5, 0.56, f.x + f.y + f.z);
    #endif
  }`;

function patterned(THREE, mat, U, n, lies) {
  const keep = mat.userData; mat.userData = {};                     // its grain is shared, not copied
  const m = mat.clone(); mat.userData = keep; m.userData = { ...keep, worn: true };
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey.call(mat);
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vWear; uniform float uWearS;\n' + sh.vertexShader.replace('#include <project_vertex>', `vWear = position${lies ? '.xzy' : ''} * uWearS;\n#include <project_vertex>`);
    sh.fragmentShader = `#define WEAR ${n}\nvarying vec3 vWear; uniform vec3 uWearA, uWearB; uniform float uWearK;\n${MARKS}\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float k = wearMask(vWear), s = smoothstep(-0.35, 0.35, sin(vWear.x * 1.3 + vWear.y * 1.7 + vWear.z * 1.1)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uWearA, uWearB, s), k * uWearK); if (diffuseColor.a < 1.0) diffuseColor.a = mix(diffuseColor.a, 0.94, k); }`);   // on a bubble the marks are less see-through
  };
  m.customProgramCacheKey = () => key + '|wear' + n + (lies ? 'flat' : '');
  return m;
}

const face = (o, root) => { for (let p = o; p && p !== root; p = p.parent) if (FACE.test(String(p.userData.part || p.name || ''))) return true; return false; };

export function wearOff(root) {
  root.traverse((o) => { if (!o.userData.wearWas) return; o.material.dispose(); o.material = o.userData.wearWas; delete o.userData.wearWas; });
}
export function wearOn(THREE, root, { a, b = a, pattern, size = 7, all = false }) {
  wearOff(root);
  root.updateWorldMatrix(true, true);
  const box = new THREE.Box3(), one = new THREE.Box3(), parts = [], k = new THREE.Vector3(), clones = new Map(), n = Math.max(0, PATTERNS.indexOf(pattern));
  root.traverse((o) => {
    if (!o.isMesh || o.userData.outline || Array.isArray(o.material) || !o.visible && !o.userData.fur) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    parts.push(o); box.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  });
  const D = box.getSize(new THREE.Vector3()), H = Math.max(0.01, D.y, D.x * 0.7, D.z * 0.7), lies = D.y < 0.3 * Math.max(D.x, D.z);   // a flat thing is measured across, and its stripes run across it
  for (const o of parts) {
    const s = o.getWorldScale(k), w = Math.cbrt(Math.abs(s.x * s.y * s.z));
    if (!all && (o.geometry.boundingSphere.radius * w < H * SMALL || face(o, root))) continue;
    const step = Math.round((w * size / H) * 20) / 20 || 0.05, key = o.material.uuid + step;   // the marks are one size all over, whatever each part was scaled by
    if (!clones.has(key)) clones.set(key, patterned(THREE, o.material, { uWearA: { value: new THREE.Color(a) }, uWearB: { value: new THREE.Color(b) }, uWearS: { value: step }, uWearK: { value: 0.93 } }, n, lies));
    o.userData.wearWas = o.material; o.material = clones.get(key);
  }
  return clones.size;
}
