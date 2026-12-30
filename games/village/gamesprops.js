// Pebble Isle - Games Isle's props, drawn in code (phase 6): the plaza, the pairs table under its striped umbrella, the
// sorting stand with three baskets, the pebble path and the fishing pier. Each station's look says what it is; no
// words. Visual numbers live here (GAMES_VIS), not in game.js VIS: game.js is long enough. Every station faces +z
// (the viewer), so its front shows from the camera south of it.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { cartoon } from '../../shared/toon.js';

export const GAMES_VIS = {
  plaza: { r: 6.2, h: 0.06, stone: 0xf3e3c3, joint: 0xd8c29b, ring: 0xe9c46a, rings: [2.2, 4.2], seg: 40, centre: [0xff6b6b, 0x4dabf7, 0xffd43b, 0x69db7c, 0xb197fc] },
  pairs: {
    table: { r: 1.25, h: 0.95, top: 0xf8f0e0, edge: 0x8a5a32, leg: 0x8a5a32, foot: 0.55 },
    umbrella: { pole: 0xffffff, poleR: 0.06, y: 3.0, r: 2.1, h: 0.85, wedges: 10, colours: [0xff5a5f, 0xfff8e8] },
    cards: { w: 0.8, h: 1.06, gap: 0.14, y: 0.98, tilt: -0.3, pic: '🍎', back: 0x2bb3a6 },   // two cards standing on the table, both the same picture: the game's name without a word
  },
  sort: {
    bench: { w: 3.4, d: 1.1, h: 1.0, top: 0xd9a05b, side: 0xb9803f },   // table high, so the baskets show over the cat standing in front
    baskets: { r: 0.48, h: 0.55, gap: 1.1, colours: [0xff4d4d, 0xffd43b, 0x51cf66], wicker: 0xc98f4a },
    things: { r: 0.2, colours: [0xff3b30, 0xffd21f, 0x37b24d] },   // one thing on top of each basket, its own colour
  },
  pebbles: {
    slab: { r: 1.75, h: 0.32, top: 0xb8c0c8, side: 0x8e98a2 },
    plinth: { r: 0.9, h: 0.75, colour: 0x8e98a2 },   // the stone stands on a plinth, tilted to the viewer, so the dents show over the cat in front
    tilt: 0.38,
    dents: { n: 5, r: 0.26, gap: 0.62, colour: 0x6f7a85 },
    colours: [0xff6b6b, 0x4dabf7, 0xffd43b, 0x69db7c],   // pebbles in the first three dents and two loose ones
  },
  pier: {
    planks: { w: 2.2, from: 1.0, len: 7.5, n: 8, gap: 0.08, h: 0.2, lift: 0.34, wood: 0xd9a05b, dark: 0xb9803f },
    posts: { r: 0.16, h: 2.2, top: 0.45, colour: 0x8a5a32, every: 3 },
    rod: { colour: 0x8a5a32, len: 2.6, line: 0xffffff, float: 0xff5a5f },
    bucket: { r: 0.32, h: 0.45, colour: 0x4dabf7 },
  },
};

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
// A geometry painted one colour, so many of them merge into one vertex-coloured mesh (one draw call).
function painted(geo, colour) {
  const c = new THREE.Color(colour), n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return geo;
}
const merged = (parts) => { const m = mergeGeometries(parts); parts.forEach((g) => g.dispose()); return new THREE.Mesh(m, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })); };

// The plaza: flat pale paving with two rings of joints and a flower of coloured stones in the middle. Walked over.
export function buildPlaza() {
  const P = GAMES_VIS.plaza, parts = [];
  parts.push(painted(new THREE.CylinderGeometry(P.r, P.r, P.h, P.seg).translate(0, P.h / 2, 0), P.stone));
  for (const r of P.rings) parts.push(painted(new THREE.TorusGeometry(r, 0.06, 4, P.seg).rotateX(Math.PI / 2).translate(0, P.h + 0.005, 0), P.joint));
  parts.push(painted(new THREE.TorusGeometry(P.r - 0.08, 0.12, 4, P.seg).rotateX(Math.PI / 2).translate(0, P.h, 0), P.ring));
  P.centre.forEach((c, i) => {
    const a = (i / P.centre.length) * Math.PI * 2;
    parts.push(painted(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14).translate(Math.cos(a) * 0.9, P.h + 0.02, Math.sin(a) * 0.9), c));
  });
  parts.push(painted(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14).translate(0, P.h + 0.02, 0), 0xffffff));
  const g = new THREE.Group(), m = merged(parts);
  m.receiveShadow = true;
  g.add(m);
  return g;
}

// The pairs table: a round table on one leg, a striped umbrella over it, and two cards standing on it showing the same
// picture (the game's name, without a word).
export function buildPairsTable() {
  const P = GAMES_VIS.pairs, T = P.table, U = P.umbrella, C = P.cards, g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(T.r, T.r, 0.12, 24), [mat(T.edge), mat(T.top), mat(T.top)]);
  top.position.y = T.h;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, T.h, 8), mat(T.leg));
  leg.position.y = T.h / 2;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(T.foot, T.foot * 1.1, 0.1, 16), mat(T.leg));
  foot.position.y = 0.05;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(U.poleR, U.poleR, U.y + 0.3, 8), mat(U.pole));
  pole.position.y = (U.y + 0.3) / 2;
  g.add(top, leg, foot, pole);
  const shade = new THREE.Group();
  for (let i = 0; i < U.wedges; i++) {
    const w = new THREE.Mesh(new THREE.ConeGeometry(U.r, U.h, 2, 1, false, (i / U.wedges) * Math.PI * 2, (Math.PI * 2) / U.wedges), mat(U.colours[i % 2]));
    w.material.side = THREE.DoubleSide;
    shade.add(w);
  }
  shade.position.y = U.y + U.h / 2;
  g.add(shade);
  const all = cartoon(g);
  for (const s of [-1, 1]) {                                   // the two cards, standing, leaning back a little, both the same picture
    const card = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(C.w, C.h, 0.05), mat(0xffffff));
    card.add(back);
    const c = document.createElement('canvas'); c.width = 96; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 96, 128);
    x.strokeStyle = '#1b2a49'; x.lineWidth = 8; x.strokeRect(4, 4, 88, 120);
    x.font = '64px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(C.pic, 48, 68);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.once = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(C.w, C.h), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.z = 0.03; face.userData.noToon = true; face.userData.noOutline = true;
    card.add(face);
    card.position.set(s * (C.w + C.gap) / 2, C.y + C.h / 2, 0.15);
    card.rotation.x = C.tilt;
    card.rotation.y = s * 0.12;
    all.add(cartoon(card));
  }
  return all;
}

// The sorting stand (slice 2 gives it its game): a low bench with three baskets, red, yellow and green, a thing of the
// basket's colour sitting on top of each.
export function buildSortStand() {
  const S = GAMES_VIS.sort, B = S.bench, K = S.baskets, g = new THREE.Group();
  const bench = new THREE.Mesh(new THREE.BoxGeometry(B.w, B.h, B.d), [mat(B.side), mat(B.side), mat(B.top), mat(B.top), mat(B.side), mat(B.side)]);
  bench.position.y = B.h / 2;
  g.add(bench);
  K.colours.forEach((c, i) => {
    const x = (i - 1) * K.gap;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(K.r, K.r * 0.8, K.h, 16, 1, true), mat(K.wicker));
    body.material.side = THREE.DoubleSide;
    body.position.set(x, B.h + K.h / 2, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(K.r, 0.08, 6, 18), mat(c));
    rim.rotation.x = Math.PI / 2; rim.position.set(x, B.h + K.h, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(K.r * 0.92, K.r * 0.86, 0.16, 16, 1, true), mat(c));
    band.material.side = THREE.DoubleSide;
    band.position.set(x, B.h + K.h * 0.45, 0);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(K.r * 0.8, K.r * 0.8, 0.05, 16), mat(K.wicker));
    bottom.position.set(x, B.h + 0.03, 0);
    const thing = new THREE.Mesh(new THREE.SphereGeometry(S.things.r, 12, 10), mat(S.things.colours[i]));
    thing.position.set(x, B.h + K.h + 0.1, 0);
    g.add(body, rim, band, bottom, thing);
  });
  return cartoon(g);
}

// The pebble path (slice 3's pattern copy): a round stone with five dents in a row, coloured pebbles in the first three
// and two more lying on it, on a plinth and tilted to the viewer (at the ground the cat in front hid it).
export function buildPebblePath() {
  const P = GAMES_VIS.pebbles, S = P.slab, D = P.dents, K = P.plinth, root = new THREE.Group(), g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(K.r * 0.85, K.r, K.h, 16), mat(K.colour));
  plinth.position.y = K.h / 2;
  root.add(plinth, g);
  g.position.y = K.h; g.rotation.x = P.tilt;
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(S.r, S.r * 1.06, S.h, 24), [mat(S.side), mat(S.top), mat(S.top)]);
  slab.position.y = S.h / 2;
  g.add(slab);
  for (let i = 0; i < D.n; i++) {
    const x = (i - (D.n - 1) / 2) * D.gap;
    const dent = new THREE.Mesh(new THREE.CylinderGeometry(D.r, D.r, 0.03, 16), mat(D.colour));
    dent.position.set(x, S.h + 0.005, 0.1);
    g.add(dent);
    if (i < 3) {
      const pebble = new THREE.Mesh(new THREE.SphereGeometry(D.r * 0.9, 14, 10), mat(P.colours[i]));
      pebble.scale.y = 0.55; pebble.position.set(x, S.h + 0.1, 0.1);
      g.add(pebble);
    }
  }
  for (const [x, z, c] of [[-0.6, 0.95, 3], [0.7, 1.05, 0]]) {
    const pebble = new THREE.Mesh(new THREE.SphereGeometry(D.r * 0.9, 14, 10), mat(P.colours[c]));
    pebble.scale.y = 0.55; pebble.position.set(x, S.h + 0.1, z);
    g.add(pebble);
  }
  return cartoon(root);
}

// The fishing pier (slice 4's fishing, fishgame.js): planks out over the water from the east beach (along +x), posts down into
// the sea, a rod leaning on the last post with its line and float in the water, and a little bucket at the foot.
export function buildPier() {
  const V = GAMES_VIS.pier, P = V.planks, K = V.posts, parts = [];
  const pitch = P.len / P.n;
  for (let i = 0; i < P.n; i++) {
    const x = P.from + pitch * (i + 0.5);
    parts.push(painted(new THREE.BoxGeometry(pitch - P.gap, P.h, P.w).translate(x, P.lift, 0), i % 2 ? P.wood : P.dark));
    if (i % K.every === 0 || i === P.n - 1) {
      for (const sz of [-1, 1]) parts.push(painted(new THREE.CylinderGeometry(K.r, K.r, K.h, 8).translate(x, P.lift + K.top - K.h / 2, sz * (P.w / 2 - K.r * 0.4)), K.colour));
    }
  }
  const g = new THREE.Group();
  g.add(merged(parts));
  const R = V.rod, end = P.from + P.len - pitch * 0.5;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, R.len, 6), mat(R.colour));
  rod.position.set(end - 0.2, P.lift + R.len * 0.42, P.w / 2 - K.r);
  rod.rotation.z = -0.55;
  const tip = new THREE.Vector3(end - 0.2 + Math.sin(0.55) * R.len / 2, P.lift + R.len * 0.42 + Math.cos(0.55) * R.len / 2, P.w / 2 - K.r);
  const floatAt = new THREE.Vector3(end + 1.6, -0.75, P.w / 2 + 0.4);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, tip.distanceTo(floatAt), 4), mat(R.line));
  line.position.copy(tip).add(floatAt).multiplyScalar(0.5);
  line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(floatAt).normalize());
  const float = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(R.float));
  float.position.copy(floatAt);
  const B = V.bucket;
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(B.r, B.r * 0.85, B.h, 14), mat(B.colour));
  bucket.position.set(0.2, B.h / 2, -1.6);
  rod.name = 'pierRod'; line.name = 'pierLine'; float.name = 'pierFloat';   // hidden while the cat fishes with its own (fishgame.js)
  g.add(rod, line, float, bucket);
  return cartoon(g);
}

// The hand's picture at the pairs table (svg drawn in code, no words): two cards with the same apple.
const INK = '#1b2a49';
const card = (x, r) => `<g transform="rotate(${r} ${x + 13} 36)"><rect x="${x}" y="16" width="26" height="36" rx="4" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x + 13}" cy="36" r="7" fill="#ff3b30" stroke="${INK}" stroke-width="2"/><path d="M${x + 13} 29 q2 -5 6 -5" stroke="#3fae4a" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
export function pairsIcon(px = 56) {
  return `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true">${card(6, -10)}${card(32, 10)}</svg>`;
}

// The hand's picture at the pebble path (svg drawn in code, no words): three pebbles in a row, red, blue, yellow.
export function patternIcon(px = 56) {
  const peb = (x, fill) => `<ellipse cx="${x}" cy="34" rx="9" ry="8" fill="${fill}" stroke="${INK}" stroke-width="2.5"/>`;
  return `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true"><rect x="2" y="20" width="60" height="28" rx="12" fill="#b8c0c8" stroke="${INK}" stroke-width="3"/>${peb(14, '#ff5f5f')}${peb(32, '#4dabf7')}${peb(50, '#ffd43b')}</svg>`;
}

// The hand's picture at the sorting stand (svg drawn in code, no words): a basket with a red apple going in.
export function sortIcon(px = 56) {
  return `<svg viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true"><circle cx="32" cy="17" r="9" fill="#ff3b30" stroke="${INK}" stroke-width="2.5"/><path d="M32 9 q2 -5 6 -5" stroke="#3fae4a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 30 H56 L50 56 Q49 58 46 58 H18 Q15 58 14 56 Z" fill="#d9a05b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="5" y="26" width="54" height="8" rx="4" fill="#b9803f" stroke="${INK}" stroke-width="3"/><path d="M14 42 H50 M16 50 H48" stroke="#b9803f" stroke-width="2.5"/></svg>`;
}
