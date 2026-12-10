// Pebble Isle - Critter Village on screen (phase 5). The rules are critsim.js (who lives here, their picture requests,
// handing things over); the island is islands/village.js; the huts are villageprops.js. game.js hands this module what
// it needs (makeVillage(ctx)) and calls arrive / solids / placed / unload / active / act / icon / step, as it does the
// stall's and the board's. The save changes at the press; everything here is the show.
//   A resident: the shared cast's own 3D critter (shared/cast build3D) at its hut door, turning to the cat as it comes.
//   Its request: a bubble over its head, the thing's picture n times in full colour, each ticked (and dimmed) once handed in.
//   Action at it: what the child has flies over (basket first, then the pocket), a picture filling per thing; the last
//   one in, the critter hops, says thanks, a heart flies and the World counts a level (a star).
//   Friendship (slice 3): a row of FRIEND_MAX hearts under the pictures (the bond meter's look), shown while the cat is at
//   the critter and for a while after each errand. The errand that fills it gives the critter's sticker (the World's
//   toast) and the next critter moves in there and then: the camera turns to its plot (`focus`, read by game.js), its
//   hut grows out of the plot with sparkles, it hops, and it is a solid the cat walks round from that moment
//   (ctx.resolid); then the camera goes back to the cat.
import * as THREE from '../../vendor/three.module.js';
import { MODULES } from '../../shared/cast/index.js';
import { cartoon } from '../../shared/toon.js';
import { arrive, residentsIn, requestOf, handOver, partsOf } from './critsim.js';
import { TUNING } from './sim.js';
import { VILLAGE_VIS } from './villageprops.js';

export const VILLAGE_PLAY = {
  faceNear: 7, turnRate: 5,             // a resident turns to the cat within this far, at this many radians a second; further off it faces the viewer
  hopMs: 650, hopH: 0.7, hops: 2,       // the thank-you: two little hops this high over this long
  flyMs: 620, flyGap: 170,              // each thing handed over flies from the cat to its picture in the bubble, one after another
  bubbleUp: 1.0, edge: 10, hud: 84,     // the bubble's tail sits this far over the critter's head (world units, room for the target arrow); its gap from the screen edge (px); it hides rather than sit under the top bar (home, hearts, World time: px)
  wobbleMs: 520,                        // nothing to give: the bubble wobbles this long
  idleSpeed: 1,                         // the cast's own idle (userData.tick) runs at this speed
  burstMs: 900, burstR: 1.4, burstRise: 1.2,   // the errand done: a ring of sparkles round the critter
  friendMs: 4200, friendFull: '💗', friendEmpty: '🤍',   // the friendship row stays this long after an errand; its hearts (the bond meter's)
  moveInDelay: 1100, panMs: 900, growMs: 900, holdMs: 1600,   // a full meter: this long after the thanks the camera turns to the next critter's plot; after panMs its hut grows (over growMs); the camera stays holdMs more, then goes back to the cat
};
const P = VILLAGE_PLAY;

const div = (cls, text = '') => { const el = document.createElement('div'); el.className = cls; el.textContent = text; return el; };

export function makeVillage(ctx) {
  const S = () => ctx.state;
  const here = () => !!ctx.isl?.data.huts;
  const critters = new Map();           // id -> { q, mesh, h, heading, hopT, bubble, pics, shown, flying }
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);
  let burstT = -1;

  // The cat steps onto Critter Village: the first resident moves in on the first visit, each gets its next request.
  // Runs before the walker is made, so the residents are solids from the first step.
  function arriveHere() { if (here()) arrive(S(), ctx.level(), ctx.isl.T); }
  // The residents that live here now: solids the cat walks round (only critters that have moved in; a plot is open ground).
  function solids() {
    if (!here()) return [];
    const ids = residentsIn(S());
    return ctx.isl.layout.filter((p) => p.kind === 'resident' && ids.includes(p.resident)).map((p) => ({ id: 'res-' + p.resident, kind: 'residentSolid', x: p.x, z: p.z, r: p.r, solid: true }));
  }

  function bubbleFor(c) {
    const req = requestOf(S(), c.id);
    if (!req) { c.row.hidden = true; c.pics = []; c.k = null; c.row.replaceChildren(); c.shown = new Set(); if (c.words) { c.words.hidden = true; c.words.replaceChildren(); } return; }
    const parts = partsOf(req), sig = parts.map((p) => p.k + p.n).join('+');   // year 1-2: a second thing's pictures follow the first's
    if (c.k !== sig) {
      c.k = sig;
      c.pics = parts.flatMap((p, j) => Array.from({ length: p.n }, () => { const s = document.createElement('span'), i = document.createElement('i'); i.textContent = ctx.icons[p.k] || '?'; s.appendChild(i); if (j) s.dataset.and = '1'; return s; }));
      c.row.replaceChildren(...c.pics);
      if (c.words) c.words.replaceChildren(...parts.map((p) => { const w = document.createElement('b'); w.className = 'word'; w.textContent = ctx.word('thing.' + p.k, { n: p.n }); return w; }));
      c.shown = new Set();
      let base = 0;
      for (const p of parts) { for (let i = 0; i < p.got; i++) c.shown.add(base + i); base += p.n; }
    }
    c.pics.forEach((s, i) => { s.className = c.shown.has(i) ? 'got' : 'want'; });
    c.row.hidden = false;
    if (c.words) c.words.hidden = false;
  }
  // The friendship row: `seen` of FRIEND_MAX hearts filled (the save may be ahead while a hand-over is in flight).
  function friendRow(c, seen) {
    const max = (ctx.isl?.T || TUNING).VILLAGE.FRIEND_MAX;
    if (c.hearts.length !== max) {
      c.hearts = Array.from({ length: max }, () => document.createElement('b'));
      c.fr.replaceChildren(...c.hearts);
    }
    c.hearts.forEach((h, i) => {
      const on = i < seen, was = h.classList.contains('on');
      if (on && !was) { h.className = c.frSeen >= 0 ? 'on bump' : 'on'; h.textContent = P.friendFull; }
      else if (!on && (was || !h.textContent)) { h.className = ''; h.textContent = P.friendEmpty; }
    });
    c.frSeen = seen;
  }

  function placed() {
    unload();
    if (!here()) return;
    const ids = residentsIn(S());
    for (const q of ctx.props()) {
      if (q.p.kind === 'hut') {
        const lives = ids.includes(q.p.resident);
        q.owned.userData.hut.visible = lives; q.owned.userData.plot.visible = !lives;
      }
      if (q.p.kind === 'resident') q.owned.visible = ids.includes(q.p.resident);   // the porch, with its critter, once it has moved in
      if (q.p.kind !== 'resident' || !ids.includes(q.p.resident)) continue;
      build(q);
    }
  }
  // One resident at its door: the cast's critter on its porch, its bubble (pictures over friendship hearts).
  function build(q) {
    {
      const mod = MODULES[q.p.resident];
      const mesh = cartoon(mod.build3D(THREE), { rim: true });
      const box = new THREE.Box3().setFromObject(mesh), h = VILLAGE_VIS.heights[q.p.resident] || 1.5;
      mesh.scale.setScalar(h / Math.max(0.1, box.max.y - Math.min(0, box.min.y)));
      const porch = VILLAGE_VIS.porch.h;
      mesh.position.y = porch + (mesh.userData.air ? -box.min.y * mesh.scale.x : 0);   // on its porch (a flier built about its middle stands on its feet)
      mesh.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
      q.owned.add(mesh);
      q.top = porch + h + 0.1;
      const bubble = div('req'); bubble.hidden = true; bubble.setAttribute('aria-label', 'Wants');
      const row = div('pics'), fr = div('fr'); fr.hidden = true; fr.setAttribute('aria-label', 'Friends');
      const words = ctx.reads && ctx.reads() ? div('words') : null;   // a reader's labels under the pictures ("3 apples"); none made for a younger child
      bubble.append(...[row, words, fr].filter(Boolean));
      document.body.appendChild(bubble);
      const c = { id: q.p.resident, q, mesh, air: mesh.userData.air ? mesh.position.y - porch : 0, h: porch + h, heading: 0, hopT: -1, bubble, row, words, fr, hearts: [], frSeen: -1, frMs: 0, pics: [], shown: new Set(), k: null, flying: 0, wobble: 0 };
      critters.set(c.id, c);
      bubbleFor(c);
      friendRow(c, S().village.residents[c.id]?.friend ?? 0);
      return c;
    }
  }
  function unload() {
    for (const c of critters.values()) c.bubble.remove();
    critters.clear();
    burstT = -1; burst.visible = false;
    for (const t of timers) clearTimeout(t);
    timers.length = 0; grow = null; focus = null; holdT = 0;
  }
  const timers = [];
  let grow = null;                      // a hut growing out of its plot: { q, t }
  let focus = null, holdT = 0;          // the point the camera looks at while a critter moves in; how long it stays after the hut has grown
  const later = (ms, fn) => { const h = setTimeout(() => { timers.splice(timers.indexOf(h), 1); fn(); }, ms); timers.push(h); };
  // A full meter: the camera turns to the plot of the critter moving in, then the show starts there.
  function lookThenMoveIn(id) {
    if (!here()) return;
    const res = ctx.props().find((q) => q.p.kind === 'resident' && q.p.resident === id);
    if (!res) return;
    focus = { x: res.p.x, z: res.p.z };
    later(P.panMs, () => moveInShow(id));
  }

  // A full meter: the next critter moves in now. Its porch becomes a solid (the walker's layout), its hut grows out of
  // the plot with sparkles, it hops on its porch and the voice says a new friend moved in.
  function moveInShow(id) {
    if (!here() || critters.has(id)) return;
    const qs = ctx.props(), res = qs.find((q) => q.p.kind === 'resident' && q.p.resident === id), hut = qs.find((q) => q.p.kind === 'hut' && q.p.resident === id);
    if (!res || !hut) return;
    ctx.resolid();
    hut.owned.userData.plot.visible = false;
    hut.owned.userData.hut.visible = true; hut.owned.userData.hut.scale.setScalar(0.001);
    res.owned.visible = true;
    const c = build(res);
    c.hopT = 0;
    grow = { q: hut, t: 0 };
    burst.position.set(hut.p.x, ctx.groundY(hut.p.x, hut.p.z) + 1.2, hut.p.z + 1.5); burstT = 0;
    ctx.sfx.heart(); ctx.voice.say('v.critter.movein');
  }

  // A plot's critter has not moved in: nothing to press there.
  const active = (t) => t.act !== 'critter' || critters.has(t.q.p.resident);

  // What the hand shows at a resident: the thing it wants (a picture), or a wave once its request is filled today.
  function icon(t) {
    if (t.act !== 'critter') return null;
    const req = requestOf(S(), t.q.p.resident), want = partsOf(req).find((p) => p.got < p.n);
    return want ? ctx.icons[want.k] : '👋';
  }

  function act(t) {
    if (t.act !== 'critter') return false;
    const c = critters.get(t.q.p.resident);
    if (!c || c.flying) return true;
    ctx.faceThing(t);
    if (!requestOf(S(), c.id)) { c.hopT = 0; ctx.sfx.pop(); return true; }     // nothing wanted today: a happy hop to say hello
    const r = handOver(S(), c.id, ctx.isl.T, ctx.level());
    if (!r.ok) { c.wobble = P.wobbleMs; c.bubble.classList.remove('wobble'); void c.bubble.offsetWidth; c.bubble.classList.add('wobble'); ctx.shakeHead(); ctx.sfx.no(); return true; }
    if (r.movedIn.length && ctx.meet) ctx.meet();      // the next critter moved in, the cat here: the picture book's Friends page (phase 8)
    ctx.persist(); ctx.renderPocket();
    if (r.done) ctx.levelDone(r.sticker ? { stars: 1, sticker: r.sticker } : { stars: 1 });   // an errand is the World's level unit; the one that fills the meter brings the critter's sticker
    const from = ctx.catScreen();
    c.flying = r.gave;
    for (let i = 0; i < r.gave; i++) {
      const slot = r.slots[i];
      setTimeout(() => flyTo(c, slot, from, () => {
        c.shown.add(slot);
        if (c.pics[slot]) c.pics[slot].className = 'got';
        ctx.sfx.pop();
        if (--c.flying === 0 && r.done) thanks(c, r);
      }), i * P.flyGap);
    }
    return true;
  }
  function flyTo(c, slot, from, done) {
    const to = c.pics[slot]?.getBoundingClientRect();
    const el = div('flyitem', c.pics[slot]?.textContent || '');
    el.style.left = from.x + 'px'; el.style.top = from.y + 'px';
    document.body.appendChild(el);
    const tx = to ? to.left + to.width / 2 - from.x : 0, ty = to ? to.top + to.height / 2 - from.y : -80;
    const a = el.animate([
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0.5 },
      { transform: `translate(calc(-50% + ${tx * 0.5}px), calc(-50% + ${ty * 0.5 - 60}px)) scale(1.2)`, opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.8)`, opacity: 1 },
    ], { duration: P.flyMs, easing: 'ease-in-out', fill: 'both' });
    const end = () => { el.remove(); done(); };
    a.onfinish = end; a.oncancel = end;
  }
  function thanks(c, r) {
    c.hopT = 0;
    ctx.sfx.heart(); ctx.voice.say('v.critter.thanks');
    const p = ctx.toScreen(c.q.p.x, ctx.groundY(c.q.p.x, c.q.p.z) + c.h, c.q.p.z);
    ctx.flyHearts(r.hearts, p.x, p.y);
    burst.position.set(c.q.p.x, ctx.groundY(c.q.p.x, c.q.p.z) + c.h * 0.6, c.q.p.z); burstT = 0;
    bubbleFor(c);                                      // the request is gone: the pictures go; the friendship row stays a while with its new heart
    friendRow(c, S().village.residents[c.id]?.friend ?? 0);
    c.frMs = P.friendMs;
    for (const id of r.movedIn) later(P.moveInDelay, () => lookThenMoveIn(id));
  }

  function step(dt, dtMs, t, cat, target) {
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / P.burstMs);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burstR * k, k * P.burstRise, Math.sin(a) * P.burstR * k); m.scale.setScalar(Math.max(0.001, 1.6 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
    if (grow) {
      const k = Math.min(1, (grow.t += dtMs) / P.growMs), e = 1 - Math.pow(1 - k, 3);
      grow.q.owned.userData.hut.scale.setScalar(Math.max(0.001, e * (1 + 0.12 * Math.sin(Math.PI * k))));
      if (k >= 1) { grow.q.owned.userData.hut.scale.setScalar(1); grow = null; holdT = P.holdMs; }
    }
    if (!grow && focus && holdT > 0 && (holdT -= dtMs) <= 0) focus = null;   // the new friend has been seen: back to the cat
    if (!critters.size) return;
    const rc = ctx.canvasRect();
    for (const c of critters.values()) {
      const p = c.q.p, dx = cat.x - p.x, dz = cat.z - p.z, near = Math.hypot(dx, dz) < P.faceNear;
      const want = near ? Math.atan2(dx, dz) : 0;
      let d = want - c.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      c.heading += Math.sign(d) * Math.min(Math.abs(d), P.turnRate * dt);
      c.mesh.rotation.y = c.heading;
      c.mesh.userData.tick?.(t * P.idleSpeed, 0);
      let lift = 0;
      if (c.hopT >= 0) {
        c.hopT += dtMs;
        const k = Math.min(1, c.hopT / P.hopMs);
        lift = Math.abs(Math.sin(k * Math.PI * P.hops)) * P.hopH * (1 - k * 0.4);
        if (k >= 1) c.hopT = -1;
      }
      c.mesh.position.y = VILLAGE_VIS.porch.h + c.air + lift;
      if (c.wobble > 0) { c.wobble -= dtMs; if (c.wobble <= 0) c.bubble.classList.remove('wobble'); }
      if (c.frMs > 0) c.frMs -= dtMs;
      const at = target && target.act === 'critter' && target.q.p.resident === c.id;
      if (!c.flying) friendRow(c, S().village.residents[c.id]?.friend ?? 0);   // a hand-over in flight fills its heart at the thanks
      c.fr.hidden = !(at || c.frMs > 0);
      c.bubble.hidden = c.row.hidden && c.fr.hidden;
      if (c.bubble.hidden) continue;
      const s = ctx.toScreen(p.x, ctx.groundY(p.x, p.z) + c.h + P.bubbleUp + lift, p.z);
      const on = s.z < 1 && s.x > rc.left - 40 && s.x < rc.right + 40 && s.y > rc.top && s.y < rc.bottom + 40;
      const under = s.y - c.bubble.offsetHeight < P.hud;                         // a critter right up the screen: its bubble would sit under the top bar (or, pushed down, over the critter); it shows again as the cat comes nearer
      c.bubble.style.visibility = on && !under ? '' : 'hidden';
      const half = c.bubble.offsetWidth / 2, cx = Math.max(half + P.edge, Math.min(window.innerWidth - half - P.edge, s.x));
      c.bubble.style.left = cx + 'px';
      c.bubble.style.top = s.y + 'px';
      c.bubble.style.setProperty('--tail', (s.x - cx) + 'px');
    }
    if (target && target.act === 'critter' && requestOf(S(), target.q.p.resident)) ctx.voice.say('v.critter.hello');   // once a visit (shared/voice.js RULES)
  }

  return {
    arrive: arriveHere, solids, placed, unload, active, act, icon, step,
    get growing() { return !!grow || timers.length > 0 || !!focus; },   // a move-in on its way, a hut still growing or the camera still on it
    get focus() { return focus; },        // game.js: while set, the camera looks at this point instead of the cat
    get busy() { return [...critters.values()].some((c) => c.flying > 0); },
    // test hooks read these (game.js, behind ?test=1)
    // full: every picture still wanted is drawn in full colour; ticked: every one handed in shows its green tick
    bubbles: () => [...critters.values()].map((c) => ({ id: c.id, hidden: c.bubble.hidden, seen: !c.bubble.hidden && c.bubble.style.visibility !== 'hidden', pics: c.row.hidden ? 0 : c.pics.length, got: c.pics.filter((s) => s.className === 'got').length, icons: c.row.hidden ? [] : c.pics.map((s) => s.textContent),
      friends: c.fr.hidden ? null : c.hearts.filter((h) => h.classList.contains('on')).length, friendMax: c.hearts.length,
      rect: (() => { const r = c.bubble.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })(),
      full: c.pics.filter((s) => s.className !== 'got').every((s) => getComputedStyle(s).filter === 'none' && getComputedStyle(s.firstChild).opacity === '1'),
      ticked: c.pics.filter((s) => s.className === 'got').every((s) => getComputedStyle(s, '::after').content.includes('✓')) })),
  };
}
