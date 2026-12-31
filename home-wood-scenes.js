// The wooden homepage's four pictures (index.html), each a small box with depth. The window is 3.9 wide and 3.2
// high round (0, 0); its back wall is at z -1.1 and its frame at z 0, so whatever stands past 0 leans out of it.
// Each gives { g, back, step(dt, t, fun) }: fun runs 0..1 while the picture plays its moment, else it is 0.
import { THREE, P, THICK, TAU, clamp, lerp, ease, span, put, group, piece, paint, flat, pole, turned, ball, bake, join, smoothly, disc, rect, cloudy } from './home-wood-stuff.js';
import { head } from './home-wood-cats.js';
import { PICS } from './home-wood-plan.js';
import { buildHorseRound, animateHorseRound } from './games/village/horse.js';

const CLOUD = '#ffffff', SUN = '#ffe58a', INKY = '#3a3350', PAW = '#fffaf0', WALL = '#fff1cf';
// a layer of sea, its top a row of bumps; and a layer of hill through some points: both cover the window's foot
const wave = (top, bump, n, phase = 0) => { const p = [[-2.15, -1.75]]; for (let i = 0; i <= 80; i++) { const x = -2.15 + (i / 80) * 4.3; p.push([x, top + Math.abs(Math.sin((x * n) / 2 + phase)) * bump]); } p.push([2.15, -1.75]); return p; };
export const spline = (pts, n) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [p.x, p.y]);
const rise = (pts) => [[-2.15, -1.75], ...spline(pts, 40), [2.15, -1.75]];
const fir = (w, h) => { const r = [[0, h], [w * 0.55, h * 0.62], [w * 0.3, h * 0.62], [w * 0.8, h * 0.32], [w * 0.45, h * 0.32], [w, 0]]; return [...r.slice().reverse(), ...r.slice(1).map(([x, y]) => [-x, y])]; };

function clouds(g, list) { // [x, y, size, z]: each drifts a little, a small one further
  const all = list.map(([x, y, s, z]) => { const c = group(g, x, y, z, true); flat(piece(c, cloudy(s), CLOUD, 0, 0, 0, 0.7)); return { c, x, s }; });
  return (t) => all.forEach(({ c, x, s }, i) => { c.position.x = x + ((Math.sin(t * 0.22 + i * 2.3) * 0.16) / s) * 0.4; });
}
const seas = (g, list) => list.map(([hex, y, z, bump, n], i) => { const w = group(g, 0, 0, z, true); piece(w, wave(y, bump, n - i, i), hex); return w; });

// ---------------------------------------------------------------- Sky Hop: the ship in the harbour, Roxy on the tyre swing
function boat(g) {
  const ship = group(g, 0.62, -0.72, -0.5, true);
  piece(ship, smoothly([[-1.02, 0.5], [-0.3, 0.42], [0.5, 0.42], [1.12, 0.62], [0.92, 0.0], [0.7, -0.32], [-0.7, -0.32], [-0.9, 0.05]], 70), P.brown);
  for (const y of [0.24, 0.02]) piece(ship, rect(1.62, 0.045), P.brown2, 0, y, 0.12, 0.35);
  for (const x of [-0.5, 0, 0.5]) { piece(ship, disc(0.1, 0.1, 24), P.beech, x, 0.13, 0.13, 0.5); piece(ship, disc(0.06, 0.06, 20), P.ink, x, 0.13, 0.13 + THICK * 0.5, 0.35); }
  put(ship, pole(0.045, 0.035, 1.55, 0.4, 12), P.beech, 0.2, 0, -0.05);
  piece(ship, smoothly([[0.08, 0.62], [0.86, 0.72], [0.66, 1.2], [0.1, 1.78]], 40), '#fff8e7', 0.2, 0, -0.04, 0.6);
  piece(ship, [[0, 0], [-0.5, 0.12], [0, 0.26]], P.red, 0.18, 1.7, -0.04, 0.5);
  piece(ship, rect(0.62, 0.36), WALL, -0.42, 0.42, -0.04, 0.8);
  for (let i = 0; i < 6; i++) piece(ship, rect(0.13, 0.16), i % 2 ? CLOUD : P.teal, -0.745 + i * 0.13, 0.76, 0.02, 0.8);
  return bake(ship);
}
function harbour() {
  const g = new THREE.Group(), drift = clouds(g, [[-0.4, 0.9, 0.42, -0.95], [0.95, 0.5, 0.3, -0.9]]), roof = '#5fae8c', leaf = ['#4fa04b', '#6cbb55', '#86cc62'];
  flat(piece(g, disc(0.34), SUN, 1.25, 1.02, -1.02, 0.5));
  for (const [x, w, h] of [[-1.75, 0.26, 0.95], [-0.32, 0.24, 0.8], [1.35, 0.27, 1.0], [1.72, 0.22, 0.75]]) piece(g, fir(w, h), '#3f8f63', x, -0.42, -0.9, 0.7);
  piece(g, rect(1.25, 0.5), WALL, -1.05, -0.42, -0.84, 0.8); piece(g, [[-0.72, 0], [0.72, 0], [0.56, 0.2], [-0.56, 0.2]], roof, -1.05, 0.08, -0.82, 0.8); piece(g, disc(0.17, 0.2, 24), roof, -1.05, 0.28, -0.84, 0.8);
  for (let i = 0; i < 5; i++) piece(g, rect(0.12, 0.24), P.teal, -1.5 + i * 0.225, -0.32, -0.74, 0.3);
  const sea = seas(g, [[P.sea[0], -0.42, -0.68, 0.1, 6.5], [P.sea[1], -0.72, -0.3, 0.1, 6.5], [P.sea[2], -1.16, -0.02, 0.1, 6.5]]), ship = boat(g);
  bake(g);
  // the swing hangs from a leafy branch over the frame's top edge
  const tree = group(g, -0.95, 1.36, 0.34, true);
  for (const [x, y, r, c] of [[-0.5, 0.0, 0.33, 0], [0.46, 0.02, 0.31, 0], [0, 0.12, 0.4, 1], [-0.22, -0.16, 0.24, 2], [0.26, -0.14, 0.22, 2]]) put(tree, ball(r, 26, 18), leaf[c], x, y, 0, [1, 0.86, 0.55]);
  bake(tree);
  const rope = group(g, -0.95, 1.3, 0.34, true), rock = group(rope, 0, -2.0, 0, true), roxy = head('roxy'), seat = group(rock, 0, 0.56, 0.1);
  put(rope, new THREE.CylinderGeometry(0.03, 0.03, 1.72, 8).translate(0, -0.86, 0), '#d9a860'); put(rock, new THREE.TorusGeometry(0.29, 0.115, 14, 36), INKY);
  roxy.g.scale.setScalar(0.4); seat.add(roxy.g); for (const s of [-1, 1]) put(rock, ball(0.1, 16, 12), PAW, s * 0.19, 0.27, 0.16, [1, 0.85, 1]);
  join(rock);
  let a = 0, v = 0; // how far the swing is out, and how fast it goes
  return { g, back: '#a9dbf7', step(dt, t, fun) {
    drift(t); sea.forEach((w, i) => { w.position.x = Math.sin(t * (0.7 + i * 0.2) + i * 1.9) * 0.1; w.position.y = Math.sin(t * 1.3 + i) * 0.025; });
    ship.rotation.z = Math.sin(t * 1.1) * 0.035; ship.position.y = -0.72 + Math.sin(t * 1.3 + 0.6) * 0.035;
    v += ((Math.sin(t * 1.9) * (fun ? 0.5 : 0.24) - a) * 40 - v * 9) * dt; a += v * dt; rope.rotation.z = a; rock.rotation.z = -a * 0.35;
    roxy.step(dt, t, [clamp(v * 0.5, -1, 1), 0.1], fun ? 1 : 0);
  } };
}

// ---------------------------------------------------------------- the kart: over the hill, through the gate, out of the picture
function buildKart(who = 'batman', hex = P.kart) { // a cat at the wheel
  const b = new THREE.Group(), wheels = [], cat = head(who), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), roll = (r, w, n) => new THREE.CylinderGeometry(r, r, w, n).rotateZ(Math.PI / 2);
  put(b, ball(0.5), hex, 0, 0.24, 0.1, [0.62, 0.38, 1.25]); put(b, ball(0.3), hex, 0, 0.26, 0.55, [1, 0.62, 1]); put(b, ball(0.12), P.yellow, 0, 0.3, 0.84, [1, 0.8, 0.7]);
  put(b, box(0.82, 0.07, 0.2), P.yellow, 0, 0.62, -0.56); for (const x of [-0.26, 0.26]) put(b, box(0.07, 0.22, 0.1), P.ink, x, 0.5, -0.55);
  for (const x of [-0.42, 0.42]) for (const z of [-0.38, 0.5]) { const w = group(b, x, 0.16, z, true); put(w, roll(0.23, 0.2, 26), P.ink); put(w, roll(0.11, 0.23, 18), P.yellow); wheels.push(w); }
  put(b, turned([[0, 0], [0.22, 0], [0.2, 0.25], [0.12, 0.36], [0, 0.38]], 20), '#26252d', 0, 0.3, -0.12); put(b, new THREE.TorusGeometry(0.14, 0.03, 8, 22), P.ink, 0, 0.56, 0.2).rotation.x = -0.5;
  cat.g.scale.setScalar(0.42); cat.g.position.set(0, 0.96, -0.06); cat.g.userData.live = true; b.add(cat.g);
  return { b: join(bake(b)), wheels, cat };
}
function racing() {
  const g = new THREE.Group(), drift = clouds(g, [[-1.05, 0.95, 0.36, -0.95], [0.75, 0.72, 0.3, -0.92]]);
  flat(piece(g, disc(0.32), '#fff0a0', -0.1, 1.15, -1.04, 0.5));
  piece(g, rise([[-2.15, -0.05], [-1.1, 0.32], [0, 0.1], [1.1, 0.42], [2.15, 0.12]]), '#c9d6a0', 0, 0, -0.96, 0.7); piece(g, rise([[-2.15, -0.45], [-0.8, -0.12], [0.6, -0.02], [2.15, -0.42]]), '#9cc09a', 0, 0, -0.76);
  const mid = [[0.62, -0.06, 0.12], [0.98, -0.3, 0.22], [0.72, -0.62, 0.36], [0.02, -1.0, 0.56], [-0.7, -1.75, 0.95]], side = (k, w) => spline(mid.map(([x, y, h]) => [x + k * (h * 0.5 + w), y]), 30), road = (w) => [...side(-1, w), ...side(1, w).reverse()];
  piece(g, road(0.09), P.teal, 0, 0, -0.62, 0.5); piece(g, road(0), '#f0d3a0', 0, 0, -0.62 + THICK * 0.5, 0.4);
  for (const x of [0.32, 0.94]) piece(g, rect(0.05, 0.62), P.ink, x, -0.06, -0.56, 0.5); // the gate, its board in squares
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) piece(g, rect(0.11, 0.1), (i + j) % 2 ? CLOUD : P.ink, 0.355 + i * 0.11, 0.44 + j * 0.1, -0.54, 0.5);
  // skittles, not cones or striped barriers: nothing in a kart picture looks like every other kart game
  const pin = [[0, 0], [0.13, 0], [0.17, 0.12], [0.17, 0.26], [0.09, 0.44], [0.07, 0.52], [0.11, 0.62], [0.09, 0.72], [0, 0.77]];
  for (const [x, y, z, c] of [[1.12, -1.12, -0.2, P.red], [1.42, -1.3, -0.08, P.teal], [1.66, -1.08, -0.24, P.navy]]) { put(g, turned(pin, 24), c, x, y, z); put(g, turned([[0.09, 0.43], [0.098, 0.44], [0.08, 0.51], [0.07, 0.52]], 24), P.cream, x, y, z); }
  for (const [x, y, r, c, cone] of [[-1.62, -0.3, 0.27, P.teal, 0], [-1.2, -0.26, 0.2, P.red, 1], [1.72, -0.34, 0.25, P.yellow, 0], [-0.55, 0.0, 0.15, P.navy, 1]]) { // toy trees
    piece(g, rect(0.06, r * 1.5), P.beech, x, y, -0.66, 0.7);
    if (cone) piece(g, [[-r, 0], [r, 0], [0, r * 2.4]], c, x, y + r * 0.9, -0.62); else put(g, ball(r), c, x, y + r * 1.9, -0.58, [1, 1, 0.5]);
  }
  bake(g);
  const { b, wheels, cat } = buildKart(), k = group(g, 0, 0, 0, true); k.add(b);
  const puffs = [0, 1, 2].map((i) => { const p = group(g, 0, 0, 0, true); put(p, ball(0.16, 16, 12), CLOUD); return { p, i }; });
  const far = [0.6, -0.12, -0.5, 0.2], near = [-1.0, -1.28, 0.62, 1.18]; // x, y, z, size
  return { g, back: '#ffd9a0', step(dt, t, fun) { // its moment: back over the hill, then down the road and out again
    drift(t); const p = !fun ? 1 : fun < 0.3 ? 1 - ease(fun / 0.3) : fun < 0.4 ? 0 : ease((fun - 0.4) / 0.6) ** 1.3, on = fun ? 1.6 : 1;
    const up = !fun ? 0 : fun < 0.3 ? Math.sin((fun / 0.3) * Math.PI) * 0.6 : Math.sin(span(fun, 0.62, 1) * Math.PI) * 0.75;
    k.position.set(lerp(far[0], near[0], p) + Math.sin(p * Math.PI) * 0.35, lerp(far[1], near[1], p) + up + Math.abs(Math.sin(t * 8)) * 0.018 * p, lerp(far[2], near[2], p)); k.scale.setScalar(lerp(far[3], near[3], p));
    b.rotation.set(0.12 - up * 0.35, -0.62, 0.08 + Math.sin(t * 2.2) * 0.02); for (const w of wheels) w.rotation.x += dt * 7 * on;
    cat.step(dt, t, [-0.1, 0.1], fun > 0.6 ? 1 : 0);
    puffs.forEach(({ p: q, i }) => { const u = (t * 0.9 * on + i / 3) % 1; q.position.set(k.position.x + (0.78 + u * 0.7) * k.scale.x, k.position.y + (0.1 + u * 0.35) * k.scale.x, k.position.z - 0.25); q.scale.setScalar(Math.max(0.001, Math.sin(u * Math.PI) * k.scale.x)); });
  } };
}

// ---------------------------------------------------------------- Pebble Isle: palms, a small house, waves, and the horse
const LEAF = smoothly([[0, -0.05], [0.28, 0.12], [0.62, -0.02], [0.78, -0.28], [0.5, -0.12], [0.22, -0.02]], 40);
export function palm(g, x, y, h, z, lean) { // gives its six leaves, each { f, a: the turn it rests at }
  piece(g, smoothly([[-0.08, 0], [0.08, 0], [lean * 0.5 + 0.055, h * 0.5], [lean + 0.045, h], [lean - 0.045, h], [lean * 0.5 - 0.06, h * 0.5]], 50), P.brown, x, y, z);
  const top = group(g, x + lean, y + h, z + 0.08, true);
  for (const s of [-1, 1]) put(top, ball(0.075, 12, 10), P.brown2, s * 0.07, -0.08, 0.1);
  join(top);
  return [-0.35, 0.5, 1.25, -1.25, -0.5, 0.35].map((a, i) => { const f = group(top, 0, 0, (i % 3) * 0.03, true); piece(f, i > 2 ? LEAF.map(([p, q]) => [-p, q]) : LEAF, i % 2 ? '#3fa052' : '#5bbb58', 0, 0, 0, 0.7); return { f, a }; });
}
function island() {
  const g = new THREE.Group(), drift = clouds(g, [[-1.1, 0.98, 0.38, -0.95], [0.35, 1.05, 0.3, -0.92]]);
  flat(piece(g, disc(0.34), SUN, 1.3, 0.98, -1.02, 0.5)); piece(g, rect(4.3, 1.8, 0, -1.75), P.sea[0], 0, 0, -1.0, 0.6);
  piece(g, smoothly([[-1.7, -0.95], [-1.3, -0.62], [-0.4, -0.45], [0.7, -0.46], [1.45, -0.66], [1.75, -0.95], [1.2, -1.25], [-1.2, -1.25]], 80), P.sand, 0, 0, -0.62);
  piece(g, smoothly([[-1.3, -0.78], [-0.9, -0.42], [-0.1, -0.2], [0.8, -0.3], [1.3, -0.62], [1.2, -0.92], [-1.1, -0.95]], 80), '#8ed063', 0, 0, -0.5);
  piece(g, rect(0.42, 0.32), WALL, 0.72, -0.28, -0.42); piece(g, [[-0.3, 0], [0.3, 0], [0, 0.3]], P.kart, 0.72, 0.03, -0.38); piece(g, rect(0.1, 0.18), P.brown, 0.72, -0.28, -0.3, 0.5);
  const palms = [[-1.12, -0.52, 1.12, -0.36, 0.16], [-0.52, -0.34, 1.42, -0.46, -0.1], [1.22, -0.55, 1.05, -0.3, -0.18]].map((p) => palm(g, ...p));
  const sea = seas(g, [[P.sea[1], -1.02, -0.3, 0.11, 6], [P.sea[2], -1.26, -0.02, 0.11, 6]]); bake(g);
  const spot = group(g, 0, 0, 0, true), horse = buildHorseRound();
  horse.traverse((o) => { if (o.isMesh) { if (!o.material.vertexColors) o.material = paint(`#${o.material.color.getHexString()}`); o.castShadow = o.receiveShadow = true; } });
  horse.scale.setScalar(0.6); horse.rotation.y = -0.95; spot.add(join(horse));
  return { g, back: '#9fd6f6', horse, step(dt, t, fun) {
    drift(t); sea.forEach((w, i) => { w.position.x = Math.sin(t * (0.8 + i * 0.25) + i * 2) * 0.1; w.position.y = Math.sin(t * 1.5 + i) * 0.03; });
    palms.forEach((leaves, n) => leaves.forEach(({ f, a }, i) => { f.rotation.z = a + Math.sin(t * 1.5 + n * 1.1 + i * 0.5) * 0.07; }));
    animateHorseRound(horse, t, t * (fun ? 12 : 4), fun ? 1 : 0, fun ? 0 : ease(clamp(Math.sin(t * 0.7) * 2 - 0.4)), 0); // now and then it grazes
    const out = Math.sin(fun * Math.PI); spot.position.set(-0.1 - out * 0.6, -0.78 + Math.abs(Math.sin(fun * TAU)) * 0.5, out * 0.6); spot.rotation.z = Math.sin(fun * TAU * 2) * 0.1;
  } };
}

// ---------------------------------------------------------------- chess: a knight leaps its L between the others, on a tilted board
export const KNIGHT = [[-0.2, 0], [0.2, 0], [0.17, 0.16], [0.13, 0.3], [0.19, 0.42], [0.2, 0.56], [0.12, 0.7], [0.02, 0.78], [0, 0.88], [-0.06, 0.78], [-0.17, 0.7], [-0.3, 0.55], [-0.33, 0.46], [-0.26, 0.4], [-0.14, 0.45], [-0.05, 0.43], [-0.14, 0.28], [-0.18, 0.15]];
const FOOT = [[0, 0], [0.21, 0], [0.22, 0.05], [0.16, 0.1]];
export const MEN = { // outlines, turned round
  foot: [...FOOT, [0, 0.12]], pawn: [...FOOT, [0.08, 0.2], [0.07, 0.32], [0.13, 0.36], [0.06, 0.39], [0.13, 0.47], [0.12, 0.56], [0, 0.62]],
  rook: [...FOOT, [0.12, 0.2], [0.11, 0.46], [0.18, 0.52], [0.18, 0.66], [0.11, 0.66], [0.11, 0.6], [0, 0.6]],
};
function chessSet(g) { // gives step(t, fun)
  const S = 0.52, at = (i, j) => [(i - 2) * S, (j - 1) * S], box = (w, h, d) => new THREE.BoxGeometry(w, h, d), lie = group(g, 0, 0.36, 0); lie.rotation.x = 0.36;
  put(lie, box(S * 5 + 0.2, 0.12, S * 3 + 0.2), P.ink, 0, -0.04, 0);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const [x, z] = at(i, j); put(lie, box(S * 0.98, 0.06, S * 0.98), (i + j) % 2 ? P.navy : '#fff3dc', x, 0.04, z); }
  const pawn = turned(MEN.pawn, 22), rook = turned(MEN.rook, 22);
  const still = [[pawn, P.red, 1, 1], [rook, P.red, 0, 0], [pawn, P.teal, 3, 1], [rook, P.teal, 4, 0]].map(([geo, hex, i, j]) => { const q = group(lie, at(i, j)[0], 0.07, at(i, j)[1], true); put(q, geo, hex); return q; });
  const knight = group(lie, 0, 0, 0, true), cut = new THREE.Shape(spline(KNIGHT, 60).map(([x, y]) => new THREE.Vector2(x, y)));
  put(knight, turned(MEN.foot, 22), P.yellow); put(knight, new THREE.ExtrudeGeometry(cut, { depth: 0.14, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 4 }).translate(0, 0.1, -0.07), P.yellow);
  for (const s of [-1, 1]) { put(knight, ball(0.035, 12, 10), P.ink, -0.1, 0.72, s * 0.125); put(knight, ball(0.012, 8, 6), CLOUD, -0.11, 0.735, s * 0.155); }
  bake(knight); bake(lie);
  const L = [[0, 2], [2, 1], [4, 2], [2, 1]], Z = 0.94, HOP = 1.9; // the squares it visits, its size, seconds a hop
  return (t, fun) => {
    const w = t / HOP, i = Math.floor(w), u = clamp((w - i) / 0.42), d = clamp((w - i - 0.42) / 0.3), a = at(...L[i % 4]), b = at(...L[(i + 1) % 4]);
    const sq = u >= 1 ? 1 - Math.sin(clamp((w - i - 0.42) / 0.14) * Math.PI) * 0.18 : 1.05; // stretched in the air, squashed as it lands
    knight.position.set(lerp(a[0], b[0], ease(u)), 0.07 + Math.sin(u * Math.PI) * 0.55 + Math.sin(fun * Math.PI) * 0.4, lerp(a[1], b[1], ease(u)));
    knight.scale.set(Z / Math.sqrt(sq), Z * sq, Z / Math.sqrt(sq)); knight.rotation.y = 0.35 + ease(fun) * TAU; knight.rotation.z = Math.sin(u * TAU) * 0.16;
    still.forEach((q, n) => { q.rotation.z = u >= 1 ? Math.sin(d * 14 + n) * 0.09 * (1 - d) : 0; }); // the landing shakes the others
  };
}
function board() {
  const g = new THREE.Group(), drift = clouds(g, [[-0.9, 0.85, 0.42, -0.95], [0.5, 1.1, 0.3, -0.92]]), table = group(g, 0, -1.42, -0.02, true);
  flat(piece(g, disc(0.34), SUN, 1.3, 0.95, -1.02, 0.5));
  piece(g, rise([[-2.15, 0.12], [-1.1, -0.1], [0.2, 0.22], [1.3, 0.0], [2.15, 0.28]]), '#b9de86', 0, 0, -0.98, 0.7); piece(g, rise([[-2.15, -0.35], [-0.6, -0.2], [0.8, -0.35], [2.15, -0.12]]), '#8bcb68', 0, 0, -0.86, 0.7);
  bake(g); table.scale.setScalar(1.2); const play = chessSet(table);
  return { g, back: '#b5e0f8', step(dt, t, fun) { drift(t); play(t, fun); } };
}

// ---------------------------------------------------------------- Kart 3D: the road out of the city under a pink sky, round felt trees, Roxy at the wheel
function city() {
  const g = new THREE.Group(), drift = clouds(g, [[-1.2, 1.0, 0.32, -0.98], [1.1, 1.18, 0.26, -0.96]]), felt = ['#e07b39', '#c23a5e', '#8f6cc9', '#e5b325', '#4aa58c'];
  piece(g, rise([[-2.15, 0.1], [-1.2, 0.5], [0, 0.22], [1.2, 0.55], [2.15, 0.2]]), '#a98bd0', 0, 0, -1.02, 0.6);
  for (const [x, w, h, c] of [[-0.62, 0.3, 0.8, '#d9b98a'], [-0.3, 0.34, 1.2, '#4f9e96'], [0.06, 0.3, 1.5, '#f3e3c3'], [0.4, 0.36, 1.05, '#c98f5a'], [0.74, 0.28, 0.72, '#5f86c9']]) { // the towers, windows in rows
    piece(g, rect(w, h), c, x, -0.05, -0.94, 0.7);
    for (let j = 0; j < Math.floor(h / 0.2) - 1; j++) for (const s of [-1, 1]) piece(g, rect(w * 0.24, 0.08), INKY, x + s * w * 0.22, 0.12 + j * 0.2, -0.86, 0.3);
  }
  piece(g, rise([[-2.15, 0.05], [-0.9, 0.1], [0, 0.02], [0.9, 0.1], [2.15, 0.02]]), '#4aa58c', 0, 0, -0.8, 0.7); piece(g, rise([[-2.15, -0.5], [-0.8, -0.3], [0.8, -0.32], [2.15, -0.55]]), '#3d9480', 0, 0, -0.7, 0.5);
  const edge = (y) => 0.1 + (0.06 - y) * 0.62; // half the road's width at that height
  piece(g, [[-edge(0.06), 0.06], [edge(0.06), 0.06], [edge(-1.75), -1.75], [-edge(-1.75), -1.75]], '#f3e3bd', 0, 0, -0.56, 0.6);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y0 = 0.06 - 1.8 * (i / 9) ** 1.5, y1 = 0.06 - 1.8 * ((i + 1) / 9) ** 1.5, a = edge(y0), b = edge(y1), w0 = a * 0.2, w1 = b * 0.2, q = [[s * a, y0], [s * (a + w0), y0], [s * (b + w1), y1], [s * b, y1]]; piece(g, s > 0 ? q.reverse() : q, i % 2 ? '#8f6cc9' : PAW, 0, 0, -0.5, 0.7); }
  for (const [x, y, r, c, z] of [[-0.86, 0.06, 0.2, 1, -0.6], [0.95, 0.04, 0.2, 3, -0.6], [-1.3, -0.2, 0.33, 0, -0.45], [1.42, -0.22, 0.36, 2, -0.45], [-1.72, -0.75, 0.42, 3, -0.2], [1.78, -0.78, 0.4, 1, -0.2]]) { piece(g, rect(0.08, r * 1.6), P.beech, x, y, z, 0.7); put(g, ball(r), felt[c], x, y + r * 2.0, z + 0.04, [1, 0.95, 0.5]); }
  bake(g);
  const { b, wheels, cat } = buildKart('roxy', '#4c74d9'), k = group(g, 0, 0, 0, true), gem = group(g, 0.62, -0.62, 0.1, true); k.add(b);
  put(gem, new THREE.OctahedronGeometry(0.17), '#3f8fe8', 0, 0, 0, [1, 1.15, 0.8]); // a gem to pick up on the way
  const far = [0.0, 0.0, -0.42, 0.18], near = [-0.12, -1.2, 0.62, 1.2]; // x, y, z, size
  return { g, back: '#f3bccb', step(dt, t, fun) { // its moment: back to the city, then down the road, taking the gem
    drift(t); const p = !fun ? 1 : fun < 0.28 ? 1 - ease(fun / 0.28) : ease((fun - 0.28) / 0.72) ** 1.25, on = fun ? 1.8 : 1, weave = Math.sin(p * Math.PI) * 0.4;
    k.position.set(lerp(far[0], near[0], p) + weave, lerp(far[1], near[1], p) + Math.abs(Math.sin(t * 8)) * 0.018 * p, lerp(far[2], near[2], p)); k.scale.setScalar(lerp(far[3], near[3], p));
    b.rotation.set(0.14, 0.42 - weave * 0.9, Math.sin(t * 2.2) * 0.02); for (const w of wheels) w.rotation.x += dt * 7 * on;
    const got = fun > 0.72; gem.rotation.y = t * 2; gem.position.y = -0.55 + Math.sin(t * 2.6) * 0.05; gem.scale.setScalar(got ? Math.max(0.001, 1 - (fun - 0.72) * 9) : 1);
    cat.step(dt, t, [0.1, 0.1], fun > 0.7 ? 1 : 0);
  } };
}

const MAKE = { skyhop: harbour, kart: racing, isle: island, chess: board, kart3d: city };
export const sceneOf = (id) => MAKE[id]();
export const scenes = () => PICS.map(sceneOf); // the homepage's four
