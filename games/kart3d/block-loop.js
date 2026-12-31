// kart3d: Block Loop drawn (docs/kart3d/PROJECT-PLAN.md, "The track" and "Assets"). The road, the ramp and the kerb come
// from track.js through strips.js, so what is drawn is what the sim drives on. KayKit barriers and railings are spaced
// along the kerb, arches over the S-bend, the finish gantry over the line; trees, cones, flags and block islands
// beside the road. Every KayKit piece is a block, and the blocks stay at or under K0's 600.
import * as THREE from '../../vendor/three.module.js';
import { loadModels } from './loader.js';
import { pointAt } from './track.js';
import { roadStrip, kerbStrip } from './strips.js';
import { canvasTexture, placeInstances, LOOK } from './look-apply.js';
import { seeded } from './sim.js';

export const DRAW = {
  maxBlocks: 600,
  kerb: { width: 1.2, height: 0.5, repeat: 4 },
  barrierEvery: 8, barrierOut: 2.2, tallEvery: 6, // metres between barriers along each edge, centre outside the road
  railingOut: 1.4, signOut: 5, signAhead: [70, 50, 30], signTurn: 60,
  archOver: 4,                                     // arches and the gantry span the road and this much more
  gantryHigh: 2.2, gantryDeep: 1.4,                // the gantry's banner hangs 3.5 x gantryHigh over the road: higher than the
                                                   // chase camera rides (camera.js, 7 m), so it never hides the kart
  ramp: { inset: 1.2, lift: 0.05, repeat: 4 },     // the ramp's painted chevrons
  startLine: { half: 1.5, repeat: 3 },
  cones: 18, flags: 20, flagEvery: 9, platforms: 40, trees: 40, clear: 8, spread: 60,
  pickup: { lift: 1.3, scale: 1.6, spin: 2 },
  ground: 2400, seed: 11,
};
const KP = 'kaykit-platformer/', KF = 'kaykit-forest/';
const FILES = {
  barrierRed: KP + 'barrier_4x1x1_red.gltf', barrierYellow: KP + 'barrier_4x1x1_yellow.gltf', barrierTall: KP + 'barrier_4x1x2_yellow.gltf',
  railing: KP + 'railing_straight_padded_blue.gltf', railingCorner: KP + 'railing_corner_padded_blue.gltf',
  archBlue: KP + 'arch_wide_blue.gltf', archRed: KP + 'arch_wide_red.gltf', archYellow: KP + 'arch_wide_yellow.gltf',
  finish: KP + 'signage_finish_wide.gltf', arrowLeft: KP + 'signage_arrows_left.gltf', arrowRight: KP + 'signage_arrows_right.gltf',
  cone: KP + 'cone.gltf', flagRed: KP + 'flag_A_red.gltf', flagBlue: KP + 'flag_A_blue.gltf', platform: KP + 'platform_4x4x1_green.gltf',
  tree1: KF + 'Tree_1_A_Color1.gltf', tree2: KF + 'Tree_2_A_Color1.gltf', bush: KF + 'Bush_1_A_Color1.gltf',
  diamond: KP + 'diamond_blue.gltf',
};
const NOT_BLOCKS = ['tree1', 'tree2', 'bush', 'diamond'];
export const loadBlockLoopModels = () => loadModels(FILES);
export { loadBlockLoopModels as loadModels }; // the page picks a scene module by track.draw and calls these two names (L1b)

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function geometry(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2));
  g.setIndex(a.index); g.computeVertexNormals();
  return g;
}
const kerbTexture = () => canvasTexture(8, 64, (c) => { c.fillStyle = '#e63946'; c.fillRect(0, 0, 8, 32); c.fillStyle = '#f8f8f4'; c.fillRect(0, 32, 8, 32); });
const chevronTexture = () => canvasTexture(128, 64, (c) => {
  c.fillStyle = '#3a86ff'; c.fillRect(0, 0, 128, 64);
  c.strokeStyle = '#ffd23f'; c.lineWidth = 12;
  c.beginPath(); c.moveTo(8, 52); c.lineTo(64, 8); c.lineTo(120, 52); c.stroke(); // points up the ramp (canvas top is ahead)
});
const checkTexture = () => canvasTexture(64, 16, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 8, j * 8, 8, 8); } });

// look: createLook's look; scene: the three.js scene; track: buildBlockLoop(); M: the loaded models.
export function drawBlockLoop(look, scene, track, M) {
  const rb = track.ribbons[0], L = track.length, hw = rb.samples[0].hw, R = seeded(DRAW.seed);
  const mesh = (arrays, mat) => { const m = new THREE.Mesh(geometry(arrays), mat); m.receiveShadow = true; scene.add(look.swap(m)); return m; };

  // the road (its material follows the look), the ramp's chevrons, the start line, the kerb, the ground
  const road = new THREE.Mesh(geometry(roadStrip(track)));
  look.setRoad(road); scene.add(road);
  const [r0, r1] = track.pieces.ramp, Rm = DRAW.ramp, S = DRAW.startLine;
  mesh(roadStrip(track, { from: r0, to: r1, lift: Rm.lift, repeat: Rm.repeat, inset: Rm.inset }), new THREE.MeshStandardMaterial({ map: chevronTexture(), roughness: 0.6 }));
  mesh(roadStrip(track, { from: -S.half, to: S.half, lift: Rm.lift, repeat: S.repeat }), new THREE.MeshStandardMaterial({ map: checkTexture(), roughness: 0.7 }));
  const kerb = mesh(kerbStrip(track, DRAW.kerb), new THREE.MeshStandardMaterial({ map: kerbTexture(), roughness: 0.5, side: THREE.DoubleSide }));
  kerb.castShadow = true;
  const xs = rb.samples.map((s) => s.x), zs = rb.samples.map((s) => s.z);
  const mid = new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(DRAW.ground, DRAW.ground).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: LOOK.ground, roughness: 1 }));
  ground.position.copy(mid); ground.receiveShadow = true; scene.add(look.swap(ground));

  // the placements: { name: [{ p, yaw, s | sx sy sz }] }
  const out = {}, add = (name, p, yaw, s = 1) => (out[name] || (out[name] = [])).push({ p, yaw, ...(typeof s === 'number' ? { s } : s) });
  const at = (d, lat, up = 0) => { const q = pointAt(rb, d, lat); return { p: new THREE.Vector3(q.x, q.s.y + up, q.z), h: q.h }; };
  const turnAt = (d, ahead) => wrap(pointAt(rb, d + ahead).h - pointAt(rb, d).h); // > 0: the road bends left
  const size = (n) => new THREE.Box3().setFromObject(M[n]).getSize(new THREE.Vector3());
  const [h0, h1] = track.pieces.hairpin, out1 = Math.sign(turnAt(h0, h1 - h0)); // the hairpin's outside: + is right
  const inHairpin = (d) => d > h0 && d < h1;
  // barriers both sides, except where the railings run on the hairpin's outside
  for (let d = 0; d < L; d += DRAW.barrierEvery) for (const k of [-1, 1]) {
    if (k === out1 && inHairpin(d)) continue;
    const n = Math.round(d / DRAW.barrierEvery), a = at(d, k * (hw + DRAW.barrierOut));
    add(n % DRAW.tallEvery === 0 ? 'barrierTall' : (n + (k > 0)) % 2 ? 'barrierRed' : 'barrierYellow', a.p, a.h + Math.PI / 2);
  }
  // padded railings round the hairpin's outside, end to end, a corner at each end; the pad faces the road
  const rl = size('railing').x;
  for (let d = h0; d < h1; d += rl) { const a = at(d, out1 * (hw + DRAW.railingOut)); add('railing', a.p, a.h + out1 * Math.PI / 2); }
  for (const d of [h0 - rl, h1]) { const a = at(d, out1 * (hw + DRAW.railingOut)); add('railingCorner', a.p, a.h + out1 * Math.PI / 2); }
  // the arches over the S-bend and the gantry over the line, scaled to span the road
  const span = (name) => (2 * hw + DRAW.archOver) / size(name).x;
  track.arches.forEach((d, i) => { const n = ['archBlue', 'archRed', 'archYellow'][i % 3], a = at(d, 0); add(n, a.p, a.h, span(n)); });
  { const a = at(0, 0); add('finish', a.p, a.h, { sx: span('finish'), sy: DRAW.gantryHigh, sz: DRAW.gantryDeep }); }
  // turn signs before the hairpin and the sweep, on the outside, facing the karts coming
  for (const [start, len] of [[h0, h1 - h0], [track.pieces.sweep[0], DRAW.signTurn]]) {
    const turn = turnAt(start, len), k = Math.sign(turn);
    for (const ahead of DRAW.signAhead) { const a = at(start - ahead, k * (hw + DRAW.signOut)); add(turn > 0 ? 'arrowLeft' : 'arrowRight', a.p, a.h + Math.PI, 1.6); }
  }
  // cones inside the hairpin, flags down the start straight, block islands beside the road
  for (let i = 0; i < DRAW.cones; i++) { const a = at(h0 + ((i + 0.5) / DRAW.cones) * (h1 - h0), -out1 * (hw + 3 + (i % 3) * 1.5)); add('cone', a.p, 0, 2.5); }
  for (let i = 0; i < DRAW.flags; i++) { const k = i % 2 ? 1 : -1, a = at(-DRAW.flagEvery * (DRAW.flags / 4) + Math.floor(i / 2) * DRAW.flagEvery, k * (hw + 4.5)); add(i % 2 ? 'flagRed' : 'flagBlue', a.p, a.h, 1.5); }
  const clearOf = (p, m) => rb.samples.every((s) => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 > (hw + m) ** 2);
  const scatter = (count, place) => { let n = 0, tries = 0; while (n < count && tries++ < count * 50) { const a = at(R() * L, (R() < 0.5 ? -1 : 1) * (hw + DRAW.clear + 4 + R() * DRAW.spread)); if (clearOf(a.p, DRAW.clear)) { place(a.p, n); n++; } } };
  scatter(DRAW.platforms, (p, n) => { if (n % 4 === 3) p.y = size('platform').y * 1.5; add('platform', p, Math.floor(R() * 4) * Math.PI / 2, 1.5); });
  scatter(DRAW.trees, (p, n) => add(['tree1', 'tree2', 'bush'][n % 3], p, R() * 6.3, n % 3 === 2 ? 14 + R() * 6 : 2.2 + R() * 1.2));
  // the pickups: two rows of four, spinning, in the sim's order (race.pickups); a taken one is gone until it is back
  for (const row of track.pickups) for (const q of row) add('diamond', new THREE.Vector3(q.x, q.y + DRAW.pickup.lift, q.z), 0, DRAW.pickup.scale);

  const sets = Object.fromEntries(Object.entries(out).map(([n, pl]) => [n, look.instanced(M[n], pl, { block: !NOT_BLOCKS.includes(n), glow: n === 'diamond', matt: n === 'finish' })]));
  const blocks = Object.entries(sets).filter(([n]) => !NOT_BLOCKS.includes(n)).reduce((a, [, s]) => a + s.count, 0);
  if (blocks > DRAW.maxBlocks) throw new Error(`Block Loop has ${blocks} blocks, over ${DRAW.maxBlocks}`);
  return {
    blocks, pickups: sets.diamond.count,
    tick(t, pickups = []) {
      sets.diamond.places.forEach((pl, n) => { pl.yaw = t * DRAW.pickup.spin; pl.s = pickups[n] && pickups[n].away > 0 ? 1e-4 : DRAW.pickup.scale; });
      for (const im of sets.diamond.meshes) placeInstances(im, sets.diamond.places);
    },
    shown: (pickups) => pickups.filter((p) => !(p.away > 0)).length,
  };
}
export { drawBlockLoop as draw };
