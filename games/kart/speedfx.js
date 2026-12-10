// Block Kart - the going-fast effect (round 3). Presentation only; it reads the sim and never feeds back.
//  - SpeedLines: white lines streaming in from the screen edges, drawn on a 2D canvas that sits under the HUD and the
//    touch buttons (z-index in style.css), with the middle of the screen kept clear for the kart.
//  - KartStreaks: short glowing streaks behind each kart, one small additive mesh per kart, made once per page.
//  - strengthOf(k, race): 0..1, how far over normal top speed a kart is (with a floor while a boost is running).
// The camera FOV widening lives in game.js's updateCamera (FX.fovBoost).
import * as THREE from '../../vendor/three.module.js';
import { TUNING } from './sim.js';

export const FX = {
  lines: 46,                 // speed lines on screen at full strength
  inner: 0.62, outer: 1.5,   // where a line ends / starts: share of the half screen (ellipse); the middle stays clear
  travel: 1.6,               // a line's trip inward per second, in those units
  len: [0.16, 0.42],         // line length at low / full strength
  width: [1.5, 4.5],         // px
  alpha: 0.75,
  centreY: 0.44,             // the point lines run towards (share of the height): where the road vanishes
  boostFloor: 0.35,          // strength while any boost runs, even before the kart is over top speed
  attack: 6, release: 2.2,   // per second: how fast the strength follows its target up / down
  fovBoost: 9,               // degrees wider at full strength
  streakLen: [1.2, 5.0],     // m, kart streak length at low / full strength
  streakAlpha: 0.85,
  slipEvery: 0.03,           // s between wind specks while a slipstream charges (player); computer karts a third as often
};

// 0..1 for a kart: over normal top speed (x the speed class) up to the boost pad's speed = 1; while a boost runs, at
// least FX.boostFloor (a rocket start begins at standstill).
export function strengthOf(k, race) {
  const top = TUNING.topSpeed * race.speedMul;
  const over = Math.max(0, Math.min(1, (k.speed / top - 1) / (TUNING.boostMul - 1)));
  const boosting = k.boostT > 0 || k.pu === 'zoom' || k.barOn;
  return k.falling ? 0 : boosting ? Math.max(FX.boostFloor, over) : over;
}

export class SpeedLines {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d');
    this.s = 0; this.drawn = false;
    this.L = Array.from({ length: FX.lines }, (_, i) => ({ a: (i / FX.lines) * Math.PI * 2 + Math.random() * 0.12, t: Math.random(), v: 0.8 + Math.random() * 0.5, w: Math.random() }));
    this.resize();
  }
  resize() { this.cv.width = window.innerWidth; this.cv.height = window.innerHeight; this.drawn = true; }
  // target 0..1; draws a frame (or clears once when it falls to nothing)
  update(target, dt) {
    const k = target > this.s ? FX.attack : FX.release;
    this.s += (target - this.s) * Math.min(1, dt * k);
    if (this.s < 0.02) { this.s = 0; if (this.drawn) { this.c.clearRect(0, 0, this.cv.width, this.cv.height); this.drawn = false; } return; }
    const c = this.c, W = this.cv.width, H = this.cv.height, cx = W / 2, cy = H * FX.centreY, s = this.s;
    c.clearRect(0, 0, W, H);
    c.lineCap = 'round'; c.strokeStyle = '#ffffff';
    const len = FX.len[0] + (FX.len[1] - FX.len[0]) * s;
    for (const l of this.L) {
      l.t += dt * FX.travel * l.v * (0.6 + 0.6 * s);
      if (l.t > 1) { l.t -= 1; l.a = Math.random() * Math.PI * 2; l.w = Math.random(); }
      if (l.w > 0.35 + 0.65 * s) continue; // fewer lines at low strength
      const r0 = FX.outer - (FX.outer - FX.inner) * l.t, r1 = Math.max(FX.inner, r0 - len);
      const ca = Math.cos(l.a), sa = Math.sin(l.a);
      c.globalAlpha = FX.alpha * s * Math.min(1, l.t * 4) * Math.min(1, (1 - l.t) * 5);
      c.lineWidth = FX.width[0] + (FX.width[1] - FX.width[0]) * s * (0.5 + l.w * 0.5);
      c.beginPath(); c.moveTo(cx + ca * r0 * W * 0.5, cy + sa * r0 * H * 0.5); c.lineTo(cx + ca * r1 * W * 0.5, cy + sa * r1 * H * 0.5); c.stroke();
    }
    c.globalAlpha = 1;
    this.drawn = true;
  }
  get strength() { return this.s; }
}

// Four streaks per kart (two low by the back wheels, two high off the back corners), one mesh, fading backwards.
let GEO = null;
function streakGeo() {
  if (GEO) return GEO;
  const rows = [[-1.0, 0.45, 0.34], [1.0, 0.45, 0.34], [-0.75, 1.35, 0.16], [0.75, 1.35, 0.16]]; // x, y, width
  const pos = [], uv = [], idx = [];
  rows.forEach(([x, y, w], r) => {
    const b = r * 4;
    pos.push(x - w / 2, y, 0, x + w / 2, y, 0, x - w / 2, y, -1, x + w / 2, y, -1); // z 0 at the kart's back, -1 = full length
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  });
  GEO = new THREE.BufferGeometry();
  GEO.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  GEO.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  GEO.setIndex(idx);
  return GEO;
}
export class KartStreaks {
  constructor(scene, n = 8) {
    this.items = [];
    for (let i = 0; i < n; i++) {
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { k: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float k; varying vec2 vUv; void main() { float a = k * (1.0 - vUv.y) * (1.0 - vUv.y) * (1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0)); gl_FragColor = vec4(mix(vec3(0.75, 0.95, 1.0), vec3(1.0), 1.0 - vUv.y) * a, a); }',
      });
      mat.toneMapped = false;
      const m = new THREE.Mesh(streakGeo(), mat);
      m.frustumCulled = false; m.visible = false; m.renderOrder = 5; m.userData.noToon = true;
      scene.add(m);
      this.items.push(m);
    }
  }
  // per kart: position behind it, length and brightness from its strength
  update(race, strengths) {
    for (let i = 0; i < this.items.length; i++) {
      const m = this.items[i], k = race && race.karts[i], s = k ? strengths[i] : 0;
      m.visible = s > 0.04;
      if (!m.visible) continue;
      const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
      m.position.set(k.x - sh * 1.9, k.y, k.z - ch * 1.9);
      m.rotation.set(0, k.heading, 0);
      m.scale.set(1, 1, FX.streakLen[0] + (FX.streakLen[1] - FX.streakLen[0]) * s);
      m.material.uniforms.k.value = FX.streakAlpha * Math.min(1, s * 1.6);
    }
  }
}
