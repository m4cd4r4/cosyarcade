// What both looks are built with: one lit material that can wear any surface (clay with thumbprints, paper with fibres),
// the surfaces themselves, soft hand-made shapes, and swarms of things that move. All drawn in code, no files.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries, mergeVertices } from '../../vendor/BufferGeometryUtils.js';
import { TAU, mix, clamp, seeded } from './maths.js';

// ---------------------------------------------------------------- the material
// grain: a picture of slopes (red, green) and height (blue) laid on from three sides, so nothing needs unwrapping.
// scale: repeats a metre; bump: how deep; tone: how much the height darkens; glow: colour let through where light turns
// to shade, as clay and petals do; through: light from behind; fuzz: a soft pale rim.
export function stuff(o, { grain, scale = 0.4, bump = 1, tone = 0.2, glow = 0.2, through = 0, fuzz = 0 }) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
  const U = { uGrain: { value: grain }, uG: { value: new THREE.Vector4(scale, bump, tone, fuzz) }, uL: { value: new THREE.Vector2(glow, through) }, uSlip: { value: 0 } };
  mat.userData.u = U;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vGp, vGn; varying mat3 vGm;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vGn = normal; vGp = position; vGm = normalMatrix;
      #ifdef USE_INSTANCING
        vGp = position * length(instanceMatrix[1].xyz) + float(gl_InstanceID) * 1.73;
        vGm = normalMatrix * mat3(normalize(instanceMatrix[0].xyz), normalize(instanceMatrix[1].xyz), normalize(instanceMatrix[2].xyz));
      #endif`);
    sh.fragmentShader = 'varying vec3 vGp, vGn; varying mat3 vGm; uniform sampler2D uGrain; uniform vec4 uG; uniform vec2 uL; uniform float uSlip;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gW = pow(abs(normalize(vGn)), vec3(4.0)); gW /= gW.x + gW.y + gW.z; vec3 gP = vGp * uG.x + uSlip;
        vec3 gA = texture2D(uGrain, gP.zy).xyz - 0.5, gB = texture2D(uGrain, gP.xz).xyz - 0.5, gC = texture2D(uGrain, gP.xy).xyz - 0.5;
        diffuseColor.rgb *= 1.0 + 2.0 * uG.z * (gA.z * gW.x + gB.z * gW.y + gC.z * gW.z);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 g = vGm * (gW.x * vec3(0.0, gA.y, gA.x) + gW.y * vec3(gB.x, 0.0, gB.y) + gW.z * vec3(gC.x, gC.y, 0.0));
          normal = normalize(normal - uG.y * (g - normal * dot(g, normal))); }`)
      .replace('#include <opaque_fragment>', `
        #if NUM_DIR_LIGHTS > 0
          { float d = dot(normal, directionalLights[0].direction); vec3 c = directionalLights[0].color * diffuseColor.rgb;
            outgoingLight += c * (uL.x * smoothstep(-0.8, 0.05, d) * (1.0 - smoothstep(0.05, 0.7, d)) + uL.y * max(0.0, -d)) * 0.3183; }
        #endif
        outgoingLight += diffuseColor.rgb * uG.w * pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.5);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'looks-stuff';
  return mat;
}

// ---------------------------------------------------------------- surfaces
// in a worker there is no page: painted on the processor there, so the graphics card stays free for the game
const PAGE = typeof document !== 'undefined';
export function canvas(w, h, draw) { const c = PAGE ? document.createElement('canvas') : new OffscreenCanvas(w, h); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: !PAGE }), w, h); return c; }
// art: a canvas, or a bitmap from the worker (already turned over)
export function texture(art, repeat = false) {
  const t = new THREE.CanvasTexture(art); if (typeof ImageBitmap !== 'undefined' && art instanceof ImageBitmap) t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export const picture = (w, h, draw, repeat = false) => texture(canvas(w, h, draw), repeat);
// heights (n by n, wrapping) to the slopes picture
function slopes(H, n, steep) {
  const out = new Uint8Array(n * n * 4), at = (x, y) => H[((y + n) % n) * n + ((x + n) % n)], b = (v) => clamp(Math.round(v * 255), 0, 255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out.set([b(0.5 + (at(x + 1, y) - at(x - 1, y)) * steep), b(0.5 + (at(x, y + 1) - at(x, y - 1)) * steep), b(0.5 + at(x, y) * 0.5), 255], (y * n + x) * 4);
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
// Whole numbers of waves across the picture, so each wave has only n heights: worked out once, then looked up.
const waves = new WeakMap();
const wave = (x, y, n, R) => {
  let W = waves.get(R); if (!W || W.n !== n) waves.set(R, W = { n, T: R.map(([, , p, k]) => Float64Array.from({ length: n }, (_, i) => Math.sin((i / n) * TAU + p) * k)) });
  let s = 0; for (let i = 0; i < R.length; i++) s += W.T[i][(((x * R[i][0] + y * R[i][1]) % n) + n) % n];
  return s;
};

// Clay: shallow dents, a few whole thumbprints with their ridges, small nicks.
export function clayGrain(n = 512) {
  const r = seeded(7), H = new Float32Array(n * n), W = Array.from({ length: 9 }, () => [Math.round(r() * 8 - 4), Math.round(r() * 8 - 4), r() * TAU, 0.05]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = wave(x, y, n, W);
  for (let q = 0; q < 15; q++) { // a press: a bowl with ridges looping round an off-centre whorl
    const cx = r() * n, cy = r() * n, R = 38 + r() * 26, tilt = r() * TAU, ca = Math.cos(tilt), sa = Math.sin(tilt), f = 1.12 + r() * 0.25, sq = 0.62 + r() * 0.12, deep = 0.35 + r() * 0.5;
    for (let j = -R | 0; j <= R; j++) for (let i = -R | 0; i <= R; i++) {
      const u = (i * ca + j * sa), v = (-i * sa + j * ca) / sq, d = Math.hypot(u, v) / R; if (d >= 1) continue;
      const w = Math.hypot(u * 0.9, v * 0.75 + R * 0.22 + 0.006 * u * u), k = 1 - d * d, id = ((((cy + j) | 0) + n) % n) * n + ((((cx + i) | 0) + n) % n);
      H[id] += -deep * 0.5 * k * k + Math.sin(w * f + Math.sin(u * 0.09 + q) * 1.3) * 0.13 * Math.min(1, k * 1.8);
    }
  }
  for (let q = 0; q < 260; q++) { let x = r() * n, y = r() * n, a = r() * TAU; const l = 3 + r() * 16, d = 0.06 + r() * 0.16; for (let i = 0; i < l; i++) { H[(((y | 0) + n) % n) * n + (((x | 0) + n) % n)] -= d; x += Math.cos(a); y += Math.sin(a); a += (r() - 0.5) * 0.3; } }
  return slopes(H, n, 0.85);
}
// Paper: long soft fibres crossing, and a fine tooth.
export function paperGrain(n = 512) {
  const r = seeded(11), H = new Float32Array(n * n);
  for (let i = 0; i < H.length; i++) H[i] = (r() - 0.5) * 0.22;
  for (let q = 0; q < 2600; q++) { let x = r() * n, y = r() * n, a = r() * TAU; const l = 10 + r() * 46, d = (r() - 0.35) * 0.3, bend = (r() - 0.5) * 0.09; for (let i = 0; i < l; i++) { H[(((y | 0) + n) % n) * n + (((x | 0) + n) % n)] += d; x += Math.cos(a); y += Math.sin(a); a += bend; } }
  const S = new Float32Array(n * n), at = (x, y) => H[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) S[y * n + x] = at(x, y) * 0.4 + (at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) * 0.15;
  return slopes(S, n, 0.6);
}
// Bark and twig: ridges along the length (the picture's y)
export function barkGrain(n = 256) {
  const r = seeded(5), H = new Float32Array(n * n);
  for (let q = 0; q < 210; q++) { const x0 = r() * n, y0 = r() * n, l = 30 + r() * 150, k = (r() - 0.45) * 0.7, p = r() * TAU, w = 1 + r() * 2; for (let i = 0; i < l; i++) for (let j = 0; j < w; j++) H[(((y0 + i) | 0) % n) * n + ((((x0 + j + Math.sin(i * 0.05 + p) * 4) | 0) + n) % n)] += k * Math.sin((i / l) * Math.PI); }
  return slopes(H, n, 0.45);
}
// Wool felt: short curled hairs matted every way, over soft lumps.
export function feltGrain(n = 512) {
  const r = seeded(17), H = new Float32Array(n * n), S = new Float32Array(n * n), L = Array.from({ length: 7 }, () => [Math.round(r() * 10 - 5), Math.round(r() * 10 - 5), r() * TAU, 0.05]);
  for (let q = 0; q < 5200; q++) { let x = r() * n, y = r() * n, a = r() * TAU, bend = (r() - 0.5) * 0.35; const l = 12 + r() * 34, d = (r() - 0.3) * 0.34; for (let i = 0; i < l; i++) { H[(((y | 0) + n) % n) * n + (((x | 0) + n) % n)] += d; x += Math.cos(a); y += Math.sin(a); a += bend; } }
  const at = (x, y) => H[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) S[y * n + x] = at(x, y) * 0.36 + (at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) * 0.16 + wave(x, y, n, L);
  return slopes(S, n, 0.6);
}
// Knitting: rows of Vs, eight stitches to the picture's side. Each V is two fat strands leaning together.
export function knitGrain(n = 256) {
  const H = new Float32Array(n * n), c = n / 8, lean = 0.5;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let h = -0.55; const u = ((x % c) + c) % c / c - 0.5, s = u < 0 ? -1 : 1;
    for (let k = -1; k <= 1; k++) { const v = (((y % c) + c) % c) / c - 0.5 - k, X = Math.abs(u) - 0.24, Y = v, a = X * Math.cos(lean) - Y * Math.sin(lean), b = X * Math.sin(lean) + Y * Math.cos(lean), d = (a / 0.23) ** 2 + (b / 0.66) ** 2; if (d < 1) h = Math.max(h, Math.sqrt(1 - d) * 1.1 - 0.35 + Math.sin(b * 38 + s) * 0.05); }
    H[y * n + x] = h;
  }
  return slopes(H, n, 0.8);
}

// Planed wood: growth rings cut lengthways, so lines that run along the picture's y, now close together, now wide apart, bent
// round a knot here and there; and the short dark pores between them.
export function woodGrain(n = 512) {
  const r = seeded(29), H = new Float32Array(n * n), W = [[0, 1, r() * TAU, 0.5], [1, 1, r() * TAU, 0.3], [1, -2, r() * TAU, 0.18], [2, 1, r() * TAU, 0.14]], K = [[0.24, 0.3, 0.05], [0.71, 0.78, 0.036]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let u = x / n, dark = 0;
    for (const [a, b, s] of K) { let dx = x / n - a, dy = y / n - b; dx -= Math.round(dx); dy -= Math.round(dy); const q = (dx / s) ** 2 + (dy / (s * 3.4)) ** 2; u += (dx < 0 ? -1 : 1) * s * 0.75 * Math.exp(-q) * Math.min(1, Math.abs(dx) / (s * 0.2)); dark += Math.exp(-((dx / (s * 0.42)) ** 2 + (dy / (s * 0.6)) ** 2)); }
    const v = u * 11 + Math.sin(u * TAU * 2) * 0.9 + wave(x, y, n, W), f = v - Math.floor(v);   // pale slow growth, then a thin hard line
    H[y * n + x] = 0.3 - 0.75 * f ** 5 * Math.min(1, (1 - f) * 9) - 0.18 * f - 0.8 * Math.min(1, dark);
  }
  for (let q = 0; q < 2300; q++) { const x = (r() * n) | 0, y0 = (r() * n) | 0, l = 5 + r() * 26, d = 0.05 + r() * 0.14; for (let i = 0; i < l; i++) H[((y0 + i) % n) * n + x] -= d; }
  return slopes(H, n, 0.5);
}

// ---------------------------------------------------------------- shapes
const V3 = THREE.Vector3;
const n3 = (x, y, z, s) => Math.sin(x * 1.7 + s) * Math.cos(y * 1.3 - s * 1.7) + Math.sin(z * 1.9 + s * 0.7 + x * 0.6) * 0.8 + Math.sin(y * 2.9 + z * 2.3 + s) * 0.45 + Math.cos(x * 3.7 - z * 3.1 + s * 2) * 0.35;
// The same points with only the attributes named, for reading (nothing is copied; a clone of a three.js ball first builds a new ball).
const only = (g, keep) => { const q = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) if (keep.has(n)) q.setAttribute(n, g.attributes[n]); return q.setIndex(g.index); };
const POSITION = new Set(['position']), bare = (g) => only(g, POSITION);
// Pushed about by hand: every point moves a little, the seams are closed and the light runs smoothly over it.
export function lumpy(g, amp = 0.04, freq = 1.6, seed = 0) {
  const q = mergeVertices(bare(g), 1e-3); q.computeVertexNormals();
  const p = q.attributes.position, m = q.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = n3(x * freq, y * freq, z * freq, seed) * amp * 0.5; p.setXYZ(i, x + m.getX(i) * k, y + m.getY(i) * k, z + m.getZ(i) * k); }
  q.computeVertexNormals();
  return q;
}
// Colour on every point: hex, or (x, y, z) => hex. dark: how much the foot of it sits in shade, over the first `rise` metres.
const C = new THREE.Color(), C2 = new THREE.Color();
export function paint(g, hex, { dark = 0.35, rise = 0.6, from = null, vary = 0 } = {}) {
  const q = g.attributes.normal ? g : (g.computeVertexNormals(), g), p = q.attributes.position, a = new Float32Array(p.count * 3);
  if (from == null && dark) { q.computeBoundingBox(); from = q.boundingBox.min.y; }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); C.set(typeof hex === 'function' ? hex(x, y, z, i) : hex);
    const k = (dark ? 1 - dark * (1 - clamp((y - from) / rise)) ** 2 : 1) * (1 + vary * n3(x * 1.3, y * 1.3, z * 1.3, 4) * 0.5);
    a[i * 3] = C.r * k; a[i * 3 + 1] = C.g * k; a[i * 3 + 2] = C.b * k;
  }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return q;
}
export const blend = (a, b, k) => C.set(a).lerp(C2.set(b), clamp(k)).getHex();
export function join(...parts) {
  const all = parts.flat(), indexed = all.every((g) => g.index), keep = new Set(Object.keys(all[0].attributes).filter((n) => all.every((g) => g.attributes[n])));
  return mergeGeometries(all.map((g) => only(indexed || !g.index ? g : g.toNonIndexed(), keep)));
}
export const ball = (r, sx = 1, sy = 1, sz = 1, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz);
// A tube along points, fat to thin, with round ends.
export function sausage(pts, r0, r1 = r0, { seg = 14, round = 9, knobs = 0, seed = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, round, false), p = g.attributes.position, c = new V3(), v = new V3(), R = seeded(seed);
  for (let i = 0; i <= seg; i++) {
    const u = i / seg; curve.getPointAt(u, c); let r = mix(r0, r1, u) * (1 + knobs * (R() - 0.4)); if (i === 0 || i === seg) r *= 0.55;
    for (let j = 0; j <= round; j++) { const n = i * (round + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r).add(c); p.setXYZ(n, v.x, v.y, v.z); }
  }
  const caps = [[0, r0], [1, r1]].map(([u, r]) => { curve.getPointAt(u, c); return new THREE.SphereGeometry(r * 0.62, round, 5).translate(c.x, c.y, c.z); });
  return join(g, ...caps);
}
export const turned = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
// A pat: an outline (angle to radius) pulled through a side profile of [share of the outline, height], top first.
export function pat(outline, profile, n = 72) {
  const pos = [], idx = [], m = profile.length;
  profile.forEach(([k, y, out = 0]) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = outline(a) * k + out; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); } });
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- swarms: many of one shape, each placed by a rule every frame
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new V3(), S = new V3();
export const place = (x, y, z, { yaw = 0, pitch = 0, roll = 0, s = 1, sy = s, sz = s } = {}, out = new THREE.Matrix4()) => out.compose(P.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll, 'YXZ')), S.set(Math.max(s, 1e-4), Math.max(sy, 1e-4), Math.max(sz, 1e-4)));
export class Swarm {
  // items: anything; rule(item, t, i): a Matrix4, or null when it is not there
  constructor(scene, geo, mat, items, rule, { tint, cast = true, receive = true } = {}) {
    this.im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length)); this.items = items; this.rule = rule;
    this.im.castShadow = cast; this.im.receiveShadow = receive; this.im.frustumCulled = false;
    if (tint) items.forEach((it, i) => this.im.setColorAt(i, C.set(tint(it, i))));
    scene.add(this.im);
  }

  tick(t) {
    let n = 0;
    this.items.forEach((it, i) => { const m = this.rule(it, t, i); this.im.setMatrixAt(i, m || M.makeScale(0, 0, 0)); if (m) n++; });
    this.im.visible = n > 0; this.im.count = this.items.length; this.im.instanceMatrix.needsUpdate = true;
  }
}
