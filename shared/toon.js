// Console-cartoon look for Cosy Arcade (the look of console cartoon games:
// style qualities only, never a specific game's characters or art):
// - toonify(root, opts): every mesh gets soft banded toon shading (3 tones), optional rim light.
// - addOutlines(root, opts): a dark outline of constant screen width round every mesh
//   (inverted hull pushed out along smoothed normals, so faceted low-poly models still get a clean line).
// - setOutlineSize(w, h): call on resize so the outline stays the same width in pixels.
// Wave 7 uses it first (Pebble Isle); Block Kart and the rest follow once the look is approved.
import * as THREE from '../vendor/three.module.js';
import { mergeVertices } from '../vendor/BufferGeometryUtils.js';

export const STYLE = {
  tones: [110, 190, 255],   // light bands, dark to bright (0-255): fewer = more cartoony
  rim: { colour: 0xffffff, strength: 0.45, power: 2.6 },
  outline: { px: 2.4, colour: 0x2a2440, refHeight: 768 }, // px at a 768-tall screen, scales with height
};

// Kenney Nature Kit leaves are teal; recolour by material name to a brighter, warmer green.
// Call once on each loaded model, before cloning (clones share the material).
export const LEAF_COLOURS = { leafsGreen: 0x5cc84a, leafsDark: 0x3fa443, grass: 0x55c447 };
export function greenLeaves(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) { const c = LEAF_COLOURS[m.name]; if (c != null && m.color) m.color.setHex(c); }
  });
  return root;
}

// ------------------------------------------------------------- toon shading --
let gradient = null;
function gradientMap() {
  if (gradient) return gradient;
  const n = STYLE.tones.length, data = new Uint8Array(n * 4);
  STYLE.tones.forEach((v, i) => data.set([v, v, v, 255], i * 4));
  gradient = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

function addRim(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.rimColour = { value: new THREE.Color(STYLE.rim.colour) };
    sh.uniforms.rimStrength = { value: STYLE.rim.strength };
    sh.uniforms.rimPower = { value: STYLE.rim.power };
    sh.fragmentShader = 'uniform vec3 rimColour; uniform float rimStrength; uniform float rimPower;\n' + sh.fragmentShader.replace(
      '#include <dithering_fragment>',
      'float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), rimPower);\n' +
      'gl_FragColor.rgb += rimColour * rimF * rimStrength;\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'toon-rim';
}

const toonFor = new Map();
export function toonMaterial(src, { rim = false } = {}) {
  const key = src.uuid + (rim ? ':rim' : '');
  let m = toonFor.get(key);
  if (m) return m;
  m = new THREE.MeshToonMaterial({
    color: src.color ? src.color.clone() : 0xffffff,
    map: src.map || null,
    gradientMap: gradientMap(),
    side: src.side,
    transparent: !!src.transparent,
    opacity: src.opacity ?? 1,
    vertexColors: !!src.vertexColors,
    emissive: src.emissive ? src.emissive.clone() : 0x000000,
    fog: src.fog !== false,
  });
  m.name = src.name;
  if (rim) addRim(m);
  toonFor.set(key, m);
  return m;
}

// Only lit materials change: unlit ones (flames, headlights, sky, particles) keep their glow.
const lit = (m) => m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial;
const swap = (m, opts) => (lit(m) ? toonMaterial(m, opts) : m);
// Another look (a clay island, a felt one) may take over the shading: a function(root, opts), or null for the cartoon.
let dress = null;
export const setDress = (fn) => { dress = fn; };
export function toonify(root, opts = {}) {
  if (dress) return dress(root, opts);
  root.traverse((o) => {
    if (!o.isMesh || o.userData.outline || o.userData.noToon) return;
    o.material = Array.isArray(o.material) ? o.material.map((x) => swap(x, opts)) : swap(o.material, opts);
  });
  return root;
}

// ----------------------------------------------------------------- outlines --
const outlineMats = new Map();
const resolution = new THREE.Vector2(1024, 768);
export function setOutlineSize(w, h) { resolution.set(w, h); }

function outlineMaterial(colour) {
  let m = outlineMats.get(colour);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: { colour: { value: new THREE.Color(colour) }, px: { value: STYLE.outline.px }, res: { value: resolution }, refH: { value: STYLE.outline.refHeight } },
    vertexShader: `
      attribute vec3 smoothNormal;
      uniform float px; uniform vec2 res; uniform float refH;
      void main() {
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 vn = normalize(normalMatrix * smoothNormal);
        vec2 dir = (projectionMatrix * vec4(vn, 0.0)).xy;
        float l = length(dir);
        dir = l > 1e-5 ? dir / l : vec2(0.0);
        clip.xy += dir * (px * res.y / refH) * clip.w * 2.0 / res;
        gl_Position = clip;
      }`,
    fragmentShader: 'uniform vec3 colour; void main() { gl_FragColor = vec4(colour, 1.0); }',
    side: THREE.BackSide,
  });
  outlineMats.set(colour, m);
  return m;
}

// Smoothed normals per geometry: the hull must not split at the hard edges of low-poly models.
const hullFor = new Map();
function hullGeometry(geo) {
  let h = hullFor.get(geo.uuid);
  if (h) return h;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', geo.attributes.position);
  if (geo.index) g.setIndex(geo.index);
  h = mergeVertices(g, 1e-3);
  h.computeVertexNormals();
  h.setAttribute('smoothNormal', h.attributes.normal);
  hullFor.set(geo.uuid, h);
  return h;
}

export function addOutlines(root, { colour = STYLE.outline.colour } = {}) {
  const meshes = [];
  // Instanced meshes get no hull (one hull mesh cannot follow every instance).
  root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.outline && !o.userData.noOutline && o.visible) meshes.push(o); });
  for (const o of meshes) {
    if (o.children.some((c) => c.userData.outline)) continue;
    const hull = new THREE.Mesh(hullGeometry(o.geometry), outlineMaterial(colour));
    hull.userData.outline = true;
    hull.userData.shared = true;
    hull.castShadow = false; hull.receiveShadow = false;
    o.add(hull);
  }
  return root;
}

// Free the GPU memory of a character built fresh for one race (a cat or a cast critter): its own
// geometries and materials, plus the outline hull and toon material the caches made for them.
// Only call it on a tree whose geometry and materials nothing else uses (never a pack model clone).
export function disposeOwned(root) {
  const geos = new Set(), mats = new Set();
  root.traverse((o) => {
    if (!o.isMesh || o.userData.outline) return;
    geos.add(o.geometry);
    for (const m of [].concat(o.material)) mats.add(m);
  });
  for (const g of geos) {
    g.dispose();
    const h = hullFor.get(g.uuid);
    if (h) { h.dispose(); hullFor.delete(g.uuid); }
  }
  for (const m of mats) {
    if (m.map && m.map.userData.once) m.map.dispose();   // a picture painted for this one thing (a dock's sign), never a shared one
    m.dispose();
    for (const [k, v] of toonFor) if (v === m) toonFor.delete(k);
  }
}

// Both at once: the usual call for a character or a prop.
export const cartoon = (root, opts = {}) => (dress ? dress(root, opts) : addOutlines(toonify(root, opts), opts));
