// Block Kart - draws a graph track with open ground (Cottesloe). game.js calls buildGraphWorld for a track
// with T.graph; everything here is merged into a handful of meshes (one road mesh per level, one for the
// sand, one for the static scenery) so the frame rate holds.
import * as THREE from '../../vendor/three.module.js';
import { Merge } from '../../shared/places/merge.js';
import * as cot from '../../shared/places/cottesloe.js';
import { query } from './graph.js';
import { inPoly, inArea, coastX } from './graph-race.js';
import { COT, UP, LANDMARKS } from './cottesloe-track.js';
import { buildCoinMeshes } from './coins.js';
import { addFinishArch } from './finish.js';
import { padMesh } from './pads.js';

const P = cot.spec.palette;
export const WORLD_VIS = {
  branchDrop: 0.04,     // branch road surfaces sit this much lower, so a fork mouth never flickers
  curbH: 1.1, curbW: 0.8,
  slab: 1.6,            // deck thickness under a road 6.5 m+ up
  paintY: 0.035, dashEvery: 3, dashLen: 1.6, dashW: 0.5, chevronEvery: 12,
  guideColour: { road: '#ffffff', shore: '#ffffff', tunnel: '#ff9f1c', jetty: '#ffd21f', jump: '#ffd21f', lawn: '#ffffff' },
  floatEvery: 3.2,
  lampEvery: 14,
  seaY: -0.6,
  // round 2 (the sand was too open in places, with no edges or clear direction): the open sand stays drivable, the route is
  // made obvious with a packed-sand road strip, marker flags, big ground arrows and dune grass at the edges
  strip: { mainHW: 9, sideShare: 0.55, y: 0.02, sideY: 0.012 },
  markers: { every: 10, inset: 0.6, height: 2.6, flag: [1.4, 0.9] },   // every 10 samples = about 20 m, both edges of the main line
  arrows: { turn: 0.32, look: 16, gap: 22, size: 4.2, count: 3, step: 3.4, forkBack: 14, forkLook: 12 },
  dune: { every: 2.6, out: 1.6 },
};

const vmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); // double-sided: merged quads face either way
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const shallowMat = new THREE.MeshLambertMaterial({ color: P.shallows, transparent: true, opacity: 0.82, depthWrite: false });
const seaMat = new THREE.MeshLambertMaterial({ color: P.sea });
const lifeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
for (const m of [vmat, glowMat, shallowMat, seaMat, lifeMat]) m.userData.shared = true;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A flat polygon (with holes) at height y, as a mesh of one colour (vertex coloured, so it can share vmat).
function flatPoly(outer, holes, y, color) {
  const pts = outer.map(([x, z]) => new THREE.Vector2(x, z)), hs = holes.map((h) => h.map(([x, z]) => new THREE.Vector2(x, z)));
  const tris = THREE.ShapeUtils.triangulateShape(pts, hs);
  const all = [...pts, ...hs.flat()], m = new Merge(THREE);
  for (const [a, b, c] of tris) {
    const A = [all[a].x, y, all[a].y], B = [all[b].x, y, all[b].y], C = [all[c].x, y, all[c].y];
    // always face up
    const up = (B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0]) < 0;
    if (up) m.tri(A, B, C, color); else m.tri(A, C, B, color);
  }
  return m;
}

export function buildGraphWorld(T) {
  const G = T.G, g = new THREE.Group(), R0 = rng(31);
  const own = [];   // geometries to free with the world
  const add = (mesh) => { g.add(mesh); own.push(mesh.geometry); return mesh; };

  // ---- sea, land, beach --------------------------------------------------------------------------
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), seaMat);
  sea.position.set(0, WORLD_VIS.seaY, 300); sea.receiveShadow = true; add(sea);
  const coast = T.coast, cN = [coast[0][0], -900], cS = [coast[coast.length - 1][0], 1500];
  const coastLine = [cN, ...coast, cS];
  // the land east of the coast, grass; a strip of beach sand along the coast; the driving area's sand on top
  const land = flatPoly([...coastLine.map(([x, z]) => [x + 70, z]), [1400, 1500], [1400, -900]], [], -0.04, P.grass); add(land.mesh(vmat)).castShadow = false;
  const strip = flatPoly([...coastLine, ...coastLine.slice().reverse().map(([x, z]) => [x + 70, z])], [], -0.02, P.sand); add(strip.mesh(vmat)).castShadow = false;
  const sand = flatPoly(T.area.outer, T.area.holes, 0, P.sand); add(sand.mesh(vmat)).castShadow = false;
  // the shallows: from the float line (the area's west edge) to the coast
  {
    const west = T.area.outer.filter(([x, z]) => x < 110); // the float line in the water
    const back = west.slice().reverse().map(([, z]) => [coastX(T, z), z]);
    const sh = flatPoly([...west, ...back], [], 0.06, '#ffffff');
    const mesh = new THREE.Mesh(sh.geometry(), shallowMat); mesh.renderOrder = 1; mesh.receiveShadow = true; add(mesh);
  }

  const M = new Merge(THREE);      // static scenery, one mesh
  const L = new Merge(THREE);      // lamps and tunnel lights (unlit glow)
  const RD = new Merge(THREE);     // road surfaces of every raised level
  const PT = new Merge(THREE);     // paint on the sand
  // foam along the water's edge
  for (let z = coast[0][1]; z < coast[coast.length - 1][1]; z += 4) {
    const x0 = coastX(T, z), x1 = coastX(T, z + 4);
    PT.quad([x0 - 0.6, 0.08, z], [x0 + 0.6, 0.08, z], [x1 + 0.6, 0.08, z + 4], [x1 - 0.6, 0.08, z + 4], P.foam);
  }

  // ---- the area's edges: floats in the water (a low wall), limestone kerbs elsewhere --------------------
  {
    const O = T.area.outer;
    for (let k = 0; k < O.length; k++) {
      const [ax, az] = O[k], [bx, bz] = O[(k + 1) % O.length];
      const water = ax < 110 && bx < 110;
      const seawallFace = ax === 333 && bx === 333 && Math.min(az, bz) >= 128;
      if (seawallFace) continue; // the embankment's own face
      const len = Math.hypot(bx - ax, bz - az);
      if (water) {
        const n = Math.max(1, Math.round(len / WORLD_VIS.floatEvery));
        for (let j = 0; j < n; j++) { const u = j / n; M.add('sphere6', ax + (bx - ax) * u, 0.45, az + (bz - az) * u, 1.0, 0.9, 1.0, j % 2 ? '#ff4d4d' : '#ffffff'); }
        M.box((ax + bx) / 2, 0.45, (az + bz) / 2, 0.12, 0.12, len, '#ffffff', Math.atan2(bx - ax, bz - az));
      } else cot.limestoneWall(M, ax, az, bx, bz, 0, 0.9, 1);
    }
    for (const H of T.area.holes) for (let k = 0; k < H.length; k++) { const [ax, az] = H[k], [bx, bz] = H[(k + 1) % H.length]; cot.limestoneWall(M, ax, az, bx, bz, 0, UP, -1); }
  }

  // ---- the seawall embankment under Marine Parade, the town on top ------------------------------------
  for (const s of T.solids) {
    if (s.kind !== 'seawall') continue;
    const xs = s.poly.map((p) => p[0]), zs = s.poly.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 170, z0 = Math.min(...zs), z1 = Math.max(...zs);
    // the top sits 0.15 m under the road (Marine Parade lies on it), so the two never fight for the same pixels
    M.box((x0 + x1) / 2, (s.top - 0.55) / 2 - 0.3, (z0 + z1) / 2, x1 - x0, s.top - 0.55 + 0.6, z1 - z0, P.limestoneD);
    M.box((x0 + x1) / 2, s.top - 0.35, (z0 + z1) / 2, x1 - x0, 0.4, z1 - z0, P.grassD);
    cot.limestoneWall(M, x0, z1, x0, z0, 0, s.top, -1);            // the seawall, facing the sand
    cot.limestoneWall(M, x0, z0, x1, z0, 0, s.top, -1);            // its north face (over the beach path)
    cot.limestoneWall(M, x1, z1, x0, z1, 0, s.top, -1);            // its south face
    // low white buildings and a few cars along the far side of the Parade
    for (let z = z0 + 6; z < z1 - 10; z += 22) {
      const h = 5 + R0() * 7, w = 14 + R0() * 8, x = 486 + R0() * 18;
      M.box(x, s.top + h / 2, z + 8, w, h, 16, R0() > 0.5 ? P.building : P.buildingB);
      for (let f = 0; f < h / 3 - 1; f++) M.box(x - w / 2 - 0.05, s.top + 2 + f * 3, z + 8, 0.2, 1.2, 12, P.glass);
    }
    for (let z = z0 + 10; z < z1 - 10; z += 9) { if (R0() < 0.4) continue; const c = ['#ffffff', '#e2574c', '#3d8be0', '#3a3f46', '#c9d2da'][Math.floor(R0() * 5)]; M.box(462, s.top + 0.8, z, 2.0, 1.2, 4.2, c); M.box(462, s.top + 1.6, z - 0.2, 1.8, 0.8, 2.4, c); }
  }

  // ---- the Indiana terrace (with the tunnel through it) and the teahouse on top -----------------------
  {
    const [w, e] = T.area.holes;
    const bb = (poly) => { const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
    const [wx0, wx1, wz0, wz1] = bb(w), [ex0, ex1, ez0, ez1] = bb(e);
    // west block: three grass tiers stepping up from the sea side
    for (let k = 0; k < 3; k++) {
      const y1 = (UP / 3) * (k + 1), inset = k * 4;
      M.box((wx0 + inset + wx1) / 2, y1 / 2, (wz0 + wz1) / 2, wx1 - wx0 - inset, y1, wz1 - wz0, P.limestone);
      M.box((wx0 + inset + wx1) / 2, y1 + 0.12, (wz0 + wz1) / 2, wx1 - wx0 - inset, 0.24, wz1 - wz0 - 0.4, k === 2 ? P.grassD : P.grass);
    }
    M.box((ex0 + ex1) / 2, UP / 2, (ez0 + ez1) / 2, ex1 - ex0, UP, ez1 - ez0, P.limestone);
    M.box((ex0 + ex1) / 2, UP + 0.12, (ez0 + ez1) / 2, ex1 - ex0, 0.24, ez1 - ez0, P.grassD);
    for (const r of T.roofs) {
      const [rx0, rx1, rz0, rz1] = bb(r.poly);
      M.box((rx0 + rx1) / 2, (r.bottom + r.top) / 2, (rz0 + rz1) / 2, rx1 - rx0 + 0.2, r.top - r.bottom, rz1 - rz0, P.limestoneD);
      M.box((rx0 + rx1) / 2, r.top + 0.12, (rz0 + rz1) / 2, rx1 - rx0 + 0.2, 0.24, rz1 - rz0, P.grassD);
      // the tunnel mouths: a cream arch frame at each end
      for (const z of [rz0, rz1]) { M.box((rx0 + rx1) / 2, r.bottom + 0.5, z, rx1 - rx0 + 2, 1.0, 1.2, P.cream); M.box(rx0 - 0.5, r.bottom / 2, z, 1.2, r.bottom, 1.2, P.cream); M.box(rx1 + 0.5, r.bottom / 2, z, 1.2, r.bottom, 1.2, P.cream); }
      // warm lights along both tunnel walls, and a pale ceiling
      M.box((rx0 + rx1) / 2, r.bottom - 0.05, (rz0 + rz1) / 2, rx1 - rx0, 0.1, rz1 - rz0, P.creamD);
      for (let z = rz0 + 6; z < rz1 - 3; z += 9) for (const x of [rx0 + 0.15, rx1 - 0.15]) L.box(x, 4.6, z, 0.3, 0.7, 2.4, '#ffe9a8');
    }
    cot.indianaTeahouse(M, LANDMARKS.teahouse.x, UP, LANDMARKS.teahouse.z, LANDMARKS.teahouse.rot);
    // umbrellas on the terrace lawn
    for (let k = 0; k < 6; k++) { const x = ex0 + 4 + (k % 2) * 3, z = ez0 + 8 + k * 14; M.add('cyl5', x, UP + 1.4, z, 0.15, 2.8, 0.15, '#ffffff'); M.add('cone8', x, UP + 3.0, z, 3.6, 1.0, 3.6, ['#ff4d4d', '#ffd21f', '#2f6fb8'][k % 3]); }
  }

  // ---- roads on every raised level: one merged mesh, curbs and skirts, deck undersides and pillars --------
  const C = T.def.colors;
  G.ribbons.forEach((R, r) => {
    const drop = r === 0 ? 0 : WORLD_VIS.branchDrop;
    const kind = R.kind;
    const colOf = (i) => {
      const st = Math.floor(i / 2) % 2;
      if (R.launch[i]) return i % 2 ? C.ramp : '#ffd23f';
      if (kind === 'lawn') return st ? P.grass : P.grassD;
      if (kind === 'jetty') return st ? P.timber : P.timberD;
      if (kind === 'jump') return st ? P.limestoneL : P.limestone;
      return st ? C.roadA : C.roadB;
    };
    const E = (i, sg, dy = 0) => [R.cx[i] + R.rx[i] * sg * R.hw[i], R.h[i] - drop + dy, R.cz[i] + R.rz[i] * sg * R.hw[i]];
    const last = R.closed ? R.N : R.N - 1;
    for (let i = 0; i < last; i++) {
      const j = (i + 1) % R.N;
      if (!R.phys[i] || !R.phys[j] || !R.solid[i] || !R.solid[j]) continue;
      RD.quad(E(i, 1), E(i, -1), E(j, -1), E(j, 1), colOf(i));
      // a white centre dash on the Parade
      if (kind === 'road' && R.h[i] > 1 && i % 6 < 3) { const a = [R.cx[i], R.h[i] + 0.03, R.cz[i]], b = [R.cx[j], R.h[j] + 0.03, R.cz[j]]; RD.quad([a[0] + R.rx[i] * 0.25, a[1], a[2] + R.rz[i] * 0.25], [a[0] - R.rx[i] * 0.25, a[1], a[2] - R.rz[i] * 0.25], [b[0] - R.rx[j] * 0.25, b[1], b[2] - R.rz[j] * 0.25], [b[0] + R.rx[j] * 0.25, b[1], b[2] + R.rz[j] * 0.25], P.paradeLine); }
      const inSolid = T.solids.some((s) => inPoly(s.poly, R.cx[i], R.cz[i]) && R.h[i] >= s.top - 0.5);
      if (inSolid) continue;
      if (R.h[i] >= 6.5) { // a deck: a slab under it (pillars below)
        M.quad(E(j, 1, -WORLD_VIS.slab), E(j, -1, -WORLD_VIS.slab), E(i, -1, -WORLD_VIS.slab), E(i, 1, -WORLD_VIS.slab), P.limestoneD);
        for (const sg of [-1, 1]) { const a = E(i, sg), b = E(j, sg); const a2 = E(i, sg, -WORLD_VIS.slab), b2 = E(j, sg, -WORLD_VIS.slab); if (sg > 0) M.quad(b2, a2, a, b, P.limestone); else M.quad(a2, b2, b, a, P.limestone); }
      } else if (kind === 'jetty') {
        if (i % 4 === 0) for (const sg of [-1, 1]) { const [x, y, z] = E(i, sg * 0.8); M.add('cyl5', x, (y + WORLD_VIS.seaY - 1) / 2, z, 0.5, y - WORLD_VIS.seaY + 1, 0.5, P.timberD); }
        M.quad(E(j, 1, -0.4), E(j, -1, -0.4), E(i, -1, -0.4), E(i, 1, -0.4), P.timberD);
      } else { // a ramp: solid sides down to the ground
        for (const sg of [-1, 1]) { const a = E(i, sg), b = E(j, sg), a2 = [a[0], -0.3, a[2]], b2 = [b[0], -0.3, b[2]]; if (sg > 0) M.quad(a2, b2, b, a, P.limestone); else M.quad(b2, a2, a, b, P.limestone); }
      }
    }
    // curbs: on raised road edges, unless another road at this level covers that spot (a fork mouth)
    for (let i = 0; i < R.N; i++) {
      if (!R.phys[i] || !R.solid[i] || R.h[i] < COT.wallFrom) continue;
      const j = R.closed ? (i + 1) % R.N : Math.min(R.N - 1, i + 1), a = R.closed ? (i - 1 + R.N) % R.N : Math.max(0, i - 1);
      const yaw = Math.atan2(R.cx[j] - R.cx[a], R.cz[j] - R.cz[a]);
      const slope = Math.atan2(R.h[j] - R.h[a], Math.hypot(R.cx[j] - R.cx[a], R.cz[j] - R.cz[a]));
      const st = Math.floor(i / 2) % 2;
      for (const sg of [-1, 1]) {
        const ex = R.cx[i] + R.rx[i] * sg * (R.hw[i] - 0.4), ez = R.cz[i] + R.rz[i] * sg * (R.hw[i] - 0.4);
        const covered = query(G, ex, ez).some((h) => G.ribbons[h.r].phys[h.i] && (h.r !== r || Math.abs(h.i - i) > 12) && Math.abs(h.y - R.h[i]) < 1 && Math.abs(h.lat) < h.hw - 0.6);
        if (covered) continue;
        const col = kind === 'jetty' ? P.timberD : kind === 'lawn' ? (st ? '#ffffff' : P.pine) : (st ? C.curbA : C.curbB);
        M.box(ex, R.h[i] - drop + WORLD_VIS.curbH / 2, ez, WORLD_VIS.curbW, WORLD_VIS.curbH, R.ds * 1.08, col, yaw, -slope);
        // lamp posts along the Parade's sea side
        if (kind === 'road' && R.h[i] > UP - 0.5 && sg < 0 && i % WORLD_VIS.lampEvery === 0) {
          M.add('cyl5', ex, R.h[i] + 3.6, ez, 0.3, 7.2, 0.3, '#2d3b55');
          L.add('sphere8', ex, R.h[i] + 7.4, ez, 0.9, 0.9, 0.9, '#fff3c0');
        }
      }
    }
  });
  for (const p of T.pillars) M.add('cyl8', p.x, p.top / 2 - 0.3, p.z, p.r * 2, p.top + 0.6, p.r * 2, P.limestoneL);

  // ---- paint on the sand: dashed edge lines and chevrons along every beach guide ---------------------
  G.ribbons.forEach((R) => {
    const col = WORLD_VIS.guideColour[R.kind] || '#ffffff', y = WORLD_VIS.paintY + (R.id === 'main' ? 0.01 : 0);
    const last = R.closed ? R.N : R.N - 1;
    for (let i = 0; i < last; i++) {
      if (R.phys[i] || !R.solid[i]) continue;
      const j = (i + 1) % R.N;
      const inTunnel = T.roofs.some((rf) => inPoly(rf.poly, R.cx[i], R.cz[i]));
      if (i % WORLD_VIS.dashEvery === 0) for (const sg of [-1, 1]) {
        const lat = sg * (R.hw[i] - 1.2), w = WORLD_VIS.dashW / 2;
        const a = [R.cx[i] + R.rx[i] * lat, y, R.cz[i] + R.rz[i] * lat], b = [R.cx[j] + R.rx[j] * lat, y, R.cz[j] + R.rz[j] * lat];
        const bx = a[0] + (b[0] - a[0]) * WORLD_VIS.dashLen, bz = a[2] + (b[2] - a[2]) * WORLD_VIS.dashLen;
        PT.quad([a[0] + R.rx[i] * w, y, a[2] + R.rz[i] * w], [a[0] - R.rx[i] * w, y, a[2] - R.rz[i] * w], [bx - R.rx[i] * w, y, bz - R.rz[i] * w], [bx + R.rx[i] * w, y, bz + R.rz[i] * w], inTunnel ? '#ffe9a8' : col);
      }
      if (i % WORLD_VIS.chevronEvery === 0) { // a V pointing the way to go
        const cx = R.cx[i], cz = R.cz[i], tx = R.tx[i], tz = R.tz[i], rx = R.rx[i], rz = R.rz[i], s = 2.6;
        for (const sg of [-1, 1]) {
          const tip = [cx + tx * s, y, cz + tz * s], arm = [cx + rx * sg * s * 1.3 - tx * s * 0.3, y, cz + rz * sg * s * 1.3 - tz * s * 0.3];
          const w = 0.45, ox = -tx * w * 1.6, oz = -tz * w * 1.6;
          const q = [tip, arm, [arm[0] + ox, y, arm[2] + oz], [tip[0] + ox, y, tip[2] + oz]];
          if (sg > 0) PT.quad(q[0], q[3], q[2], q[1], col); else PT.quad(q[0], q[1], q[2], q[3], col);
        }
      }
    }
  });

  // ---- round 2: the way to go on open ground --------------------------------------------------------------
  {
    const V = WORLD_VIS, inRoof = (x, z) => T.roofs.some((rf) => inPoly(rf.poly, x, z));
    // a packed-sand road strip under every beach guide: the main line darker and wider, side routes fainter
    G.ribbons.forEach((R) => {
      const main = R.id === 'main', col = main ? P.sandWet : P.sandD, y = main ? V.strip.y : V.strip.sideY;
      const last = R.closed ? R.N : R.N - 1;
      for (let i = 0; i < last; i++) {
        const j = (i + 1) % R.N;
        if (R.phys[i] || R.phys[j] || !R.solid[i] || !R.solid[j] || R.h[i] > 1 || R.h[j] > 1) continue;
        const wi = main ? Math.min(V.strip.mainHW, R.hw[i] - 1.5) : R.hw[i] * V.strip.sideShare, wj = main ? Math.min(V.strip.mainHW, R.hw[j] - 1.5) : R.hw[j] * V.strip.sideShare;
        const yi = R.h[i] + y, yj = R.h[j] + y;
        PT.quad([R.cx[i] + R.rx[i] * wi, yi, R.cz[i] + R.rz[i] * wi], [R.cx[i] - R.rx[i] * wi, yi, R.cz[i] - R.rz[i] * wi], [R.cx[j] - R.rx[j] * wj, yj, R.cz[j] - R.rz[j] * wj], [R.cx[j] + R.rx[j] * wj, yj, R.cz[j] + R.rz[j] * wj], col);
      }
    });
    // marker flags along both edges of the main line on the beach: blue on the left, yellow on the right, every 20 m
    const M0 = G.main;
    for (let i = 0; i < M0.N; i += V.markers.every) {
      if (M0.phys[i] || M0.h[i] > 1) continue;
      for (const sg of [-1, 1]) {
        const lat = sg * (M0.hw[i] - V.markers.inset), x = M0.cx[i] + M0.rx[i] * lat, z = M0.cz[i] + M0.rz[i] * lat;
        if (!inArea(T.area, x, z) || inRoof(x, z)) continue;
        if (query(G, x, z).some((h) => h.r !== 0 && Math.abs(h.lat) < h.hw && h.y < 1.5)) continue; // a fork mouth: leave it open
        const H = V.markers.height, [fw, fh] = V.markers.flag, yaw = Math.atan2(M0.tx[i], M0.tz[i]);
        M.add('cyl5', x, H / 2, z, 0.22, H, 0.22, P.white);
        // a pennant pointing the way to go
        const a = [x, H - 0.05, z], b = [x, H - 0.05 - fh, z], c = [x + M0.tx[i] * fw, H - 0.05 - fh / 2, z + M0.tz[i] * fw];
        const fc = sg < 0 ? P.awning : P.float;
        M.tri(a, b, c, fc); M.tri(b, a, c, fc);
        void yaw;
      }
    }
    // big ground arrows: 3 chevrons pointing round a bend, and at every fork one each way
    const arrow = (x, y, z, dx, dz, col) => {
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const rx = dz, rz = -dx, A = V.arrows;
      for (let k = 0; k < A.count; k++) {
        const cx = x + dx * k * A.step, cz = z + dz * k * A.step, s2 = A.size;
        for (const sg of [-1, 1]) {
          const tip = [cx + dx * s2 * 0.5, y, cz + dz * s2 * 0.5], arm = [cx + rx * sg * s2 * 0.7 - dx * s2 * 0.3, y, cz + rz * sg * s2 * 0.7 - dz * s2 * 0.3];
          const w = 0.7, ox = -dx * w * 1.6, oz = -dz * w * 1.6;
          const q = [tip, arm, [arm[0] + ox, y, arm[2] + oz], [tip[0] + ox, y, tip[2] + oz]];
          if (sg > 0) PT.quad(q[0], q[3], q[2], q[1], col); else PT.quad(q[0], q[1], q[2], q[3], col);
        }
      }
    };
    const head = (R, i) => Math.atan2(R.tx[i], R.tz[i]);
    G.ribbons.forEach((R) => {
      let lastAt = -1e9;
      const last = R.closed ? R.N : R.N - 1 - V.arrows.look;
      for (let i = 0; i < last; i++) {
        if (R.phys[i] || R.h[i] > 1 || !R.solid[i] || i - lastAt < V.arrows.gap) continue;
        const j = (i + V.arrows.look) % R.N;
        let turn = head(R, j) - head(R, i); while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI;
        if (Math.abs(turn) < V.arrows.turn || inRoof(R.cx[i], R.cz[i])) continue;
        const k2 = (i + 8) % R.N;
        arrow(R.cx[i], R.h[i] + WORLD_VIS.paintY + 0.012, R.cz[i], R.cx[k2] - R.cx[i], R.cz[k2] - R.cz[i], R.id === 'main' ? P.awning : P.white);
        lastAt = i;
      }
    });
    for (const fk of G.forks) {
      const B = G.ribbons[fk.r], i0 = (fk.from - V.arrows.forkBack + M0.N) % M0.N, iM = (fk.from + V.arrows.forkLook) % M0.N, iB = Math.min(B.N - 1, V.arrows.forkLook + 6);
      const y = M0.h[i0] + WORLD_VIS.paintY + 0.012;
      // the main way: blue, on the main line's side away from the branch; the side route: white, towards it
      const side = Math.sign((B.cx[iB] - M0.cx[i0]) * M0.rx[i0] + (B.cz[iB] - M0.cz[i0]) * M0.rz[i0]) || 1, off = M0.hw[i0] * 0.42;
      const mx = M0.cx[i0] - M0.rx[i0] * side * off, mz = M0.cz[i0] - M0.rz[i0] * side * off;
      const bx = M0.cx[i0] + M0.rx[i0] * side * off, bz = M0.cz[i0] + M0.rz[i0] * side * off;
      arrow(mx, y, mz, M0.cx[iM] - M0.cx[i0], M0.cz[iM] - M0.cz[i0], P.awning);
      arrow(bx, y, bz, B.cx[iB] - bx, B.cz[iB] - bz, P.white);
    }
    // dune grass tufts outside the sand's dry edges (not the water side, not the seawall face): a soft border
    const O = T.area.outer;
    for (let k = 0; k < O.length; k++) {
      const [ax, az] = O[k], [bx, bz] = O[(k + 1) % O.length];
      if ((ax < 110 && bx < 110) || (ax === 333 && bx === 333)) continue;
      const len = Math.hypot(bx - ax, bz - az), n = Math.floor(len / V.dune.every);
      // outward normal: the side of the edge that is not in the area
      let nx = (bz - az) / len, nz = -(bx - ax) / len;
      const mxp = (ax + bx) / 2, mzp = (az + bz) / 2;
      if (inArea(T.area, mxp + nx * 2, mzp + nz * 2)) { nx = -nx; nz = -nz; }
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n, x = ax + (bx - ax) * u + nx * V.dune.out, z = az + (bz - az) * u + nz * V.dune.out;
        const h = 0.9 + R0() * 0.8, cols = [P.grass, P.grassD, P.sage, P.grassHi];
        for (let t = 0; t < 3; t++) M.add('cone5', x + (R0() - 0.5) * 1.2, h / 2, z + (R0() - 0.5) * 1.2, 0.5, h, 0.5, cols[(j + t) % 4], R0() * 3, (R0() - 0.5) * 0.5, (R0() - 0.5) * 0.5);
      }
    }
  }

  // ---- the start line and arch on Marine Parade ---------------------------------------------------------
  {
    const S = G.main, i = 0, cells = Math.round(S.hw[i]), yaw = Math.atan2(S.tx[i], S.tz[i]);
    for (let row = 0; row < 2; row++) for (let c = 0; c < cells; c++) {
      const lat = (c - (cells - 1) / 2) * (S.hw[i] * 2 / cells), f = (row - 0.5) * 1.4;
      RD.box(S.cx[i] + S.rx[i] * lat + S.tx[i] * f, S.h[i] + 0.06, S.cz[i] + S.rz[i] * lat + S.tz[i] * f, S.hw[i] * 2 / cells, 0.1, 1.4, (c + row) % 2 ? '#ffffff' : '#222233', yaw);
    }
    addFinishArch(M, S, i, [P.float, P.awning, P.white, P.sea, P.shallows]); // round 2: higher, with bunting (finish.js)
  }
  // boost pads
  for (const p of T.pads) {
    const yaw = Math.atan2(p.tx, p.tz);
    const pm = padMesh(p.hw * 2, p.len * 2); pm.position.set(p.x, p.y + 0.12, p.z); pm.rotation.y = yaw; g.add(pm); // round 2: pads.js
  }

  // ---- Norfolk pines, the groyne, the shark net ------------------------------------------------------
  const RP = rng(77);
  for (const [x, y, z] of LANDMARKS.pines) cot.norfolkPine(M, x, y, z, 18 + RP() * 9, RP);
  cot.groyne(M, 100, 508, LANDMARKS.groyne[1][0], LANDMARKS.groyne[1][1], rng(5));
  cot.sharkNet(M, LANDMARKS.net, WORLD_VIS.seaY);
  // beach umbrellas and towels on the open sand, east of the guides (scenery you drive past)
  for (let k = 0; k < 9; k++) { const x = 262 + (k % 3) * 11, z = 160 + Math.floor(k / 3) * 70 + (k % 2) * 9; M.box(x + 2, 0.06, z, 2.2, 0.08, 4.4, ['#ff8fb8', '#3d8be0', '#f2b233', '#ffffff', '#7fdcff'][k % 5]); }

  add(RD.mesh(vmat)).castShadow = false;
  add(PT.mesh(vmat)).castShadow = false;
  const scen = add(M.mesh(vmat));
  const glow = new THREE.Mesh(L.geometry(), glowMat); glow.userData.noToon = true; add(glow);
  for (const m of [M, L, RD, PT, sand, strip, land]) m.dispose();
  const life = cot.seaLife(THREE, lifeMat, { sharks: LANDMARKS.sharks, dolphins: LANDMARKS.dolphins, waterY: WORLD_VIS.seaY });
  g.add(life.group);
  scen.receiveShadow = true;

  // coins: one instanced mesh, as game.js does for the ring tracks
  const { coinMesh, glowMesh } = buildCoinMeshes(T.coins.length); // round 2: coins.js
  g.add(coinMesh, glowMesh);

  g.userData.own = own;
  return { group: g, coinMesh, glowMesh, update: (t) => life.update(t), own };
}

// For the camera: is (x, z) inside a solid block taller than y? And the lowest roof or deck over (x, z) above y.
export function solidAt(T, x, z, y) { return T.solids.some((s) => s.top > y && inPoly(s.poly, x, z)); }
export function roofOver(T, x, z, y) {
  let c = null;
  for (const r of T.roofs) if (r.bottom > y && inPoly(r.poly, x, z) && (c === null || r.bottom < c)) c = r.bottom;
  for (const h of query(T.G, x, z)) { const R = T.G.ribbons[h.r]; if (!R.phys[h.i] || !h.on) continue; const under = h.y - WORLD_VIS.slab; if (under > y + 1 && (c === null || under < c)) c = under; }
  return c;
}
