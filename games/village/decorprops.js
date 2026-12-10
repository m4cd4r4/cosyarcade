// Pebble Isle - the furniture bought at Critter Village's swap stall, as it stands in the house (phase 5, slice 4), and
// the furniture chest it comes out of. Drawn in code (the stall's pictures are villageprops.js furnitureIcon; these keep
// their colours). Every builder returns a group standing on its own floor spot (y = 0 is the floor), facing +z (the room,
// the camera) at turn 0. Each piece fits inside TUNING.VILLAGE.PIECES[id].r, so a square holds any of them.
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';
import { merged, bx, cy } from './houseprops.js';

export const DECOR_VIS = {
  wood: 0xc98a4b, dark: 0xa86f3c, cream: 0xfff1d6, ink: 0x1b2a49,
  chair: { seat: 0xe8b46a },
  rug: { a: 0xd9534f, b: 0xfff1d6, w: 2.1, d: 1.4 },   // flat and walked over, so it may spread past its square's footprint
  lamp: { shade: 0xffd166, pole: 0x6a7282, glow: 0xfff1b0 },
  plant: { pot: 0xe07a5f, rim: 0xc9604a, leaf: [0x5cb85c, 0x7ccf6a, 0x4aa04a] },
  shelf: { books: [0x4a90c2, 0xd9534f, 0xffd166, 0x5cb85c, 0x9b6bd6, 0xe07a5f] },
  beanbag: { body: 0x9b6bd6, dent: 0x6f45ad },
  frame: { gold: 0xe0b04a, sky: 0x9fd8ff, hill: 0x5cb85c, sun: 0xffd166 },
  chest: { body: 0x8a5a32, lid: 0xa86f3c, band: 0xffd166, w: 1.2, h: 0.85, d: 0.8 },
  ring: { colour: 0xffffff, r: 0.66, w: 0.13, opacity: 0.95 },   // a free square while a piece is in the paw
};
const V = DECOR_VIS;

const BUILD = {
  chair() {
    return [bx(0.8, 0.12, 0.8, V.chair.seat, 0, 0.7, 0), bx(0.8, 0.8, 0.12, V.wood, 0, 1.16, -0.34),
      ...[[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].map(([x, z]) => bx(0.1, 0.66, 0.1, V.dark, x, 0.33, z)),
      bx(0.1, 0.6, 0.06, V.dark, -0.18, 1.16, -0.28), bx(0.1, 0.6, 0.06, V.dark, 0.18, 1.16, -0.28)];
  },
  table() {
    return [cy(0.62, 0.62, 0.1, V.wood, 0, 0.86, 0, 24), cy(0.08, 0.12, 0.82, V.dark, 0, 0.41, 0, 10), cy(0.4, 0.4, 0.06, V.dark, 0, 0.03, 0, 16),
      cy(0.12, 0.1, 0.2, 0xffffff, 0.15, 1.0, 0.1, 12), cy(0.16, 0.16, 0.08, 0xff8fa3, 0.15, 1.13, 0.1, 12)];
  },
  rug() {
    return [bx(V.rug.w, 0.04, V.rug.d, V.rug.a, 0, 0.02, 0), bx(V.rug.w * 0.72, 0.05, V.rug.d * 0.55, V.rug.b, 0, 0.03, 0), bx(V.rug.w * 0.3, 0.06, 0.08, V.rug.a, 0, 0.035, 0)];
  },
  lamp() {
    return [cy(0.32, 0.38, 0.1, V.dark, 0, 0.05, 0, 16), cy(0.05, 0.05, 1.4, V.lamp.pole, 0, 0.8, 0, 8)];
  },
  plant() {
    const L = V.plant.leaf, parts = [cy(0.34, 0.26, 0.55, V.plant.pot, 0, 0.28, 0, 16), cy(0.38, 0.38, 0.12, V.plant.rim, 0, 0.56, 0, 16)];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, g = new THREE.SphereGeometry(0.26, 10, 8).scale(0.6, 1.5, 0.6).rotateZ(Math.cos(a) * 0.5).rotateX(Math.sin(a) * 0.5).translate(Math.cos(a) * 0.17, 1.0, Math.sin(a) * 0.17);
      parts.push(paint(g, L[i % L.length]));
    }
    return parts;
  },
  shelf() {
    const B = V.shelf.books, parts = [bx(1.1, 1.9, 0.5, V.dark, 0, 0.95, 0), bx(0.96, 0.8, 0.06, V.cream, 0, 1.4, 0.2), bx(0.96, 0.8, 0.06, V.cream, 0, 0.5, 0.2)];
    for (const y of [0.12, 1.02]) { let x = -0.42; for (let i = 0; x < 0.38; i++) { const w = 0.12 + (i % 3) * 0.03; parts.push(bx(w, 0.6, 0.3, B[(i + (y > 0.5 ? 3 : 0)) % B.length], x + w / 2, y + 0.32, 0.1)); x += w + 0.03; } }
    return parts;
  },
  beanbag() {
    return [paint(new THREE.SphereGeometry(0.58, 18, 12).scale(1, 0.72, 1).translate(0, 0.4, 0), V.beanbag.body),
      paint(new THREE.SphereGeometry(0.34, 14, 8).scale(1, 0.4, 0.9).translate(0, 0.78, 0.06), V.beanbag.dent)];
  },
  frame() {
    // a big picture on an easel: the frame wider than the footprint (it stands above the floor, nothing to bump)
    return [bx(1.2, 1.3, 0.08, V.frame.gold, 0, 1.55, 0.05), bx(0.98, 1.08, 0.06, V.frame.sky, 0, 1.55, 0.1), bx(0.98, 0.42, 0.07, V.frame.hill, 0, 1.22, 0.11),
      paint(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 14).rotateX(Math.PI / 2).translate(0.26, 1.85, 0.14), V.frame.sun),
      bx(0.08, 1.7, 0.08, V.dark, -0.34, 0.85, -0.12), bx(0.08, 1.7, 0.08, V.dark, 0.34, 0.85, -0.12), bx(0.08, 1.5, 0.08, V.dark, 0, 0.72, -0.42), bx(1.0, 0.08, 0.14, V.dark, 0, 0.88, 0.02)];
  },
};
function paint(geo, colour) {
  const c = new THREE.Color(colour), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

// A piece of furniture (TUNING.VILLAGE.FURNITURE id), facing +z. The lamp's shade glows (its own material).
export function buildPiece(id) {
  const g = new THREE.Group();
  g.add(merged((BUILD[id] || BUILD.chair)()));
  if (id === 'lamp') {
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 0.45, 16), new THREE.MeshBasicMaterial({ color: V.lamp.shade }));
    shade.position.y = 1.62; g.add(shade);
  }
  if (id === 'rug') g.traverse((o) => { if (o.isMesh) o.userData.noOutline = true; });   // flat on the floor: no outline hull
  g.userData.piece = id;
  return id === 'rug' ? g : cartoon(g);
}

// The furniture chest (islands/house.js and upstairs.js `chest`): a wooden box with a lid that lifts and a gold band.
export function buildChest() {
  const C = V.chest, g = new THREE.Group();
  g.add(merged([bx(C.w, C.h, C.d, C.body, 0, C.h / 2, 0), bx(C.w + 0.04, 0.1, 0.08, C.band, 0, C.h * 0.55, C.d / 2), bx(0.16, 0.2, 0.06, C.band, 0, C.h * 0.75, C.d / 2 + 0.03)]));
  const lid = new THREE.Group();
  lid.position.set(0, C.h, -C.d / 2);
  const top = merged([bx(C.w + 0.06, 0.16, C.d + 0.06, C.lid, 0, 0.08, C.d / 2), bx(C.w + 0.08, 0.06, 0.1, C.band, 0, 0.1, C.d + 0.02)]);
  lid.add(top);
  g.add(lid);
  g.userData = { lid };
  return cartoon(g);
}
// The lid's angle (0 shut, 1 open): eased by decorgame.js while the chest's row is up or a piece goes in.
export function setLid(chest, k) { chest.userData.lid.rotation.x = -1.1 * k; }

// A soft ring on a free floor square, shown while a piece is in the paw (where it can go).
export function buildSquareRing() {
  const R = V.ring, m = new THREE.Mesh(new THREE.RingGeometry(R.r - R.w, R.r, 32), new THREE.MeshBasicMaterial({ color: R.colour, transparent: true, opacity: R.opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.userData.noOutline = true;
  return m;
}
