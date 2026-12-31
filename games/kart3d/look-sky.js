// kart3d: top-sky's cloud dome (docs/kart3d/PROJECT-PLAN.md, "P1b in detail"; settings CLOUDS in look.js), split out of
// look-apply.js. A sphere seen from inside, centred on the camera at every draw. The shader projects each view direction
// onto a cloud plane overhead and draws soft puffs from value noise, drifting by `uOffset` (wind x wall-clock seconds,
// set in drawFrame), faded out towards the horizon, plus a haze that brightens towards the sun. Output is linear and at
// most 1, blended over the photo sky, so it never passes the bloom threshold. One draw call; it casts no shadow and the
// load step does not copy it.
import * as THREE from '../../vendor/three.module.js';
import { CLOUDS } from './look.js';

const CLOUD_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p;
}`;
const CLOUD_FRAG = `
uniform vec2 uOffset;
uniform vec3 uSunDir;
uniform float uScale, uCover, uOpacity, uHaze, uHazePower;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.55; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main() {
  vec3 d = normalize(vDir);
  float up = smoothstep(0.02, 0.25, d.y);                 // nothing at or below the horizon
  vec2 uv = d.xz / (d.y + 0.25) * uScale + uOffset;       // the cloud plane overhead
  float c = smoothstep(uCover, uCover + 0.22, fbm(uv)) * up * uOpacity;
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  float h = uHaze * pow(s, uHazePower) * smoothstep(-0.05, 0.2, d.y);
  vec3 cloud = vec3(1.0, 0.99, 0.97);
  vec3 haze = vec3(1.0, 0.94, 0.80);
  float a = clamp(c + h, 0.0, 1.0);
  vec3 col = a > 0.0 ? (cloud * c + haze * h) / max(c + h, 1e-4) : cloud;
  gl_FragColor = vec4(min(col, vec3(1.0)), a);
}`;
// sunDir: the scene's sun direction (look-apply.js LOOK.sunDir), normalised here.
export function makeSkyDome(sunDir) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG,
    uniforms: {
      uOffset: { value: new THREE.Vector2() }, uSunDir: { value: new THREE.Vector3(...sunDir).normalize() },
      uScale: { value: CLOUDS.scale }, uCover: { value: CLOUDS.cover }, uOpacity: { value: CLOUDS.opacity },
      uHaze: { value: CLOUDS.haze }, uHazePower: { value: CLOUDS.hazePower },
    },
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(CLOUDS.radius, 48, 24), mat);
  mesh.name = 'kart3d.clouds'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = -1; mesh.visible = false;
  const u = mat.uniforms;
  return {
    mesh,
    tick(camera) {
      mesh.position.copy(camera.position); mesh.updateMatrixWorld();
      const t = performance.now() / 1000;
      u.uOffset.value.set(CLOUDS.wind[0] * t, CLOUDS.wind[1] * t);
    },
  };
}
