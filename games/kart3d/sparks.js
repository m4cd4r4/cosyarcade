// kart3d: the slide's sparks and the boost's flames, drawn in code (docs/kart3d/PROJECT-PLAN.md, "Built in code").
// Sparks fly from the back wheels while the kart slides: pale dust before 1 s, blue from 1 s, orange from 2 s (the
// sim's slide tier). Two flames burn behind the kart while it has boost left. One Points draw for every spark and
// one mesh for both flames, so the effects add two draw calls at most.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

export const FX = {
  count: 200,                          // sparks alive at most
  rate: [30, 85, 110, 150],            // sparks a second from each back wheel, by tier (dust, blue, orange, purple: drift.js)
  colours: ['#fff1c9', '#1e9bff', '#ff7300', '#b14dff'],
  life: 0.34, size: 0.6, lift: 0.15,   // seconds; metres across; metres over the road where they start
  keep: 0.85, out: 5, back: 3, up: 4.5, gravity: 16, // share of the kart's own movement a spark keeps; m/s outwards, back, up
  snap: 60,                            // m/s: a faster move is a set-back or a test putting the kart somewhere, not driving
  flame: { length: 1.9, radius: 0.34, core: 0.55, apart: 0.42, up: 0.62, back: 1.25, flicker: 0.35, // metres
    colours: ['#ff6a1a', '#ffe36e'] },
};

function dotTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const c = cv.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(cv);
}

// A cone along -z (the kart's back), its base at z = 0, coloured by vertex.
function flameCone(r, len, colour, x) {
  const g = new THREE.ConeGeometry(r, len, 10, 1, true).rotateX(-Math.PI / 2).translate(x, 0, -len / 2);
  const c = new THREE.Color(colour), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
}

// scene: the three.js scene; kart: buildKart's { root, wheels }. Returns { update(dt, simKart, drawnAt), state, flames,
// points }, where drawnAt is where the kart is drawn this frame (between two sim steps), so the sparks move with what is
// seen. flames and points are the two drawn objects: the look marks the flames for bloom (P1b), the check hides both.
export function createSlideFx(scene, kart) {
  const N = FX.count, pos = new Float32Array(N * 3).fill(-999), col = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3), life = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: FX.size, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false }));
  points.frustumCulled = false; // the sparks move every frame; their bounds are never stale this way
  scene.add(points);
  const tints = FX.colours.map((h) => new THREE.Color(h));
  const backWheels = kart.wheels.filter((w) => !w.name.includes('front'));
  const F = FX.flame;
  const flames = new THREE.Mesh(mergeGeometries([-1, 1].flatMap((s) => [flameCone(F.radius, F.length, F.colours[0], s * F.apart), flameCone(F.radius * F.core, F.length * 0.7, F.colours[1], s * F.apart)])),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  flames.position.set(0, F.up, -F.back);
  flames.visible = false;
  kart.root.add(flames);
  const w = new THREE.Vector3();
  let next = 0, due = 0, live = 0, tier = -1, lastX = null, lastZ = 0;

  // A spark at a back wheel, carried on with the kart's own movement (mx, mz in m/s), flung out of the slide and back.
  function spawn(k, at, mx, mz) {
    const i = next; next = (next + 1) % N;
    const fx = Math.sin(k.heading), fz = Math.cos(k.heading), lx = fz, lz = -fx; // forward, and the kart's left
    const out = k.slide.dir * FX.out * (0.4 + 0.6 * Math.random()), back = FX.back * Math.random();
    pos[i * 3] = at.x; pos[i * 3 + 1] = k.y + k.hop + FX.lift; pos[i * 3 + 2] = at.z;
    vel[i * 3] = mx * FX.keep - fx * back + lx * out + (Math.random() - 0.5);
    vel[i * 3 + 1] = FX.up * (0.5 + Math.random());
    vel[i * 3 + 2] = mz * FX.keep - fz * back + lz * out + (Math.random() - 0.5);
    tints[k.slide.tier].toArray(col, i * 3);
    life[i] = FX.life * (0.6 + 0.4 * Math.random());
  }

  return {
    flames, points,
    update(dt, k, at = k) {
      live = 0;
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (life[i] <= 0) { pos[i * 3 + 1] = -999; continue; }
        vel[i * 3 + 1] -= FX.gravity * dt;
        for (let a = 0; a < 3; a++) pos[i * 3 + a] += vel[i * 3 + a] * dt;
        live++;
      }
      tier = k.slide.on ? k.slide.tier : -1;
      let mx = 0, mz = 0;
      if (lastX !== null && dt > 0) { mx = (at.x - lastX) / dt; mz = (at.z - lastZ) / dt; if (Math.hypot(mx, mz) > FX.snap) mx = mz = 0; }
      lastX = at.x; lastZ = at.z;
      if (k.slide.on && dt > 0) {
        due += FX.rate[k.slide.tier] * backWheels.length * dt;
        for (; due >= 1; due--) { const wh = backWheels[Math.floor(Math.random() * backWheels.length)]; spawn(k, wh.getWorldPosition(w), mx, mz); live++; }
      } else due = 0;
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      flames.visible = k.boost > 0 || k.pu === 'zoom';
      if (flames.visible) { const f = 1 + F.flicker * (Math.random() - 0.5); flames.scale.set(1 / Math.sqrt(f), 1 / Math.sqrt(f), f); }
    },
    // what is drawn now (tests/kart3d.mjs): sparks alive, the tier they are spawning in (-1: none), flames shown
    get state() { return { sparks: live, tier, flames: flames.visible }; },
  };
}
