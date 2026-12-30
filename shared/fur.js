// Real fur for a sculpted cat (cat-model.js): the skin drawn again and again, each time a little further out, keeping only
// the dots where a hair passes. The hairs lie the way a cat's do (back from the nose, down the legs, along the tail), lean with the
// wind of running, float up in a jump, stand in spikes when wet and puff out after a shake. One draw for each part of the cat.
//
//   furOn(THREE, cat, { shells })   grows it (made once a cat, shown again after furOff); returns cat.userData.fur
//   cat.userData.fur                { wet(k), puff(k) } 0 to 1, each eases there by itself; thin(n) draws n skins at most
//   each shape says how its hair lies: geometry.userData.hair(x, y, z, nx, ny, nz) -> [combX, combY, combZ, length 0..1.3]
export const FUR = {
  shells: 16, few: 8, least: 4, perPixel: 1.1,   // skins drawn close up; on a slow machine; far off; skins for each pixel the hair is long
  strands: 54, wetStrands: 12,            // hairs across one unit of cat; the spikes of a wet one
  lean: 0.055, most: 0.16, spring: 9,     // how far a world unit a second bends the tips, the most they bend, how fast they follow
  puff: 0.75, slick: 0.35,                // longer when puffed, shorter when wet
};

const lies = new WeakSet();
function layHair(THREE, g) {
  if (lies.has(g)) return; lies.add(g);
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 4), hair = g.userData.hair;
  for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), [x, y, z, l] = hair(p.getX(i), p.getY(i), p.getZ(i), nx, ny, nz), d = x * nx + y * ny + z * nz;
    out.set([x - nx * d, y - ny * d, z - nz * d, l], i * 4);           // along the skin only
  }
  g.setAttribute('aHair', new THREE.BufferAttribute(out, 4));
}

function hairStuff(THREE, U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.75, metalness: 0, envMapIntensity: 0.4 });
  m.name = 'cat-fur';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `attribute vec4 aHair; uniform vec3 uSway; uniform vec4 uHair; uniform float uShells; varying vec3 vSkin, vN0, vAlong; varying float vH, vL;\n` + sh.vertexShader.replace('#include <begin_vertex>', `
      vH = (float(gl_InstanceID) + 1.0) / uShells; vSkin = position; vN0 = normal; vL = clamp(aHair.w * 1.25, 0.0, 1.0);
      float len = uHair.x * aHair.w * (1.0 + uHair.z * ${FUR.puff} - uHair.y * ${FUR.slick});
      mat3 toSkin = transpose(mat3(modelMatrix)); vec3 sway = toSkin * uSway / max(1e-4, dot(toSkin[0], toSkin[0]));
      vec3 bend = aHair.xyz * (0.95 - 0.7 * uHair.z) + sway / max(uHair.x, 0.03) * 0.5; bend -= normal * dot(bend, normal); bend *= min(1.0, 1.5 / max(1e-3, length(bend)));
      vec3 transformed = position + (normal * vH * (1.0 - 0.22 * min(1.0, length(bend)) * vH) + bend * vH * vH * 0.85) * len;
      vAlong = normalMatrix * normalize(normal + bend * vH * 1.7);`);
    sh.fragmentShader = `uniform vec4 uHair; varying vec3 vSkin, vN0, vAlong; varying float vH, vL;
      float h13(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
      float strand; \n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n = normalize(vN0), q = (vSkin + 0.014 * sin(vSkin.yzx * 61.0) + 0.009 * sin(vSkin.zxy * 97.0)) * mix(${FUR.strands.toFixed(1)}, ${FUR.wetStrands.toFixed(1)}, step(0.5, uHair.y)), c = floor(q), f = q - c - 0.5;
          strand = h13(c + 7.0); f -= 0.55 * (vec3(strand, h13(c + 31.0), h13(c + 57.0)) - 0.5); f -= n * dot(f, n);
          float tuft = 0.5 + 0.5 * sin(vSkin.x * 23.0 + sin(vSkin.y * 17.0) * 2.0) * sin(vSkin.y * 19.0 + vSkin.z * 21.0);
          float tall = (0.55 + 0.45 * strand) * (0.8 + 0.2 * tuft), fat = 0.72 * pow(max(0.0, 1.0 - vH / tall), 0.5 + 0.45 * uHair.y);
          if ((vH > tall || length(f) > fat) && !(uHair.y > 0.5 && vH < 0.14)) discard;       // wet: dark skin between the spikes
          diffuseColor.rgb *= mix(mix(0.93 - 0.3 * uHair.y, 0.5, vL), mix(1.03, 1.14, vL), smoothstep(0.0, 0.85, vH)) * (1.0 + 0.34 * vL * (strand - 0.5)) * (1.0 - 0.38 * uHair.y); }`)
      .replace('#include <opaque_fragment>', `
        #if NUM_DIR_LIGHTS > 0
          { vec3 T = normalize(vAlong), H = normalize(directionalLights[0].direction + normalize(vViewPosition)); float a = dot(T, H), s = sqrt(max(0.0, 1.0 - a * a));
            outgoingLight += directionalLights[0].color * (0.012 + 0.03 * diffuseColor.rgb) * (pow(s, 22.0) * 1.1 + uHair.y * pow(s, 90.0) * 3.0) * vH * step(0.0, dot(normal, directionalLights[0].direction) + 0.25); }
        #endif
        outgoingLight += diffuseColor.rgb * 0.45 * pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.0) * vH;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cat-fur';
  return m;
}

export function furOn(THREE, cat, { shells = FUR.shells } = {}) {
  const u = cat.userData;
  if (u.fur) { for (const m of u.fur.meshes) m.visible = true; return u.fur; }
  const U = { uShells: { value: shells }, uSway: { value: new THREE.Vector3() }, uHair: { value: new THREE.Vector4(u.hair || 0.08, 0, 0, 0) } }, mat = hairStuff(THREE, U), meshes = [], want = { wet: 0, puff: 0 }, one = new THREE.Matrix4(), skins = [];
  cat.traverse((o) => { if (o.isMesh && !o.userData.outline && o.geometry.userData.hair) skins.push(o); });
  for (const o of skins) {
    layHair(THREE, o.geometry);
    const f = new THREE.InstancedMesh(o.geometry, mat, shells); for (let i = 0; i < shells; i++) f.setMatrixAt(i, one);
    Object.assign(f.userData, { noToon: true, noOutline: true, fur: true }); f.castShadow = false; f.receiveShadow = true; f.raycast = () => {};
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); f.boundingSphere = o.geometry.boundingSphere.clone(); f.boundingSphere.radius += 0.35;   // off the screen: not drawn
    o.add(f); meshes.push(f);
  }
  // the first part drawn each frame works out how the cat has moved since the last one, and how many skins its size on the screen needs
  const at = new THREE.Vector3(), was = new THREE.Vector3(NaN, 0, 0), go = new THREE.Vector3(), go2 = new THREE.Vector3(); let then = 0, top = shells;
  const count = (n) => { if (n === U.uShells.value) return; U.uShells.value = n; for (const m of meshes) m.count = n; };
  const tick = (renderer, scene, camera) => {
    const now = performance.now(), dt = Math.min(0.1, (now - then) / 1000); if (dt < 0.002) return; then = now;
    at.setFromMatrixPosition(cat.matrixWorld); if (Number.isNaN(was.x) || at.distanceTo(was) > 3) was.copy(at);
    go.subVectors(was, at).multiplyScalar(FUR.lean / dt); was.copy(at);
    const breeze = 0.012, run = Math.min(1, go.length() / 0.2), t = now / 1000;                       // a breath of wind always; a flutter while running
    go.x += Math.sin(t * 1.7) * breeze + Math.sin(t * 21) * 0.018 * run; go.z += Math.cos(t * 1.3) * breeze; go.y += Math.sin(t * 17) * 0.02 * run - 0.01;
    if (go.length() > FUR.most) go.setLength(FUR.most);
    const px = U.uHair.value.x * cat.matrixWorld.getMaxScaleOnAxis() * (camera.isPerspectiveCamera ? camera.projectionMatrix.elements[5] / Math.max(0.1, camera.getWorldPosition(go2).distanceTo(at)) : camera.projectionMatrix.elements[5]) * renderer.domElement.height / 2;
    count(Math.max(FUR.least, Math.min(top, Math.round(px * FUR.perPixel / 2) * 2)));
    U.uSway.value.lerp(go, 1 - Math.exp(-FUR.spring * dt));
    const h = U.uHair.value, k = 1 - Math.exp(-4 * dt); h.y += (want.wet - h.y) * k; h.z += (want.puff - h.z) * k;
  };
  // a slower machine draws fewer skins
  const thin = (n) => { top = n; };
  for (const m of meshes) m.onBeforeRender = tick;
  u.fur = { U, meshes, thin, wet: (k) => { want.wet = k; }, puff: (k) => { want.puff = k; } };
  return u.fur;
}
export function furOff(cat) { const f = cat.userData.fur; if (f) for (const m of f.meshes) m.visible = false; }
