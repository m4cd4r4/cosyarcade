// The reef once it is an island: pale shell sand raked in ripples, turquoise shallows, shells and starfish pressed into the sand, all of
// it clay; the corals bring the other materials (coral.js), and so does the Queen's bed, which is felt like her. The pats, the sea and
// the far islands are Home Isle's own (clay.js); what is painted or planted differently here is in OURS.
//   kinds, SKIN, LIGHT, store, HERE, parts, makeIsle: as every look has them (index.js)
import * as THREE from '../../../vendor/three.module.js';
import { stuff, canvas, lumpy, paint, blend, join, ball, sausage, turned, place } from '../../../shared/looks/stuff.js';
import { clay, G } from '../../../shared/looks/clay.js';
import { F, felt, sew, stitch, around } from '../../../shared/looks/felt.js';
import { TAU, mix, seeded } from '../../../shared/looks/maths.js';
import { keeper } from './kit.js';
import { store, mouldAll } from './coral.js';
import * as home from './clay.js';

export { store };
export const { SKIN, HERE } = home;
export const LIGHT = { air: '#ffd8cf', fog: [62, 175], sun: '#ffe3c0', sky: '#ffffff', ground: '#a8dcdc' };
const C = { shell: '#fbe8d6', ripple: ['#f2d3bd', '#fff6ea', '#eec9b8', '#f7dfca'], bits: ['#ffffff', '#f3b9ae', '#e9d2ea', '#ffe6b8'], pool: ['#a5efe0', '#5fd6d2', '#37b6cf'] };
const Y = 1.16, SAND = 0.98, flat = { dark: 0 };          // where a thing lies on the shell sand, and on the beach

// ---------------------------------------------------------------- the Queen's bed: a quilted cushion in a twisted roll, a shell of stuffed ribs, her crown
const wool = felt();
function queenBed() {
  const parts = [paint(lumpy(turned([[0.001, 0], [1.4, 0], [1.5, 0.08], [1.52, 0.26], [1.44, 0.36], [0.001, 0.36]], 44), 0.03, 2), F.plum, { dark: 0.2, rise: 0.3 }), ...sew(around(24, 1.525, 0.18), { closed: true, step: 0.24, long: 0.55, r: 0.032 })];
  parts.push(paint(lumpy(new THREE.TorusGeometry(1.32, 0.26, 14, 72).rotateX(Math.PI / 2).translate(0, 0.42, 0), 0.03, 3), (x, y, z) => { const a = Math.atan2(z, x), b = Math.atan2(y - 0.42, Math.hypot(x, z) - 1.32); return Math.sin(a * 14 + b) > 0 ? F.lilac : '#d9c9ef'; }, flat));
  parts.push(paint(lumpy(ball(1.2, 1, 0.18, 1, 34, 16).translate(0, 0.36, 0), 0.03, 2), F.rose, flat));
  const top = (r) => 0.37 + 0.216 * Math.sqrt(1 - (r / 1.2) ** 2);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU / 2 + 0.3; parts.push(...sew([-0.95, -0.5, 0, 0.5, 0.95].map((r) => [Math.cos(a) * r, top(r), Math.sin(a) * r]), { step: 0.2, long: 0.55, r: 0.024 })); }
  for (const s of [-1, 1]) parts.push(...[paint(lumpy(ball(0.44, 1.05, 0.5, 0.7, 20, 12), 0.03, 3, s), F.cream, flat), ...sew(around(16, 1, 0).map(([x, , z]) => [x * 0.465, 0, z * 0.312]), { closed: true, step: 0.15, long: 0.55, r: 0.022, hex: s < 0 ? F.berry : F.plum })].map((g) => g.translate(s * 0.5, 0.64, -0.7)));
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, l = 1.6 - Math.abs(i - 3) * 0.1, put = (g) => g.rotateZ(-a).translate(0, 0.4, -1.3); parts.push(put(paint(lumpy(sausage([[0, 0.05, 0], [0, l * 0.5, 0], [0, l - 0.15, 0]], 0.13, 0.27, { seg: 10, round: 12 }).scale(1, 1, 0.75), 0.03, 3, i), (x, y) => blend(i % 2 ? F.berry : F.plum, i % 2 ? '#f7c3cb' : F.rose, Math.min(1, y / l + 0.25)), flat)), ...sew([[0, 0.45, 0.17], [0, l * 0.65, 0.19], [0, l - 0.08, 0.2]], { step: 0.18, long: 0.55, r: 0.022 }).map(put)); }
  parts.push(paint(lumpy(turned([[0.001, 0], [0.25, 0], [0.29, 0.2], [0.25, 0.22], [0.001, 0.2]], 24), 0.02, 3).translate(0, 2.1, -1.3), F.ochre, flat), ...around(5, 0.27, 0).map(([x, , z]) => paint(ball(0.1, 1, 1.1, 1, 12, 9).translate(x, 2.38, z - 1.3), F.cream, flat)), stitch([-0.2, 2.2, -1.03], [0.2, 2.2, -1.03], 0.03, F.berry));
  return join(parts);
}
const bedOf = () => { if (!store.has('queen-bed')) store.set('queen-bed', queenBed()); const g = new THREE.Group(); g.add(new THREE.Mesh(store.get('queen-bed'), wool)); return g; };
export const kinds = { dock: home.kinds.dock, queenBed: bedOf }, parts = mouldAll;

// ---------------------------------------------------------------- what lies on the sand, small enough to walk over
function shell() { // a scallop on its back: ribs from a hinge
  const ribs = Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.3, l = 0.36 - Math.abs(i - 3) * 0.022; return paint(ball(0.075, 0.72, 0.6, l / 0.15, 7, 6).translate(0, 0.05, l * 0.5).rotateY(a), i % 2 ? '#ffffff' : '#dcc9c4', flat); });
  return join(ribs, paint(ball(0.07, 1.7, 0.7, 0.8, 8, 6).translate(0, 0.04, 0.02), '#e6d3cc', flat));
}
const star = () => lumpy(join(Array.from({ length: 5 }, (_, i) => sausage([[0, 0.04, 0], [0, 0.06, 0.17], [0, 0.03, 0.36]], 0.1, 0.045, { seg: 4, round: 7 }).scale(1, 0.75, 1).rotateY((i / 5) * TAU))), 0.02, 4);
const starfish = () => join(paint(star(), '#ffffff', flat), ...Array.from({ length: 10 }, (_, i) => paint(ball(0.02, 1, 0.8, 1, 5, 4).translate(0, 0.115 - (i % 2) * 0.03, 0.11 + (i % 2) * 0.1).rotateY(((i >> 1) / 5) * TAU), '#fff6e6', flat)));
const pebble = () => paint(lumpy(ball(0.15, 1.2, 0.6, 0.95, 10, 7), 0.05, 5), '#ffffff', { dark: 0.3, rise: 0.12 });
const HUES = { shell: ['#ffffff', '#ffc9bd', '#e9d0f2', '#ffe3ad'], star: ['#ff8a5c', '#f0659a', '#ffb83e'], pebble: ['#d9c8dc', '#c0b4dd', '#ffe0cc', '#b9dcd8'] }, MAKE = { shell, star: starfish, pebble };

export function makeIsle({ data, edge, beach, keep = keeper() }) {
  const inland = (x, z) => edge(Math.atan2(z, x)) - beach - Math.hypot(x, z), gifts = Object.values(data.gifts), away = (x, z, list, r) => list.every((q) => Math.hypot(q.x - x, q.z - z) > r + (q.r || 0));
  const paintGround = () => canvas(2048, 2048, (c) => { // ripples as the tide leaves them, round the island and round each other
    const q = seeded(41), S = 100, px = 2048 / S; c.scale(px, px); c.translate(S / 2, S / 2); c.fillStyle = C.shell; c.fillRect(-S / 2, -S / 2, S, S); c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 74; i++) {
      const z0 = -26 + i * 0.72; c.globalAlpha = 0.4 + q() * 0.35; c.strokeStyle = C.ripple[i % 4]; c.lineWidth = 0.16 + q() * 0.26; c.beginPath();
      for (let x = -26; x <= 26; x += 0.5) c.lineTo(x, z0 + Math.sin(x * 0.23 + z0 * 0.16) * 1.5 + Math.sin(x * 0.61 - z0 * 0.4) * 0.42 + Math.sin(x * 0.09 + 1) * 2.4);
      c.stroke();
    }
    for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.75; c.fillStyle = C.bits[(q() * 4) | 0]; c.beginPath(); c.ellipse((q() - 0.5) * 52, (q() - 0.5) * 52, 0.03 + q() * 0.07, 0.03 + q() * 0.04, q() * 3, 0, TAU); c.fill(); }
    for (const p of data.layout) if (p.solid) { const r = (p.r || 1) * 1.7, s = c.createRadialGradient(p.x, p.z, 0, p.x, p.z, r); s.addColorStop(0, 'rgba(150,84,84,0.34)'); s.addColorStop(0.55, 'rgba(150,84,84,0.24)'); s.addColorStop(1, 'rgba(150,84,84,0)'); c.globalAlpha = 1; c.fillStyle = s; c.fillRect(p.x - r, p.z - r, r * 2, r * 2); }
    c.globalAlpha = 1;
  });
  const none = () => new THREE.BufferGeometry(), OURS = { ground: paintGround, plan: () => ({ items: { daisy: [], tulip: [], paw: [], puff: [] }, tufts: [], kerb: [] }), tufts: none, kerb: none };   // no flowers on a reef
  const mine = (key, make) => keep(key, OURS[key] || (/^(stem|head)-/.test(key) ? none : make));
  // the corals may stand on any spot, so the sand is level at every one of them
  const isle = home.makeIsle({ data: { ...data, layout: [...data.layout, ...data.spots.map((p) => ({ ...p, act: 'spot' })), ...gifts.map((p) => ({ ...p, act: 'gift' }))] }, edge, beach, keep: mine });

  function terrain() { // two flat pats of paler clay lie in the sea round the island: the shallows
    const t = isle.terrain(), pat = (from, to, y, wob, hexes) => {
      const N = 160, rows = 10, pos = [], idx = [], end = (a) => edge(a) + to + wob * (Math.sin(a * 5 + to) + 0.6 * Math.sin(a * 9 + to * 2));
      for (let j = 0; j <= rows + 2; j++) for (let i = 0; i < N; i++) { const a = (i / N) * TAU, k = Math.min(1, j / rows), r = mix(edge(a) + from, end(a), k) + (j > rows ? (j - rows) * 0.16 : 0); pos.push(Math.cos(a) * r, y - (j > rows ? (j - rows) ** 2 * 0.09 : 0), Math.sin(a) * r); }
      for (let j = 0; j < rows + 2; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return paint(g, (x, h, z) => blend(hexes[0], hexes[1], (Math.hypot(x, z) - edge(Math.atan2(z, x)) - 0.4) / to + 0.12 * Math.sin(Math.atan2(z, x) * 31 + Math.hypot(x, z) * 2)), flat);
    };
    const m = new THREE.Mesh(keep('shallows', () => join(pat(-1.5, 8.4, 0.12, 0.6, [C.pool[1], C.pool[2]]), pat(-1.5, 4.6, 0.17, 0.4, [C.pool[0], C.pool[1]]))), stuff({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.75 }, { grain: G, scale: 0.24, bump: 1.2, tone: 0.12, glow: 0.3 }));
    m.receiveShadow = true; t.group.add(m); return t;
  }
  const scatter = () => { // between the spots and along the beach
    const q = seeded(12), out = { shell: [], star: [], pebble: [] }, all = [], beachAt = data.beach.map(([x, z]) => ({ x, z })), docks = data.layout.filter((p) => p.kind === 'dock');
    for (let i = 0; all.length < 190 && i < 6000; i++) {
      const x = (q() - 0.5) * 52, z = (q() - 0.5) * 52, d = inland(x, z), low = d < 0; if (d < -beach + 1.1 || (Math.abs(d) < 0.7)) continue;
      if (!away(x, z, data.spots, 1) || !away(x, z, beachAt, 1.5) || !away(x, z, gifts, 0.8) || !away(x, z, docks, 1.6) || !away(x, z, all, low ? 0.7 : 1.1)) continue;
      const kind = ['shell', 'pebble', 'shell', 'pebble', 'shell', 'pebble', 'shell', 'pebble', 'star'][all.length % 9], p = { x, z, y: low ? SAND : Y, s: (kind === 'star' ? 1 : 0.8) + q() * 0.6, yaw: q() * TAU, hex: HUES[kind][(q() * HUES[kind].length) | 0] }; all.push(p); out[kind].push(p);
    }
    return out;
  };
  const sandy = clay({}, { scale: 0.8, bump: 1.4 });
  function planting(scene) {
    const g = isle.planting(scene), lie = keep('scatter', scatter), M = new THREE.Matrix4(), H = new THREE.Color();
    for (const kind of Object.keys(MAKE)) {
      const list = lie[kind], im = new THREE.InstancedMesh(keep('bit-' + kind, MAKE[kind]), sandy, list.length); im.receiveShadow = im.castShadow = true; im.frustumCulled = false;
      list.forEach((p, i) => { im.setMatrixAt(i, place(p.x, p.y, p.z, { yaw: p.yaw, s: p.s }, M)); im.setColorAt(i, H.set(p.hex)); }); g.add(im);
    }
    return g;
  }
  return { ...isle, terrain, planting };
}
