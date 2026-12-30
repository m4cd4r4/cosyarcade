// A sculpted animal painted in watercolour: its coat becomes thin washes over white paper. Where the light falls the paper shows
// through; pigment gathers in the folds, along the outline and in tide marks where a wash dried; two colours that meet run into
// each other. The same shape and the same meshes, only another material, so it costs no triangles and no extra draws.
//
//   waterOn(THREE, animal)    paints it (made once a coat, put back after waterOff)
//   waterOff(animal)          its own coat again
//   waterReady(THREE, animal) does the slow part of waterOn beforehand, one shape at a step (a generator); nothing changes on screen
//   What is painted: every mesh whose material is named '...-coat', and the eyelids. The eyes, nose, mouth and whiskers are not,
//   so the face stays crisp. animal.userData.wash: how far colours run, in the animal's own metres (0.07 if it does not say).
export const WATER = {
  paper: [0.985, 0.965, 0.92],
  thin: 0.6, dark: 1.42, vivid: 1.35,                // how much a deep colour is thinned, and the most pigment one wash holds; how much purer than the coat
  wash: 0.62, patchy: 0.9, grain: 0.16,   // pigment everywhere; how uneven the wash is; how it settles in the paper's tooth
  edge: 0.8, fold: 0.7, tide: 0.2, meet: 0.5,
  shade: [0.42, 0.3, 0.1], glaze: 0.85,   // the second wash, laid on the side away from the light: what it takes out, and how much of it
};

const laid = new WeakSet();
// For each point: the colour round about it (what runs into it), how deep in a fold it is, and where it is on the whole animal.
function layWash(THREE, g, toRoot, reach) {
  if (laid.has(g)) return; laid.add(g);
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, N = p.count, wash = new Float32Array(N * 4), at = new Float32Array(N * 3), tint = c || new THREE.BufferAttribute(new Float32Array(N * 3).fill(1), 3);
  const cells = new Map(), key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512), in3 = (v) => Math.floor(v / reach), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = key(in3(x), in3(y), in3(z)); let q = cells.get(k); if (!q) cells.set(k, q = new Float64Array(10));
    [x, y, z, tint.getX(i), tint.getY(i), tint.getZ(i), n.getX(i), n.getY(i), n.getZ(i), 1].forEach((a, j) => { q[j] += a; });
    v.set(x, y, z).applyMatrix4(toRoot); at.set([v.x, v.y, v.z], i * 3);
  }
  for (const q of cells.values()) for (let j = 0; j < 9; j++) q[j] /= q[9];
  for (let i = 0; i < N; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), a = in3(x), b = in3(y), d = in3(z); let w = 0, r = 0, gr = 0, bl = 0, fold = 0;
    for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) for (let h = -1; h <= 1; h++) {
      const q = cells.get(key(a + e, b + f, d + h)); if (!q) continue;
      const same = q[6] * nx + q[7] * ny + q[8] * nz; if (same <= 0) continue;                        // the other side of an ear does not run through
      const X = q[0] - x, Y = q[1] - y, Z = q[2] - z, k = same * Math.exp(-(X * X + Y * Y + Z * Z) / (reach * reach)); w += k; r += q[3] * k; gr += q[4] * k; bl += q[5] * k; fold += (X * nx + Y * ny + Z * nz) * k;
    }
    if (w > 0) wash.set([r / w, gr / w, bl / w, fold / w / reach], i * 4); else wash.set([tint.getX(i), tint.getY(i), tint.getZ(i), 0], i * 4);
  }
  g.setAttribute('aTint', tint); g.setAttribute('aWash', new THREE.BufferAttribute(wash, 4)); g.setAttribute('aAt', new THREE.BufferAttribute(at, 3));
}

const f3 = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(', ')})`, f1 = (v) => v.toFixed(3);
function waterStuff(THREE, dry) {
  const W = WATER, m = new THREE.MeshLambertMaterial({ color: dry.map ? 0xffffff : dry.color.clone(), side: dry.side, fog: dry.fog });
  m.name = dry.name + '-water'; m.userData.dressed = true;                                            // a look leaves it as it is
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 aTint, aAt; attribute vec4 aWash; varying vec3 vTint, vAt; varying vec4 vWash;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTint = aTint; vAt = aAt; vWash = aWash;');
    sh.fragmentShader = `varying vec3 vTint, vAt; varying vec4 vWash;
      float wh(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
      float wn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); i += 64.0;
        return mix(mix(mix(wh(i), wh(i + vec3(1, 0, 0)), f.x), mix(wh(i + vec3(0, 1, 0)), wh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(wh(i + vec3(0, 0, 1)), wh(i + vec3(1, 0, 1)), f.x), mix(wh(i + vec3(0, 1, 1)), wh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float wf(vec3 p) { return 0.56 * wn(p) + 0.29 * wn(p * 2.1 + 7.3) + 0.15 * wn(p * 4.4 + 3.1); }
      vec3 pigment;\n` + sh.fragmentShader
      .replace('#include <color_fragment>', 'pigment = diffuseColor.rgb; diffuseColor.rgb = vec3(1.0);')           // the lamps light white paper; the paint comes after
      .replace('#include <opaque_fragment>', `
        { vec3 flatly = vec3(0.0);
          #if NUM_DIR_LIGHTS > 0
            flatly += directionalLights[0].color * 0.8;
          #endif
          #if NUM_HEMI_LIGHTS > 0
            flatly += 0.5 * (hemisphereLights[0].skyColor + hemisphereLights[0].groundColor);
          #endif
          flatly *= 0.3183; const vec3 L = vec3(0.3, 0.59, 0.11);
          float lit = clamp(dot(outgoingLight, L) / max(1e-4, dot(flatly, L)), 0.0, 1.2);
          float bloom = wf(vAt * 3.1 + 11.0), small = wf(vAt * 8.5), size = length(fwidth(vAt));
          float tooth = mix(wn(vAt * 62.0), 0.5, smoothstep(0.006, 0.018, size));                                    // far off, the paper is smooth
          float side = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          float run = smoothstep(0.3, 0.7, small); vec3 mine = pigment * vTint, near = pigment * vWash.rgb, c = mix(mine, near, 0.25 + 0.75 * run);
          float meet = smoothstep(0.04, 0.3, dot(sqrt(near) - sqrt(mine), vec3(0.333)));                              // on the darker side only
          vec3 A = -log(max(c, vec3(0.012))); float deep = max(A.r, max(A.g, A.b)); A *= min(1.0, ${f1(W.dark)} / (1.0 + ${f1(W.thin)} * deep));
          float grey = smoothstep(1.6, 3.4, min(A.r, min(A.g, A.b)) * (1.0 + ${f1(W.thin)} * deep) / ${f1(W.dark)});  // black is never black in a paint box: it is indigo with plum and teal run into it
          A = mix(A, A * mix(vec3(1.02, 1.12, 0.74), vec3(1.3, 0.92, 0.72), smoothstep(0.35, 0.65, bloom)), grey);
          { float mean = dot(A, vec3(0.3333)); A = max(vec3(0.0), mean + (A - mean) * ${f1(W.vivid)}); }
          A *= 1.0 + 0.45 * (1.0 - grey) * (vec3(small, bloom, 1.0 - small) - 0.5);
          float pool = ${f1(W.edge)} * smoothstep(0.5, 0.92, side + 0.22 * (small - 0.5)) + ${f1(W.fold)} * smoothstep(0.0, 0.22, vWash.a) + ${f1(W.meet)} * meet * (0.5 + run);
          float b2 = fract(bloom * 3.4), tide = smoothstep(0.55, 0.95, b2) * (1.0 - smoothstep(0.95, 1.0, b2));     // a pale pool with a dark rim
          float shade = 1.0 - smoothstep(0.34, 0.7, lit + 0.16 * (small - 0.5)), glow = smoothstep(0.78, 1.2, lit + 0.12 * (small - 0.5));
          float D = ${f1(W.wash)} + ${f1(W.patchy)} * (bloom - 0.5) + pool + ${f1(W.tide)} * tide + 0.3 * shade - 0.4 * glow;
          D = max(0.14, D) * (1.0 + ${f1(W.grain)} * (tooth - 0.5) * 2.0);
          vec3 wet = ${f3(W.paper)} * exp(-A * D - ${f3(W.shade)} * (${f1(W.glaze)} * shade * (0.8 + 0.4 * small) + 0.3 * pool));
          outgoingLight = wet * flatly * mix(0.9, 1.12, smoothstep(0.1, 1.0, lit)); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'watercolour';
  return m;
}

const wets = new WeakMap();                // a coat's own material to its painted one; thrown away together
function wetOf(THREE, dry) {
  let w = wets.get(dry); if (w) return w;
  w = waterStuff(THREE, dry); wets.set(dry, w); let gone = false;
  const both = () => { if (gone) return; gone = true; wets.delete(dry); dry.dispose(); w.dispose(); };
  dry.addEventListener('dispose', both); w.addEventListener('dispose', both);
  return w;
}
function skinsOf(animal) {
  const lids = new Set((animal.userData.lids || []).flatMap((l) => [l.lid.children[0], l.under.children[0]])), out = [];
  animal.traverse((o) => { if (o.isMesh && !o.userData.outline && !o.userData.fur && (lids.has(o) || (!o.userData.noOutline && /-coat(-water)?$/.test(o.material.name || '')))) out.push(o); });
  return out;
}
function lay(THREE, animal, o) { // where the shape sits on the animal is read now: between two steps the animal may have moved
  animal.updateWorldMatrix(true, true); layWash(THREE, o.geometry, new THREE.Matrix4().copy(animal.matrixWorld).invert().multiply(o.matrixWorld), animal.userData.wash || 0.07);
}
export function* waterReady(THREE, animal) { for (const o of skinsOf(animal)) if (!laid.has(o.geometry)) { lay(THREE, animal, o); yield; } }
export function waterOn(THREE, animal) {
  if (animal.userData.wet) return;
  const skins = skinsOf(animal);
  for (const o of skins) { if (!laid.has(o.geometry)) lay(THREE, animal, o); o.userData.dry = o.material; o.material = wetOf(THREE, o.material); }
  animal.userData.wet = skins;
}
export function waterOff(animal) {
  const skins = animal.userData.wet; if (!skins) return;
  for (const o of skins) { o.material = o.userData.dry; delete o.userData.dry; }
  animal.userData.wet = null;
}
