// kart3d: "Islands wake up" drawn (docs/kart3d/PROJECT-PLAN.md, section of that name, W4). Sky Islands' own drawing
// (sky-road.js: road, kerbs, blocks, islands, sea) with, on top: Meadow Isle's ground and wood, trunks bent over the road,
// the great tree and the giant magpie (bird.js has its rules), lanterns round the lap, and a sky that goes from morning to
// sunset to night as the leader starts laps 2 and 3. No glow effect: lamps are plain bright shapes with a soft dot.
// The page picks this module by track.draw and calls loadModels, then draw, as it does sky-road.js.
import * as THREE from '../../vendor/three.module.js';
import { loadModels as load } from './loader.js';
import { loadModels as loadSky, draw as drawSky } from './sky-road.js';
import { ground, wood, inside } from './wake-ground.js';
import { pointOn } from './graph.js';
import { seeded } from './sim.js';
import { BIRD } from './bird.js';
import { ARCH, archPoint } from './wake.js';
import { folkGround } from './folk.js';
import { bake } from '../../shared/static.js';
import { build3D as buildMagpie } from '../../shared/cast/magpie.js';
import { drawStyled, drawWood, bySquare, TALL, kitMat, tileMap } from './wake-style.js';

const KN = 'kenney-nature-kit/';
const FILES = { fat: KN + 'tree_fat.glb', plain: KN + 'tree_default.glb', oak: KN + 'tree_oak.glb', bush: KN + 'plant_bushLarge.glb',
  red: KN + 'flower_redA.glb', yellow: KN + 'flower_yellowA.glb', purple: KN + 'flower_purpleA.glb', mush: KN + 'mushroom_red.glb', rock: KN + 'rock_largeA.glb' };
const LEAF = { leafsGreen: '#5dbb46', leafsDark: '#3f9a4a', grass: '#6cc24f' };

// The three times of day. sun, hemi, env: shares of the look's own light. sky: bottom, middle and top of the dome.
export const DAY = [
  { name: 'morning', sky: ['#ffe9cf', '#a9d8ff', '#3f94ec'], sun: '#fff1d6', sunK: 1.05, hemi: '#ffffff', hemiK: 1, env: 1, fog: '#d6e4f2', cloud: '#ffffff', dir: [0.45, 0.62, 0.3], disc: '#fffbe6', stars: 0, lamp: 0 },
  { name: 'sunset', sky: ['#ffd27a', '#ff8f6b', '#6a4fb0'], sun: '#ffb066', sunK: 1.15, hemi: '#ffc9b8', hemiK: 0.85, env: 0.6, fog: '#f0a58c', cloud: '#ffc0a0', dir: [-0.85, 0.2, 0.25], disc: '#fff0b0', stars: 0, lamp: 0.75 },
  { name: 'night', sky: ['#5a6fc4', '#2b3a86', '#0d1546'], sun: '#a9bcff', sunK: 0.75, hemi: '#8fa2ff', hemiK: 0.85, env: 0.3, fog: '#3a4890', cloud: '#5d6cb8', dir: [0.35, 0.5, -0.7], disc: '#f4f6ff', stars: 1, lamp: 1 },
];
export const SCENE = {
  fade: 4,                                      // seconds from one time of day to the next
  tree: { at: [-250, 150], girth: 4.2, high: 20, clear: 13, bough: [-236, 14, 158] },
  lamps: { every: 22, out: 3.3, high: 4.6, colours: ['#ffd36b', '#ff9a5c', '#8fe3ff'] },
  clouds: { n: 34, balls: 5, near: 520, far: 900, seed: 5 },
  bird: { scale: 7, shadow: 5 },
  thin: { from: 90, over: 110, trees: 0.4 },   // metres off the island where its small plants start to go, and over which they all do, with this share of the trees
};
const mix = (a, b, f) => a + (b - a) * f;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const loadModels = async () => {
  const [sky, mine] = await Promise.all([loadSky(), load(FILES)]);
  for (const m of Object.values(mine)) m.traverse((o) => {
    if (!o.isMesh) return;
    o.material.metalness = 0; o.material.roughness = 0.9; // the pack's 1 draws black under a photo sky
    if (LEAF[o.material.name]) o.material.color.set(LEAF[o.material.name]);
  });
  return { ...sky, ...mine };
};

const dotTexture = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
};

// The sky: a dome round the camera, three colours up it, a sun or moon, and stars. One draw call.
export function makeSky(scene) {
  const u = { low: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, top: { value: new THREE.Color() }, disc: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, stars: { value: 0 }, size: { value: 0.9985 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: `uniform vec3 low, mid, top, disc, dir; uniform float stars, size; varying vec3 vD;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vD); float y = d.y;
        vec3 c = mix(low, mid, smoothstep(-0.02, 0.22, y)); c = mix(c, top, smoothstep(0.18, 0.75, y));
        float s = dot(d, dir); c += disc * 0.35 * pow(max(s, 0.0), 24.0); c = mix(c, disc, smoothstep(size, size + 0.0006, s));
        vec3 q = floor(d * 140.0); c += stars * step(0.9965, h(q)) * smoothstep(0.05, 0.3, y) * (0.5 + 0.5 * h(q + 3.0));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), mat);
  m.name = 'wake-sky'; m.frustumCulled = false; m.renderOrder = -100;
  scene.add(m);
  return u;
}

function groundMesh(track, isl, land, K) {
  const C = 4, [x0, x1, z0, z1] = isl.blobs.reduce((b, [x, z, rx, rz]) => [Math.min(b[0], x - rx), Math.max(b[1], x + rx), Math.min(b[2], z - rz), Math.max(b[3], z + rz)], [1e9, -1e9, 1e9, -1e9]);
  const nx = Math.ceil((x1 - x0) / C) + 1, nz = Math.ceil((z1 - z0) / C) + 1, id = new Map(), pos = [], col = [], idx = [], a = new THREE.Color('#79c94e'), b = new THREE.Color('#9bdc62'), c = new THREE.Color();
  const vert = (i, j) => {
    const key = i * 10000 + j; if (id.has(key)) return id.get(key);
    const x = x0 + i * C, z = z0 + j * C, y = land.at(x, z);
    pos.push(x, y, z); c.copy(a).lerp(b, clamp(0.5 + 0.5 * Math.sin(x * 0.11) * Math.cos(z * 0.13) + (y - 4) * 0.05, 0, 1)); col.push(c.r, c.g, c.b);
    id.set(key, pos.length / 3 - 1); return pos.length / 3 - 1;
  };
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) {
    if ([[0, 0], [1, 0], [0, 1], [1, 1]].some(([p, q]) => inside(isl, x0 + (i + p) * C, z0 + (j + q) * C) < 0)) continue;
    const p = vert(i, j), q = vert(i + 1, j), r = vert(i, j + 1), s = vert(i + 1, j + 1);
    idx.push(p, r, q, q, r, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (K) g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 ? [] : [pos[i] / K.ground.tile, pos[i + 2] / K.ground.tile])), 2));
  const m = new THREE.Mesh(g, K ? kitMat(K, { map: tileMap(K.ground.map()) }) : new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; m.name = 'meadow-ground';
  return m;
}

// The great tree and the trunks over the road: still pieces, baked to one mesh.
function bigTrees(track, land, K) {
  const g = new THREE.Group(), B = K ? K.big : { bark: '#8f623d', dark: '#76502f', leaves: ['#4fae44', '#63c04c', '#3f9a4a'] };
  const lam = (c) => (K ? kitMat(K, { color: c }) : new THREE.MeshLambertMaterial({ color: c })), bark = lam(B.bark), dark = lam(B.dark), leaves = B.leaves.map(lam);
  const add = (geo, mat, p, s = [1, 1, 1], r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const blob = new THREE.IcosahedronGeometry(1, 2), leaf = K ? B.blob() : blob, high = K ? B.flat : 1, rand = seeded(3), tube = (pts, r, n = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 9);
  const T = SCENE.tree, [tx, tz] = T.at, ty = land.at(tx, tz) - 0.5;
  add(new THREE.CylinderGeometry(T.girth * 0.7, T.girth, T.high, 12), bark, [tx, ty + T.high / 2, tz]);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; add(new THREE.ConeGeometry(1.7, 7, 7), dark, [tx + Math.cos(a) * T.girth, ty + 2, tz + Math.sin(a) * T.girth], [1, 1, 1], [Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5]); }
  for (const [x, y, z, s] of [[0, 25, 0, 10], [9, 22, 5, 7.5], [-9, 23, 4, 8], [2, 22, -10, 8], [-5, 28, -4, 7.5], [6, 29, -2, 7], [-2, 22, 10, 7]]) add(leaf, leaves[Math.floor(rand() * 3)], [tx + x, ty + y, tz + z], [s, s * (K ? high : 0.72), s]);
  // a bough out towards the start
  const P = T.bough;
  add(tube([[tx, ty + 9, tz], [mix(tx, P[0], 0.5), P[1] - 3.4, mix(tz, P[2], 0.5)], [P[0], P[1] - 3, P[2]], [P[0] + 3, P[1] - 2.6, P[2] + 1]], 0.95), bark, [0, 0, 0]);
  // a face in the bark, so the tree is somebody
  const f = Math.atan2(P[0] - tx, P[2] - tz) + 0.5, face = (up, side, s, mat) => { const a = f + side, r = T.girth * 0.86; add(blob, mat, [tx + Math.sin(a) * r, ty + up, tz + Math.cos(a) * r], s, [0, a, 0]); };
  const white = lam('#fff7e6'), black = lam('#2b1b12');
  for (const s of [-0.32, 0.32]) { face(8.2, s, [0.95, 1.2, 0.4], white); const a = f + s, r = T.girth * 0.86 + 0.34; add(blob, black, [tx + Math.sin(a) * r, ty + 8.1, tz + Math.cos(a) * r], [0.45, 0.62, 0.2], [0, a, 0]); }
  face(5.2, 0, [1.7, 0.55, 0.5], black);
  // trunks bent right over the road
  ARCH.at.forEach((d, n) => {
    const H = ARCH.up, hw = pointOn(track.graph.main, d, 0).s.hw;
    const pts = [[hw + 6.5, -1.5], [hw + 5.5, 6], [hw - 1, H - 1.5], [-ARCH.top, H + 0.6], [-hw - 1, H - 2]].map(([lat, up], i) => { const p = archPoint(track, n, lat, i); return [p.x, (i ? p.s.y : land.at(p.x, p.z)) + up, p.z]; });
    add(tube(pts, 1.05, 18), bark, [0, 0, 0]);
    for (let i = 0; i < 6; i++) { const p = pts[n === ARCH.bird ? 2 + (i % 2) * 2 : 2 + (i % 3)], s = 3.4 + rand() * 1.6; add(leaf, leaves[i % 3], [p[0] + (rand() - 0.5) * 6, p[1] + 1.6 + rand() * 1.6, p[2] + (rand() - 0.5) * 6], [s, s * (K ? high : 0.6), s]); }
  });
  return bake(g);
}

// Lanterns on alternate sides of the safe way, clear of every road. Their light grows as the day goes.
export function lanterns(scene, track, K) {
  const L = SCENE.lamps, R = track.graph.main, spots = [], roads = track.graph.ribbons.flatMap((q) => q.samples.filter((s, i) => i % 3 === 0));
  for (let d = 8, n = 0; d < R.length; d += L.every, n++) {
    const p = pointOn(R, d, (n % 2 ? 1 : -1) * (pointOn(R, d, 0).s.hw + L.out));
    if (p.s.gap || roads.some((s) => Math.abs(s.y - p.s.y) < 6 && Math.hypot(s.x - p.x, s.z - p.z) < s.hw + 1.4)) continue;
    spots.push([p.x, p.s.y, p.z]);
  }
  const dummy = new THREE.Object3D(), many = (geo, mat, up) => { const im = new THREE.InstancedMesh(geo, mat, spots.length); spots.forEach(([x, y, z], i) => { dummy.position.set(x, y + up, z); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); im.computeBoundingSphere(); scene.add(im); return im; };
  many(new THREE.CylinderGeometry(0.13, 0.2, L.high + 3, 6), new THREE.MeshLambertMaterial({ color: K ? K.lamp : '#5b4468' }), (L.high - 3) / 2);
  const bulbs = many(new THREE.SphereGeometry(0.62, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), L.high + 0.4), cols = L.colours.map((c) => new THREE.Color(c)), c = new THREE.Color();
  const pos = new Float32Array(spots.flatMap(([x, y, z]) => [x, y + L.high + 0.4, z])), col = new Float32Array(spots.flatMap((_, i) => cols[i % 3].toArray()));
  const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3)),
    new THREE.PointsMaterial({ map: dotTexture(), size: 8, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  scene.add(halo);
  // the pool of light each one throws on the road
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }), spots.length);
  spots.forEach(([x, y, z], i) => { dummy.position.set(x, y + 0.14, z); dummy.updateMatrix(); pool.setMatrixAt(i, dummy.matrix); pool.setColorAt(i, cols[i % 3]); });
  pool.computeBoundingSphere(); scene.add(pool);
  let was = -1;
  return { n: spots.length, light(k) {
    if (Math.abs(k - was) < 0.004) return; was = k;
    for (let i = 0; i < spots.length; i++) bulbs.setColorAt(i, c.set('#e9dfd2').lerp(cols[i % 3], k));
    bulbs.instanceColor.needsUpdate = true;
    halo.material.opacity = 0.75 * k; halo.visible = pool.visible = k > 0.01; pool.material.opacity = 0.42 * k;
  } };
}

function clouds(scene, K) {
  if (K && K.cloud) return cutClouds(scene, K);
  const C = SCENE.clouds, r = seeded(C.seed), im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), C.n * C.balls), o = new THREE.Object3D(), tone = new THREE.Color();
  for (let i = 0, n = 0; i < C.n; i++) {
    const a = r() * Math.PI * 2, d = mix(C.near, C.far, r()), x = Math.cos(a) * d - 40, z = Math.sin(a) * d + 20, y = 40 + r() * 190, s = 18 + r() * 26;
    for (let b = 0; b < C.balls; b++, n++) { const u = b / (C.balls - 1) - 0.5; o.position.set(x - Math.sin(a) * u * s * 3.4, y + (0.25 - u * u) * s * 1.6, z + Math.cos(a) * u * s * 3.4); o.scale.set(s * (1.1 - Math.abs(u)), s * 0.72 * (1.15 - Math.abs(u)), s * (1.1 - Math.abs(u))); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, tone.setScalar(0.9 + r() * 0.1)); }
  }
  im.computeBoundingSphere(); im.name = 'clouds'; scene.add(im);
  return im;
}

// Clouds in the look's own stuff, cut out and hung on threads or pulled from cotton, each turned to the middle of the lap.
function cutClouds(scene, K) {
  const C = SCENE.clouds, r = seeded(C.seed), im = new THREE.InstancedMesh(K.cloud(), K.cotton ? kitMat(K, { vertexColors: true, fog: false, emissive: '#000000' }, { scale: 0.6, amt: 0.25, fuzz: 0.5 }) : new THREE.MeshBasicMaterial({ color: '#fff', vertexColors: true, fog: false, side: THREE.DoubleSide }), C.n), o = new THREE.Object3D();
  for (let i = 0; i < C.n; i++) { const a = r() * Math.PI * 2, d = mix(C.near * 0.7, C.far * 0.8, r()); o.position.set(Math.cos(a) * d - 40, 90 + r() * 170, Math.sin(a) * d + 20); o.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)) + (r() - 0.5) * 0.5; o.scale.setScalar(20 + r() * 26); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.computeBoundingSphere(); im.name = 'clouds'; scene.add(im);
  return im;
}

function makeBird(scene) {
  const S = SCENE.bird, g = buildMagpie(THREE), u = g.userData, pale = [], parts = [u.body, u.head, ...u.wings];
  // wider white bars on the wings, so it reads as a magpie from below, behind and at night; feet for the perch
  let white = null; g.traverse((o) => { if (o.isMesh && !white && o.material.color.r > 0.85) white = o.material; });
  const ball = new THREE.SphereGeometry(1, 16, 10), dab = (at, p, s) => { const m = new THREE.Mesh(ball, white); m.position.set(...p); m.scale.set(...s); at.add(m); };
  u.wings.forEach((w, i) => dab(w, [(i ? 1 : -1) * 0.42, 0, 0.02], [0.36, 0.075, 0.2]));
  const legs = new THREE.Group(), leg = new THREE.MeshLambertMaterial({ color: '#4a4650' });
  for (const s of [-0.13, 0.13]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.4, 6), leg); m.position.set(s, -0.52, 0); legs.add(m); }
  g.add(legs); parts.push(legs);
  for (const p of parts) p.userData.moves = true;
  for (const p of [...parts, g]) bake(p);
  // the bake keeps its colours on the points, so its own light is those colours: white shows at night, black stays black
  g.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material = o.material.clone(); o.castShadow = true; m.emissive.set('#c3ccf0'); pale.push(m);
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#else\n totalEmissiveRadiance *= diffuse;\n#endif\n'); };
    m.customProgramCacheKey = () => 'magpie';
  });
  g.scale.setScalar(S.scale); g.rotation.order = 'YXZ'; scene.add(g);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b1030', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  sh.renderOrder = 2; scene.add(sh);
  return { g, update(b, race, t, day) {
    for (const m of pale) m.emissiveIntensity = 0.32 * day;
    const me = race.karts[race.karts.length - 1], perched = b.mode === 'perch', prey = b.prey === null ? null : race.karts[b.prey];
    legs.visible = perched;
    g.position.set(b.x, b.y + (perched ? Math.sin(t * 2) * 0.06 : 0), b.z);
    g.rotation.set(perched ? -0.35 : b.mode === 'hunt' ? 0.1 : 0, b.yaw, perched ? 0 : b.bank);
    const glide = b.mode === 'swoop' && b.t % 1.1 > 0.55, flap = glide ? 0.12 : Math.sin(t * (b.mode === 'swoop' ? 13 : 16)) * 0.75;
    u.wings.forEach((w, i) => { const k = i ? 1 : -1; w.rotation.z = k * (perched ? -1.25 : flap); w.rotation.y = k * (perched ? 0.9 : 0); w.scale.x = perched ? 0.7 : 1.25; });
    const look = Math.atan2(me.x - b.x, me.z - b.z) - b.yaw, a = Math.atan2(Math.sin(look), Math.cos(look));
    u.head.rotation.y = perched ? clamp(a, -1.5, 1.5) : 0; u.head.rotation.x = perched ? 0.45 + (Math.sin(t * 1.3) > 0.93 ? 0.3 : 0) : 0.15;
    const k = b.shadow || 0, y = prey ? prey.y : b.y - BIRD.swoop.over;
    sh.visible = k > 0.02; sh.position.set(b.x, y + 0.16, b.z); sh.rotation.y = b.yaw;
    const s = S.shadow * mix(1.5, 1, k); sh.scale.set(s * 1.25, 1, s * 0.75); sh.material.opacity = 0.5 * k;
  } };
}

export function draw(look, scene, track, M) {
  const K = track.style, days = K ? K.day : DAY; // a level made of one stuff (wake-style.js), or as it was
  const base = K ? drawStyled(look, scene, track, M, K) : drawSky(look, scene, track, M), isl = track.islands[0], land = ground(track, isl);
  scene.add(groundMesh(track, isl, land, K), bigTrees(track, land, K));
  const plants = wood(track, isl, land, [[...SCENE.tree.at, SCENE.tree.clear], [SCENE.tree.bough[0], SCENE.tree.bough[2], 8], ...folkGround(track.folk)]), { low, trees } = K ? drawWood(scene, K, plants) : { low: [], trees: [] }; // the meshes of the small plants, and of the trees
  if (!K) for (const [name, list] of Object.entries(plants)) for (const places of bySquare(name, list)) {
    const set = look.instanced(M[name], places.map((p) => ({ p: new THREE.Vector3(p.x, p.y, p.z), yaw: p.yaw, s: p.s })), { block: false });
    if (TALL.includes(name)) trees.push(...set.meshes); else for (const m of set.meshes) { m.castShadow = false; low.push(m); }
  }
  const grown = low.map((m) => m.count), stood = trees.map((m) => m.count);
  // The small plants thin out one by one as the player gets far from the island, where each is a few dots on the screen, and
  // so do some of the trees, which from there stand one behind another.
  function thin(k) {
    const off = Math.min(...isl.blobs.map(([x, z, rx, rz]) => Math.hypot(k.x - x, k.z - z) - Math.max(rx, rz))), u = clamp(1 - (off - SCENE.thin.from) / SCENE.thin.over, 0, 1);
    low.forEach((m, i) => { m.count = Math.ceil(grown[i] * u); m.visible = m.count > 0; });
    trees.forEach((m, i) => { m.count = Math.ceil(stood[i] * (1 - (1 - u) * SCENE.thin.trees)); });
  }
  const sky = makeSky(scene), puffs = clouds(scene, K), lamps = lanterns(scene, track, K), bird = makeBird(scene);

  // the time of day: `at` runs 0 morning, 1 sunset, 2 night, and follows the leader's lap
  let at = 0, last = null; const own = { sun: null, hemi: null, setSun: null, setHemi: null }, c1 = new THREE.Color(), dir = new THREE.Vector3(), d2 = new THREE.Vector3();
  const blend = (key, i, f, out) => out.set(days[i][key]).lerp(c1.set(days[Math.min(2, i + 1)][key]), f);
  function daylight(t, karts) {
    const want = clamp(Math.max(0, ...karts.map((k) => k.lap)) - 1, 0, 2), dt = last === null ? 0 : clamp(t - last, 0, 0.1); last = t;
    if (want < at || want - at > 1.01) at = want; else at = Math.min(want, at + dt / SCENE.fade); // a new race starts in the morning, at once
    const i = Math.min(1, Math.floor(at)), f = at - i, A = days[i], B = days[i + 1], n = (key) => mix(A[key], B[key], f);
    // the look sets its own strengths when it is applied; whatever it last set is the whole day's 1
    if (look.sun.intensity !== own.setSun) own.sun = look.sun.intensity;
    if (look.hemi.intensity !== own.setHemi) own.hemi = look.hemi.intensity;
    look.sun.intensity = own.setSun = own.sun * n('sunK'); look.hemi.intensity = own.setHemi = K ? n('hemiK') : own.hemi * n('hemiK');
    blend('sun', i, f, look.sun.color); blend('hemi', i, f, look.hemi.color); scene.environmentIntensity = n('env');
    [sky.low, sky.mid, sky.top].forEach((u, k) => u.value.set(A.sky[k]).lerp(c1.set(B.sky[k]), f));
    blend('disc', i, f, sky.disc.value); sky.stars.value = n('stars'); sky.dir.value.copy(dir.set(...A.dir).normalize().lerp(d2.set(...B.dir).normalize(), f)).normalize();
    blend('fog', i, f, scene.fog.color); blend('cloud', i, f, puffs.material.color); if (K && K.cotton) puffs.material.emissive.copy(puffs.material.color).multiplyScalar(0.42); // lit through, as cotton is
    lamps.light(n('lamp')); look.showSky(false);
  }
  return {
    ...base,
    tick(t, pickups = [], karts = [], race = null) { base.tick(t, pickups, karts); daylight(t, karts); if (karts.length) thin(karts[karts.length - 1]); if (race && race.bird) bird.update(race.bird, race, t, at); },
    shown: base.shown,
    get puffs() { return base.puffs; },
    get day() { return at; }, set day(v) { at = v; },
    get grown() { return Object.fromEntries(Object.entries(plants).map(([n, p]) => [n, p.length])); }, get lamps() { return lamps.n; },
  };
}
