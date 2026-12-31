// kart3d: the fill drawn (docs/kart3d/PROJECT-PLAN.md, "The fill: one last try"): coins, boost pads, bubbles with the power-up
// they hold, puddles, the Shield's shell, the Magnet's rings, the running power-up's picture over its kart, and the sparkles.
// Copied and adapted from Block Kart (games/kart/coins.js, pads.js, bubbles.js; nothing is imported from it). Everything
// here reads the sim (race.fill, k.pu) and never feeds back. Art is code.
// Every kind is one draw call however many there are (the coins and the big coins one more each, for their shadows), so the
// whole fill adds at most fourteen. Things further than VIS.far or behind the camera are left out of the frame.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { POWER, POWERUPS } from './power.js';
import { rowAt } from './graph.js';
import { PU_COLOUR, drawPowerIcon } from './power-icon.js';

export const VIS = {
  far: 260, behind: 12,                              // metres: further ahead than this, or this far behind the camera, is not drawn
  coin: { radius: 1.05, thick: 0.36, gold: '#ffc400', rim: '#ffdd55', star: '#e39a00', shine: '#ffffff', emissive: '#b87a00', spin: 3, bob: 0.18, bobSpeed: 3 },
  big: { size: 2.1, ink: '#1b2a49', rock: 0.6, rate: 2.2, disc: 1.9 }, // a big coin: times a coin's size, the colour of its "10", how far it rocks (rad) and how fast (1/s), facing the camera; times a coin's light
  purse: { up: 3.5, ring: 1.15, size: 0.62, turn: 2 }, // coins a rival carries: metres over the kart and round it, times a coin's size, rad/s
  disc: { radius: 1.7, colour: '#ffd21f', opacity: 0.5, lift: 0.09 }, // the soft light on the road under a coin
  pad: { lift: 0.07, chevrons: 2, depth: 0.9, thick: 0.34, inner: 0.74, scroll: 1.3, pulse: 5, halo: [1.45, 1.3], haloStrength: 0.85, // copied numbers
    inlay: '#16213d', inlayHi: '#23407a', chevron: '#ffd21f', hot: '#fff7c2' },
  bubble: { radius: 1.95, bob: 0.25, bobSpeed: 1.7, grow: 0.5, icon: 2.3, spin: 0.9, tint: 0.75 },
  badge: { up: 4.1, size: 1.9, pop: 0.4, bob: 0.18, blink: 1.1 }, // the running power-up over its kart; it blinks in its last second
  shield: { radius: 2.7, up: 1.1 },
  ring: { from: 2.2, period: 0.9, n: 2, opacity: 0.8, up: 0.3 },  // the Magnet's rings run out to its reach (POWER.magnetRadius)
  puddle: { scale: 1.15, lift: 0.1, pop: 0.3, fade: 2.5 },
  dots: 260,                                         // sparkles alive at most
  pop: ['#ff4d6d', '#ffb703', '#ffee32', '#4ade80', '#38bdf8', '#a78bfa', '#ff8ad8', '#ffffff'],
  gold: ['#ffd21f', '#fff3a8', '#ffffff'], water: ['#2f9bff', '#9fd8ff', '#ffffff'],
};

const f = (n) => n.toFixed(3);
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const easeOutBack = (t) => { const c = 1.9, x = t - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
const shader = (o) => Object.assign(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o }), { toneMapped: false });
const inst = (name, size, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); return [name, a]; };

function paint(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
  const c = new THREE.Color(hex), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
}
// A thick gold coin: a raised rim, a star stamped on both faces, a white shine along the rim.
function starShape(R) {
  const star = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? R * 0.26 : R * 0.6; star[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  star.closePath();
  return [star];
}
// "10", for a big coin: a 1 with a flag, and a ring.
function tenShape(R) {
  const one = new THREE.Shape([[-0.42, -0.45], [-0.2, -0.45], [-0.2, 0.47], [-0.36, 0.47], [-0.62, 0.27], [-0.5, 0.12], [-0.42, 0.18]].map(([x, y]) => new THREE.Vector2(x * R, y * R)));
  const nought = new THREE.Shape(), hole = new THREE.Path();
  nought.absellipse(0.25 * R, 0.01 * R, 0.35 * R, 0.47 * R, 0, Math.PI * 2); hole.absellipse(0.25 * R, 0.01 * R, 0.13 * R, 0.26 * R, 0, Math.PI * 2);
  nought.holes.push(hole);
  return [one, nought];
}
function coinGeometry(stamp = starShape, ink = VIS.coin.star) {
  const V = VIS.coin, R = V.radius, H = V.thick;
  const parts = [paint(new THREE.CylinderGeometry(R * 0.86, R * 0.86, H, 22).rotateX(Math.PI / 2), V.gold), paint(new THREE.TorusGeometry(R * 0.88, H * 0.42, 6, 22).scale(1, 1, 1.25), V.rim)];
  for (const sg of [-1, 1]) {
    const s = new THREE.ExtrudeGeometry(stamp(R), { depth: 0.07, bevelEnabled: false });
    if (sg < 0) s.rotateY(Math.PI);
    parts.push(paint(s.translate(0, 0, sg * (H / 2 - 0.01)), ink));
    parts.push(paint(new THREE.TorusGeometry(R * 0.9, 0.06, 4, 8, Math.PI * 0.55).rotateZ(Math.PI * 0.55).translate(0, 0, sg * H * 0.5), V.shine));
  }
  return mergeGeometries(parts);
}
function softDot() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}
// Every pad (or its halo) as one mesh that follows the road's bends and dips: a strip over each pad's own stretch, uv 0 to 1
// across it and along it, the way to go being up. grow: how much wider and longer than the pad.
export function padGeometry(track, pads, [wide, long], lift) {
  const pos = [], uv = [], idx = [];
  for (const p of pads) {
    const R = p.r ? track.graph.ribbons[p.r] : track.ribbons[0], n = Math.ceil((2 * p.half * long) / R.step), i0 = Math.round((p.d - p.half * long) / R.step), b = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const s = R.samples[rowAt(R, i0 + i)];
      for (const k of [-1, 1]) { const lat = p.lat + k * p.hw * wide; pos.push(s.x - Math.cos(s.h) * lat, s.y + lift, s.z + Math.sin(s.h) * lat); uv.push((k + 1) / 2, i / n); }
      if (i < n) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ the shaders
const colour = (hex) => ({ value: new THREE.Color(hex) });
function padMaterials(time) {
  const V = VIS.pad, [hx, hz] = V.halo;
  const body = shader({
    transparent: false, depthWrite: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { time, inlay: colour(V.inlay), inlayHi: colour(V.inlayHi), chev: colour(V.chevron), hot: colour(V.hot) }, vertexShader: VERT,
    fragmentShader: `uniform float time; uniform vec3 inlay, inlayHi, chev, hot; varying vec2 vUv;
      void main() {
        float pulse = 0.5 + 0.5 * sin(time * ${f(V.pulse)});
        float a = abs(vUv.x - 0.5) * 2.0;                                                   // 0 on the centre line, 1 at the edge
        float s = vUv.y * ${f(V.chevrons)} - time * ${f(V.scroll)} + a * ${f(V.depth)};     // arms sweep back, the tip points the way to go
        float dist = abs(fract(s) - 0.5), aa = fwidth(vUv.y * ${f(V.chevrons)} + a * ${f(V.depth)}) * 1.2, half_ = ${f(V.thick / 2)};
        float mask = 1.0 - smoothstep(${f(V.inner - 0.03)}, ${f(V.inner + 0.03)}, a);
        float band = (1.0 - smoothstep(half_ - aa, half_ + aa, dist)) * mask;
        float bleed = (1.0 - smoothstep(half_, half_ + 0.2, dist)) * mask, core = (1.0 - smoothstep(half_ * 0.25, half_ * 0.6, dist)) * mask;
        vec3 c = mix(inlay, inlayHi, (1.0 - a) * 0.6) + chev * bleed * (0.25 + 0.2 * pulse);
        c = mix(mix(c, chev, band), hot, core * (0.55 + 0.45 * pulse));
        gl_FragColor = vec4(mix(c, chev * (0.9 + 0.2 * pulse), smoothstep(${f(V.inner + 0.1)}, ${f(V.inner + 0.14)}, a)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const halo = shader({
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    uniforms: { time, glow: colour(V.chevron) }, vertexShader: VERT,
    fragmentShader: `uniform float time; uniform vec3 glow; varying vec2 vUv;
      void main() {
        vec2 inr = vec2(${f(1 / hx)}, ${f(1 / hz)});                                        // the pad's own edge inside the halo
        float d = length(max((abs(vUv - 0.5) * 2.0 - inr) / (1.0 - inr), 0.0));             // 0 at that edge, 1 at the halo's
        if (d <= 0.0 || d >= 1.0) discard;
        float k = pow(1.0 - d, 2.2) * ${f(V.haloStrength)} * (0.75 + 0.25 * sin(time * ${f(V.pulse)}));
        gl_FragColor = vec4(glow * k, k);
        #include <colorspace_fragment>
      }`,
  });
  return { body, halo };
}
// A soap bubble: see-through, a rainbow band inside a bright rim, the sun's highlight, the power-up's colour in the middle.
const bubbleMaterial = (time) => shader({
  uniforms: { time, sun: { value: new THREE.Vector3(0.45, 1, 0.3).normalize() } },
  vertexShader: `attribute vec4 aTint; varying vec3 vN, vV; varying vec4 vTint;
    void main() {
      vTint = aTint;
      vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vV = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: `uniform float time; uniform vec3 sun; varying vec3 vN, vV; varying vec4 vTint;
    void main() {
      vec3 n = normalize(vN), v = normalize(vV);
      float e = 1.0 - abs(dot(n, v));                                                       // 0 in the middle, 1 at the rim
      vec3 rb = 0.5 + 0.5 * cos(6.2831 * (e * 1.7 + time * 0.22 + n.y * 0.6 + vTint.a * 0.11 + vec3(0.0, 0.33, 0.67)));
      float film = smoothstep(0.05, 0.8, e), core = pow(1.0 - e, 1.6);
      vec3 col = mix(mix(vec3(0.78, 0.92, 1.0), rb, 0.7 + film * 0.3), vTint.rgb * 1.15, core * ${f(VIS.bubble.tint)});
      float band = smoothstep(0.7, 0.84, e) * (1.0 - smoothstep(0.9, 0.97, e)), fres = smoothstep(0.9, 1.0, e);
      col = mix(mix(col, rb * 0.5, band * 0.8), vec3(1.0), fres * 0.75);
      float rl = max(dot(reflect(-sun, n), v), 0.0), spec = pow(rl, 70.0) * 1.2, sheen = pow(rl, 7.0) * 0.32;
      float sky = pow(max(dot(reflect(-normalize(vec3(-0.6, 0.45, -0.5)), n), v), 0.0), 26.0) * 0.55;
      col = min(col + spec + sheen + sky, 1.0);
      gl_FragColor = vec4(col, clamp(0.34 + film * 0.3 + e * e * 0.6 + band * 0.55 + fres * 0.4 + spec + sheen * 0.5 + sky + core * ${f(0.18 * VIS.bubble.tint)}, 0.0, 0.96));
      #include <colorspace_fragment>
    }`,
});
const shieldMaterial = (time) => shader({
  uniforms: { time },
  vertexShader: `varying vec3 vN, vV;
    void main() { vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform float time; varying vec3 vN, vV;
    void main() {
      float e = 1.0 - abs(dot(normalize(vN), normalize(vV)));
      gl_FragColor = vec4(mix(vec3(0.12, 0.26, 1.0), vec3(1.0, 0.69, 0.1), smoothstep(0.3, 1.0, e)), (0.14 + e * e * 0.85) * (0.85 + 0.15 * sin(time * 6.0)));
      #include <colorspace_fragment>
    }`,
});
// The five pictures in one row; aCell picks one.
function iconMaterial() {
  const px = 128, cv = document.createElement('canvas'); cv.width = px * POWERUPS.length; cv.height = px;
  POWERUPS.forEach((p, k) => { const one = document.createElement('canvas'); one.width = one.height = px; drawPowerIcon(one.getContext('2d'), px, p); cv.getContext('2d').drawImage(one, k * px, 0); });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return shader({
    uniforms: { map: { value: map } },
    vertexShader: `attribute float aCell; varying vec2 vUv; void main() { vUv = vec2((uv.x + aCell) / ${f(POWERUPS.length)}, uv.y); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() { vec4 c = texture2D(map, vUv); if (c.a < 0.05) discard; gl_FragColor = c;
      #include <colorspace_fragment>
    }`,
  });
}
// A flat shape on a 2 m square, one see-through value (aFade) each. body sets `c` and `a` from p (-1 to 1) and r (its length).
const flat = (time, body, extra = {}) => shader({
  side: THREE.DoubleSide, uniforms: { time }, ...extra,
  vertexShader: 'attribute vec2 aFade; varying vec2 vP, vF; void main() { vP = position.xz; vF = aFade; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float time; varying vec2 vP, vF;
    void main() {
      vec2 p = vP; float r = length(p), a = 0.0; vec3 c = vec3(1.0);
      ${body}
      if (a < 0.01) discard;
      gl_FragColor = vec4(c, a * vF.x);
      #include <colorspace_fragment>
    }`,
});
const PUDDLE = `float g = atan(p.y, p.x), edge = 0.86 + 0.06 * sin(g * 3.0 + vF.y) + 0.05 * sin(g * 5.0 - vF.y * 2.0 + time * 1.5);
      float in_ = 1.0 - smoothstep(edge - 0.03, edge, r), wave = smoothstep(0.75, 1.0, sin(r * 13.0 - time * 5.0)) * (1.0 - r) * 0.8;
      float shine = 1.0 - smoothstep(0.1, 0.16, length((p - vec2(-0.34, 0.34)) * vec2(0.6, 1.4)));
      c = mix(mix(vec3(0.0, 0.09, 0.42), vec3(0.02, 0.36, 1.0), smoothstep(edge, edge - 0.14, r)), vec3(0.75, 0.92, 1.0), max(wave, shine * 0.9));
      a = in_ * 0.88;`;
const RING = 'a = smoothstep(0.84, 0.9, r) * (1.0 - smoothstep(0.96, 1.0, r)); c = mix(vec3(0.78, 0.017, 0.028), vec3(1.0), smoothstep(0.93, 0.96, r) * 0.5);';

// Sparkles: one Points draw. burst(n, x, y, z, speed, life, size, colours) throws n of them out and up.
function createDots() {
  const N = VIS.dots, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), look = new Float32Array(N * 2), vel = new Float32Array(N * 3), life = new Float32Array(N), full = new Float32Array(N), size = new Float32Array(N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aLook', new THREE.BufferAttribute(look, 2));
  const mat = shader({
    uniforms: { high: { value: 600 } },
    vertexShader: 'attribute vec3 aCol; attribute vec2 aLook; uniform float high; varying vec4 vC; void main() { vC = vec4(aCol, aLook.y); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aLook.x * high * projectionMatrix[1][1] * 0.5 / max(0.1, -mv.z); }',
    fragmentShader: `varying vec4 vC;
      void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = (1.0 - smoothstep(0.55, 1.0, r)) * vC.a; if (a < 0.02) discard; gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), (1.0 - smoothstep(0.0, 0.5, r)) * 0.6), a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, mat); points.frustumCulled = false; points.renderOrder = 7; points.visible = false;
  const c = new THREE.Color();
  let next = 0, live = 0;
  return {
    points,
    burst(n, x, y, z, speed, secs, big, colours) {
      for (let k = 0; k < n; k++) {
        const i = next; next = (next + 1) % N;
        const a = Math.random() * Math.PI * 2, u = Math.random() * 1.4 - 0.4, q = Math.sqrt(Math.max(0, 1 - u * u)), v = speed * (0.5 + 0.5 * Math.random());
        pos.set([x, y, z], i * 3); vel.set([Math.cos(a) * q * v, u * v + speed * 0.3, Math.sin(a) * q * v], i * 3);
        c.set(colours[k % colours.length]).toArray(col, i * 3);
        life[i] = full[i] = secs * (0.6 + 0.4 * Math.random()); size[i] = big * (0.6 + 0.4 * Math.random());
      }
    },
    update(dt, high) {
      live = 0; mat.uniforms.high.value = high;
      for (let i = 0; i < N; i++) {
        life[i] = Math.max(0, life[i] - dt);
        const u = full[i] ? life[i] / full[i] : 0;
        look[i * 2] = size[i] * (0.4 + 0.6 * u); look[i * 2 + 1] = Math.min(1, u * 2);
        if (!u) continue;
        live++; vel[i * 3 + 1] -= 9 * dt;
        for (let a = 0; a < 3; a++) pos[i * 3 + a] += vel[i * 3 + a] * dt;
      }
      points.visible = live > 0;
      for (const n of ['position', 'aCol', 'aLook']) g.attributes[n].needsUpdate = true;
    },
    clear() { life.fill(0); live = 0; points.visible = false; },
    get live() { return live; },
  };
}

// ------------------------------------------------------------------ the fill
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _z = new THREE.Vector3(0, 0, 1), _dir = new THREE.Vector3(), STILL = new THREE.Quaternion();
const TINT = Object.fromEntries(POWERUPS.map((p) => [p, new THREE.Color(PU_COLOUR[p])]));

// scene: the three.js scene; track: one with a fill; karts: how many race. Returns { update, event, clear, state }.
export function createPowerVis(scene, track, karts) {
  const F = track.fill, time = { value: 0 }, V = VIS;
  // One instanced mesh of at most n, filled afresh each frame: begin(), add(...) for each, end().
  const many = (geo, mat, n, order, extra = []) => {
    const im = new THREE.InstancedMesh(geo, mat, n), at = Object.fromEntries(extra.map(([name, size]) => inst(name, size, n)));
    for (const [name, a] of Object.entries(at)) geo.setAttribute(name, a);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false; im.renderOrder = order; im.count = 0; im.visible = false; im.raycast = () => {};
    scene.add(im);
    let c = 0;
    return {
      im, begin() { c = 0; },
      add(x, y, z, q, s, sy = s) { im.setMatrixAt(c, _m.compose(_p.set(x, y, z), q, _s.set(s, sy, s))); return c++; },
      set(name, i, ...v) { at[name].array.set(v, i * at[name].itemSize); },
      end() { im.count = c; im.visible = c > 0; if (c) { im.instanceMatrix.needsUpdate = true; for (const a of Object.values(at)) a.needsUpdate = true; } },
      get n() { return c; },
    };
  };
  const C = V.coin, square = () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), sphere = new THREE.SphereGeometry(1, 28, 18);
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: C.emissive, roughness: 0.35, metalness: 0 });
  const coins = many(coinGeometry(), gold, F.coins.length, 0), bigs = many(coinGeometry(tenShape, V.big.ink), gold, Math.max(1, F.coins.filter((c) => c.big).length), 0);
  coins.im.castShadow = bigs.im.castShadow = true;
  const discs = many(square(), Object.assign(new THREE.MeshBasicMaterial({ color: V.disc.colour, map: softDot(), transparent: true, opacity: V.disc.opacity, depthWrite: false, blending: THREE.AdditiveBlending }), { toneMapped: false }), F.coins.length, 2);
  const puddles = many(square(), flat(time, PUDDLE, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), POWER.puddleMax, 2, [['aFade', 2]]);
  const rings = many(square(), flat(time, RING), V.ring.n * karts, 3, [['aFade', 2]]);
  const icons = many(new THREE.PlaneGeometry(1, 1), iconMaterial(), F.bubbles.length + karts, 4, [['aCell', 1]]);
  const bubbles = many(sphere.clone(), bubbleMaterial(time), F.bubbles.length, 5, [['aTint', 4]]);
  const shields = many(sphere, shieldMaterial(time), karts, 5);
  const M = padMaterials(time);
  const pads = new THREE.Mesh(padGeometry(track, F.pads, [1, 1], V.pad.lift), M.body), halo = new THREE.Mesh(padGeometry(track, F.pads, V.pad.halo, V.pad.lift - 0.01), M.halo);
  halo.renderOrder = 2; halo.raycast = () => {};
  scene.add(pads, halo);
  const dots = createDots(); scene.add(dots.points);
  // how the road lies under each coin (none for the coins over a gap)
  const tilt = F.coins.map((c) => (c.arc ? null : new THREE.Quaternion().setFromEuler(_e.set(-Math.atan2(track.heightAt(c.d + 1, c.r) - track.heightAt(c.d - 1, c.r), 2), c.h, 0, 'YXZ'))));
  const roadY = F.coins.map((c) => (c.arc ? 0 : track.heightAt(c.d, c.r)));
  let badges = 0;

  return {
    // race: the sim's; camera: placed for this frame; clock: the page's; at: where each kart is drawn, { x, y, z }; high: the canvas's height
    update(race, camera, clock, dt, at, high) {
      const fill = race.fill;
      time.value = clock;
      camera.getWorldDirection(_dir);
      const seen = (o) => { const x = o.x - camera.position.x, y = o.y - camera.position.y, z = o.z - camera.position.z; return x * x + y * y + z * z < V.far * V.far && x * _dir.x + y * _dir.y + z * _dir.z > -V.behind; };
      const all = [coins, bigs, discs, puddles, rings, icons, bubbles, shields];
      for (const k of all) k.begin();

      fill.coins.forEach((c, i) => {
        if (c.got || !seen(c)) return;
        const y = c.y + Math.sin(clock * C.bobSpeed + i) * C.bob, big = c.home.big;
        if (big) bigs.add(c.x, y, c.z, _q.setFromEuler(_e.set(0, Math.atan2(camera.position.x - c.x, camera.position.z - c.z) + Math.sin(clock * V.big.rate + i) * V.big.rock, 0)), V.big.size);
        else coins.add(c.x, y, c.z, _q.setFromEuler(_e.set(0, clock * C.spin + i * 0.4, 0)), 1);
        if (tilt[i] && c.x === c.home.x && c.z === c.home.z) discs.add(c.x, roadY[i] + V.disc.lift, c.z, tilt[i], V.disc.radius * (big ? V.big.disc : 1));
      });

      const B = V.bubble;
      fill.bubbles.forEach((b, i) => {
        if (b.away > 0 || !seen(b)) return;
        const swell = Math.max(0.01, easeOutBack(Math.min(1, b.age / B.grow))), y = b.y + Math.sin(clock * B.bobSpeed + i * 1.3) * B.bob, t = TINT[b.pu];
        bubbles.set('aTint', bubbles.add(b.x, y, b.z, STILL, swell * B.radius), t.r, t.g, t.b, i);
        icons.set('aCell', icons.add(b.x, y, b.z, _q.copy(camera.quaternion).multiply(_q2.setFromAxisAngle(_z, Math.sin(clock * B.spin + i) * 0.25)), swell * B.icon), POWERUPS.indexOf(b.pu));
      });

      for (const [i, p] of fill.puddles.entries()) {
        if (!seen(p)) continue;
        const s = POWER.puddleRadius * V.puddle.scale * Math.max(0.01, easeOutBack(Math.min(1, (POWER.puddleLife - p.life) / V.puddle.pop)));
        puddles.set('aFade', puddles.add(p.x, p.y + V.puddle.lift, p.z, _q.setFromEuler(_e.set(-p.slope, p.h, 0, 'YXZ')), s, 1), Math.min(1, p.life / V.puddle.fade), p.x + p.z);
      }

      badges = 0;
      race.karts.forEach((k, i) => {
        if (k.purse) k.purse.forEach((c, n) => { // the coins a rival took from the player circle over it until they are knocked loose (fight.js)
          const a = clock * V.purse.turn + (n * Math.PI * 2) / k.purse.length, r = V.purse.ring * Math.min(1, (k.purse.length - 1) / 2);
          coins.add(at[i].x + Math.sin(a) * r, at[i].y + V.purse.up, at[i].z + Math.cos(a) * r, _q.setFromEuler(_e.set(0, a, 0)), V.purse.size);
        });
        if (!k.pu || k.fall) return;
        const p = at[i], last = k.puT < V.badge.blink ? Math.sin(clock * 30) : 1, S = V.shield, R = V.ring; // blinking: about to run out
        const size = V.badge.size * Math.max(0.01, easeOutBack(Math.min(1, k.puAge / V.badge.pop))) * (0.82 + 0.18 * last);
        icons.set('aCell', icons.add(p.x, p.y + V.badge.up + Math.sin(clock * 3 + i) * V.badge.bob, p.z, camera.quaternion, size), POWERUPS.indexOf(k.pu));
        badges++;
        if (k.pu === 'shield') shields.add(p.x, p.y + S.up, p.z, STILL, S.radius * (0.9 + 0.1 * last));
        if (k.pu === 'magnet') for (let n = 0; n < R.n; n++) {
          const t = (clock / R.period + n / R.n) % 1;
          rings.set('aFade', rings.add(p.x, p.y + R.up, p.z, STILL, R.from + (POWER.magnetRadius - R.from) * t, 1), R.opacity * (1 - t) * (0.5 + 0.5 * last), 0);
        }
      });
      for (const k of all) k.end();
      dots.update(dt, high);
    },
    // A sim event that is seen: a bubble popped, a coin taken, a kart through a puddle.
    event(e) {
      if (e.type === 'bubble') dots.burst(40, e.x, e.y, e.z, 9, 0.8, 0.75, V.pop);
      else if (e.type === 'splash') dots.burst(22, e.x, e.y + 0.4, e.z, 7, 0.6, 0.7, V.water);
      else if (e.type === 'knock') dots.burst(26, e.x, e.y + 1.5, e.z, 8, 0.6, 0.7, V.pop);
      else if (e.type === 'skittle') dots.burst(8, e.x, e.y + 0.9, e.z, 6, 0.45, 0.5, V.pop);
      else if (e.type === 'coin') dots.burst(8, e.x, e.y, e.z, 5, 0.4, 0.5, V.gold);
      else if (e.type === 'coin-big') dots.burst(70, e.x, e.y, e.z, 12, 0.9, 1, V.gold);
      else if (e.type === 'steal') dots.burst(30, e.x, e.y + 2, e.z, 8, 0.7, 0.7, V.gold);
      else if (e.type === 'beat') dots.burst(34, e.x, e.y + 2, e.z, 9, 0.7, 0.8, V.gold);
      else if (e.type === 'snatch') dots.burst(6, e.x, e.y, e.z, 4, 0.35, 0.4, V.gold);
      else if (e.type === 'dodged') dots.burst(14, e.x, e.y + 0.3, e.z, 6, 0.5, 0.5, V.pop);
      else if (e.type === 'drop') dots.burst(5, e.x, e.y - 1, e.z, 3, 0.4, 0.4, V.gold);
      else if (e.type === 'coin-bonus') dots.burst(36, e.x, e.y, e.z, 9, 0.7, 0.8, V.gold);
    },
    clear() { dots.clear(); },
    // What the last frame drew (tests/kart3d.mjs).
    get state() { return { coins: coins.n, bigs: bigs.n, bubbles: bubbles.n, icons: icons.n, badges, puddles: puddles.n, shields: shields.n, rings: rings.n, pads: pads.visible ? F.pads.length : 0, dots: dots.live }; },
  };
}
