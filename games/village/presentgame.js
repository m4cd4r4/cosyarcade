// Pebble Isle - today's jobs' presents and pointers on screen (phase 7, slice 2; docs/village/PROJECT-PLAN.md "Phase 7").
// The rules are todaysim.js (presentsWaiting, openPresent, bigsBuilt, owns, tintOf); the spots are islands/home.js `presents`.
// game.js hands this module what it needs (makePresents(ctx)) and calls placed / unload / act / active / icon / step /
// placeCat / dressCat / dressHorse, as it does the games' and the village's.
//   - The box: a finished board leaves a wrapped box by the house door. The cat walks into it (no button, like fruit): the
//     lid pops, sparkles, a card shows the gift large with a star; the star is the child's as the box opens, saved with the gift
//     (never the World's level end, so a finishing clock never locks on it), and said after the card. A box waits until it is opened, however many days later.
//   - The gifts, drawn in code, each in its colour (TINTS of each): a bobble hat and a scarf the cat wears everywhere, a
//     windmill by the garden, a new colour for every boat's hull, a bow on the horse's head.
//   - The big present (every BIG_EVERY presents): a swing and a slide by Home Isle's garden. Action at the swing: the cat
//     sits on it and swings; at the slide: it hops up the ladder and slides down. Nothing to win; nothing can go wrong.
//   - The pointer: while a job is next (or a box waits), its picture floats over the way to it: the dock of its island on
//     Home Isle, the door or the stairs indoors, the dock home from another island, the box itself by the house. Never an
//     arrow. A bug job (phase 8) on its own island: over the nearest bug out (ctx.nearBug). A short trail of sparkles from the cat toward it on landing on an island and after standing still a while.
//     Hidden while a board, a game, a picker or a close-up is up (ctx.busy).
import * as THREE from '../../vendor/three.module.js';
import { cartoon, disposeOwned } from '../../shared/toon.js';
import { presentsWaiting, openPresent, owns, tintOf, bigsBuilt } from './todaysim.js';
import { ISLANDS, TODAY_JOBS, isGrown } from './sim.js';
import { onBox } from './taps.js';

export const PRESENT_VIS = {
  box: { size: 0.9, wrap: 0xff6b9a, ribbon: 0xffd43b, bob: 0.06, spin: 0.5, reach: 0.75, lidMs: 700, cardMs: 2600, sparkle: 10 },
  hat: { tints: [0xe03131, 0x4c6ef5, 0x2fbf71, 0x9c36b5], pom: 0xffffff, band: 0xfffbf0, r: 0.27, h: 0.46, y: 0.5, tilt: -0.18 },
  scarf: { tints: [0x4c6ef5, 0xe03131, 0xffd43b, 0x2fbf71], ring: 0.36, tube: 0.1, y: 1.02, z: 0.3, tail: 0.42 },
  windmill: { tints: [0xff8fab, 0x74c0fc, 0xffd43b, 0x8ce99a], pole: 0xfffbf0, h: 1.9, blade: 0.62, spin: 2.2 },
  boat: { tints: [0x4c6ef5, 0x2fbf71, 0x9c36b5, 0xffa94d] },     // boat-paint: every boat's hull (the first coat is coral)
  bow: { tints: [0xff5fa2, 0x4c6ef5, 0xffd43b, 0x9c36b5], at: [0, 0.5, -0.18], s: 0.3 },
  swing: { frame: 0xc98f4a, seat: 0xe03131, rope: 0xfffbf0, h: 3.3, w: 3.0, legOut: 1.2, ms: 3600, swings: 3, amp: 0.6, seatY: 0.62 },   // big enough to sit the cat in
  slide: { frame: 0x4c6ef5, chute: 0xffd43b, h: 1.9, len: 3.4, w: 1.0, upMs: 650, topMs: 250, downMs: 900, a: -Math.PI / 2 },
  pointer: { lift: 1.1, signLift: 0.5, idleMs: 5000, edge: { side: 40, top: 160, topPhone: 222, bottom: 200 }, trail: { n: 7, gap: 1.2, ms: 1700, size: 1.6 } },   // edge: off screen, it waits at the screen's edge on the way (clear of the bars and the pocket)
  pop: { ms: 600 },
};
const P = PRESENT_VIS;
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

// --------------------------------------------------------------- pictures --
// Each gift as a small picture in its colour (the reveal card): svg drawn in code, like the jobs' icons.
export function giftIcon(gift, tint = 0, size = 40) {
  const svg = (body) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
  const c = (V) => hex(V.tints[tint % V.tints.length]);
  switch (gift) {
    case 'cat-hat': return svg(`<path d="M9 31 L20 6 L31 31 Z" fill="${c(P.hat)}" stroke="#1b2a49" stroke-width="2.5" stroke-linejoin="round"/><rect x="7" y="29" width="26" height="6" rx="3" fill="#fffbf0" stroke="#1b2a49" stroke-width="2.5"/><circle cx="20" cy="6" r="4.5" fill="#fff" stroke="#1b2a49" stroke-width="2.5"/>`);
    case 'cat-scarf': return svg(`<path d="M6 14 Q20 22 34 14 L34 20 Q20 28 6 20 Z" fill="${c(P.scarf)}" stroke="#1b2a49" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 22 L22 36 L29 36 L29 21 Z" fill="${c(P.scarf)}" stroke="#1b2a49" stroke-width="2.5" stroke-linejoin="round"/>`);
    case 'garden-windmill': { const k = c(P.windmill); return svg(`<rect x="18.5" y="19" width="3" height="19" fill="#fffbf0" stroke="#1b2a49" stroke-width="2"/><path d="M20 18 L20 3 L29 12 Z M20 18 L35 18 L26 27 Z M20 18 L20 33 L11 24 Z M20 18 L5 18 L14 9 Z" fill="${k}" stroke="#1b2a49" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="18" r="2.5" fill="#fff" stroke="#1b2a49" stroke-width="2"/>`); }
    case 'boat-paint': return svg(`<path d="M4 24 L36 24 L31 33 L9 33 Z" fill="${c(P.boat)}" stroke="#1b2a49" stroke-width="2.5" stroke-linejoin="round"/><rect x="19" y="5" width="2.5" height="19" fill="#8a5a32"/><path d="M21.5 7 L32 21 L21.5 21 Z" fill="#fff" stroke="#1b2a49" stroke-width="2" stroke-linejoin="round"/>`);
    case 'horse-bow': { const k = c(P.bow); return svg(`<path d="M20 20 L6 10 L6 30 Z M20 20 L34 10 L34 30 Z" fill="${k}" stroke="#1b2a49" stroke-width="2.5" stroke-linejoin="round"/><circle cx="20" cy="20" r="4.5" fill="${k}" stroke="#1b2a49" stroke-width="2.5"/>`); }
    default: return '🎁';
  }
}
export const BOX_ICON = '🎁';
// The action button's pictures at the playground (svg, like the other drawn icons).
const SWING_ICON = `<svg viewBox="0 0 40 40" width="52" height="52" aria-hidden="true"><path d="M5 37 L12 5 L28 5 L35 37" fill="none" stroke="#c98f4a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 5 L13 27 M24 5 L27 27" stroke="#1b2a49" stroke-width="2"/><rect x="10" y="26" width="20" height="5" rx="2" fill="#e03131" stroke="#1b2a49" stroke-width="2"/></svg>`;
export const SLIDE_ICON = `<svg viewBox="0 0 40 40" width="52" height="52" aria-hidden="true"><path d="M8 37 L8 9 M15 37 L15 9 M8 16 L15 16 M8 24 L15 24 M8 32 L15 32" stroke="#4c6ef5" stroke-width="3" stroke-linecap="round"/><path d="M15 10 Q24 12 28 26 Q31 34 37 35 L37 38 Q28 38 25 28 Q21 16 15 15 Z" fill="#ffd43b" stroke="#1b2a49" stroke-width="2" stroke-linejoin="round"/></svg>`;

// ----------------------------------------------------------------- models --
function buildBox() {
  const B = P.box, g = new THREE.Group(), s = B.size;
  const base = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s), mat(B.wrap)); base.position.y = s * 0.4; g.add(base);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 0.81, s * 0.2), mat(B.ribbon)); r1.position.y = s * 0.4; g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.2, s * 0.81, s * 1.02), mat(B.ribbon)); r2.position.y = s * 0.4; g.add(r2);
  const lid = new THREE.Group(); lid.position.y = s * 0.8; g.add(lid);
  const top = new THREE.Mesh(new THREE.BoxGeometry(s * 1.1, s * 0.22, s * 1.1), mat(B.wrap)); top.position.y = s * 0.11; lid.add(top);
  const l1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.12, s * 0.23, s * 0.2), mat(B.ribbon)); l1.position.y = s * 0.11; lid.add(l1);
  const l2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.2, s * 0.23, s * 1.12), mat(B.ribbon)); l2.position.y = s * 0.11; lid.add(l2);
  for (const side of [-1, 1]) {                                   // the bow on top: two loops and a knot
    const loop = new THREE.Mesh(new THREE.TorusGeometry(s * 0.16, s * 0.06, 6, 12), mat(B.ribbon));
    loop.position.set(side * s * 0.15, s * 0.36, 0); loop.rotation.set(0, Math.PI / 2, side * 0.5); lid.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(s * 0.09, 10, 8), mat(B.ribbon)); knot.position.y = s * 0.27; lid.add(knot);
  cartoon(g);
  g.userData.lid = lid;
  return g;
}
function buildHat(tint) {
  const H = P.hat, g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(H.r, H.h, 16), mat(H.tints[tint % H.tints.length])); cone.position.y = H.h / 2; g.add(cone);
  const band = new THREE.Mesh(new THREE.TorusGeometry(H.r * 0.98, 0.06, 8, 18), mat(H.band)); band.rotation.x = Math.PI / 2; band.position.y = 0.04; g.add(band);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(H.pom)); pom.position.y = H.h + 0.04; g.add(pom);
  g.position.y = H.y; g.rotation.z = H.tilt;
  return cartoon(g);
}
function buildScarf(tint) {
  const S = P.scarf, g = new THREE.Group(), c = S.tints[tint % S.tints.length];
  const ring = new THREE.Mesh(new THREE.TorusGeometry(S.ring, S.tube, 8, 20), mat(c)); ring.rotation.x = Math.PI / 2; g.add(ring);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, S.tail, 0.07), mat(c)); tail.position.set(0.2, -S.tail / 2 + 0.02, S.ring - 0.02); tail.rotation.z = 0.2; g.add(tail);
  g.position.set(0, S.y, S.z);
  return cartoon(g);
}
function buildBow(tint) {
  const B = P.bow, g = new THREE.Group(), c = B.tints[tint % B.tints.length];
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 4), mat(c));
    wing.rotation.z = side * Math.PI / 2; wing.position.x = side * 0.42; wing.scale.set(1, 1, 0.5); g.add(wing);
  }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(c)));
  g.position.set(...B.at); g.scale.setScalar(B.s);
  return cartoon(g);
}
function buildWindmill(tint) {
  const W = P.windmill, g = new THREE.Group(), c = W.tints[tint % W.tints.length];
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, W.h, 8), mat(W.pole)); pole.position.y = W.h / 2; g.add(pole);
  const hub = new THREE.Group(); hub.position.set(0, W.h, 0.08); g.add(hub);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, W.blade); s.lineTo(W.blade * 0.6, W.blade * 0.45); s.closePath();
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), mat(c));
    blade.material.side = THREE.DoubleSide; blade.rotation.z = (i * Math.PI) / 2; hub.add(blade);
  }
  hub.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0xffffff)));
  cartoon(g);
  g.userData.hub = hub;
  return g;
}
// The swing: an A-frame each end, a bar along z, a seat on two ropes from a pivot under the bar; it swings along x.
function buildSwing() {
  const S = P.swing, g = new THREE.Group();
  const leg = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, Math.hypot(S.h, S.legOut), 8), mat(S.frame)); m.position.set(x / 2, S.h / 2, z); m.rotation.z = Math.atan2(x, S.h); return m; };   // the top leans in to the bar
  for (const z of [-S.w / 2, S.w / 2]) { g.add(leg(S.legOut, z), leg(-S.legOut, z)); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, S.w + 0.3, 8), mat(S.frame)); bar.rotation.x = Math.PI / 2; bar.position.y = S.h; g.add(bar);
  const pivot = new THREE.Group(); pivot.position.y = S.h; g.add(pivot);
  const len = S.h - S.seatY;
  for (const z of [-0.4, 0.4]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 6), mat(S.rope)); rope.position.set(0, -len / 2, z); pivot.add(rope); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 1.0), mat(S.seat)); seat.position.y = -len; pivot.add(seat);
  cartoon(g);
  g.userData.pivot = pivot;
  return g;
}
// The slide (in its own frame: the ladder at -z, the chute down to +z): a platform on four posts, a ladder, a yellow chute.
function buildSlide() {
  const S = P.slide, g = new THREE.Group(), top = -0.9;
  for (const x of [-S.w / 2, S.w / 2]) for (const z of [top - 0.35, top + 0.35]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, S.h, 8), mat(S.frame)); m.position.set(x, S.h / 2, z); g.add(m); }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(S.w + 0.14, 0.12, 0.84), mat(S.frame)); deck.position.set(0, S.h, top); g.add(deck);
  for (let i = 1; i <= 4; i++) { const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, S.w, 6), mat(S.frame)); rung.rotation.z = Math.PI / 2; rung.position.set(0, (S.h * i) / 5, top - 0.42); g.add(rung); }
  const run = S.len, drop = S.h - 0.15, ang = Math.atan2(drop, run);
  const chute = new THREE.Group(); chute.position.set(0, S.h, top + 0.4); chute.rotation.x = ang; g.add(chute);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(S.w * 0.8, 0.08, Math.hypot(run, drop)), mat(S.chute)); bed.position.set(0, 0, Math.hypot(run, drop) / 2); chute.add(bed);
  for (const x of [-S.w * 0.42, S.w * 0.42]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, Math.hypot(run, drop)), mat(S.chute)); rail.position.set(x, 0.1, Math.hypot(run, drop) / 2); chute.add(rail); }
  cartoon(g);
  g.userData.path = { ladder: new THREE.Vector3(0, 0, top - 0.75), top: new THREE.Vector3(0, S.h + 0.06, top), down: new THREE.Vector3(0, 0.15, top + 0.4 + run), off: new THREE.Vector3(0, 0, top + 0.4 + run + 0.7) };
  return g;
}

// ----------------------------------------------------------------- module --
// The next hop toward a scene from the one in view: the prop the pointer floats over ('_' = every other scene).
const ROUTE = {
  home: { stable: 'dock', village: 'dock-village', games: 'dock-games', reef: 'dock-reef', house: 'door', upstairs: 'door' },
  house: { upstairs: 'stairs', _: 'exit' },
  upstairs: { _: 'down' }, cafe: { _: 'exit' }, whale: { _: 'exit' }, press: { _: 'exit' },
  stable: { press: 'press-door', _: 'dock' }, village: { cafe: 'cafe-door', _: 'dock' }, games: { _: 'dock' }, reef: { _: 'dock' },
};
export const routeOf = (here, to) => (here === to ? null : (ROUTE[here] && (ROUTE[here][to] || ROUTE[here]._)) || null);

export function makePresents(ctx) {
  const S = () => ctx.state, T = () => ctx.T(), here = () => ctx.isl?.id, onHome = () => here() === 'home';
  const spots = ISLANDS.home.presents;
  let box = null, opening = null, card = null, cardMs = 0, windmill = null, play = null, use = null, worn = {}, bowOn = null;
  const things = [];
  const burst = ctx.sparkleGroup(P.box.sparkle); burst.visible = false; ctx.scene.add(burst);
  let burstMs = -1;
  // the pointer: a picture bubble on the screen over the way to the next job; the trail: sparkles on the ground
  const ptr = document.createElement('div'); ptr.className = 'today-pointer'; ptr.hidden = true; ptr.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ptr);
  const trail = ctx.sparkleGroup(P.pointer.trail.n); trail.visible = false; ctx.scene.add(trail);
  const also = [];                      // the same picture over the other places it could be done (the story's wool: storygame.js goal `points`); never at the screen's edge
  let trailMs = -1, stillMs = 0, trailDone = false, ptrKey = '', ptrPos = '', ptrAt = null, trails = 0;
  const reveal = document.createElement('div'); reveal.className = 'today-reveal'; reveal.hidden = true; reveal.setAttribute('aria-hidden', 'true');
  document.body.appendChild(reveal);

  // ---- the wearables: the cat's hat and scarf (everywhere), the horse's bow
  function dressCat() {
    const cat = ctx.catBody, head = cat && cat.userData.head;
    if (!head) return;
    for (const k of ['hat', 'scarf']) if (worn[k]) { worn[k].parent.remove(worn[k]); disposeOwned(worn[k]); worn[k] = null; }
    if (owns(S(), 'cat-hat') && !ctx.hatOn?.()) { worn.hat = buildHat(tintOf(S(), 'cat-hat')); head.add(worn.hat); }
    if (owns(S(), 'cat-scarf')) { worn.scarf = buildScarf(tintOf(S(), 'cat-scarf')); head.parent.add(worn.scarf); }
  }
  function dressHorse(mesh) {
    if (bowOn) { bowOn.parent && bowOn.parent.remove(bowOn); disposeOwned(bowOn); bowOn = null; }
    const head = mesh && mesh.userData.head;
    if (!head || !owns(S(), 'horse-bow')) return;
    bowOn = buildBow(tintOf(S(), 'horse-bow')); head.add(bowOn);
  }
  // every boat's hull in the boat-paint colour (the docks are props: rebuilt with the island)
  function paintBoats() {
    if (!owns(S(), 'boat-paint')) return;
    const c = P.boat.tints[tintOf(S(), 'boat-paint') % P.boat.tints.length];
    for (const q of ctx.props()) {
      const hull = q.p.kind === 'dock' && q.owned && q.owned.userData.boat && q.owned.userData.boat.userData.hull;
      if (hull) { if (!hull.userData.ownMat) { hull.material = hull.material.clone(); hull.userData.ownMat = true; } hull.material.color.setHex(c); }
    }
  }

  // ---- the island's own: the box, the windmill, the playground
  const add = (obj, x, z, a = 0) => { obj.position.set(x, ctx.groundY(x, z), z); obj.rotation.y = a; ctx.isl.group.add(obj); return obj; };
  const drop = (obj) => { if (obj) { obj.parent && obj.parent.remove(obj); disposeOwned(obj); } return null; };
  function syncBox(pop = false) {
    const want = onHome() && presentsWaiting(S()) > 0 && !opening;
    if (want && !box) { box = add(buildBox(), spots.box.x, spots.box.z); box.userData.popMs = pop ? 0 : P.pop.ms; }
    if (!want && box && !opening) box = drop(box);
  }
  function syncWindmill() {
    const want = onHome() && owns(S(), 'garden-windmill'), tint = tintOf(S(), 'garden-windmill');
    if (windmill && (!want || windmill.userData.tint !== tint)) windmill = drop(windmill);
    if (want && !windmill) { windmill = add(buildWindmill(tint), spots.windmill.x, spots.windmill.z, -0.5); windmill.userData.tint = tint; }
  }
  function syncPlay(pop = false) {
    const want = onHome() && bigsBuilt(S(), T()).includes('playground');
    if (!want) { if (play) { play.swing = drop(play.swing); play.slide = drop(play.slide); for (const t of play.things) { const i = ctx.isl.things.indexOf(t); if (i >= 0) ctx.isl.things.splice(i, 1); } play = null; } return; }
    if (play) return;
    const sw = spots.swing, sl = spots.slide;
    play = { swing: add(buildSwing(), sw.x, sw.z), slide: add(buildSlide(), sl.x, sl.z, P.slide.a), things: [], popMs: pop ? 0 : P.pop.ms };
    for (const p of [sw, sl]) {
      const obj = p.act === 'swing' ? play.swing : play.slide;
      const t = { id: p.id, act: p.act, x: p.x, z: p.z, r: p.r, solid: true, also: [], q: { p, top: p.top, pivot: obj } };
      play.things.push(t); ctx.isl.things.push(t);
    }
    if (pop) for (const o of [play.swing, play.slide]) o.scale.setScalar(0.001);
  }
  function placed() {
    unload();
    syncBox(); syncWindmill(); syncPlay(); paintBoats();
    trailDone = false; stillMs = P.pointer.idleMs;            // landing on an island: a trail toward the next job
  }
  function unload() {
    box = drop(box); windmill = drop(windmill);
    if (play) { drop(play.swing); drop(play.slide); play = null; }
    opening = null; use = null; trailMs = -1; trail.visible = false; burst.visible = false; burstMs = -1;
    ptr.hidden = true; ptrKey = ''; for (const a of also) { a.el.hidden = true; a.at = null; }
  }
  // the swing and slide are solids from the moment the save has them (the walker is made before they are drawn)
  const solids = () => (onHome() && bigsBuilt(S(), T()).includes('playground') ? [spots.swing, spots.slide] : []);

  // ---- opening the box (the cat walks into it)
  function open() {
    const r = openPresent(S(), T());
    if (!r) return;
    ctx.persist();
    ctx.addStars(r.stars);                                   // the star is the child's now, with the gift (a reload during the card loses neither)
    opening = { t: 0, r, shown: false };
    ctx.sfx.fanfare();
    burst.position.set(box.position.x, box.position.y + P.box.size, box.position.z); burst.visible = true; burstMs = 0;
  }
  function showCard(r) {
    const gift = (g) => `<span class="gift">${giftIcon(g.gift, g.tint, r.extra ? 110 : 140)}</span>`;   // a big box: both gifts, a little smaller
    reveal.innerHTML = gift(r) + (r.extra ? gift(r.extra) : '') + '<span class="star">⭐</span>'.repeat(r.stars);
    reveal.classList.toggle('two', !!r.extra);
    reveal.hidden = false; reveal.classList.remove('in'); void reveal.offsetWidth; reveal.classList.add('in');
    card = r; cardMs = P.box.cardMs;
  }
  function cardDone() {
    const r = card; card = null; reveal.hidden = true;
    ctx.sayStars(r.stars);                                   // the star (given at the opening, never through levelDone) is said after the reveal
    for (const g of [r, r.extra].filter(Boolean)) {          // each gift shows at once where it lives
      if (g.gift === 'cat-hat' || g.gift === 'cat-scarf') { dressCat(); ctx.showOff(); }
      if (g.gift === 'horse-bow') ctx.redressHorse();
      if (g.gift === 'boat-paint') paintBoats();
      if (g.gift === 'garden-windmill') syncWindmill();
    }
    if (r.big) { syncPlay(true); ctx.resolid(); ctx.voice.say('v.today.big'); ctx.sfx.fanfare(); }
    ctx.board();                                             // the button and the board show the box gone (and the five boxes)
    syncBox(true);                                           // another box still waiting (boards left unopened on other days) comes now
  }

  // ---- the playground
  function act(t) {
    if (t.act !== 'swing' && t.act !== 'slide') return false;
    ctx.halt(); ctx.unlock();
    use = { kind: t.act, t: 0, at: { x: ctx.walker.x, z: ctx.walker.z } };
    ctx.sfx.pop();
    return true;
  }
  const active = () => !use;
  const icon = (t) => (t.act === 'swing' ? SWING_ICON : t.act === 'slide' ? SLIDE_ICON : '');
  const tmpV = new THREE.Vector3();
  // While on the swing or the slide, the cat is placed here (after the walker); at the end it stands clear, in front.
  function placeCat(dtMs) {
    if (!use) return;
    use.t += dtMs;
    const cat = ctx.cat;
    if (use.kind === 'swing') {
      const W = P.swing, k = Math.min(1, use.t / W.ms), pivot = play.swing.userData.pivot;
      const ang = Math.sin(k * W.swings * Math.PI * 2) * W.amp * Math.sin(k * Math.PI);   // up from still, three swings, back to still
      pivot.rotation.z = ang;
      tmpV.set(0, -(W.h - W.seatY) + 0.05, 0).applyEuler(pivot.rotation); tmpV.y += W.h;
      play.swing.localToWorld(tmpV);
      cat.position.copy(tmpV); cat.rotation.y = Math.PI / 2;            // side on to the camera, facing the way it swings
      if (k >= 1) { pivot.rotation.z = 0; finishUse(spots.swing.x - 2.4, spots.swing.z); }
      return;
    }
    const L = P.slide, path = play.slide.userData.path, s = play.slide, ms = use.t;
    const w = (v) => s.localToWorld(tmpV.copy(v));
    if (ms < L.upMs) {                                       // hop up the ladder
      const a = w(path.ladder).clone(), b = w(path.top).clone(), k = ms / L.upMs;
      cat.position.lerpVectors(a, b, k); cat.position.y += Math.sin(k * Math.PI) * 0.4; cat.rotation.y = L.a;
    } else if (ms < L.upMs + L.topMs) { cat.position.copy(w(path.top)); cat.rotation.y = L.a; }
    else if (ms < L.upMs + L.topMs + L.downMs) {             // whee: down the chute, faster at the bottom
      const k = (ms - L.upMs - L.topMs) / L.downMs, e = k * k, a = w(path.top).clone(), b = w(path.down).clone();
      cat.position.lerpVectors(a, b, e); cat.rotation.y = L.a;
      if (!use.whee) { use.whee = true; ctx.sfx.leap(); }
    } else { const off = w(path.off); finishUse(off.x, off.z); }
  }
  function finishUse(x, z) {
    const p = ctx.settle(x, z);
    ctx.walker.x = p.x; ctx.walker.z = p.z; ctx.walker.target = null;
    use = null; ctx.sfx.heart();
  }

  // ---- the pointer and the trail
  function nextGoal() {
    const told = ctx.story?.(); if (told) return told;           // a chapter under way: one thing at a time (storygame.js goal)
    const Y = S().today, j = Y.jobs.find((x) => !x.done);
    if (j) return { k: j.k, at: TODAY_JOBS[j.k].at, pic: ctx.pic(j.k) };
    if (presentsWaiting(S()) > 0) return { k: 'present', at: 'home', pic: BOX_ICON };
    return null;
  }
  // A first hint. Until the child has finished a board, a garden job also points at its own thing on Home Isle: an empty square to
  // plant, a dry one to water, a grown one to pick, fruit on the ground, else a full tree. It stays on one until that one is done.
  let hint = null;
  function hintPoint(g) {
    if (S().today.boards > 0 || !onHome()) return (hint = null);
    const s = S(), sq = (id) => s.garden[id], things = ctx.isl.things || [], w = ctx.walker;
    const of = (ok) => things.filter(ok).map((t) => ({ key: t.id, id: t.id, x: t.x, z: t.z, up: t.q.cropTop || t.q.top || 1 }));
    const squares = (ok) => of((t) => t.act === 'plant' && ok(sq(t.id)));
    let all = [];
    if (g.k === 'plant') all = squares((q) => q === 'empty');
    else if (g.k === 'water') all = squares((q) => q && q !== 'empty' && !q.watered && !isGrown(q));
    else if (g.k === 'crop') all = squares(isGrown);
    else if (g.k === 'fruit') { all = s.ground.map((f) => ({ key: f, id: 'fruit', x: f.x, z: f.z, up: 0.6 })); if (!all.length) all = of((t) => t.act === 'shake' && s.trees[t.id] === 'full'); }
    const far = (p) => Math.hypot(p.x - w.x, p.z - w.z);
    const at = all.find((p) => p.key === hint) || all.sort((a, b) => far(a) - far(b))[0];
    hint = at ? at.key : null;
    return at ? { id: at.id, g, x: at.x, z: at.z, y: ctx.groundY(at.x, at.z) + at.up + P.pointer.lift } : null;
  }
  // Where the pointer goes now: { x, y, z, id } or null (already where the job is, or nothing to do).
  function goalPoint() {
    const g = nextGoal();
    if (!g) return null;
    if (g.points && g.points.length) return { ...g.points[0], g };
    if (g.k === 'present' && onHome()) return box ? { id: 'present', g, x: box.position.x, z: box.position.z, y: box.position.y + P.box.size + P.pointer.lift } : null;
    if (g.k.startsWith('bug-') && here() === g.at) {           // catch a bug, on its island: over the nearest bug out (bookgame.js)
      const b = ctx.nearBug();
      return b ? { id: b.id, g, x: b.x, z: b.z, y: ctx.groundY(b.x, b.z) + b.top + P.pointer.lift } : null;
    }
    const id = routeOf(here(), g.at);
    if (!id) return hintPoint(g);
    const t = (ctx.isl.things || []).find((x) => x.id === id);
    if (!t) return null;
    const disc = t.q.owned && t.q.owned.userData.signDisc;
    if (disc) { disc.getWorldPosition(tmpV); return { id, g, x: tmpV.x, z: tmpV.z, y: tmpV.y + P.pointer.signLift + 0.75 }; }   // over the dock's sign (its picture says where it goes)
    return { id, g, x: t.x, z: t.z, y: ctx.groundY(t.x, t.z) + (t.q.top || 2) + P.pointer.lift };
  }
  function stepPointer(dtMs, t) {
    const busy = ctx.busy() || !!use || !!opening || !!card;
    const at = busy ? null : goalPoint();
    ptrAt = at;
    stepAlso(at ? (at.g.points || []).slice(1) : [], at, t);
    if (!at) { if (!ptr.hidden) ptr.hidden = true; ptrKey = ''; ptrPos = ''; return; }
    const key = at.id + '|' + at.g.k;
    if (key !== ptrKey) { ptrKey = key; ptr.innerHTML = `<span class="pic">${at.g.pic}</span>`; ptr.dataset.k = at.g.k; ptr.dataset.to = at.id; }
    const s = ctx.toScreen(at.x, at.y + Math.sin(t * 3) * 0.12, at.z), E = P.pointer.edge, W = window.innerWidth, H = window.innerHeight;
    if (s.z > 1) { s.x = W / 2 + Math.sign(at.x - ctx.walker.x) * W * 0.15; s.y = H * 2; }   // behind the camera (a dock on the near beach): its way is down the screen
    const x = Math.round(Math.min(W - E.side, Math.max(E.side, s.x))), y = Math.round(Math.min(H - E.bottom, Math.max(topEdge(), s.y)));
    const edge = x !== Math.round(s.x) || y !== Math.round(s.y), pos = x + ',' + y + (edge ? 'e' : '');
    if (ptr.hidden) ptr.hidden = false;
    if (pos !== ptrPos) {                                      // the DOM is written only when the pointer moves a whole pixel
      ptrPos = pos;
      ptr.classList.toggle('edge', edge);                     // off screen: at the edge on the way to it
      ptr.style.left = x + 'px'; ptr.style.top = y + 'px';
    }
    // the trail: on landing, and after standing still a while, once each time
    const w = ctx.walker, moving = w.speed > 0.05;
    if (moving) { stillMs = 0; trailDone = false; } else stillMs += dtMs;
    if (!trailDone && stillMs >= P.pointer.idleMs && trailMs < 0) startTrail(at);
  }
  const topEdge = () => (window.innerWidth <= 480 ? P.pointer.edge.topPhone : P.pointer.edge.top);   // on a phone the bar at the top is two rows
  function stepAlso(points, at, t) {
    while (also.length < points.length) { const el = ptr.cloneNode(false); el.classList.remove('edge'); el.removeAttribute('data-to'); el.hidden = true; ptr.after(el); also.push({ el, at: null, pic: '' }); }
    also.forEach((a, i) => {
      const p = points[i], s = p && ctx.toScreen(p.x, p.y + Math.sin(t * 3) * 0.12, p.z), side = P.pointer.edge.side;
      a.at = p && s.z < 1 && s.x > side && s.x < window.innerWidth - side && s.y > topEdge() && s.y < window.innerHeight ? p : null;
      a.el.hidden = !a.at; if (!a.at) return;
      if (a.pic !== at.g.pic) { a.pic = at.g.pic; a.el.innerHTML = `<span class="pic">${a.pic}</span>`; }
      a.el.style.left = Math.round(s.x) + 'px'; a.el.style.top = Math.round(s.y) + 'px';
    });
  }
  function startTrail(at) {
    trailDone = true; trailMs = 0; trails++;
    const w = ctx.walker, dx = at.x - w.x, dz = at.z - w.z, d = Math.hypot(dx, dz) || 1, N = P.pointer.trail;
    trail.children.forEach((m, i) => {
      const k = Math.min(d - 0.8, (i + 1) * N.gap) / d;
      const x = w.x + dx * k, z = w.z + dz * k;
      m.position.set(x, ctx.groundY(x, z) + 0.35, z); m.scale.setScalar(0.001); m.userData.at = i;
    });
    trail.visible = true;
  }
  function stepTrail(dtMs) {
    if (trailMs < 0) return;
    trailMs += dtMs;
    const N = P.pointer.trail, each = N.ms / (N.n + 2);
    for (const m of trail.children) {
      const k = (trailMs - m.userData.at * each * 0.6) / (each * 3);
      m.scale.setScalar(k <= 0 || k >= 1 ? 0.001 : Math.sin(k * Math.PI) * N.size);
      m.rotation.y += dtMs * 0.004;
    }
    if (trailMs >= N.ms) { trailMs = -1; trail.visible = false; }
  }

  function step(dt, dtMs, t) {
    if (box) {
      if (box.userData.popMs < P.pop.ms) { box.userData.popMs += dtMs; box.scale.setScalar(Math.min(1, 0.001 + box.userData.popMs / P.pop.ms)); }
      if (!opening) {
        box.position.y = ctx.groundY(box.position.x, box.position.z) + Math.abs(Math.sin(t * 2.4)) * P.box.bob;
        box.rotation.y += dt * P.box.spin;
        const w = ctx.walker;
        if (!ctx.busy() && !use && Math.hypot(w.x - box.position.x, w.z - box.position.z) <= spots.box.r + P.box.reach) open();
      }
    }
    if (opening) {
      opening.t += dtMs;
      const k = Math.min(1, opening.t / P.box.lidMs), lid = box && box.userData.lid;
      if (lid) { lid.position.y = P.box.size * 0.8 + k * 1.2; lid.rotation.z = k * 1.2; }
      if (box) box.scale.setScalar(Math.max(0.001, 1 - Math.max(0, k - 0.6) * 2.5));
      if (k >= 1 && !opening.shown) { opening.shown = true; box = drop(box); showCard(opening.r); opening = null; }
    }
    if (card) { cardMs -= dtMs; if (cardMs <= 0) cardDone(); }
    if (burstMs >= 0) {
      burstMs += dtMs;
      const k = burstMs / 900;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2 + k * 2; m.position.set(Math.cos(a) * (0.4 + k * 1.4), 0.3 + k * 1.3, Math.sin(a) * (0.4 + k * 1.4)); m.scale.setScalar(1.6 * (1 - k)); });
      if (k >= 1) { burstMs = -1; burst.visible = false; }
    }
    if (windmill) windmill.userData.hub.rotation.z -= dt * P.windmill.spin;
    if (play && play.popMs < P.pop.ms) { play.popMs += dtMs; const s = Math.min(1, 0.001 + play.popMs / P.pop.ms); play.swing.scale.setScalar(s); play.slide.scale.setScalar(s); }
    stepPointer(dtMs, t);
    stepTrail(dtMs);
  }
  // A tap on the reveal card closes it early (the star still comes).
  reveal.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (card) cardMs = 0; });

  return {
    placed, unload, solids, act, active, icon, step, placeCat, dressCat, dressHorse, syncBox: () => syncBox(true),
    tapped: (x, y) => (onBox(ptr, x, y) ? ptrAt : also.find((a) => onBox(a.el, x, y))?.at || null),     // a finger on the pointer: where it points, { id, x, z } (taps.js)
    get busy() { return !!use; },
    get showing() { return !!(opening || card); },           // a box opening, or its card up: the row of corals waits (reefgame.js)
    get boxAt() { return onHome() && box && !opening ? { x: box.position.x, y: box.position.y + P.box.size / 2, z: box.position.z } : null; },
    get test() {
      const r = (x) => { const b = x.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
      return {
        box: !!box, boxAt: { ...spots.box }, opening: !!opening, card: card ? { gift: card.gift, tint: card.tint } : null,
        worn: { hat: !!worn.hat, scarf: !!worn.scarf, bow: !!bowOn, windmill: !!windmill, boat: owns(S(), 'boat-paint') ? tintOf(S(), 'boat-paint') : null },
        hatColour: worn.hat ? worn.hat.children[0].material.color.getHex() : null,
        play: !!play, using: use ? use.kind : null, swingAt: { ...spots.swing }, slideAt: { ...spots.slide },
        catY: ctx.cat.position.y,
        pointer: ptr.hidden ? null : { k: ptr.dataset.k, to: ptr.dataset.to, edge: ptr.classList.contains('edge'), ...r(ptr) }, pointerAt: ptrAt ? { id: ptrAt.id, x: ptrAt.x, z: ptrAt.z } : null,
        also: also.filter((a) => a.at).map((a) => ({ to: a.at.id, ...r(a.el) })), trail: trailMs >= 0, trails,
        boats: ctx.props().filter((q) => q.p.kind === 'dock' && q.owned && q.owned.userData.boat).map((q) => q.owned.userData.boat.userData.hull.material.color.getHex()),
        bowColour: bowOn ? bowOn.children[0].material.color.getHex() : null,
      };
    },
  };
}
