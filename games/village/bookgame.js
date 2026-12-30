// Pebble Isle - bugs and the net on screen (phase 8, slices 1 and 2; docs/village/PROJECT-PLAN.md "Phase 8"). The rules are booksim.js
// (the draw, the net's reach, a catch, a miss's hop, the comeback); the perches are each island file's `perches`.
// game.js hands this module what it needs (makeBugs(ctx)) and calls placed / unload / things / active / act / icon / near /
// step, as it does the presents' and the games'.
//   - The bugs, drawn in code with the toon outline: a red ladybird and a blue butterfly on the flowers, a snail with an orange
//     shell on the small rocks (Home Isle); a green grasshopper on the flowers and the grass (it gives a little hop now and then)
//     and a round blue beetle on the two old logs (Stable Isle, slice 2); a teal dragonfly with flickering wings over the
//     flowers (Critter Village). Bright and round, like the fish. Year 1-2 bugs wander a little round their perch (a beetle to
//     and fro along its log); younger children's sit still.
//   - Fish landed (fishgame.js calls fishLanded at the pull): on the Fish page at once; the first of a kind ever pays a heart,
//     shown with the village's New! pop once the round is over and the cat is ashore.
//   - One button: Action near a bug swings the net (it pops into the paw for the swing; there is no net to fetch or hold).
//     Caught: the bug leaps up over the cat, is held a moment and flies off; the first of each kind ever is a heart and a
//     "New!" pop over the cat (the village's own, never the World's toast), and the very first bug also the butterfly sticker.
//     A miss: the bug hops to another perch on the island. Nothing is lost either way.
//   - A bug is the action's target only when nothing else is in reach (sim.js pickTarget's `low` things).
//   - A whole page found (slice 4): its star and sticker are the child's at the find (game.js payBook, saved); its pop (the page's
//     picture, "New!", the sticker, a star) shows at the top of the screen after the find's own pop, one page at a time.
//   - The book itself (slice 3) is bookui.js; this module gives it the bugs' and fish's pictures (bookPic) and draws its stand in
//     the house (buildBookStand).
import * as THREE from '../../vendor/three.module.js';
import { cartoon, disposeOwned } from '../../shared/toon.js';
import { drawBugs, swing, respawn, record, noticeReach, wanderOf } from './booksim.js';
import { fishSvg, FISH_VIS } from './fishgame.js';

const BOOK_VIS = {
  bugs: {
    ladybird: { body: 0xe8322e, spot: 0x1b1b2a, head: 0x1b1b2a },
    butterfly: { wing: 0x3d8bff, wing2: 0x9b6bff, dot: 0xffe066, body: 0x2b2340, hover: 0.35, flap: 14 },
    snail: { shell: 0xffa62b, swirl: 0xe8590c, body: 0x9be15d, slide: 0.35 },
    grasshopper: { body: 0x7ad94a, belly: 0xc6f36b, leg: 0x3f9e2c, eye: 0x1b2a49, hop: 0.45, hopMs: 380, every: 3.2 },   // a little hop on its perch every few seconds
    beetle: { shell: 0x4c6ef5, sheen: 0x9db4ff, head: 0x1b1b2a, horn: 0x1b1b2a, leg: 0x1b1b2a, dot: 0xffd43b, along: 1.4 },   // along: a wander runs along its log (times the wander)
    dragonfly: { tail: 0x15aabf, ring: 0x0b7285, eye: 0x1c7ed6, wing: 0xe3fafc, vein: 0x99e9f2, hover: 0.5, flick: 30, lift: -0.35 },   // lift: the wings held a little up (radians), so they show from the camera
    other: { body: 0x40c057, spot: 0x1b1b2a, head: 0x1b1b2a },     // a stand-in for a bug with no drawing
  },
  sit: { flower: 0.86, rock: 0.92, grass: 0.6, log: 0.95 },          // how high on its perch's prop a bug sits (part of the prop's top)
  stand: { flower: 1.1 },                                            // a tap walks the cat this far short of a bug on a flower (it would cover it)
  wanderSpeed: 0.55,                                                 // radians per second round the perch (year 1-2)
  net: { handle: 0xc98f4a, hoop: 0xffd43b, bag: 0xffffff, len: 1.15, hoopR: 0.3, at: [0.32, 0.7, 0.2], from: -0.7, to: 1.75, ms: 420, outMs: 200, size: 1.4 },
  size: { ladybird: 1.8, butterfly: 1.6, snail: 1.8, grasshopper: 2.1, beetle: 1.9, dragonfly: 2.0, other: 1.8 },   // drawn larger than life, so a bug on a flower reads from the usual camera
  leapMs: 450, holdMs: 1300, flyMs: 900, holdY: 3.6, holdOut: 0.6, holdSize: 1.35,   // a catch: up over the cat (larger), held, then off into the sky
  hopMs: 650, hopPerUnit: 45, hopMaxMs: 1700, hopH: 2.2,           // a miss: an arc to the next perch, longer for a longer way
  popMs: 2400, popIn: 250,                                            // the New! pop over the cat
  fishAfterMs: 600,                                                  // a new fish's pop: this long after the fishing round is over and the cat is back ashore
  pageMs: 3200,                                                      // a whole page's pop (its picture, New!, the sticker and the star), at the top of the screen
  ring: 1.1,                                                         // the target ring round a bug
};
const V = BOOK_VIS;
const mat = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const sizeOf = (k) => V.size[k] ?? V.size.other;

// ----------------------------------------------------------------- models --
function buildLadybird(C = V.bugs.ladybird) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.body));
  body.scale.y = 0.8; g.add(body);
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), mat(C.spot)); under.rotation.x = -Math.PI / 2; under.position.y = 0.005; g.add(under);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.58), mat(C.spot)); seam.position.y = 0.235; g.add(seam);
  for (const [a, e] of [[0.5, 0.9], [2.6, 0.9], [-0.5, 0.9], [-2.6, 0.9], [1.57, 0.45], [-1.57, 0.45]]) {   // spots on the dome: angle round, angle up
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(C.spot));
    s.position.set(Math.cos(a) * Math.cos(e) * 0.29, Math.sin(e) * 0.24, Math.sin(a) * Math.cos(e) * 0.29); s.scale.y = 0.6; g.add(s);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(C.head)); head.position.set(0, 0.07, 0.3); g.add(head);
  for (const x of [-0.06, 0.06]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xffffff)); e.position.set(x, 0.12, 0.41); g.add(e); }
  return g;
}
function buildButterfly() {
  const C = V.bugs.butterfly, g = new THREE.Group(), wings = [];
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.36, 4, 8), mat(C.body)); g.add(body);
  for (const side of [-1, 1]) {
    const w = new THREE.Group(); g.add(w); wings.push(w);
    const up = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), mat(C.wing)); up.scale.set(1, 0.95, 0.12); up.position.set(side * 0.24, 0.1, 0); w.add(up);
    const lo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mat(C.wing2)); lo.scale.set(1, 1, 0.12); lo.position.set(side * 0.17, -0.16, 0); w.add(lo);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(C.dot)); dot.scale.z = 0.4; dot.position.set(side * 0.3, 0.15, 0.03); w.add(dot);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5), mat(C.body)); ant.position.set(side * 0.05, 0.28, 0); ant.rotation.z = -side * 0.4; g.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mat(C.body)); tip.position.set(side * 0.1, 0.38, 0); g.add(tip);
  }
  g.userData.wings = wings;
  return g;
}
function buildSnail() {
  const C = V.bugs.snail, g = new THREE.Group();
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mat(C.body)); foot.scale.set(0.5, 0.16, 0.2); foot.position.y = 0.08; g.add(foot);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), mat(C.shell)); shell.scale.z = 0.8; shell.position.set(0.06, 0.3, 0); g.add(shell);
  for (const [r, t] of [[0.15, 0.04], [0.07, 0.035]]) { const sw = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 20), mat(C.swirl)); sw.position.set(0.06, 0.3, 0.19); g.add(sw); }
  const stalks = new THREE.Group(); stalks.position.set(-0.22, 0.14, 0); g.add(stalks);
  for (const z of [-0.06, 0.06]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.24, 6), mat(C.body)); st.position.set(-0.02, 0.12, z); st.rotation.z = 0.35; stalks.add(st);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0xffffff)); eye.position.set(-0.07, 0.25, z); stalks.add(eye);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), mat(0x1b2a49)); dot.position.set(-0.08, 0.25, z + Math.sign(z) * 0.03 + 0.01); stalks.add(dot);
  }
  g.userData.stalks = stalks;
  return g;
}
// A grasshopper (Stable Isle, on a flower or the grass): long and green, its head to +z, big folded hind legs, long feelers.
function buildGrasshopper() {
  const C = V.bugs.grasshopper, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 10), mat(C.body)); body.rotation.x = Math.PI / 2; body.position.y = 0.17; g.add(body);
  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.3, 4, 8), mat(C.belly)); belly.rotation.x = Math.PI / 2; belly.position.set(0, 0.12, -0.05); g.add(belly);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(C.body)); head.scale.set(0.9, 1.1, 1); head.position.set(0, 0.24, 0.3); g.add(head);
  for (const x of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xffffff)); e.position.set(x * 0.09, 0.3, 0.36); g.add(e);
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), mat(C.eye)); d.position.set(x * 0.115, 0.31, 0.4); g.add(d);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.42, 4), mat(C.leg)); ant.position.set(x * 0.07, 0.48, 0.44); ant.rotation.set(0.75, 0, -x * 0.3); g.add(ant);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.32, 3, 6), mat(C.body)); thigh.position.set(x * 0.13, 0.26, -0.12); thigh.rotation.x = -1.0; g.add(thigh);   // the big hind leg, up and back
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.36, 5), mat(C.leg)); shin.position.set(x * 0.15, 0.17, -0.2); shin.rotation.x = 0.85; g.add(shin);
    for (const z of [0.12, 0.24]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 4), mat(C.leg)); l.position.set(x * 0.1, 0.06, z); l.rotation.z = x * 0.6; g.add(l); }
  }
  return g;
}
// A beetle (Stable Isle, on an old log): a round shiny blue shell with a gold dot each side, a dark head with a little horn.
function buildBeetle() {
  const C = V.bugs.beetle, g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.shell)); shell.scale.set(0.9, 0.85, 1.1); g.add(shell);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.6), mat(C.head)); seam.position.y = 0.235; g.add(seam);
  for (const x of [-1, 1]) {
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(C.sheen)); shine.scale.set(0.6, 0.3, 1.6); shine.position.set(x * 0.1, 0.22, 0.02); g.add(shine);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(C.dot)); dot.scale.y = 0.5; dot.position.set(x * 0.2, 0.15, -0.08); g.add(dot);
    for (const z of [-0.14, 0, 0.14]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 4), mat(C.leg)); l.position.set(x * 0.28, 0.04, z); l.rotation.z = x * 1.1; g.add(l); }
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(C.head)); head.position.set(0, 0.09, 0.33); g.add(head);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6), mat(C.horn)); horn.position.set(0, 0.22, 0.4); horn.rotation.x = 0.55; g.add(horn);
  for (const x of [-0.06, 0.06]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0xffffff)); e.position.set(x, 0.13, 0.44); g.add(e); }
  return g;
}
// A dragonfly (Critter Village, over a flower): a long teal tail along +x, big blue eyes, four pale wings that flicker.
function buildDragonfly() {
  const C = V.bugs.dragonfly, g = new THREE.Group(), wings = [];
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(C.tail)); chest.scale.set(1.4, 1, 1); g.add(chest);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.7, 4, 8), mat(C.tail)); tail.rotation.z = Math.PI / 2; tail.position.x = 0.5; g.add(tail);
  for (const x of [0.3, 0.48, 0.66]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.012, 5, 10), mat(C.ring)); r.rotation.y = Math.PI / 2; r.position.x = x; g.add(r); }
  for (const z of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(C.eye)); e.position.set(-0.15, 0.03, z * 0.07); g.add(e); }
  for (const [x, len] of [[-0.02, 0.62], [0.15, 0.56]]) for (const z of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, 0.06, 0); g.add(w); wings.push({ w, z });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 6), mat(C.wing, { transparent: true, opacity: 0.85 }));
    m.scale.set(0.16, 0.025, len); m.position.z = z * len * 0.5; w.add(m);
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, len * 0.85), mat(C.vein)); vein.position.set(0, 0.01, z * len * 0.48); w.add(vein);
  }
  g.userData.dwings = wings;
  return g;
}
function buildBug(kind) {
  const B = { ladybird: buildLadybird, butterfly: buildButterfly, snail: buildSnail, grasshopper: buildGrasshopper, beetle: buildBeetle, dragonfly: buildDragonfly }[kind];
  const g = B ? B() : buildLadybird(V.bugs.other);
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return cartoon(g);
}
function buildNet() {
  const N = V.net, g = new THREE.Group(), arm = new THREE.Group(); g.add(arm);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, N.len, 6).translate(0, N.len / 2, 0), mat(N.handle)); arm.add(handle);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(N.hoopR, 0.035, 6, 20), mat(N.hoop)); hoop.position.y = N.len + N.hoopR; arm.add(hoop);   // the hoop's ring holds the handle's line
  const bag = new THREE.Mesh(new THREE.ConeGeometry(N.hoopR * 0.95, 0.45, 14, 1, true), mat(N.bag, { transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  bag.rotation.x = -Math.PI / 2; bag.position.set(0, N.len + N.hoopR, -0.225); arm.add(bag);   // the bag trails behind the hoop
  g.userData.arm = arm;
  return cartoon(g);
}

// --------------------------------------------------------------- pictures --
// Each bug as a small picture (the New! pop; later the book's page): svg drawn in code, in the bug's own colours.
const INK = '#1b2a49';
function bugIcon(kind, px = 48) {
  const svg = (body) => `<svg viewBox="0 0 48 48" width="${px}" height="${px}" aria-hidden="true">${body}</svg>`;
  if (kind === 'butterfly') { const C = V.bugs.butterfly; return svg(`<ellipse cx="14" cy="18" rx="11" ry="10" fill="${hex(C.wing)}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="34" cy="18" rx="11" ry="10" fill="${hex(C.wing)}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="16" cy="33" rx="7" ry="7" fill="${hex(C.wing2)}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="32" cy="33" rx="7" ry="7" fill="${hex(C.wing2)}" stroke="${INK}" stroke-width="2.5"/><circle cx="11" cy="16" r="3" fill="${hex(C.dot)}"/><circle cx="37" cy="16" r="3" fill="${hex(C.dot)}"/><rect x="21.5" y="10" width="5" height="30" rx="2.5" fill="${hex(C.body)}"/><path d="M23 10 L18 3 M25 10 L30 3" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`); }
  if (kind === 'snail') { const C = V.bugs.snail; return svg(`<path d="M4 40 Q4 33 12 33 L40 33 Q45 33 45 38 L45 40 Z" fill="${hex(C.body)}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 33 L5 20 M12 33 L12 20" stroke="${INK}" stroke-width="2.5"/><circle cx="5" cy="19" r="3" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="12" cy="19" r="3" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="29" cy="22" r="13" fill="${hex(C.shell)}" stroke="${INK}" stroke-width="2.5"/><path d="M29 22 m-7 0 a7 7 0 1 1 7 7 a4 4 0 1 1 -3 -6" fill="none" stroke="${hex(C.swirl)}" stroke-width="3" stroke-linecap="round"/>`); }
  if (kind === 'grasshopper') { const C = V.bugs.grasshopper; return svg(`<path d="M30 24 L40 9 L44 34" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><path d="M30 24 L40 9 L44 34" fill="none" stroke="${hex(C.body)}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M10 22 Q4 8 2 6 M12 21 Q10 7 9 4" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M14 33 L12 40 M22 34 L22 41" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="27" cy="28" rx="18" ry="7" fill="${hex(C.body)}" stroke="${INK}" stroke-width="2.5"/><path d="M14 30 Q27 35 42 29" fill="none" stroke="${hex(C.belly)}" stroke-width="3"/><circle cx="11" cy="25" r="7" fill="${hex(C.body)}" stroke="${INK}" stroke-width="2.5"/><circle cx="9" cy="23" r="2.6" fill="#fff"/><circle cx="8.5" cy="23" r="1.3" fill="${INK}"/>`); }
  if (kind === 'beetle') { const C = V.bugs.beetle; return svg(`<path d="M24 6 L24 1" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M9 20 L3 16 M8 30 L2 30 M9 39 L3 44 M39 20 L45 16 M40 30 L46 30 M39 39 L45 44" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><circle cx="24" cy="11" r="6" fill="${hex(C.head)}"/><circle cx="21.5" cy="9.5" r="1.8" fill="#fff"/><circle cx="26.5" cy="9.5" r="1.8" fill="#fff"/><ellipse cx="24" cy="30" rx="15" ry="16" fill="${hex(C.shell)}" stroke="${INK}" stroke-width="2.5"/><path d="M24 15 L24 46" stroke="${INK}" stroke-width="2.5"/><path d="M17 20 Q15 28 17 36 M31 20 Q33 28 31 36" fill="none" stroke="${hex(C.sheen)}" stroke-width="3" stroke-linecap="round"/><circle cx="14" cy="34" r="2.5" fill="${hex(C.dot)}"/><circle cx="34" cy="34" r="2.5" fill="${hex(C.dot)}"/>`); }
  if (kind === 'dragonfly') { const C = V.bugs.dragonfly; return svg(`<ellipse cx="14" cy="16" rx="11" ry="4" transform="rotate(-20 14 16)" fill="${hex(C.wing)}" stroke="${INK}" stroke-width="2"/><ellipse cx="34" cy="16" rx="11" ry="4" transform="rotate(20 34 16)" fill="${hex(C.wing)}" stroke="${INK}" stroke-width="2"/><ellipse cx="15" cy="25" rx="10" ry="3.5" transform="rotate(15 15 25)" fill="${hex(C.wing)}" stroke="${INK}" stroke-width="2"/><ellipse cx="33" cy="25" rx="10" ry="3.5" transform="rotate(-15 33 25)" fill="${hex(C.wing)}" stroke="${INK}" stroke-width="2"/><rect x="21.5" y="18" width="5" height="28" rx="2.5" fill="${hex(C.tail)}" stroke="${INK}" stroke-width="2"/><path d="M22 27 h4 M22 33 h4 M22 39 h4" stroke="${hex(C.ring)}" stroke-width="2"/><circle cx="20" cy="12" r="5" fill="${hex(C.eye)}" stroke="${INK}" stroke-width="2"/><circle cx="28" cy="12" r="5" fill="${hex(C.eye)}" stroke="${INK}" stroke-width="2"/><circle cx="19" cy="11" r="1.5" fill="#fff"/><circle cx="27" cy="11" r="1.5" fill="#fff"/>`); }
  const C = kind === 'ladybird' ? V.bugs.ladybird : V.bugs.other;
  return svg(`<circle cx="24" cy="11" r="7" fill="${hex(C.head)}"/><circle cx="21" cy="9" r="2" fill="#fff"/><circle cx="27" cy="9" r="2" fill="#fff"/><circle cx="24" cy="28" r="16" fill="${hex(C.body)}" stroke="${INK}" stroke-width="2.5"/><path d="M24 12 L24 44" stroke="${hex(C.spot)}" stroke-width="2.5"/><circle cx="16" cy="23" r="3.5" fill="${hex(C.spot)}"/><circle cx="32" cy="23" r="3.5" fill="${hex(C.spot)}"/><circle cx="15" cy="34" r="3" fill="${hex(C.spot)}"/><circle cx="33" cy="34" r="3" fill="${hex(C.spot)}"/>`);
}
// A bug's or a fish's picture for the book's pages (slice 3): the same drawings as the New! pop.
const fishPic = (id, px) => { const c = FISH_VIS.fish.kinds[id]; return c ? fishSvg(hex(c[0]), hex(c[1]), px) : ''; };
export function bookPic(page, id, px = 48) {
  if (page === 'bugs') return bugIcon(id, px);
  if (page === 'fish') return fishPic(id, px);
  return '';
}
// The book stand in the house's ground floor (slice 3): a wooden lectern with the picture book open on its slanted top, a
// ladybird and a fish on its pages. Action at it opens the book (game.js). Low, so it hides nothing from the camera.
const STAND_VIS = { wood: 0x9c6a3a, dark: 0x6b4423, cover: 0x4dabf7, page: 0xfff8e8, page2: 0xffffff, spot: 0xe8322e, fish: 0xffa62b, h: 1.05, tilt: 0.42, size: 1.25 };
export function buildBookStand() {
  const S = STAND_VIS, g = new THREE.Group();
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 14), mat(S.dark)); foot.position.y = 0.06; g.add(foot);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, S.h, 8), mat(S.wood)); post.position.y = S.h / 2 + 0.1; g.add(post);
  const top = new THREE.Group(); top.position.set(0, S.h + 0.12, 0); top.rotation.x = S.tilt; g.add(top);   // tipped toward the front (+z), the room's open side
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.72), mat(S.wood)); top.add(desk);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.1, 0.06), mat(S.dark)); lip.position.set(0, 0.06, 0.36); top.add(lip);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.64), mat(S.cover)); cover.position.y = 0.06; top.add(cover);
  for (const side of [-1, 1]) {   // the two open pages, a little raised toward the spine
    const pg = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.58), mat(side < 0 ? S.page2 : S.page)); pg.position.set(side * 0.235, 0.1, 0); pg.rotation.z = side * -0.08; top.add(pg);
  }
  const bug = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(S.spot)); bug.position.set(-0.24, 0.13, 0); top.add(bug);
  const fish = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat(S.fish)); fish.scale.set(1.4, 0.3, 0.8); fish.position.set(0.24, 0.13, 0); top.add(fish);
  g.scale.setScalar(S.size);
  return cartoon(g);
}

// The action button's picture by a bug: the net (drawn in code, no words).
export const NET_ICON = `<svg viewBox="0 0 40 40" width="52" height="52" aria-hidden="true"><path d="M5 37 L18 21" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M5 37 L18 21" stroke="${hex(V.net.handle)}" stroke-width="4" stroke-linecap="round"/><path d="M15.5 17 Q20 38 35.5 20" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M21 22 L27 29 M25 18 L31 25 M20 27 L32 21" stroke="#adb5bd" stroke-width="1.5"/><ellipse cx="25.5" cy="13.5" rx="11" ry="6.5" transform="rotate(-30 25.5 13.5)" fill="none" stroke="${INK}" stroke-width="6"/><ellipse cx="25.5" cy="13.5" rx="11" ry="6.5" transform="rotate(-30 25.5 13.5)" fill="none" stroke="${hex(V.net.hoop)}" stroke-width="3.5"/></svg>`;

// ----------------------------------------------------------------- module --
export function makeBugs(ctx) {
  const S = () => ctx.state, T = () => ctx.T(), level = () => ctx.level();
  let out = null, outFor = '', perches = [];
  const views = new Map();              // a bug of `out` -> { mesh, thing, base: { x, y, z }, ph, a, move }
  const flying = [];                    // caught bugs on their way: { mesh, t, from, k, r }
  const comebacks = [];                 // { k, ms } caught bugs still to come back
  let swingAt = -1, swingFor = null, netSaid = false, popMs = -1, swings = 0, misses = 0, catches = 0, popsShown = 0;
  const newFish = []; let fishHearts = 0, fishWait = 0;   // fish landed for the first time this round: shown once the round is over
  const net = buildNet(); net.visible = false; net.position.set(...V.net.at); ctx.cat.add(net);
  const pop = document.createElement('div'); pop.className = 'book-new'; pop.hidden = true; pop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pop);
  const pagePop = document.createElement('div'); pagePop.className = 'book-new page'; pagePop.hidden = true; pagePop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pagePop);
  const pageQueue = []; let pageMs = -1, pagesShown = 0;   // whole pages paid, waiting for their pop
  const tmp = new THREE.Vector3();

  const here = () => ctx.isl && ctx.isl.id;
  const perchProp = (p) => ctx.props().find((q) => q.p.x === p.x && q.p.z === p.z && !q.p.act);
  function seat(b) {                    // where a bug on perch b.at sits, and its thing for the action button and taps
    const p = perches[b.at], q = perchProp(p), top = q ? q.top : 0.6, y = ctx.groundY(p.x, p.z) + top * (V.sit[p.prop] ?? 0.9) + (V.bugs[b.k] && V.bugs[b.k].hover || 0);
    const solid = !!(q && q.p.solid), r = q && q.p.r ? q.p.r : 0.3;
    return { base: { x: p.x, y, z: p.z }, p: { x: p.x, z: p.z, r, solid, ring: V.ring, stand: solid ? undefined : V.stand[p.prop] }, top: y - ctx.groundY(p.x, p.z) + 0.8 };
  }
  function addView(b, popIn = false) {
    const s = seat(b), mesh = buildBug(b.k);
    mesh.position.set(s.base.x, s.base.y, s.base.z);
    mesh.rotation.y = (b.at * 1.7) % (Math.PI * 2) - Math.PI;
    if (b.k === 'snail') mesh.rotation.y = b.at % 2 ? 0.3 : -0.3;      // side on, so its swirl shows
    if (b.k === 'butterfly') mesh.rotation.y = 0;                       // wings to the camera
    if (b.k === 'grasshopper') mesh.rotation.y = b.at % 2 ? Math.PI / 2 : -Math.PI / 2;   // side on, so its legs show
    if (b.k === 'dragonfly') mesh.rotation.y = b.at % 2 ? 0.25 : Math.PI - 0.25;          // its long tail across the screen
    if (b.k === 'beetle') mesh.rotation.y = (perches[b.at].a || 0) + Math.PI / 2;          // along its log
    ctx.isl.group.add(mesh);
    const thing = { id: 'bug-' + b.k + '-' + b.at, act: 'bug', k: b.k, low: true, reach: noticeReach(level(), T()), live: wanderOf(level(), T()) > 0, x: s.base.x, z: s.base.z, r: s.p.r, solid: s.p.solid, also: [], q: { p: s.p, top: s.top, pivot: mesh } };
    const v = { mesh, thing, base: s.base, ph: b.at * 1.3, a: b.at, move: null, popMs: popIn ? 0 : V.popIn };
    mesh.scale.setScalar(popIn ? 0.001 : sizeOf(b.k));
    views.set(b, v);
    return v;
  }
  const drop = (m) => { if (m) { m.parent && m.parent.remove(m); disposeOwned(m); } };
  function clearViews() { for (const v of views.values()) drop(v.mesh); views.clear(); for (const f of flying) drop(f.mesh); flying.length = 0; }

  function placed() {                   // the island's props are (re)built: draw today's bugs once per visit, (re)build their meshes
    clearViews();
    perches = (ctx.isl.data.perches || []);
    if (!out || outFor !== here()) { out = drawBugs(S(), here(), perches, T()); outFor = here(); comebacks.length = 0; }
    for (const b of out) addView(b);
  }
  function unload() {
    clearViews();
    out = null; outFor = ''; comebacks.length = 0; swingAt = -1; swingFor = null;
    net.visible = false; pop.hidden = true; popMs = -1;
    newFish.length = 0; fishHearts = 0;           // the save has them; the pop is only the show
  }
  const things = () => { const a = []; for (const v of views.values()) if (!v.move) a.push(v.thing); return a; };
  const active = (t) => t.act !== 'bug' || (swingAt < 0 && [...views.values()].some((v) => v.thing === t && !v.move));
  const icon = (t) => (t.act === 'bug' ? NET_ICON : '');
  // The bug out nearest the cat (today's bug job's pointer, presentgame.js): { id, x, z, top } or null.
  function nearest() {
    const w = ctx.walker; let best = null, bd = Infinity;
    for (const v of views.values()) { if (v.move) continue; const d = Math.hypot(v.thing.x - w.x, v.thing.z - w.z); if (d < bd) { bd = d; best = v.thing; } }
    return best && { id: best.id, x: best.x, z: best.z, top: best.q.top };
  }
  function near(t) { if (t && t.act === 'bug' && !netSaid) { netSaid = true; ctx.voice.say('v.net'); } }   // the first time a bug is in reach (once a page)

  // The press at a bug: the save changes now (booksim swing); the swing, the leap or the hop are the show.
  function act(t) {
    if (t.act !== 'bug') return false;
    const entry = [...views.entries()].find(([, v]) => v.thing === t);
    if (!entry || swingAt >= 0) return true;
    const [b, v] = entry, i = out.indexOf(b), w = ctx.walker;
    ctx.faceThing(t); ctx.halt(); ctx.unlock(); ctx.stepAside(t);   // from the side the net shows, not the cat's back
    const d = Math.hypot(t.x - w.x, t.z - w.z), r = swing(S(), out, i, d, level(), perches, here(), T());
    ctx.persist();
    r.art = r.sticker ? ctx.giveSticker(r.sticker) : null;   // the first bug's sticker is the child's at the press (a reload mid-show loses nothing); its picture when new, else null
    if (r.caught) showPages(ctx.payBook(['bugs']));          // the last kind of bug: the whole page's star and sticker, paid now, shown after the catch
    swings++; swingAt = 0; swingFor = { b, v, r };
    net.visible = true; net.scale.setScalar(V.net.size); net.userData.arm.rotation.x = V.net.from;
    ctx.sfx.swish();
    return true;
  }
  function landed() {                   // the net is down: the bug is in it, or it hops away
    const { b, v, r } = swingFor;
    swingFor = null;
    if (!r.caught) {
      misses++;
      const s = seat(b), from = v.mesh.position.clone(), dist = Math.hypot(s.base.x - from.x, s.base.z - from.z);
      v.move = { t: 0, ms: Math.min(V.hopMaxMs, V.hopMs + dist * V.hopPerUnit), from, to: s.base };
      v.base = s.base; v.a = b.at;
      Object.assign(v.thing, { id: 'bug-' + b.k + '-' + b.at, x: s.base.x, z: s.base.z, r: s.p.r, solid: s.p.solid }); v.thing.q.p = s.p; v.thing.q.top = s.top;
      ctx.sfx.hop();
      return;
    }
    catches++;
    views.delete(b);
    flying.push({ mesh: v.mesh, t: 0, from: v.mesh.position.clone(), k: b.k, r, paid: false });
    comebacks.push({ k: b.k, ms: T().BOOK.RESPAWN_MS });
    ctx.sfx.heart(); ctx.showOff();
  }
  // A fish landed (fishgame.js, at the pull): recorded on the Fish page now (a reload loses nothing). The first of a kind ever pays
  // a heart; its picture and New! pop over the cat once the round is over (after the round's own star and the trot back).
  function fishLanded(k) {
    const r = record(S(), 'fish', k, T());
    ctx.persist();
    if (r.first) { newFish.push(k); fishHearts += r.hearts; fishWait = V.fishAfterMs; }
    showPages(ctx.payBook(['fish']));                        // the last kind of fish: the whole page, shown after the round's pop
    return r;
  }
  function showPop(k, sticker, pics = null) {
    pop.innerHTML = (pics || `<span class="pic">${bugIcon(k, 56)}</span>`) + `<span class="new">New!</span>` + (sticker ? `<span class="stk">${sticker}</span>` : '');
    pop.dataset.k = k; popsShown++;
    pop.hidden = false; pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in');
    popMs = V.popMs; placePop();
  }
  function placePop() {                // over the bug held up over the cat (the bubble's foot just above it)
    const w = ctx.walker, p = ctx.toScreen(w.x, ctx.groundY(w.x, w.z) + V.holdY + 1.1, w.z + V.holdOut);
    const half = pop.offsetWidth / 2 + 8, low = window.innerHeight - (window.innerWidth < 720 ? 250 : 130);   // whole on the screen, clear of the pocket and the button
    pop.style.left = Math.round(Math.max(half, Math.min(window.innerWidth - half, p.x))) + 'px'; pop.style.top = Math.round(Math.min(low, Math.max(pop.offsetHeight + 8, p.y))) + 'px';
  }
  function paid(f) {                    // held up over the cat: the first of a kind shows its heart and the pop (the save has both since the press); the first bug's sticker in it
    f.paid = true;
    const r = f.r;
    if (!r.first) return;
    const h = ctx.catHead();
    ctx.flyHearts(r.hearts, h.x, h.y - 40);
    showPop(f.k, r.art);
    ctx.voice.say('v.caught.bugs.' + f.k, { queue: true });   // its name (text-only until the voice clips are rendered)
    if (r.art) { ctx.voice.say('sticker.new', { queue: true }); ctx.voice.say('sticker.' + r.sticker, { queue: true }); }
  }

  const ease = (k) => 1 - Math.pow(1 - k, 3);
  // a dragonfly's four wings: a fast flicker up and down about its body (amp radians)
  function flick(m, t, amp) { const f = Math.sin(t * V.bugs.dragonfly.flick) * amp; for (const { w, z } of m.userData.dwings) w.rotation.x = z * (V.bugs.dragonfly.lift + f); }
  // Whole pages paid (game.js payBook: [{ page, sticker, stars, art }]): each pops at the top of the screen in turn.
  function showPages(paid) { if (paid && paid.length) pageQueue.push(...paid); }
  function stepPages(dtMs) {
    if (pageMs >= 0) { pageMs -= dtMs; if (pageMs < 0) pagePop.hidden = true; return; }
    if (!pageQueue.length || popMs >= 0 || newFish.length || ctx.fishing() || flying.some((f) => !f.paid)) return;   // after the find's own pop
    const p = pageQueue.shift();
    pagePop.innerHTML = `<span class="pic">${ctx.pagePic(p.page)}</span><span class="new">New!</span>` + (p.art ? `<span class="stk">${p.art}</span>` : '')
      + '<span class="star">⭐</span>'.repeat(p.stars);
    pagePop.dataset.page = p.page;
    pagePop.hidden = false; pagePop.classList.remove('in'); void pagePop.offsetWidth; pagePop.classList.add('in');
    pageMs = V.pageMs; pagesShown++;
    ctx.sfx.heart();
    ctx.voice.say('v.book.page', { queue: true });
    if (p.art) { ctx.voice.say('sticker.new', { queue: true }); ctx.voice.say('sticker.' + p.sticker, { queue: true }); }
    ctx.voice.say('stars.' + Math.min(3, p.stars), { queue: true });
  }
  function step(dt, dtMs, t) {
    stepPages(dtMs);
    if (newFish.length && !ctx.fishing() && (fishWait -= dtMs) <= 0) {   // the round is over and the cat ashore: the new fish
      const h = ctx.catHead();
      if (fishHearts) ctx.flyHearts(fishHearts, h.x, h.y - 40);
      showPop(null, null, newFish.map((k) => `<span class="pic fish">${fishPic(k, 64)}</span>`).join(''));
      for (const k of newFish) ctx.voice.say('v.caught.fish.' + k, { queue: true });
      ctx.sfx.heart(); ctx.showOff();
      newFish.length = 0; fishHearts = 0;
    }
    if (popMs >= 0 && !out) { popMs -= dtMs; placePop(); if (popMs < 0) pop.hidden = true; }
    if (!out) return;
    const wander = wanderOf(level(), T());
    if (swingAt >= 0) {                 // the net: up behind the head, then down in front
      swingAt += dtMs;
      const N = V.net, k = Math.min(1, swingAt / N.ms);
      net.userData.arm.rotation.x = N.from + (N.to - N.from) * k * k;
      if (k >= 1 && swingFor) landed();
      if (swingAt >= N.ms) net.scale.setScalar(Math.max(0.001, N.size * (1 - (swingAt - N.ms) / N.outMs)));
      if (swingAt >= N.ms + N.outMs) { swingAt = -1; net.visible = false; }
    }
    for (const [b, v] of views) {
      const m = v.mesh;
      if (v.popMs < V.popIn) { v.popMs += dtMs; m.scale.setScalar(Math.max(0.001, Math.min(1, v.popMs / V.popIn)) * sizeOf(b.k)); }
      if (v.move) {                      // a hop to the next perch: an arc
        const M = v.move; M.t += dtMs;
        const k = Math.min(1, M.t / M.ms);
        m.position.set(M.from.x + (M.to.x - M.from.x) * k, M.from.y + (M.to.y - M.from.y) * k + Math.sin(k * Math.PI) * V.hopH, M.from.z + (M.to.z - M.from.z) * k);
        if (k >= 1) v.move = null;
      } else {
        const sp = b.k === 'snail' ? V.bugs.snail.slide : 1;
        v.ph += dt * V.wanderSpeed * sp;
        const la = perches[b.at] && perches[b.at].prop === 'log' ? perches[b.at].a || 0 : null;   // on a log: to and fro along it, never off its sides
        let wx = wander ? Math.cos(v.ph) * wander : 0, wz = wander ? Math.sin(v.ph) * wander : 0;
        if (la !== null) { const d = Math.cos(v.ph) * wander * V.bugs.beetle.along; wx = Math.cos(la) * d; wz = -Math.sin(la) * d; }
        const hover = b.k === 'butterfly' || b.k === 'dragonfly' ? Math.sin(t * 2.2 + v.a) * 0.08 : 0;
        const G = V.bugs.grasshopper, hk = b.k === 'grasshopper' ? ((t + v.a * 0.9) % G.every) / (G.hopMs / 1000) : 1;   // a grasshopper's little hop
        m.position.set(v.base.x + wx, v.base.y + hover + (hk < 1 ? Math.sin(hk * Math.PI) * G.hop : 0), v.base.z + wz);
        v.thing.x = v.base.x + wx; v.thing.z = v.base.z + wz;
        if (wander && la !== null) m.rotation.y = la + (Math.sin(v.ph) > 0 ? -Math.PI / 2 : Math.PI / 2);   // it faces the way it walks along its log
        else if (wander && b.k !== 'butterfly' && b.k !== 'dragonfly') m.rotation.y = Math.atan2(-Math.sin(v.ph), Math.cos(v.ph)) + (b.k === 'snail' ? Math.PI / 2 : 0);   // it faces the way it wanders
      }
      if (m.userData.wings) { const f = Math.sin(t * V.bugs.butterfly.flap + v.a) * 0.75; m.userData.wings[0].rotation.y = f; m.userData.wings[1].rotation.y = -f; }
      if (m.userData.stalks) m.userData.stalks.rotation.z = Math.sin(t * 2 + v.a) * 0.15;
      if (m.userData.dwings) flick(m, t + v.a, 0.35);
    }
    for (let i = flying.length - 1; i >= 0; i--) {   // a catch: up over the cat, held, away into the sky
      const f = flying[i], m = f.mesh, w = ctx.walker;
      f.t += dtMs;
      const held = tmp.set(w.x + V.holdOut * 0.3, ctx.groundY(w.x, w.z) + V.holdY, w.z + V.holdOut);
      if (f.t < V.leapMs) { const k = ease(f.t / V.leapMs); m.position.lerpVectors(f.from, held, k); m.position.y += Math.sin(k * Math.PI) * 0.6; m.scale.setScalar(sizeOf(f.k) * (1 + (V.holdSize - 1) * k)); }
      else if (f.t < V.leapMs + V.holdMs) {
        if (!f.paid) paid(f);
        m.position.copy(held); m.rotation.y += dt * 2.5; m.position.y += Math.sin(t * 8) * 0.05;
      } else {
        const k = Math.min(1, (f.t - V.leapMs - V.holdMs) / V.flyMs);
        m.position.set(held.x + k * 4, held.y + k * 6, held.z - k * 3); m.scale.setScalar(Math.max(0.001, (1 - k) * sizeOf(f.k) * V.holdSize));
        if (k >= 1) { drop(m); flying.splice(i, 1); ctx.levelDone(); }   // a catch is a small finished thing for the World clock
      }
      if (m.userData.wings) { const fl = Math.sin(t * 22) * 0.9; m.userData.wings[0].rotation.y = fl; m.userData.wings[1].rotation.y = -fl; }
      if (m.userData.dwings) flick(m, t, 0.6);
    }
    for (let i = comebacks.length - 1; i >= 0; i--) {   // a caught bug comes back on a free perch
      const c = comebacks[i];
      if ((c.ms -= dtMs) > 0) continue;
      comebacks.splice(i, 1);
      const b = respawn(out, c.k, perches, T());
      if (b) addView(b, true);
    }
    if (popMs >= 0) { popMs -= dtMs; placePop(); if (popMs < 0) pop.hidden = true; }
  }

  return {
    placed, unload, things, active, act, icon, near, step, fishLanded, showPages, nearest,
    // ?test=1 only (game.js __village.moveBug): stand bug kind k at (x, z) on the ground's height of its perch, to prove a bug
    // beside a thing with its own action never takes its press or tap. Returns true when there was one to move.
    moveForTest(k, x, z) {
      const e = [...views.values()].find((v) => v.thing.k === k && !v.move);
      if (!e) return false;
      e.base = { x, y: e.base.y, z }; Object.assign(e.thing, { x, z }); e.mesh.position.set(x, e.base.y, z);
      return true;
    },
    get busy() { return swingAt >= 0 && swingAt < V.net.ms || flying.some((f) => f.t < V.leapMs + V.holdMs); },
    get test() {
      const r = (x) => { const b = x.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
      return {
        perches: perches.map((p) => ({ ...p })),
        out: [...views.entries()].map(([b, v]) => ({ k: b.k, at: b.at, x: v.thing.x, z: v.thing.z, y: v.mesh.position.y, moving: !!v.move, reach: v.thing.reach, id: v.thing.id, screen: ctx.toScreen(v.mesh.position.x, v.mesh.position.y, v.mesh.position.z),
          tap: ctx.toScreen(v.thing.x, ctx.groundY(v.thing.x, v.thing.z) + v.thing.q.top * 0.55, v.thing.z) })),   // where a tap counts as a tap on it (game.js tapAt)
        flying: flying.map((f) => ({ k: f.k, t: Math.round(f.t), screen: ctx.toScreen(f.mesh.position.x, f.mesh.position.y, f.mesh.position.z) })),
        comebacks: comebacks.map((c) => ({ k: c.k, ms: Math.round(c.ms) })),
        swinging: swingAt >= 0, net: net.visible, netSaid, swings, misses, catches, newFish: newFish.slice(),
        pagePop: pagePop.hidden ? null : { page: pagePop.dataset.page, text: pagePop.textContent, html: pagePop.innerHTML, ...r(pagePop) }, pagesWaiting: pageQueue.length, pagesShown,
        pop: pop.hidden ? null : { k: pop.dataset.k, html: pop.innerHTML, text: pop.textContent, ...r(pop) }, popsShown,
      };
    },
  };
}
