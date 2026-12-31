// kart3d: Sky Islands drawn (docs/kart3d/PROJECT-PLAN.md, "Sky Islands", "L1a and L1b in detail" and "L2 in detail"). Plain:
// the four islands from their blobs (layout A's area colours, one top and one side mesh per island), the road, kerbs and
// KayKit barriers on the safe way, bridge decks with thickness, chevrons before each gap, the finish gantry and flags on the
// start straight, the pickup rows, the causeways raised on their own sides with no walls, and the cloud puff that catches
// a kart that falls. One road mesh for the whole graph, cut at the fork mouths (strips.js graphRoad), with a hole at each
// gap. No trees, no scenery (L5).
// The page picks this module by track.draw and calls loadModels, then draw (block-loop.js exports the same two names).
import * as THREE from '../../vendor/three.module.js';
import { loadModels } from './loader.js';
import { graphRoad, graphKerb, graphSkirt, graphDeck, lipStrip, walledAt, railAt, roadStrip } from './strips.js';
import { blobOutline } from './sky.js';
import { canvasTexture, placeInstances } from './look-apply.js';
import { pointOn } from './graph.js';

export const DRAW = {
  maxBlocks: 600,
  kerb: { width: 1.2, height: 0.5, repeat: 4 },
  barrierEvery: 8, barrierOut: 2.2, tallEvery: 6,
  startLine: { half: 1.5, repeat: 3, lift: 0.05 },
  gantryHigh: 2.2, gantryDeep: 1.4, /* over the chase camera, as block-loop.js */ flags: 16, flagEvery: 9, flagOut: 4.5,
  pickup: { lift: 1.3, scale: 1.6, spin: 2 },
  island: { topDrop: 0.02, taper: 0.55, depth: 12, points: 48 }, // the skirt narrows to this share as it falls, `depth` metres
  // layout A's area colours (docs/kart3d/sky-islands/layouts.js AREA), top and side
  area: { meadow: ['#8fd16a', '#5f8f45'], rocks: ['#d9c29a', '#9c8460'], blocks: ['#ffd54f', '#e0702f'], clouds: ['#f6f3ff', '#aaa2dd'] },
  causeway: '#9a7b52', deck: '#8d8a99', deckGlow: '#5a5870', // L2: the deck's underside gets no sun; the glow keeps it slate, not navy
  chevron: ['#ffd23f', '#222222'],
  // L2 (the height has to read while driving): the plain pale plane read as a snowfield, so it is now sky blue with soft white
  // clouds (a tiling canvas, `tile` metres a repeat), and a haze in the horizon's colour fades its far edge out. L5 paints it.
  sea: { y: -45, size: 4000, sky: '#86b6ea', cloud: '#ffffff', tile: 220, blobs: 26, seed: 7 },
  haze: { colour: '#b3b7cb', near: 450, far: 1800 },
  puff: { balls: 6, radius: 1.5, spread: 1.7, pool: 4, colour: '#ffffff', pop: 0.25 }, // seconds the puff takes to swell
};
const KP = 'kaykit-platformer/';
const FILES = {
  barrierRed: KP + 'barrier_4x1x1_red.gltf', barrierYellow: KP + 'barrier_4x1x1_yellow.gltf', barrierTall: KP + 'barrier_4x1x2_yellow.gltf',
  finish: KP + 'signage_finish_wide.gltf', flagRed: KP + 'flag_A_red.gltf', flagBlue: KP + 'flag_A_blue.gltf', diamond: KP + 'diamond_blue.gltf',
};
const NOT_BLOCKS = ['diamond'];
export const loadSkyModels = () => loadModels(FILES);
export { loadSkyModels as loadModels };

function geometry(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2));
  g.setIndex(a.index); g.computeVertexNormals();
  return g;
}
const kerbTexture = () => canvasTexture(8, 64, (c) => { c.fillStyle = '#e63946'; c.fillRect(0, 0, 8, 32); c.fillStyle = '#f8f8f4'; c.fillRect(0, 32, 8, 32); });
const chevronTexture = () => canvasTexture(64, 32, (c) => { c.fillStyle = DRAW.chevron[1]; c.fillRect(0, 0, 64, 32); c.fillStyle = DRAW.chevron[0]; for (const x of [0, 32]) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 16, 4); c.lineTo(x + 32, 32); c.lineTo(x + 22, 32); c.lineTo(x + 16, 20); c.lineTo(x + 10, 32); c.fill(); } });
// Soft white clouds on sky blue, seeded, each blob drawn at its wrapped neighbours too so the tile repeats without a seam.
const seaTexture = (S) => canvasTexture(256, 256, (c) => {
  let r = S.seed; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  c.fillStyle = S.sky; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < S.blobs; i++) {
    const x = R() * 256, y = R() * 256, rad = 14 + R() * 30;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
      g.addColorStop(0, S.cloud); g.addColorStop(0.55, S.cloud + 'cc'); g.addColorStop(1, S.cloud + '00');
      c.fillStyle = g; c.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
    }
  }
});
const checkTexture = () => canvasTexture(64, 16, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 8, j * 8, 8, 8); } });

// An island: for each of its blobs (ellipses, race metres) a flat top (a fan, a hair under the road, facing up) and a skirt
// that narrows as it falls to a point-ish underside, merged into one top and one side array. Overlapping blob tops are one
// colour in one plane, so their overlap cannot show.
function islandArrays(isl, D) {
  const I = D.island, top = isl.h - I.topDrop, tp = [], ti = [], sp = [], si = [];
  for (const blob of isl.blobs) {
    const O = blobOutline(blob, I.points), n = O.length, [cx, cz] = blob;
    let b = tp.length / 3;
    tp.push(cx, top, cz); for (const [x, z] of O) tp.push(x, top, z);
    for (let i = 0; i < n; i++) ti.push(b, b + 1 + ((i + 1) % n), b + 1 + i);
    b = sp.length / 3;
    for (const [x, z] of O) sp.push(x, top, z);
    for (const [x, z] of O) sp.push(cx + (x - cx) * I.taper, top - I.depth, cz + (z - cz) * I.taper);
    sp.push(cx, top - I.depth - 4, cz);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; si.push(b + i, b + j, b + n + i, b + j, b + n + j, b + n + i, b + n + i, b + n + j, b + 2 * n); }
  }
  const geo = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return { tg: geo(tp, ti), sg: geo(sp, si) };
}

// look: createLook's look; scene: the three.js scene; track: buildSky(); M: the loaded models.
export function drawSky(look, scene, track, M) {
  const G = track.graph, D = DRAW;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const mesh = (geo, mat, { shadow = true, cast = false } = {}) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = shadow; m.castShadow = cast; scene.add(look.swap(m)); return m; };

  // the road (its material follows the look): one mesh, the branch cut against the main road at the fork mouth
  const road = new THREE.Mesh(geometry(graphRoad(G)));
  look.setRoad(road); scene.add(road);
  // an open road has a painted line at its start and another at its finish; a loop's one line is both
  const open = !G.main.closed, startAt = open ? track.startAt ?? 0 : 0, finishAt = open ? track.finishAt ?? G.length : 0;
  for (const d of open ? [startAt, finishAt] : [0]) mesh(geometry(roadStrip(track, { from: d - D.startLine.half, to: d + D.startLine.half, lift: D.startLine.lift, repeat: D.startLine.repeat })), std({ map: checkTexture(), roughness: 0.7 }));
  const kerb = (o) => mesh(geometry(graphKerb(G, { ...D.kerb, ...o })), std({ map: kerbTexture(), roughness: 0.5, side: THREE.DoubleSide }), { cast: true });
  kerb();
  const rails = track.helpRails ? [kerb({ at: railAt })] : []; // along the open edges, for a race with a player on Help: game.js shows and hides it
  mesh(geometry(graphSkirt(G)), std({ color: D.causeway, roughness: 0.9, side: THREE.DoubleSide }), { cast: true });
  mesh(geometry(graphDeck(G)), std({ color: D.deck, emissive: D.deckGlow, roughness: 0.9, side: THREE.DoubleSide }), { cast: true });
  mesh(geometry(lipStrip(G)), std({ map: chevronTexture(), roughness: 0.6 }));

  // the islands and the sea of clouds under them
  for (const isl of track.islands) {
    const { tg, sg } = islandArrays(isl, D), [top, sideColour] = D.area[isl.area];
    mesh(tg, std({ color: top, roughness: 1 }));
    mesh(sg, std({ color: sideColour, roughness: 1, side: THREE.DoubleSide }), { shadow: false });
  }
  const seaMap = seaTexture(D.sea); seaMap.repeat.setScalar(D.sea.size / D.sea.tile);
  const sea = mesh(new THREE.PlaneGeometry(D.sea.size, D.sea.size).rotateX(-Math.PI / 2), std({ map: seaMap, roughness: 1 }), { shadow: false });
  sea.position.set(0, D.sea.y, 0);
  scene.fog = new THREE.Fog(D.haze.colour, D.haze.near, D.haze.far);

  // the placements: barriers along every walled edge, flags down the start straight, the gantry over the line, the pickup row
  const out = {}, add = (name, p, yaw, s = 1) => (out[name] || (out[name] = [])).push({ p, yaw, ...(typeof s === 'number' ? { s } : s) });
  const at = (R, d, lat, up = 0) => { const q = pointOn(R, d, lat); return { p: new THREE.Vector3(q.x, q.s.y + up, q.z), h: q.h }; };
  const size = (n) => new THREE.Box3().setFromObject(M[n]).getSize(new THREE.Vector3());
  for (const R of G.ribbons) for (const k of [-1, 1]) {
    for (let d = 0; d < R.length; d += D.barrierEvery) {
      const i = Math.min(R.samples.length - 1, Math.round(d / R.step));
      if (!walledAt(G, R.id, i, k)) continue;
      const n = Math.round(d / D.barrierEvery), a = at(R, d, k * (R.samples[i].hw + D.barrierOut));
      add(n % D.tallEvery === 0 ? 'barrierTall' : (n + (k > 0)) % 2 ? 'barrierRed' : 'barrierYellow', a.p, a.h + Math.PI / 2);
    }
  }
  const R0 = G.ribbons[0], hw = R0.samples[0].hw, span = (name) => (2 * hw + 4) / size(name).x;
  { const a = at(R0, finishAt, 0); add('finish', a.p, a.h, { sx: span('finish'), sy: D.gantryHigh, sz: D.gantryDeep }); }
  for (let i = 0; i < D.flags; i++) { const k = i % 2 ? 1 : -1, a = at(R0, startAt - D.flagEvery * (D.flags / 4) + Math.floor(i / 2) * D.flagEvery, k * (hw + D.flagOut)); add(i % 2 ? 'flagRed' : 'flagBlue', a.p, a.h, 1.5); }
  for (const row of track.pickups) for (const q of row) add('diamond', new THREE.Vector3(q.x, q.y + D.pickup.lift, q.z), 0, D.pickup.scale);
  const sets = Object.fromEntries(Object.entries(out).map(([n, pl]) => [n, look.instanced(M[n], pl, { block: !NOT_BLOCKS.includes(n), glow: n === 'diamond', matt: n === 'finish' })]));
  const blocks = Object.entries(sets).filter(([n]) => !NOT_BLOCKS.includes(n)).reduce((a, [, s]) => a + s.count, 0);
  if (blocks > D.maxBlocks) throw new Error(`Sky Islands has ${blocks} blocks, over ${D.maxBlocks}`);

  // the cloud puffs: a pool, one per kart; each is placed over a kart held in the catch
  const P = D.puff, balls = new THREE.SphereGeometry(P.radius, 10, 8);
  const puffGeo = (() => {
    const parts = [];
    for (let i = 0; i < P.balls; i++) { const a = (i / P.balls) * Math.PI * 2, r = i ? P.spread : 0; parts.push(balls.clone().translate(Math.sin(a) * r, i % 2 ? 0.5 : -0.2, Math.cos(a) * r)); }
    const pos = [], idx = [];
    for (const g of parts) { const b = pos.length / 3; pos.push(...g.attributes.position.array); for (const i of g.index.array) idx.push(b + i); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const puffs = Array.from({ length: P.pool }, () => { const m = new THREE.Mesh(puffGeo, std({ color: P.colour, roughness: 1 })); m.visible = false; scene.add(look.swap(m)); return m; });

  return {
    blocks, pickups: sets.diamond.count, rails,
    // t: the clock; pickups: the sim's; karts: the sim's (a caught one gets a puff, swelling over its first moments)
    tick(t, pickups = [], karts = []) {
      sets.diamond.places.forEach((pl, n) => { pl.yaw = t * D.pickup.spin; pl.s = pickups[n] && pickups[n].away > 0 ? 1e-4 : D.pickup.scale; });
      for (const im of sets.diamond.meshes) placeInstances(im, sets.diamond.places);
      const held = karts.filter((k) => k.caught);
      puffs.forEach((m, n) => {
        const k = held[n];
        m.visible = !!k;
        if (!k) return;
        const age = Math.max(0, k.fall.t - (k.fall.caughtAt || 0)), grow = Math.min(1, 0.4 + age / P.pop);
        m.position.set(k.x, k.y - 0.3, k.z); m.scale.setScalar(grow); m.rotation.y = t * 0.5;
      });
    },
    shown: (pickups) => pickups.filter((p) => !(p.away > 0)).length,
    get puffs() { return puffs.filter((m) => m.visible).length; },
  };
}
export { drawSky as draw };
