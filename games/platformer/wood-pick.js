// The hero picker: two carved frames, each cat in front of its own acting out its move.
import { THREE, P, TAU, THICK, Spring, clamp, lerp, hash, put, group, piece, paint, glow, bake, ball, carved, cloudy, withHole, smoothly } from '../../home-wood-stuff.js';
import { woodSky, QUIET } from '../../home-wood-parts.js';
import { studs } from '../../home-wood-page.js';
import { cat } from '../../home-wood-cats.js';
import { letter, advance, nameOf } from '../../home-wood-letters.js';
import { gumTree, clear } from './wood-parts.js';

const HEROES = [
  { id: 'batman', name: 'Batman', move: 'Double jump!', hex: P.navy, back: '#f6c65a' },
  { id: 'roxy', name: 'Roxy', move: 'Hold jump: float!', hex: P.red, back: '#8fd3dd' },
];
const EVERY = 5.6, W = 4.3, BOARD = 1.7, G = 11, SUB = 0.58;
const DIM = new THREE.Color('#a8722e'), LIT = new THREE.Color('#ffd15c').multiplyScalar(1.5);

// where each cat is, in its own units, s seconds into its move, or null: { y, x, arms 0..1, puff: seconds since the second jump, float }
const V1 = 5, S1 = 0.4, Y1 = V1 * S1 - (G / 2) * S1 * S1, V2 = 5.2, END = (V2 + Math.sqrt(V2 * V2 + 2 * G * Y1)) / G;
const UP = 0.52, V = 6.1, TOP = V * UP - (G / 2) * UP * UP, FALL = 0.62, DOWN = UP + TOP / FALL;
const MOVE = [
  (s) => {
    if (s < 0 || s > S1 + END) return null; if (s < S1) return { y: V1 * s - (G / 2) * s * s, x: 0, arms: 0.55, puff: -1 };
    const q = s - S1; return { y: Math.max(0, Y1 + V2 * q - (G / 2) * q * q), x: 0, arms: clamp(1 - q * 0.6), puff: q };
  },
  (s) => {
    if (s < 0 || s > DOWN) return null; if (s < UP) return { y: V * s - (G / 2) * s * s, x: 0, arms: clamp(s / UP) * 0.86, puff: -1 };
    const q = s - UP; return { y: TOP - q * FALL, x: Math.sin(q * 2.2) * 0.16, arms: 0.86 * clamp((DOWN - s) / 0.2), puff: -1, float: true };
  },
];

function frame(world, h, i, H) {
  const g = group(world), box = group(g), cut = (w, q, n, o) => carved(w, q, i * 7 + n, o);
  piece(box, withHole(cut(W, H, 2), cut(W - 0.7, H - 0.7, 3, { inward: -1 })), P.white, 0, 0, 0, 1.1); piece(box, withHole(cut(W + 0.2, H + 0.2, 4), carved(W - 0.47, H - 0.47, 1, { wave: 0 })), h.hex, 0, 0, -THICK - 0.03); studs(box, W - 0.36, H - 0.36, THICK * 1.1);
  const wall = paint(h.back, { id: 'in' }), iw = W - 0.24, ih = H - 0.24; wall.emissive.set(h.back); wall.emissiveIntensity = 0.2; put(box, new THREE.BoxGeometry(iw, ih, 0.06), wall, 0, 0, -1.15).receiveShadow = false;
  for (const [w, q, x, y] of [[iw, 0.06, 0, ih / 2], [iw, 0.06, 0, -ih / 2], [0.06, ih, -iw / 2, 0], [0.06, ih, iw / 2, 0]]) { const m = put(box, new THREE.BoxGeometry(w, q, 1.0), wall, x, y, -0.62); m.castShadow = x > 0 || y < 0; m.receiveShadow = false; }
  const leaves = []; // inside: Batman's sunburst and two clouds like steps, Roxy's wind and leaves
  if (!i) {
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, r = H * 0.72, at = (b) => [clamp(Math.cos(b) * r, -iw / 2, iw / 2), clamp(Math.sin(b) * r, -ih / 2, ih / 2)]; piece(box, [[0, 0], at(a - 0.12), at(a + 0.12)], '#ffdc85', 0, 0, -1.1, 0.4); }
    piece(box, cloudy(0.62), P.white, -1.0, -H * 0.2, -0.85); piece(box, cloudy(0.62), P.white, 0.95, H * 0.16, -0.85);
  } else {
    piece(box, cloudy(0.6), P.white, 0.85, H * 0.27, -1.0); piece(box, cloudy(0.42), P.white, -1.1, H * 0.06, -1.0);
    for (let k = 0; k < 6; k++) { const q = group(g, 0, 0, -0.6 + (k % 2) * 0.25, true); piece(q, smoothly([[-0.26, 0], [-0.05, 0.085], [0.26, 0.02], [-0.04, -0.06]], 26), ['#7fa552', '#c98a3c', '#5e9a68'][k % 3], 0, 0, 0, 0.5); leaves.push(q); }
  }
  for (const [y, hex, z, a] of [[-H * 0.22, P.hills[0], -0.95, 0.24], [-H * 0.31, P.hills[1], -0.7, -0.18]]) piece(box, [[-iw / 2, -ih / 2], ...Array.from({ length: 25 }, (_, k) => [-iw / 2 + (k / 24) * iw, y + Math.sin((k / 24) * 3 + i * 2) * a]), [iw / 2, -ih / 2]], hex, 0, 0, z);
  bake(box);
  // the name board, hung under the frame
  const y = -H / 2 - BOARD / 2 + 0.02, sign = group(g); for (const s of [-1, 1]) piece(sign, [[-0.05, 0], [0.05, 0], [0.05, 0.5], [-0.05, 0.5]], P.brown2, s * 1.4, y + 0.55, -0.12, 0.8);
  piece(sign, carved(W - 0.02, BOARD, i + 40), h.hex, 0, y, -0.2); piece(sign, carved(W - 0.26, BOARD - 0.24, i + 50, { wave: 0.04 }), P.white, 0, y, -0.06);
  const n = nameOf(h.name), k = 0.62; put(sign, n.geo, P.ink, 0, y + 0.2, -0.06 + THICK, [k, k, 1]);
  const m = nameOf(h.move, 0.075), q = Math.min(0.36, (W - 0.75) / m.w); put(sign, m.geo, h.hex, 0, y - 0.45, -0.06 + THICK, [q, q, 1]); sign.children.forEach((c) => { c.receiveShadow = false; }); bake(sign); // the words stay clear of the cat's shadow
  // the podium
  const foot = -H / 2 + 0.66, drum = group(g, 0, 0, 0.75); for (const [r, d, hex, at] of [[1.3, 0.34, h.hex, -0.17], [1.36, 0.09, P.white, -0.02], [1.45, 0.1, P.beech, -0.36]]) put(drum, new THREE.CylinderGeometry(r, r, d, 44), hex, 0, foot + at, 0); bake(drum);
  // picked: a gold rim, and bulbs along the frame
  const halo = group(g, 0, 0, -0.34); glow(piece(halo, withHole(carved(W + 0.62, H + 0.62, i + 60), carved(W - 0.3, H - 0.3, 1, { wave: 0 })), P.yellow), 0.35); piece(halo, withHole(cut(W + 0.38, H + 0.38, 4), carved(W - 0.3, H - 0.3, 1, { wave: 0 })), P.ink, 0, 0, 0.05);
  const spots = [], a = (W - 0.36) / 2, b = (H - 0.36) / 2, nx = 9, ny = Math.round((nx * H) / W); for (let j = 1; j < nx; j++) for (const s of [1, -1]) spots.push([-a + (j / nx) * 2 * a, s * b]); for (let j = 1; j < ny; j++) for (const s of [1, -1]) spots.push([s * a, -b + (j / ny) * 2 * b]);
  spots.sort((p, r) => Math.atan2(p[1], p[0]) - Math.atan2(r[1], r[0]));
  const bulbs = new THREE.InstancedMesh(ball(0.075, 12, 8), new THREE.MeshLambertMaterial({ color: '#ffffff' }), spots.length), mm = new THREE.Matrix4(), c = new THREE.Color(); bulbs.frustumCulled = false; g.add(bulbs);
  spots.forEach(([x, r], j) => { bulbs.setMatrixAt(j, mm.makeTranslation(x, r, THICK * 1.1 + 0.02)); bulbs.setColorAt(j, DIM); });
  // the puff of the second jump: a ring of small wooden balls
  const puff = group(g, 0, 0, 0.6, true), bits = Array.from({ length: 8 }, (_, j) => put(puff, ball(0.1, 12, 8), j % 2 ? P.white : P.yellow)); puff.visible = false;
  const it = cat(h.id); g.add(it.g);
  return { g, halo, leaves, puff, bits, it, foot, on: new Spring(150, 14), pop: new Spring(200, 11), sq: new Spring(260, 14), was: false, up: 0,
    light(v, t) { for (let j = 0; j < spots.length; j++) bulbs.setColorAt(j, c.copy(DIM).lerp(LIT, clamp(v) * (0.7 + 0.3 * Math.sin(t * 4 - j * (TAU / 7))))); bulbs.instanceColor.needsUpdate = true; } };
}

// view: the stage of home-wood-parts.js, shared with the map. tall: an upright screen
export function pickScene(view, tall) {
  const world = group(view.world), { clouds } = woodSky(world), H = tall ? 7.4 : 5.1, size = (H - 1.2) / 5.25, frames = HEROES.map((h, i) => frame(world, h, i, H));
  const land = group(world), title = group(world, 0, 0, 0.2), letters = [], sub = group(world, 0, 0, 0.2); let L = null, now = 0, picked = 0, cheer = -99;
  const word = 'Sky Hop', long = [...word].reduce((w, ch) => w + advance(ch), 0); let at = -long / 2, tint = 0;
  for (const ch of word) { const a = advance(ch); if (ch !== ' ') { const g = letter(ch, [P.red, P.yellow, P.teal, P.navy][tint++ % 4]); title.add(g); letters.push({ g, x: at + a / 2, s: new Spring(130, 9) }); } at += a; }
  put(sub, nameOf('Pick your hero!', 0.2).geo, P.ink, 0.03, -0.04, 0); put(sub, nameOf('Pick your hero!', 0.095).geo, P.white, 0, 0, 0.06); sub.scale.set(SUB, SUB, 1);

  function layout(W0, H0) {
    const [vw, vh] = tall ? [8.7, 15.6] : [15.4, 11.5], u = Math.min(W0 / vw, H0 / vh), hw = W0 / 2 / u, hh = H0 / 2 / u; L = { W: W0, H: H0, u, hw, hh }; view.fit(L);
    L.k = tall ? Math.min(0.94, (2 * hw - 0.7) / (2 * W + 0.7)) : 1; L.gap = tall ? (W * L.k) / 2 + 0.13 : W / 2 + 0.75; L.y = tall ? -1.3 : -hh + BOARD + 0.62 + H / 2;
    const top = L.y + (H / 2) * L.k, room = hh - top; title.position.y = top + room * (tall ? 0.5 : 0.62); title.scale.setScalar(tall ? 1.3 : Math.min(1.7, room * 0.52)); sub.position.y = top + (tall ? 0.8 : room * 0.2);
    land.children.slice().forEach(clear); const hill = group(land), x0 = -hw - 1.5, w = 2 * hw + 3, line = (f) => [[x0, -hh - 2], ...Array.from({ length: 61 }, (_, i) => { const x = x0 + (i / 60) * w; return [x, f(x)]; }), [x0 + w, -hh - 2]];
    const base = tall ? L.y - 0.6 : -hh * 0.24, far = (x) => base + 0.7 * Math.sin(x * 0.42 + 0.6), mid = (x) => base - hh * 0.2 + 0.5 * Math.sin(x * 0.5 + 2.6), near = (x) => -hh * 0.8 + 0.22 * Math.sin(x * 0.7 + 1);
    piece(hill, line(far), P.hills[0], 0, 0, -3.3); piece(hill, line(mid), P.hills[1], 0, 0, -2.6); piece(hill, line(near), P.hills[2], 0, 0, -1.6);
    for (const [x, s] of tall ? [[-hw + 0.5, 1.3], [hw - 0.4, 1.6]] : [[-hw + 0.9, 2.3], [-hw + 2.3, 1.7], [hw - 1.9, 2.5], [hw - 0.7, 1.8]]) gumTree(hill, x, mid(x) - 0.1, -2.4, s);
    for (let i = 0; i < 9; i++) { const x = -hw + 0.5 + ((i + hash(i, 3) * 0.6) / 9) * 2 * hw, y = near(x) + 0.05; piece(hill, [[-0.03, 0], [0.03, 0], [0.03, 0.34], [-0.03, 0.34]], P.teal, x, y, -1.45, 0.4); put(hill, ball(0.15, 14, 10), [P.red, P.white, P.yellow][i % 3], x, y + 0.4, -1.36, [1, 1, 0.5]); }
    bake(hill);
  }
  function act(f, i, dt, t, ptr) { // the cat: Batman moves first, then Roxy, turn about
    const on = i === picked, ch = on && t - cheer < 2.2, s = ((t - 1.3) % EVERY) - (i ? 2.1 : 0), m = t > 1.3 && t - cheer >= 2.2 ? MOVE[i](s) : null, x = (i ? 1 : -1) * L.gap;
    if (f.was && !m) f.sq.kick(-3.2); if (!f.was && m) f.sq.kick(2); f.was = !!m;
    const q = 1 + clamp(f.sq.step(dt), -0.3, 0.3) * 0.5, y = (m ? m.y : 0) + (ch ? Math.abs(Math.sin((t - cheer) * 5.6)) * 0.6 : 0), c = f.it.g;
    c.position.set(m ? m.x : 0, f.foot + 0.02 + y * size, 0.85); c.scale.set(size / Math.sqrt(q), size * q, size / Math.sqrt(q)); c.rotation.set(0.05, i ? -0.16 : 0.16, m && m.float ? Math.sin((s - UP) * 2.2 + 1.4) * 0.09 : 0);
    f.up += ((ch ? 1 : m ? m.arms : 0) - f.up) * Math.min(1, dt * 14);
    const look = m ? [0, y > 1 ? 0.35 : 0.1] : ptr.on && t - ptr.moved < 2 ? [clamp((ptr.x * L.hw - x) / 4, -1, 1), clamp((ptr.y * L.hh - L.y) / 5, -1, 1)] : [(i ? -1 : 1) * 0.3, 0.05];
    f.it.step(dt, t + i * 1.7, { look, happy: ch ? 1 : 0, up: f.up, wave: 0, tuck: 0 });
    const pf = m && m.puff >= 0 && m.puff < 0.5 ? m.puff / 0.5 : -1; f.puff.visible = pf >= 0; if (pf < 0) return;
    f.puff.position.y = f.foot + Y1 * size; f.bits.forEach((b, n) => { const a = (n / 8) * TAU, r = 0.5 + pf; b.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.35 - pf * 0.2, 0.5 - Math.sin(a) * 0.3); b.scale.setScalar(1.3 * (1 - pf)); });
  }
  return {
    root: world, tall, layout,
    boxes: () => frames.map((f, i) => { const x = (i ? 1 : -1) * L.gap, a = view.px(x - (W / 2) * L.k, L.y + (H / 2) * L.k), b = view.px(x + (W / 2) * L.k, L.y - (H / 2 + BOARD) * L.k); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; }),
    pick(id) { const i = HEROES.findIndex((h) => h.id === id); if (i !== picked) frames[i].pop.kick(2.5); picked = i; },
    show() { cheer = -99; },
    cheer() { cheer = now; frames[picked].pop.kick(4); },
    step(dt, t, ptr = QUIET) {
      now = t; view.step(dt, t, ptr); clouds(t);
      letters.forEach((q, i) => { if (t > 0.25 + i * 0.07) q.s.goal = 1; const u = q.s.step(dt); q.g.position.set(q.x, (1 - u) * 5 + Math.sin(t * 1.2 + i * 0.7) * 0.035, 0); q.g.rotation.z = Math.sin(t * 0.8 + i * 1.3) * 0.03 + (i % 2 ? -0.04 : 0.04); });
      frames.forEach((f, i) => {
        f.on.goal = i === picked ? 1 : 0; const side = i ? 1 : -1, o = f.on.step(dt), p = f.pop.step(dt); f.g.position.set(side * L.gap, L.y + Math.sin(t * 0.9 + i * 1.6) * 0.02, 0); f.g.scale.setScalar(L.k * (1 + p * 0.05)); f.g.rotation.z = -side * 0.012 * (1 - o) + p * 0.05 * side;
        f.halo.scale.setScalar(lerp(0.9, 1, clamp(o, 0, 1.2))); f.halo.visible = o > 0.03; f.light(o, t);
        f.leaves.forEach((q, n) => { const a = hash(n, 5) * 9 + t * (0.1 + hash(n, 6) * 0.07), v = a % 1; q.position.x = lerp(-W * 0.42, W * 0.42, v); q.position.y = lerp(H * 0.36, -H * 0.18, v) + hash(n, 7) * 0.7 - 0.4 + Math.sin(a * 19) * 0.16; q.rotation.z = Math.sin(a * 19 + 1) * 0.6; q.scale.setScalar(Math.max(0.01, Math.sin(v * Math.PI)) ** 0.4); });
        act(f, i, dt, t, ptr);
      });
    },
  };
}
