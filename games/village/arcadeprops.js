// Pebble Isle - the arcade machine on Games Isle, drawn in code: its measures, the picture on its screen, and the machine in plain
// shapes. looks/woodarcade.js makes the same machine in painted wood. Both keep userData.arcade = { screen }, a mesh whose picture
// arcadegame.js redraws with drawScreen().
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';

export const ARCADE_VIS = {
  wide: 2.3, board: 0.17,                                   // from side to side, and how thick each side is
  // the side boards' outline: [towards the viewer, up], from the back foot round the front
  side: [[-0.95, 0], [0.85, 0], [0.85, 1.12], [1.16, 1.3], [1.16, 1.5], [0.5, 1.8], [0.1, 3.3], [0.66, 3.42], [0.66, 4.0], [-0.55, 4.12], [-0.95, 3.8]],
  deck: { z: 0.83, y: 1.63, tilt: 0.427, deep: 0.74 },      // the board with the stick and the buttons
  screen: { z: 0.29, y: 2.56, tilt: -0.26, w: 1.72, h: 1.29 },   // its middle, leaning back towards the camera
  sign: { z: 0.6, y: 3.71, h: 0.52 },
  px: [128, 96],
};
// Small pictures in squares: a letter is a colour, a dot is nothing.
export const SPRITE = {
  cat: ['a....a.', 'aa..aa.', 'aaaaaa.', 'aeaaea.', 'aannaa.', '.aaaa.a', '.aaaaaa', '.a..a..'],
  face: ['a.....a', 'aa...aa', 'aaaaaaa', 'aeaaaea', 'aaanaaa', '.aaaaa.'],
  heart: ['.h.h.', 'hhhhh', 'hhhhh', '.hhh.', '..h..'],
};
const HUES = { h: '#e0483f', e: '#14122b', n: '#ee86a8' };

export function newScreen() {
  const [w, h] = ARCADE_VIS.px, c = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h); c.width = w; c.height = h;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.userData.once = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ARCADE_VIS.screen.w, ARCADE_VIS.screen.h), new THREE.MeshBasicMaterial({ map }));
  Object.assign(m.userData, { noToon: true, noOutline: true });
  const S = ARCADE_VIS.screen; m.position.set(0, S.y, S.z); m.rotation.x = S.tilt;
  drawScreen(m, 0, false); return m;
}
// n: which picture, eight a second. From the smooth world the screen shows a game in squares; from the squares it shows the smooth world.
export function drawScreen(m, n, inside, coat = { main: '#e79a45', eye: '#14122b' }) {
  const c = m.material.map.image, d = c.getContext('2d'), [W, H] = ARCADE_VIS.px; if (!d) return;
  if (inside) smoothPicture(d, W, H, n, coat); else squarePicture(d, W, H, n, coat);
  m.material.map.needsUpdate = true;
}
function sprite(d, rows, x, y, s, a, eye) { rows.forEach((row, j) => [...row].forEach((k, i) => { if (k === '.') return; d.fillStyle = k === 'a' ? a : k === 'e' ? eye : HUES[k]; d.fillRect(x + i * s, y + j * s, s, s); })); }
const light = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10; };
// A cat runs along the ground and hops over the gaps to a heart.
function squarePicture(d, W, H, n, coat) {
  const s = 4, step = 8, loop = 8, at = n % loop, main = light(coat.main) < 60 ? '#565a86' : coat.main;
  d.fillStyle = '#231f45'; d.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { d.fillStyle = i % 3 ? '#565a86' : '#fdeb83'; d.fillRect((((i * 37 - n * (i % 2 ? 1 : 2)) % 128) + 128) % 128 & ~1, (i * 23) % 52, 2, 2); }
  for (let i = -1; i < 4; i++) { const x = i * 64 - at * step; d.fillStyle = '#57a83e'; d.fillRect(x, 76, 44, 6); d.fillStyle = '#8a4f45'; d.fillRect(x, 82, 44, 14); d.fillStyle = '#5f3545'; for (let k = 0; k < 4; k++) d.fillRect(x + 4 + k * 11, 86 + (k % 2) * 4, 4, 4); if (at < 4 || i > 0) sprite(d, SPRITE.heart, x + 42, 34, s, '', ''); }
  const jump = [0, 10, 18, 22, 18, 10, 0, 0][(at + 6) % loop];
  sprite(d, SPRITE.cat, 28, 44 - jump, s, main, light(coat.main) < 60 ? '#fdeb83' : '#14122b');
}
function smoothPicture(d, W, H, n, coat) {
  const g = d.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#86d0f5'); g.addColorStop(1, '#fbe8bd'); d.fillStyle = g; d.fillRect(0, 0, W, H);
  const oval = (x, y, a, b, hex) => { d.fillStyle = hex; d.beginPath(); d.ellipse(x, y, a, b, 0, 0, Math.PI * 2); d.fill(); }, bob = Math.sin(n * 0.8) * 2, y = 54 + bob;
  oval(106, 18, 11, 11, '#f9c440'); oval(30, 104, 60, 26, '#93cb4a'); oval(100, 106, 56, 24, '#57a83e');
  for (const s of [-1, 1]) { d.fillStyle = coat.main; d.beginPath(); d.moveTo(64 + s * 30, y - 6); d.lineTo(64 + s * 27, y - 38); d.lineTo(64 + s * 5, y - 22); d.fill(); }
  oval(64, y, 32, 26, coat.main); oval(64, y + 11, 13, 9, '#fffaf0');
  for (const s of [-1, 1]) { oval(64 + s * 13, y - 3, 6.5, n % 24 === 0 ? 1 : 7.5, '#ffffff'); if (n % 24) oval(64 + s * 12, y - 2, 3.6, 5, '#14122b'); }
  oval(64, y + 6, 4, 2.8, '#ee86a8');
}

// ---------------------------------------------------------------- the machine in plain shapes
export function buildArcade() {
  const g = new THREE.Group(), V = ARCADE_VIS, mat = (c) => new THREE.MeshLambertMaterial({ color: c }), W = V.wide - V.board * 2;
  const put = (geo, c, x = 0, y = 0, z = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; };
  const side = new THREE.Shape(); V.side.forEach(([z, y], i) => side[i ? 'lineTo' : 'moveTo'](z, y));
  for (const s of [-1, 1]) { const m = put(new THREE.ExtrudeGeometry(side, { depth: V.board, bevelEnabled: false }).translate(0, 0, -V.board / 2), 0x3b80cf, s * (V.wide - V.board) / 2); m.rotation.y = -Math.PI / 2; }
  put(new THREE.BoxGeometry(W, 1.1, 0.1), 0xf7c53d, 0, 0.6, 0.74); put(new THREE.BoxGeometry(W, 0.2, 0.1), 0xe0483a, 0, 1.38, 1.06);
  put(new THREE.BoxGeometry(W, 0.1, V.deck.deep), 0xfdf1d8, 0, V.deck.y, V.deck.z, V.deck.tilt);
  put(new THREE.BoxGeometry(W, 1.56, 0.1), 0x28467f, 0, V.screen.y, V.screen.z - 0.07, V.screen.tilt); put(new THREE.BoxGeometry(W, V.sign.h, 0.12), 0xf193ab, 0, V.sign.y, V.sign.z - 0.08);
  put(new THREE.BoxGeometry(W, 0.1, 1.2), 0x3b80cf, 0, 4.0, 0.02, 0.1); put(new THREE.BoxGeometry(W, 3.8, 0.1), 0x3b80cf, 0, 1.95, -0.86);
  put(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), 0x8a5836, -0.5, 1.85, 0.84); put(new THREE.SphereGeometry(0.15, 14, 10), 0xe0483a, -0.5, 2.1, 0.84);
  [0xf7c53d, 0x58ab55, 0xe0483a, 0x7cc6e6].forEach((c, i) => put(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 14), c, 0.18 + (i % 2) * 0.34, i < 2 ? 1.81 : 1.7, i < 2 ? 0.68 : 0.94, V.deck.tilt));
  cartoon(g); const screen = newScreen(); g.add(screen); g.userData.arcade = { screen };
  return g;
}
