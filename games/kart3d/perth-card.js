// kart3d: the cardboard the Perth city road is made of (docs/kart3d/perth/PLAN.md): boxes
// with windows cut out by hand, shipping labels, parcel paper, painter's tape and the wavy edge of a torn box. All drawn here
// in code. Every still thing in the city shares one material, so a square of city is one draw call: each triangle says which
// tile of the one picture it wears (CARD), and its colour tints the board but never a window or a label.
import * as THREE from '../../vendor/three.module.js';
import { seeded } from './sim.js';

const TAU = Math.PI * 2;
export const CARD = { faces: [0, 1, 2], sheet: 3, label: 4, lamp: 5 }; // the tiles
const RECT = [[0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.25], [0.5, 0.25, 0.25, 0.25], [0.75, 0.25, 0.25, 0.25]]; // each one's place: left, bottom, wide, high
const WINDOWS = [[0.46, 0.5], [0.72, 0.36], [0.34, 0.66]]; // how much of its square a window fills, by face; eight by eight to a tile

export const COLOURS = {
  walls: ['#c4a27c', '#cfb08c', '#b8946c', '#c9a680', '#d9c0a0', '#bd9a74', '#ebe6dc', '#c4a27c', '#cfb08c', '#c77f68', '#7fa3ab'], roof: '#d6bb98', tape: '#e6cfa0', pale: '#f3ead8',
  park: '#93a45c', town: '#ddcfb4', shore: '#a88f6d', water: '#4fa3cf', trunk: '#dcc7a4', leaf: ['#6f8f46', '#86a552', '#577a45'],
  // the boxes in poster paint, by part of the road (districtAt in perth-town.js); their roofs, flaps and tape stay bare card
  paint: {
    towers: ['#e0604a', '#f2b63c', '#4f9fd6', '#43a58f', '#f4e8d0', '#f0917c', '#c4a27c'], quay: ['#f4e8d0', '#58b7c9', '#f6c955', '#f28f6b', '#6cb98d', '#4f8fc9'],
    river: ['#f3a2a0', '#8fcfb4', '#f7d873', '#8cbfe6', '#f8efdd', '#c4a27c'], path: ['#e8705c', '#f7d873', '#5fb3c4', '#f8efdd', '#a58fd0', '#7cc08a'],
  },
  kerbs: { park: ['#3f9b58', '#f9efd9'], towers: ['#e0483a', '#f9efd9'], quay: ['#1c9c9c', '#f9efd9'], river: ['#f0843a', '#f9efd9'], path: ['#ff5f8f', '#fff3dc'] },
  party: ['#d8574a', '#f0c04f', '#4c8fc9', '#f3ead8', '#5fa08f'],
};

function tex(w, h, draw, { colour = true } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
}
const fill = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const specks = (c, r, x, y, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 0 : 255; fill(c, x + r() * w, y + r() * h, 1 + r() * 2, 1 + r(), `rgba(${v},${v},${v},${r() * a})`); } };
const flutes = (c, x, y, w, h, every, a) => { for (let i = 0; i < w; i += every) fill(c, x + i, y, every * 0.44, h, `rgba(70,40,10,${a})`); };
const shape = (c, pts, x = 0, y = 0) => { c.beginPath(); for (const [a, b] of pts) c.lineTo(x + a, y + b); c.fill(); };

// The one picture, and beside it what each spot does: red, when its light comes on (0 never); green, that it is not the board
// itself (no tint); blue, how warm its light is.
function atlas() {
  const r = seeded(7), N = 1024, S = N / 8, boxes = [];
  const map = tex(2048, 2048, (c) => {
    WINDOWS.forEach(([ww, wh], k) => {
      const X = (k % 2) * N, Y = k > 1 ? N : 0; c.save(); c.beginPath(); c.rect(X, Y, N, N); c.clip();
      fill(c, X, Y, N, N, '#fff'); flutes(c, X, Y, N, N, 9.143, 0.075); specks(c, r, X, Y, N, N, 4000, 0.1);
      for (let i = 0; i < 64; i++) { // a hole cut with a knife: dark inside, the board's pale edge at the foot and one side, some with the flap left on
        const w = S * ww, h = S * wh, x = X + (i % 8) * S + (S - w) / 2, y = Y + (i >> 3) * S + (S - h) / 2, j = () => (r() - 0.5) * 6;
        boxes.push([x, y, w, h, r() < 0.6 ? 0.25 + r() * 0.7 : 0, r()]);
        c.fillStyle = '#4a2f1a'; shape(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => [a + j(), b + j()]));
        fill(c, x, y + h - 6, w, 7, '#f0d3a4'); fill(c, x + w - 5, y, 6, h, '#f0d3a4'); fill(c, x, y, w, 6, 'rgba(40,20,5,.35)');
        if (r() < 0.16) { c.fillStyle = '#e9c794'; shape(c, [[0, 0], [-w * 0.28, 7], [-w * 0.28, h + 7], [0, h]], x, y); c.strokeStyle = 'rgba(60,30,10,.4)'; c.lineWidth = 2; c.stroke(); }
      }
      c.restore();
    });
    fill(c, N, 1536, N, 512, '#fff'); flutes(c, N, 1536, N, 512, 8, 0.055); specks(c, r, N, 1536, N, 512, 4500, 0.09);
    c.save(); c.translate(N, N); // a shipping label: bars, lines, this way up, breakable
    fill(c, 0, 0, 512, 512, '#fbfaf4'); c.strokeStyle = '#20242c'; c.lineWidth = 7; c.strokeRect(12, 12, 488, 488); c.fillStyle = '#20242c';
    for (let x = 38; x < 286;) { const w = 3 + r() * 8; c.fillRect(x, 48, w, 176); x += w + 4 + r() * 6; }
    for (const y of [274, 324, 374, 424]) c.fillRect(38, y, 130 + r() * 118, 16);
    fill(c, 312, 40, 164, 430, '#d0402f'); c.fillStyle = '#fbfaf4';
    for (const x of [338, 402]) shape(c, [[24, 66], [52, 122], [34, 122], [34, 214], [14, 214], [14, 122], [-4, 122]], x, 0);
    c.beginPath(); c.moveTo(352, 262); c.lineTo(436, 262); c.quadraticCurveTo(434, 350, 402, 358); c.lineTo(402, 410); c.lineTo(428, 430); c.lineTo(360, 430); c.lineTo(386, 410); c.lineTo(386, 358); c.quadraticCurveTo(354, 350, 352, 262); c.fill();
    c.restore(); fill(c, 1536, N, 512, 512, '#8a5f3a');
    for (let i = 0; i < 16; i++) { c.fillStyle = '#fff2cf'; c.beginPath(); c.arc(1600 + (i % 4) * 128, N + 64 + (i >> 2) * 128, 46, 0, TAU); c.fill(); }
  });
  const aux = tex(1024, 1024, (c) => {
    fill(c, 0, 0, 1024, 1024, '#000');
    for (const [x, y, w, h, on, warm] of boxes) { fill(c, (x - 4) / 2, (y - 4) / 2, (w + 8) / 2, (h + 10) / 2, '#0f0'); fill(c, x / 2, y / 2, w / 2, h / 2, `rgb(${Math.round(on * 255)},255,${Math.round(warm * 255)})`); }
    fill(c, 512, 512, 256, 256, '#0f0');
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgb(60,255,255)'; c.beginPath(); c.arc(800 + (i % 4) * 64, 544 + (i >> 2) * 64, 23, 0, TAU); c.fill(); }
  }, { colour: false });
  return { map, aux };
}

// The material: { mat, both, light(k) }. `both` is the same, seen from both sides. light: 0 no window lit, 1 all that will be.
export function cardboard() {
  const { map, aux } = atlas(), lit = { value: 0 }, rects = RECT.map((q) => `vec4(${q.map((v) => v.toFixed(3)).join(',')})`).join(',');
  const make = (side) => {
    const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, side });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uAux = { value: aux }; sh.uniforms.uLit = lit;
      sh.vertexShader = `attribute float tile; varying float vTile;
        ${sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vTile = tile;`)}`;
      sh.fragmentShader = `uniform sampler2D uAux; uniform float uLit; varying float vTile; vec4 board;
        const vec4 RECT[${RECT.length}] = vec4[${RECT.length}](${rects});
        ${sh.fragmentShader
    .replace('#include <map_fragment>', `{ vec4 q = RECT[int(vTile + 0.5)]; vec2 at = q.xy + fract(vMapUv) * q.zw, gx = dFdx(vMapUv) * q.zw, gy = dFdy(vMapUv) * q.zw;
          diffuseColor *= textureGrad(map, at, gx, gy); board = textureGrad(uAux, at, gx, gy); }`)
    .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vColor, vec3(1.0), board.g);')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += step(0.04, board.r) * smoothstep(board.r - 0.12, board.r, uLit) * mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.72, 0.34), board.b) * 1.25;')}`;
    };
    m.customProgramCacheKey = () => 'perth-card'; return m;
  };
  return { mat: make(THREE.FrontSide), both: make(THREE.DoubleSide), light(k) { lit.value = k; } };
}

export const sheetTex = () => tex(512, 512, (c, w, h) => { const r = seeded(3); fill(c, 0, 0, w, h, '#fff'); flutes(c, 0, 0, w, h, 8, 0.055); specks(c, r, 0, 0, w, h, 2600, 0.09); });
export const roadTex = () => tex(512, 512, (c, w, h) => { // brown parcel paper, blue painter's tape each side, a printed "this way up"
  const r = seeded(5); fill(c, 0, 0, w, h, '#a5845f'); for (let y = 0; y < h; y += 7.111) fill(c, 0, y, w, 3, 'rgba(60,32,8,.07)'); specks(c, r, 0, 0, w, h, 3000, 0.1);
  for (const x of [16, 470]) { fill(c, x, 0, 26, h, '#2f86c6'); for (let y = 0; y < h; y += 8) fill(c, x, y, 26, 3, 'rgba(255,255,255,.13)'); }
  c.fillStyle = 'rgba(70,34,16,.55)'; for (const x of [212, 268]) shape(c, [[16, 190], [40, 226], [24, 226], [24, 300], [8, 300], [8, 226], [-8, 226]], x, 0); c.fillRect(200, 310, 112, 9);
});
export const kerbTex = ([a, b]) => tex(64, 256, (c, w, h) => { // the torn edge of a box, painted in blocks of two colours along the road
  fill(c, 0, 0, w, 128, a); fill(c, 0, 128, w, 128, b); c.lineWidth = 6; c.strokeStyle = 'rgba(70,35,10,.28)'; c.beginPath(); for (let y = -8; y <= 264; y += 2) c.lineTo(32 + Math.sin((y / 16) * TAU) * 15, y); c.stroke(); for (const x of [0, 56]) fill(c, x, 0, 8, h, 'rgba(255,255,255,.3)');
});
export const waterTex = () => tex(512, 512, (c, w, h) => { fill(c, 0, 0, w, h, '#e8f1f5'); c.lineWidth = 5; for (let y = 0; y < h; y += 64) for (const [up, col] of [[0, '#ffffff'], [6, 'rgba(20,70,120,.22)']]) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + 20 + up + Math.sin((x / 128) * TAU + y) * 11); c.strokeStyle = col; c.stroke(); } });
export const stripes = (a, b) => tex(64, 64, (c) => { fill(c, 0, 0, 64, 64, b); c.fillStyle = a; for (const x of [-64, 0, 64]) shape(c, [[0, 64], [32, 64], [96, 0], [64, 0]], x, 0); });
export const checks = (a, b) => tex(64, 16, (c) => { for (let i = 0; i < 16; i++) fill(c, (i % 8) * 8, (i >> 3) * 8, 8, 8, (i + (i >> 3)) % 2 ? a : b); });

// Triangles gathered one by one, each turned to face the way it is told to, each wearing a tile.
export class Shape {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.k = []; }
  tri(a, b, c, n, ua, ub, uc, col, tile = CARD.sheet) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
    if ((y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    this.p.push(...a, ...b, ...c); this.n.push(...n, ...n, ...n); this.u.push(...ua, ...ub, ...uc);
    for (let i = 0; i < 3; i++) { this.c.push(col.r, col.g, col.b); this.k.push(tile); }
  }
  quad(a, b, c, d, n, [ua, ub, uc, ud], col, tile) { this.tri(a, b, c, n, ua, ub, uc, col, tile); this.tri(a, c, d, n, ua, uc, ud, col, tile); }
  // A box standing on the middle of its foot: w across, d along yaw. tile: what its front and back wear, once, whole.
  box(x, y, z, w, h, d, yaw, col, { tile, lid = true, base = false } = {}) {
    const s = Math.sin(yaw), k = Math.cos(yaw), P = (a, b, c) => [x + a * k + c * s, y + b, z - a * s + c * k], N = (a, b, c) => [a * k + c * s, b, -a * s + c * k];
    const W = w / 2, D = d / 2, own = (a, b) => [[0, 0], [a / 10, 0], [a / 10, b / 5], [0, b / 5]], U = (a, b) => (tile === undefined ? own(a, b) : WHOLE);
    this.quad(P(-W, 0, D), P(W, 0, D), P(W, h, D), P(-W, h, D), N(0, 0, 1), U(w, h), col, tile); this.quad(P(W, 0, -D), P(-W, 0, -D), P(-W, h, -D), P(W, h, -D), N(0, 0, -1), U(w, h), col, tile);
    this.quad(P(W, 0, D), P(W, 0, -D), P(W, h, -D), P(W, h, D), N(1, 0, 0), own(d, h), col); this.quad(P(-W, 0, -D), P(-W, 0, D), P(-W, h, D), P(-W, h, -D), N(-1, 0, 0), own(d, h), col);
    if (lid) this.quad(P(-W, h, D), P(W, h, D), P(W, h, -D), P(-W, h, -D), [0, 1, 0], own(w, d), col);
    if (base) this.quad(P(-W, 0, D), P(W, 0, D), P(W, 0, -D), P(-W, 0, -D), [0, -1, 0], own(w, d), col);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['tile', this.k, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    return g;
  }
}
export const WHOLE = [[0.002, 0.002], [0.998, 0.002], [0.998, 0.998], [0.002, 0.998]]; // a tile once over, a hair in from its edges
