// kart3d: one look path (docs/kart3d/PROJECT-PLAN.md, "K1a and K1b in detail", "One look path"). Lifted out of K0's
// look-scene.js so the check page and the game draw a look row (look.js) the same way: the material swaps (glossy or
// flat), the road, the sky, the lights, the shadows, the pixel ratio and the instanced blocks. The bloom rows' composer
// is in look-bloom.js and top-sky's cloud dome in look-sky.js; both are made and used only from here.
import * as THREE from '../../vendor/three.module.js';
import { loadTexture, flatTwin } from './loader.js';
import { seeded } from './sim.js';
import { GLOW } from './look.js';
import { makeComposer, post } from './look-bloom.js';
import { makeSkyDome } from './look-sky.js';

export const LOOK = {
  maxDpr: 2,
  exposure: 1.0,
  hemiFlat: 1.0, hemiGloss: 0.55, sun: 1.6, sunDir: [0.45, 1, 0.3],
  shadowRange: 60, shadowFar: 320,
  ground: 0x7cc36a, roadTint: 0xe8e2d8,
  sky: { top: '#4f9df0', horizon: '#dff3ff' },
};
const SKY_FILE = 'polyhaven/kloofendal_48d_partly_cloudy_puresky_2k.jpg';
const ROAD_FILE = 'ambientcg/Road007_1K-JPG_Color.jpg';

// A repeating colour texture drawn on a canvas by draw(ctx).
export function canvasTexture(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// The painted road, drawn in code: grey with white edge lines and a dashed centre line (lines run along v).
const paintedRoad = () => canvasTexture(256, 256, (c) => {
  const R = seeded(3);
  c.fillStyle = '#6d7178'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const g = 95 + Math.floor(R() * 30); c.fillStyle = `rgb(${g},${g + 3},${g + 8})`; c.fillRect(R() * 256, R() * 256, 2, 2); }
  c.fillStyle = '#f4f4f0'; c.fillRect(10, 0, 8, 256); c.fillRect(238, 0, 8, 256);
  c.fillStyle = '#ffd23f'; c.fillRect(124, 0, 8, 128);
});
function gradientSky() {
  const t = canvasTexture(4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, LOOK.sky.top); g.addColorStop(0.5, LOOK.sky.horizon); g.addColorStop(1, LOOK.sky.horizon);
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

// The two photo maps every look needs. Rejects with the file's name (loader.js).
export async function loadLookTextures() {
  const [sky, road] = await Promise.all([loadTexture(SKY_FILE, { repeat: false }), loadTexture(ROAD_FILE)]);
  return { sky, road };
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
// Write placements { p, yaw, s | sx sy sz } into an instanced mesh.
export function placeInstances(im, places) {
  places.forEach((pl, i) => {
    _q.setFromAxisAngle(_up, pl.yaw || 0);
    _s.set(pl.sx || pl.s || 1, pl.sy || pl.s || 1, pl.sz || pl.s || 1);
    im.setMatrixAt(i, _m.compose(pl.p, _q, _s));
  });
  im.instanceMatrix.needsUpdate = true;
}

// The one draw call of the "one look path" rule (docs/kart3d/PROJECT-PLAN.md, "P1a in detail"): the check page and the
// game both draw a frame through here, never through renderer.render (tests/kart3d-look-path.test.mjs holds it), so a
// look that adds a pass (P1b's bloom) or a renderer (P2) changes this one function and both pages follow it.
// Per-renderer state lives here, filled by createLook: `composer` (made the first time a bloom row is applied) and
// `draw`, set while a bloom row is applied and cleared otherwise, so a row without bloom goes straight to render.
// `gpu`: the r187 part check-gpu.html hangs on its renderer (setGpuLook below), else none.
const FRAME = new WeakMap();
// P2b (plan, "P2 in detail", "The seam"): the gpu page's r187 module hangs its r187 part on its renderer here, before
// the scene is built. gpu: { apply(row, scene, photoEnv) -> a draw function (scene, camera) or null, applied() -> { aa, bloom,
// skyMesh, volume } }. While one is hung, apply() hands it the row and never builds the r170 composer or the
// ShaderMaterial cloud dome; drawFrame
// stays the one draw path and draws through the function it hands back. Only that module calls this
// (tests/kart3d-look-path.test.mjs names it), so the game and the kart page never hang one.
export function setGpuLook(renderer, gpu) {
  if (!FRAME.has(renderer)) FRAME.set(renderer, {});
  FRAME.get(renderer).gpu = gpu;
}
export function drawFrame(renderer, scene, camera) {
  const st = FRAME.get(renderer);
  // top-sky's cloud dome: centred on the camera every draw, its clock on wall time, so it moves in pose mode too.
  if (st && st.sky && st.sky.mesh.visible) st.sky.tick(camera);
  if (st && st.draw) st.draw(scene, camera);
  else renderer.render(scene, camera);
}

// Before the first frame: every material's program made side by side and waited for off the main thread, not one by one
// inside the first draw. A bloom look draws into its composer, whose programs differ, so it is left to its first draw. The
// wait has a limit, and a failure here is left for the draw to report.
const WARM_LIMIT = 5000;
export async function warmFrame(renderer, scene, camera) {
  const st = FRAME.get(renderer);
  if (st && st.draw) return;
  try { await Promise.race([renderer.compileAsync(scene, camera), new Promise((ok) => setTimeout(ok, WARM_LIMIT))]); } catch (_) { /* the draw says so */ }
}

export function createLook(renderer, scene, tex) {
  if (!FRAME.has(renderer)) FRAME.set(renderer, {});
  const st = FRAME.get(renderer);
  const swaps = [], blockMeshes = [];
  // The bloom set (plan, "P1b in detail"): { kind: 'pickup' | 'flame', mesh, mat, was }. A pickup's glossy material is
  // its own copy (so the glow never reaches a mesh outside the set) and glows by emissive = its colour (and colour map)
  // x gain; a flame glows by its colour factor x gain. `was` is the material's own emissive, put back on other rows.
  const glowSet = [];
  // The matt set: the finish gantry, whose top edge glints brighter than anything else
  // lit, so the glow can stay soft and the gems blue. Its own copy of the material; on the bloom rows its roughness is
  // GLOW.matt, elsewhere its own (`was`), so the picture off the bloom rows is as before. { mat, was }.
  const mattSet = [];
  let road = null, row = null;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8aa0c8, LOOK.hemiFlat);
  const sun = new THREE.DirectionalLight(0xfff3dc, LOOK.sun);
  const sc = sun.shadow.camera, R = LOOK.shadowRange;
  sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = LOOK.shadowFar;
  sun.shadow.bias = -0.0005;
  scene.add(hemi, sun, sun.target);
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = LOOK.exposure;
  tex.sky.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex.sky).texture;
  pmrem.dispose();
  const gradient = gradientSky(), paint = paintedRoad();
  const roadMats = {
    photo: new THREE.MeshStandardMaterial({ map: tex.road, color: LOOK.roadTint, roughness: 0.85 }),
    painted: new THREE.MeshStandardMaterial({ map: paint, roughness: 0.8 }),
    'flat-grey': new THREE.MeshLambertMaterial({ map: paint }),
  };
  const sunDir = new THREE.Vector3(...LOOK.sunDir).normalize();

  // The glow of the bloom set: gain > 0 lights it (pickups: emissive = own colour and colour map x gain; flames: colour
  // x gain), 0 puts each material's own back. The pickups' gain is set on their glossy material (the bloom rows are
  // glossy); their flat twin is never lit.
  function setGlow(gain) {
    for (const g of glowSet) {
      if (g.kind === 'pickup') {
        if (gain > 0) { g.mat.emissive.copy(g.mat.color).multiplyScalar(gain); g.mat.emissiveMap = g.mat.map; g.mat.emissiveIntensity = 1; }
        else { g.mat.emissive.copy(g.was.emissive); g.mat.emissiveMap = g.was.map; g.mat.emissiveIntensity = g.was.intensity; }
      } else if (gain > 0) g.mat.color.copy(g.was.color).multiplyScalar(gain);
      else g.mat.color.copy(g.was.color);
      g.mat.needsUpdate = true;
    }
  }
  // The glow read from the live materials: 0 when every member is its own material again, the gain when every member
  // is lit by the same gain, -1 when they disagree (a test fails on it).
  function glowNow() {
    const top = (c) => Math.max(c.r, c.g, c.b), ratio = (a, b) => (top(b) > 0 ? +(top(a) / top(b)).toFixed(3) : -1);
    const each = glowSet.map((g) => {
      if (g.kind === 'pickup') return g.mat.emissive.equals(g.was.emissive) && g.mat.emissiveMap === g.was.map ? 0 : ratio(g.mat.emissive, g.mat.color);
      return g.mat.color.equals(g.was.color) ? 0 : ratio(g.mat.color, g.was.color);
    });
    if (!each.length) return 0;
    return each.every((x) => x === each[0]) ? each[0] : -1;
  }

  // The matt set read from the live materials: 0 when every member has its own roughness, the roughness when every
  // member has the same other one, -1 when they disagree or the set is empty (a scene with a gantry always has one).
  function mattNow() {
    if (!mattSet.length) return -1;
    const each = mattSet.map((m) => (m.mat.roughness === m.was ? 0 : +m.mat.roughness.toFixed(3)));
    return each.every((x) => x === each[0]) ? each[0] : -1;
  }

  const look = {
    sun, hemi,
    // A mesh (or every mesh under a group) whose glossy material swaps to its flat twin on the flat rows.
    swap(root) {
      root.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) swaps.push({ mesh: o, std: o.material, lam: flatTwin(o.material) }); });
      return root;
    },
    // One InstancedMesh per mesh of a model, all its placements in it: { meshes, count, places }. glow: the meshes join
    // the bloom set (the pickups), each with its own copy of the material.
    // matt: the meshes join the matt set (the finish gantry), each with its own copy of the material.
    instanced(src, places, { block = true, glow = false, matt = false } = {}) {
      src.updateMatrixWorld(true);
      const meshes = [];
      src.traverse((o) => {
        if (!o.isMesh) return;
        const im = new THREE.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), glow || matt ? o.material.clone() : o.material, places.length);
        placeInstances(im, places);
        im.castShadow = true; im.receiveShadow = true;
        look.swap(im);
        if (matt && im.material.isMeshStandardMaterial) mattSet.push({ mat: im.material, was: im.material.roughness });
        if (glow) glowSet.push({ kind: 'pickup', mesh: im, mat: im.material, was: { emissive: im.material.emissive.clone(), map: im.material.emissiveMap, intensity: im.material.emissiveIntensity } });
        if (block) blockMeshes.push(im);
        meshes.push(im);
      });
      scene.add(...meshes);
      return { meshes, count: places.length, places };
    },
    // A boost flames mesh (sparks.js) joins the bloom set. Its material is the kart's own; it glows by colour factor.
    glow(mesh) { glowSet.push({ kind: 'flame', mesh, mat: mesh.material, was: { color: mesh.material.color.clone() } }); return mesh; },
    // A kart's slide effects (sparks.js createSlideFx): its flames join the bloom set; the sparks do not. Returns the fx.
    glowFx(fx) { look.glow(fx.flames); return fx; },
    // Test only: hide or show the bloom set (material.visible, so the flames' own per-frame visibility is untouched).
    showGlow(on) { for (const g of glowSet) g.mat.visible = !!on; },
    // Test only (P4a's fault seam): while on, applying a bloom row with no composer yet throws (see apply).
    failBloom(on) { st.failBloom = !!on; },
    // The set as it is now: each member's kind and mesh.
    get glowSet() { return glowSet.map((g) => ({ kind: g.kind, mesh: g.mesh })); },
    // The composer as it is now (null until a bloom row is first applied).
    post() { return st.composer ? post(renderer, st.composer) : null; },
    // Test only: the brightest value the bloom pass's bright target holds after the last frame (0: nothing passed the
    // threshold). The target is half float; each channel is decoded.
    brightMax() {
      if (!st.composer || !st.draw) return null;
      const t = st.composer.bloom.renderTargetBright, n = t.width * t.height * 4, px = new Uint16Array(n);
      renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, px);
      let m = 0;
      for (let i = 0; i < n; i += 4) for (let a = 0; a < 3; a++) { const v = THREE.DataUtils.fromHalfFloat(px[i + a]); if (v > m) m = v; }
      return m;
    },
    // top-sky's cloud dome as it is now (null until a clouds row is first applied): in the scene and shown, the clouds'
    // offset (it changes every draw), the haze strength, its sun direction, and whether the scene's
    // environment is still the photo sky's (so the gloss and the block reflections are unchanged under the clouds).
    sky() {
      if (!st.sky) return null;
      const m = st.sky.mesh, u = m.material.uniforms;
      return { inScene: m.parent === scene, visible: m.visible, offset: [u.uOffset.value.x, u.uOffset.value.y],
        haze: u.uHaze.value, sunDir: u.uSunDir.value.toArray(), lookSunDir: sunDir.toArray(), envPhoto: scene.environment === env };
    },
    // Test only: hide or show the cloud dome on a clouds row held in pose mode (the next apply() sets it from the row
    // again). false when there is no dome yet.
    showSky(on) { if (!st.sky) return false; st.sky.mesh.visible = !!on; return true; },
    // The road mesh: its material follows the row's road.
    setRoad(mesh) { road = mesh; mesh.receiveShadow = true; mesh.material = roadMats[row ? row.road : 'painted']; },
    pixelRatio(r = row) { return r && r.dpr === 1 ? 1 : Math.min(window.devicePixelRatio || 1, LOOK.maxDpr); },
    // The shadow map's size alone (race-quality.js, in a race): no material changes, so no shader is compiled again.
    setShadows(n) { if (n && sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } },
    // Draw through one row's settings.
    apply(r) {
      row = r;
      for (const s of swaps) s.mesh.material = r.gloss ? s.std : s.lam;
      if (road) road.material = roadMats[r.road];
      hemi.intensity = r.gloss ? LOOK.hemiGloss : LOOK.hemiFlat;
      if (r.sky === 'photo') { scene.background = tex.sky; scene.environment = env; } else { scene.background = gradient; scene.environment = null; }
      const n = r.shadows || 0;
      renderer.shadowMap.enabled = n > 0; sun.castShadow = n > 0;
      // A new size drops the old map so r170 makes one at the new size. The same size keeps it: r187 (check-gpu.html)
      // holds the map in its shadow node and draws into it after a dispose (a destroyed texture, a WebGPU error).
      look.setShadows(n);
      setGlow(r.bloom ? GLOW.gain : 0);
      for (const m of mattSet) m.mat.roughness = r.bloom ? GLOW.matt : m.was;
      scene.traverse((o) => { if (o.isMesh) o.material.needsUpdate = true; });
      renderer.setPixelRatio(look.pixelRatio(r));
      // check-gpu.html: the r187 part draws the row's effects (its RenderPipeline), never the r170 composer or dome.
      // It is handed the scene too, for gpu-sky's SkyMesh and volume (shown on that row with no background, hidden on
      // every other, whose photo background was set above), and the photo sky's environment, so its read-back can tell
      // that scene.environment is still that one.
      if (st.gpu) { st.draw = st.gpu.apply(r, scene, env); return; }
      if (r.bloom) {
        // P4a's fault seam (?test=1&failbloom=1, set by game.js): the composer throws as makeComposer does when the
        // browser will not make its target, so the game's rollback has a check.
        if (!st.composer && st.failBloom) throw new Error("the bloom rows' drawing target could not be made (?failbloom=1)");
        if (!st.composer) st.composer = makeComposer(renderer);
        st.draw = st.composer.draw;
      } else st.draw = null;
      // top-sky's cloud dome, made the first time a clouds row is applied (so the game's scene holds it only after a
      // player picks Glow + sky).
      if (r.clouds) { if (!st.sky) { st.sky = makeSkyDome(LOOK.sunDir); scene.add(st.sky.mesh); } st.sky.mesh.visible = true; } else if (st.sky) st.sky.mesh.visible = false;
    },
    // What is drawn now, read from the live objects (not echoed from the row's settings). With the r187 part hung, bloom
    // is read from its live pipeline and aa (the edge smoothing: 'msaa', 'traa' or 'none') from the live renderer, and
    // skyMesh and volume (gpu-sky's parts) from those objects, each in the scene and shown.
    applied() {
      const gpu = st.gpu ? st.gpu.applied() : null;
      return {
        gloss: blockMeshes.some((m) => m.material.isMeshStandardMaterial && !!(m.material.envMap || scene.environment)),
        road: !road ? null : road.material.map === tex.road ? 'photo' : road.material.isMeshLambertMaterial ? 'flat-grey' : 'painted',
        shadowSize: renderer.shadowMap.enabled && sun.castShadow ? sun.shadow.mapSize.x : 0,
        dpr: +renderer.getPixelRatio().toFixed(3), // r187 hands back 1 as 1.0000000149 (float32), r170 as 1
        bloom: gpu ? gpu.bloom : !!(st.draw && st.composer && st.composer.bloom.enabled && st.composer.composer.passes.includes(st.composer.bloom)),
        clouds: !!(st.sky && st.sky.mesh.visible && st.sky.mesh.parent === scene),
        glow: glowNow(),
        matt: mattNow(),
        ...(gpu ? { aa: gpu.aa, skyMesh: gpu.skyMesh, volume: gpu.volume } : {}),
      };
    },
    // The sun's shadow box follows a point (the camera's focus).
    placeSun(focus) { sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, LOOK.shadowFar / 2); },
    get row() { return row; },
  };
  return look;
}
