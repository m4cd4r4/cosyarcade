// The whole picture as pixel art: the scene is drawn small, every square gets one colour of a short palette and a dark line where
// something stands in front of something far behind it, and the squares are blown up hard. Used by Pebble Isle's arcade machine.
// Works with any look: it does the tone of the lens itself, so what goes in is the same picture the lens would get.
import * as THREE from '../../vendor/three.module.js';

export const PIXELS = {
  rows: 225, rowsTall: 280,                 // about how many squares from top to bottom: a wide screen, a tall one (a phone)
  least: 2,                                 // a square is never smaller than this many of the screen's own dots
  line: 0.45, clear: 24,                    // metres one thing must stand in front of another for a line between them; farther off than `clear` it takes more and more
  dither: 0.012, vivid: 1.14, crisp: 0.55,  // how far the chequered in-between shades reach; colour stronger than in the smooth picture; how much an eye or a whisker stands out from what is round it
};
// Ramps from dark to light: the shadows lean to blue and violet, the lights to yellow.
export const PALETTE = [
  '#14122b', '#231f45', '#3a3266', '#24232e', '#403e4b', '#5d5b68', '#565a86', '#8087ad', '#b1b9d0', '#dfe5ee', '#ffffff',
  '#3e2436', '#5f3545', '#8a4f45', '#b57450', '#d99e66', '#f0c98c', '#fbe8bd',
  '#7a1f3d', '#b32d45', '#e0483f', '#f37f5c', '#f2963a', '#f9c440', '#fdeb83',
  '#c2508c', '#ee86a8', '#fac0c4', '#5b3a94', '#8a62c4', '#bb9be6',
  '#1f3f86', '#2f6ccc', '#46a3ea', '#86d0f5', '#c6eef8', '#155a63', '#1f8e84', '#56c7a4',
  '#1f4d3c', '#2f7a3f', '#57a83e', '#93cb4a', '#cfe77a',
];
const toLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
// Oklab: a space where the nearest number is also the colour that looks nearest.
export function oklab(hex) {
  const n = parseInt(hex.slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => toLin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
// How big a square is, in the screen's own dots, for a picture this many dots wide and high.
export const squareOf = (w, h, P = PIXELS) => Math.max(P.least, Math.round(h / (h > w ? P.rowsTall : P.rows)));

const VS = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', N = PALETTE.length;
export class Pixels {
  constructor(renderer) {
    this.r = renderer; this.square = 4; this.block = 1; this.w = this.h = 4;
    // drawn at twice the small size: four dots make one square, which keeps fine grain from sparkling as the cat walks
    this.raw = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.small = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    const plain = { depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS };
    this.paint = new THREE.ShaderMaterial({
      ...plain,
      uniforms: { t: { value: this.raw.texture }, d: { value: this.raw.depthTexture }, size: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, tone: { value: 0 }, line: { value: new THREE.Vector2(PIXELS.line, PIXELS.clear) }, dith: { value: PIXELS.dither }, vivid: { value: PIXELS.vivid }, crisp: { value: PIXELS.crisp },
        pal: { value: PALETTE.map((h) => new THREE.Vector3(...oklab(h))) }, rgb: { value: PALETTE.map((h) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }) } },
      fragmentShader: `uniform sampler2D t, d; uniform vec2 size, nf; uniform float tone, dith, vivid, crisp; uniform vec2 line; uniform vec3 pal[${N}], rgb[${N}];
        ivec2 lim(ivec2 c) { return clamp(c, ivec2(0), ivec2(size) - 1) * 2; }
        vec3 col(ivec2 c) { c = lim(c); return min((texelFetch(t, c, 0).rgb + texelFetch(t, c + ivec2(1, 0), 0).rgb + texelFetch(t, c + ivec2(0, 1), 0).rgb + texelFetch(t, c + ivec2(1), 0).rgb) * 0.25, vec3(8.0)); }
        // one over the distance: along a flat floor it changes evenly from square to square, so a floor never gets a line
        float near(ivec2 c) { c = lim(c); float z = min(min(texelFetch(d, c, 0).r, texelFetch(d, c + ivec2(1, 0), 0).r), min(texelFetch(d, c + ivec2(0, 1), 0).r, texelFetch(d, c + ivec2(1), 0).r));
          return max((nf.y / (nf.y - nf.x) - z) * (nf.y - nf.x) / (nf.x * nf.y), 1.0 / nf.y); }
        vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c;
          float e = 1.0 - 0.0576 / (p + 0.24 - 0.76); c *= e / p; return mix(c, vec3(e), 1.0 - 1.0 / (0.15 * (p - e) + 1.0)); }
        vec3 lab(vec3 c) { vec3 q = pow(max(vec3(dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)), dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)), dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005))), 0.0), vec3(1.0 / 3.0));
          return vec3(dot(q, vec3(0.2104542553, 0.793617785, -0.0040720468)), dot(q, vec3(1.9779984951, -2.428592205, 0.4505937099)), dot(q, vec3(0.0259040371, 0.7827717662, -0.808675766))); }
        void main() { ivec2 c = ivec2(gl_FragCoord.xy); vec3 k = col(c); float n = near(c), best = 0.0; vec3 front = k;
          for (int a = 0; a < 2; a++) { ivec2 s = a == 0 ? ivec2(1, 0) : ivec2(0, 1); float p = near(c + s), q = near(c - s), bend = p + q - 2.0 * n;
            if (bend > 0.0) { ivec2 e = p > q ? c + s : c - s; float m = max(p, q), gap = bend / (n * m), far = max(1.0, 1.0 / (m * line.y));
            // a blade of grass one square wide keeps its own colour: only what is wider gets a line
            gap = near(p > q ? e + s : e - s) - n > (m - n) * 0.5 ? gap / (far * far * far) : 0.0; if (gap > best) { best = gap; front = col(e); } } }
          vec3 round = (col(c + ivec2(1, 0)) + col(c - ivec2(1, 0)) + col(c + ivec2(0, 1)) + col(c - ivec2(0, 1))) * 0.25;
          if (tone > 0.5) { k = neutral(k); front = neutral(front); round = neutral(round); }
          vec3 o = lab(clamp(k, 0.0, 1.0)); o += (o - lab(clamp(round, 0.0, 1.0))) * crisp; o.yz *= vivid * smoothstep(0.05, 0.4, o.x);
          int b = (c.x & 1) * 2 + ((c.x ^ c.y) & 1), b2 = ((c.x >> 1) & 1) * 2 + (((c.x ^ c.y) >> 1) & 1);
          o.x += (float(b * 4 + b2) / 15.0 - 0.5) * 2.0 * dith * smoothstep(0.2, 0.5, o.x);
          if (best > line.x) { o = lab(clamp(front, 0.0, 1.0)); o = vec3(o.x * 0.42, o.y * 0.7, o.z * 0.7 - 0.02); }
          float d0 = 1e9; vec3 pick = rgb[0];
          for (int i = 0; i < ${N}; i++) { vec3 e = o - pal[i]; float g = dot(e, e); if (g < d0) { d0 = g; pick = rgb[i]; } }
          gl_FragColor = vec4(pick, 1.0); }`,
    });
    this.blow = new THREE.ShaderMaterial({
      ...plain, uniforms: { t: { value: this.small.texture }, square: { value: 4 }, block: { value: 1 }, size: { value: new THREE.Vector2() } },
      fragmentShader: `uniform sampler2D t; uniform float square, block; uniform vec2 size;
        void main() { vec2 c = floor(floor(gl_FragCoord.xy / square) / block) * block + floor(block * 0.5); gl_FragColor = vec4(texelFetch(t, ivec2(min(c, size - 1.0)), 0).rgb, 1.0); }`,
    });
  }

  size(w, h) { // the screen in its own dots
    const s = this.square = squareOf(w, h), a = this.w = Math.ceil(w / s), b = this.h = Math.ceil(h / s);
    this.raw.setSize(a * 2, b * 2); this.small.setSize(a, b); this.paint.uniforms.size.value.set(a, b); this.blow.uniforms.size.value.set(a, b); this.blow.uniforms.square.value = s;
  }

  // far: metres from the camera to what is being looked at. The camera then moves in whole squares there, so what stands still keeps
  // its shape as the view slides by. 0: leave the camera be.
  snap(camera, far) {
    const step = (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / this.h, m = camera.matrixWorld, x = new THREE.Vector3().setFromMatrixColumn(m, 0), y = new THREE.Vector3().setFromMatrixColumn(m, 1), p = camera.position;
    for (const v of [x, y]) { const k = p.dot(v); p.addScaledVector(v, Math.round(k / step) * step - k); }
    camera.updateMatrixWorld();
  }

  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }

  draw(scene, camera, far = 0) {
    const r = this.r, u = this.paint.uniforms, home = camera.position.clone();
    if (far) { camera.updateMatrixWorld(); this.snap(camera, far); }
    r.setRenderTarget(this.raw); r.render(scene, camera);
    const seen = { calls: r.info.render.calls, tris: r.info.render.triangles };
    if (far) { camera.position.copy(home); camera.updateMatrixWorld(); }
    u.nf.value.set(camera.near, camera.far); u.tone.value = r.toneMapping === THREE.NeutralToneMapping ? 1 : 0; this.blow.uniforms.block.value = this.block;
    this.pass(this.paint, this.small); this.pass(this.blow, null);
    return seen;
  }
}
