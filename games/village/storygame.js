// Pebble Isle - the story on screen (docs/village/STORY-PLAN.md). The rules are storysim.js, the chapter story/ch3.js, the Queen and her
// hats makers.js, the places islands/home.js and islands/village.js `story`. ?story=0 leaves it out. game.js calls it as it
// does the visitor's module (visitgame.js).
//   The letterbox on Home Isle: its flag is up while a letter waits; Action opens it. It waits for ever. With no letter it rattles.
//   The small bed and its bubbles, off the shore once she has given it: Action makes them surge. Nothing to win.
//   The Queen of Feltland: on Critter Village's rug, then by the dock, then in the boat with the cat, then at Home Isle (which is felt).
//   When she walks somewhere she goes ahead and waits for the cat, so she is never out of sight. A bubble over her shows what she would
//   like as pictures, the way the neighbours' do.
//   A press changes the save at once; what follows is a short show (play: steps in order) with the camera on it. Any press ends a show.
//   The words are steps of a show too (talk): the show waits for the child to read them, however long. A press during a show jumps to its
//   next words, never past them. The lines are the chapter's (story/ch3.js), the panel and the voice speechui.js.
import * as THREE from '../../vendor/three.module.js';
import { cartoon, disposeOwned } from '../../shared/toon.js';
import { wearOn, wearOff } from '../../shared/wear.js';
import { buildQueen, puffQueen, animateQueen, wearHat, buildFeltHat, buildBucket, buildCake, buildTuft, warmQueen } from './makers.js';
import { linesFor, readingLevel, letterDue, openLetter, doJob, jobIs, jobsNow, beatNow, isPast, makerAt, puff } from './storysim.js';
import { TUNING } from './sim.js';
import { onBox } from './taps.js';
import { dishLook } from './cafesim.js';
import { buildBowl } from './cafeprops.js';
import { makePicker } from './picker.js';
import { crown } from './visitgame.js';
import { makeSpeech, makeTeller } from './speechui.js';

// A ball of her own wool, cream like she is (the emoji's is blue).
const WOOL = '<svg viewBox="0 0 40 40" width="1em" height="1em" style="display:block" aria-hidden="true"><path d="M27 31c4 3 7 3 10 1" fill="none" stroke="#b98d5e" stroke-width="2.4" stroke-linecap="round"/><circle cx="19" cy="20" r="14.5" fill="#fff3dc" stroke="#b98d5e" stroke-width="2.4"/><path d="M8 13c8-1 17 5 20 17M13 8c8 1 16 8 18 16M6 20c6 0 13 5 15 13M21 7c-7 4-12 12-13 20M28 10c-8 4-14 13-14 23" fill="none" stroke="#d9b483" stroke-width="2" stroke-linecap="round"/></svg>';
const picture = (el, pic) => { if (pic[0] === '<') el.innerHTML = pic; else el.textContent = pic; };

export const STORY_PLAY = {
  r: 0.95, top: 2.5, reach: TUNING.REACH + 0.95, faceNear: 9, turnRate: 5,   // reach: from her wool, not from the middle of her
  walk: { speed: 8, wait: 8, stride: 1.5 },                    // she goes ahead at this speed and waits when the cat is further off than this
  icons: { letter: '✉️', tuft: WOOL, dish: '🥣', party: '🎉', boat: '⛵', gift: '🎁', hello: '👋', empty: '📪', bubbles: '🫧', queen: '👑', on: '➡️' },
  hats: { quokka: { hex: '#e2738f', r: 0.36 }, teapot: { hex: '#46a39c', r: 1.2, y: 3.42 }, stall: { hex: '#f2b134', r: 0.95 } },   // r: how wide a head each is for
  catHat: { hex: '#fff3dc', r: 0.62, at: [0, 0.36, 0], lean: 0.1, huge: 2.7, side: 2.3, from: 8 },   // huge: how many times too big she makes it; side: where the cat stands beside her for it, trotting in from `from`
  arc: 5, eatMs: 1300, bubbleUp: 0.7, hud: 84, hudPhone: 152, edge: 10,
  sea: 0.3, bed: { big: 1, small: 0.42 }, bubbles: 11, bubbleReach: 6, surge: { ms: 1500, size: 1, rise: 1.1, bob: 0.3 },   // bubbleReach: the shore stops the cat about 5 short; surge: how much bigger, higher and livelier after a press
  rattle: { ms: 700, turn: 0.13, flag: 0.5 },                   // an empty letterbox: how far it rocks, and how far up its flag gets
  near: { gift: 0.72, sea: 0.62, shift: 3.4, phone: 720, talk: 0.32, grow: 0.5, hat: 0.55 },      // the gift is seen from this near (a share of the way the camera stands off), moved this far so it is clear of the words: they are at the bottom, or on a screen this narrow at the top (style.css .speech)
  wool: 0.5, crown: 0.5, letterUp: 2.7,                                        // the pointer's tail, over a hat and over her head
  warmMs: 260,                                                  // one part of her is made this often before she is needed, so no frame waits for all of her
};
const P = STORY_PLAY, TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), spring = (k) => 1 - Math.cos(k * Math.PI * 2.5) * (1 - k) ** 2;
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const div = (cls) => { const el = document.createElement('div'); el.className = cls; return el; };

// The letterbox: a post, a box with a round top, a flag that stands up while a letter waits, and the letter with its seal looking out.
export function buildLetterbox() {
  const g = new THREE.Group(), add = (geo, c, x, y, z, to = g) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); to.add(m); return m; };
  add(new THREE.CylinderGeometry(0.1, 0.13, 1.15, 14), 0xc98f5c, 0, 0.57, 0);
  add(new THREE.BoxGeometry(0.86, 0.42, 1.1), 0xe2574c, 0, 1.36, 0);
  const lid = add(new THREE.CylinderGeometry(0.43, 0.43, 1.1, 24, 1, false, -Math.PI / 2, Math.PI), 0xe2574c, 0, 1.57, 0); lid.rotation.x = Math.PI / 2; lid.rotation.y = Math.PI; lid.rotation.z = 0;
  add(new THREE.BoxGeometry(0.6, 0.36, 0.05), 0x5a2a35, 0, 1.45, 0.545);
  const flag = new THREE.Group(); flag.position.set(0.47, 1.42, 0.1); g.add(flag);
  add(new THREE.BoxGeometry(0.05, 0.7, 0.09), 0xfff3dc, 0, 0.3, 0, flag); add(new THREE.BoxGeometry(0.06, 0.24, 0.36), 0xffc93c, 0, 0.55, 0.15, flag);
  const letter = new THREE.Group(); letter.position.set(0, 1.47, 0.6); g.add(letter);
  add(new THREE.BoxGeometry(0.66, 0.44, 0.05), 0xfff8ec, 0, 0, 0, letter);
  const seal = add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 20), 0xc8506d, 0, -0.02, 0.045, letter); seal.rotation.x = Math.PI / 2;
  cartoon(g); g.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  g.userData = { flag, letter };
  return g;
}
// Her gift: a woolly bed, a soft edge all round, two pillows and a checked cover turned down. It is big until it gets wet.
function buildBed() {
  const g = new THREE.Group(), w = 3.2, d = 2.6, r = 0.3, ROSE = 0xe2738f, CREAM = 0xfdf3df, EDGE = 0xc9aef5;
  const add = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(w, 0.4, d), CREAM, 0, 0.1, 0);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(r, d, 8, 18).rotateX(Math.PI / 2), EDGE, s * w / 2, 0.24, 0); add(new THREE.SphereGeometry(0.62, 24, 16).scale(1, 0.42, 0.62), 0xffffff, s * 0.72, 0.56, -d / 2 + 0.62); }
  add(new THREE.CapsuleGeometry(r, w, 8, 18).rotateZ(Math.PI / 2), EDGE, 0, 0.24, d / 2);
  add(new THREE.CapsuleGeometry(r * 1.25, w, 8, 18).rotateZ(Math.PI / 2), EDGE, 0, 0.6, -d / 2 - 0.05);   // the head end stands higher
  const cw = (w - 0.4) / 4, cd = 0.48;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) add(new THREE.BoxGeometry(cw, 0.22, cd), (a + b) % 2 ? ROSE : CREAM, (a - 1.5) * cw, 0.42, -0.02 + b * cd);
  add(new THREE.CapsuleGeometry(0.13, w - 0.7, 6, 14).rotateZ(Math.PI / 2), 0xffffff, 0, 0.5, -0.27);   // the sheet, turned down
  return cartoon(g);
}

export function makeStory(ctx) {
  const { sfx } = ctx, S = () => ctx.state, spots = () => ctx.isl.data.story || {}, here = () => ctx.isl?.id;
  const said = [], teller = makeTeller({ quiet: ctx.quiet });
  let meant = () => null;               // where the thing the words are about is: it sparkles as they are read out
  const speech = makeSpeech({ teller, unlock: ctx.unlock, onRead: () => { const p = meant(); if (p) sparkle(p.x, p.y, p.z); } });
  function say(moment, about = null) {
    const level = ctx.level() || readingLevel(S(), ctx.year());
    said.push(moment);
    meant = moment === 'letter' ? () => box && box.position.clone().setY(box.position.y + 2.6) : moment === 'hat' ? () => hats[about] && hats[about].getWorldPosition(new THREE.Vector3())
      : moment === 'question' ? () => bed && bed.position : () => (Q ? headTop().setY(headTop().y - 0.8) : null);
    const l = linesFor('queen', moment, level, about); speech.open({ ...l, pic: moment === 'hat' ? P.icons.tuft : l.pic, level });
  }
  let Q = null;                         // the Queen: one of her, kept for good once made
  let mode = 'none', spot = null, path = null, leg = 0, phase = 0, walk = 0, hopT = -1;   // none | stand | lead | aboard
  let rider = null, thing = null, box = null, boxThing = null, bed = null, bowl = null, catHat = null, show = null, focus = null, sawHouse = false, posed = false, warmT = 0, shown = 1;
  const hats = {}, foam = [], loose = new Set();
  const burst = ctx.sparkleGroup(10); burst.visible = false; ctx.scene.add(burst); let burstT = -1, foamThing = null, surgeT = -1, rattleT = -1;
  const sparkle = (x, y, z) => { burst.position.set(x, y, z); burstT = 0; };
  const drop = (o) => { if (o) { o.parent?.remove(o); disposeOwned(o); loose.delete(o); } return null; };
  const put = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); ctx.scene.add(o); loose.add(o); o.traverse((m) => { if (m.isMesh && !m.userData.outline) m.castShadow = true; }); return o; };
  const gy = (x, z) => ctx.groundY(x, z), at3 = (p, up = 0) => new THREE.Vector3(p.x, gy(p.x, p.z) + up, p.z);

  // ---------------------------------------------------------------- the Queen
  function queen() {
    if (!Q) { Q = cartoon(buildQueen(), { rim: true }); Q.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.castShadow = true; o.receiveShadow = true; } }); }
    return Q;
  }
  // what she wears: the hat the child chose, and the pattern of the dish for the rest of the chapter
  function dressQueen() {
    const pick = S().story.picks.queen?.hat, want = pick || null;
    if ((Q.userData.hat?.userData.pick || null) !== want) { const old = Q.userData.hat; const h = pick && cartoon(pick === 'cake' ? buildCake() : buildBucket()); if (h) h.userData.pick = pick; wearHat(Q, h || null); if (old) disposeOwned(old); }
    wearOff(Q); if (!S().story.ate || !isPast(S(), 'warm')) return;
    const own = [Q.userData.hat, Q.userData.crown].filter(Boolean).map((o) => [o, o.parent]);   // the pattern is on her wool: a cake still looks like a cake
    for (const [o] of own) o.removeFromParent();
    wearOn(THREE, Q, { ...dishLook(S().story.ate), size: 7 });
    for (const [o, p] of own) p.add(o);
  }
  const setPuff = (k) => { shown = k; puffQueen(Q, k); };
  const headTop = () => new THREE.Vector3(Q.position.x, Q.position.y + (Q.userData.size.scale.y * 2.2), Q.position.z);
  const queenSpot = () => {
    const G = spots(), s = S();
    if (makerAt(s, 'queen') !== here()) return null;
    if (here() === 'village') return jobIs(s, 'gift', 'sail') ? G.dock : G.queen;
    return jobIs(s, 'gift', 'drop') && sawHouse ? G.shore : G.house;
  };
  function stand(p) { mode = 'stand'; spot = p; path = null; walk = 0; Q.position.set(p.x, gy(p.x, p.z), p.z); Q.rotation.set(0, 0, 0); thing.x = p.x; thing.z = p.z; ctx.resolid(); }
  function lead(points) { mode = 'lead'; path = points; leg = 0; ctx.resolid(); }
  function addThing() { thing = { id: 'queen', act: 'queen', x: 0, z: 0, r: P.r, reach: P.reach, solid: true, also: [], live: true, q: { p: { kind: 'queen', r: P.r, ring: P.r + 0.35, solid: true }, top: P.top } }; ctx.isl.things.push(thing); }

  // ---------------------------------------------------------------- the boat: does she come too? (game.js startSail)
  function sailing(to) {
    rider = null;
    if (to !== 'home' || !jobIs(S(), 'gift', 'sail') || !Q) return false;
    if (!ctx.looks) return true;                                 // the plain crossing is a picture of the sea: she is ashore when it clears
    rider = { g: Q, swims: false, land: { x: ctx.walker.x, y: 0, z: ctx.walker.z } }; mode = 'aboard'; ctx.resolid();
    return true;
  }

  // ---------------------------------------------------------------- each island as it loads
  function placed() {
    clear();
    const G = spots(), s = S(), isle = here();
    if (G.letterbox) {
      const p = G.letterbox; box = buildLetterbox(); box.position.set(p.x, gy(p.x, p.z), p.z); box.rotation.y = p.a || 0; ctx.scene.add(box);
      boxThing = { id: 'letterbox', act: 'letter', x: p.x, z: p.z, r: p.r, solid: true, also: [], q: { p: { ...p, kind: 'letterbox', solid: true }, top: 2.2 } }; ctx.isl.things.push(boxThing);
      syncBox();
    }
    if (isle === 'village' && (s.story.ch === 'queen' || s.story.done.includes('queen'))) placeHats();
    syncCatHat(); syncBowl();
    const p = queenSpot();
    if (!p) return;
    queen(); dressQueen(); setPuff(puff(s)); addThing();
    if (rider && ctx.sailing()) {                                // still at sea: she lands beside the cat, then goes ahead to the house
      const w = ctx.walker, a = ctx.settle(w.x + 2.2, w.z + 0.2); rider.land = { x: a.x, y: gy(a.x, a.z), z: a.z }; mode = 'aboard'; thing.x = a.x; thing.z = a.z;
    } else { rider = null; ctx.scene.add(Q); Q.scale.setScalar(1); Q.visible = true; stand(p); }
    if (isle === 'home' && s.story.done.includes('queen')) floatBed();
  }
  function clear() {
    speech.close(); show = null; focus = null; posed = false; burstT = -1; burst.visible = false; bubble.hidden = true; picker.close();
    for (const o of [...loose]) drop(o);
    if (ctx.isl) for (const t of [thing, boxThing, foamThing]) { const i = t ? ctx.isl.things.indexOf(t) : -1; if (i >= 0) ctx.isl.things.splice(i, 1); }
    for (const k of Object.keys(hats)) { hats[k].parent?.remove(hats[k]); delete hats[k]; }
    thing = boxThing = foamThing = null; surgeT = rattleT = -1; box = drop(box); bed = null; foam.length = 0; path = null; hopT = -1;
    if (bowl) { ctx.setPaw(null); disposeOwned(bowl); bowl = null; }
    if (Q && !(rider && ctx.sailing())) Q.removeFromParent();
    if (mode !== 'aboard') mode = 'none';
  }
  const solids = () => {
    const out = [], G = ctx.isl?.data.story, p = G && queenSpot();
    if (G?.letterbox) out.push({ ...G.letterbox, id: 'letterboxSolid', kind: 'letterbox', solid: true });
    if (p && mode === 'stand') out.push({ id: 'queenSolid', kind: 'queen', x: p.x, z: p.z, r: P.r, solid: true });
    return out;
  };
  function syncBox() { if (!box) return; const due = !!letterDue(S()); box.userData.flag.rotation.x = due ? 0 : Math.PI / 2; box.userData.letter.visible = due; }
  // everybody she gave a hat to keeps it
  function placeHats() {
    for (const [id, H] of Object.entries(P.hats)) {
      const h = cartoon(buildFeltHat(H.hex, H.r)); h.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
      if (id === 'quokka') { const m = ctx.critter('quokka'); if (!m) continue; const c = crown(m, m), k = 1 / m.scale.x; h.scale.multiplyScalar(k); h.position.copy(c); h.position.y -= 0.06 * k; m.add(h); } else {
        const q = ctx.props().find((o) => o.p.kind === (id === 'teapot' ? 'cafe' : 'swapStall')); if (!q) continue;
        const top = H.y || new THREE.Box3().setFromObject(q.owned).max.y - q.pivot.position.y - 0.12; h.position.set(0, top, 0); h.rotation.z = 0.08; q.owned.add(h);
      }
      hats[id] = h;
    }
  }
  const hasCatHat = () => isPast(S(), 'tufts') || (S().story.by === 'queen' && S().story.turned === S().day);
  function syncCatHat() {
    const head = ctx.catBody?.userData.head, want = !!head && hasCatHat();
    if (want === !!catHat) return;
    if (want) { const H = P.catHat; catHat = cartoon(buildFeltHat(H.hex, H.r)); catHat.position.set(...H.at); catHat.rotation.z = H.lean; head.add(catHat); } else catHat = drop(catHat);
    ctx.dressCat();                                              // a bobble hat from a present waits under it
  }
  function syncBowl() { // a dish cooked for her: in the paw on the way over
    const want = here() === 'village' && S().story.ch === 'queen' && S().cafe.dish;
    if (!want || bowl) return;
    bowl = buildBowl(); wearOn(THREE, bowl.userData.soup, { ...dishLook(S().cafe.dish), size: 6, all: true }); ctx.setPaw(bowl, 1.15);
  }
  function floatBed() {
    const p = spots().splash; bed = put(buildBed(), p.x, P.sea, p.z, P.bed.small);
    foamThing = { id: 'bubbles', act: 'bubbles', x: p.x + 1.2, z: p.z, r: 1.6, reach: P.bubbleReach, also: [], q: { p: { kind: 'bubbles', r: 1.6, ring: 2.4 }, top: 1.2 } }; ctx.isl.things.push(foamThing);
    for (let i = 0; i < P.bubbles; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.07, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.75, roughness: 0.15 })); Object.assign(m.userData, { noToon: true, noOutline: true }); foam.push(put(m, p.x + 2.4 + Math.cos(i * 2.4) * (0.4 + i * 0.13), P.sea, p.z + Math.sin(i * 2.4) * (0.4 + i * 0.1), 0.01)); }
  }

  // ---------------------------------------------------------------- the shows
  // steps: [{ ms, on(), at(k), off() }]; a press runs what is left at once, up to the next words, so every step says how things end
  function play(steps) { show = { steps, i: 0, t: 0 }; ctx.halt(); steps[0].on?.(); }
  function next() { const q = show; q.steps[q.i].at?.(1); q.steps[q.i].off?.(); if (++q.i >= q.steps.length) { show = null; focus = null; posed = false; return false; } q.t = 0; q.steps[q.i].on?.(); return true; }
  const skip = () => { if (speech.isOpen) { if (speech.goOn()) next(); return; } while (show && next() && !speech.isOpen); };
  const talk = (moment, about = null, { on, off } = {}) => ({ ms: 1, off, on: () => { on?.(); say(moment, about); } });   // it lasts until the child goes on
  const wait = (ms, on) => ({ ms, on });
  const fly = (make, from, to, ms, high, extra = {}) => { let o, a, b; return { ms, on() { o = make(); a = from(); b = to(); extra.on?.(o); }, at(k) { o.position.lerpVectors(a, b, ease(k)); o.position.y += Math.sin(k * Math.PI) * high; extra.at?.(o, k); if (extra.follow) focus = { x: o.position.x, z: o.position.z }; }, off() { extra.off?.(o); } }; };
  const puffTo = (a, b, ms = 700) => ({ ms, on: () => { (b > a ? sfx.pop : sfx.swish)(); if (b > a) sparkle(Q.position.x, Q.position.y + 1.2, Q.position.z); }, at: (k) => setPuff(k >= 1 ? b : mix(a, b, spring(k))) });
  const lookAt = (p) => () => { focus = p && { x: p.x, z: p.z }; };
  const closeUp = (x, z, near) => { focus = { x, z: z + (window.innerWidth <= P.near.phone ? -1 : 1) * P.near.shift * near, near }; };   // from nearer, and clear of the words
  const seeHer = (near, dx = 0) => { posed = true; closeUp(Q.position.x + dx, Q.position.z, near); };   // she turns her face to us, and we come close

  function readLetter() {
    if (!openLetter(S())) return;
    ctx.persist(); sfx.fanfare();
    const L = box.userData.letter, y = L.position.y, z = L.position.z;
    play([
      { ms: 900, on: () => sparkle(box.position.x, box.position.y + 2, box.position.z), at: (k) => { const e = ease(k); L.position.set(0, y + e * 1.5, z + e * 0.5); L.rotation.set(-0.15 * e, Math.sin(e * Math.PI) * 1.2, 0); L.scale.setScalar(1 + e * 1.1); } },
      talk('letter'),
      { ms: 400, at: (k) => { L.scale.setScalar(Math.max(0.01, 2.1 * (1 - k))); box.userData.flag.rotation.x = ease(k) * Math.PI / 2; }, off: () => { L.position.set(0, y, z); L.rotation.set(0, 0, 0); L.scale.setScalar(1); syncBox(); } },
    ]);
  }
  function giveTuft(id) {
    const from = puff(S()), n = S().story.got.length, all = beatNow(S()).jobs.length;
    if (!doJob(S(), id).ok) return;
    ctx.persist();
    const h = hats[id], home = h && h.getWorldPosition(new THREE.Vector3()), size = P.hats[id].r, to = (n + 1) / all, last = n + 1 === all, lean = h ? h.rotation.z : 0; let wool = null;
    const steps = [
      { ms: 420, on: () => sfx.rustle(), at: (k) => { if (h) h.rotation.z = lean + Math.sin(k * Math.PI * 5) * 0.16 * (1 - k); } },
      { ms: 300, on: () => { wool = put(cartoon(buildTuft()), home.x, home.y + size * 1.4, home.z, 0.01); sfx.pop(); }, at: (k) => wool.scale.setScalar(Math.max(0.01, 2.6 * spring(k))) },
      talk('hat', id),
      fly(() => wool, () => wool.position.clone(), headTop, 1300, P.arc, { follow: true, on: () => sfx.leap(), at: (o, k) => { o.rotation.set(k * 5, k * 3, 0); }, off: (o) => { drop(o); wool = null; } }),
      { ...grown(from, to), off: () => { hopT = 0; } }, last ? talk('grow') : wait(900),
    ];
    if (last) steps.push(...giveCatHat());
    play(steps);
  }
  const grown = (a, b) => { const s = puffTo(a, b, 900); return { ...s, on: () => { seeHer(P.near.grow); s.on(); } }; };
  // Puffy again, she at once makes the cat a hat out of all of it: far too big, right over the cat, and she is small and cold again in the
  // same picture. Once the words are read it draws in to a size the cat can wear.
  function giveCatHat() {
    const H = P.catHat, own = H.r / 0.3, w = ctx.walker; let big = null, side = 1, to = null, at = null, end = null;
    return [
      { ms: 800, on: () => {                                     // the cat was wherever the last tuft was: it trots in beside her
        side = w.x < Q.position.x ? -1 : 1; to = ctx.settle(Q.position.x + side * H.side, Q.position.z + 0.2);
        seeHer(P.near.hat, side * H.side / 2);
      }, at: (k) => { const e = ease(k); w.target = null; w.x = mix(Q.position.x + side * H.from, to.x, e); w.z = to.z; ctx.faceThing({ x: Q.position.x, z: Q.position.z }); } },
      { ms: 1200, on: () => { big = put(cartoon(buildFeltHat(H.hex, H.r)), ...headTop(), 0.01); sfx.swish(); }, at: (k) => { const e = ease(k); setPuff(1 - e); const p = headTop(); big.position.set(p.x, p.y + 0.3 + e * 0.6, p.z); big.scale.setScalar(Math.max(0.01, own * H.huge * e)); big.rotation.y = e * TAU; } },
      wait(450),
      fly(() => big, () => big.position.clone(), () => at3(w, 0.05), 800, 1.6, { on: () => sfx.leap(), off: (o) => { sfx.pop(); sparkle(o.position.x, o.position.y + 2.2, o.position.z); } }),
      { ms: 500, at: (k) => { big.rotation.z = Math.sin(k * Math.PI * 5) * 0.07 * (1 - k); } },
      talk('catHat'),
      { ms: 800, on: () => { const head = ctx.catBody.userData.head; sfx.swish(); at = big.position.clone(); end = { p: head.localToWorld(new THREE.Vector3(...H.at)), s: own * head.getWorldScale(new THREE.Vector3()).x }; },
        at: (k) => { const e = ease(k); big.position.lerpVectors(at, end.p, e); big.scale.setScalar(mix(own * H.huge, end.s, spring(k))); },
        off: () => { big = drop(big); syncCatHat(); sfx.pop(); ctx.showOff(); sparkle(w.x, gy(w.x, w.z) + 2.2, w.z); } },
      wait(900),
    ];
  }
  function giveDish() {
    const r = doJob(S(), 'dish'); if (!r.ok) return;
    ctx.persist(); ctx.setPaw(null); if (bowl) { disposeOwned(bowl); bowl = null; }
    const side = () => new THREE.Vector3(Q.position.x + Math.sin(Q.rotation.y) * 1.15, Q.position.y + 0.02, Q.position.z + Math.cos(Q.rotation.y) * 1.15); let b = null;
    play([
      fly(() => { b = put(buildBowl(), 0, 0, 0, 1.3); wearOn(THREE, b.userData.soup, { ...dishLook(r.dish), size: 6, all: true }); return b; }, () => at3(ctx.walker, 1.2), side, 450, 0.7),
      { ms: P.eatMs, on: () => sfx.munch(), at: (k) => { b.userData.soup.scale.setScalar(Math.max(0.001, 1 - k)); Q.userData.head.position.y -= Math.abs(Math.sin(k * 14)) * 0.1; }, off: () => { b = drop(b); } },
      { ...puffTo(0, 1, 900), off: () => { dressQueen(); hopT = 0; } },
      wait(700, () => { sfx.bubble(); burp(headTop(), r.dish); }), talk('ate'),
    ]);
  }
  function burp(p, dish) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false })); Object.assign(m.userData, { noToon: true, noOutline: true, up: 0 }); put(m, p.x + Math.sin(Q.rotation.y) * 0.8, p.y - 0.6, p.z + Math.cos(Q.rotation.y) * 0.8, 0.05); wearOn(THREE, m, { ...dishLook(dish), size: 5, all: true }); }
  // The party: both hats are right. Everybody hops.
  const picker = makePicker({ className: 'seeds', itemClass: 'seed', dataKey: 'hat', label: 'Hats', anchor: ctx.anchor, gap: ctx.gap, beside: () => window.innerWidth <= P.near.phone, onInput: ctx.unlock, onMove: () => sfx.heart(),
    items: [{ id: 'bucket', tint: '#cfe8f7', pic: '🪣' }, { id: 'cake', tint: '#ffe0ea', pic: '🎂' }], onChoose: (i) => party(['bucket', 'cake'][i]) });
  function party(pick) {
    if (!doJob(S(), 'hat', pick).ok) return;
    ctx.persist(); let h = null;
    const cheer = () => { hopT = 0; ctx.cheer(); sparkle(Q.position.x, Q.position.y + 1.4, Q.position.z); };
    play([
      fly(() => (h = put(cartoon(pick === 'cake' ? buildCake() : buildBucket()), 0, 0, 0)), () => headTop().setY(headTop().y + 4), () => headTop().setY(headTop().y - 0.3), 650, 0, { on: () => sfx.leap(), off: () => { drop(h); dressQueen(); setPuff(1); sfx.pop(); } }),
      wait(700, () => { sfx.fanfare(); cheer(); }), talk('wear', pick), wait(900, () => { sfx.heart(); cheer(); }),
      { ms: 900, on: () => { sfx.heart(); cheer(); }, off: () => lead(spots().toDock) },
    ]);
  }
  function giveBed() {
    if (!doJob(S(), 'drop').ok) return;
    ctx.persist(); const p = spots().splash, slim = window.innerWidth <= P.near.phone; let b = null;   // on a phone it hangs higher, clear of her
    const N = P.near, her = () => closeUp(Q.position.x + 1.6, Q.position.z, N.gift), sea = () => closeUp(p.x + 1, p.z, N.sea);
    ctx.stepAside({ x: Q.position.x, z: Q.position.z }, Math.PI / 2, true);                   // she stands at the water: beside her, not behind her
    play([
      { ms: 900, on: () => { her(); b = put(buildBed(), Q.position.x + (slim ? 0.9 : 0), Q.position.y + (slim ? 4.3 : 3), Q.position.z, 0.01); sfx.swish(); sparkle(b.position.x, b.position.y, b.position.z); }, at: (k) => { b.scale.setScalar(Math.max(0.01, spring(k))); b.rotation.set(0.5 * ease(k), ease(k) * TAU, 0); } },
      wait(500), talk('gift'),
      fly(() => b, () => b.position.clone(), () => new THREE.Vector3(p.x, P.sea, p.z), 1000, 2.5, { on: () => sfx.leap(), at: (o, k) => { closeUp(mix(Q.position.x + 1.6, p.x + 1, k), mix(Q.position.z, p.z, k), mix(N.gift, N.sea, k)); o.rotation.z = Math.sin(k * Math.PI) * 0.6; }, off: () => { sea(); sfx.splash({ x: p.x, z: p.z }); sparkle(p.x, 0.2, p.z); } }),
      { ms: 1100, at: (k) => b.scale.setScalar(mix(P.bed.big, P.bed.small, spring(k))), off: () => { drop(b); floatBed(); } },
      wait(400), talk('shrunk'), wait(1300, () => sfx.bubble()), talk('question'),
    ]);
  }

  // ---------------------------------------------------------------- what a press does
  const TUFT = (t) => (t.act === 'critter' ? t.q.p.resident : t.id === 'cafe-door' ? 'teapot' : t.act === 'swap' ? 'stall' : null);
  const tuftAt = (t) => { const id = TUFT(t); return id && jobIs(S(), 'tufts', id) ? id : null; };
  function act(t) {
    if (show) { skip(); return true; }
    if (t.act === 'letter') { ctx.faceThing(t); if (letterDue(S())) readLetter(); else { rattleT = 0; sfx.rustle(); } ctx.stepAside({ x: t.x, z: t.z }); return true; }
    if (t.act === 'bubbles') { ctx.faceThing(t); surgeT = 0; sfx.bubble(); return true; }
    const id = tuftAt(t); if (id) { ctx.faceThing(t); giveTuft(id); return true; }
    if (t.act !== 'queen') return false;
    ctx.faceThing(t); ctx.stepAside({ x: Q.position.x, z: Q.position.z }); const s = S();   // beside her, not over her
    if (jobIs(s, 'meet', 'hello')) { doJob(s, 'hello'); ctx.persist(); hopT = 0; sfx.pop(); play([wait(700, () => seeHer(P.near.talk)), talk('meet')]); return true; }
    if (jobIs(s, 'warm', 'dish')) { if (s.cafe.dish) giveDish(); else play([talk('ask', null, { off: () => wobble() })]); return true; }
    if (jobIs(s, 'party', 'hat')) { play([talk('choose', null, { off: () => { picker.open(0); sfx.pop(); } })]); return true; }
    if (jobIs(s, 'gift', 'drop')) { if (sawHouse) giveBed(); else { sawHouse = true; hopT = 0; sfx.heart(); play([{ ms: 700, on: lookAt(spots().admire) }, talk('house', null, { off: () => lead(spots().toShore) })]); } return true; }
    hopT = 0; sfx.pop(); return true;                             // nothing to ask for: a happy hop
  }
  const active = (t) => (t.act === 'queen' ? mode === 'stand' : true);
  const icon = (t) => (t.act === 'letter' ? (letterDue(S()) ? P.icons.letter : P.icons.empty) : t.act === 'bubbles' ? P.icons.bubbles : tuftAt(t) ? P.icons.tuft : t.act !== 'queen' ? null : jobIs(S(), 'warm', 'dish') ? P.icons.dish : jobIs(S(), 'party', 'hat') ? P.icons.party : jobIs(S(), 'gift', 'drop') && sawHouse ? P.icons.gift : P.icons.hello);
  // The way to the next part of the story, for the pointer (presentgame.js): { k, at: a scene, pic } or null. On the island it happens on,
  // `points` are the places themselves, the nearest to the cat first: { id: a thing's, x, y, z }.
  function goal() {
    const s = S(), beat = beatNow(s);
    if (letterDue(s)) return { k: 'story-letter', at: 'home', pic: P.icons.letter, points: box && [{ id: 'letterbox', x: box.position.x, y: box.position.y + P.letterUp, z: box.position.z }] };
    if (!beat) return null;
    const job = beat.jobs.find((j) => !s.story.got.includes(j.id)), dish = job.needs === 'dish' && !s.cafe.dish, at = dish ? 'cafe' : job.id === 'sail' ? 'home' : job.on;
    const wool = beat.id === 'tufts' && at === here();
    return { k: 'story-' + beat.id, at, pic: dish ? P.icons.dish : wool ? P.icons.tuft : P.icons.queen, points: at !== here() ? null : dish ? potPoint() : wool ? holders() : queenPoint() };
  }
  function potPoint() { const t = ctx.isl.things.find((q) => q.act === 'pot'); return t ? [{ id: t.id, x: t.x, y: gy(t.x, t.z) + t.q.top + P.wool, z: t.z }] : null; }
  // Whoever still has some of her wool: over each hat.
  function holders() {
    const w = ctx.walker, far = (p) => Math.hypot(p.x - w.x, p.z - w.z), out = [];
    for (const { id } of jobsNow(S())) {
      const t = hats[id] && ctx.isl.things.find((q) => TUFT(q) === id); if (!t) continue;
      const p = hats[id].getWorldPosition(new THREE.Vector3()); out.push({ id: t.id, x: p.x, y: p.y + P.hats[id].r * 1.4 + P.wool, z: p.z });
    }
    return out.sort((a, b) => far(a) - far(b));
  }
  // Over her, unless the bubble with what she would like is there already. While she walks ahead she is seen, so only once she is not.
  function queenPoint() {
    if (!Q || !thing || bubbleSeen || (mode !== 'stand' && mode !== 'lead')) return null;
    const p = headTop(), s = mode === 'lead' && ctx.toScreen(p.x, p.y, p.z);
    if (s && s.z < 1 && s.x > 0 && s.x < window.innerWidth && s.y > 0 && s.y < window.innerHeight) return null;
    return [{ id: 'queen', x: p.x, y: p.y + P.crown, z: p.z }];
  }
  // A job of the chapter is open on this island: what else is wanted here waits until the cat goes to ask (villagegame.js), one thing at a time.
  const first = () => jobsNow(S()).some((j) => j.on === here());

  // ---------------------------------------------------------------- the bubble over her: what she would like, in pictures
  const bubble = div('req'), row = div('pics'); bubble.hidden = true; bubble.append(row); bubble.setAttribute('aria-label', 'Wants'); document.body.append(bubble); let sig = '', bubbleSeen = false;
  function wants() {
    const s = S(), I = P.icons, b = beatNow(s); if (!b || s.story.ch !== 'queen') return [];
    if (b.id === 'tufts') return b.jobs.map((_, i) => [I.tuft, i < s.story.got.length]);
    return b.id === 'warm' ? [[I.dish]] : b.id === 'party' ? [[I.party]] : b.id === 'gift' && here() === 'village' ? [[I.boat]] : b.id === 'gift' && sawHouse ? [[I.gift]] : [];
  }
  const wobble = () => { bubble.classList.remove('wobble'); void bubble.offsetWidth; bubble.classList.add('wobble'); sfx.no(); };
  function stepBubble() {
    const w = Q && Q.visible && mode === 'stand' && !show && !picker.isOpen ? wants() : [], now = w.map((x) => x.join()).join('|');
    if (now !== sig) { sig = now; row.replaceChildren(...w.map(([pic, got]) => { const a = document.createElement('span'), i = document.createElement('i'); picture(i, pic); a.append(i); a.className = got ? 'got' : 'want'; return a; })); }
    bubble.hidden = !w.length; bubbleSeen = false; if (!w.length) return;
    const p = headTop(), s = ctx.toScreen(p.x, p.y + P.bubbleUp, p.z), half = bubble.offsetWidth / 2, x = Math.max(half + P.edge, Math.min(window.innerWidth - half - P.edge, s.x));
    const on = s.z < 1 && s.x > -40 && s.x < window.innerWidth + 40 && s.y - bubble.offsetHeight > (window.innerWidth <= 480 ? P.hudPhone : P.hud) && s.y < window.innerHeight;
    bubbleSeen = on; bubble.style.visibility = on ? '' : 'hidden'; bubble.style.left = x + 'px'; bubble.style.top = s.y + 'px'; bubble.style.setProperty('--tail', s.x - x + 'px');
  }

  // ---------------------------------------------------------------- every frame
  function stepQueen(dt, dtMs, t) {
    const p = Q.position, w = ctx.walker, W = P.walk; let want = 0, go = 0;
    if (mode === 'aboard') { animateQueen(Q, t, 0, 0); if (!ctx.sailing()) { const L = rider.land; rider = null; ctx.scene.add(Q); Q.visible = true; Q.scale.setScalar(1); p.set(L.x, L.y, L.z); lead(spots().toHouse); } return; }
    const near = Math.hypot(w.x - p.x, w.z - p.z);
    if (mode === 'lead') {
      const to = path[leg], dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz);
      if (near < W.wait) { go = Math.min(d, W.speed * dt); if (d > 0.01) { p.x += dx / d * go; p.z += dz / d * go; } want = Math.atan2(dx, dz); if (d - go < 0.05 && ++leg >= path.length) stand(queenSpot()); } else want = Math.atan2(w.x - p.x, w.z - p.z);
      thing.x = p.x; thing.z = p.z;
    } else if (posed) want = 0; else if (near < P.faceNear) want = Math.atan2(w.x - p.x, w.z - p.z);
    const d = Math.atan2(Math.sin(want - Q.rotation.y), Math.cos(want - Q.rotation.y)); Q.rotation.y += Math.sign(d) * Math.min(Math.abs(d), (mode === 'lead' ? 12 : P.turnRate) * dt);
    walk += ((go > 0 ? 1 : 0) - walk) * Math.min(1, dt * 9); phase += go / W.stride * Math.PI;
    let up = 0; if (hopT >= 0) { const k = Math.min(1, (hopT += dtMs) / 650); up = Math.abs(Math.sin(k * TAU)) * 0.6 * (1 - k * 0.4); if (k >= 1) hopT = -1; }
    p.y = gy(p.x, p.z) + up; animateQueen(Q, t, phase, walk);
  }
  function step(dt, dtMs, t) {
    if (!Q && (letterDue(S()) || S().story.ch === 'queen') && (warmT += dtMs) > P.warmMs) { warmT = 0; warmQueen(); }
    if (Q && mode !== 'none') { if (show && mode === 'stand') setPuff(shown); stepQueen(dt, dtMs, t); }
    speech.step(dtMs);
    if (show && !speech.isOpen) { show.t += dtMs; const q = show.steps[show.i], k = Math.min(1, show.t / q.ms); q.at?.(k); if (k >= 1 && show) next(); }
    if (box && !show && letterDue(S())) { const L = box.userData.letter; L.position.z = 0.6 + Math.max(0, Math.sin(t * 2.2)) * 0.12; box.userData.flag.rotation.z = Math.sin(t * 6) * 0.1 * Math.max(0, Math.sin(t * 1.1)); }
    if (box && rattleT >= 0) { const R = P.rattle, k = Math.min(1, (rattleT += dtMs) / R.ms), up = letterDue(S()) ? 0 : Math.PI / 2; box.rotation.z = Math.sin(k * Math.PI * 6) * R.turn * (1 - k); if (!show) box.userData.flag.rotation.x = up * (1 - Math.sin(k * Math.PI) * R.flag); if (k >= 1) rattleT = -1; }
    let more = 0; if (surgeT >= 0) { const k = Math.min(1, (surgeT += dtMs) / P.surge.ms); more = Math.sin(Math.sqrt(k) * Math.PI); if (k >= 1) surgeT = -1; }
    if (bed) { bed.position.y = P.sea + Math.sin(t * 1.5) * 0.06 + more * Math.abs(Math.sin(t * 7)) * P.surge.bob; bed.rotation.set(Math.sin(t * 1.2) * 0.05, 0.4, Math.sin(t * 0.9) * 0.05); foam.forEach((m, i) => { const k = (t * 0.45 + i / foam.length) % 1; m.position.y = P.sea - 0.1 + k * (0.7 + more * P.surge.rise); m.scale.setScalar(Math.max(0.01, Math.sin(Math.min(1, k * 1.15) * Math.PI)) * (1 + more * P.surge.size)); }); }
    for (const o of [...loose]) if (o.userData.up !== undefined) { const k = (o.userData.up += dtMs) / 2600; o.position.y += dt * 1.1; o.scale.setScalar(Math.min(1, k * 4)); if (k >= 1) { drop(o); sfx.pop(); } }
    if (burstT >= 0) { const k = Math.min(1, (burstT += dtMs) / 900); burst.visible = k < 1; burst.children.forEach((m, i) => { const a = (i / burst.children.length) * TAU; m.position.set(Math.cos(a) * 1.7 * k, k * 1.3, Math.sin(a) * 1.7 * k); m.scale.setScalar(Math.max(0.001, 1.8 * Math.sin(Math.PI * k))); }); if (k >= 1) burstT = -1; }
    stepBubble();
  }

  return {
    sailing, placed, solids, active, act, step, goal, skip, picker, first, holds: (t) => !!tuftAt(t),
    tapped: (x, y) => (onBox(bubble, x, y) ? thing : null),    // a finger on her bubble: her (taps.js)
    shapes: (things) => Object.entries(hats).map(([id, o]) => ({ o, t: things.find((t) => TUFT(t) === id) })).filter((h) => h.t).concat(foamThing && things.includes(foamThing) ? [bed, ...foam].map((o) => ({ o, t: foamThing })) : []),   // a finger on a hat: whoever wears it; on the small bed or a bubble: the bubbles
    icon: (t) => (show ? P.icons.on : t ? icon(t) : null),
    words: { get isOpen() { return speech.isOpen; }, move: (d) => speech.move(d), read: () => speech.read() }, rider: () => rider,
    slept() { sawHouse = false; placed(); },
    unload() { clear(); },
    get busy() { return !!show; }, get focus() { return focus; }, get hatOn() { return !!catHat; },
    get test() { return { mode, puff: +shown.toFixed(2), at: Q && mode !== 'none' ? { x: +Q.position.x.toFixed(2), y: +Q.position.y.toFixed(2), z: +Q.position.z.toFixed(2) } : null, show: show ? show.i + '/' + show.steps.length : null, said: said.slice(), words: speech.test, told: teller.said.slice(), hats: Object.keys(hats), catHat: !!catHat, bowl: !!bowl, bed: !!bed, surge: surgeT >= 0, rattle: rattleT >= 0, rider: !!rider, wants: bubble.hidden ? '' : sig, hat: Q?.userData.hat?.userData.pick || null, letter: !!(box && box.userData.letter.visible), made: !!Q }; },
  };
}
