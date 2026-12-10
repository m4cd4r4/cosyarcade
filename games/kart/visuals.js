// Block Kart - visual layer (wave 6): CC0 models, sky, sun shadows and particles.
// Presentation only: nothing here feeds back into sim.js, so tuning and bots are untouched.
// Models are the Kenney packs listed in assets/README.md. If a file fails to load the game
// keeps its box karts and plain islands.
import * as THREE from '../../vendor/three.module.js';
import { loadRaw, loadModels } from '../../shared/models.js';

// Every visual number lives here.
export const VIS = {
  kartScale: 3.0,             // Kenney karts are 0.94 wide; the sim kart is about 2.8
  wheelRadius: 0.21,          // model units
  steerAngle: 0.45,           // front wheel yaw at full lock, radians
  seat: { driverScale: 1.25, y: 0.92, z: -0.3, buddyScale: 0.62, buddyX: 0, buddyY: 1.62, buddyZ: -1.55 },
  // the computer karts' critter drivers (shared/cast build3D: feet at y=0, facing +z); tuned per critter
  critterSeat: {
    quokka: { scale: 1.3, y: 0.92, z: -0.3 },
    'cane-toad': { scale: 1.5, y: 0.92, z: -0.3 },
    kookaburra: { scale: 1.1, y: 0.92, z: -0.3 },
    // round 2: the emu is 4.5 tall at scale 1 (it looms), the magpie and bee hover (origin mid-body)
    emu: { scale: 0.5, y: 0.92, z: -0.35 },
    goanna: { scale: 0.95, y: 0.92, z: -0.1 },
    magpie: { scale: 0.85, y: 1.25, z: -0.3 },
    bee: { scale: 1.35, y: 1.4, z: -0.3 },
  },
  flame: { y: 0.8, z: -2.1 },
  exposure: 1.0,
  hemi: 1.0, sun: 1.6,
  sunDir: [0.45, 1, 0.3],
  shadowSize: 1024, shadowRange: 55, shadowFar: 420,
  fogNear: 320, fogFar: 1400,
  skyBlend: [-0.05, 0.45],    // how low the sky's top colour reaches: horizon to full, as sin(elevation)
  standScale: 9,
  hiddenGap: 1,               // a frame gap longer than this many seconds is a hidden tab, not a slow frame
  particles: 600,
  minFps: 40,                 // below this for 2 seconds, step the quality down (45 tripped on a 47 fps screen)
};

const KART_FILES = ['kart-oobi', 'kart-oodi', 'kart-ooli', 'kart-oopi', 'kart-oozi'];
const SCENERY_FILES = {
  cone: 'kenney-car-kit/cone.glb',
  stand: 'kenney-racing-kit/grandStandCovered.gltf',
  standOpen: 'kenney-racing-kit/grandStand.gltf',
  tent: 'kenney-racing-kit/tent.gltf',
  tentLong: 'kenney-racing-kit/tentLong.gltf',
  flagCheckers: 'kenney-racing-kit/flagCheckers.gltf',
  flagGreen: 'kenney-racing-kit/flagGreen.gltf',
  flagRed: 'kenney-racing-kit/flagRed.gltf',
  barrierRed: 'kenney-racing-kit/barrierRed.gltf',
  barrierWhite: 'kenney-racing-kit/barrierWhite.gltf',
  light: 'kenney-racing-kit/lightColored.gltf',
  treeDefault: 'kenney-nature-kit/tree_default.glb',
  treeFat: 'kenney-nature-kit/tree_fat.glb',
  treeOak: 'kenney-nature-kit/tree_oak.glb',
  treePine: 'kenney-nature-kit/tree_pineDefaultA.glb',
  treeThin: 'kenney-nature-kit/tree_thin.glb',
  treePalm: 'kenney-nature-kit/tree_palm.glb',
  treePalmTall: 'kenney-nature-kit/tree_palmTall.glb',
  rockLargeA: 'kenney-nature-kit/rock_largeA.glb',
  rockLargeC: 'kenney-nature-kit/rock_largeC.glb',
  rockSmall: 'kenney-nature-kit/rock_smallA.glb',
  rockTall: 'kenney-nature-kit/rock_tallA.glb',
  flowerPurple: 'kenney-nature-kit/flower_purpleA.glb',
  flowerRed: 'kenney-nature-kit/flower_redA.glb',
  flowerYellow: 'kenney-nature-kit/flower_yellowA.glb',
  mushroom: 'kenney-nature-kit/mushroom_red.glb',
  bush: 'kenney-nature-kit/plant_bush.glb',
  bushLarge: 'kenney-nature-kit/plant_bushLarge.glb',
  grass: 'kenney-nature-kit/grass_large.glb',
};

// ------------------------------------------------------------ loading -------
// Loading lives in shared/models.js (moved for wave 7). Resolves with
// { karts: [scene or null x5], scenery: { name: group } }. Never rejects.
export function loadAssets() {
  return Promise.all([loadRaw(KART_FILES.map((n) => 'kenney-car-kit/' + n + '.glb')), loadModels(SCENERY_FILES)])
    .then(([karts, scenery]) => ({ karts, scenery }));
}

// ------------------------------------------------------------ karts ---------
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hsl2rgb(h, s, l) {
  const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
}
// The karts share one palette texture. A painted copy moves every coloured swatch to the
// kart's own colour and leaves greys, black and white alone, so the body matches the
// minimap dot and the results list.
const paintCache = new Map();
function paintedMaterial(base, hex) {
  const key = base.uuid + hex;
  let m = paintCache.get(key);
  if (m) return m;
  m = base.clone();
  const img = base.map && base.map.image;
  if (img && img.width) {
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height), px = d.data;
    const c = new THREE.Color(hex);
    const [th, ts, tl] = rgb2hsl(...c.clone().convertLinearToSRGB().toArray().map((v) => v * 255));
    for (let i = 0; i < px.length; i += 4) {
      const [, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
      if (s < 0.25 || l < 0.1 || l > 0.93) continue;
      const [r, g, b] = hsl2rgb(th, ts * (0.55 + 0.45 * s), l * 0.5 + tl * 0.5);
      px[i] = r; px[i + 1] = g; px[i + 2] = b;
    }
    cx.putImageData(d, 0, 0);
    const tex = base.map.clone();
    tex.source = new THREE.Source(cv);
    tex.needsUpdate = true;
    m.map = tex;
  } else {
    m.color = new THREE.Color(hex);
  }
  paintCache.set(key, m);
  return m;
}

const FLAME_GEO = new THREE.ConeGeometry(0.42, 1.8, 8).rotateX(-Math.PI / 2); // tip points backwards
const FLAME_OUT = new THREE.MeshBasicMaterial({ color: 0xff8a1f });
const FLAME_IN = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });

// A kart model painted in k.color, or null when the models did not load.
// Returns { model, wheels: [{ node, front }], character, flame }.
export function buildKartModel(assets, k, index) {
  const src = assets && assets.karts[index % KART_FILES.length];
  if (!src) return null;
  const model = src.clone(true);
  model.scale.setScalar(VIS.kartScale);
  const wheels = [];
  let character = null;
  model.traverse((o) => {
    if (o.name.startsWith('wheel-')) { o.rotation.order = 'YXZ'; wheels.push({ node: o, front: o.name.includes('front') }); }
    else if (o.name === 'character') character = o;
  });
  const fixed = new Set();
  for (const part of [character, ...wheels.map((w) => w.node)]) if (part) part.traverse((o) => fixed.add(o));
  model.traverse((o) => { if (o.isMesh && !fixed.has(o)) o.material = paintedMaterial(o.material, k.color); });
  const flame = new THREE.Group();
  const outer = new THREE.Mesh(FLAME_GEO, FLAME_OUT);
  const inner = new THREE.Mesh(FLAME_GEO, FLAME_IN);
  inner.scale.set(0.55, 0.55, 0.7); inner.position.z = 0.25;
  flame.add(outer, inner);
  flame.position.set(0, VIS.flame.y, VIS.flame.z);
  flame.visible = false;
  return { model, wheels, character, flame };
}

// ------------------------------------------------------------ scenery -------
function put(parent, proto, x, y, z, scale, yaw = 0) {
  if (!proto) return null;
  const o = proto.clone(true);
  o.position.set(x, y, z);
  o.scale.setScalar(scale);
  o.rotation.y = yaw;
  parent.add(o);
  return o;
}

const THEMES = {
  sunny: { trees: ['treeDefault', 'treeOak', 'treeFat', 'treePine', 'treeThin'], small: ['flowerRed', 'flowerYellow', 'flowerPurple', 'bush', 'grass'] },
  zigzag: { trees: ['treePalm', 'treePalmTall', 'treeThin', 'treePine'], small: ['mushroom', 'flowerPurple', 'flowerYellow', 'bushLarge', 'grass'] },
};
const ROCKS = ['rockLargeA', 'rockLargeC', 'rockSmall', 'rockTall'];
const themeOf = (id) => THEMES[id] || THEMES.sunny;

// Trees, rocks and flowers on one floating island. top = y of the island's surface.
export function decorateIsland(isl, w, d, top, R, assets, trackId) {
  const A = assets.scenery, th = themeOf(trackId);
  const pick = (list) => A[list[Math.floor(R() * list.length)]];
  const at = (m) => [(R() - 0.5) * w * m, (R() - 0.5) * d * m];
  const trees = 1 + Math.floor(R() * 3);
  for (let i = 0; i < trees; i++) { const [x, z] = at(0.6); put(isl, pick(th.trees), x, top, z, 4.5 + R() * 3.5, R() * 6.3); }
  if (R() > 0.35) { const [x, z] = at(0.7); put(isl, pick(ROCKS), x, top, z, 3 + R() * 3, R() * 6.3); }
  const small = 3 + Math.floor(R() * 4);
  for (let i = 0; i < small; i++) { const [x, z] = at(0.8); put(isl, pick(th.small), x, top, z, 5 + R() * 3, R() * 6.3); }
}

// Grass platforms beside the start line with a grandstand, tents, flags and trees.
// h = { place(group, sample, lateral, up), box(parent, w, h, d, hex, x, y, z) } from game.js.
export function addStartScenery(g, T, assets, h, R) {
  const A = assets.scenery, S = T.s, N = T.N, col = T.def.colors, th = themeOf(T.def.id);
  const i0 = 14, half = 11;             // platform spans samples 3..25, about 6 to 50 m past the line
  const len = half * 2 * T.ds, depth = 20;
  // How far the road bends away from a straight line through sample i0, each side.
  let bendR = 0, bendL = 0;
  for (let j = i0 - half; j <= i0 + half; j++) {
    const i = ((j % N) + N) % N;
    const x = (S.cx[i] - S.cx[i0]) * S.rx[i0] + (S.cz[i] - S.cz[i0]) * S.rz[i0];
    bendR = Math.max(bendR, x); bendL = Math.max(bendL, -x);
  }
  for (const side of [-1, 1]) {
    const inner = S.hw[i0] + 1.2 + (side > 0 ? bendR : bendL);
    const pf = new THREE.Group();
    h.place(pf, i0, side * (inner + depth / 2), 0);
    h.box(pf, depth, 2, len, col.island, 0, -1.05, 0);
    h.box(pf, depth * 0.82, 4, len * 0.86, '#8a6a4a', 0, -4, 0);
    h.box(pf, depth * 0.55, 4, len * 0.6, '#6f5439', 0, -8, 0);
    const edge = -side * (depth / 2 - 1.2);   // x of the edge nearest the road
    const back = side * (depth / 2 - 5);
    // barrier row and flags along the road edge
    for (let k = 0; k < 10; k++) {
      const z = -len / 2 + 2.2 + k * (len - 4.4) / 9;
      put(pf, k % 2 ? A.barrierWhite : A.barrierRed, edge, 0, z, 16, Math.PI / 2);
      if (k % 3 === 0) put(pf, [A.flagCheckers, A.flagRed, A.flagGreen][(k / 3) % 3], edge + side * 1.6, 0, z, 6, side > 0 ? Math.PI : 0);
    }
    put(pf, A.light, edge, 0, -len / 2 + 0.8, 9, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (side < 0) {
      // grandstands face the road
      put(pf, A.stand, back + 1, 0, -8, VIS.standScale, -Math.PI / 2);
      put(pf, A.stand, back + 1, 0, 3, VIS.standScale, -Math.PI / 2);
      put(pf, pick3(A, th.trees, R), back, 0, 17, 6.5, R() * 6.3);
      put(pf, pick3(A, th.small, R), back + 6, 0, 18, 7, 0);
    } else {
      put(pf, A.tentLong, back - 1, 0, -10, 6.5, -Math.PI / 2);
      put(pf, A.tent, back - 1, 0, 3, 6.5, -Math.PI / 2);
      put(pf, A.standOpen, back - 1, 0, 14, 9, -Math.PI / 2);
      put(pf, pick3(A, th.trees, R), back + 1, 0, -19, 6, R() * 6.3);
      for (let k = 0; k < 4; k++) put(pf, A.cone, edge + side * (3 + (k % 2) * 1.6), 0, -4 + k * 2.4, 2.4, 0);
      for (let k = 0; k < 4; k++) put(pf, pick3(A, th.small, R), edge + side * (4 + R() * 6), 0, 8 + R() * 12, 6 + R() * 2, R() * 6.3);
    }
    g.add(pf);
  }
}
function pick3(A, list, R) { return A[list[Math.floor(R() * list.length)]]; }

// ------------------------------------------------------------ light + sky ---
const _sunDir = new THREE.Vector3(...VIS.sunDir).normalize();

export function setupLighting(renderer, scene, hemi, sun) {
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the toy colours bright; ACES greyed them
  renderer.toneMappingExposure = VIS.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  hemi.intensity = VIS.hemi;
  sun.intensity = VIS.sun;
  sun.color.set(0xfff3dc);
  sun.castShadow = true;
  sun.shadow.mapSize.set(VIS.shadowSize, VIS.shadowSize);
  const c = sun.shadow.camera, r = VIS.shadowRange;
  c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = VIS.shadowFar;
  c.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.06;
  scene.add(sun.target);
}
// Laptop check only (?check=1): the shadow variants. size is VIS.shadowSize (today), 512, or 0 for no shadows.
export function setShadows(renderer, sun, size) {
  renderer.shadowMap.enabled = size > 0; sun.castShadow = size > 0;
  if (size > 0 && sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
}
// Keep the shadow box centred on the player, moved in whole steps so edges do not crawl.
export function followSun(sun, x, y, z) {
  const step = (VIS.shadowRange * 2 / VIS.shadowSize) * 8;
  const sx = Math.round(x / step) * step, sy = Math.round(y / step) * step, sz = Math.round(z / step) * step;
  sun.target.position.set(sx, sy, sz);
  sun.position.set(sx + _sunDir.x * 200, sy + _sunDir.y * 200, sz + _sunDir.z * 200);
}

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, sunDir: { value: _sunDir } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        `  vec3 c = mix(bottom, top, smoothstep(${VIS.skyBlend[0].toFixed(3)}, ${VIS.skyBlend[1].toFixed(3)}, d.y));`,
        '  float s = max(dot(d, sunDir), 0.0);',
        '  c += vec3(1.0, 0.93, 0.75) * (smoothstep(0.9990, 0.9996, s) * 3.0 + pow(s, 24.0) * 0.22);',
        '  gl_FragColor = vec4(c, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1300, 24, 14), this.mat);
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  // sky = [top hex, bottom hex] from the track definition
  set(sky) {
    this.mat.uniforms.top.value.set(sky[0]);
    this.mat.uniforms.bottom.value.set(sky[1]);
    this.scene.fog = new THREE.Fog(sky[1], VIS.fogNear, VIS.fogFar);
  }
  follow(camera) { this.mesh.position.copy(camera.position); }
}

// ------------------------------------------------------------ particles -----
// One pooled point cloud: soft round sprites drawn in the shader, no texture file.
const _col = new THREE.Color();
export class Particles {
  constructor(scene, n = VIS.particles) {
    this.n = n; this.next = 0;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.span = new Float32Array(n);
    this.size0 = new Float32Array(n); this.grow = new Float32Array(n); this.grav = new Float32Array(n); this.a0 = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.geo = geo;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { scale: { value: 400 } },
      vertexShader: [
        'attribute vec3 aColor; attribute float aSize; attribute float aAlpha; uniform float scale;',
        'varying vec3 vColor; varying float vAlpha;',
        'void main() {',
        '  vColor = aColor; vAlpha = aAlpha;',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_PointSize = aSize * scale / max(0.1, -mv.z);',
        '  gl_Position = projectionMatrix * mv;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vColor; varying float vAlpha;',
        'void main() {',
        '  float r = length(gl_PointCoord - 0.5);',
        '  float a = vAlpha * smoothstep(0.5, 0.28, r);',
        '  if (a < 0.01) discard;',
        '  gl_FragColor = vec4(vColor, a);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
  }
  // Pixels per world unit at distance 1, so sizes are in metres.
  setView(heightPx, fovDeg) { this.mat.uniforms.scale.value = heightPx / (2 * Math.tan((fovDeg * Math.PI) / 360)); }
  emit(x, y, z, vx, vy, vz, life, size, grow, grav, hex, alpha = 1) {
    const i = this.next; this.next = (i + 1) % this.n;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    _col.set(hex);
    this.col[i * 3] = _col.r; this.col[i * 3 + 1] = _col.g; this.col[i * 3 + 2] = _col.b;
    this.life[i] = life; this.span[i] = life; this.size0[i] = size; this.grow[i] = grow; this.grav[i] = grav; this.a0[i] = alpha;
  }
  burst(count, x, y, z, speed, life, size, grav, colors) {
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), v = speed * (0.5 + Math.random() * 0.5);
      this.emit(x, y, z, Math.cos(a) * q * v, Math.abs(u) * v, Math.sin(a) * q * v, life * (0.6 + Math.random() * 0.4), size * (0.7 + Math.random() * 0.6), 0, grav, colors[k % colors.length]);
    }
  }
  clear() { this.life.fill(0); this.size.fill(0); this.alpha.fill(0); this.geo.attributes.aSize.needsUpdate = true; this.geo.attributes.aAlpha.needsUpdate = true; }
  update(dt) {
    const { pos, vel, life, span } = this;
    for (let i = 0; i < this.n; i++) {
      if (life[i] <= 0) { if (this.size[i] !== 0) { this.size[i] = 0; this.alpha[i] = 0; } continue; }
      life[i] -= dt;
      const t = Math.max(0, life[i] / span[i]);
      vel[i * 3 + 1] -= this.grav[i] * dt;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      this.size[i] = this.size0[i] + this.grow[i] * (1 - t);
      this.alpha[i] = this.a0[i] * Math.min(1, t * 1.6);
    }
    const a = this.geo.attributes;
    a.position.needsUpdate = true; a.aColor.needsUpdate = true; a.aSize.needsUpdate = true; a.aAlpha.needsUpdate = true;
  }
}

// ------------------------------------------------------------ quality -------
// Watches the real frame rate and steps down if the laptop cannot hold VIS.minFps:
// level 1 = pixel ratio 1, level 2 = smaller shadow map, level 3 = shadows off.
export class Quality {
  constructor(renderer, sun, onResize) {
    this.renderer = renderer; this.sun = sun; this.onResize = onResize;
    this.level = 0; this.frames = 0; this.t = 0; this.last = 0; this.warm = 3;
    this.hold = false; // the laptop check holds it still: a step down part way through a sample spoils the comparison
  }
  tick(now) {
    const gap = (now - this.last) / 1000;
    this.last = now;
    if (this.hold) { this.frames = 0; this.t = 0; return; }
    if (document.hidden || gap > VIS.hiddenGap) { this.frames = 0; this.t = 0; return; } // paused or hidden: not a slow frame
    if (this.warm > 0) { this.warm -= gap; return; }
    this.frames++; this.t += gap;
    if (this.t < 2) return;
    const fps = this.frames / this.t;
    this.frames = 0; this.t = 0;
    if (fps >= VIS.minFps || this.level >= 3) return;
    this.level++;
    this.warm = 1.5;
    if (this.level === 1) { this.renderer.setPixelRatio(1); this.onResize(); }
    else if (this.level === 2) { this.sun.shadow.mapSize.set(512, 512); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
    else { this.renderer.shadowMap.enabled = false; this.sun.castShadow = false; }
  }
}
