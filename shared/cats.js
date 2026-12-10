// The family cats, Batman and Roxy, drawn in code (no image files). Placeholders with the right
// coats until photos of the real cats arrive; refine the colours and shapes here and every game follows.
//
// - CATS: names, coats and each cat's Sky Hop ability.
// - catFor(child) / buddyOf(id): which cat a child plays as, and the other one (the helper buddy).
// - drawCat2D(ctx, id, s): canvas drawing, feet at (0, 0), facing right, about 40 px tall at scale 1.
// - buildCat3D(THREE, id): a three.js Group, sitting cat, about 1.6 units tall, facing +z.

export const CATS = {
  batman: {
    id: 'batman',
    name: 'Batman',
    playable: true,         // on the list of characters a player can choose
    size: 0.85,             // small cat
    coat: { main: '#1d1d24', patch: '#1d1d24', white: '#f4f4f6', line: '#000000', eye: '#e8c547', nose: '#ff8fa8' },
    // Sky Hop: small and springy, so a second jump in the air.
    jump: 'double',
  },
  roxy: {
    id: 'roxy',
    name: 'Roxy',
    playable: true,
    size: 1.1,              // big cat
    // A grey-brown tabby and white, from photos of the real cat: tabby back, head and tail with dark stripes, a
    // white blaze, muzzle, chest, belly and legs, a dark ringed tail with a black tip, amber eyes, pink nose.
    coat: { main: '#8f8272', patch: '#8f8272', stripe: '#2e2924', white: '#fbfaf7', line: '#3d352e', eye: '#c8a043', nose: '#f0a0a8' },
    // Sky Hop: big and fluffy, so they float down slowly while jump is held.
    jump: 'float',
  },
};
export const CAT_IDS = Object.keys(CATS);
// The characters a player can choose, in list order. More are added by giving a cast entry `playable: true`.
export const PLAYABLE_IDS = CAT_IDS.filter((id) => CATS[id].playable);

// Old Sky Hop saves stored 'cat' / 'fairy'; they map to the cat with the same ability.
const LEGACY = { cat: 'batman', fairy: 'roxy' };
export const normalise = (id) => (CATS[id] ? id : CATS[LEGACY[id]] ? LEGACY[id] : null);

// The child's chosen character (profile field `character`, or the version 1 field `cat`); a child
// who has not chosen plays as the first playable character.
export function catFor(child) {
  const first = PLAYABLE_IDS[0];
  if (!child) return first;
  const pick = normalise(child.character) || normalise(child.cat);
  return pick && CATS[pick].playable ? pick : first;
}
// What the child's character is called on screen: the parent's rename, else the cast name.
export const catName = (child) => (child && typeof child.characterName === 'string' && child.characterName.trim()) || CATS[catFor(child)].name;
export const buddyOf = (id) => PLAYABLE_IDS.find((x) => x !== normalise(id)) || PLAYABLE_IDS[0];

// ------------------------------------------------------------------ 2D (canvas)
function ell(ctx, x, y, rx, ry, fill, stroke, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
// Draw inside an ellipse only (a tabby's stripes and white parts stay on the fur), then put its outline back.
function within(ctx, x, y, rx, ry, outline, draw) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  draw();
  ctx.restore();
  ell(ctx, x, y, rx, ry, null, outline);
}
function line(ctx, pts, colour, width) {
  ctx.strokeStyle = colour; ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x0, y0, x1, y1] of pts) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
  ctx.stroke();
}
function tri(ctx, pts, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

// A small four-point sparkle (the very-good mood).
function sparkle(ctx, x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
// Ears per mood (-2 flat out to the sides, -1 one ear tipped, 1 and 2 pricked up); 0 is the usual pair.
const EARS = {
  '-2': [[[-1, -27], [-9, -33], [5, -31.5]], [[9, -31.5], [23, -33], [15, -26]]],
  '-1': [[[-2, -29], [0, -40], [7, -31]], [[8, -31], [18.5, -37], [16, -27]]],
  0: [[[-2, -29], [0, -40], [7, -31]], [[8, -31], [14, -40], [16, -27]]],
  1: [[[-2, -29], [0, -41], [7, -31]], [[8, -31], [14, -41], [16, -27]]],
  2: [[[-2, -29], [-0.5, -42.5], [7, -31]], [[8, -31], [14.5, -42.5], [16, -27]]],
};
// The pink inside an ear, from its three corners (base, tip, base).
const innerEar = ([a, b, c]) => [[a[0] * 0.7 + b[0] * 0.3 + 1, a[1] * 0.7 + b[1] * 0.3 - 1],
  [b[0] * 0.8 + (a[0] + c[0]) * 0.1, b[1] * 0.8 + (a[1] + c[1]) * 0.1 + 1], [c[0] * 0.7 + b[0] * 0.3 - 1, c[1] * 0.7 + b[1] * 0.3]];

// s = { t, vx, vy, onGround, gliding, facing, scale, happy, blink, mood } (all optional).
// s.mood (chess, docs/CHESS-PLAN.md wave 6): how good the cat's last move was, -2 (Eeek!) to 2 (Yay!); left out
// or 0 draws the usual face, call for call. s.happy wins over a mood.
export function drawCat2D(ctx, id, s = {}) {
  const cat = CATS[normalise(id) || 'batman'];
  const C = cat.coat;
  const t = s.t || 0;
  const onGround = s.onGround !== false;
  const run = onGround && Math.abs(s.vx || 0) > 20;
  const ph = t * 15;
  const k = (s.scale || 1) * cat.size;
  const isRoxy = cat.id === 'roxy';
  const mood = s.happy ? 0 : Math.max(-2, Math.min(2, Math.round(s.mood || 0)));
  ctx.save();
  ctx.scale((s.facing || 1) * k, k);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.lineWidth = 2.2;

  // very good: fur spiked up along the back (drawn first, so the body covers the roots)
  if (mood === 2) {
    for (const [x, y, a] of [[-10, -17, -0.7], [-6.5, -20.5, -0.4], [-2.5, -22, -0.1]]) {
      tri(ctx, [[x - 2.6, y + 4], [x + Math.sin(a) * 9, y - 8], [x + 2.6, y + 4]], C.main, C.line);
    }
  }

  // tail: Batman's thin and black with a white tip, Roxy's thick and tabby, dark rings and a black tip.
  // Moods: puffed and straight up when very good, low and still when Eeek!
  const w = mood === 2 ? -7 : Math.sin(t * 6) * 4 + (run ? Math.sin(ph) * 3 : 0) + (onGround ? 0 : -4) + (s.gliding ? -6 : 0);
  const puff = mood === 2 ? 4 : 0;
  const tip = mood === -2 ? [-22, -14] : [-18, -28 + w];
  ctx.beginPath();
  ctx.moveTo(-8, -9);
  if (mood === -2) ctx.quadraticCurveTo(-20, -6, -22, -14);
  else ctx.quadraticCurveTo(-22, -10 + w, -18, -28 + w);
  ctx.strokeStyle = C.line; ctx.lineWidth = (isRoxy ? 11 : 7.5) + puff; ctx.stroke();
  ctx.strokeStyle = C.main; ctx.lineWidth = (isRoxy ? 7 : 4) + puff; ctx.stroke();
  if (isRoxy) {
    ctx.setLineDash([2.4, 3.4]); ctx.lineCap = 'butt';
    ctx.strokeStyle = C.stripe; ctx.stroke();
    ctx.setLineDash([]); ctx.lineCap = 'round';
    ell(ctx, tip[0], mood === -2 ? tip[1] + 0.5 : -27.5 + w, 3.6 + puff / 2, 3.6 + puff / 2, C.stripe, null);
  } else { ell(ctx, tip[0], tip[1], 2 + puff / 3, 2 + puff / 3, C.white, null); }
  ctx.lineWidth = 2.2;

  // legs: Batman has white socks, Roxy is white all over their legs
  for (const [lx, off] of [[-6, 0], [5, Math.PI]]) {
    const lift = run ? Math.max(0, Math.sin(ph + off)) * 4 : onGround ? 0 : 2;
    const sw = run ? Math.cos(ph + off) * 3 : 0;
    ell(ctx, lx + sw, -3 - lift, 4.2, 4, C.white, C.line);
  }

  // body
  ell(ctx, 0, -13, isRoxy ? 12 : 11, isRoxy ? 9.5 : 9, C.main, C.line);
  if (isRoxy) {
    within(ctx, 0, -13, 12, 9.5, C.line, () => {
      ell(ctx, 1, -5.5, 13, 6.2, C.white, null);                                    // white belly and lower sides
      line(ctx, [[-8, -21.5, -9.5, -15], [-3.5, -22.5, -4.5, -15.5], [1, -22.5, 0.5, -16]], C.stripe, 1.7); // back stripes
    });
  }
  ell(ctx, 4, -10.5, 5.5, 5, C.white, null);        // white chest (Batman's tuxedo bib)

  // ears
  for (const e of EARS[mood]) tri(ctx, e, C.main, C.line);
  if (mood === 0) {
    tri(ctx, [[0, -31], [1, -36], [4, -31]], '#ffb3c4', null);
    tri(ctx, [[10, -31], [13, -36], [14, -30]], '#ffb3c4', null);
  } else if (mood > -2) for (const e of EARS[mood]) tri(ctx, innerEar(e), '#ffb3c4', null);

  // very good: fur fluffed out at both cheeks (before the head, which covers the roots)
  if (mood === 2) {
    for (const [x, y, dx, dy] of [[-2, -25, -6, -2], [-2, -20, -6.5, 2], [16, -25, 6, -2], [16, -20, 6.5, 2]]) {
      tri(ctx, [[x, y - 2.4], [x + dx, y + dy], [x, y + 2.4]], C.main, C.line);
    }
  }

  // head
  ell(ctx, 7, -23, 10.5, 9.5, C.main, C.line);
  if (isRoxy) {
    within(ctx, 7, -23, 10.5, 9.5, C.line, () => {
      tri(ctx, [[6.4, -32], [9.6, -32], [12.5, -19], [3.5, -19]], C.white, null);   // white blaze, wider at the nose
      ell(ctx, 8, -15, 9, 4.2, C.white, null);                                        // white chin and lower cheeks
      line(ctx, [[4.4, -32.5, 5.4, -28.5], [11.6, -32.5, 10.6, -28.5],                // the forehead's tabby M
        [-1.5, -24.5, 1.2, -23.5], [-1.5, -22, 1.2, -21.8], [17.2, -24.5, 14.6, -23.5], [17.2, -22, 14.6, -21.8]], C.stripe, 1.3);
    });
  } else {
    // Batman's white blaze and muzzle
    tri(ctx, [[6.6, -31], [9.4, -31], [10.5, -20], [5.5, -20]], C.white, null);
  }
  // muzzle (a little bigger when the mouth opens, so the mouth sits on white fur on both cats)
  if (mood >= 1) ell(ctx, 8, -17.6, 6.4, mood === 2 ? 5.4 : 4.6, C.white, null);
  else ell(ctx, 8, -18.8, 5.6, 3.6, C.white, null);

  // face
  // s.blink (optional, 0 open to 1 shut): the caller times the blinks (the home page, home-motion.js); games leave it out
  const blink = s.blink != null ? 1 - 0.8 * s.blink : Math.sin(t * 1.3 + (isRoxy ? 1.7 : 0)) > 0.985 ? 0.2 : 1;
  for (const ex of [4, 12]) {
    if (s.happy) {
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(ex, -23.5, 2.2, Math.PI + 0.3, -0.3); ctx.stroke();
    } else if (mood === 2) {                 // shut tight with joy
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.arc(ex, -23.2, 2.4, Math.PI + 0.25, -0.25); ctx.stroke();
    } else if (mood === -2) {                // wide and round, little pupils
      ell(ctx, ex, -24.5, 3.1, 3.5, '#fff', '#1a1a1a');
      ell(ctx, ex, -24.5, 1.6, 1.8, C.eye, null);
      ell(ctx, ex, -24.5, 0.8, 0.9, '#111', null);
    } else {
      ell(ctx, ex, -24, 2.3, 3 * blink, C.eye, '#1a1a1a');
      ell(ctx, ex, -24, 0.9, 2.4 * blink, '#111', null);
      ell(ctx, ex + 0.7, -25, 0.6, 0.7, '#fff', null);
      if (mood === 1) ell(ctx, ex - 0.8, -23, 0.35, 0.35, '#fff', null);
      if (mood === -1) {                     // heavy lids: "hmm"
        ctx.save(); ctx.beginPath(); ctx.rect(ex - 3, -27.6, 6, 3.4); ctx.clip();
        ell(ctx, ex, -24, 2.4, 3.1, C.main, null); ctx.restore();
        line(ctx, [[ex - 2.6, -24.2, ex + 2.6, -24.2]], isRoxy ? '#1a1a1a' : '#d9d9de', 1.3);
      }
    }
  }
  // brows: worried when Eeek!, one raised when a bit bad
  const brow = isRoxy ? C.stripe : '#d9d9de';
  if (mood === -2) line(ctx, [[2, -29.2, 5.5, -30.6], [14, -29.2, 10.5, -30.6]], brow, 1.2);
  if (mood === -1) line(ctx, [[10.2, -29.6, 14, -30.4]], brow, 1.2);
  ctx.lineWidth = 2.2;
  tri(ctx, [[6.5, -20.6], [9.5, -20.6], [8, -18.8]], C.nose, null);
  ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(8, -18.8); ctx.lineTo(8, -17.8);
  if (mood === 0) { ctx.moveTo(5.6, -17.3); ctx.quadraticCurveTo(8, -15.8, 10.4, -17.3); }
  ctx.stroke();
  if (mood === -2) ell(ctx, 8, -15.9, 1.5, 1.9, '#7a2e3a', '#3a3a3a');   // a small "o"
  else if (mood === -1) {                                                 // a sideways wiggle
    ctx.beginPath(); ctx.moveTo(5.6, -16.6); ctx.quadraticCurveTo(7, -17.6, 8.2, -16.8); ctx.quadraticCurveTo(9.4, -16, 10.6, -17.4); ctx.stroke();
  } else if (mood > 0) {                                                  // an open smile, wider when very good
    const wd = mood === 2 ? 4.2 : 2.6, dp = mood === 2 ? 5.6 : 3.4, top = -17.4;
    ctx.beginPath(); ctx.moveTo(8 - wd, top); ctx.quadraticCurveTo(8, top + 1, 8 + wd, top);
    ctx.quadraticCurveTo(8 + wd * 0.8, top + dp, 8, top + dp); ctx.quadraticCurveTo(8 - wd * 0.8, top + dp, 8 - wd, top); ctx.closePath();
    ctx.fillStyle = '#7a2e3a'; ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip(); ell(ctx, 8, top + dp, wd * 0.6, dp * 0.45, '#ff8fa8', null); ctx.restore();
  }
  // whiskers (droop when Eeek!, perk up when very good)
  const wy = mood === -2 ? 1.5 : mood === 2 ? -1.5 : 0;
  ctx.strokeStyle = isRoxy ? 'rgba(90,70,54,.7)' : 'rgba(240,240,240,.85)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(13.5, -19.5); ctx.lineTo(21, -21 + wy); ctx.moveTo(13.5, -18); ctx.lineTo(21, -17.5 + wy);
  ctx.moveTo(2.5, -19.5); ctx.lineTo(-4, -21 + wy); ctx.moveTo(2.5, -18); ctx.lineTo(-4, -17.5 + wy);
  ctx.stroke();
  if (mood >= 1) {                                                        // pink cheeks when good
    ctx.globalAlpha = mood === 2 ? 0.55 : 0.4;
    ell(ctx, 1.8, -19.5, 2.2, 1.3, '#ff8fa8', null); ell(ctx, 14.2, -19.5, 2.2, 1.3, '#ff8fa8', null);
    ctx.globalAlpha = 1;
  }
  if (mood === 2) { sparkle(ctx, -5, -36, 3.2, '#ffc21a'); sparkle(ctx, 21, -35, 2.6, '#ffc21a'); }
  ctx.restore();
}

// ------------------------------------------------------------------ 3D (three.js)
// THREE is passed in, so this file has no import and loads anywhere (node tests, home page).
export function buildCat3D(THREE, id) {
  const cat = CATS[normalise(id) || 'batman'];
  const C = cat.coat;
  const isRoxy = cat.id === 'roxy';
  const mats = {};
  const mat = (hex) => mats[hex] || (mats[hex] = new THREE.MeshLambertMaterial({ color: new THREE.Color(hex) }));
  const g = new THREE.Group();
  g.name = 'cat-' + cat.id;
  const add = (geo, hex, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat(hex));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
    g.add(m); return m;
  };
  const ball = new THREE.SphereGeometry(0.5, 14, 10);
  const ear = new THREE.ConeGeometry(0.17, 0.34, 4);

  // body (sitting, a pear shape) and chest
  add(ball, C.main, 0, 0.45, 0, 1.0, 1.1, 1.0);
  add(ball, C.white, 0, 0.5, 0.28, 0.6, 0.8, 0.5);
  if (isRoxy) add(ball, C.white, 0, 0.28, 0.04, 0.98, 0.5, 0.96);   // white belly and lower sides
  // front paws
  for (const x of [-0.17, 0.17]) add(ball, C.white, x, 0.06, 0.32, 0.26, 0.16, 0.32);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.15, 0.08); g.add(head);
  const hadd = (geo, hex, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat(hex));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; head.add(m); return m;
  };
  hadd(ball, C.main, 0, 0, 0, 0.95, 0.82, 0.85);
  hadd(ball, C.white, 0, -0.12, 0.3, 0.5, 0.32, 0.3);               // muzzle
  hadd(ball, C.white, 0, 0.08, 0.36, 0.14, 0.4, 0.12);               // white blaze
  for (const s of [-1, 1]) {
    const e = hadd(ear, C.main, s * 0.26, 0.42, -0.02);
    e.rotation.z = -s * 0.25;
    hadd(ball, C.eye, s * 0.17, 0.05, 0.37, 0.16, 0.18, 0.08);
    hadd(ball, '#111111', s * 0.17, 0.05, 0.41, 0.06, 0.14, 0.04);
  }
  hadd(ball, C.nose, 0, -0.06, 0.45, 0.09, 0.06, 0.05);
  // tail, curled up the side
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.38, isRoxy ? 0.11 : 0.07, 6, 12, Math.PI * 1.1), mat(C.main));
  tail.position.set(0.32, 0.25, -0.2); tail.rotation.set(0, Math.PI / 2, 0.3); tail.castShadow = true;
  g.add(tail);
  g.scale.setScalar(cat.size);
  g.userData = { cat: cat.id, head, tail };
  return g;
}

// Little idle motion for a 3D cat: head bob and tail swish. t in seconds.
export function animateCat3D(g, t) {
  const u = g && g.userData;
  if (!u || !u.head) return;
  u.head.rotation.z = Math.sin(t * 1.7) * 0.08;
  u.tail.rotation.z = 0.3 + Math.sin(t * 3) * 0.25;
}

// ------------------------------------------------------------ 3D, round walking cat
// The console-cartoon cat (2026-11-13): chunky round body on four stubby legs, a big head with big
// shiny eyes, tail up. Facing +z, about 1.9 units tall before the cat's size. Every 3D game uses it
// since the look rollout (2026-11-14); buildCat3D is kept for its tests and any older caller.
export function buildCatRound(THREE, id) {
  const cat = CATS[normalise(id) || 'batman'];
  const C = cat.coat;
  const isRoxy = cat.id === 'roxy';
  const mats = {};
  const mat = (hex) => mats[hex] || (mats[hex] = new THREE.MeshLambertMaterial({ color: new THREE.Color(hex) }));
  const ball = new THREE.SphereGeometry(0.5, 20, 14);
  const g = new THREE.Group();
  g.name = 'cat-round-' + cat.id;
  const body = new THREE.Group(); g.add(body);   // squash and stretch scale this
  const put = (parent, geo, hex, x, y, z, sx = 1, sy = 1, sz = 1, tag) => {
    const m = new THREE.Mesh(geo, mat(hex));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
    if (tag) m.userData[tag] = true;
    parent.add(m); return m;
  };

  // legs: a pivot at each hip so they can swing; white socks for both cats
  const legGeo = new THREE.CapsuleGeometry(0.13, 0.2, 4, 10);
  const legs = [];
  for (const [x, z] of [[-0.24, 0.3], [0.24, 0.3], [-0.24, -0.32], [0.24, -0.32]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.5, z); body.add(hip);
    put(hip, legGeo, isRoxy ? C.white : C.main, 0, -0.2, 0);   // Roxy's legs are white all the way up
    put(hip, ball, C.white, 0, -0.4, 0.04, 0.3, 0.2, 0.36);   // paw
    legs.push(hip);
  }
  // body and belly
  put(body, ball, C.main, 0, 0.72, 0, 1.0, 0.82, 1.2);
  put(body, ball, C.white, 0, 0.62, 0.22, 0.72, 0.6, 0.72, 'noOutline');
  if (isRoxy) {
    put(body, ball, C.white, 0, 0.56, 0.06, 0.99, 0.62, 1.12, 'noOutline');            // white belly and lower sides
    // three dark tabby stripes over the back, each an arc of a ring hugging the body
    for (const z of [0.12, -0.12, -0.36]) {
      const f = Math.sqrt(1 - (z / 0.6) ** 2);
      const arc = put(body, new THREE.TorusGeometry(0.5, 0.032, 6, 18, Math.PI * 0.62), C.stripe, 0, 0.72, z, f, 0.82 * f, 1, 'noOutline');
      arc.rotation.z = Math.PI * 0.19;
    }
  }
  // tail: a curve up and back, swishing from its base
  const tail = new THREE.Group(); tail.position.set(0, 0.8, -0.58); body.add(tail);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.25, -0.25), new THREE.Vector3(0, 0.62, -0.32), new THREE.Vector3(0, 0.82, -0.12)]);
  put(tail, new THREE.TubeGeometry(curve, 16, isRoxy ? 0.12 : 0.09, 8, false), C.main, 0, 0, 0);
  put(tail, ball, isRoxy ? C.stripe : C.main, 0, 0.82, -0.12, isRoxy ? 0.24 : 0.18, isRoxy ? 0.24 : 0.18, isRoxy ? 0.24 : 0.18); // Roxy: black tip
  if (isRoxy) {
    // dark rings round the tail, each turned to face along it
    const ring = new THREE.TorusGeometry(0.122, 0.03, 6, 14), zAxis = new THREE.Vector3(0, 0, 1);
    for (const u of [0.28, 0.5, 0.72]) {
      const r = put(tail, ring, C.stripe, 0, 0, 0, 1, 1, 1, 'noOutline');
      r.position.copy(curve.getPointAt(u));
      r.quaternion.setFromUnitVectors(zAxis, curve.getTangentAt(u).normalize());
    }
  }

  // head: big and round, set forward
  const head = new THREE.Group(); head.position.set(0, 1.42, 0.42); body.add(head);
  put(head, ball, C.main, 0, 0, 0, 1.3, 1.12, 1.12);
  put(head, ball, C.white, 0, -0.2, 0.4, 0.62, 0.4, 0.34, 'noOutline');            // muzzle
  put(head, ball, C.white, 0, 0.14, 0.5, 0.16, 0.5, 0.12, 'noOutline');           // white blaze
  if (isRoxy) {
    put(head, ball, C.white, 0, -0.3, 0.2, 0.98, 0.5, 0.74, 'noOutline');          // white chin and lower cheeks
    put(head, ball, C.white, 0, -0.02, 0.5, 0.3, 0.3, 0.14, 'noOutline');          // the blaze widens to the nose
    // the forehead's tabby M: two dark marks each side of the blaze
    for (const s of [-1, 1]) {
      const m = put(head, ball, C.stripe, s * 0.15, 0.4, 0.4, 0.05, 0.2, 0.05, 'noOutline');
      m.rotation.z = s * 0.25; m.rotation.x = -0.6;
    }
  }
  const ear = new THREE.ConeGeometry(0.22, 0.4, 4);
  for (const s of [-1, 1]) {
    const e = put(head, ear, C.main, s * 0.36, 0.52, -0.02);
    e.rotation.z = -s * 0.3;
    const inner = put(head, ear, C.nose, s * 0.35, 0.5, 0.05, 0.55, 0.6, 0.4, 'noOutline');
    inner.rotation.z = -s * 0.3;
    // big shiny eyes: coloured iris, dark pupil, two white sparkles
    put(head, ball, C.eye, s * 0.24, 0.06, 0.5, 0.26, 0.32, 0.12, 'noOutline');
    put(head, ball, '#111111', s * 0.24, 0.05, 0.55, 0.16, 0.24, 0.06, 'noOutline');
    put(head, ball, '#ffffff', s * 0.24 + 0.05, 0.13, 0.585, 0.07, 0.07, 0.03, 'noOutline');
    put(head, ball, '#ffffff', s * 0.24 - 0.04, 0.0, 0.585, 0.035, 0.035, 0.02, 'noOutline');
  }
  put(head, ball, C.nose, 0, -0.1, 0.58, 0.12, 0.08, 0.06, 'noOutline');

  g.scale.setScalar(cat.size);
  g.userData = { cat: cat.id, body, head, tail, legs };
  return g;
}

// Walk cycle and idle for buildCatRound. phase: stride angle (radians); moving: 0..1; t: seconds.
export function animateCatRound(g, t, phase = 0, moving = 0) {
  const u = g && g.userData;
  if (u && !u.legs && typeof u.tick === 'function') { u.tick(t); return; } // cast critters (build3D) idle through their own tick
  if (!u || !u.legs) return;
  const swing = Math.sin(phase) * 0.7 * moving;
  // diagonal pairs move together, as a real cat walks
  u.legs[0].rotation.x = swing; u.legs[3].rotation.x = swing;
  u.legs[1].rotation.x = -swing; u.legs[2].rotation.x = -swing;
  u.head.rotation.z = Math.sin(t * 1.6) * 0.06 * (1 - moving);
  u.head.rotation.x = Math.sin(phase * 2) * 0.05 * moving;
  u.tail.rotation.z = Math.sin(t * (moving ? 7 : 2.5)) * (moving ? 0.25 : 0.15);
  u.tail.rotation.x = -0.15 * moving;
}
