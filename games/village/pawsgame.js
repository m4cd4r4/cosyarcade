// Pebble Isle - muddy paws and the broom on screen (phase 3b). The rules are housesim.js (gardenMud, addPrint, washPaws,
// sweepPrint); this module is the show on both indoor floors, so game.js calls it whichever floor is loaded.
//   Prints: muddy paws walked indoors leave a pair of prints every TUNING.HOUSE.PRINT_GAP (saved at once, per floor).
//   Broom: Action at the broom by the kitchen door takes it in the paw (not saved: a reload or going outside puts it
//   back). With the broom held a print in reach is the target; each press is one stroke (SWEEP_PASSES strokes a print, it
//   fades with each), a dust puff on the last. The last print in the house is the day's heart. Action at the broom's
//   spot puts it back, and so does using anything else (a bed, a toy, the stove). Washing paws is the basin's (upstairsgame.js).
import * as THREE from '../../vendor/three.module.js';
import { cartoon } from '../../shared/toon.js';
import { HOUSE_VIS } from './houseprops.js';
import { addPrint, sweepPrint } from './housesim.js';
import { PRINT_FLOORS } from './sim.js';

export const PAWS_VIS = {
  print: { colour: 0x5a3a1e, opacity: 0.85, pad: 0.21, toe: 0.085, toeOut: 0.26, side: 0.24, ahead: 0.3, lift: 0.02, fadeTo: 0.25 },
  thing: { r: 0.55, ring: 0.8, top: 0.5 },                   // a print as a thing: reach radius, ring, the arrow's height
  broom: { handle: 0xc98f4a, head: 0xf0c75a, band: 0xd8563a, len: 2.2, r: 0.05, headW: 0.62, headH: 0.5, paw: 0.62, lean: 0.12 },
  stand: { hook: 0x8a5a3a, base: 0x9a6a44 },
  stroke: { ms: 280, swing: 0.9 },                           // one stroke of the broom in the paw
  puff: { ms: 650, colour: 0xd9c7a8, n: 7, r: 0.8, rise: 0.5, size: 0.18 },
  burst: { ms: 700, r: 0.9, rise: 1.0 },
};
const V = PAWS_VIS, Y = HOUSE_VIS.floorY;
// These the cat does with the broom in its paw. Anything else puts the broom back on its hook first (putBy), and waits while a print is in reach.
const BROOM_ACTS = ['print', 'broom', 'stairs', 'down', 'exit', 'gate'];

// A pair of paw prints, centred on its spot and facing +z (rotated to the cat's heading where it was made).
export function buildPrint() {
  const P = V.print, g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: P.colour, transparent: true, opacity: P.opacity, depthWrite: false });
  for (const [sx, sz] of [[-P.side, 0], [P.side, P.ahead]]) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(P.pad, 14), mat);
    pad.rotation.x = -Math.PI / 2; pad.scale.set(1, 0.85, 1); pad.position.set(sx, P.lift, sz);
    g.add(pad);
    for (const a of [-0.7, 0, 0.7]) {
      const toe = new THREE.Mesh(new THREE.CircleGeometry(P.toe, 10), mat);
      toe.rotation.x = -Math.PI / 2; toe.position.set(sx + Math.sin(a) * P.toeOut, P.lift, sz + Math.cos(a) * P.toeOut);
      g.add(toe);
    }
  }
  g.userData.mat = mat;
  return g;
}
// The broom itself: a handle, a red band and a fan of straw, standing on its bristles (y = 0).
export function buildBroom() {
  const B = V.broom, g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(B.headW * 0.3, B.headW / 2, B.headH, 10), new THREE.MeshLambertMaterial({ color: B.head }));
  head.scale.z = 0.45; head.position.y = B.headH / 2;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(B.headW * 0.32, B.headW * 0.32, 0.1, 10), new THREE.MeshLambertMaterial({ color: B.band }));
  band.scale.z = 0.5; band.position.y = B.headH;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(B.r, B.r, B.len, 8), new THREE.MeshLambertMaterial({ color: B.handle }));
  handle.position.y = B.headH + B.len / 2;
  g.add(head, band, handle);
  return cartoon(g);
}
// The broom's spot by the kitchen door: a hook on a little post and the broom leaning on it (userData.broom, hidden while in the paw).
export function buildBroomStand() {
  const S = V.stand, B = V.broom, g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 14), new THREE.MeshLambertMaterial({ color: S.base }));
  base.position.y = 0.04;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), new THREE.MeshLambertMaterial({ color: S.hook }));
  post.position.set(0, 0.85, -0.25);
  g.add(cartoon(base), cartoon(post));
  const broom = buildBroom();
  broom.rotation.x = -B.lean; broom.position.z = 0.05;
  g.add(broom);
  g.userData.broom = broom;
  return g;
}

export function makePaws(ctx) {
  const S = () => ctx.state, T = () => ctx.isl.T, { sfx, voice } = ctx;
  const indoor = () => !!(ctx.isl && PRINT_FLOORS.includes(ctx.isl.id));   // the house's two floors; the café has no broom, so no prints
  let on = false, held = false, walked = 0, last = null, left = false, burst = null, burstT = -1, strokeT = -1;
  const marks = new Map();                     // a print in the save -> { mesh, thing, passes }
  const puffs = [];                            // { g, t }
  const pawBroom = buildBroom();
  pawBroom.rotation.set(0.9, 0, 0.35);         // carried across the body, bristles to the floor in front
  const stand = () => ctx.props.find((q) => q.p.kind === 'broom');

  function sparkle(x, y, z) {
    if (!burst) { burst = ctx.sparkleGroup(6); burst.visible = false; ctx.scene.add(burst); }
    burst.position.set(x, Y + y, z); burstT = 0;
  }
  function puff(x, z) {
    const P = V.puff, g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: P.colour, transparent: true, opacity: 0.9, depthWrite: false });
    for (let i = 0; i < P.n; i++) g.add(new THREE.Mesh(new THREE.SphereGeometry(P.size, 8, 6), mat));
    g.position.set(x, Y + 0.1, z); g.userData.mat = mat;
    ctx.isl.ground.add(g);
    puffs.push({ g, t: 0 });
  }
  function drawPrint(pr, heading = null) {
    const mesh = buildPrint();
    mesh.position.set(pr.x, Y, pr.z);
    mesh.rotation.y = heading ?? (pr.x * 7.1 + pr.z * 3.7);   // a saved print has no heading: a steady angle from where it lies
    ctx.isl.ground.add(mesh);
    const thing = { id: `print-${pr.f}-${pr.x}-${pr.z}`, act: 'print', x: pr.x, z: pr.z, r: V.thing.r, also: [], q: { p: { r: V.thing.r, ring: V.thing.ring }, top: V.thing.top } };
    ctx.isl.things.push(thing);
    marks.set(pr, { mesh, thing, passes: 0 });
  }
  function dropMark(pr) {
    const m = marks.get(pr); if (!m) return;
    m.mesh.parent?.remove(m.mesh); m.mesh.userData.mat.dispose();
    const i = ctx.isl.things.indexOf(m.thing); if (i >= 0) ctx.isl.things.splice(i, 1);
    marks.delete(pr);
  }
  function showHeld() {
    const s = stand();
    if (s) s.owned.userData.broom.visible = !held;
    if (held) ctx.setPaw(pawBroom, V.broom.paw);
  }
  // The floor in view is built (game.js placeProps, which can run twice for one load): draw its prints, the broom.
  function placed() {
    marks.clear(); puffs.length = 0; strokeT = -1;
    on = indoor();
    if (!on) { held = false; return; }               // out of the house: the broom is back on its hook
    for (const pr of S().house.prints) if (pr.f === ctx.isl.id) drawPrint(pr);
    last = { x: ctx.walker.x, z: ctx.walker.z }; walked = 0;
    showHeld();
  }

  // ---------------------------------------------------------------- the actions
  function act(t) {
    if (!on) return false;
    if (t.act === 'broom') {
      if (held) { held = false; ctx.setPaw(null); showHeld(); sfx.drop(); return true; }
      if (ctx.heldToy()) { sfx.no(); ctx.shakeHead(); return true; }
      held = true; showHeld(); sfx.pop();
      return true;
    }
    if (t.act !== 'print' || !held) return false;
    const pr = [...marks.keys()].find((p) => marks.get(p).thing === t), m = pr && marks.get(pr);
    if (!m) return true;
    ctx.faceThing(t); strokeT = 0; sfx.brush();
    m.passes++;
    const P = V.print, k = Math.min(1, m.passes / T().HOUSE.SWEEP_PASSES);
    m.mesh.userData.mat.opacity = P.opacity * (1 - k * (1 - P.fadeTo));
    if (m.passes < T().HOUSE.SWEEP_PASSES) return true;
    const r = sweepPrint(S(), pr, T());
    dropMark(pr); puff(pr.x, pr.z);
    ctx.persist();
    if (r.clean) {
      if (r.hearts) ctx.flyHearts(r.hearts, ...Object.values(ctx.toScreen(pr.x, Y + 1.5, pr.z)));
      sparkle(pr.x, 1.0, pr.z); sfx.heart();
      voice.say('v.sweep');
      ctx.levelDone({ stars: 0 });
    }
    return true;
  }
  const printNear = () => [...marks.keys()].some((p) => Math.hypot(p.x - ctx.walker.x, p.z - ctx.walker.z) <= T().REACH);
  // The cat is about to use something else: the broom goes back on its hook by itself.
  function putBy(t) {
    if (!on || !held || BROOM_ACTS.includes(t.act)) return;
    held = false; ctx.setPaw(null); showHeld();
  }
  function active(t) {
    if (!on) return true;
    if (held) return BROOM_ACTS.includes(t.act) || ctx.meant(t) || !printNear();
    return t.act !== 'print';
  }
  const ICONS = { broom: '🧹', print: '🧹' };
  function icon(t) { return on && (t.act === 'broom' || (t.act === 'print' && held)) ? ICONS[t.act] : ''; }

  // ---------------------------------------------------------------- the frame
  function step(dt, dtMs) {
    if (!on) return;
    const w = ctx.walker, d = last ? Math.hypot(w.x - last.x, w.z - last.z) : 0;
    last = { x: w.x, z: w.z };
    if (S().house.muddy && d < 1) {                    // a jump (a door, a reload) is not walking
      walked += d;
      if (walked >= T().HOUSE.PRINT_GAP) {
        walked = 0; left = !left;
        const h = w.heading, s = left ? 0.12 : -0.12;
        const pr = addPrint(S(), ctx.isl.id, w.x + Math.cos(h) * s, w.z - Math.sin(h) * s, T());
        if (pr) { drawPrint(pr, h); ctx.persist(); }
      }
    }
    if (strokeT >= 0) {
      const k = Math.min(1, (strokeT += dtMs) / V.stroke.ms);
      pawBroom.rotation.z = 0.35 + Math.sin(Math.PI * 2 * k) * V.stroke.swing;
      if (k >= 1) { strokeT = -1; pawBroom.rotation.z = 0.35; }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i], P = V.puff, k = Math.min(1, (p.t += dtMs) / P.ms);
      p.g.children.forEach((m, j) => { const a = (j / p.g.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.r * k, k * P.rise, Math.sin(a) * P.r * k); m.scale.setScalar(Math.max(0.001, 1 - k * 0.6)); });
      p.g.userData.mat.opacity = 0.9 * (1 - k);
      if (k >= 1) { p.g.parent?.remove(p.g); p.g.userData.mat.dispose(); puffs.splice(i, 1); }
    }
    if (burstT >= 0) {
      const k = Math.min(1, (burstT += dtMs) / V.burst.ms);
      burst.visible = k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * V.burst.r * k, k * V.burst.rise, Math.sin(a) * V.burst.r * k); m.scale.setScalar(Math.max(0.001, 1.5 * Math.sin(Math.PI * k))); });
      if (k >= 1) burstT = -1;
    }
  }

  return {
    placed, act, active, putBy, icon, step,
    get held() { return held; },
    get test() {
      return { on, held, muddy: S().house.muddy, prints: [...marks.entries()].map(([p, m]) => ({ f: p.f, x: p.x, z: p.z, id: m.thing.id, passes: m.passes })), saved: S().house.prints.length };
    },
  };
}
