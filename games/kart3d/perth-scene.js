// kart3d: the Perth city road drawn (docs/kart3d/perth/PLAN.md, P4), in cardboard. The road wears brown
// parcel paper with blue tape down each side; the city is boxes (perth-town.js) in one material (perth-card.js). The day goes
// by with the road: a golden morning in the park, sunset round the Quay, night over the long bridge, with the windows and the
// bulbs coming on. The page picks this module by track.draw and calls loadModels, then draw.
import * as THREE from '../../vendor/three.module.js';
import { loadModels as load } from './loader.js';
import { graphRoad, graphKerb, graphSkirt, graphDeck, lipStrip, railAt, roadStrip } from './strips.js';
import { pointOn } from './graph.js';
import { placeInstances } from './look-apply.js';
import { makeSky, lanterns } from './wake-scene.js';
import { seeded } from './sim.js';
import { dayAt } from './perth.js';
import { town, treeSpots, bowlAt, districtAt, TOWN } from './perth-town.js';
import { signs } from './perth-signs.js';
import { cardboard, Shape, CARD, COLOURS, WHOLE, sheetTex, roadTex, kerbTex, waterTex, stripes, checks } from './perth-card.js';

export const loadModels = () => load({ diamond: 'kaykit-platformer/diamond_blue.gltf' });

// The three times of day, sky from the bottom up; `lit`: how many of the windows are on.
export const DAY = [
  { name: 'morning', sky: ['#fbe9cf', '#b9dcf0', '#5fa8d8'], sun: '#fff6e6', sunK: 2.7, hemi: '#ffffff', under: '#d8cdbd', hemiK: 2.1, env: 1, fog: '#e6e2d6', cloud: '#f7f1e4', dir: [-0.55, 0.62, 0.42], disc: '#fffbe6', stars: 0, lamp: 0, lit: 0 },
  { name: 'sunset', sky: ['#ffd08a', '#f58f72', '#6d5aa8'], sun: '#ffb06a', sunK: 2.7, hemi: '#ffd8c8', under: '#a5808a', hemiK: 1.75, env: 0.6, fog: '#f0a98a', cloud: '#ffc9a8', dir: [-0.8, 0.2, 0.35], disc: '#fff0b0', stars: 0, lamp: 0.75, lit: 0.55 },
  { name: 'night', sky: ['#41538f', '#1c2a5e', '#0a1130'], sun: '#c3d0ff', sunK: 1.3, hemi: '#a9b6ea', under: '#5a4f6e', hemiK: 1.7, env: 0.35, fog: '#26335f', cloud: '#6676b0', dir: [0.4, 0.5, 0.5], disc: '#f4f6ff', stars: 1, lamp: 1, lit: 1 },
];
export const SCENE = {
  land: { step: 12.5, cells: 20 }, sea: 7000,
  trees: { square: 170 },
  clouds: { n: 26, seed: 9 },
  cars: 16, boats: 12, cabins: 10,
  wheel: { at: [200, 405], yaw: 0.39, high: 41, out: 32 }, // the wheel, on a raft out on the river: ahead across the water from the Quay, and again on the river drive
};
const mix = (a, b, f) => a + (b - a) * f, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), TAU = Math.PI * 2, V3 = THREE.Vector3, C = (h) => new THREE.Color(h);

function strip(a) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); g.setIndex(a.index); g.computeVertexNormals(); return g;
}
const blob = (r, seed, bumps = 5, each = 3) => { const s = seeded(seed), out = [], n = bumps * each; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = r * (0.82 + 0.18 * Math.abs(Math.sin((a * bumps) / 2 + s() * 0.05))); out.push([Math.cos(a) * k * 1.12, Math.sin(a) * k * 0.86]); } return out; };
const cutOut = (pts, thick) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
// A plain geometry's triangles into a Shape in one colour, turned and moved: so a tree or a boat is one piece.
function put(S, g, col, { yaw = 0, at = [0, 0, 0] } = {}) {
  const q = (g.index ? g.toNonIndexed() : g).clone().rotateY(yaw).translate(...at); q.computeVertexNormals(); const p = q.attributes.position, n = q.attributes.normal, V = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];
  for (let i = 0; i < p.count; i += 3) S.tri(V(p, i), V(p, i + 1), V(p, i + 2), V(n, i), [0, 0], [0.3, 0], [0.3, 0.6], col);
}

// A strip along the roads as one for each part of the road: Map of district -> { position, uv, index }, each with its own
// points only, so a part behind the camera is not drawn.
function byDistrict(track, a) {
  const out = new Map(), P = a.position, memo = new Map(), zone = (i) => { const k = i - (i % 8); if (!memo.has(k)) memo.set(k, districtAt(track, P[k * 3], P[k * 3 + 2])); return memo.get(k); };
  for (let i = 0; i < a.index.length; i += 3) { const z = zone(a.index[i]); if (!out.has(z)) out.set(z, { position: [], uv: [], index: [], id: new Map() }); const s = out.get(z); for (const k of [0, 1, 2]) { const v = a.index[i + k]; if (!s.id.has(v)) { s.id.set(v, s.id.size); s.position.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); s.uv.push(a.uv[v * 2], a.uv[v * 2 + 1]); } s.index.push(s.id.get(v)); } }
  return out;
}

// The land, in squares, from the baked heights: nothing where it is all river bed.
function landMeshes(track, add, mat) {
  const L = track.land, M = track.map.ground, { step, cells } = SCENE.land, nx = Math.round(((M.nx - 1) * M.cell) / step), nz = Math.round(((M.nz - 1) * M.cell) / step), tones = { park: C(COLOURS.park), town: C(COLOURS.town), shore: C(COLOURS.shore) }, H = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H.push(L.at(M.x0 + i * step, M.z0 + j * step));
  const h = (i, j) => H[clamp(j, 0, nz) * (nx + 1) + clamp(i, 0, nx)], n = new V3();
  for (let a = 0; a < nx; a += cells) for (let b = 0; b < nz; b += cells) {
    const id = new Map(), pos = [], nor = [], col = [], uv = [], idx = [];
    const vert = (i, j) => {
      const key = i * 10000 + j; if (id.has(key)) return id.get(key);
      const x = M.x0 + i * step, z = M.z0 + j * step, y = h(i, j); pos.push(x, y, z); uv.push(x / 5, z / 5); n.set(h(i - 1, j) - h(i + 1, j), 2 * step, h(i, j - 1) - h(i, j + 1)).normalize(); nor.push(n.x, n.y, n.z);
      const c = y < 0 ? tones.shore : L.garden(x, z) ? tones.park : tones.town; col.push(c.r, c.g, c.b); id.set(key, pos.length / 3 - 1); return pos.length / 3 - 1;
    };
    for (let i = a; i < Math.min(nx, a + cells); i++) for (let j = b; j < Math.min(nz, b + cells); j++) {
      if (Math.max(h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)) < 0) continue;
      const p = vert(i, j), q = vert(i + 1, j), r = vert(i, j + 1), s = vert(i + 1, j + 1); idx.push(p, r, q, q, r, s);
    }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, m)); g.setIndex(idx); add(g, mat, { cast: false, name: 'land' });
  }
}

const many = (scene, geo, mat, n, name) => { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = im.receiveShadow = true; im.name = name; scene.add(im); return im; };
const white = new THREE.Color('#ffffff');

function trees(scene, card, spots) { // three leaves of card slotted on a tube, one piece, in squares
  const S = new Shape(), leaf = C('#ffffff'); put(S, new THREE.CylinderGeometry(0.32, 0.5, 7.4, 6, 1, true).translate(0, 3.2, 0), new THREE.Color(2.5, 1.2, 2.2)); // brown once the leaf's own green is on it
  for (const [yaw, y, out, k, seed] of [[0, 9, 0, 1, 3], [Math.PI / 2, 9, 0, 1, 4], [0.8, 6.4, 2.2, 0.6, 5]]) put(S, cutOut(blob(3.7 * k, seed), 0.35), leaf, { yaw, at: [Math.cos(yaw) * out, y, Math.sin(yaw) * out] });
  const geo = S.geometry(), by = new Map(), Q = SCENE.trees.square, o = new THREE.Object3D(), r = seeded(6);
  for (const t of spots) { const k = `${Math.floor(t.x / Q)},${Math.floor(t.z / Q)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
  for (const list of by.values()) {
    const im = many(scene, geo, card.both, list.length, 'trees');
    list.forEach((t, i) => { o.position.set(t.x, t.y - 0.4, t.z); o.rotation.y = t.turn; o.scale.set(t.s, t.s * 1.1, t.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(COLOURS.leaf[Math.floor(r() * 3)]).multiplyScalar(1.25)); });
    im.computeBoundingSphere();
  }
}

// Cars under the big leap, paper boats on the river, and the wheel by the Quay. Returns tick(t).
function moving(scene, track, card, road) {
  const o = new THREE.Object3D(), r = seeded(21), L = track.land, party = COLOURS.party.map(C);
  const car = new Shape(); car.box(0, 0.6, 0, 2.6, 1.3, 5.4, 0, white, { base: true }); car.box(0, 1.9, -0.3, 2.3, 1.2, 2.9, 0, C('#fff2d8')); for (const x of [-1.2, 1.2]) for (const z of [-1.7, 1.7]) car.box(x, 0, z, 0.5, 1.2, 1.2, 0, C('#4a3b35'));
  const cars = many(scene, car.geometry(), card.mat, SCENE.cars, 'cars'), ride = Array.from({ length: SCENE.cars }, (_, i) => ({ lane: [-6.7, -2.3, 2.3, 6.7][i % 4], at: (Math.floor(i / 4) / (SCENE.cars / 4)) * road.long * 2 + r() * 30, v: 17 + (i % 4) * 2 }));
  ride.forEach((_, i) => cars.setColorAt(i, party[i % 5])); cars.boundingSphere = new THREE.Sphere(new V3(L.freeway.x, L.freeway.y, L.freeway.z), road.long + 10);
  // a boat folded from a sheet of paper
  const boat = new Shape(), news = C('#f4efe2'), P = { l: [-3.4, 1.9, 0], r: [3.4, 1.9, 0], a: [-1.9, -0.4, 0], b: [1.9, -0.4, 0], f: [0, 1.0, 1.5], k: [0, 1.0, -1.5], t: [0, 4.2, 0], p: [-1.5, 1.2, 0], q: [1.5, 1.2, 0] }, U = [[0, 0], [0.4, 0], [0.4, 0.6]];
  for (const [e, m] of [[1, P.f], [-1, P.k]]) { boat.tri(P.l, P.a, m, [0, 0, e], ...U, news); boat.tri(P.a, P.b, m, [0, -0.4, e], ...U, news); boat.tri(P.b, P.r, m, [0, 0, e], ...U, news); boat.tri(P.p, P.q, P.t, [0, 0, e], ...U, news); }
  const where = []; for (let k = 0; k < 900 && where.length < SCENE.boats; k++) { const R = track.graph.ribbons[r() < 0.6 ? 3 : 0], d = R.id ? r() * R.length : track.places.quay.d + (r() * 0.95 - 0.05) * (R.length - track.places.quay.d), p = pointOn(R, d, (r() < 0.5 ? -1 : 1) * (18 + r() * 60)), n = L.near(p.x, p.z, 16); if (L.water(p.x, p.z) && !(n && n.edge < 7) && ![TOWN.bell, SCENE.wheel.at].some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 60) && !track.folk.some((f) => f.how === 'swim' && Math.hypot(f.x - p.x, f.z - p.z) < 13) && !where.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < 26)) where.push({ x: p.x, z: p.z, yaw: r() * 6, s: 1.3 + r() * 1.1 }); }
  const boats = many(scene, boat.geometry(), card.both, where.length || 1, 'boats'); where.forEach((w, i) => { o.position.set(w.x, 0.4, w.z); o.rotation.set(0, w.yaw, 0); o.scale.setScalar(w.s); o.updateMatrix(); boats.setMatrixAt(i, o.matrix); }); boats.computeBoundingSphere();
  const W = SCENE.wheel, site = { x: W.at[0], z: W.at[1], y: 1.6, yaw: W.yaw };
  let wheel = null, cabins = null;
  {
    const S = new Shape(), rim = C('#d8574a'), pale = C(COLOURS.pale);
    for (const z of [-1.4, 1.4]) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, b = ((i + 1) / 20) * TAU, q = (t, k) => [Math.cos(t) * k, Math.sin(t) * k, z]; S.quad(q(a, W.out - 3), q(b, W.out - 3), q(b, W.out), q(a, W.out), [0, 0, Math.sign(z)], WHOLE, i % 2 ? rim : pale, i % 2 ? CARD.sheet : CARD.lamp); if (i % 2 === 0) S.quad(q(a - 0.2, 2), q(a + 0.2, 2), q(a + 0.015, W.out - 2.8), q(a - 0.015, W.out - 2.8), [0, 0, Math.sign(z)], WHOLE, pale); }
    S.box(0, -3, 0, 6, 6, 5, 0, C('#f0c04f'), { tile: CARD.lamp, base: true });
    const stand = new Shape(); for (const z of [-2.8, 2.8]) for (const e of [-1, 1]) stand.quad([e * 17, -1, z], [e * 14, -1, z], [0, W.high + 0.6, z], [e * 1.4, W.high + 0.6, z], [0, 0, Math.sign(z)], [[0, 0], [0.2, 0], [0.2, 4], [0, 4]], C('#4c8fc9')); stand.box(0, -5, 0, 52, 5, 20, 0, C(COLOURS.roof)); // and the raft
    const root = new THREE.Group(); root.position.set(site.x, site.y, site.z); root.rotation.y = site.yaw; scene.add(root);
    const legs = new THREE.Mesh(stand.geometry(), card.both); wheel = new THREE.Mesh(S.geometry(), card.both); wheel.position.y = W.high; legs.castShadow = wheel.castShadow = true; root.add(legs, wheel);
    const cab = new Shape(); cab.box(0, -7, 0, 6, 6, 5, 0, white, { base: true }); cab.box(0, -1, 0, 0.2, 1, 0.2, 0, pale); cabins = many(root, cab.geometry(), card.mat, SCENE.cabins, 'cabins'); for (let i = 0; i < SCENE.cabins; i++) cabins.setColorAt(i, party[i % 5]); cabins.boundingSphere = new THREE.Sphere(new V3(0, W.high, 0), W.out + 5);
  }
  return { site, tick(t) {
    ride.forEach((c, i) => { const way = c.lane < 0 ? 1 : -1, s = ((c.at + t * c.v) % (road.long * 2)) - road.long, [x, y, z, yaw] = road.line(s * way, c.lane); o.position.set(x, y, z); o.rotation.set(0, way > 0 ? yaw : yaw + Math.PI, 0); o.scale.setScalar(1); o.updateMatrix(); cars.setMatrixAt(i, o.matrix); }); cars.instanceMatrix.needsUpdate = true;
    if (wheel) { const a = t * 0.12; wheel.rotation.z = a; for (let i = 0; i < SCENE.cabins; i++) { const b = a + (i / SCENE.cabins) * TAU; o.position.set(Math.cos(b) * (W.out - 0.5), W.high + Math.sin(b) * (W.out - 0.5), 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); cabins.setMatrixAt(i, o.matrix); } cabins.instanceMatrix.needsUpdate = true; }
  } };
}

function clouds(scene) { // cut-outs hung on strings, turned to the road
  const K = SCENE.clouds, r = seeded(K.seed), mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), im = new THREE.InstancedMesh(cutOut(blob(30, 9, 6, 4), 2), mat, K.n), o = new THREE.Object3D(), lines = [];
  for (let i = 0; i < K.n; i++) { const x = -1700 + (i + r()) * (4000 / K.n), z = r() < 0.6 ? -650 - r() * 750 : 650 + r() * 500, y = 170 + r() * 150, k = 0.9 + r() * 1.1; o.position.set(x, y, z); o.rotation.y = (r() - 0.5) * 0.9; o.scale.set(k * 1.5, k * 0.75, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); for (const e of [-14, 14]) lines.push(x + e * k, y + 12 * k, z, x + e * k, y + 700, z); }
  im.computeBoundingSphere(); im.name = 'clouds'; scene.add(im);
  const s = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, fog: false })); scene.add(s);
  return im;
}

export function draw(look, scene, track, M) {
  const G = track.graph, R0 = G.main, card = cardboard(), lam = (o) => new THREE.MeshLambertMaterial(o);
  const add = (geo, mat, { cast = true, name = '' } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; m.name = name; scene.add(m); return m; };
  scene.fog = new THREE.Fog('#ffffff', 260, 1500);
  const sheet = sheetTex();
  landMeshes(track, add, lam({ map: sheet, vertexColors: true }));
  const wet = waterTex(); wet.repeat.setScalar(SCENE.sea / 60);
  const sea = add(new THREE.PlaneGeometry(SCENE.sea, SCENE.sea).rotateX(-Math.PI / 2), lam({ map: wet, color: COLOURS.water }), { cast: false, name: 'water' }); sea.position.set(200, 0, 0);

  // the road, its torn-box edges, the decks, the planks of the floating way, tape across each lip, the two lines
  add(strip(graphRoad(G, { repeat: 20, cols: 4 })), lam({ map: roadTex() }), { cast: false, name: 'road' });
  const kerbs = (name, o) => [...byDistrict(track, graphKerb(G, { width: 0.9, height: 0.8, repeat: 5, ...o }))].map(([zone, a]) => add(strip(a), lam({ map: kerbTex(COLOURS.kerbs[zone]), side: THREE.DoubleSide }), { name }));
  kerbs('kerbs'); const rails = kerbs('rails', { at: railAt }); // rails: the river way's short walls, for a race with a player on Help. game.js shows and hides them
  add(strip(graphSkirt(G, { plank: 0.7, flare: 0.3 })), lam({ map: stripes('#d0402f', '#fbfaf4'), side: THREE.DoubleSide }), { cast: false, name: 'planks' });
  add(strip(graphDeck(G)), lam({ map: sheet, color: COLOURS.roof, emissive: COLOURS.roof, emissiveIntensity: 0.12, side: THREE.DoubleSide }), { name: 'decks' });
  add(strip(lipStrip(G, { len: 7, repeat: 4 })), lam({ map: stripes('#2b2320', '#ffc93c') }), { cast: false, name: 'lips' });
  const flag = checks('#2b2320', '#fbfaf4'), tape = stripes('#2f86c6', '#fbfaf4');
  for (const [d, map] of [[track.startAt, tape], [track.finishAt, flag]]) {
    add(strip(roadStrip(track, { from: d - 1.5, to: d + 1.5, lift: 0.06, repeat: 3 })), lam({ map }), { cast: false, name: 'line' });
    const q = pointOn(R0, d, 0), w = q.s.hw + 3, S = new Shape(), at = (l) => [q.x - Math.cos(q.h) * l, q.z + Math.sin(q.h) * l]; // an arch of two stacks of boxes and a beam, higher than the chase camera
    for (const k of [-1, 1]) { const [x, z] = at(k * w); [0, 1, 2].forEach((n) => S.box(x, q.s.y - 1.5 + n * 5, z, 4.2 - n * 0.5, 5, 4.2 - n * 0.5, q.h + (n - 1) * 0.12 * k, C(COLOURS.walls[(n * 3 + 1) % 5]), n === 1 ? { tile: CARD.label } : {})); }
    add(S.geometry(), card.mat, { name: 'arch' }); const m = map.clone(); m.repeat.set(map === flag ? 3 : 9, 1); const beam = add(new THREE.BoxGeometry(w * 2 + 4, 3, 1), lam({ map: m }), { name: 'beam' }); beam.position.set(q.x, q.s.y + 14.6, q.z); beam.rotation.y = q.h;
  }

  const said = signs(track); add(said.geometry, said.material, { name: 'signs' });

  const city = town(track); for (const s of city.squares) add(s.geometry(), card.both, { name: 'city' });
  const spots = treeSpots(track, city.list); trees(scene, card, spots);
  const go = moving(scene, track, card, city.freeway), puffy = clouds(scene), sky = makeSky(scene), lamps = lanterns(scene, track, { lamp: '#7a5c3c' });

  const gems = track.pickups.flat().map((q) => ({ p: new V3(q.x, q.y + 1.3, q.z), yaw: 0, s: 1.6 })), set = look.instanced(M.diamond, gems, { block: false, glow: true });
  const soft = lam({ color: '#fffaf0' }), ball = new THREE.SphereGeometry(1.5, 10, 8), puffs = Array.from({ length: 4 }, () => { const g = new THREE.Group(); for (const [x, z] of [[0, 0], [1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]]) { const m = new THREE.Mesh(ball, soft); m.position.set(x, 0, z); g.add(m); } g.visible = false; scene.add(g); return g; });

  // the time of day follows the player along the road
  let at = 0, held = false, last = null; const c1 = new THREE.Color(), dir = new V3(), d2 = new V3();
  const blend = (key, i, f, out) => out.set(DAY[i][key]).lerp(c1.set(DAY[i + 1][key]), f);
  function daylight(t, me) {
    const want = me && !held ? dayAt((me.progress * track.length - track.startAt) / (track.finishAt - track.startAt)) : at, dt = last === null ? 0 : clamp(t - last, 0, 0.1); last = t;
    at = Math.abs(want - at) > 0.35 ? want : at + (want - at) * Math.min(1, dt * 1.5); // a new race starts in the morning, at once
    const i = Math.min(1, Math.floor(at)), f = at - i, A = DAY[i], B = DAY[i + 1], n = (key) => mix(A[key], B[key], f);
    look.sun.intensity = n('sunK'); look.hemi.intensity = n('hemiK'); blend('sun', i, f, look.sun.color); blend('hemi', i, f, look.hemi.color); blend('under', i, f, look.hemi.groundColor); scene.environmentIntensity = n('env');
    [sky.low, sky.mid, sky.top].forEach((u, k) => u.value.set(A.sky[k]).lerp(c1.set(B.sky[k]), f)); blend('disc', i, f, sky.disc.value); sky.stars.value = n('stars'); sky.dir.value.copy(dir.set(...A.dir).normalize().lerp(d2.set(...B.dir).normalize(), f)).normalize();
    blend('fog', i, f, scene.fog.color); blend('cloud', i, f, puffy.material.color); card.light(n('lit')); lamps.light(n('lamp')); look.showSky(false);
  }
  return {
    blocks: city.list.length, pickups: set.count, rails,
    tick(t, pickups = [], karts = []) {
      gems.forEach((pl, n) => { pl.yaw = t * 2; pl.s = pickups[n] && pickups[n].away > 0 ? 1e-4 : 1.6; }); for (const im of set.meshes) placeInstances(im, gems);
      const down = karts.filter((k) => k.caught); puffs.forEach((m, n) => { const k = down[n]; m.visible = !!k; if (k) { m.position.set(k.x, k.y - 0.3, k.z); m.scale.setScalar(Math.min(1, 0.4 + Math.max(0, k.fall.t - (k.fall.caughtAt || 0)) / 0.25)); } });
      go.tick(t); daylight(t, karts[karts.length - 1]);
    },
    shown: (pickups) => pickups.filter((p) => !(p.away > 0)).length,
    get puffs() { return puffs.filter((m) => m.visible).length; },
    get day() { return at; }, set day(v) { held = v !== null; if (held) at = v; }, // null: follow the road again
    get grown() { return { trees: spots.length, ...city.stats, wheel: !!go.site, bowl: bowlAt(track) }; }, get lamps() { return lamps.n; },
  };
}
