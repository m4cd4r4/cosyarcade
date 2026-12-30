// Pebble Isle - Critter Village's props, drawn in code (phase 5): a resident's hut, and the little fenced plot that
// stands where a critter has still to move in. The critters themselves are the shared cast (shared/cast build3D),
// built in villagegame.js. Visual numbers live here (VILLAGE_VIS), not in game.js VIS: game.js is long enough.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { cartoon } from '../../shared/toon.js';
import { HOUSE_PATH } from '../../shared/home-icon.js';

export const VILLAGE_VIS = {
  hut: {
    wallR: 1.7, wallH: 1.9, wall: 0xfff1d6, seg: 18,          // round cream walls
    roofR: 2.15, roofH: 1.7, overhang: 0.05,                    // a cone roof in the critter's own colour
    door: { w: 0.95, h: 1.35, d: 0.18, colour: 0x8a5a32 },      // on the south side, facing the viewer
    window: { r: 0.26, colour: 0x9fd8ff, frame: 0xffffff, y: 1.25, a: 0.75 },   // a round window either side of the door, this far round (radians)
    step: { w: 1.3, d: 0.6, h: 0.12, colour: 0xc9a27a },
    roofs: { quokka: 0xe07a5f, kookaburra: 0x4a90c2, emu: 0x6aa84f, kangaroo: 0xd99a3a, magpie: 0x4b4a5e, goanna: 0x46a39c, swan: 0x9b86c9 },    // each critter's roof colour
  },
  plot: {
    r: 1.6, posts: 10, postR: 0.09, postH: 0.55, post: 0xffffff,         // a ring of little white posts round soil
    soil: 0x9b7653, sign: { h: 1.2, r: 0.42, pic: '💗', board: 0xffffff, pole: 0x8a5a32 },   // a heart sign in the middle: someone is coming
  },
  // the porch each resident stands on, in front of its door: raised, so the cat standing in front of it (the camera looks
  // north over the cat's shoulder) does not hide it
  porch: { r: 0.95, h: 0.8, top: 0xd9a05b, side: 0xb9803f },
  // how tall each resident stands (world units; the cat is about 1.9): the cast's own sizes differ, so each is scaled to this
  heights: { quokka: 1.8, kookaburra: 1.6, emu: 2.7, kangaroo: 2.5, magpie: 1.5, goanna: 1.15, swan: 2.1 },
};

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

// A round picture on a board: an emoji drawn into a canvas texture (a font glyph, offline; the arcade's stickers are the
// same). Faces +z and -z. Used by the plot's heart sign and the dock's where-it-goes sign (dock.js).
export function pictureDisc(pic, r, board = 0xffffff) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#' + board.toString(16).padStart(6, '0'); x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  x.font = '92px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (pic === '🏠') {   // home: the same yellow house as every Home button (shared/home-icon.js), not the device emoji
    x.save(); x.translate(64 - 12 * 3.6, 68 - 12.5 * 3.6); x.scale(3.6, 3.6);
    x.fillStyle = '#ffd23f'; x.strokeStyle = '#5a2d0c'; x.lineWidth = 2; x.lineJoin = 'round';
    const p = new Path2D(HOUSE_PATH); x.fill(p); x.stroke(p); x.restore();
  } else x.fillText(pic, 64, 70);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.once = true;
  const g = new THREE.Group();
  const both = [new THREE.CircleGeometry(r, 28).translate(0, 0, 0.04), new THREE.CircleGeometry(r, 28).translate(0, 0, 0.04).rotateY(Math.PI)];   // the picture on both sides: the view turns
  const face = new THREE.Mesh(mergeGeometries(both), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); both.forEach((geo) => geo.dispose());
  face.userData.noToon = true; face.userData.noOutline = true;   // drawn flat as painted, no toon bands, no outline hull
  const back = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.07, 28), mat(0x1b2a49));
  back.rotation.x = Math.PI / 2;
  g.add(back, face);
  return g;
}

// The porch a resident stands on (prop kind 'resident'): a round wooden deck. villagegame.js builds the critter onto it
// once it has moved in, and hides the porch before (a plot has none).
export function buildPorch() {
  const P = VILLAGE_VIS.porch, g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(P.r, P.r * 1.06, P.h, 20), [mat(P.side), mat(P.top), mat(P.top)]);
  deck.position.y = P.h / 2;
  g.add(cartoon(deck));
  return g;
}

// The swan's pond, plain: a low blue cushion of water in a ring of stones.
export function buildPond(p) {
  const g = new THREE.Group(), water = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, 0.16, 32), mat(0x7fd0ec)); water.position.y = 0.08; g.add(water);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, s = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 7), mat(i % 2 ? 0xd8dbe2 : 0xb9bec9)); s.scale.y = 0.55; s.position.set(Math.cos(a) * p.r, 0.1, Math.sin(a) * p.r); g.add(s); }
  return cartoon(g);
}

// The hut for prop p (p.resident names whose it is). Returns a group whose userData.hut and userData.plot are the two
// looks: villagegame.js shows the hut once the critter lives here and the plot before.
export function buildHut(p) {
  const H = VILLAGE_VIS.hut, P = VILLAGE_VIS.plot, g = new THREE.Group();
  const hut = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(H.wallR, H.wallR * 1.04, H.wallH, H.seg), mat(H.wall));
  wall.position.y = H.wallH / 2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(H.roofR, H.roofH, H.seg), mat(H.roofs[p.resident] ?? 0xe07a5f));
  roof.position.y = H.wallH + H.roofH / 2 - H.overhang;
  const door = new THREE.Mesh(new THREE.BoxGeometry(H.door.w, H.door.h, H.door.d), mat(H.door.colour));
  door.position.set(0, H.door.h / 2, H.wallR - H.door.d * 0.2);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(0xffd400));
  knob.position.set(H.door.w * 0.3, H.door.h * 0.5, H.wallR + H.door.d * 0.35);
  const step = new THREE.Mesh(new THREE.BoxGeometry(H.step.w, H.step.h, H.step.d), mat(H.step.colour));
  step.position.set(0, H.step.h / 2, H.wallR + H.step.d / 2);
  hut.add(wall, roof, door, knob, step);
  for (const s of [-1, 1]) {
    const a = s * H.window.a, x = Math.sin(a) * H.wallR, z = Math.cos(a) * H.wallR;
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(H.window.r * 1.25, H.window.r * 1.25, 0.08, 18), mat(H.window.frame));
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(H.window.r, H.window.r, 0.1, 18), mat(H.window.colour));
    for (const m of [frame, glass]) { m.rotation.x = Math.PI / 2; m.rotation.z = -a; m.position.set(x, H.window.y, z); }
    glass.position.multiplyScalar(1.01); glass.position.y = H.window.y;
    hut.add(frame, glass);
  }
  const plot = new THREE.Group();
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(P.r, P.r, 0.1, 24), mat(P.soil));
  soil.position.y = 0.05; plot.add(soil);
  for (let i = 0; i < P.posts; i++) {
    const a = (i / P.posts) * Math.PI * 2, post = new THREE.Mesh(new THREE.CylinderGeometry(P.postR, P.postR, P.postH, 6), mat(P.post));
    post.position.set(Math.cos(a) * P.r, P.postH / 2, Math.sin(a) * P.r); plot.add(post);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, P.sign.h, 6), mat(P.sign.pole));
  pole.position.y = P.sign.h / 2; plot.add(pole);
  const sign = pictureDisc(P.sign.pic, P.sign.r, P.sign.board);
  sign.position.set(0, P.sign.h + P.sign.r * 0.7, 0.08); plot.add(sign);
  g.add(cartoon(hut), cartoon(plot));
  g.userData.hut = g.children[0]; g.userData.plot = g.children[1];
  return g;
}

// ------------------------------------------------------------------ the swap stall (slice 2) --
// A market stall: a wooden counter (front to the viewer, +z) under a striped awning on four posts, a chair-picture sign
// on top (what it trades in). The buddy cat stands behind the counter (swapgame.js adds it).
export const SWAP_VIS = {
  counter: { w: 3.0, d: 1.0, h: 1.05, top: 0xc98a4b, front: 0xe8b46a, trim: 0x8a5a32 },
  posts: { r: 0.09, colour: 0xffffff },
  awning: { w: 3.5, d: 1.8, y: 3.3, tilt: 0.14, stripes: 7, colours: [0x4fb3a9, 0xfff8e8] },   // teal and cream stripes, tipped to the front; high, so the camera (above and south) sees the buddy under it
  sign: { pic: '🪑', r: 0.5, y: 4.05 },
  buddy: { z: -0.95, y: 0.4, scale: 1 },   // the buddy cat stands this far behind the counter's middle, on a step this high (its head and shoulders over the counter)
};
export function buildSwapStall() {
  const S = SWAP_VIS, g = new THREE.Group(), C = S.counter;
  const body = new THREE.Mesh(new THREE.BoxGeometry(C.w, C.h, C.d), [mat(C.front), mat(C.front), mat(C.top), mat(C.top), mat(C.front), mat(C.front)]);
  body.position.y = C.h / 2;
  const top = new THREE.Mesh(new THREE.BoxGeometry(C.w + 0.2, 0.12, C.d + 0.2), mat(C.top));
  top.position.y = C.h + 0.06;
  const plank = new THREE.Mesh(new THREE.BoxGeometry(C.w * 0.92, 0.12, 0.05), mat(C.trim));
  plank.position.set(0, C.h * 0.5, C.d / 2 + 0.03);
  g.add(body, top, plank);
  const A = S.awning;
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const h = A.y - (z > 0 ? Math.sin(A.tilt) * A.d * 0.5 : -Math.sin(A.tilt) * A.d * 0.5);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(S.posts.r, S.posts.r, h, 8), mat(S.posts.colour));
    post.position.set(x * (A.w / 2 - 0.15), h / 2, z * (A.d / 2 - 0.15));
    g.add(post);
  }
  const awning = new THREE.Group(), sw = A.w / A.stripes;
  for (let i = 0; i < A.stripes; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.1, A.d), mat(A.colours[i % 2]));
    s.position.x = -A.w / 2 + sw * (i + 0.5);
    awning.add(s);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.32, 0.06), mat(A.colours[i % 2]));   // a scalloped edge hanging at the front
    flap.position.set(s.position.x, -0.16, A.d / 2);
    awning.add(flap);
  }
  awning.position.y = A.y; awning.rotation.x = A.tilt;
  g.add(awning);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), mat(C.trim));
  pole.position.set(0, A.y + 0.35, -0.2);
  g.add(pole);
  const all = cartoon(g);
  const sign = pictureDisc(S.sign.pic, S.sign.r);
  sign.position.set(0, S.sign.y, -0.15);
  all.add(cartoon(sign));
  return all;
}

// The furniture as pictures (svg drawn in code, no words): the stall's row, the hand, the bag. Faces the viewer.
const INK = '#1b2a49';
export const FURNITURE_TINT = { chair: '#c98a4b', table: '#a86f3c', rug: '#d9534f', lamp: '#ffd166', plant: '#5cb85c', shelf: '#8a5a32', beanbag: '#9b6bd6', frame: '#e0b04a' };
const SVG = {
  chair: `<path d="M18 8 h26 v26 h-26 Z" fill="#c98a4b"/><path d="M14 32 h36 v8 h-36 Z" fill="#e8b46a"/><path d="M16 40 v18 M48 40 v18 M22 40 v12 M42 40 v12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M18 8 h26 v26 h-26 Z M14 32 h36 v8 h-36 Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M24 14 v14 M31 14 v14 M38 14 v14" stroke="${INK}" stroke-width="2.5"/>`,
  table: `<path d="M6 20 h52 v9 h-52 Z" fill="#c98a4b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M12 29 v28 M52 29 v28" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M12 29 v28 M52 29 v28" stroke="#a86f3c" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="14" r="5" fill="#ff8fa3" stroke="${INK}" stroke-width="2.5"/>`,
  rug: `<path d="M8 22 h48 v24 h-48 Z" fill="#d9534f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M14 28 h36 v12 h-36 Z" fill="#fff1d6" stroke="${INK}" stroke-width="2"/><path d="M26 34 h12" stroke="#d9534f" stroke-width="4" stroke-linecap="round"/><path d="M8 22 l-4 0 M8 30 l-4 0 M8 38 l-4 0 M8 46 l-4 0 M56 22 l4 0 M56 30 l4 0 M56 38 l4 0 M56 46 l4 0" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  lamp: `<path d="M20 8 h24 l8 22 h-40 Z" fill="#ffd166" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M32 30 v20" stroke="${INK}" stroke-width="4"/><path d="M20 50 h24 l3 8 h-30 Z" fill="#a86f3c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M26 14 l-4 12" stroke="#fff8e8" stroke-width="3" stroke-linecap="round"/>`,
  plant: `<path d="M32 36 C20 30 12 18 16 8 C26 12 32 24 32 36 Z" fill="#5cb85c" stroke="${INK}" stroke-width="2.5"/><path d="M32 36 C44 30 52 18 48 8 C38 12 32 24 32 36 Z" fill="#7ccf6a" stroke="${INK}" stroke-width="2.5"/><path d="M32 36 C30 26 30 14 32 6 C34 14 34 26 32 36 Z" fill="#4aa04a" stroke="${INK}" stroke-width="2.5"/><path d="M18 36 h28 l-4 22 h-20 Z" fill="#e07a5f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M16 36 h32 v6 h-32 Z" fill="#c9604a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  shelf: `<path d="M12 6 h40 v52 h-40 Z" fill="#a86f3c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M16 10 h32 v20 h-32 Z M16 34 h32 v20 h-32 Z" fill="#fff1d6"/><path d="M19 12 h5 v18 h-5 Z" fill="#4a90c2"/><path d="M25 14 h5 v16 h-5 Z" fill="#d9534f"/><path d="M31 12 h4 v18 h-4 Z" fill="#ffd166"/><path d="M19 38 h6 v16 h-6 Z" fill="#5cb85c"/><path d="M26 36 h5 v18 h-5 Z" fill="#9b6bd6"/><path d="M38 44 a5 5 0 1 0 0.1 0 Z" fill="#e07a5f"/><path d="M16 10 h32 v20 h-32 Z M16 34 h32 v20 h-32 Z" fill="none" stroke="${INK}" stroke-width="2.5"/>`,
  beanbag: `<ellipse cx="32" cy="56" rx="25" ry="4" fill="#1b2a49" opacity="0.18"/><path d="M8 53 C3 41 9 27 21 23 C25 14 41 12 47 21 C57 27 61 43 56 53 C47 59 17 59 8 53 Z" fill="#9b6bd6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M15 36 C23 45 41 45 50 34 C42 39 24 40 15 36 Z" fill="#6f45ad"/><path d="M33 16 C30 28 31 42 33 56" fill="none" stroke="#c8a6f0" stroke-width="2.5" stroke-dasharray="3 4"/><ellipse cx="24" cy="27" rx="6" ry="3" fill="#d9c4f5" transform="rotate(-25 24 27)"/>`,
  frame: `<path d="M10 8 h44 v48 h-44 Z" fill="#e0b04a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M17 15 h30 v34 h-30 Z" fill="#9fd8ff" stroke="${INK}" stroke-width="2"/><path d="M17 49 L27 34 L33 42 L39 33 L47 49 Z" fill="#5cb85c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="40" cy="22" r="4" fill="#ffd166" stroke="${INK}" stroke-width="1.5"/>`,
};
export function furnitureIcon(id, px = 52) {
  return `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true">${SVG[id] || SVG.chair}</svg>`;
}
