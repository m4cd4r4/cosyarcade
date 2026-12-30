// Pebble Isle - the silly half of Critter Village (the audit, items 15 and 27), called by villagegame.js.
//   makeKeeps   what each critter does with the things given for its odd wishes (critsim.js `kept`): the quokka stacks them, the
//               kookaburra lays them in a ring, the emu plants them and they grow on stalks, the kangaroo juggles, the magpie
//               sorts them by colour, the goanna balances them on its back, the swan floats them on its pond
//   makePond    the cat wades in the pond, comes out wet and dark, shakes itself dry and is a puffball for a while
import * as THREE from '../../vendor/three.module.js';

export const KEEPS = {
  size: 1.2, popMs: 700, side: 2.3,         // how big a kept thing is beside the paw's; how long it takes to land; how far to the side of the porch they are kept
  hue: ['tomato', 'apple', 'tulip', 'carrot', 'orange', 'pumpkin', 'sunflower', 'pear', 'lettuce'],      // the magpie's order
};
export const POND = {
  waitMs: 420, shakeMs: 950, wag: 0.42, rate: 34,      // out of the water this long, then a shake: how long, how far, how fast
  puffMs: 7000, drops: 26, splashMs: 430,              // a puffball for this long after; the drops flung off; a splash this often while wading
};

// Where thing i of n goes, from the porch (x right, y up from the ground, z to the viewer): { x, y, z, turn }
const SIDE = KEEPS.side, ring = (i, n, t, r) => { const a = (i / Math.max(n, 3)) * Math.PI * 2 + t; return [Math.cos(a) * r, Math.sin(a) * r]; };
const WAYS = {
  quokka: (i, n, t) => ({ x: SIDE + Math.sin(t * 1.4 + i * 0.5) * 0.035 * i, y: i * 0.68, z: 0.3 }),
  kookaburra: (i, n, t) => { const [x, z] = ring(i, n, 0.4, 0.95); return { x: SIDE + 0.25 + x, y: Math.max(0, Math.sin(t * 3 - i * 1.1)) * 0.12, z: 0.2 + z }; },
  emu: (i, n, t) => ({ x: SIDE + (i % 3) * 1.1 - 0.2, y: 1.05 + (i % 2) * 0.4, z: (i < 3 ? 0.8 : -0.6), roll: Math.sin(t * 1.2 + i) * 0.09, stalk: true }),
  kangaroo: (i, n, t) => { const [x, y] = ring(i, n, t * 1.9, 1.05); return { x: SIDE + 0.5 + x, y: 1.6 + y, z: 0.3, roll: t * 2 + i }; },
  magpie: (i, n) => ({ x: SIDE - 0.5 + (i % 3) * 0.98, y: 0, z: 0.9 - Math.floor(i / 3) * 1.05 }),
  goanna: (i, n, t) => ({ back: 0.55 - i * 0.5, y: Math.abs(Math.sin(t * 2.1 + i * 0.7)) * 0.03 }),
  swan: (i, n, t) => { const [x, z] = ring(i, n, t * 0.22, 1.5); return { pond: true, x, z, y: Math.sin(t * 1.6 + i * 1.3) * 0.05 - 0.12, roll: Math.sin(t * 1.1 + i) * 0.16 }; },
};

// ctx: scene, thing(k) -> { mesh, size }, groundY, state, pond() -> the pond's place or null
export function makeKeeps(ctx) {
  const all = new Map(), stalkGeo = new THREE.CylinderGeometry(0.05, 0.07, 1, 7).translate(0, -0.5, 0), stalkMat = new THREE.MeshLambertMaterial({ color: 0x5aa04a });
  const bounce = (k) => (k >= 1 ? 1 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2));
  // One critter's things as the save says; `pop`: a new one lands with a bounce
  function sync(c, pop = false) {
    const kept = ctx.state.village.residents[c.id]?.kept || [], sig = kept.join(); let g = all.get(c.id);
    if (!g) { g = new THREE.Group(); g.userData = { sig: '', items: [], c }; ctx.scene.add(g); all.set(c.id, g); }
    if (g.userData.sig === sig) return;
    g.clear();
    const order = c.id === 'magpie' ? [...kept].sort((a, b) => KEEPS.hue.indexOf(a) - KEEPS.hue.indexOf(b)) : kept, last = kept[kept.length - 1];
    let fresh = pop ? order.lastIndexOf(last) : -1;
    g.userData.items = order.map((k, i) => {
      const { mesh, size } = ctx.thing(k), hold = new THREE.Group(); mesh.scale.setScalar(size * KEEPS.size); hold.add(mesh);
      if (WAYS[c.id](i, order.length, 0).stalk) { const s = new THREE.Mesh(stalkGeo, stalkMat); s.castShadow = true; hold.add(s); hold.userData.stalk = s; }
      hold.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
      g.add(hold); return { hold, age: i === fresh ? 0 : KEEPS.popMs };
    });
    g.userData.sig = sig;
  }
  function step(dtMs, t) {
    for (const g of all.values()) {
      const { items, c } = g.userData, p = c.q.p, way = WAYS[c.id], base = ctx.groundY(p.x, p.z), pond = ctx.pond();
      items.forEach((it, i) => {
        it.age = Math.min(KEEPS.popMs, it.age + dtMs);
        const w = way(i, items.length, t), k = it.age / KEEPS.popMs, s = Math.max(0.001, bounce(k)), h = it.hold;
        if (w.back !== undefined) h.position.set(p.x + Math.sin(c.heading) * w.back, base + c.mesh.position.y + (c.h - c.porch) * 0.66 + w.y, p.z + Math.cos(c.heading) * w.back);
        else if (w.pond && pond) h.position.set(pond.x + w.x, pond.level + w.y, pond.z + w.z);
        else { const x = p.x + (w.x ?? SIDE), z = p.z + (w.z ?? 0); h.position.set(x, ctx.groundY(x, z) + w.y * (w.stalk ? s : 1) + (1 - k) * (w.stalk ? 0 : 1.6), z); }
        h.rotation.z = w.roll || 0; h.scale.setScalar(s);
        if (h.userData.stalk) h.userData.stalk.scale.y = w.y;
      });
    }
  }
  function clear() { for (const g of all.values()) ctx.scene.remove(g); all.clear(); }
  return { sync, step, clear, seen: () => [...all.entries()].map(([id, g]) => ({ id, n: g.userData.items.length })) };
}

// ctx: scene, catBody (the cat's model), sfx.splash(at), groundY, pond() -> { x, z, r, level } or null
export function makePond(ctx) {
  const geo = new THREE.SphereGeometry(0.07, 7, 5), mat = new THREE.MeshBasicMaterial({ color: 0xbfe6fb }), drops = new THREE.InstancedMesh(geo, mat, POND.drops), M = new THREE.Matrix4();
  drops.visible = false; drops.frustumCulled = false; ctx.scene.add(drops);
  let wet = false, was = null, dryMs = 0, shake = -1, puff = 0, splash = 0, fly = null;
  const fur = () => ctx.catBody.userData.fur, body = () => ctx.catBody.userData.body;
  function fling(x, y, z, n, up, out) {
    fly = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + (i % 3) * 0.4, v = out * (0.7 + ((i * 7) % 10) / 16); return { x, y: y + ((i * 5) % 7) * 0.08, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.6 + ((i * 3) % 8) / 10) }; });
    drops.count = n; drops.visible = true;
  }
  function step(dt, dtMs, cat) {
    const P = ctx.pond(), inside = !!P && Math.hypot(cat.x - P.x, cat.z - P.z) < P.r - 0.5, y = ctx.groundY(cat.x, cat.z), moving = !!was && Math.hypot(cat.x - was.x, cat.z - was.z) > 0.5 * dt;
    was = { x: cat.x, z: cat.z };
    if (inside) {
      if (!wet) { wet = true; puff = 0; fling(cat.x, P.level, cat.z, 14, 3.4, 1.6); ctx.sfx.splash(cat); splash = 0; }
      dryMs = 0; shake = -1;
      if (moving && (splash += dtMs) > POND.splashMs) { splash = 0; fling(cat.x, P.level, cat.z, 8, 2.2, 1.1); ctx.sfx.splash(cat); }
    } else if (wet && !moving && shake < 0 && (dryMs += dtMs) > POND.waitMs) { shake = 0; ctx.sfx.splash(cat); fling(cat.x, y + 1.1, cat.z, POND.drops, 3.2, 3.6); }
    if (shake >= 0) {
      const k = (shake += dtMs) / POND.shakeMs;
      body().rotation.z = k < 1 ? Math.sin((shake / 1000) * POND.rate) * POND.wag * Math.sin(Math.min(1, k) * Math.PI) : 0;
      if (k >= 1) { shake = -1; wet = false; puff = POND.puffMs; }
    }
    if (puff > 0) puff -= dtMs;
    if (fur()) { fur().wet(wet && shake < POND.shakeMs * 0.5 ? 1 : 0); fur().puff(puff > 0 ? 1 : 0); }
    if (fly) {
      let any = false;
      fly.forEach((d, i) => { d.vy -= 12 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const up = d.y > ctx.groundY(d.x, d.z) - 0.1; any = any || up; drops.setMatrixAt(i, M.makeScale(up ? 1 : 0, up ? 1 : 0, up ? 1 : 0).setPosition(d.x, d.y, d.z)); });
      drops.instanceMatrix.needsUpdate = true; if (!any) { fly = null; drops.visible = false; }
    }
  }
  // off the island: dry, brushed and still
  function clear() { wet = false; was = null; shake = -1; puff = 0; fly = null; drops.visible = false; body().rotation.z = 0; if (fur()) { fur().wet(0); fur().puff(0); } }
  return { step, clear, get wet() { return wet; }, get puffed() { return puff > 0; }, get shaking() { return shake >= 0; } };
}

// The cast's magpie is made in mid swoop. At home it stands: wings folded along its back, chest up, on two legs; it looks about, and
// flaps only when it hops for joy.
export function perch(mesh) {
  const u = mesh.userData; if (u.critter !== 'magpie') return;
  const legs = new THREE.MeshLambertMaterial({ color: 0x2a2a33 }), fold = (k) => u.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(0, s * (1.3 - 1.3 * k), s * (0.12 + k * Math.sin(performance.now() / 45) * 0.7)); w.scale.x = 0.72 + 0.28 * k; });
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 7), legs); l.position.set(s * 0.17, -0.62, -0.02); const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), legs); f.scale.set(0.9, 0.4, 1.5); f.position.set(s * 0.17, -0.86, 0.06); mesh.add(l, f); }
  u.body.rotation.x = -0.5; u.head.rotation.x = 0.42; fold(0);
  u.tick = (t, hop = 0) => { fold(hop); u.head.rotation.y = Math.sin(t * 0.9) * 0.35 + (Math.sin(t * 0.37) > 0.7 ? 0.3 : 0); u.head.rotation.z = Math.sin(t * 0.61) * 0.2; };
}

// ---------------------------------------------------------------- the pictures of an odd wish: a splat of the colour, a ball, a flower
const svg = (body) => `<svg viewBox="0 0 48 48" width="1em" height="1em" style="vertical-align:-0.12em" aria-hidden="true">${body}</svg>`;
const splat = (hex, dark) => svg(`<path d="M24 4 C29 4 29 11 33 12 C38 13 42 9 44 14 C46 19 39 21 40 26 C41 31 46 34 42 38 C38 42 34 37 30 39 C26 41 27 46 22 45 C17 44 19 38 15 36 C10 34 5 38 3 33 C1 28 8 27 8 22 C8 17 3 14 7 10 C11 6 15 11 19 9 C22 8 20 4 24 4 Z" fill="${hex}" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/><path d="M15 18 Q18 14 23 14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`);
export const ODD_ICONS = {
  'is-red': splat('#ef3e3a', '#8f1a1f'), 'is-orange': splat('#ff9a2e', '#a65208'), 'is-green': splat('#7cc24a', '#3b6e1d'),
  'is-round': svg('<circle cx="24" cy="24" r="18.5" fill="#fff" stroke="#1b2a49" stroke-width="4.5"/><path d="M13 21 A12 12 0 0 1 21 12.6" fill="none" stroke="#b9c6dc" stroke-width="4" stroke-linecap="round"/>'),
  'is-flower': svg(`${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="24" cy="12.5" rx="7.4" ry="9" fill="#fdf6e6" stroke="#1b2a49" stroke-width="2.4" transform="rotate(${a} 24 24)"/>`).join('')}<circle cx="24" cy="24" r="5.6" fill="#ffc944" stroke="#1b2a49" stroke-width="2.4"/>`),
};
