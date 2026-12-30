// Block Kart - rendering, input, HUD and game flow. Simulation lives in sim.js.
import * as THREE from '../../vendor/three.module.js';
import { TRACKS, buildTrack } from './track.js';
import { Race, KART_COLORS, LAPS, POWERUP_NAMES, makeDoubleTap, TUNING, SPEEDS } from './sim.js';
import { newCup, award, standings, cupDone, raceOrder, trophyFor, betterTrophy, TROPHY_NAMES } from './cup.js';
import { SpeedLines, KartStreaks, strengthOf, FX } from './speedfx.js';
import { makeFlyover } from './flyover.js';
import { PowerupVis, BUB } from './bubbles.js';
import { drawUseIcon } from './useicon.js';
import { GameAudio } from './audio.js';
import { Input } from '../../shared/input.js';
import { mountWorld } from '../../shared/world.js';
import { settingOf } from '../../shared/settings.js';
import * as voice from '../../shared/voice.js';
import { buildCatRound, animateCatRound, catFor, buddyOf } from '../../shared/cats.js';
import { MODULES } from '../../shared/cast/index.js';
import { cartoon, toonify, setOutlineSize, greenLeaves, disposeOwned } from '../../shared/toon.js';
import * as profiles from '../../shared/profiles.js';
import { makeRace } from './graph-race.js';
import { buildGraphWorld, solidAt, roofOver } from './graph-world.js';
import { drawTrackTile } from './tiles.js';
import { bakeCritter, freeBaked } from './bake.js';
import { buildCoinMeshes, COIN_VIS } from './coins.js';
import { addFinishArch } from './finish.js';
import { padMesh, updatePads, PAD_VIS } from './pads.js';
import { Merge } from '../../shared/places/merge.js';
import { helpFor } from './help.js';
import { freeze, thaw, bake, bakeApart } from '../../shared/static.js';
import { VIS, loadAssets, buildKartModel, decorateIsland, addStartScenery, setupLighting, followSun, Sky, Particles, Quality, setShadows } from './visuals.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// ---------------------------------------------------------------- renderer --
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
  document.querySelector('.start-card h1').textContent = 'Block Kart needs 3D graphics';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 1600);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8aa0c8, 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.35);
sun.position.set(0.5, 1, 0.35);
scene.add(sun);
// Wave 6 look (visuals.js): tone mapping, sun shadows, sky dome with fog, particles.
setupLighting(renderer, scene, hemi, sun);
const sky = new Sky(scene);
const parts = new Particles(scene);
const puVis = new PowerupVis(scene, parts); // power-up bubbles, icons, Shield glow, puddles (bubbles.js)
let assets = null; // CC0 models, filled in once they load; box karts until then
// round 3: the going-fast effect (speedfx.js): speed lines over the scene, streaks behind each kart
const speedLines = new SpeedLines($('speed'));
const streakFx = new KartStreaks(scene);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  speedLines.resize();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const cf = $('confetti');
  cf.width = w; cf.height = h;
  setOutlineSize(w, h);
}
window.addEventListener('resize', resize);
resize();
const quality = new Quality(renderer, sun, resize);

// ------------------------------------------------------------- helpers ------
const BOX = new THREE.BoxGeometry(1, 1, 1);
const matCache = new Map();
function mat(hex) {
  let m = matCache.get(hex);
  if (!m) { m = new THREE.MeshLambertMaterial({ color: hex }); matCache.set(hex, m); }
  return m;
}
const basicCache = new Map();
function basic(hex) {
  let m = basicCache.get(hex);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: hex }); basicCache.set(hex, m); }
  return m;
}
function box(parent, w, h, d, hex, x, y, z, material) {
  const m = new THREE.Mesh(BOX, material || mat(hex));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _c = new THREE.Color();
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _p = new THREE.Vector3();
function inst(count) {
  const m = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, count));
  m.frustumCulled = false;
  return m;
}
function setInst(mesh, n, pos, r, u, f, sx, sy, sz, color) {
  _m.makeBasis(r, u, f);
  _m.scale(_s.set(sx, sy, sz));
  _m.setPosition(pos);
  mesh.setMatrixAt(n, _m);
  mesh.setColorAt(n, _c.set(color));
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ------------------------------------------------------------ clouds --------
const cloudRoot = new THREE.Group();
scene.add(cloudRoot);
{
  const R = rng(7);
  const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9aa8c0 });
  for (let i = 0; i < 34; i++) {
    const g = new THREE.Group();
    const parts = 3 + Math.floor(R() * 3);
    for (let p = 0; p < parts; p++) {
      const m = new THREE.Mesh(BOX, cm);
      m.scale.set(14 + R() * 14, 6 + R() * 5, 10 + R() * 8);
      m.position.set(p * 11 - parts * 5 + R() * 4, R() * 4, R() * 6);
      g.add(m);
    }
    const a = R() * Math.PI * 2, rad = 190 + R() * 320;
    g.position.set(Math.cos(a) * rad, -50 + R() * 150, Math.sin(a) * rad);
    g.rotation.y = R() * 3;
    cloudRoot.add(toonify(g));
  }
  // 135 boxes, one material: one mesh, one draw call (shared/static.js). cloudRoot still turns; the mesh under it is still.
  bake(cloudRoot);
  cloudRoot.children.forEach(freeze);
}

// ------------------------------------------------------------ world ---------
// Laptop check only (?check=1, laptop-check.js): how the still scenery is baked. 'world' is today's default (one mesh
// per material for the whole track), 'island' bakes each floating island on its own, 'off' leaves it unbaked.
let sceneryBake = 'world';
let world = null;
let worldInfo = null;

function disposeWorld() {
  if (!world) return;
  scene.remove(world);
  world.traverse((o) => {
    if (o.isInstancedMesh) { o.material.dispose(); o.dispose(); }
    else if (o.geometry && o.geometry !== BOX && !o.userData.shared) o.geometry.dispose();
  });
  world = null; worldInfo = null;
}

function buildWorld(T) {
  disposeWorld();
  if (T.graph) { // a road graph with open ground (Cottesloe): graph-world.js draws it
    const w = buildGraphWorld(T);
    toonify(w.group);
    scene.add(w.group);
    world = w.group;
    worldInfo = { coinMesh: w.coinMesh, glowMesh: w.glowMesh, spinMeshes: [], coinHidden: new Uint8Array(T.coins.length), update: w.update };
    document.body.style.background = `linear-gradient(${T.def.sky[0]}, ${T.def.sky[1]})`;
    sky.set(T.def.sky);
    cloudRoot.position.set(250, 150, 300); // clouds high over the beach, never down on the sand
    return;
  }
  const S = T.s, N = T.N, def = T.def, col = def.colors;
  const g = new THREE.Group();
  let solidCount = 0;
  for (let i = 0; i < N; i++) if (S.solid[i]) solidCount++;
  const road = inst(solidCount), under = inst(solidCount), curbs = inst(solidCount * 2);
  let nr = 0, nc = 0;
  const wrapI = (i) => ((i % N) + N) % N;
  const frame = (i, out) => { // forward vector with slope, tilt-safe at segment ends
    const a = wrapI(i - 1), b = wrapI(i + 1);
    let i0 = a, i1 = b;
    if (!S.solid[b]) i1 = i; else if (!S.solid[a]) i0 = i;
    _f.set(S.cx[i1] - S.cx[i0], S.h[i1] - S.h[i0], S.cz[i1] - S.cz[i0]).normalize();
    _r.set(S.rx[i], 0, S.rz[i]);
    _u.crossVectors(_f, _r).normalize();
    out.c = Math.hypot(_f.x, _f.z) || 1;
  };
  const fr = { c: 1 };
  for (let i = 0; i < N; i++) {
    if (!S.solid[i]) continue;
    frame(i, fr);
    const hw = S.hw[i];
    const stripe = Math.floor(i / 2) % 2;
    let color = stripe ? col.roadA : col.roadB;
    if (S.ramp[i]) color = (i % 2) ? col.ramp : '#ffd23f';
    else if (S.bridge[i]) color = (i % 2) ? col.bridge : '#a8692f';
    else if (S.landing[i]) color = '#a9b6d4';
    _p.set(S.cx[i], S.h[i], S.cz[i]).addScaledVector(_u, -0.6);
    setInst(road, nr, _p, _r, _u, _f, hw * 2, 1.2, (T.ds * 1.04) / fr.c, color);
    _p.set(S.cx[i], S.h[i], S.cz[i]).addScaledVector(_u, S.bridge[i] ? -1.0 : -1.95);
    setInst(under, nr, _p, _r, _u, _f, S.bridge[i] ? hw * 1.2 : hw * 1.5, S.bridge[i] ? 0.5 : 1.5, (T.ds * 1.04) / fr.c, S.bridge[i] ? '#6b4423' : '#3d4a6b');
    nr++;
    const wall = T.walls && !S.bridge[i];
    const hgt = wall ? 1.1 : 0.4;
    const cc = S.bridge[i] ? '#7a4d22' : (stripe ? col.curbA : col.curbB);
    for (const sg of [-1, 1]) {
      _p.set(S.cx[i] + S.rx[i] * sg * (hw - 0.4), S.h[i], S.cz[i] + S.rz[i] * sg * (hw - 0.4)).addScaledVector(_u, hgt / 2);
      setInst(curbs, nc++, _p, _r, _u, _f, 0.8, hgt, (T.ds * 1.04) / fr.c, cc);
    }
  }
  road.count = nr; under.count = nr; curbs.count = nc;
  [road, under, curbs].forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; g.add(m); });
  road.receiveShadow = true; curbs.receiveShadow = true; curbs.castShadow = true;

  // helper to orient a group on sample i
  const place = (grp, i, lat = 0, up = 0) => {
    _r.set(S.rx[i], 0, S.rz[i]); _f.set(S.tx[i], 0, S.tz[i]); _u.set(0, 1, 0);
    _m.makeBasis(_r, _u, _f);
    grp.quaternion.setFromRotationMatrix(_m);
    grp.position.set(S.cx[i] + S.rx[i] * lat, S.h[i] + up, S.cz[i] + S.rz[i] * lat);
  };

  // start / finish line + arch
  {
    const cells = Math.round(S.hw[0]);
    const line = inst(cells * 2);
    let n = 0;
    _f.set(S.tx[0], 0, S.tz[0]); _r.set(S.rx[0], 0, S.rz[0]); _u.set(0, 1, 0);
    for (let row = 0; row < 2; row++) {
      for (let c = 0; c < cells; c++) {
        const lat = (c - (cells - 1) / 2) * (S.hw[0] * 2 / cells);
        _p.set(S.cx[0] + S.rx[0] * lat + S.tx[0] * (row - 0.5) * 1.4, S.h[0] + 0.06, S.cz[0] + S.rz[0] * lat + S.tz[0] * (row - 0.5) * 1.4);
        setInst(line, n++, _p, _r, _u, _f, S.hw[0] * 2 / cells, 0.12, 1.4, (c + row) % 2 ? '#ffffff' : '#222233');
      }
    }
    line.instanceMatrix.needsUpdate = true; line.instanceColor.needsUpdate = true;
    g.add(line);
    // round 2: the arch is higher, with bunting (finish.js), one merged mesh
    const AM = new Merge(THREE);
    addFinishArch(AM, S, 0, [col.curbA, '#ffd21f', '#2f7bff', '#2ecc40', '#ffffff']);
    const archMesh = AM.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    AM.dispose(); archMesh.userData.baked = true; g.add(archMesh); // already one mesh: bake() leaves it be
  }
  if (assets) addStartScenery(g, T, assets, { place, box }, rng(23 + N));

  // checkpoint gates
  for (const ci of T.cps) {
    if (ci === 0) continue;
    const gate = new THREE.Group(); place(gate, ci);
    const hw = S.hw[ci];
    box(gate, 0.8, 5, 0.8, '#1b2a49', -(hw + 0.6), 2.5, 0);
    box(gate, 0.8, 5, 0.8, '#1b2a49', hw + 0.6, 2.5, 0);
    box(gate, hw * 2 + 2, 0.9, 0.8, '#3a86ff', 0, 5.1, 0);
    box(gate, 2.6, 1.4, 0.3, '#ffe066', -(hw + 0.6) + 1.7, 3.9, 0);
    box(gate, 2.6, 1.4, 0.3, '#ffe066', hw + 0.6 - 1.7, 3.9, 0);
    g.add(gate);
  }

  // boost pads
  for (const p of T.pads) {
    const pad = new THREE.Group(); place(pad, p.i, p.lane, 0.1);
    pad.add(padMesh(p.hw * 2, PAD_VIS.ringLen)); // round 3: neon pads, deep chevrons and a glow (pads.js)
    g.add(pad);
  }

  // spinning bars
  const spinMeshes = [];
  for (const sp of T.spinners) {
    const grp = new THREE.Group();
    grp.position.set(S.cx[sp.i], S.h[sp.i], S.cz[sp.i]);
    box(grp, 1.8, 2.6, 1.8, '#ffffff', 0, 1.3, 0);
    box(grp, 1.1, 0.5, 1.1, '#ff4d4d', 0, 2.7, 0);
    const bar = new THREE.Group();
    const L = S.hw[sp.i] * 0.95, segs = 8, w = (2 * L) / segs;
    for (let s = 0; s < segs; s++) box(bar, w, 0.9, 1.4, s % 2 ? '#ffe066' : '#ff4d4d', -L + w * (s + 0.5), 0.7, 0);
    bar.userData.moves = true; // it turns: bake(g) leaves it alone
    grp.add(bar);
    g.add(grp);
    spinMeshes.push(bar);
  }

  // coins
  const { coinMesh, glowMesh } = buildCoinMeshes(T.coins.length); // round 2: coins.js
  g.add(coinMesh, glowMesh);

  // floating islands in the void
  const islands = [];
  {
    const R = rng(11 + N);
    let cx = 0, cz = 0, lo = 1e9;
    for (let i = 0; i < N; i++) { cx += S.cx[i]; cz += S.cz[i]; lo = Math.min(lo, S.h[i]); }
    cx /= N; cz /= N;
    for (let i = 0; i < 16; i++) {
      const a = R() * Math.PI * 2, rad = 30 + R() * 260, w = 14 + R() * 22, d = 14 + R() * 22;
      const isl = new THREE.Group();
      isl.position.set(cx + Math.cos(a) * rad, lo - 26 - R() * 70, cz + Math.sin(a) * rad);
      box(isl, w, 3, d, col.island, 0, 0, 0);
      box(isl, w * 0.8, 4, d * 0.8, '#8a6a4a', 0, -3.4, 0);
      box(isl, w * 0.5, 4, d * 0.5, '#6f5439', 0, -7.4, 0);
      const boxTree = R() > 0.4;
      if (assets) decorateIsland(isl, w, d, 1.5, rng(101 + i * 7 + N), assets, def.id);
      else if (boxTree) box(isl, 3, 4, 3, '#2f9e44', w * 0.2, 3.4, d * 0.15);
      g.add(isl);
      islands.push(isl);
    }
    cloudRoot.position.set(cx, 0, cz);
  }

  // Still scenery (islands, start platforms, gates, spinner posts) was one object per prop: about 380 meshes in 70
  // materials on Sunny Loop. Baked, it is a handful of meshes; frozen, three.js stops recomposing its matrices each
  // frame. Each spinner bar stays its own turning mesh. Same triangles, same shadows (perf audit, 2026-11-19).
  for (const bar of spinMeshes) bake(bar);
  if (sceneryBake === 'island') bakeApart(g, islands); else if (sceneryBake !== 'off') bake(g);
  toonify(g);   // toon shading only: outlines on the whole track would double the draw calls
  freeze(g);
  spinMeshes.forEach(thaw);
  scene.add(g);
  world = g;
  worldInfo = { coinMesh, glowMesh, spinMeshes, coinHidden: new Uint8Array(T.coins.length) };
  document.body.style.background = `linear-gradient(${def.sky[0]}, ${def.sky[1]})`;
  sky.set(def.sky);
}

// ------------------------------------------------------------ karts ---------
function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }

// The player's kart is driven by their cat (shared/cats.js); the other cat rides on the back.
const CAT_SEAT = { driverScale: 1.5, y: 0.98, z: -0.35, buddyScale: 0.7, buddyX: 0.72, buddyY: 1.83, buddyZ: -1.8 };
const heroCat = () => catFor(profiles.current());

function seatCats(tilt, seat) {
  const hero = heroCat();
  const driver = cartoon(buildCatRound(THREE, hero), { rim: true });
  driver.scale.multiplyScalar(seat.driverScale);
  driver.position.set(0, seat.y, seat.z);
  const buddy = cartoon(buildCatRound(THREE, buddyOf(hero)), { rim: true });
  buddy.scale.multiplyScalar(seat.buddyScale);
  buddy.position.set(seat.buddyX, seat.buddyY, seat.buddyZ);
  tilt.add(driver, buddy);
  return [driver, buddy];
}

// The computer karts are driven by Sky Hop's critters (shared/cast, wave 3 build3D), seated like the cat.
// Per-critter scale/position live in VIS.critterSeat (visuals.js).
// The box-kart fallback (models did not load) is a different shape from the pack kart: its own seat, like CAT_SEAT.
const BOX_CRITTER_SEAT = {
  quokka: { scale: 1.4, y: 0.98, z: -0.35 },
  'cane-toad': { scale: 1.7, y: 0.98, z: -0.35 },
  kookaburra: { scale: 1.15, y: 0.98, z: -0.35 },
  emu: { scale: 0.52, y: 0.98, z: -0.35 },
  goanna: { scale: 1.0, y: 0.98, z: -0.2 },
  magpie: { scale: 0.9, y: 1.3, z: -0.35 },
  bee: { scale: 1.4, y: 1.45, z: -0.35 },
};
function seatCritter(tilt, k, seats = VIS.critterSeat) {
  const seat = seats[k.critter];
  const d = bakeCritter(MODULES[k.critter].build3D(THREE)); // round 2: one mesh + one outline per critter (bake.js)
  d.scale.multiplyScalar(seat.scale);
  d.position.set(0, seat.y, seat.z);
  tilt.add(d);
  return [d];
}

function buildKartMesh(k) {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  scene.add(root);
  // CC0 kart model painted in the kart's colour (visuals.js); the box kart below is the fallback.
  const km = buildKartModel(assets, k, k.id);
  if (km) {
    tilt.add(cartoon(km.model), km.flame);
    let cats = null;
    if (km.character) km.character.visible = false; // the pack's driver is a plain white shape
    if (k.isPlayer) cats = seatCats(tilt, VIS.seat);
    else cats = seatCritter(tilt, k);
    return { root, tilt, flame: km.flame, flameBase: [1, 1, 0.8], pitch: 0, cats, wheels: km.wheels, roll: 0, puff: 0 };
  }
  const body = k.color, dark = shade(k.color, 0.72);
  box(tilt, 2.0, 0.55, 3.3, body, 0, 0.7, 0);
  box(tilt, 1.5, 0.45, 1.3, dark, 0, 0.62, 2.1);
  box(tilt, 2.15, 0.3, 0.35, '#ffffff', 0, 0.5, 2.8);
  box(tilt, 2.2, 0.16, 0.7, dark, 0, 1.75, -1.8);
  box(tilt, 0.16, 0.7, 0.16, '#333344', -0.8, 1.4, -1.8);
  box(tilt, 0.16, 0.7, 0.16, '#333344', 0.8, 1.4, -1.8);
  box(tilt, 1.4, 0.95, 0.3, dark, 0, 1.4, -0.85);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(tilt, 0.6, 1.0, 1.0, '#2b2b35', sx * 1.2, 0.5, sz * 1.15);
    box(tilt, 0.1, 0.45, 0.45, '#ffe066', sx * 1.52, 0.5, sz * 1.15);
  }
  let cats = null;
  if (k.isPlayer) {
    cats = seatCats(tilt, CAT_SEAT);
    box(tilt, 0.8, 0.1, 0.1, '#1b2a49', 0, 1.7, 0.85);
    const flame = box(tilt, 0.55, 0.55, 1.3, '#ff9a1f', 0, 0.75, -2.5, basic(0xffa21f));
    flame.visible = false; flame.castShadow = false;
    return { root, tilt, flame, flameBase: [0.55, 0.55, 1.1], pitch: 0, cats, puff: 0 };
  }
  const cats2 = seatCritter(tilt, k, BOX_CRITTER_SEAT);
  box(tilt, 0.8, 0.1, 0.1, '#1b2a49', 0, 1.7, 0.85);
  const flame = box(tilt, 0.55, 0.55, 1.3, '#ff9a1f', 0, 0.75, -2.5, basic(0xffa21f));
  flame.visible = false; flame.castShadow = false;
  return { root, tilt, flame, flameBase: [0.55, 0.55, 1.1], pitch: 0, cats: cats2, puff: 0 };
}

let kartMeshes = [];
function disposeKarts() {
  // Cats and critters are built fresh per race, so they are freed; the kart model and box parts are shared.
  for (const m of kartMeshes) { scene.remove(m.root); for (const c of m.cats || []) { if (c.userData.baked) freeBaked(c); else disposeOwned(c); } }
  kartMeshes = [];
}

// ------------------------------------------------------------ state ---------
const audio = new GameAudio();
audio.music(true);   // the racing playlist, from the menu on (it starts on the first tap)
// The speed and Auto go are set per child in the grown-ups' panel (shared/settings.js); no game screen shows them.
const kartData = () => profiles.gameData('kart') || {};
const me = profiles.current();
let selColor = 0, selTrack = 0, autoGo = settingOf(me, 'kart.autoGo');
let selSpeed = Math.max(0, SPEEDS.indexOf(settingOf(me, 'kart.speed')));
let cup = null;                 // a Trophy race in progress (cup.js), or null
let fly = null, introT = 0;     // the course intro flyover (flyover.js)
let checkDt = 0, checkClock = 0; // laptop check only (?check=1): a fixed step, so every variant sees the same race frame for frame
let testAuto = false, simSteps = 1, forceFx = null; // test hooks only (?test=1): a bot drives the player, faster sim, forced speed lines
let track = null, race = null;
let phase = 'menu'; // menu | intro | countdown | racing | done
let countT = 0, lastCount = -1, camH = 0, camSnap = true, camFocusY = 0, camPos = new THREE.Vector3();
let touchMode = false;
// The menu's controls line follows the controller touched last (help.js); a touch screen starts on touch.
let helpMode = '';
function setHelpMode(m) { if (m !== helpMode) { helpMode = m; $('help').textContent = helpFor(m, autoGo); } }
let miniBG = null, miniXf = null;
let resultsTimer = 0;

function loadTrack(idx) {
  track = buildTrack(TRACKS[idx]);
  buildWorld(track);
  buildMini(track);
  setupRace();
}
function setupRace() {
  race = makeRace(track, KART_COLORS[selColor].hex, { speed: SPEEDS[selSpeed] });
  disposeKarts();
  kartMeshes = race.karts.map(buildKartMesh);
  puVis.build(race);
  camSnap = true;
}
// The models arrive after the first frame: swap them in without touching the race.
function refreshVisuals() {
  buildWorld(track);
  disposeKarts();
  kartMeshes = race.karts.map(buildKartMesh);
}

// ------------------------------------------------------------ menu UI -------
const colorsEl = $('colors'), tracksEl = $('tracks');
KART_COLORS.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sw' + (i === selColor ? ' sel' : '');
  b.style.background = c.hex; b.setAttribute('aria-label', c.name);
  b.addEventListener('click', () => {
    voice.say('colour.' + c.name.toLowerCase());
    voice.say('k.track', { queue: true });
    selColor = i;
    [...colorsEl.children].forEach((e, j) => e.classList.toggle('sel', j === i));
    setupRace();
  });
  colorsEl.appendChild(b);
});
TRACKS.forEach((t, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'trk' + (i === selTrack ? ' sel' : '');
  const n = document.createElement('b'); n.textContent = t.name;
  { const cv = document.createElement('canvas'); cv.width = 220; cv.height = 64; cv.className = 'trk-art'; drawTrackTile(cv.getContext('2d'), t.id, 220, 64); b.append(cv); } // every track has a picture (tiles.js)
  b.append(n);
  if (t.blurb) { const s = document.createElement('span'); s.textContent = t.blurb; b.append(s); }
  voice.bindFocus(b, 'k.track.' + t.id);
  b.addEventListener('click', () => {
    selTrack = i;
    [...tracksEl.children].forEach((e, j) => e.classList.toggle('sel', j === i));
    loadTrack(i);
  });
  tracksEl.appendChild(b);
});
voice.bindFocus($('play'), 'k.ready');
voice.bindFocus($('cup'), 'k.cup');
// the Trophy race button wears the child's best trophy so far (white until the first one)
function showBestTrophy() {
  const best = kartData().trophy;
  $('cup').querySelector('.cup-ico').setAttribute('class', 'cup-ico ' + (best || 'none'));
}
showBestTrophy();

// ------------------------------------------------------------ input ---------
const keys = new Set();
const touch = { left: false, right: false, go: false, jump: false, boost: false };
let hopQueued = 0, steer = 0, fireQueued = false; // fireQueued: the power-up button, key or pad button was pressed
// Round 2: a double tap on Jump (Space, the touch Jump button, pad X/Y) fires the held power-up; the first tap still hops.
const dbl = makeDoubleTap();
function jumpPress() {
  if (dbl.press(performance.now() / 1000) && (phase === 'racing' || phase === 'countdown')) { fireQueued = true; hopQueued = 0; }
  else hopQueued = 0.18;
}
// Enter fires the held power-up (shown nowhere as text: the on-screen button carries the icon).
// Shift = boost (round 2: Up is boost while Auto go is on; with Auto go off Up drives and Shift boosts).
const KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ' ': 'jump', Enter: 'fire', Shift: 'boost' };
// Round 3, rocket start: a go press (Up, Space, Shift, the touch go / jump / boost buttons, pad A, RT, RB, X, Y) in the
// window round Go. rel = seconds from Go; the sim ignores presses outside the window (an early one is a normal start).
function rocketPress() {
  if (!race || !(phase === 'countdown' || phase === 'racing')) return;
  const rel = phase === 'countdown' ? -countT : race.time;
  if (rel <= TUNING.rocketLate) race.startPress(race.player, rel);
}
window.addEventListener('keydown', (e) => {
  audio.unlock();
  setHelpMode('keys');
  if (phase === 'intro') { e.preventDefault(); if (!e.repeat) beginCountdown(); return; } // any key skips the flyover
  const a = KEYMAP[e.key];
  if (!a) return;
  if ((a === 'up' || a === 'jump' || a === 'boost') && !e.repeat && !keys.has(a)) rocketPress();
  if (a === 'fire') { // only while racing: on the menus Enter still presses the focused button
    if (phase !== 'racing' && phase !== 'countdown') return;
    e.preventDefault();
    if (!keys.has('fire')) fireQueued = true;
    keys.add(a);
    return;
  }
  e.preventDefault();
  if (a === 'jump' && !keys.has('jump') && !e.repeat) jumpPress();
  keys.add(a);
});
window.addEventListener('keyup', (e) => { const a = KEYMAP[e.key]; if (a) keys.delete(a); });
window.addEventListener('blur', () => { keys.clear(); Object.keys(touch).forEach((k) => { touch[k] = false; }); });
window.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (e.pointerType === 'touch' && !touchMode) { touchMode = true; syncTouchUI(); }
  if (e.pointerType === 'touch') setHelpMode('touch');
  if (phase === 'intro' && !e.target.closest('a, .ltw-bar')) beginCountdown(); // a tap anywhere (but Home and the top bar) skips the flyover
});
window.addEventListener('contextmenu', (e) => e.preventDefault());
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) touchMode = true;
setHelpMode(touchMode ? 'touch' : 'keys');

function bindTouch(id, name) {
  const el = $(id);
  const on = (e) => { e.preventDefault(); touch[name] = true; el.classList.add('down'); if (name === 'jump') jumpPress(); if (name === 'go' || name === 'jump' || name === 'boost') rocketPress(); try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } };
  const off = (e) => { e.preventDefault(); touch[name] = false; el.classList.remove('down'); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('lostpointercapture', off);
}
bindTouch('t-left', 'left'); bindTouch('t-right', 'right'); bindTouch('t-go', 'go'); bindTouch('t-jump', 'jump'); bindTouch('t-boost', 'boost');
// The power-up button: one press fires what is held (mouse, touch or pen).
{
  const el = $('t-use');
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('down'); if (phase === 'racing') fireQueued = true; });
  const up = () => el.classList.remove('down');
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); }); // the game's own keys do the firing
}

// Gamepad (shared layer): stick or d-pad steers, A or RT goes, B or LT slows, X/Y hops (twice quickly fires), LB fires, RB boosts.
const pad = new Input({ home: $('home') });
// Time pill, pause, warning and lock for the current child (shared/world.js).
// The laptop check is a parent's page: it never spends a child's minutes or locks mid-check.
const CHECK = new URLSearchParams(location.search).has('check');
const ltw = CHECK ? { frame: () => false, levelDone: () => null } : mountWorld({ game: 'kart', pad, onMute: (m) => audio.setMuted(m) });

function syncTouchUI() {
  const show = touchMode && (phase === 'countdown' || phase === 'racing' || phase === 'done');
  $('touch').classList.toggle('hidden', !show);
  $('t-go').textContent = autoGo ? 'SLOW' : 'GO';
  // the power-up button shows on every device while racing; touch screens lift it above the Jump button
  $('t-use').classList.toggle('hidden', !(phase === 'countdown' || phase === 'racing' || phase === 'done'));
  document.body.classList.toggle('touch-ui', show);
}

function readInput(dt) {
  const digital = ((keys.has('right') || touch.right) ? 1 : 0) - ((keys.has('left') || touch.left) ? 1 : 0);
  const target = Math.max(-1, Math.min(1, digital + pad.axisX()));
  steer += (target - steer) * Math.min(1, dt * 7);
  if (pad.pressed('x') || pad.pressed('y')) jumpPress();
  if (['a', 'rt', 'rb', 'x', 'y'].some((b) => pad.pressed(b))) rocketPress();
  if (pad.pressed('lb')) fireQueued = true; // left shoulder fires the held power-up
  const go = (keys.has('up') && !autoGo) || (touch.go && !autoGo) || pad.held('a') || pad.held('rt');
  const brake = keys.has('down') || (touch.go && autoGo) || pad.held('b') || pad.held('lt');
  // boost bar: Up with Auto go on (Up has nothing else to do then), Shift either way, the touch Boost button, pad RB
  const boost = (keys.has('up') && autoGo) || keys.has('boost') || touch.boost || pad.held('rb');
  hopQueued = Math.max(0, hopQueued - dt);
  const fire = fireQueued && !(race && race.player.falling); // a press during a fall waits for the respawn
  if (fire || !(race && race.player.falling)) fireQueued = false;
  return { steer, thr: autoGo ? 1 : (go ? 1 : 0), brake: brake ? 1 : 0, hop: hopQueued > 0, fire, boost };
}

// ------------------------------------------------------------ HUD ----------
const hud = { lap: '', place: '', coins: -1, hold: undefined, bar: -1, barOn: null };
const useCtx = $('use-cv').getContext('2d');
drawUseIcon(useCtx, 160, null);
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
// "+1" pops over a coin as it is picked up, then the coin pill bumps (round 2). A small pool of divs.
const plusPool = [];
const _sp = new THREE.Vector3();
function plusOne(c) {
  _sp.set(c.x, c.y + 0.8, c.z).project(camera);
  if (_sp.z > 1) return;
  let el = plusPool.find((e) => !e.classList.contains('go'));
  if (!el) { if (plusPool.length >= 6) return; el = document.createElement('div'); el.className = 'plus1'; el.textContent = '+1'; el.addEventListener('animationend', () => el.classList.remove('go')); $('hud').appendChild(el); plusPool.push(el); }
  el.style.left = ((_sp.x * 0.5 + 0.5) * window.innerWidth) + 'px';
  el.style.top = ((-_sp.y * 0.5 + 0.5) * window.innerHeight) + 'px';
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  const pill = $('coin-pill'); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
}
let toastTimer = 0;
function toast(text, ms = 1100) {
  const t = $('toast');
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function updateHud() {
  const p = race.player;
  const lap = `Lap ${p.finished ? LAPS : p.lap}/${LAPS}`;
  if (lap !== hud.lap) { hud.lap = lap; $('lap').textContent = lap; }
  const pl = ORD[p.place - 1];
  if (pl !== hud.place) { hud.place = pl; $('place').textContent = pl; }
  if (p.coins !== hud.coins) { hud.coins = p.coins; $('coins').textContent = String(p.coins); }
  if (p.hold !== hud.hold) { // the big button shows the held power-up's icon, or a faint empty ring
    hud.hold = p.hold;
    drawUseIcon(useCtx, 160, p.hold);
    $('t-use').classList.toggle('empty', !p.hold);
    if (p.hold) $('t-use').style.setProperty('--pu', BUB.colour[p.hold]);
  }
  // boost bar: the fill, and a flame while it is being spent
  const bar = Math.round(p.bar * 100);
  if (bar !== hud.bar) { hud.bar = bar; $('bar-fill').style.width = bar + '%'; $('boostbar').classList.toggle('empty', bar === 0); }
  if (p.barOn !== hud.barOn) { hud.barOn = p.barOn; $('boostbar').classList.toggle('on', p.barOn); }
}

// The minimap of a graph track: the sand, the sea edge, every road and guide, the start line.
function buildMiniGraph(T) {
  const G = T.G;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const R of G.ribbons) for (let i = 0; i < R.N; i++) { x0 = Math.min(x0, R.cx[i]); x1 = Math.max(x1, R.cx[i]); z0 = Math.min(z0, R.cz[i]); z1 = Math.max(z1, R.cz[i]); }
  const W = 140, pad = 12, sc = Math.min((W - pad * 2) / (x1 - x0), (W - pad * 2) / (z1 - z0));
  const ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oz = (W - (z1 - z0) * sc) / 2 - z0 * sc;
  miniXf = { sc, ox, oz };
  miniBG = document.createElement('canvas'); miniBG.width = W; miniBG.height = W;
  const c = miniBG.getContext('2d');
  c.lineJoin = 'round'; c.lineCap = 'round';
  const poly = (P) => { c.beginPath(); P.forEach(([x, z], k) => (k ? c.lineTo(x * sc + ox, z * sc + oz) : c.moveTo(x * sc + ox, z * sc + oz))); c.closePath(); };
  c.fillStyle = 'rgba(247,239,216,0.85)'; poly(T.area.outer); c.fill();
  c.fillStyle = 'rgba(27,42,73,0.55)'; for (const s of T.solids) { poly(s.poly); c.fill(); }
  const line = (R, w, col, keep) => {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); let on = false;
    for (let i = 0; i <= (R.closed ? R.N : R.N - 1); i++) { const j = i % R.N; if (!keep(R, j)) { on = false; continue; } const x = R.cx[j] * sc + ox, y = R.cz[j] * sc + oz; if (on) c.lineTo(x, y); else c.moveTo(x, y); on = true; }
    c.stroke();
  };
  // round 2: side routes thin and faint, the main route bold on top, so the way round reads at 120 px
  for (const R of G.ribbons) if (R.id !== 'main') line(R, 3, 'rgba(27,42,73,0.32)', (R2, j) => R2.solid[j]);
  line(G.main, 11, '#1b2a49', (R2, j) => R2.solid[j]);
  line(G.main, 6, '#ffffff', (R2, j) => R2.solid[j]);
  const M = G.main;
  c.fillStyle = '#222233'; c.fillRect(M.cx[0] * sc + ox - 5, M.cz[0] * sc + oz - 2, 10, 4);
}
function buildMini(T) {
  if (T.graph) return buildMiniGraph(T);
  const S = T.s, N = T.N;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < N; i++) { x0 = Math.min(x0, S.cx[i]); x1 = Math.max(x1, S.cx[i]); z0 = Math.min(z0, S.cz[i]); z1 = Math.max(z1, S.cz[i]); }
  const W = 140, pad = 14, sc = Math.min((W - pad * 2) / (x1 - x0), (W - pad * 2) / (z1 - z0));
  const ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oz = (W - (z1 - z0) * sc) / 2 - z0 * sc;
  miniXf = { sc, ox, oz };
  miniBG = document.createElement('canvas'); miniBG.width = W; miniBG.height = W;
  const c = miniBG.getContext('2d');
  c.lineJoin = 'round'; c.lineCap = 'round';
  const path = () => { c.beginPath(); for (let i = 0; i <= N; i += 2) { const j = i % N; const x = S.cx[j] * sc + ox, y = S.cz[j] * sc + oz; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); } c.closePath(); };
  c.strokeStyle = '#1b2a49'; c.lineWidth = 11; path(); c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = 6; path(); c.stroke();
  const x = S.cx[0] * sc + ox, y = S.cz[0] * sc + oz;
  c.fillStyle = '#222233'; c.fillRect(x - 5, y - 2, 10, 4);
}
function drawMini() {
  const c = $('mini').getContext('2d');
  c.clearRect(0, 0, 140, 140);
  c.drawImage(miniBG, 0, 0);
  const order = [...race.karts].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  for (const k of order) {
    const x = k.x * miniXf.sc + miniXf.ox, y = k.z * miniXf.sc + miniXf.oz;
    if (k.isPlayer) { c.beginPath(); c.arc(x, y, 12, 0, Math.PI * 2); c.fillStyle = '#1b2a49'; c.fill(); c.beginPath(); c.arc(x, y, 9.5, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); } // round 2: a bigger player dot with an outline
    c.beginPath(); c.arc(x, y, k.isPlayer ? 7 : 4.5, 0, Math.PI * 2);
    c.fillStyle = k.color; c.fill();
    if (!k.isPlayer) { c.lineWidth = 1.5; c.strokeStyle = '#ffffff'; c.stroke(); }
  }
}

// ------------------------------------------------------------ confetti -----
const confetti = [];
function burst(n = 180) {
  const w = window.innerWidth;
  const cols = ['#ff3b3b', '#ffd21f', '#2ecc40', '#2f7bff', '#a35bff', '#ff8a1f', '#ff6ec7'];
  for (let i = 0; i < n; i++) {
    confetti.push({ x: Math.random() * w, y: -20 - Math.random() * 300, vx: (Math.random() - 0.5) * 160, vy: 120 + Math.random() * 260, r: Math.random() * 6, vr: (Math.random() - 0.5) * 10, c: cols[i % cols.length], s: 8 + Math.random() * 10 });
  }
}
function drawConfetti(dt) {
  const cv = $('confetti'), c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.vx += Math.sin(p.r) * 20 * dt;
    if (p.y > cv.height + 30) { confetti.splice(i, 1); continue; }
    c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore();
  }
}

// ------------------------------------------------------------ flow ---------
// opts.intro: open with the course flyover (a race from the menu, every Trophy race round); opts.short: its short
// version (the Trophy race). "Again!" goes straight to the countdown.
function startRace(opts = {}) {
  audio.unlock();
  audio.music(true);   // back on after a finish; a no-op while it plays
  for (const id of ['start', 'results', 'standings', 'trophy']) $(id).classList.add('hidden');
  hud.lap = hud.place = ''; hud.coins = -1; hud.hold = undefined; hud.bar = -1; hud.barOn = null; fireQueued = false; dbl.reset();
  race.reset();
  parts.clear();
  race.player.auto = testAuto;
  voice.stop();
  worldInfo.coinHidden.fill(0);
  $('t-go').textContent = autoGo ? 'SLOW' : 'GO';
  if (opts.intro) beginIntro(!!opts.short); else beginCountdown();
}
// The flyover: the camera sweeps the track (flyover.js) under a sign card with its name, and the voice says the
// track's name. The countdown's voice waits for it. Any key, tap or pad button skips it.
function beginIntro(short) {
  phase = 'intro'; introT = 0;
  fly = makeFlyover(track, race.player, short);
  $('hud').classList.add('hidden'); $('count').classList.add('hidden');
  const card = $('intro');
  $('intro-name').textContent = TRACKS[selTrack].name;
  voice.say('k.track.' + TRACKS[selTrack].id);
  card.classList.remove('hidden');
  const sign = card.firstElementChild; sign.style.animation = 'none'; void sign.offsetWidth; sign.style.animation = '';
  syncTouchUI();
}
function beginCountdown() {
  $('intro').classList.add('hidden');
  $('hud').classList.remove('hidden');
  phase = 'countdown'; countT = 3; lastCount = -1; camSnap = true; fly = null;
  syncTouchUI();
}
function showMenu() {
  phase = 'menu'; cup = null;
  audio.music(true);
  for (const id of ['standings', 'trophy', 'intro']) $(id).classList.add('hidden');
  showBestTrophy();
  $('results').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('count').classList.add('hidden');
  $('start').classList.remove('hidden');
  confetti.length = 0;
  setupRace();
  syncTouchUI();
  voice.say('k.colour');
}
function showResults() {
  if (cup) return cupResults();
  const p = race.player;
  const list = raceOrder(race);
  const place = list.indexOf(p) + 1;
  const titles = ['You won!', 'Super fast!', 'Great racing!', 'Nice driving!', 'Well done!', 'Good racing!', 'Keep going!', 'You finished!'];
  $('r-title').textContent = titles[place - 1];
  $('r-sub').textContent = `You came ${ORD[place - 1]}`;
  const ol = $('r-list'); ol.textContent = '';
  list.forEach((k, i) => {
    const li = document.createElement('li');
    if (k.isPlayer) li.className = 'me';
    const pl = document.createElement('span'); pl.className = 'pl'; pl.textContent = ORD[i];
    const sq = document.createElement('span'); sq.className = 'sq'; sq.style.background = k.color;
    const nm = document.createElement('span'); nm.textContent = k.name;
    li.append(pl, sq, nm);
    ol.appendChild(li);
  });
  const t = p.finishT, mm = Math.floor(t / 60), ss = (t % 60).toFixed(1).padStart(4, '0');
  $('r-stats').textContent = `Time ${mm}:${ss}   Coins ${p.coins}`;
  $('results').classList.remove('hidden');
  burst(place === 1 ? 260 : 160);
  voice.sayNumberLine('k.coins.pre', p.coins, 'k.coins.post', { queue: true });
}
// ---- Trophy race (round 3): Sunny Loop, Sky Zigzag, Cottesloe in a row with the chosen colour and speed --------
function pickTrackUI(i) { selTrack = i; [...tracksEl.children].forEach((e, j) => e.classList.toggle('sel', j === i)); }
function startCup() {
  cup = newCup(TRACKS.map((_, i) => i));
  cupRound();
}
function cupRound() {
  confetti.length = 0;
  pickTrackUI(cup.tracks[cup.round]);
  loadTrack(selTrack);
  startRace({ intro: true, short: true });
}
// One list row: place, colour, name, and the points (total, with this race's points small beside it).
function standRow(k, i, withAdd) {
  const li = document.createElement('li');
  if (k.isPlayer) li.className = 'me';
  const pl = document.createElement('span'); pl.className = 'pl'; pl.textContent = ORD[i];
  const sq = document.createElement('span'); sq.className = 'sq'; sq.style.background = k.color;
  const nm = document.createElement('span'); nm.textContent = k.name;
  const pts = document.createElement('span'); pts.className = 'pts'; pts.textContent = String(cup.totals[k.id] || 0);
  if (withAdd) { const ad = document.createElement('span'); ad.className = 'add'; ad.textContent = '+' + (cup.last[k.id] || 0); pts.append(ad); }
  li.append(pl, sq, nm, pts);
  return li;
}
function cupResults() {
  award(cup, raceOrder(race));
  const st = standings(cup, race.karts);
  if (!cupDone(cup)) {
    $('s-sub').textContent = TRACKS[selTrack].name;
    const ol = $('s-list'); ol.textContent = '';
    st.forEach((k, i) => ol.appendChild(standRow(k, i, true)));
    $('standings').classList.remove('hidden');
    burst(140);
    return;
  }
  // the end: a gold, silver or bronze trophy for the top three, a cheerful star for any other place
  const place = st.indexOf(race.player) + 1, tr = trophyFor(place);
  $('trophy-art').setAttribute('class', 'trophy-svg ' + (tr || 'none'));
  $('trophy-art').classList.toggle('hidden', !tr);
  $('star-art').classList.toggle('hidden', !!tr);
  $('t-title').textContent = tr ? TROPHY_NAMES[tr] : 'Well done!';
  $('t-sub').textContent = `${ORD[place - 1]}   ${cup.totals[race.player.id] || 0}`;
  const ol = $('t-list'); ol.textContent = '';
  st.slice(0, 3).forEach((k, i) => ol.appendChild(standRow(k, i, false)));
  if (place > 3) ol.appendChild(standRow(race.player, place - 1, false)); // the child always sees their own row
  $('trophy').classList.remove('hidden');
  burst(tr ? 320 : 180);
  voice.say('k.trophy.' + (tr || 'well'), { queue: true });
  const best = betterTrophy(kartData().trophy, tr);
  if (best) profiles.setGameData('kart', { trophy: best });
}
$('play').addEventListener('click', () => { cup = null; startRace({ intro: true }); });
$('again').addEventListener('click', () => { confetti.length = 0; startRace(); });
$('change').addEventListener('click', showMenu);
$('cup').addEventListener('click', startCup);
$('next').addEventListener('click', cupRound);
$('cup-again').addEventListener('click', startCup);
$('s-change').addEventListener('click', showMenu);
$('t-change').addEventListener('click', showMenu);

const COIN_FX = ['#ffd21f', '#fff3a0', '#ffffff', '#ffb400'], COIN_GLOW = ['#fff3a0', '#ffffff'], BOOST_FX = ['#14c7ff', '#ffffff', '#ffe066'];
const WADE_FX = ['#ffffff', '#d4fbfb', '#7fdfe2'];
const SAND_FX = ['#ecdcb4', '#e2cf9f', '#f7efd8']; // shared/places/cottesloe.js palette: sandD, sandWet, sand
const DUST_FX = ['#f4f1ea', '#e3ddd0'], BONK_FX = ['#ffffff', '#ffe066', '#ff4d4d'], TRAIL_FX = ['#ff8a1f', '#ffd21f', '#fff3a0', '#14c7ff'];
// Crossing the line (a new lap, the finish): a burst of star-coloured sparkles round the kart (round 2).
const STAR_FX = ['#ffd21f', '#ffffff', '#ff6ec7', '#14c7ff', '#2ecc40', '#ff8a1f'];
function starBurst(k) {
  parts.burst(70, k.x, k.y + 2.2, k.z, 14, 1.1, 0.9, 6, STAR_FX);
  parts.burst(16, k.x, k.y + 2.2, k.z, 5, 0.6, 2.2, 0, ['#ffffff', '#fff3a0']);
}
// Speed streaks: long thin sparks shooting back past the kart (a boost pad, round 2).
function streaks(k, n) {
  const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
  for (let i = 0; i < n; i++) { const lat = (Math.random() - 0.5) * 5, up = 0.3 + Math.random() * 2.2, v = 18 + Math.random() * 14; parts.emit(k.x + ch * lat + sh * 2, k.y + up, k.z - sh * lat + ch * 2, -sh * v, 0, -ch * v, 0.3 + Math.random() * 0.2, 0.35, 0.1, 0, BOOST_FX[i % 3], 1); }
}
function handleEvents() {
  for (const e of race.events) {
    const mine = e.k.isPlayer;
    switch (e.t) {
      case 'coin': audio.ping(mine ? null : e.c); parts.burst(18, e.c.x, e.c.y, e.c.z, 6.5, 0.6, 0.5, 6, COIN_FX); parts.burst(6, e.c.x, e.c.y, e.c.z, 2.5, 0.35, 1.3, 0, COIN_GLOW); plusOne(e.c); break;
      case 'boost': if (mine) { audio.boost(); } parts.burst(12, e.k.x, e.k.y + 0.6, e.k.z, 6, 0.4, 0.6, 4, BOOST_FX); streaks(e.k, mine ? 26 : 10); break;
      case 'slip': case 'rocket': // round 3: a slipstream boost, a rocket start: the boost pad's sound and streaks
        if (mine) audio.boost();
        parts.burst(e.t === 'rocket' ? 22 : 12, e.k.x, e.k.y + 0.6, e.k.z, 6, 0.4, 0.6, 4, BOOST_FX); streaks(e.k, mine ? 26 : 8);
        break;
      case 'hop': if (mine) audio.hop(); break;
      case 'land': if (mine) audio.land(); parts.burst(8, e.k.x, e.k.y + 0.15, e.k.z, 3.5, 0.45, 1.0, -1, DUST_FX); break;
      case 'bonk': if (mine) { audio.bonk(); toast('Boing!', 700); } parts.burst(10, e.k.x, e.k.y + 1.2, e.k.z, 6, 0.5, 0.5, 8, BONK_FX); break;
      case 'pickup':
        if (e.b) puVis.pop(e.b);
        if (mine) { // stored in the big button: the bare name, spoken and shown; no other words
          audio.pop();
          toast(POWERUP_NAMES[e.pu] + '!', 1100);
          voice.say('k.pu.' + e.pu);
        }
        break;
      case 'fire': if (mine) audio.powerup(e.pu); break;
      case 'splash': if (mine) audio.splash(); puVis.splash(e.p); break;
      case 'wade': // the shallows: splashes only (a spray from both back wheels)
        for (const sg of [-1, 1]) { const sh = Math.sin(e.k.heading), ch = Math.cos(e.k.heading); parts.burst(mine ? 6 : 3, e.k.x - sh * 1.6 + ch * sg * 1.1, e.k.y + 0.4, e.k.z - ch * 1.6 - sh * sg * 1.1, 5.5, 0.6, 1.15, 7, WADE_FX); }
        break;
      case 'jump': if (mine) audio.hop(); break;
      case 'cp': if (phase === 'racing') { audio.gate(); toast('Checkpoint!', 900); } break; // not after the finish (it showed over the cards)
      case 'fall': if (mine) { audio.whoosh(); toast('Whoosh!', 1000); voice.say('k.fall'); } break;
      case 'respawn': if (mine) camSnap = true; break;
      case 'finish':
        if (mine) {
          phase = 'done'; audio.music(false); audio.fanfare(); burst(220); starBurst(e.k);
          toast(race.order.indexOf(e.k) === 0 ? 'You won!' : 'Finished!', 1600);
          { const place = race.order.indexOf(e.k) + 1;
            voice.say('k.place.' + place);
            ltw.levelDone({ stars: place === 1 ? 3 : place === 2 ? 2 : 1, sticker: 'kart-' + TRACKS[selTrack].id });
            if (place === 1) ltw.levelDone({ sticker: 'kart-win' }); }
          resultsTimer = 1.6;
        }
        break;
      default: break;
    }
  }
  race.events.length = 0;
}

let lastLap = 1;
const fxS = new Float32Array(8); // each kart's going-fast strength this frame (0..1)
// ------------------------------------------------------------ frame --------
const _v = new THREE.Vector3(), _t = new THREE.Vector3(), _ear = new THREE.Vector3();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  pad.poll();
  if (pad.connected && Object.values(pad.now).some((v) => v === true || (typeof v === 'number' && v !== 0))) setHelpMode('pad');
  const dt = checkDt || Math.min(0.05, (now - last) / 1000);
  last = now;
  const clock = checkDt ? (checkClock += checkDt) : now / 1000; // the check replays animations on its own clock too
  quality.tick(now);
  if (ltw.frame(phase === 'intro' || phase === 'countdown' || phase === 'racing')) { renderer.render(scene, camera); return; }

  cloudRoot.rotation.y += dt * 0.004;

  if (phase === 'intro') { // the course flyover: it ends by itself, or any pad button skips it
    introT += dt;
    const b = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt'].find((n) => pad.pressed(n));
    if (b) pad.use(b);
    if (b || introT >= fly.secs) beginCountdown();
    else race.update(dt, null);
  }
  if (phase === 'countdown' && ['a', 'rt', 'rb', 'x', 'y'].some((b) => pad.pressed(b))) rocketPress();
  if (phase === 'countdown') {
    countT -= dt;
    const n = Math.ceil(countT);
    const el = $('count');
    if (n !== lastCount) {
      lastCount = n;
      if (n >= 1) { el.textContent = String(n); audio.beep(false); voice.say('count.' + n); }
      else { el.textContent = 'Go!'; audio.beep(true); voice.say('count.go'); race.go(); phase = 'racing'; syncTouchUI(); setTimeout(() => el.classList.add('hidden'), 800); }
      el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
    }
    if (phase === "countdown") race.update(dt, null);
  }
  if ((phase === 'racing' || phase === 'done') && !testPause) {
    const inp = readInput(dt);
    for (let s = 0; s < simSteps; s++) race.update(dt, inp); // simSteps > 1 only from the test hook (a Trophy race at speed)
    handleEvents();
    const p = race.player;
    if (p.lap !== lastLap && phase === 'racing') {
      if (p.lap > lastLap) { starBurst(p); $('boostbar').classList.remove('full'); void $('boostbar').offsetWidth; $('boostbar').classList.add('full'); toast(p.lap === LAPS ? 'Last lap!' : `Lap ${p.lap}!`, 1200); voice.say(p.lap === LAPS ? 'k.last' : 'k.lap2'); }
      lastLap = p.lap;
    }
    if (phase === 'done' && resultsTimer > 0) { resultsTimer -= dt; if (resultsTimer <= 0) showResults(); }
  } else if (phase === 'countdown') {
    lastLap = 1;
  }
  if (race) {
    if (phase !== 'menu') { updateHud(); if ((Math.floor(now / 50) & 1) === 0) drawMini(); }
    syncKarts(clock, dt);
    // round 3: the going-fast effect follows how far over normal top speed each kart is (speedfx.js)
    const live = phase === 'racing' || phase === 'done';
    for (const k of race.karts) fxS[k.id] = live ? strengthOf(k, race) : 0;
    if (forceFx != null && live) fxS[race.player.id] = forceFx;
    speedLines.update(live ? fxS[race.player.id] : 0, dt);
    streakFx.update(race, fxS);
    updateCoins(clock);
    puVis.update(race, camera, clock);
    for (let i = 0; i < worldInfo.spinMeshes.length; i++) worldInfo.spinMeshes[i].rotation.y = -race.spinners[i].ang;
    updatePads(clock);
    if (worldInfo.update) worldInfo.update(clock); // Cottesloe: sharks behind the net, dolphins leaping
    updateCamera(dt, clock);
    followSun(sun, race.player.x, race.player.falling ? camFocusY : race.player.y, race.player.z);
    parts.setView(canvas.height, camera.fov);
    parts.update(dt);
    audio.ears(camera.position, camera.getWorldDirection(_ear));
    audio.engine(phase === 'racing' || phase === 'done', race.player.speed, race.player.boostT > 0 || race.player.pu === 'zoom' || race.player.barOn);
  }
  drawConfetti(dt);
  sky.follow(camera);
  renderer.render(scene, camera);
}

let trailN = 0;
const jit = (a) => (Math.random() - 0.5) * a;
// Boost trail behind a boosting kart, dust from the back wheels in a hard turn.
function kartFx(k, m, dt) {
  if (k.falling) return;
  const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
  // round 3: a slipstream charging: white wind specks streaming past both sides, more as the charge grows
  if (k.slipOn && k.slipT > 0.15) {
    m.wind = (m.wind || 0) + dt * (k.slipT / TUNING.slipCharge) / (FX.slipEvery * (k.isPlayer ? 1 : 3));
    while (m.wind >= 1) {
      m.wind -= 1;
      const side = Math.random() < 0.5 ? -1 : 1, up = 0.4 + Math.random() * 1.6, v = k.speed * 0.25;
      parts.emit(k.x + sh * 2.6 + ch * side * (1.5 + Math.random() * 0.6), k.y + up, k.z + ch * 2.6 - sh * side * (1.5 + Math.random() * 0.6), sh * v, 0, ch * v, 0.32, 0.22, 0.05, 0, '#ffffff', 0.9);
    }
  }
  if (k.boostT > 0 || k.pu === 'zoom' || k.barOn) {
    m.puff += dt * 70;
    while (m.puff >= 1) {
      m.puff -= 1;
      parts.emit(k.x - sh * 2.3 + jit(0.7), k.y + 0.75 + jit(0.5), k.z - ch * 2.3 + jit(0.7), -sh * k.speed * 0.2 + jit(2), 0.6 + Math.random() * 2, -ch * k.speed * 0.2 + jit(2), 0.3 + Math.random() * 0.25, 0.95, -0.6, 0, TRAIL_FX[trailN++ % TRAIL_FX.length], 0.9);
    }
  } else if (k.open && k.grounded && !k.wade && k.speed > 8) { // round 2: sand puffs from the back wheels on the open beach
    m.puff += dt * (k.isPlayer ? 26 : 12);
    while (m.puff >= 1) {
      m.puff -= 1;
      const side = Math.random() < 0.5 ? -1 : 1;
      parts.emit(k.x - sh * 1.5 + ch * side * 1.1, k.y + 0.25, k.z - ch * 1.5 - sh * side * 1.1, -sh * 2 + jit(1.5), 0.9 + Math.random() * 1.2, -ch * 2 + jit(1.5), 0.55 + Math.random() * 0.25, 0.8, 1.9, -1.0, SAND_FX[trailN++ % 3], 0.6);
    }
  } else if (k.grounded && k.speed > 12 && Math.abs(k.steerVis) > 0.55) {
    m.puff += dt * 30;
    while (m.puff >= 1) {
      m.puff -= 1;
      const side = Math.random() < 0.5 ? -1 : 1;
      parts.emit(k.x - sh * 1.4 + ch * side * 1.1, k.y + 0.25, k.z - ch * 1.4 - sh * side * 1.1, jit(1.2), 0.8 + Math.random(), jit(1.2), 0.45 + Math.random() * 0.2, 0.7, 1.7, -1.2, DUST_FX[trailN++ % 2], 0.5);
    }
  }
}

function syncKarts(clock, dt) {
  for (const k of race.karts) {
    const m = kartMeshes[k.id];
    m.root.position.set(k.x, k.y, k.z);
    const spinA = k.spin > 0 ? (1 - k.spin) * Math.PI * 2 : 0;
    m.root.rotation.y = k.heading + spinA;
    const pitchT = k.grounded ? 0 : -clamp(k.vy * 0.035, -0.4, 0.4);
    m.pitch += (pitchT - m.pitch) * 0.2;
    m.tilt.rotation.x = m.pitch;
    m.tilt.rotation.z = -k.steerVis * 0.22 + (k.hitCD > 0.6 ? Math.sin(clock * 40) * 0.1 : 0);
    m.tilt.position.y = k.grounded && k.speed > 1 ? Math.abs(Math.sin(clock * 22 + k.id)) * 0.06 : 0;
    if (m.cats) m.cats.forEach((c, i) => animateCatRound(c, clock + i * 1.3));
    const fast = k.boostT > 0 || k.pu === 'zoom' || k.barOn;
    m.flame.visible = fast;
    if (fast) m.flame.scale.set(m.flameBase[0], m.flameBase[1], m.flameBase[2] * (1 + Math.random() * 0.8));
    if (m.wheels) {
      m.roll += (k.speed * dt) / (VIS.wheelRadius * VIS.kartScale);
      for (const w of m.wheels) { w.node.rotation.x = m.roll; if (w.front) w.node.rotation.y = -k.steerVis * VIS.steerAngle; }
    }
    if (phase !== 'menu') kartFx(k, m, dt);
  }
}

const _q = new THREE.Quaternion(), _axis = new THREE.Vector3(0, 1, 0), _one = new THREE.Vector3(1, 1, 1), _zero = new THREE.Vector3(0, 0, 0);
const _gs = new THREE.Vector3();
function updateCoins(clock) {
  const cm = worldInfo.coinMesh, gm = worldInfo.glowMesh, V = COIN_VIS;
  if (!worldInfo.coinLast || worldInfo.coinLast.length !== race.coins.length * 3) worldInfo.coinLast = new Float32Array(race.coins.length * 3);
  const L = worldInfo.coinLast;
  for (let i = 0; i < race.coins.length; i++) {
    const c = race.coins[i];
    if (c.got) {
      if (worldInfo.coinHidden[i]) continue;
      worldInfo.coinHidden[i] = 1;
      _m.compose(_v.set(c.x, c.y, c.z), _q.identity(), _zero);
      cm.setMatrixAt(i, _m); gm.setMatrixAt(i, _m);
      continue;
    }
    worldInfo.coinHidden[i] = 0;
    _q.setFromAxisAngle(_axis, clock * V.spin + i * 0.7);
    _m.compose(_v.set(c.x, c.y + Math.sin(clock * V.bobSpeed + i) * V.bob, c.z), _q, _one);
    cm.setMatrixAt(i, _m);
    // the glow on the ground under the coin's home spot (none over a gap); it breathes a little
    if (c.gy == null || c.home == null) _m.compose(_v.set(c.x, c.y, c.z), _q.identity(), _zero);
    else _m.compose(_v.set(c.home.x, c.gy + V.glowY, c.home.z), _q.identity(), _gs.setScalar(0.9 + 0.12 * Math.sin(clock * 4 + i)));
    gm.setMatrixAt(i, _m);
    // a coin flying in (Magnet or the short pull) leaves a golden streak
    const mv = Math.hypot(c.x - L[i * 3], c.y - L[i * 3 + 1], c.z - L[i * 3 + 2]);
    if (mv > 0.2 && mv < 5 && phase !== 'menu') parts.emit(c.x, c.y, c.z, 0, 0.4, 0, 0.35, 0.7, -0.5, 0, COIN_FX[i % 3], 0.95);
    L[i * 3] = c.x; L[i * 3 + 1] = c.y; L[i * 3 + 2] = c.z;
  }
  cm.instanceMatrix.needsUpdate = true; gm.instanceMatrix.needsUpdate = true;
}

// A graph track's camera never goes inside the seawall, the terrace or under a deck's slab: the boom pulls in
// towards the kart while its end is inside a solid block, and it stays under a tunnel roof or a deck.
const CAM_GRAPH = { roofGap: 0.9, minUp: 1.2, steps: 9 };
const _k = new THREE.Vector3(), _w = new THREE.Vector3();
let camClamps = 0;
function graphCamera(p, v) {
  _k.set(p.x, camFocusY + 1.6, p.z);
  for (let s = 0; s <= CAM_GRAPH.steps; s++) {
    _w.lerpVectors(v, _k, s / CAM_GRAPH.steps);
    if (!solidAt(track, _w.x, _w.z, _w.y)) break;
  }
  if (_w.distanceToSquared(v) > 1e-6) camClamps++;
  v.copy(_w);
  for (const [x, z] of [[v.x, v.z], [(v.x + p.x) / 2, (v.z + p.z) / 2]]) {
    const c = roofOver(track, x, z, p.y);
    if (c !== null && v.y > c - CAM_GRAPH.roofGap) { v.y = Math.max(p.y + CAM_GRAPH.minUp, c - CAM_GRAPH.roofGap); camClamps++; }
  }
}

let focusId = null; // test hook only (?test=1): orbit this kart in the menu, for close-up screenshots
let testCam = null, testPause = false; // test hook only (?test=1): a fixed camera for overview shots, a frozen race
function updateCamera(dt, clock) {
  const p = race.player;
  if (testCam) { camera.position.set(...testCam.pos); camera.lookAt(_t.set(...testCam.look)); if (testCam.fov) { camera.fov = testCam.fov; camera.updateProjectionMatrix(); } return; }
  if (phase === 'menu') {
    const a = clock * 0.35, f = focusId == null ? p : race.karts[focusId], r = focusId == null ? 12 : 8;
    _t.set(f.x, f.y + 1.5, f.z);
    camera.position.set(f.x + Math.sin(a) * r, f.y + (focusId == null ? 5 : 3.2), f.z + Math.cos(a) * r);
    camera.lookAt(_t);
    camera.fov = 55; camera.updateProjectionMatrix();
    camH = p.heading; camSnap = true;
    return;
  }
  if (phase === 'intro' && fly) { // round 3: the course flyover (flyover.js)
    fly.at(introT, camera.position, _t);
    camera.lookAt(_t);
    const f0 = camera.aspect < 1 ? 74 : 62;
    if (camera.fov !== f0) { camera.fov = f0; camera.updateProjectionMatrix(); }
    camH = p.heading; camSnap = true;
    return;
  }
  const portrait = camera.aspect < 1;
  if (camSnap) {
    camH = p.heading; camFocusY = p.y;
    camSnap = false;
    _v.set(p.x - Math.sin(camH) * 10, p.y + 5.5, p.z - Math.cos(camH) * 10);
    camPos.copy(_v);
  }
  const hs = 1 - Math.exp(-4.5 * dt);
  camH += wrapA(p.heading - camH) * hs;
  if (!p.falling) camFocusY += (p.y - camFocusY) * (1 - Math.exp(-7 * dt));
  const back = portrait ? 12 : 9.5, up = portrait ? 6.6 : 5.2;
  const fx = Math.sin(camH), fz = Math.cos(camH);
  const fx2 = p.falling ? 0 : 1;
  _v.set(p.x - fx * back, camFocusY + up, p.z - fz * back);
  if (p.falling) _v.y = camPos.y; // hold the camera while you whoosh
  if (track.graph) graphCamera(p, _v);
  camPos.lerp(_v, 1 - Math.exp(-9 * dt));
  if (track.graph) graphCamera(p, camPos);
  camera.position.copy(camPos);
  _t.set(p.x + fx * 5 * fx2, camFocusY + 1.4, p.z + fz * 5 * fx2);
  camera.lookAt(_t);
  // round 3: the view widens with the going-fast strength (speed lines), easing in and back out
  const fov = (portrait ? 74 : 62) + Math.min(p.speed, TUNING.topSpeed * race.speedMul) * 0.3 / race.speedMul + speedLines.strength * FX.fovBoost;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
}

// ------------------------------------------------------------ boot ----------
loadTrack(selTrack);
syncTouchUI();
voice.say('k.colour');
requestAnimationFrame(frame);
// Models load once, after the first frame; refreshVisuals swaps them in.
loadAssets().then((a) => { for (const s of Object.values(a.scenery)) if (s) greenLeaves(s); assets = a; refreshVisuals(); });

// Test hook: only with ?test=1 (bot runners in tests/kart.mjs).
if (new URLSearchParams(location.search).has('test')) window.__kart = { get race() { return race; }, get phase() { return phase; }, TRACKS, get modelsReady() { return !!assets; }, set focus(i) { focusId = i; }, get puVis() { return puVis; }, grant(name, who) { race.store(who == null ? race.player : race.karts[who], name); }, get drivers() { return race.karts.map((k) => ({ name: k.name, critter: (kartMeshes[k.id].cats?.[0]?.userData.critter) || null })); }, get draw() { return { geometries: renderer.info.memory.geometries, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, quality: quality.level }; },
  // Cottesloe shots (tests/kart-cottesloe-shots.mjs): pick a track, place a kart, fix or free the camera, freeze the race
  get track() { return track; }, get camera() { return camera; }, get world() { return world; }, get scene() { return scene; }, get camClamps() { return camClamps; },
  get camInside() { return !!(track.graph && solidAt(track, camera.position.x, camera.position.z, camera.position.y)); },
  get camRoof() { if (!track.graph) return null; const c = roofOver(track, camera.position.x, camera.position.z, race.player.y); return c === null ? null : c - camera.position.y; },
  pickTrack(i) { tracksEl.children[i].click(); },
  cam(pos, look, fov) { testCam = pos ? { pos, look, fov } : null; cloudRoot.visible = !(pos && pos[1] > 200); }, // no clouds in a view from high above
  pause(v) { testPause = v; },
  // round 3 (tests/kart.mjs): the flyover, the Trophy race at speed with a bot driving the player, forced speed lines
  get intro() { return fly ? { t: introT, secs: fly.secs, cuts: fly.cuts, cut: fly.cutAt(introT) } : null; },
  get cup() { return cup && { round: cup.round, tracks: cup.tracks.length, totals: { ...cup.totals } }; },
  get speedName() { return SPEEDS[selSpeed]; },
  get fx() { return { lines: speedLines.strength, fov: camera.fov, player: fxS[race.player.id] }; },
  skipIntro() { if (phase === 'intro') beginCountdown(); },
  auto(v) { testAuto = !!v; if (race) race.player.auto = testAuto; },
  steps(n) { simSteps = Math.max(1, n | 0); },
  forceFx(v) { forceFx = v; },
  place(k, r, i, lat = 0, speed = 0) { const K = race.karts[k], G = track.G, R = G.ribbons[r]; K.x = R.cx[i] + R.rx[i] * lat; K.z = R.cz[i] + R.rz[i] * lat; K.y = R.h[i]; K.heading = Math.atan2(R.tx[i], R.tz[i]); K.r = r; K.idx = i; K.pf = R.p[i]; K.grounded = true; K.vy = 0; K.speed = speed; K.lastRoad = null; if (K.isPlayer) camSnap = true; } };

// Laptop check: only with ?check=1, a second gated flag beside ?test=1 (laptop-check.js: a self-running benchmark
// for a parent; tests/laptop-check.mjs). No screen links to it. It switches the scenery bake and the shadows, holds
// the quality guard still, and replays the same stretch of a race with a fixed step.
if (CHECK) import('./laptop-check.js').then((m) => m.mount({
  TRACKS, renderer,
  get ready() { return !!assets && !!race; },
  get speed() { return SPEEDS[selSpeed]; },
  hold(v) { quality.hold = v; },
  variant(bakeMode, shadows) {
    setShadows(renderer, sun, shadows);
    if (bakeMode !== sceneryBake) { sceneryBake = bakeMode; buildWorld(track); }
  },
  track(idx) { if (idx !== selTrack) { pickTrackUI(idx); loadTrack(idx); } },
  // Start the race from the grid with seeded randomness, run pre steps unrendered, then step by dt.
  race(pre, dt, seed) {
    for (const id of ['start', 'results', 'standings', 'trophy', 'intro', 'count']) $(id).classList.add('hidden');
    $('hud').classList.remove('hidden');
    cup = null; fly = null; testPause = false; testCam = null;
    // a new race each time: reset() carried some state from the sample before, and draw calls drifted 5% between runs
    setupRace(); race.rng = rng(seed); parts.clear(); confetti.length = 0; worldInfo.coinHidden.fill(0);
    race.player.auto = true; race.go(); phase = 'racing'; lastLap = 1;
    for (let i = 0; i < pre; i++) race.update(dt, null);
    handleEvents();
    checkDt = dt; checkClock = 100; camSnap = true; syncTouchUI();
  },
  stop() { checkDt = 0; showMenu(); },
}));
