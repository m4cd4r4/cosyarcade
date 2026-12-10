// Block Kart - boost pads. Round 3: neon pads. Bright emissive chevrons with a dark inlay between them, rails along
// both edges, chevrons scrolling the way to go, and a soft glow round the pad faked with an additive plane (no bloom).
// Drawn in shaders on two planes per pad (two shared materials, no image files). updatePads(t) moves them.
// The arrows are deep (arms at about 45 degrees) and few (two per pad), so they still read as arrows when the chase
// camera sees the pad flattened at a low angle; thin, shallow chevrons read as stripes from there.
import * as THREE from '../../vendor/three.module.js';

export const PAD_VIS = {
  inlay: '#16213d', inlayHi: '#23407a',     // the dark pad between the arrows (navy, from the palette's ink)
  chevron: '#ffd21f', hot: '#fff7c2',       // arrow colour and its hot centre line
  rail: '#ffd21f', glow: '#ffd21f',         // edge rails and the halo
  chevrons: 2, depth: 0.9, thick: 0.34,     // arrows per pad, how far the arms sweep back (of one arrow's length), stroke
  inner: 0.74,                              // arrows fill this share of the half width; rails beyond inner + 0.1
  scroll: 1.3, pulse: 5,                    // arrows per second, pulse speed
  halo: [1.45, 1.3], haloStrength: 0.85,    // glow plane size (x pad width, x pad length) and brightness
  ringLen: 10,                              // pad length on the ring tracks (the sim boosts within 3 samples, about 6 m, each way)
};

let MAT = null, GLOW = null, GEO = null;
function mats() {
  if (MAT) return MAT;
  const V = PAD_VIS, f = (n) => n.toFixed(3);
  const uniforms = { time: { value: 0 } };
  MAT = new THREE.ShaderMaterial({
    uniforms: { time: uniforms.time, inlay: { value: new THREE.Color(V.inlay) }, inlayHi: { value: new THREE.Color(V.inlayHi) }, chev: { value: new THREE.Color(V.chevron) }, hot: { value: new THREE.Color(V.hot) }, rail: { value: new THREE.Color(V.rail) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform float time; uniform vec3 inlay; uniform vec3 inlayHi; uniform vec3 chev; uniform vec3 hot; uniform vec3 rail; varying vec2 vUv;',
      'void main() {',
      `  float pulse = 0.5 + 0.5 * sin(time * ${f(V.pulse)});`,
      '  float a = abs(vUv.x - 0.5) * 2.0;',                                     // 0 on the centre line, 1 at the edge
      `  float s = vUv.y * ${f(V.chevrons)} - time * ${f(V.scroll)} + a * ${f(V.depth)};`, // arms sweep back: the tip points forward (+v)
      '  float dist = abs(fract(s) - 0.5), aa = fwidth(s) * 1.2;',
      `  float half_ = ${f(V.thick * 0.5)};`,
      `  float mask = 1.0 - smoothstep(${f(V.inner - 0.03)}, ${f(V.inner + 0.03)}, a);`,
      '  float band = (1.0 - smoothstep(half_ - aa, half_ + aa, dist)) * mask;',
      '  float bleed = (1.0 - smoothstep(half_, half_ + 0.2, dist)) * mask;',    // neon bleed into the dark inlay
      '  float core = (1.0 - smoothstep(half_ * 0.25, half_ * 0.6, dist)) * mask;',
      '  vec3 c = mix(inlay, inlayHi, (1.0 - a) * 0.6);',
      '  c += chev * bleed * (0.25 + 0.2 * pulse);',
      '  c = mix(c, chev, band);',
      '  c = mix(c, hot, core * (0.55 + 0.45 * pulse));',
      `  float r = smoothstep(${f(V.inner + 0.1)}, ${f(V.inner + 0.14)}, a);`,
      '  c = mix(c, rail * (0.9 + 0.2 * pulse), r);',
      '  gl_FragColor = vec4(c, 1.0);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  MAT.toneMapped = false;
  MAT.userData.shared = true;
  const [hx, hz] = V.halo;
  GLOW = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: uniforms.time, glow: { value: new THREE.Color(V.glow) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform float time; uniform vec3 glow; varying vec2 vUv;',
      'void main() {',
      '  vec2 q = abs(vUv - 0.5) * 2.0;',
      `  vec2 inr = vec2(${f(1 / hx)}, ${f(1 / hz)});`,                        // the pad's own edge inside the glow plane
      '  vec2 d2 = max((q - inr) / (1.0 - inr), 0.0);',
      '  float d = length(d2);',                                                  // 0 at the pad edge .. 1 at the halo edge
      '  if (d <= 0.0 || d >= 1.0) discard;',
      `  float pulse = 0.75 + 0.25 * sin(time * ${f(V.pulse)});`,
      `  float k = pow(1.0 - d, 2.2) * ${f(V.haloStrength)} * pulse;`,
      '  gl_FragColor = vec4(glow * k, k);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  GLOW.toneMapped = false;
  GLOW.userData.shared = true;
  GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); // uv.y runs along -z before the turn: forward is +z after it
  GEO.rotateY(Math.PI);
  GEO.userData.shared = true;
  return MAT;
}

// A pad w wide (across) and len long (along), centred on the origin, facing +z, with its glow. Shared geometry, scaled.
export function padMesh(w, len) {
  const mat = mats();
  const g = new THREE.Group();
  const m = new THREE.Mesh(GEO, mat);
  m.scale.set(w, 1, len);
  m.userData.noToon = true; m.userData.shared = true; m.receiveShadow = true;
  const h = new THREE.Mesh(GEO, GLOW);
  h.scale.set(w * PAD_VIS.halo[0], 1, len * PAD_VIS.halo[1]);
  h.position.y = 0.02; h.renderOrder = 2;
  h.userData.noToon = true; h.userData.shared = true;
  g.add(m, h);
  g.userData.noToon = true;
  return g;
}
export function updatePads(t) { if (MAT) MAT.uniforms.time.value = t; }
