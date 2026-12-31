// kart3d: Meadow Isle made of one stuff (docs/kart3d/PROJECT-PLAN.md, "New looks"): felt and wool, cut paper, or painted
// wood. ?style=felt | paper | wood on ?track=wake; without it the level looks as it did. Looks only: the road, the walls
// and every rule are the sim's. Everything is drawn in code, no files. wake-scene.js calls these in place of sky-road.js.
// Each look keeps off docs/factory/PLAN.md's generic list: no grey road, yellow dashes, white edge line, red and white
// kerbs, coloured block walls, low-poly green trees, pale blue sky, or islands floating in the air.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { graphRoad, graphSkirt, graphDeck, lipStrip, walledAt, railAt, roadStrip } from './strips.js';
import { blobOutline } from './sky.js';
import { canvasTexture, placeInstances } from './look-apply.js';
import { pointOn } from './graph.js';
import { seeded } from './sim.js';
import { VIS } from './power-vis.js';
import { SPEED } from './speed-lines.js';
import { flatTwin } from './loader.js';

const TABLE = -45; // the table, quilt or paper sea everything stands on
const V3 = THREE.Vector3, TAU = Math.PI * 2;

// ---------------------------------------------------------------- the stuff: a grain over any material, from its own shape
// tex: a grey picture round 0.5; scale: how many repeats a metre; amt: how strong; fuzz: a soft pale rim, as wool has.
export function stuff(mat, { tex, scale = 0.3, amt = 0.3, fuzz = 0 }) {
  if (mat.userData.stuff || mat.isShaderMaterial) return mat;
  mat.userData.stuff = true;
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (was) was.call(mat, sh, r);
    Object.assign(sh.uniforms, { uGrain: { value: tex }, uGrainK: { value: new THREE.Vector3(scale, amt, fuzz) } });
    sh.vertexShader = 'varying vec3 vGp, vGn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vGn = normal;');
    sh.fragmentShader = 'varying vec3 vGp, vGn; uniform sampler2D uGrain; uniform vec3 uGrainK;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 w = pow(abs(normalize(vGn)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 p = vGp * uGrainK.x;
          float g = texture2D(uGrain, p.zy).r * w.x + texture2D(uGrain, p.xz).r * w.y + texture2D(uGrain, p.xy).r * w.z;
          diffuseColor.rgb *= 1.0 + (g - 0.5) * 2.0 * uGrainK.y; }`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * uGrainK.z * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.0);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `${key}|stuff`;
  return mat;
}

const rnd = seeded(21), R = (a = 1, b = 0) => b + rnd() * (a - b);
const grey = (n, draw) => { const t = canvasTexture(n, n, draw); t.colorSpace = THREE.NoColorSpace; return t; };
const GRAIN = {
  felt: () => grey(256, (c) => { // short curled fibres, wrapped at the edges
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256); c.lineWidth = 1.3;
    for (let i = 0; i < 4200; i++) {
      const x = R(256), y = R(256), a = R(TAU), l = R(16, 5), v = rnd() < 0.5 ? 40 : 215; c.strokeStyle = `rgba(${v},${v},${v},.3)`;
      for (const ox of [0, -256]) for (const oy of [0, -256]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l, x + ox + Math.cos(a + 1) * l, y + oy + Math.sin(a + 1) * l); c.stroke(); }
    }
  }),
  paper: () => grey(256, (c) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) { const v = Math.floor(R(170, 86)); c.fillStyle = `rgba(${v},${v},${v},.4)`; c.fillRect(R(256), R(256), R(3, 1), R(2, 1)); }
  }),
  wood: () => grey(256, (c) => { // long grain lines, closing on themselves top to bottom
    c.fillStyle = '#8a8a8a'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const x = R(256), k = R(7, 1), p = R(TAU), v = rnd() < 0.7 ? 60 : 190; c.strokeStyle = `rgba(${v},${v},${v},${R(0.4, 0.1)})`; c.lineWidth = R(2.4, 0.6);
      for (const ox of [0, -256, 256]) { c.beginPath(); for (let y = 0; y <= 256; y += 8) c.lineTo(x + ox + Math.sin((y / 256) * TAU + p) * k, y); c.stroke(); }
    }
  }),
};

// ---------------------------------------------------------------- shapes
export const paint = (g, hex) => { // one colour on every point, no index, so any two shapes merge
  const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), n = q.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q;
};
export const merged = (...parts) => mergeGeometries(parts);
export const ball = (r, x = 0, y = 0, z = 0, w = 14, h = 9) => new THREE.SphereGeometry(r, w, h).translate(x, y, z);
export const pole = (r0, r1, h, y = 0, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, y + h / 2, 0);
export const turned = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const cut = (pts, thick = 0) => { // a flat shape from outline points, standing up in x and y
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return thick ? new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2) : new THREE.ShapeGeometry(s);
};
const crossed = (pts, a, b) => merged(paint(cut(pts), a), paint(cut(pts).rotateY(Math.PI / 2), b));
const scallop = (n, r, bump, cy, sy = 1) => Array.from({ length: n * 6 }, (_, i) => { const t = (i / (n * 6)) * TAU, q = r * (1 + bump * Math.abs(Math.sin((t * n) / 2))); return [Math.cos(t) * q, cy + Math.sin(t) * q * sy]; });
const fir = (tiers, w, y0, y1) => { // a zigzag fir, both sides
  const side = []; for (let i = 0; i < tiers; i++) { const a = i / tiers, b = (i + 1) / tiers, y = (t) => y0 + (y1 - y0) * t; side.push([w * (1 - a * 0.85), y(a)]); side.push([w * (1 - b * 0.85) * (i === tiers - 1 ? 0 : 0.55), y(b)]); }
  return [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
};

// A strip swept along every walled edge of the road (or where `at` says). prof: [metres out from the edge, metres up] points, u across it.
function sweep(G, prof, repeat, at = walledAt) {
  const pos = [], uv = [], idx = [], len = [0];
  for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], (prof[i][1] ?? 0) - (prof[i - 1][1] ?? 0)));
  const wide = len[len.length - 1], m = prof.length;
  for (const rb of G.ribbons) for (const k of [-1, 1]) {
    const S = rb.samples, n = S.length, runs = []; let run = null;
    for (let i = 0; i < n; i++) { if (at(G, rb.id, i, k)) { if (!run) runs.push((run = [])); run.push(S[i]); } else run = null; }
    if (rb.closed && runs.length > 1 && runs[0][0] === S[0] && runs[runs.length - 1].at(-1) === S[n - 1]) runs[0] = [...runs.pop(), ...runs[0]];
    else if (rb.closed && runs.length === 1 && runs[0].length === n) runs[0].push(S[0]);
    for (const all of runs) {
      const rows = all.filter((_, i) => i % 2 === 0 || i === all.length - 1); // every 2 m is round enough
      if (rows.length < 2) continue;
      const base = pos.length / 3; let d = 0;
      rows.forEach((s, r) => {
        if (r) d += Math.hypot(s.x - rows[r - 1].x, s.z - rows[r - 1].z);
        prof.forEach(([out, up], j) => { const lat = k * (s.hw + out); pos.push(s.x - Math.cos(s.h) * lat, up === null ? s.base ?? 0 : s.y + up, s.z + Math.sin(s.h) * lat); uv.push(len[j] / wide, d / repeat); });
        if (r) for (let j = 0; j < m - 1; j++) { const a = base + (r - 1) * m + j, b = a + m; if (k > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
      });
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const strip = (a) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); g.setIndex(a.index); g.computeVertexNormals(); return g; };

// An island as a slab standing on the table: a flat top, then sides in `layers` steps of alternating colour.
function slab(isl, K) {
  const top = isl.h - 0.02, tp = [], ti = [], tu = [], pos = [], col = [], idx = [], c = new THREE.Color(), N = 56, T = K.tile;
  for (const blob of isl.blobs) {
    const O = blobOutline(blob, N), n = O.length, b = tp.length / 3;
    tp.push(blob[0], top, blob[1]); tu.push(blob[0] / T, blob[1] / T); for (const [x, z] of O) { tp.push(x, top, z); tu.push(x / T, z / T); }
    for (let i = 0; i < n; i++) ti.push(b, b + 1 + ((i + 1) % n), b + 1 + i);
    const L = K.layer, rows = Math.ceil((top - TABLE) / L);
    for (let l = 0; l < rows; l++) {
      const y0 = top - l * L, y1 = Math.max(TABLE, y0 - L), k0 = 1 - (l % 2) * K.inset, q = pos.length / 3; c.set(K.sides[l % K.sides.length]);
      const at = ([x, z]) => [blob[0] + (x - blob[0]) * k0, blob[1] + (z - blob[1]) * k0];
      for (const p of O) { const [x, z] = at(p); pos.push(x, y0, z, x, y1, z); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
      for (let i = 0; i < n; i++) { const a = q + i * 2, d = q + ((i + 1) % n) * 2; idx.push(a, d, a + 1, d, d + 1, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry(), s = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); g.setIndex(ti); g.computeVertexNormals();
  s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.setIndex(idx); s.computeVertexNormals();
  return { g, s };
}

// ---------------------------------------------------------------- the three looks
// day: as wake-scene.js DAY, but hemiK is the sky light itself, not a share: these are all matt, so no photo sky lights them.
// bounce: light from below. num: the place number's fill and outline. speed: the speed lines. pad: the boost strip.
// kinds: what stands in the wood, by wake-ground.js's names: { geo, s: size for the place's own s, tints }.
const lit = (sky, more) => ({ sky, sun: '#fff1d6', sunK: 1.05, hemi: '#ffffff', hemiK: 2, env: 0.3, fog: sky[0], cloud: '#ffffff', dir: [0.45, 0.62, 0.3], disc: '#fffbe6', stars: 0, lamp: 0, ...more });
const sunset = (sky, more) => lit(sky, { sun: '#ffb880', sunK: 1.1, hemi: '#ffd2bf', hemiK: 1.6, env: 0.25, cloud: '#ffd3b8', dir: [-0.85, 0.2, 0.25], disc: '#fff0b0', lamp: 0.75, ...more });
const night = (sky, more) => lit(sky, { sun: '#b9c4ff', sunK: 0.75, hemi: '#a0aaff', hemiK: 1.25, env: 0.12, cloud: '#8f97cc', dir: [0.35, 0.5, -0.7], disc: '#f4f6ff', stars: 1, lamp: 1, ...more });

const dashes = (c, x, w, on, off, colour) => { c.strokeStyle = colour; c.lineWidth = w; c.lineCap = 'round'; for (let y = off / 2; y < c.canvas.height; y += on + off) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + on); c.stroke(); } };

const KITS = {
  felt() {
    const P = { road: '#f0dfc4', thread: '#d6456b', centre: '#2f9c95', ground: '#3f8f86', kerb: ['#9f86cf', '#c9b6ea', '#f6ead8'], wool: ['#e8b23a', '#d6456b', '#f07f5a', '#f4e6d0', '#a78bd0', '#7fb8a4'] };
    const pom = (tops) => merged(paint(pole(0.07, 0.055, 0.4), '#c99a63'), ...tops.map(([r, x, y, z], i) => paint(i ? ball(r, x, y, z, 10, 7) : ball(r, x, y, z, 13, 8), '#ffffff')));
    const flower = merged(...[0, 1, 2, 3, 4].map((i) => paint(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 7).translate(Math.cos(i * TAU / 5) * 0.2, 0.32, Math.sin(i * TAU / 5) * 0.2), '#ffffff')), paint(ball(0.12, 0, 0.36, 0, 7, 4), '#ffe08a'), paint(pole(0.03, 0.03, 0.32, 0, 5), '#2c6b60'));
    const reel = merged(paint(pole(0.62, 0.62, 0.22, 0, 12), '#d9ab74'), paint(pole(0.62, 0.62, 0.22, 1.5, 12), '#d9ab74'));
    const button = merged(paint(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 18).rotateX(Math.PI / 2).translate(0, 0.7, 0), '#ffffff'), paint(new THREE.TorusGeometry(0.66, 0.11, 5, 14).translate(0, 0.7, 0), '#ffffff'));
    return {
      name: 'felt', grain: { tex: GRAIN.felt(), scale: 0.22, amt: 0.3, fuzz: 0.35 }, treeGrain: { scale: 2.2, amt: 0.42, fuzz: 0.5 }, kartGrain: { scale: 0.9, amt: 0.5, fuzz: 0.6 }, bounce: '#d8b9c8', num: ['#d6456b', '#fff3df'], speed: '#e9718e', pad: { inlay: '#1f7f79', inlayHi: '#2f9c95', chevron: '#fff0d2', hot: '#ffffff', haloStrength: 0.2 },
      day: [lit(['#f9dcd2', '#efb8c4', '#b99ad6'], { cloud: '#ffeccb' }), sunset(['#ffc48a', '#f08a7a', '#8a5aa8']), night(['#6a5a9c', '#3d3676', '#1d1a4a'], { fog: '#4a4486' })],
      road: () => canvasTexture(256, 512, (c) => { c.fillStyle = P.road; c.fillRect(0, 0, 256, 512); dashes(c, 14, 5, 20, 12, P.thread); dashes(c, 242, 5, 20, 12, P.thread); dashes(c, 128, 5, 26, 38, P.centre); }), roadRepeat: 20,
      kerb: { prof: Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (1.1 - (i / 6) * 1.2); return [0.6 + Math.cos(a) * 0.6, 0.35 + Math.sin(a) * 0.62]; }), repeat: 1.6,
        map: () => canvasTexture(64, 64, (c) => { c.fillStyle = P.kerb[0]; c.fillRect(0, 0, 64, 64); c.lineWidth = 17; for (const [o, col] of [[0, P.kerb[1]], [32, P.kerb[2]]]) { c.strokeStyle = col; for (const y of [-64, 0, 64]) { c.beginPath(); c.moveTo(-10, y + o - 10); c.lineTo(74, y + o + 74); c.stroke(); } } }) },
      side: '#b98fc9', deck: '#8f6bb0', pillar: { r: 1.6, colour: '#f0dfc4' },
      ground: { tile: 64, map: () => canvasTexture(1024, 1024, (c) => { // stitched patches
        const cols = ['#3f8f86', '#4c9c8c', '#37807c', '#5aa890', '#458f7c'];
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = cols[(i * 3 + j * 2 + (i * j) % 3) % 5]; c.fillRect(i * 256, j * 256, 256, 256); }
        c.strokeStyle = '#d9efdc'; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([18, 16]);
        for (let i = 0; i < 4; i++) for (const o of [-12, 12]) { c.beginPath(); c.moveTo(i * 256 + o + 12, 0); c.lineTo(i * 256 + o + 12, 1024); c.moveTo(0, i * 256 + o + 12); c.lineTo(1024, i * 256 + o + 12); c.stroke(); }
      }) },
      island: { tile: 64, layer: 60, inset: 0, sides: ['#2f746f'], tops: { rocks: '#e2a458', blocks: '#e98a9b', clouds: '#cdb8ea' }, under: { rocks: '#b97a3c', blocks: '#b9596f', clouds: '#8f78bd' } },
      sea: { tile: 160, map: () => canvasTexture(1024, 1024, (c) => {
        const cols = ['#35508f', '#4a6cb0', '#5a4a96', '#7a63b4', '#2f6f9c', '#8d7cc4'];
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = cols[(i * 2 + j * 5 + ((i ^ j) & 1)) % 6]; c.fillRect(i * 256, j * 256, 256, 256); c.fillStyle = 'rgba(255,240,225,.35)'; if ((i + j) % 3 === 0) for (let n = 0; n < 16; n++) { c.beginPath(); c.arc(i * 256 + 32 + (n % 4) * 64, j * 256 + 32 + (n >> 2) * 64, 12, 0, TAU); c.fill(); } }
        c.strokeStyle = '#fbeedd'; c.lineWidth = 5; c.setLineDash([20, 14]); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 256 + 10, 0); c.lineTo(i * 256 + 10, 1024); c.moveTo(0, i * 256 + 10); c.lineTo(1024, i * 256 + 10); c.stroke(); }
      }) },
      hills: ['#8e6fb8', '#b487c4', '#d9a3bf'],
      kinds: {
        fat: { geo: pom([[0.44, 0, 0.76, 0]]), s: 1, tints: P.wool }, plain: { geo: pom([[0.36, 0, 0.62, 0], [0.25, 0, 1.08, 0]]), s: 1, tints: P.wool }, oak: { geo: pom([[0.32, -0.2, 0.68, 0.05], [0.34, 0.2, 0.8, -0.05]]), s: 1.05, tints: P.wool },
        bush: { geo: paint(ball(0.2, 0, 0.12, 0, 10, 7), '#ffffff'), s: 1, tints: ['#7fb8a4', '#f4e6d0', '#e8b23a'] }, red: { geo: flower, s: 0.6, tints: ['#d6456b'] }, yellow: { geo: flower, s: 0.6, tints: ['#f4e6d0'] }, purple: { geo: flower, s: 0.6, tints: ['#a78bd0'] },
        mush: { geo: button, s: 0.24, tints: ['#f07f5a', '#e8b23a'] }, rock: { geo: button, s: 0.5, tints: ['#a78bd0', '#d6456b'] },
      },
      post: { every: 12, geo: [reel, paint(pole(0.46, 0.46, 1.3, 0.21, 10), '#ffffff')], tints: P.wool, s: 1.35 },
      big: { bark: '#c08a5a', dark: '#a06f45', leaves: ['#e8b23a', '#f07f5a', '#d6456b'], blob: () => new THREE.SphereGeometry(1, 20, 14), flat: 0.85 },
      lamp: '#7a4f86', gate: ['#d6456b', '#f6e7cf', '#c99a63'], chevron: ['#e8b23a', '#7a3f8a'], cloud: cotton, cotton: true,
      coin: { gold: '#e8b23a', rim: '#f7cf63', star: '#c9822a' }, line: ['#2f9c95', '#f0dfc4'],
    };
  },

  paper() {
    const P = { road: '#e2604a', ink: '#24365e', cream: '#fdf0d5', teal: '#1f7a78', ochre: '#efa93b' };
    const two = (pts, a, b, trunk = '#8a5a3c') => merged(crossed(pts, a, b), crossed([[-0.035, 0], [0.035, 0], [0.035, 0.4], [-0.035, 0.4]], trunk, '#74492f'));
    const wheel = merged(...[0, 1, 2, 3].map((i) => paint(cut([[0, 0], [0.95, 0], [0.55, 0.62]]).rotateX(0.35).rotateZ((i * TAU) / 4).translate(0, 2.7, 0.12), '#ffffff')));
    const cloudy = [[-1.7, 0], [1.7, 0], ...Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI, k = 1 + 0.2 * Math.abs(Math.sin(t * 2.5)); return [Math.cos(t) * 1.7 * k, Math.sin(t) * 0.85 * k]; })];
    return {
      name: 'paper', grain: { tex: GRAIN.paper(), scale: 0.3, amt: 0.22 }, treeGrain: { scale: 2, amt: 0.22 }, kartGrain: { scale: 1.2, amt: 0.3 }, folded: true, twoSided: true, bounce: '#c9b9a4', num: ['#c63f2e', '#fdf0d5'], speed: '#24365e', pad: { inlay: '#fdf0d5', inlayHi: '#ffffff', chevron: '#1f7a78', hot: '#2f918c', haloStrength: 0 },
      day: [lit(['#fff3d6', '#fbe3b0', '#f3b98a'], { cloud: '#a9d6d0' }), sunset(['#ffd08a', '#ee7d5c', '#8c3f63']), night(['#4b5f94', '#24365e', '#121c3a'], { fog: '#3a4c80' })],
      road: () => canvasTexture(256, 512, (c) => { c.fillStyle = P.road; c.fillRect(0, 0, 256, 512); c.fillStyle = '#c94d3a'; c.fillRect(0, 0, 12, 512); c.fillRect(244, 0, 12, 512); c.fillStyle = '#f7b7a0'; for (let y = 0; y < 512; y += 128) { c.beginPath(); c.moveTo(128, y + 34); c.lineTo(150, y + 86); c.lineTo(128, y + 72); c.lineTo(106, y + 86); c.fill(); } }), roadRepeat: 26,
      kerb: { prof: [[0.35, -0.2], [0.35, 1.45]], repeat: 8, cut: true, map: () => canvasTexture(128, 512, (c) => { // a cut-out fence: u is up, v along
        c.clearRect(0, 0, 128, 512); const cols = [P.cream, P.teal, P.cream, P.ochre];
        for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % 4]; c.beginPath(); c.moveTo(0, i * 64); c.lineTo(88, i * 64); c.quadraticCurveTo(146, i * 64 + 32, 88, i * 64 + 64); c.lineTo(0, i * 64 + 64); c.fill(); c.fillStyle = 'rgba(36,54,94,.16)'; c.fillRect(0, i * 64, 88, 3); }
      }) },
      side: '#fdf0d5', deck: '#d9c39a', pillar: { r: 1.2, colour: '#fdf0d5' },
      ground: { tile: 40, map: () => canvasTexture(512, 512, (c) => { c.fillStyle = '#a9d2b6'; c.fillRect(0, 0, 512, 512); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 5; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 64 + (j % 2) * 32, y = j * 64; c.beginPath(); c.arc(x + 16, y + 40, 15, Math.PI, 0); c.stroke(); } }) },
      island: { tile: 40, layer: 3, inset: 0.012, sides: ['#fdf0d5', '#1f7a78', '#fdf0d5', '#e2604a', '#fdf0d5', '#efa93b'], tops: { rocks: '#f3c987', blocks: '#f3a48f', clouds: '#fdf0d5' } },
      sea: { tile: 120, map: () => canvasTexture(512, 512, (c) => { // rows of paper waves, one over the next
        const cols = ['#1f7a78', '#2f918c', '#48a59c', '#256f80']; for (let j = -1; j < 9; j++) { c.fillStyle = cols[((j % 8) + 8) % 4]; const y = j * 64; c.beginPath(); c.moveTo(0, y + 32); for (let i = 0; i < 8; i++) c.arc(i * 64 + 32, y + 32, 32, Math.PI, 0); c.lineTo(512, 600); c.lineTo(0, 600); c.fill(); }
      }) },
      hills: ['#d9685a', '#f0a070', '#f7cf9a'], jag: true,
      kinds: {
        fat: { geo: two(scallop(7, 0.34, 0.16, 0.74, 1.05), '#ffffff', '#d9d9d9'), s: 1.1, tints: [P.teal, '#2f918c', P.ochre, '#e2604a'] }, plain: { geo: two(fir(4, 0.42, 0.22, 1.3), '#ffffff', '#d4d4d4'), s: 1.1, tints: [P.teal, '#3f5f96', '#48a59c'] }, oak: { geo: two([[0, 0.25], [0.26, 0.5], [0.33, 0.8], [0.2, 1.1], [0, 1.35], [-0.2, 1.1], [-0.33, 0.8], [-0.26, 0.5]], '#ffffff', '#d4d4d4'), s: 1.05, tints: [P.ochre, '#e2604a', '#f3c987'] },
        bush: { geo: crossed(scallop(5, 0.17, 0.2, 0.1, 0.8), '#ffffff', '#dddddd'), s: 1, tints: [P.teal, '#2f918c'] }, red: { geo: two(scallop(5, 0.13, 0.5, 0.42), '#ffffff', '#e4e4e4', '#1f7a78'), s: 0.62, tints: ['#e2604a'] }, yellow: { geo: two(scallop(6, 0.13, 0.5, 0.42), '#ffffff', '#e4e4e4', '#1f7a78'), s: 0.62, tints: [P.cream] }, purple: { geo: two(scallop(5, 0.13, 0.5, 0.42), '#ffffff', '#e4e4e4', '#1f7a78'), s: 0.62, tints: [P.ochre] },
        mush: { geo: two(scallop(8, 0.12, 0.25, 0.36), '#ffffff', '#e4e4e4', '#1f7a78'), s: 0.6, tints: [P.ink] }, rock: { geo: crossed([[-0.5, 0], [0.5, 0], [0.32, 0.5], [-0.1, 0.72], [-0.42, 0.4]], '#ffffff', '#dddddd'), s: 0.9, tints: ['#f3c987', '#f7b7a0'] },
      },
      post: { every: 24, geo: [paint(pole(0.07, 0.07, 2.7, 0, 6), '#fdf0d5'), wheel], tints: [P.teal, P.ochre, P.ink, '#ffffff'], s: 1.15 },
      big: { bark: '#a56a45', dark: '#8a5636', leaves: [P.teal, '#2f918c', '#48a59c'], blob: () => merged(...[[1, 0], [0.82, 0.42], [0.55, 0.8]].map(([r, y]) => new THREE.CylinderGeometry(r, r, 0.1, 18).translate(0, y - 0.3, 0).toNonIndexed())), flat: 0.62 },
      lamp: P.ink, gate: ['#24365e', '#fdf0d5', '#efa93b'], chevron: ['#fdf0d5', '#24365e'], cloud: () => merged(paint(cut(cloudy), '#ffffff'), paint(cut([[-0.012, 0.8], [0.012, 0.8], [0.012, 9], [-0.012, 9]]), '#8a7a66')),
      coin: { gold: '#f6bf4a', rim: '#fdf0d5', star: '#24365e' }, line: [P.ink, P.cream],
    };
  },

  wood() {
    const P = { beech: '#e9c793', teal: '#2f8f8b', brick: '#c9523f', mustard: '#e3a72f', navy: '#38507f', sage: '#8fb38a' };
    const foot = paint(pole(0.2, 0.2, 0.06, 0, 14), P.beech), stem = paint(pole(0.06, 0.06, 0.4, 0, 8), P.beech);
    const pin = turned([[0, 2.2], [0.28, 2.1], [0.36, 1.85], [0.26, 1.6], [0.16, 1.45], [0.3, 1.1], [0.44, 0.7], [0.4, 0.2], [0.34, 0], [0, 0]].reverse(), 12);
    const cloudy = [[-1.7, 0], [1.7, 0], ...Array.from({ length: 22 }, (_, i) => { const t = (i / 21) * Math.PI, k = 1 + 0.16 * Math.abs(Math.sin(t * 1.5)); return [Math.cos(t) * 1.7 * k, Math.sin(t) * 0.85 * k]; })];
    return {
      name: 'wood', grain: { tex: GRAIN.wood(), scale: 0.12, amt: 0.3 }, treeGrain: { scale: 1.3, amt: 0.26 }, kartGrain: { scale: 0.7, amt: 0.5 }, bounce: '#cdb594', num: ['#c9523f', '#fff3df'], speed: '#c4935a', pad: { inlay: '#c9523f', inlayHi: '#dd6a52', chevron: '#fff0d2', hot: '#ffffff', haloStrength: 0.2 },
      day: [lit(['#fdf1d8', '#dfe6cf', '#9cc3b6'], { cloud: '#8fbfd0' }), sunset(['#ffd79a', '#f2a56c', '#a8616a']), night(['#5d6f8f', '#33486e', '#17233f'], { fog: '#465a80' })],
      road: () => canvasTexture(256, 512, (c) => { // pale planks with two routed grooves, as a toy train's track
        c.fillStyle = P.beech; c.fillRect(0, 0, 256, 512);
        for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(140,90,40,${R(0.22, 0.05)})`; c.lineWidth = R(2, 0.7); const x = R(256), k = R(5), p = R(TAU); c.beginPath(); for (let y = 0; y <= 512; y += 16) c.lineTo(x + Math.sin((y / 512) * TAU + p) * k, y); c.stroke(); }
        for (const x of [46, 194]) { c.fillStyle = '#a8763f'; c.fillRect(x, 0, 16, 512); c.fillStyle = '#c4935a'; c.fillRect(x + 5, 0, 8, 512); }
        c.fillStyle = 'rgba(110,66,26,.55)'; c.fillRect(0, 0, 256, 4); c.fillRect(0, 256, 256, 2);
      }), roadRepeat: 22,
      kerb: { prof: [[0, -0.05], [0, 0.5], [0.12, 0.68], [0.35, 0.76], [0.75, 0.76], [0.98, 0.68], [1.1, 0.5], [1.1, -0.1]], repeat: 12, map: () => canvasTexture(8, 256, (c) => { c.fillStyle = P.teal; c.fillRect(0, 0, 8, 256); c.fillStyle = P.beech; c.fillRect(0, 118, 8, 20); c.fillStyle = 'rgba(40,30,20,.5)'; c.fillRect(0, 116, 8, 2); c.fillRect(0, 138, 8, 2); }) },
      side: '#d9ad72', deck: '#c4935a', pillar: { r: 1.7, colour: '#e9c793', square: true },
      ground: { tile: 36, map: () => canvasTexture(512, 512, (c) => { c.fillStyle = P.sage; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { c.fillStyle = ['rgba(255,255,255,.06)', 'rgba(30,60,40,.06)', 'rgba(255,255,255,.02)', 'rgba(30,60,40,.1)'][i]; c.fillRect(i * 128, 0, 128, 512); c.fillStyle = 'rgba(50,80,56,.5)'; c.fillRect(i * 128, 0, 3, 512); } }) },
      island: { tile: 36, layer: 2.2, inset: 0, sides: ['#e9c793', '#b98349'], tops: { rocks: '#e3a72f', blocks: '#d0705c', clouds: '#f3ead8' } },
      sea: { tile: 150, map: () => canvasTexture(1024, 1024, (c) => { // the playroom floor
        const cols = ['#a8703f', '#b57c48', '#9c6638', '#ae7542'];
        for (let i = 0; i < 8; i++) { const o = (i * 370) % 1024; for (const [y0, k] of [[o - 1024, i], [o, i + 1]]) { c.fillStyle = cols[k % 4]; c.fillRect(i * 128, y0, 128, 1024); c.fillStyle = 'rgba(50,26,10,.55)'; c.fillRect(i * 128, y0, 128, 3); } c.fillRect(i * 128, 0, 3, 1024); }
        for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(60,32,12,${R(0.25, 0.05)})`; c.lineWidth = R(2.5, 0.8); const x = R(1024), k = R(8), p = R(TAU); c.beginPath(); for (let y = 0; y <= 1024; y += 32) c.lineTo(x + Math.sin((y / 1024) * TAU + p) * k, y); c.stroke(); }
      }) },
      hills: null,
      kinds: {
        fat: { geo: merged(foot, stem, paint(ball(0.38, 0, 0.74, 0, 16, 11), '#ffffff')), s: 1.05, tints: [P.teal, P.mustard, P.brick, P.sage] }, plain: { geo: merged(foot, stem, paint(new THREE.ConeGeometry(0.4, 1.05, 16).translate(0, 0.85, 0), '#ffffff')), s: 1, tints: [P.teal, '#4aa39a', P.navy] }, oak: { geo: merged(foot, stem, ...[[0.42, 0.36], [0.33, 0.62], [0.23, 0.88]].map(([r, y]) => paint(pole(r, r, 0.2, y, 16), '#ffffff'))), s: 1.1, tints: [P.sage, P.teal, P.mustard] },
        bush: { geo: paint(new THREE.SphereGeometry(0.2, 12, 6, 0, TAU, 0, Math.PI / 2), '#ffffff'), s: 1, tints: [P.sage, P.teal] }, red: { geo: merged(paint(pole(0.03, 0.03, 0.35, 0, 6), P.teal), paint(ball(0.13, 0, 0.42, 0, 10, 7), '#ffffff')), s: 0.65, tints: [P.brick] }, yellow: { geo: merged(paint(pole(0.03, 0.03, 0.35, 0, 6), P.teal), paint(ball(0.13, 0, 0.42, 0, 10, 7), '#ffffff')), s: 0.65, tints: [P.mustard] }, purple: { geo: merged(paint(pole(0.03, 0.03, 0.35, 0, 6), P.teal), paint(ball(0.13, 0, 0.42, 0, 10, 7), '#ffffff')), s: 0.65, tints: [P.navy] },
        mush: { geo: merged(paint(pole(0.1, 0.08, 0.2, 0, 10), P.beech), paint(new THREE.SphereGeometry(0.2, 12, 6, 0, TAU, 0, Math.PI / 2).translate(0, 0.18, 0), '#ffffff')), s: 0.9, tints: [P.brick] }, rock: { geo: paint(new THREE.BoxGeometry(0.7, 0.7, 0.7).translate(0, 0.35, 0), '#ffffff'), s: 0.8, tints: [P.mustard, P.brick, P.navy, P.teal] },
      },
      post: { every: 12, geo: [paint(pin, '#ffffff')], tints: [P.brick, P.mustard, P.beech, P.navy, P.beech], s: 1 },
      big: { bark: '#c4935a', dark: '#a8763f', leaves: [P.teal, '#4aa39a', P.sage], blob: () => new THREE.SphereGeometry(1, 22, 15), flat: 0.8 },
      lamp: '#c4935a', gate: ['#c9523f', '#f3ead8', '#e9c793'], chevron: ['#f3ead8', '#c9523f'], cloud: () => merged(paint(cut(cloudy, 0.3), '#ffffff'), paint(new THREE.CylinderGeometry(0.02, 0.02, 9, 4).translate(0, 5.2, 0), '#cbb48c')),
      coin: { gold: '#e3a72f', rim: '#f0c469', star: '#a8662a' }, line: ['#c9523f', '#f3ead8'],
    };
  },
};
// A cloud pulled from cotton wool: soft lumps, uneven at the edge. The balls keep their own round shading.
function cotton() {
  const g = merged(...[[1.1, 0, 0.15, 0], [0.85, -1.05, 0, 0.1], [0.8, 1.05, -0.02, -0.1], [0.6, -1.75, -0.15, 0], [0.55, 1.75, -0.15, 0.1], [0.7, 0.45, 0.62, 0]].map(([r, x, y, z]) => paint(ball(r, x, y, z, 10, 7), '#ffffff')));
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = 1 + 0.09 * Math.sin(x * 9 + y * 5) * Math.cos(y * 11 - x * 3); p.setXYZ(i, x * k, y * 0.72 * k, p.getZ(i) * k); }
  return g;
}
export const STYLES = Object.keys(KITS);
export const styleOf = (name) => (Object.hasOwn(KITS, name || '') ? KITS[name]() : null);

// ---------------------------------------------------------------- drawing
export const kitMat = (K, o = {}, grain = K.grain) => stuff(new THREE.MeshLambertMaterial(o), { ...K.grain, ...grain });
export const tileMap = (map, k = 1) => { map.repeat.setScalar(k); map.anisotropy = 8; return map; };

// Many of one thing. parts: painted shapes (white takes the place's tint); every part is one draw call.
export function many(scene, K, parts, places, tints, { cast = true, grain = K.treeGrain } = {}) {
  const c = new THREE.Color();
  return parts.map((geo, n) => {
    const im = new THREE.InstancedMesh(geo, kitMat(K, { vertexColors: true, side: K.twoSided ? THREE.DoubleSide : THREE.FrontSide }, grain), places.length);
    placeInstances(im, places);
    if (tints && (parts.length === 1 || n === parts.length - 1)) places.forEach((pl, j) => { const i = pl.n ?? j; im.setColorAt(j, c.set(tints[(i * 7 + (i >> 2)) % tints.length])); });
    im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
    return im;
  });
}
// A tint over a painted shape tints its trunk too, so a kind is split: the white points take the tint, the rest keep their own.
function split(geo) {
  const C = geo.attributes.color, at = [[], []];
  for (let i = 0; i < C.count; i += 3) at[C.getX(i) > 0.6 && C.getX(i) === C.getZ(i) ? 1 : 0].push(i, i + 1, i + 2);
  return at.filter((a) => a.length).map((a) => {
    const g = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'color']) { const A = geo.attributes[n], out = new Float32Array(a.length * 3); a.forEach((i, j) => { out[j * 3] = A.getX(i); out[j * 3 + 1] = A.getY(i); out[j * 3 + 2] = A.getZ(i); }); g.setAttribute(n, new THREE.BufferAttribute(out, 3)); }
    return g;
  });
}

// Trees go in by squares of the island, so the ones behind the camera or out of the sun's reach are not drawn. The small
// plants go in all together (wake-scene.js thins them out).
const SQUARE = 110;
export const TALL = ['fat', 'plain', 'oak'];
export function bySquare(name, list) {
  const squares = {};
  list.forEach((p, n) => (squares[TALL.includes(name) ? `${Math.floor(p.x / SQUARE)},${Math.floor(p.z / SQUARE)}` : 'all'] ||= []).push({ ...p, n }));
  const mixed = (p) => (p.n * 0.618034) % 1; // in no order on the ground, so thinning them out from the end leaves no bare patch
  return Object.values(squares).map((places) => places.sort((a, b) => mixed(a) - mixed(b)));
}
// Returns the meshes: { low: the small plants', trees }.
export function drawWood(scene, K, plants) {
  const low = [], trees = [];
  for (const [name, list] of Object.entries(plants)) {
    const kind = K.kinds[name]; if (!kind || !list.length) continue;
    const tall = TALL.includes(name), parts = split(kind.geo);
    for (const places of bySquare(name, list)) { const made = many(scene, K, parts, places.map((p) => ({ p: new V3(p.x, p.y, p.z), yaw: p.yaw, s: p.s * kind.s, n: p.n })), kind.tints, { cast: tall }); (tall ? trees : low).push(...made); }
  }
  return { low, trees };
}

// Far hills all round, standing on the table: rolling, or jagged for cut paper. Points face up, so all of a ring is one tone.
function hills(scene, K) {
  K.hills.forEach((colour, n) => {
    const r = 900 - n * -260, N = K.jag ? 90 : 160, pos = [], nor = [], idx = [], ph = n * 1.7;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU, hi = K.jag ? 40 + n * 46 + (i % 2) * (34 + 26 * Math.sin((i % N) * 2.4 + ph)) : 46 + n * 44 + 26 * Math.sin(a * 7 + ph) + 14 * Math.sin(a * 13 + ph * 2);
      const x = Math.cos(a) * r - 20, z = Math.sin(a) * r + 20;
      pos.push(x, TABLE, z, x, hi, z); nor.push(0, 1, 0, 0, 1, 0);
      if (i) { const b = i * 2; idx.push(b - 2, b, b - 1, b, b + 1, b - 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: colour, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m);
  });
}

// The level's base in place of sky-road.js's draw: the road, its edge, the islands, bridges, table and gate. Same return.
export function drawStyled(look, scene, track, M, K) {
  const G = track.graph, R0 = G.ribbons[0], hw = R0.samples[0].hw;
  const mesh = (geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = cast; scene.add(m); return m; };
  const check = (a, b) => canvasTexture(64, 16, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * 8, j * 8, 8, 8); } });

  mesh(strip(graphRoad(G, { repeat: K.roadRepeat, cols: 4 })), kitMat(K, { map: tileMap(K.road()) }));
  mesh(strip(roadStrip(track, { from: -1.5, to: 1.5, lift: 0.05, repeat: 3 })), kitMat(K, { map: check(...K.line) }));
  const kerb = kitMat(K, { map: tileMap(K.kerb.map()), side: THREE.DoubleSide, ...(K.kerb.cut ? { alphaTest: 0.5 } : {}) }), under = kitMat(K, { color: K.side, side: THREE.DoubleSide });
  mesh(sweep(G, K.kerb.prof, K.kerb.repeat), kerb, !!K.kerb.cut); // a low round kerb casts no shadow: drawn twice it was the biggest cost here
  const out = K.kerb.prof.at(-1)[0];
  mesh(sweep(G, [[out, 0.05], [out, null]], 8), under, true);
  // the same edge along the open roads, for a race with a player on Help (track.helpRails): game.js shows and hides it
  const rails = track.helpRails ? [mesh(sweep(G, K.kerb.prof, K.kerb.repeat, railAt), kerb, !!K.kerb.cut), mesh(sweep(G, [[out, 0.05], [out, null]], 8, railAt), under, true)] : [];
  mesh(strip(graphSkirt(G)), kitMat(K, { color: K.side, side: THREE.DoubleSide }), true);
  mesh(strip(graphDeck(G)), kitMat(K, { color: K.deck, emissive: K.deck, emissiveIntensity: 0.25, side: THREE.DoubleSide }), true);
  mesh(strip(lipStrip(G)), kitMat(K, { map: canvasTexture(64, 32, (c) => { c.fillStyle = K.chevron[1]; c.fillRect(0, 0, 64, 32); c.fillStyle = K.chevron[0]; for (const x of [0, 32]) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 16, 4); c.lineTo(x + 32, 32); c.lineTo(x + 22, 32); c.lineTo(x + 16, 20); c.lineTo(x + 10, 32); c.fill(); } }) }));

  for (const isl of track.islands) {
    const { g, s } = slab(isl, { ...K.island, ...(K.island.under && K.island.under[isl.area] ? { sides: [K.island.under[isl.area]] } : {}) }), own = isl.area === 'meadow';
    mesh(g, kitMat(K, own ? { map: tileMap(K.ground.map()) } : { color: K.island.tops[isl.area] }));
    mesh(s, kitMat(K, { vertexColors: true, side: THREE.DoubleSide }));
  }
  const sea = mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), kitMat(K, { map: tileMap(K.sea.map(), 4000 / K.sea.tile) }, { scale: 0.05 }));
  sea.position.y = TABLE;
  scene.fog = new THREE.Fog('#ffffff', 450, 2200);
  if (K.hills) hills(scene, K);

  // what stands along the edge, and the legs under the bridges
  const posts = [], legs = [], roads = G.ribbons.flatMap((q) => q.samples.filter((s, i) => i % 2 === 0));
  for (const rb of G.ribbons) {
    for (const k of [-1, 1]) for (let d = 4; d < rb.length; d += K.post.every) {
      const i = Math.min(rb.samples.length - 1, Math.round(d / rb.step)), s = rb.samples[i]; if (!walledAt(G, rb.id, i, k) || s.bridge) continue;
      const q = pointOn(rb, d, k * (s.hw + 2.1)); if (roads.some((o) => Math.abs(o.y - s.y) < 6 && Math.hypot(o.x - q.x, o.z - q.z) < o.hw + 1.2)) continue;
      posts.push({ p: new V3(q.x, s.y - 0.3, q.z), yaw: q.h, s: K.post.s });
    }
    for (let d = 10; d < rb.length; d += 22) {
      const s = rb.samples[Math.min(rb.samples.length - 1, Math.round(d / rb.step))]; if (!s.bridge || s.gap) continue;
      if (roads.some((o) => o.y < s.y - 3 && Math.hypot(o.x - s.x, o.z - s.z) < o.hw + 3)) continue;
      const foot = TABLE, high = (s.base ?? s.y - 1) - foot; legs.push({ p: new V3(s.x, foot, s.z), yaw: s.h, sx: 1, sy: high, sz: 1 });
    }
  }
  many(scene, K, K.post.geo, posts, K.post.tints, { cast: !!K.twoSided, grain: { ...K.treeGrain, scale: 0.5 } });
  const L = K.pillar; if (legs.length) many(scene, K, [paint(L.square ? new THREE.BoxGeometry(L.r * 3, 1, L.r * 1.6).translate(0, 0.5, 0) : new THREE.CylinderGeometry(L.r, L.r, 1, 12).translate(0, 0.5, 0), L.colour)], legs, null, { grain: { scale: 0.1 } });

  // the gate over the line: two posts and a chequered band, higher than the chase camera
  { const q = pointOn(R0, 0, 0), g = new THREE.Group(), w = hw + 2.6, box = (sx, sy, sz, x, y, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, 0); m.castShadow = true; g.add(m); };
    const post = kitMat(K, { color: K.gate[2] }), band = tileMap(check(K.gate[0], K.gate[1])); band.repeat.set(1.5, 1);
    for (const k of [-1, 1]) box(1.1, 13.4, 1.1, k * w, 6.4, post);
    box(w * 2 + 2.6, 2.6, 0.9, 0, 11.8, kitMat(K, { map: band })); g.position.set(q.x, q.s.y, q.z); g.rotation.y = q.h; scene.add(g); }

  const gems = track.pickups.flat().map((q) => ({ p: new V3(q.x, q.y + 1.3, q.z), yaw: 0, s: 1.6 })), set = look.instanced(M.diamond, gems, { block: false, glow: true });
  Object.assign(VIS.coin, K.coin); Object.assign(VIS.pad, K.pad); SPEED.colour = K.speed; look.hemi.groundColor.set(K.bounce);
  const puffMat = kitMat(K, { color: '#fffaf0' }), puffs = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(merged(...[[0, 0], [1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]].map(([x, z]) => ball(1.5, x, 0, z, 10, 8))), puffMat); m.visible = false; scene.add(m); return m; });
  return {
    blocks: posts.length, pickups: set.count, rails,
    tick(t, pickups = [], karts = []) {
      gems.forEach((pl, n) => { pl.yaw = t * 2; pl.s = pickups[n] && pickups[n].away > 0 ? 1e-4 : 1.6; });
      for (const im of set.meshes) placeInstances(im, gems);
      const held = karts.filter((k) => k.caught);
      puffs.forEach((m, n) => { const k = held[n]; m.visible = !!k; if (k) { m.position.set(k.x, k.y - 0.3, k.z); m.scale.setScalar(Math.min(1, 0.4 + Math.max(0, k.fall.t - (k.fall.caughtAt || 0)) / 0.25)); } });
    },
    shown: (pickups) => pickups.filter((p) => !(p.away > 0)).length,
    get puffs() { return puffs.filter((m) => m.visible).length; },
  };
}

// A kart and its driver in the same stuff: the shine goes, the grain goes on.
export function dressRoot(K, root) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.isMeshBasicMaterial || o.material.transparent) return;
    const all = [o.material]; if (o.material.isMeshStandardMaterial) { o.material.roughness = 1; o.material.metalness = 0; all.push(flatTwin(o.material)); } // its twin on the flat looks too
    for (const m of all) { if (K.folded) m.flatShading = true; stuff(m, { ...K.grain, ...K.kartGrain }); }
  });
}
