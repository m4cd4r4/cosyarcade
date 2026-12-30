// Pebble Isle - the café drawn in code: the giant teapot outside and the room inside, in plain shapes. looks/feltcafe.js sews the same
// things in felt and keeps the same userData, which is what cafegame.js works with:
//   cafe   steam: [puffs over the spout]             cafePot    fill, spoon (turns about its own y), rim: the soup's height
//   cafeTable   plate, seat: Vector3 (the dish on the table; where whoever sits here sits)
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';
import { HOUSE_VIS } from './houseprops.js';

export const CAFE_VIS = {
  walls: { h: 4.9, t: 0.35 },
  pot: { r: 1.05, h: 1.15, base: 0.35, fill: 1.32, spoon: 2.2 },
  table: { r: 0.85, h: 0.95, z: 0.25, seatZ: -0.75, seatH: 0.55 },
  steam: { n: 5, ms: 3200, rise: 2.4, r: 0.3, at: [3.55, 3.2, 0] },     // puffs from the spout, one after another
  bowl: { r: 0.46, h: 0.3 },
};
const V = CAFE_VIS;
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
const put = (g, geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, r, 10);

export const POT_SIDE = [[0.001, 0], [1.75, 0.05], [2.25, 0.6], [2.45, 1.4], [2.3, 2.2], [1.75, 2.85], [1.05, 3.15], [0.95, 3.2]];
export const SPOUT = [[2.0, 0.95, 0], [2.75, 1.35, 0], [3.0, 2.2, 0], [3.5, 2.95, 0]], HANDLE = [[-2.1, 2.3, 0], [-3.05, 2.45, 0], [-3.25, 1.5, 0], [-2.9, 0.75, 0], [-2.2, 0.7, 0]];

// the steam: soft white puffs, moved by cafegame.js
export function addSteam(g) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  g.userData.steam = Array.from({ length: V.steam.n }, () => { const p = new THREE.Mesh(new THREE.SphereGeometry(V.steam.r, 12, 9), m); Object.assign(p.userData, { noToon: true, noOutline: true }); p.visible = false; g.add(p); return p; });
  return g;
}
export function buildCafe() {
  const g = new THREE.Group();
  put(g, lathe(POT_SIDE), 0xf27f60);
  put(g, new THREE.SphereGeometry(1.1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xfdf3df, 0, 3.1).scale.y = 0.55;
  put(g, new THREE.SphereGeometry(0.36, 16, 12), 0xefbd57, 0, 3.95);
  put(g, tube(SPOUT, 0.36), 0xfdf3df); put(g, tube(HANDLE, 0.24), 0xfdf3df);
  put(g, new THREE.CylinderGeometry(0.75, 0.75, 0.2, 24).rotateX(Math.PI / 2), 0x8f6046, 0, 1.3, 2.35); put(g, new THREE.BoxGeometry(1.5, 1.3, 0.2), 0x8f6046, 0, 0.65, 2.35);
  for (const s of [-1, 1]) put(g, new THREE.SphereGeometry(0.42, 16, 10), 0xffe9a8, s * 1.5, 1.75, 1.75);
  return addSteam(cartoon(g));
}

export function buildCafeShell({ room: R }) {
  const g = new THREE.Group(), H = V.walls.h, t = V.walls.t, w = R.x1 - R.x0, d = R.z1 - R.z0;
  put(g, new THREE.BoxGeometry(w + t * 2, 0.3, d + t), 0xe8c79a, 0, -0.15, t / 2);
  for (let i = 0; i < w; i++) if (i % 2) put(g, new THREE.BoxGeometry(1, 0.02, d), 0xf6dbb0, R.x0 + i + 0.5, 0.01);
  put(g, new THREE.BoxGeometry(w + t * 2, H, t), 0xbfe3dc, 0, H / 2, R.z0 - t / 2);
  for (const s of [-1, 1]) put(g, new THREE.BoxGeometry(t, H, d), 0xf7c8c0, s * (w + t) / 2, H / 2, 0);
  const gap = HOUSE_VIS.door.w / 2 + 0.2; for (const s of [-1, 1]) put(g, new THREE.BoxGeometry(w / 2 - gap, 0.6, t), 0xfdf3df, s * (w / 2 + gap) / 2, 0.3, R.z1 + t / 2);
  return cartoon(g);
}

export function buildCafePot() {
  const g = new THREE.Group(), P = V.pot;
  put(g, new THREE.CylinderGeometry(P.r * 1.12, P.r * 1.2, P.base, 24), 0x8f6046, 0, P.base / 2);
  put(g, new THREE.CylinderGeometry(P.r, P.r * 0.82, P.h, 28, 1, true), 0x46a39c, 0, P.base + P.h / 2).material.side = THREE.DoubleSide;
  put(g, new THREE.TorusGeometry(P.r, 0.1, 8, 28).rotateX(Math.PI / 2), 0xfdf3df, 0, P.base + P.h);
  return potParts(cartoon(g));
}
// what moves in either pot: the soup and the spoon
export function potParts(g, spoonMat = mat(0xd7a86c)) {
  const P = V.pot, fill = new THREE.Mesh(new THREE.CylinderGeometry(P.r * 0.95, P.r * 0.9, 0.12, 36), mat(0xffffff)), spoon = new THREE.Group();
  fill.userData.noOutline = true; fill.position.y = P.fill;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, P.spoon, 8), spoonMat); stick.position.set(0.5, P.fill + P.spoon / 2 - 0.35, 0); stick.rotation.z = -0.22; spoon.add(stick);
  g.add(cartoon(fill), cartoon(spoon)); fill.visible = spoon.visible = false;
  g.userData.fill = fill; g.userData.spoon = spoon;
  return g;
}

export function buildCafeShelf() {
  const g = new THREE.Group();
  for (const y of [0.55, 1.5]) put(g, new THREE.BoxGeometry(1.5, 0.12, 0.7), 0xd7a86c, 0, y);
  for (const s of [-1, 1]) put(g, new THREE.BoxGeometry(0.12, 2.1, 0.7), 0xd7a86c, s * 0.75, 1.05);
  [0xd9342f, 0xf58a1f, 0x9cc23a].forEach((c, i) => { for (const y of [0.8, 1.75]) put(g, new THREE.SphereGeometry(0.2, 12, 10), c, (i - 1) * 0.45, y, 0.05); });
  return cartoon(g);
}

export const tablePlaces = (g) => { const T = V.table; g.userData.plate = new THREE.Vector3(0, T.h + 0.06, T.z + 0.1); g.userData.seat = new THREE.Vector3(0, T.seatH, T.seatZ); return g; };
export function buildCafeTable(p) {
  const g = new THREE.Group(), T = V.table, cat = p.seat === 'cat';
  put(g, new THREE.CylinderGeometry(T.r, T.r, 0.12, 28), cat ? 0xefbd57 : 0xfdf3df, 0, T.h, T.z); put(g, new THREE.CylinderGeometry(0.14, 0.22, T.h, 12), 0xd7a86c, 0, T.h / 2, T.z);
  put(g, new THREE.CylinderGeometry(0.55, 0.6, T.seatH, 20), cat ? 0xc8506d : 0xbfa9de, 0, T.seatH / 2, T.seatZ);
  return tablePlaces(cartoon(g));
}

// A bowl of soup: { g, soup } (the soup wears the dish's pattern).
export function buildBowl() {
  const g = new THREE.Group(), B = V.bowl;
  put(g, lathe([[0.001, 0], [B.r * 0.5, 0], [B.r * 0.85, B.h * 0.45], [B.r, B.h], [B.r * 0.92, B.h], [B.r * 0.76, B.h * 0.5]], 24), 0xfdf3df).material.side = THREE.DoubleSide;
  cartoon(g);
  const soup = new THREE.Mesh(new THREE.CylinderGeometry(B.r * 0.9, B.r * 0.86, 0.05, 28), mat(0xfff3d6)); soup.position.y = B.h * 0.84; soup.userData.noOutline = true; g.add(cartoon(soup));
  g.userData.soup = soup;
  return g;
}
