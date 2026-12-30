// The world map as a wooden tray puzzle: islands cut from thick wood on a carved sea. The places are map.js's, and where
// the map sits on the screen is game.js's mapFit, so a tap lands on the dot the child sees.
import { THREE, P, TAU, THICK, Spring, clamp, lerp, hash, put, group, piece, bake, disc, smoothly, rect, carved, cloudy, withHole, colourPicture, paint } from '../../home-wood-stuff.js';
import { cat } from '../../home-wood-cats.js';
import { nameOf } from '../../home-wood-letters.js';
import { MAP, ISLANDS, NODES, ISLAND_SIGNS, badgeAt, isOpen } from './map.js';
import { LEVELS } from './levels.js';
import { drawLevelArt } from './map-art.js';
import { gumTree, star, crown, padlock, cup, CUPS, board, ribbon, clear } from './wood-parts.js';

export const U = 50; // map px in one world unit
const X = (x) => (x - MAP.w / 2) / U, Y = (y) => (MAP.h / 2 - y) / U;
const SKY = 0.75, zOf = (i) => (NODES[i].island === 'sky' ? SKY : 0), SEA = ['#4a9ecb', '#439ac8', '#3a8fbf'];
const LAND = { outback: P.red, sky: P.teal, perth: P.navy }, BOARD = 0.72, SIGN_Z = 1.2;
const FAR = 1 / Math.tan((11 * Math.PI) / 180); // how far off the eye is, in half screen heights

const lump = (cx, cy, rx, ry, wob, seed) => smoothly(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, k = 1 + (hash(i, seed) - 0.5) * 2 * wob; return [X(cx) + (Math.cos(a) * rx * k) / U, Y(cy) + (Math.sin(a) * ry * k) / U]; }), 130);

function outback(g) { // sand, red dirt, paler rises, gums, spinifex and the termite mound
  piece(g, lump(330, 354, 324, 172, 0.03, 1), P.sand, 0, 0, -0.5, 2.6); piece(g, lump(330, 350, 300, 150, 0.035, 1), '#b8502a', 0, 0, -0.2, 0.9); piece(g, lump(330, 348, 289, 140, 0.035, 1), '#dc7440', 0, 0, -0.13);
  for (const [x, y, rx, ry] of [[178, 350, 74, 26], [455, 352, 62, 24], [330, 436, 80, 20]]) piece(g, lump(x, y, rx, ry, 0.06, x), '#e88a52', 0, 0, -0.03, 0.4);
  for (const [x, y, s] of [[76, 358, 1.12], [178, 442, 1.2], [186, 292, 1.2], [452, 462, 1.45], [452, 328, 1.15], [338, 470, 1.1]]) gumTree(g, X(x), Y(y), 0.08, s);
  for (const [x, y] of [[150, 340], [300, 330], [430, 296], [300, 412], [510, 398]]) for (let k = -2; k <= 2; k++) piece(g, [[-0.035, 0], [0.035, 0], [k * 0.1, 0.32 - Math.abs(k) * 0.05]], k % 2 ? '#d9b84e' : '#c5a23e', X(x) + k * 0.05, Y(y), 0.06, 0.4);
  piece(g, smoothly([[-0.42, -0.2], [-0.3, 0.4], [-0.08, 0.72], [0.08, 0.6], [0.2, 0.42], [0.42, -0.2]], 50), '#a8451f', X(530), Y(462), 0.08);
}
function skyIsland(g) { // rock under it, clouds along its edge. It floats, so its shadow falls on what is below
  const sky = group(g, 0, 0, SKY), under = [[300, 158], ...Array.from({ length: 11 }, (_, k) => [324 + k * 55, 180 + Math.sin((Math.PI * k) / 10) * 36 + [6, 12, 4, 16, 6, 14, 2, 14, 5, 10, 4][k]]), [900, 158], [600, 130]];
  piece(sky, smoothly(under.map(([x, y]) => [X(x), Y(y)]), 120), '#a07f5e', 0, 0, -0.42, 1.2); piece(sky, lump(600, 154, 304, 60, 0.03, 3), '#4c8f52', 0, 0, -0.26, 1.1); piece(sky, lump(600, 149, 296, 53, 0.03, 3), '#93d183', 0, 0, -0.13);
  for (const [x, y, s] of [[316, 190, 0.5], [420, 206, 0.62], [548, 218, 0.7], [676, 220, 0.62], [778, 212, 0.7], [886, 192, 0.55]]) piece(sky, cloudy(s), P.white, X(x), Y(y), 0.02, 0.9);
  for (const [x, y, s] of [[425, 128, 0.85], [668, 118, 0.9], [790, 128, 0.8]]) gumTree(sky, X(x), Y(y), 0.05, s);
}
function perth(g) { // two lobes of one land, the river and three towers. No gums: seven dots leave no clear spot
  const lb = ISLANDS.find((i) => i.id === 'perth').lobe;
  for (const [dx, hex, z, k, dy] of [[18, P.sand, -0.5, 2.6, 6], [2, '#4f8f45', -0.2, 0.9, 2], [-6, '#93cf6c', -0.13, 1, 0]]) { piece(g, lump(165, 110 + dy, 140 + dx, 80 + dx, 0.035, 7), hex, 0, 0, z, k); piece(g, lump(lb.cx, lb.cy + dy, lb.rx + dx, lb.ry + dx, 0.035, 8), hex, 0, 0, z, k); }
  piece(g, ribbon([[42, 128], [110, 100], [165, 84], [230, 98], [294, 118]].map(([x, y]) => [X(x), Y(y)]), 0.13), '#4a9ecb', 0, 0, -0.03, 0.4);
  for (const [x, w, h, hex] of [[208, 13, 30, '#b9c4d2'], [222, 13, 42, '#8fa3bd'], [236, 13, 25, '#d8dfe6']]) { piece(g, rect(w / U, h / U), hex, X(x), Y(94), 0.08, 1.1); for (let r = 0; r < Math.floor(h / 9); r++) piece(g, rect((w - 5) / U, 0.05), '#f8e6a6', X(x), Y(94 - 5 - r * 8.5), 0.21, 0.25); }
}
function reef(g) { // not built yet: a sandbank in shallow water, with coral, under a padlock
  piece(g, lump(800, 432, 118, 62, 0.05, 5), '#7fd3cf', 0, 0, -0.5, 1.4); piece(g, lump(800, 432, 98, 45, 0.06, 5), P.sand, 0, 0, -0.32, 2);
  for (const [x, y, hex] of [[742, 446, P.red], [858, 440, '#ee8a4a'], [846, 412, P.yellow]]) for (const k of [-1, 0, 1]) piece(g, smoothly([[-0.05, 0], [0.05, 0], [k * 0.17 + 0.07, 0.36 - Math.abs(k) * 0.07], [k * 0.17 - 0.07, 0.36 - Math.abs(k) * 0.07]], 24), hex, X(x), Y(y), -0.03, 0.6);
  bake(padlock(g, X(800), Y(428), 0.05, 1.25));
}

function sea(world) { // rows of carved waves, each row over the one above it, like shingles, past every edge of the screen
  const n = 2.6, bump = 0.17, gap = 0.72; let rows = [], g = null, size = '';
  return {
    fit(hw, hh) { // half the screen, world units
      const w = Math.ceil(Math.max(16, hw) + 2), count = 2 * Math.ceil((Math.max(10, hh) + 1.8) / gap) + 1, top = ((count - 1) / 2) * gap, id = [w, count].join(); if (id === size) return;
      if (g) clear(g); size = id; g = group(world); rows = [];
      for (let i = 0; i < count; i++) {
        const y = top - i * gap, q = group(g, 0, 0, -1.3 + (i / count) * 0.6, true);
        piece(q, [[-w, y - 1.1], ...Array.from({ length: w * 12 + 1 }, (_, k) => { const x = -w + k / 6; return [x, y + Math.abs(Math.sin((x * n) / 2 + (i % 2) * (Math.PI / 2))) * bump]; }), [w, y - 1.1]], SEA[i % 3], 0, 0, 0, 0.5); rows.push(q);
      }
    },
    step(t) { rows.forEach((q, i) => { q.position.x = Math.sin(t * 0.5 + i * 0.9) * 0.14; }); },
  };
}

function face(q, i, r) { // the level's own picture, painted on the disc
  const N = 256, m = paint('#ffffff', { id: 'art' + i });
  if (!m.map) m.map = colourPicture(N, N, (c) => { c.fillStyle = '#fff6df'; c.fillRect(0, 0, N, N); drawLevelArt(c, LEVELS[NODES[i].level].name, N / 2, N / 2, (N / 2) * 1.02); });
  piece(q, disc(r * 0.84, r * 0.84, 44), P.ink, 0, 0, 0.17, 0.4); put(q, new THREE.CircleGeometry(r * 0.8, 44), m, 0, 0, 0.17 + THICK * 0.4 + 0.012).castShadow = false;
}
const sizeOf = (n) => MAP.nodeR * (n.boss ? 1.25 : 1);
const COIN = { gap: 19, down: 15, r: 8.5 }; // the row of gold-coin slots under a dot, map px
const slot = (n, k, gn) => [n.x + (k - (gn - 1) / 2) * COIN.gap, n.y + sizeOf(n) + COIN.down];
// The dots, the pegs between them and the trophies, from the child's save. Gives { g, locks }
function dots(parent, s, boards) {
  const g = group(parent), locks = [], slots = NODES.flatMap((n, i) => (isOpen(i, s.openTo) ? Array.from({ length: s.goldN[n.level] | 0 }, (_, k) => slot(n, k, s.goldN[n.level] | 0)) : []));
  const onSlot = (x, y) => slots.some(([a, b]) => Math.hypot(a - x, b - y) < COIN.r + 5); // a peg there would hide a coin
  for (let i = 0; i + 1 < NODES.length; i++) { // the way between the dots, in pegs
    const a = NODES[i], b = NODES[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), ra = sizeOf(a) + 13, rb = sizeOf(b) + 13, n = Math.max(1, Math.round((d - ra - rb) / 21)), open = isOpen(i + 1, s.openTo);
    for (let k = 0; k <= n; k++) { const u = (ra + (k / n) * (d - ra - rb)) / d; if (onSlot(lerp(a.x, b.x, u), lerp(a.y, b.y, u))) continue; const z = lerp(zOf(i), zOf(i + 1), clamp(u * 1.6 - 0.3)); put(g, new THREE.CylinderGeometry(0.095, 0.115, 0.14, 16).rotateX(Math.PI / 2), open ? '#fff4d2' : '#cdb48c', X(lerp(a.x, b.x, u)), Y(lerp(a.y, b.y, u)), z + 0.07); }
  }
  NODES.forEach((n, i) => {
    const open = isOpen(i, s.openTo), done = s.best[n.level] !== undefined, r = sizeOf(n) / U, x = X(n.x), y = Y(n.y), q = group(g, x, y, zOf(i));
    piece(q, disc(r + 0.05, r + 0.05, 48), P.ink, 0, -0.03, 0, 1); piece(q, disc(r, r, 48), !open ? '#aab0bd' : done ? '#ffc93a' : P.red, 0, 0, 0.07, 1.1);
    if (n.boss) crown(q, 0, r + (done ? 0.44 : 0.04), 0.14, 0.95);
    if (done) for (let k = 0; k < 3; k++) { const a = Math.PI / 2 - (k - 1) * 0.8; star(q, Math.cos(a) * (r + 0.22), Math.sin(a) * (r + 0.22), 0.16, 0.2, k < (s.stars[n.level] || 1)); } // the best 1-3 stars
    if (!open) { locks[i] = bake(padlock(q, 0, 0.02, 0.2, 1)); return; }
    face(q, i, r);
    const b = badgeAt(i), bx = X(b.x) - x, by = Y(b.y) - y, t = nameOf(String(i + 1), 0.1), w = Math.min(0.25, 0.3 / t.w); // its number
    piece(q, disc(0.25, 0.25, 28), P.ink, bx, by, 0.2, 0.7); piece(q, disc(0.205, 0.205, 28), P.white, bx, by, 0.25, 0.7); put(q, t.geo, P.ink, bx, by - w * 0.05, 0.25 + THICK * 0.7, [w, w, 0.6]);
    const gn = s.goldN[n.level] | 0, have = s.gold[n.level] | 0; // gold coins found, under it
    for (let k = 0; k < gn; k++) { const [sx, sy] = slot(n, k, gn), cx = X(sx) - x, cy = Y(sy) - y; piece(q, disc(COIN.r / U, COIN.r / U, 24), '#7a5636', cx, cy, 0.02, 0.7); piece(q, disc(0.125, 0.125, 24), have & (1 << k) ? '#ffc93a' : '#c9ad86', cx, cy, 0.07, 0.6); }
  });
  for (const [id, , x, y, side] of ISLAND_SIGNS) if (s.trophies[id]) cup(g, X(x) + side * (boards[id] / 2 + 0.42), Y(y) - 0.36, (id === 'sky' ? SKY : 0) + 0.3, 0.86, CUPS[s.trophies[id]]);
  bake(g); return { g, locks };
}

// view: the stage of home-wood-parts.js, shared with the picker
export function mapScene(view) {
  const root = group(view.world), waves = sea(root), g = group(root), land = group(g), boards = {}, names = []; // boards: how wide each island's sign is, world units
  outback(land); skyIsland(land); perth(land); reef(land);
  for (const [id, text, x, y] of ISLAND_SIGNS) { const b = board(group(g, X(x), Y(y), id === 'sky' ? SKY + 0.1 : 0.14, true), text, BOARD, LAND[id], text.length); bake(b.g); boards[id] = b.w; names.push({ q: b.g.parent, x, y, w: b.w * U, k: 1 }); }
  bake(land);
  const boat = group(g, 0, 0, -0.35, true); piece(boat, smoothly([[-0.42, 0.18], [0.46, 0.2], [0.3, 0], [-0.28, 0]], 40), P.red); piece(boat, rect(0.05, 0.8), P.beech, 0, 0.15, -0.05, 0.7); piece(boat, [[0.05, 0.28], [0.46, 0.28], [0.05, 0.94]], P.white, 0, 0, 0, 0.6); piece(boat, [[-0.05, 0.28], [-0.32, 0.28], [-0.05, 0.8]], P.yellow, 0, 0, 0, 0.6); bake(boat);
  // a dot just opened: its padlock flies off in a ring of stars
  const freed = group(g, 0, 0, 0, true), lock = padlock(freed, 0, 0, 0.6, 1), ring = Array.from({ length: 8 }, () => { const q = group(freed, 0, 0, 0.5, true); star(q, 0, 0, 0, 0.2, true); return bake(q); }); bake(lock); freed.visible = false;
  const rim = group(root), cats = { batman: cat('batman'), roxy: cat('roxy') }; g.add(cats.batman.g, cats.roxy.g);
  let L = null, made = null, key = '', sign = null, dist = 26, turn = 0.12, built = '';
  const pop = new Spring(170, 12, 1);

  function layout(W, H, u, pans) {
    const hw = W / 2 / u, hh = H / 2 / u; L = { W, H, u, hw, hh, pans }; built = 'all'; dist = hh * FAR; view.fit(L); waves.fit(hw, hh);
    rim.children.slice().forEach(clear); // the tray's edge, close to us
    const z = 1.7, near = 1 - z / dist, k = pans ? 0.2 : 0.3, w = 2 * hw * near, h = 2 * hh * near, out = carved(w + 3, h + 3, 1, { wave: 0 }), edge = group(rim);
    piece(edge, withHole(out, carved(w - k, h - k, 5, { wave: 0.03, inward: -1 })), P.beech, 0, 0, z); piece(edge, withHole(out, carved(w - k * 2, h - k * 2, 6, { wave: 0.03, inward: -1 })), P.brown, 0, 0, z - 0.2, 1.4); edge.children.forEach((c) => { c.castShadow = false; }); bake(edge);
  }
  // The level's number and name on a board. Its size depends on the scale, so it is made once for each dot and scale
  function signOf(i, u, pans, W) {
    const id = [i, u.toFixed(2), pans, W].join(); if (sign && sign.id === id) return sign;
    if (sign) clear(sign.g); built = built || 'some';
    const h = Math.max(pans ? 0.8 : 0.74, 34 / u); sign = { id, ...board(root, LEVELS[NODES[i].level].name, h, P.red, 31, i + 1) }; bake(sign.g); sign.g.visible = false;
    sign.g.traverse((o) => { o.castShadow = false; }); // it is so high that its shadow would lie on its own, far below
    sign.k = Math.min(1, (W / u - 0.9) / sign.w); sign.h = (h + 0.14) * sign.k; sign.w *= sign.k; return sign;
  }
  return {
    root,
    refit() { L = null; }, // the picker has had the camera
    built() { const b = built; built = ''; return b; }, // made since last asked: 'all' for a new size of screen, 'some' for a sign or the dots, or ''
    boardW: (id) => boards[id] * U, // an island sign's width, map px
    signSize(i, px, pans, W) { const s = signOf(i, px * U, pans, W); return { w: s.w * U, h: s.h * U }; }, // map px. px: css px in one map px
    // s: { hero, m (game.map), fit: { s, ox, oy, pans } in css px, openTo, best, stars, gold, goldN, trophies, reveal, revealT }
    step(dt, t, ptr, s) {
      const { m, fit } = s, u = fit.s * U;
      if (!L || L.W !== innerWidth || L.H !== innerHeight || L.pans !== fit.pans || Math.abs(L.u - u) > 0.01) layout(innerWidth, innerHeight, u, fit.pans);
      const now = JSON.stringify([s.openTo, s.best, s.stars, s.gold, s.trophies]);
      if (now !== key) { key = now; built = built || 'some'; if (made) clear(made.g); made = dots(g, s, boards); }
      view.step(dt, t, ptr); waves.step(t);
      const px = (x, y) => [((x * fit.s + fit.ox) - L.W / 2) / u, (L.H / 2 - (y * fit.s + fit.oy)) / u]; // a map point, on the plane z = 0
      const [gx, gy] = px(MAP.w / 2, MAP.h / 2); g.position.set(gx, gy, 0);
      boat.position.set(X(690) + Math.sin(t * 0.13) * 0.6, Y(330) + Math.sin(t * 1.2) * 0.03, -0.35); boat.rotation.z = Math.sin(t) * 0.05;
      made.locks.forEach((q, i) => { q.position.x = i === m.nope && m.nopeT > 0 ? Math.sin(m.nopeT * 40) * 0.12 * (m.nopeT / MAP.lockShake) : 0; });

      // the cat, hopping from peg to peg
      const it = cats[s.hero] || cats.batman; for (const c of Object.values(cats)) c.g.visible = c === it;
      const next = m.at + Math.sign(m.node - m.at), a = NODES[m.at], b = NODES[next], off = Math.hypot(m.x - a.x, m.y - a.y), len = Math.hypot(b.x - a.x, b.y - a.y), walks = next !== m.at || off >= 1;
      const go = len ? clamp(off / len) : 0, hop = walks && len ? Math.abs(Math.sin(go * Math.max(1, Math.round(len / U / 1.3)) * Math.PI)) * 0.36 : 0;
      turn += ((walks ? m.facing * 0.75 : 0.12) - turn) * Math.min(1, dt * 12);
      it.g.position.set(X(m.x), Y(m.y) - 0.02 + hop, lerp(zOf(m.at), zOf(next), go) + 0.62); it.g.scale.setScalar(0.4); it.g.rotation.set(0.1, turn, 0);
      it.step(dt, t, { look: walks ? [0, 0] : [Math.sin(t * 0.5) * 0.5, 0.05], happy: 0, up: 0, wave: 0, tuck: 0 });

      freed.visible = s.reveal >= 0;
      if (freed.visible) {
        const n = NODES[s.reveal], k = clamp(s.revealT / 1.2), r = sizeOf(n) / U; freed.position.set(X(n.x), Y(n.y), zOf(s.reveal));
        lock.position.set(k * 0.8, k * 1.8, 0.6 + k); lock.rotation.z = -k * 1.2; lock.scale.setScalar(Math.max(0.01, 1 - k * k));
        ring.forEach((q, j) => { const w = (j / 8) * TAU, d = r + 0.2 + k; q.position.set(Math.cos(w) * d, Math.sin(w) * d, 0.5); q.rotation.z = k * 3; q.scale.setScalar(Math.max(0.01, 1.2 * (1 - k))); });
      }
      const named = !!sign && m.signT > 0 && !!m.sign && isOpen(m.node, s.openTo), c = m.sign;
      for (const n of names) { // on a map that slides, an island's name makes way for the level's
        const under = fit.pans && named && Math.abs(n.x - (c.x0 + c.x1) / 2) < (n.w + c.x1 - c.x0) / 2 && n.y - 22 < c.y1 + 4 && n.y + 22 > c.y0;
        n.k += ((under ? 0 : 1) - n.k) * Math.min(1, dt * 14); n.q.visible = n.k > 0.03; n.q.scale.setScalar(Math.max(0.01, n.k));
      }
      if (!sign) return;
      sign.g.visible = named; if (!named) { pop.set(0.2); return; }
      pop.goal = 1; const near = 1 - SIGN_Z / dist, [x, y] = px((m.sign.x0 + m.sign.x1) / 2, (m.sign.y0 + m.sign.y1) / 2); // nearer the eye, so drawn in by as much as that grows it
      sign.g.position.set(x * near, y * near, SIGN_Z); sign.g.scale.setScalar(Math.max(0.05, pop.step(dt)) * sign.k * near); sign.g.rotation.z = Math.sin(t * 1.3) * 0.012;
    },
  };
}
