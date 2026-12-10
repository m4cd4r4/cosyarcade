// Pebble Isle - fishing on Games Isle's pier (phase 6 slice 4; VILLAGE-PLAN's rule). The rules are gamessim.js Fishing;
// this is the show. gamesgame.js makes it (makeFishing(ctx, finish)) and passes game.js's calls on.
//   Action at the pier's foot: the cat trots out to the end, a rod in its paw. Action casts: the rod swings, the float
//   flies out and bobs. A fish's shadow swims to it; then the float dips under, again and again, with splashes: Action
//   now lands the fish (it leaps up, is held over the cat, and is let go with a splash). Too late: the shadow swims off
//   and the next one comes. Three fish: the round's star (the day's heart, the sticker the first time), and the cat
//   trots back. A walk key, the pad's B, Esc or the cross: back to the foot at once, nothing kept and nothing lost.
// The save changes when the round ends (gamesgame.js finish), and each fish landed goes into the picture book as it is landed
// (ctx.landed, phase 8: bookgame.js fishLanded), so leaving mid-round keeps the fish already landed on its page.
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';
import { Fishing, fishWindow } from './gamessim.js';
import { GAMES_VIS } from './gamesprops.js';

export const FISH_VIS = {
  walkMs: 1100, hops: 5, hopH: 0.28,      // the cat's trot out along the planks (and back), with little hops
  stand: 0.8,                             // the cat stands this far in from the pier's end
  floatOut: 2.9, floatSide: 0.55,         // the float lands this far beyond the cat (along the pier) and this far towards the viewer
  waterY: 0.24,                           // the float's middle on the water (the shallows' top is 0.07): its red half shows
  castMs: 700, flyFrom: 0.45,             // the cast: the rod swings back and over; the float leaves the tip at this part of it
  bob: { amp: 0.035, speed: 2.6 },        // the float at rest
  bite: { dip: 0.42, speed: 13, ringMs: 380 },   // a bite: the float bobs under, hard and fast, the whole window, a ring every ringMs
  shadow: { from: 3.0, len: 1.5, w: 0.66, opacity: 0.5, offMs: 900, near: 0.45, wiggle: 0.2 },
  jumpMs: 520, holdMs: 1300, dropMs: 600, holdY: 2.6, holdOut: 1.7, holdNear: 0.4,   // a fish landed: up to over the cat, held, then let go
  reelMs: 280,                            // the float coming back to the rod's tip after a catch
  splash: { ms: 650, r: 0.95, drops: 8, rise: 1.0, spread: 0.7 },
  rod: { len: 2.1, r: 0.04, colour: 0x8a5a32, grip: 0xff5a5f, hand: [0.3, 0.62, 0.22], rest: 0.95, back: -0.5, flick: 1.25, up: -0.15, line: 0xffffff, lineR: 0.014, hang: 0.55 },
  float: { r: 0.25, top: 0xffffff, bottom: 0xff3b30, stick: 0x1b2a49 },
  fish: { len: 1.0, kinds: { blue: [0x3b8cff, 0xffd43b], orange: [0xff8c2b, 0xffffff], pink: [0xff6fb5, 0x8e5bff] } },   // body, fins (and the orange one's stripes)
  cam: { up: 5.6, back: 9.5, portraitUp: 8.5, portraitBack: 15, look: 1.5, mid: 0.45 },   // the camera on the pier's end: mid = how far from the cat towards the float it centres
  bubbleY: 3.4, doneMs: 1100,             // the count bubble over the cat; after the third fish, the wait before the cat trots back
};
const V = FISH_VIS;

// The hand's pictures while fishing (drawn in code, no words): cast = a rod with its line out; wait = the float on the
// water; pull = a fish leaping from a splash.
const INK = '#1b2a49';
const svg = (body) => `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">${body}</svg>`;
const waves = '<path d="M4 54 q7 -6 14 0 t14 0 t14 0 t14 0" fill="none" stroke="#4dabf7" stroke-width="4" stroke-linecap="round"/>';
const bob = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M${x - 7} ${y} a7 7 0 0 0 14 0 Z" fill="#ff3b30" stroke="${INK}" stroke-width="2.5"/>`;
export const fishSvg = (body, fin, px, grey = false) => `<svg viewBox="0 0 64 40" width="${px}" height="${Math.round(px * 40 / 64)}" aria-hidden="true">${grey
  ? `<path d="M48 20 L61 8 L61 32 Z" fill="#e6e9ef" stroke="#9aa3b5" stroke-width="3" stroke-linejoin="round" stroke-dasharray="4 3"/><ellipse cx="29" cy="20" rx="23" ry="14" fill="#e6e9ef" stroke="#9aa3b5" stroke-width="3" stroke-dasharray="4 3"/>`
  : `<path d="M48 20 L61 8 L61 32 Z" fill="${fin}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="29" cy="20" rx="23" ry="14" fill="${body}" stroke="${INK}" stroke-width="3"/><path d="M24 7 Q30 1 36 7" fill="${fin}" stroke="${INK}" stroke-width="2.5"/><circle cx="15" cy="16" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="14" cy="16" r="2" fill="${INK}"/>`}</svg>`;
export const FISH_ICONS = {
  cast: svg(`<path d="M8 58 L36 10" stroke="#8a5a32" stroke-width="5" stroke-linecap="round"/><path d="M8 58 L14 48" stroke="#ff5a5f" stroke-width="7" stroke-linecap="round"/><path d="M36 10 Q52 12 50 40" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="3 3"/>${bob(50, 44)}${waves}`),
  wait: svg(`${bob(32, 40)}<path d="M32 33 V12" stroke="${INK}" stroke-width="2"/>${waves}<path d="M14 46 q4 -3 8 0 M42 46 q4 -3 8 0" fill="none" stroke="#4dabf7" stroke-width="3" stroke-linecap="round"/>`),
  pull: svg(`<g transform="rotate(-35 32 28)">${fishSvg('#ff8c2b', '#ffd43b', 44).replace('<svg ', '<svg x="10" y="12" ')}</g><path d="M10 50 l-4 -8 M54 50 l4 -8 M20 46 l-2 -9 M44 46 l2 -9" stroke="#4dabf7" stroke-width="3.5" stroke-linecap="round"/>${waves}`),
};

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
// One fish drawn in code, facing -x (its head), so held over the cat it shows side on to the camera.
function buildFish(kind) {
  const [body, fin] = V.fish.kinds[kind], L = V.fish.len, g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), mat(body));
  b.scale.set(L, L * 0.62, L * 0.4);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(L * 0.28, L * 0.38, 3), mat(fin));
  tail.rotation.z = Math.PI / 2; tail.scale.z = 0.35; tail.position.x = L * 0.58;
  tail.name = 'tail';
  const top = new THREE.Mesh(new THREE.ConeGeometry(L * 0.16, L * 0.26, 3), mat(fin));
  top.scale.z = 0.3; top.position.set(L * 0.05, L * 0.33, 0);
  g.add(b, tail, top);
  if (kind === 'orange') for (const x of [-0.12, 0.14]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 16), mat(fin));
    s.rotation.z = Math.PI / 2; s.scale.set(L * 0.6, 1, L * 0.42); s.position.x = x * L; g.add(s);
  }
  if (kind === 'pink') for (const [x, y] of [[0.05, 0.1], [0.2, -0.05], [-0.05, -0.12]]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.06 * L, 8, 6), mat(fin));
    for (const z of [-1, 1]) { const d = s.clone(); d.position.set(x * L, y * L, z * L * 0.19); g.add(d); }
  }
  for (const z of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075 * L, 10, 8), mat(0xffffff));
    eye.position.set(-L * 0.3, L * 0.08, z * L * 0.17);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04 * L, 8, 6), mat(0x1b2a49));
    dot.position.set(-L * 0.34, L * 0.08, z * L * 0.2);
    g.add(eye, dot);
  }
  return cartoon(g);
}

export function makeFishing(ctx, finish) {
  const { sfx, voice, scene } = ctx;
  let sim = null, mode = null, ms = 0, pier = null, pierObj = null, castT = -1, reelT = -1, fishT = -1, fishFrom = null;
  let shadowOff = -1, shadowA = 0, ringT = 0, doneT = -1, waitTotal = 1, sinceLand = 0, twitchT = -1, t = 0, armed = false;
  const v3 = () => new THREE.Vector3();
  const tip = v3(), floatAt = v3(), home = v3(), stand = v3(), foot = v3(), offFrom = v3(), offTo = v3();

  // the rod in the cat's paw (on the cat while fishing)
  const R = V.rod, rodPivot = new THREE.Group();
  const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(R.r * 0.6, R.r, R.len, 6).translate(0, R.len / 2, 0), mat(R.colour));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(R.r * 1.8, R.r * 1.8, 0.36, 8).translate(0, 0.18, 0), mat(R.grip));
  rodPivot.add(cartoon(rodMesh), cartoon(grip));
  rodPivot.position.set(...R.hand);
  const tipLocal = new THREE.Vector3(0, R.len, 0);
  // the line, the float, the shadow, three fish, two splashes: in the scene, hidden until fishing
  const line = new THREE.Mesh(new THREE.CylinderGeometry(R.lineR, R.lineR, 1, 4), new THREE.MeshBasicMaterial({ color: R.line }));
  line.userData.noOutline = true;
  const F = V.float, floatG = new THREE.Group();
  const fTop = new THREE.Mesh(new THREE.SphereGeometry(F.r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(F.top));
  const fBot = new THREE.Mesh(new THREE.SphereGeometry(F.r, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(F.bottom));
  const fStick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, F.r * 1.3, 5), mat(F.stick));
  fStick.position.y = F.r * 1.1;
  floatG.add(fTop, fBot, fStick);
  cartoon(floatG);
  const S = V.shadow;
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: 0x0b2a4a, transparent: true, opacity: 0, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.userData.noOutline = true;
  const shadowTail = new THREE.Mesh(new THREE.CircleGeometry(0.5, 3), shadow.material);
  shadowTail.position.set(0.62, 0, 0); shadowTail.scale.set(0.5, 0.6, 1); shadowTail.userData.noOutline = true;
  shadow.add(shadowTail);
  const fishes = {};
  for (const k of Object.keys(V.fish.kinds)) { fishes[k] = buildFish(k); fishes[k].visible = false; }
  const SP = V.splash, splashes = [0, 1].map(() => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.userData.noOutline = true;
    g.add(ring);
    const drops = [];
    for (let i = 0; i < SP.drops; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), mat(0xffffff)); d.userData.noOutline = true; g.add(d); drops.push(d); }
    g.visible = false;
    return { g, ring, drops, t: -1, big: 1 };
  });
  const all = new THREE.Group();
  all.add(line, floatG, shadow, ...Object.values(fishes), ...splashes.map((s) => s.g));
  all.visible = false;
  scene.add(all);

  // the count bubble over the cat: three fish, grey until caught
  const bubble = document.createElement('div');
  bubble.className = 'req fishes'; bubble.hidden = true;
  document.body.appendChild(bubble);
  const leaveBtn = document.createElement('button');
  leaveBtn.className = 'jig-close fish-close'; leaveBtn.type = 'button'; leaveBtn.textContent = '✖'; leaveBtn.setAttribute('aria-label', 'Close'); leaveBtn.hidden = true;
  document.body.appendChild(leaveBtn);
  leaveBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); leave(); });
  let caughtKinds = [];
  function renderBubble() {
    const n = sim ? sim.need : 3;
    bubble.innerHTML = `<div class="pics">${Array.from({ length: n }, (_, i) => {
      const k = caughtKinds[i], c = k && V.fish.kinds[k];
      return `<span${k ? ' class="got"' : ''}>${k ? fishSvg('#' + c[0].toString(16).padStart(6, '0'), '#' + c[1].toString(16).padStart(6, '0'), 48) : fishSvg('', '', 48, true)}</span>`;
    }).join('')}</div>`;
  }

  const ease = (k) => k * k * (3 - 2 * k);
  function splash(at, big = 1) {
    const s = splashes.find((x) => x.t < 0) || splashes[0];
    s.g.position.copy(at); s.g.position.y = 0.1; s.t = 0; s.big = big; s.g.visible = true;
    s.drops.forEach((d, i) => { d.userData.a = (i / s.drops.length) * Math.PI * 2 + Math.random() * 0.4; d.userData.v = 0.6 + Math.random() * 0.5; });
  }
  function stepSplashes(dtMs) {
    for (const s of splashes) {
      if (s.t < 0) continue;
      const k = Math.min(1, (s.t += dtMs) / SP.ms);
      s.ring.scale.setScalar(Math.max(0.01, SP.r * s.big * (0.3 + k)));
      s.ring.material.opacity = 0.9 * (1 - k);
      s.drops.forEach((d) => { const r = SP.spread * s.big * k * d.userData.v; d.position.set(Math.cos(d.userData.a) * r, SP.rise * s.big * d.userData.v * Math.sin(Math.PI * k), Math.sin(d.userData.a) * r); d.visible = k < 0.95; });
      if (k >= 1) { s.t = -1; s.g.visible = false; }
    }
  }

  // Action at the pier's foot: the cat trots out, a round of fishing begins.
  function start(t0) {
    if (mode) return;
    const p = t0.q.p, P = GAMES_VIS.pier.planks, y0 = ctx.groundY(p.x, p.z);
    pierObj = t0.q.owned;
    const top = y0 + P.lift + P.h / 2;
    pier = { x: p.x, z: p.z, top };
    stand.set(p.x + P.from + P.len - V.stand, top, p.z);
    home.set(stand.x + V.floatOut, V.waterY, p.z + V.floatSide);
    const w = ctx.walker;
    foot.set(w.x, ctx.groundY(w.x, w.z), w.z);
    ctx.halt();
    sim = new Fishing(fishWindow(ctx.level(), ctx.T()), ctx.rng, ctx.T());
    caughtKinds = []; renderBubble();
    mode = 'out'; ms = 0; armed = false; castT = -1; reelT = -1; fishT = -1; shadowOff = -1; doneT = -1; twitchT = -1;
    ctx.cat.add(rodPivot); rodPivot.rotation.set(V.rod.rest, 0, 0);
    showPierRod(false);
    all.visible = true; shadow.material.opacity = 0; Object.values(fishes).forEach((f) => { f.visible = false; });
    leaveBtn.hidden = false;
    sfx.pop();
  }
  function showPierRod(on) {
    if (!pierObj) return;
    for (const n of ['pierRod', 'pierLine', 'pierFloat']) { const o = pierObj.getObjectByName(n); if (o) o.visible = on; }
  }
  // Back to the foot (a leave, or the round done): nothing changes in the save here.
  function leave() {
    if (mode !== 'fish') return;
    mode = 'back'; ms = 0;
    shadowOff = -1; fishT = -1; castT = -1; reelT = -1;
    Object.values(fishes).forEach((f) => { f.visible = false; });
    floatG.visible = false; line.visible = false; shadow.material.opacity = 0;
    bubble.hidden = true; leaveBtn.hidden = true;
    sfx.drop();
  }
  function off() {
    mode = null; sim = null; all.visible = false; bubble.hidden = true; leaveBtn.hidden = true;
    if (rodPivot.parent) rodPivot.parent.remove(rodPivot);
    showPierRod(true);
    ctx.walker.heading = -Math.PI / 2;           // facing the island again
  }
  function unload() { if (mode) off(); pierObj = null; splashes.forEach((s) => { s.t = -1; s.g.visible = false; }); }

  // The one button while fishing: cast, or pull at a bite. Anything else does nothing (a little twitch of the rod).
  function press() {
    if (mode !== 'fish' || !sim || castT >= 0 || reelT >= 0 || fishT >= 0 || doneT >= 0) return;
    if (sim.phase === 'idle') {
      const r = sim.cast();
      if (!r.ok) return;
      waitTotal = r.wait; castT = 0; sinceLand = -1;
      sfx.cast();
      voice.say('v.fish');
      return;
    }
    if (sim.phase === 'bite') {
      const r = sim.pull();
      if (!r.ok) return;
      if (ctx.landed) ctx.landed(r.kind);           // the picture book's Fish page (phase 8): recorded now, its New! pop once the round is over
      caughtKinds.push(r.kind); renderBubble();
      fishFrom = floatAt.clone(); fishT = 0;
      const f = fishes[r.kind]; Object.values(fishes).forEach((x) => { x.visible = x === f; }); f.position.copy(fishFrom);
      splash(floatAt, 1.3);
      sfx.splash(floatAt); setTimeout(() => sfx.pop(), 120);
      shadow.material.opacity = 0;
      reelT = 0;                                   // the float comes back to the tip with the fish
      return;
    }
    twitchT = 0;                                   // too early or too late: nothing lost, the rod just twitches
  }

  // The walk keys or the stick while fishing: back to the foot, but only once they have been let go since the trot out
  // (an arrow key still held from walking to the pier does not send the cat straight back).
  function moving(m) {
    if (mode !== 'fish') return;
    if (!m) { armed = true; return; }
    if (armed) leave();
  }

  // Each frame, after game.js has placed the cat at the walker: fishing puts it on the pier instead.
  function placeCat() {
    if (!mode) return;
    const cat = ctx.cat;
    if (mode === 'out' || mode === 'back') {
      const k = ease(Math.min(1, ms / V.walkMs)), a = mode === 'out' ? foot : stand, b = mode === 'out' ? stand : foot;
      cat.position.lerpVectors(a, b, k);
      cat.position.y += Math.abs(Math.sin(k * Math.PI * V.hops)) * V.hopH;
      cat.rotation.y = mode === 'out' ? Math.PI / 2 : -Math.PI / 2;
    } else {
      cat.position.copy(stand);
      cat.rotation.y = Math.PI / 2;
    }
  }

  // The camera while fishing: on the pier's end and the water beyond, side on from the viewer's side.
  function cam(portrait) {
    if (!mode || mode === 'back') return null;
    const C = V.cam, k = mode === 'out' ? ease(Math.min(1, ms / V.walkMs)) : 1;
    const fx = stand.x + (home.x - stand.x) * C.mid, fz = stand.z + (home.z - stand.z) * C.mid;
    return { x: foot.x + (fx - foot.x) * k, y: 0.6 + (pier.top - 0.6) * 0.5, z: foot.z + (fz - foot.z) * k, up: portrait ? C.portraitUp : C.up, back: portrait ? C.portraitBack : C.back, look: C.look };
  }

  function icon() {
    if (mode !== 'fish' || !sim) return null;
    if (fishT >= 0 || reelT >= 0 || castT >= 0 || doneT >= 0) return null;
    return sim.phase === 'idle' ? FISH_ICONS.cast : sim.phase === 'bite' ? FISH_ICONS.pull : FISH_ICONS.wait;
  }

  function step(dt, dtMs) {
    stepSplashes(dtMs);
    if (!mode) return;
    t += dt;
    if (mode === 'out' || mode === 'back') {
      ms += dtMs;
      if (ms >= V.walkMs) { if (mode === 'out') { mode = 'fish'; } else { off(); return; } }
    }
    const cat = ctx.cat;
    cat.updateMatrixWorld(true);
    // the rod: at rest, swinging for the cast, up for a catch, a twitch for a press at the wrong time
    let rx = R.rest;
    if (castT >= 0) {
      const k = Math.min(1, castT / V.castMs);
      rx = k < 0.35 ? R.rest + (R.back - R.rest) * ease(k / 0.35) : k < 0.6 ? R.back + (R.flick - R.back) * ease((k - 0.35) / 0.25) : R.flick + (R.rest - R.flick) * ease((k - 0.6) / 0.4);
    } else if (fishT >= 0 && fishT < V.jumpMs) rx = R.up + (R.rest - R.up) * Math.min(1, fishT / V.jumpMs) * 0.3;
    if (twitchT >= 0) { const k = Math.min(1, (twitchT += dtMs) / 300); rx -= Math.sin(k * Math.PI) * 0.2; if (k >= 1) twitchT = -1; }
    rodPivot.rotation.x = rx;
    rodPivot.updateMatrixWorld(true);
    tip.copy(tipLocal); rodPivot.localToWorld(tip);
    const hang = () => floatAt.set(tip.x, tip.y - R.hang, tip.z);

    if (mode === 'fish' && sim) {
      const ev = castT < 0 ? sim.step(dtMs) : null;
      if (ev === 'bite') { splash(home, 1); sfx.splash(home); ringT = 0; }
      if (ev === 'missed') { shadowOff = 0; offFrom.copy(shadow.position); const a = shadowA + Math.PI + (ctx.rng() - 0.5) * 1.2; offTo.set(home.x + Math.cos(a) * S.from, shadow.position.y, home.z + Math.sin(a) * S.from); sfx.drop(); }
      if (ev === 'again') { waitTotal = sim.timer; sinceLand = 0; }
    }
    // the float
    floatG.visible = mode === 'fish' || mode === 'out';
    line.visible = floatG.visible;
    if (castT >= 0) {
      castT += dtMs;
      const k = castT / V.castMs;
      if (k < V.flyFrom) hang();
      else {
        const f = Math.min(1, (k - V.flyFrom) / (1 - V.flyFrom));
        floatAt.lerpVectors(tip, home, f); floatAt.y = tip.y + (home.y - tip.y) * f + Math.sin(f * Math.PI) * 1.2;
      }
      if (k >= 1) { castT = -1; floatAt.copy(home); splash(home, 0.6); sfx.drop(); sinceLand = 0; pickShadow(); }
    } else if (reelT >= 0) {
      reelT += dtMs;
      const f = Math.min(1, reelT / V.reelMs), from = home;
      floatAt.set(from.x + (tip.x - from.x) * f, from.y + (tip.y - R.hang - from.y) * f + Math.sin(f * Math.PI) * 0.5, from.z + (tip.z - from.z) * f);
      if (f >= 1) reelT = -1;
    } else if (!sim || sim.phase === 'idle' || sim.phase === 'landed' || sim.phase === 'done' || mode !== 'fish') hang();
    else if (sim.phase === 'bite') {
      floatAt.copy(home);
      floatAt.y = home.y - V.bite.dip * (0.5 + 0.5 * Math.sin(t * V.bite.speed));
      if ((ringT += dtMs) >= V.bite.ringMs) { ringT = 0; splash(home, 0.55); }
    } else {
      floatAt.copy(home);
      floatAt.y = home.y + Math.sin(t * V.bob.speed) * V.bob.amp;
    }
    floatG.position.copy(floatAt);
    // the line from the tip to the float
    const d = tip.distanceTo(floatAt);
    line.position.copy(tip).add(floatAt).multiplyScalar(0.5);
    line.scale.set(1, Math.max(0.01, d), 1);
    line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(floatAt).normalize());

    // the shadow: swims in while waiting, tugs at a bite, swims off at a miss
    if (sim && mode === 'fish') {
      if (sim.phase === 'wait' && castT < 0 && sinceLand >= 0) {
        sinceLand += dtMs;
        const k = Math.max(0, Math.min(1, 1 - sim.timer / waitTotal)), e = 1 - (1 - k) * (1 - k);
        const r = S.near + (S.from - S.near) * (1 - e), side = Math.sin(t * 5) * S.wiggle * (1 - e);
        const ca = Math.cos(shadowA), sa = Math.sin(shadowA);
        shadow.position.set(home.x + ca * r - sa * side, 0.1, home.z + sa * r + ca * side);
        shadow.rotation.z = -shadowA;                      // the tail (the circle's +x) away from the float, the head at it
        shadow.scale.set(S.len, S.w, 1);
        shadow.material.opacity = S.opacity * Math.min(1, sinceLand / 400);
      } else if (sim.phase === 'bite') {
        const ca = Math.cos(shadowA), sa = Math.sin(shadowA), j = Math.sin(t * 20) * 0.06;
        shadow.position.set(home.x + ca * (S.near + j), 0.1, home.z + sa * (S.near + j));
        shadow.material.opacity = S.opacity * 1.3;
      } else if (shadowOff >= 0) {
        const k = Math.min(1, (shadowOff += dtMs) / S.offMs);
        shadow.position.lerpVectors(offFrom, offTo, ease(k));
        shadow.rotation.z = Math.atan2(offTo.z - offFrom.z, -(offTo.x - offFrom.x));   // the tail behind it as it swims
        shadow.material.opacity = S.opacity * (1 - k);
        if (k >= 1) { shadowOff = -1; pickShadow(); }
      } else if (sim.phase !== 'gone') shadow.material.opacity = 0;
    }

    // a fish landed: leaps up over the cat, is held, then let go back into the water
    if (fishT >= 0) {
      fishT += dtMs;
      const f = fishes[sim.kind], held = new THREE.Vector3(stand.x + V.holdOut, stand.y + V.holdY, stand.z + V.holdNear);
      if (fishT < V.jumpMs) {
        const k = ease(fishT / V.jumpMs);
        f.position.lerpVectors(fishFrom, held, k); f.position.y += Math.sin(k * Math.PI) * 0.8;
        f.rotation.set(0, 0, -0.6 + k * 0.6);
      } else if (fishT < V.jumpMs + V.holdMs) {
        f.position.copy(held);
        f.rotation.set(0, 0, Math.sin(t * 9) * 0.25);
        const tail = f.getObjectByName('tail'); if (tail) tail.rotation.y = Math.sin(t * 18) * 0.5;
        if (fishT - dtMs < V.jumpMs) sfx.heart();
      } else {
        const k = Math.min(1, (fishT - V.jumpMs - V.holdMs) / V.dropMs);
        f.position.lerpVectors(held, home, ease(k)); f.position.y += Math.sin(k * Math.PI) * 0.9;
        f.rotation.set(0, 0, k * 1.1);
        if (k >= 1) {
          f.visible = false; fishT = -1;
          splash(home, 1.1); sfx.splash(home);
          const r = sim.letGo();
          if (r.done) { doneT = 0; finish('fish', { x: stand.x, y: stand.y + V.holdY, z: stand.z }); }
        }
      }
    }
    if (doneT >= 0 && (doneT += dtMs) >= V.doneMs) { doneT = -1; leave(); }

    // the bubble over the cat
    if (mode === 'fish') {
      const s = ctx.toScreen(stand.x, stand.y + V.bubbleY, stand.z);
      bubble.style.left = `${s.x}px`; bubble.style.top = `${s.y}px`;
      bubble.hidden = false;
    }
  }
  // the next fish sets out from somewhere on the far side of the float (away from the pier, so it shows)
  function pickShadow() { shadowA = (ctx.rng() - 0.5) * 2.2; }

  return {
    start, press, leave, moving, placeCat, cam, icon, step, unload,
    get on() { return !!mode; },
    get test() {
      return mode ? { mode, phase: sim ? sim.phase : null, caught: sim ? sim.caught : 0, need: sim ? sim.need : 0, misses: sim ? sim.misses : 0, win: sim ? sim.win : 0, timer: sim ? Math.round(sim.timer) : 0,
        casting: castT >= 0, holding: fishT >= 0, kinds: caughtKinds.slice(), float: { x: floatAt.x, y: floatAt.y, z: floatAt.z }, stand: { x: stand.x, y: stand.y, z: stand.z }, home: { x: home.x, y: home.y, z: home.z } } : null;
    },
  };
}
