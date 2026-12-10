// Block Kart - power-up bubbles, icons, Shield glow and puddles (wave K1). Presentation only:
// everything reads the sim (race.bubbles, race.puddles, kart.pu); nothing here feeds back.
// Art is code: one instanced soap bubble per row of bubbles, one drawn icon per power-up,
// no image files. Geometry and materials are made once per page and shared, so a new race adds none;
// only the per-race instanced mesh and puddle materials are freed in dispose().
import * as THREE from '../../vendor/three.module.js';
import { POWERUPS, TUNING } from './sim.js';
import { drawUseIcon } from './useicon.js';

// Every visual number lives here.
export const BUB = {
  radius: 2.05,            // soap bubble, metres (the sim picks up inside TUNING.bubbleRadius)
  bobHeight: 0.28, bobSpeed: 1.7,
  growSeconds: 0.5,        // a returning bubble swells back in
  sparkles: 44, sparkleSpeed: 9, sparkleLife: 0.8, sparkleSize: 1.0,
  sparkleColours: ['#ff4d6d', '#ffb703', '#ffee32', '#4ade80', '#38bdf8', '#a78bfa', '#ff8ad8', '#ffffff'],
  iconY: 3.8, iconScale: 0.95, iconPopSeconds: 0.4, iconBob: 0.18, iconBlink: 1.1, // blink in the last second
  shieldRadius: 2.7, shieldY: 1.1,
  // round 2: each bubble shows the power-up it holds, its icon floating inside and a glow in the power-up's colour
  iconInside: 2.3, iconSpin: 0.9, iconBobInside: 0.12, tintStrength: 0.75,
  sparkleEvery: 0.12, sparkleNear: 70,             // a bubble within this many m of the camera twinkles every sparkleEvery s
  magnetRing: { from: 2.2, to: 15, period: 0.9, rings: 2, opacity: 0.75, y: 0.25 }, // Magnet: rings pulse out to TUNING.magnetRadius
  puddleY: 0.14, puddleScale: 0.88, puddlePop: 0.3, puddleFade: 2.5,
  // round 3: glossy bubbles. Edge band (f = 0 middle .. 1 rim): a deep rainbow band from bandIn, a bright rim from rimIn;
  // a world-space sun highlight (sun = the scene's sun direction), a broad sheen, a sky window and a twinkling star
  gloss: { bandIn: 0.7, rimIn: 0.9, bandDark: 0.5, band: 0.8, rim: 0.75, sun: [0.5, 1, 0.35], specPow: 70, spec: 1.7, sheenPow: 7, sheen: 0.32, window: 0.55, twinkle: 6.5, star: 3.5 },
  // icon colours: one hue each, so a child tells them apart by colour before shape
  colour: { spring: '#1fb54a', shield: '#5b4bff', zoom: '#ff7a00', magnet: '#e5232f', puddle: '#12a4e8' },
};

let R = null; // shared geometry and materials, made on first use
function shared() {
  if (R) return R;
  const basic = (hex, extra = {}) => new THREE.MeshBasicMaterial({ color: hex, toneMapped: false, fog: false, ...extra });
  const sphere = new THREE.SphereGeometry(1, 28, 18); // round 3: rounder, so the glossy rim reads as a smooth edge

  // ---- soap bubble: see-through, rainbow film at the rim, one bright highlight --------------
  const G = BUB.gloss;
  const bubbleMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, tintK: { value: BUB.tintStrength }, sunDir: { value: new THREE.Vector3(...G.sun).normalize() } },
    vertexShader: [
      'attribute vec3 aTint; varying vec3 vN; varying vec3 vV; varying float vSeed; varying vec3 vTint; varying vec3 vWN; varying vec3 vWV;',
      'void main() {',
      '  vTint = aTint;',
      '  mat4 im = instanceMatrix;',
      '  vec4 wp = modelMatrix * im * vec4(position, 1.0);',
      '  vec4 mv = viewMatrix * wp;',
      '  vN = normalize(normalMatrix * mat3(im) * normal);',
      '  vV = normalize(-mv.xyz);',
      '  vWN = normalize(mat3(modelMatrix) * mat3(im) * normal);',  // round 3: world space, so the shine slides as the camera passes
      '  vWV = normalize(cameraPosition - wp.xyz);',
      '  vSeed = float(gl_InstanceID);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float time; uniform float tintK; uniform vec3 sunDir; varying vec3 vN; varying vec3 vV; varying float vSeed; varying vec3 vTint; varying vec3 vWN; varying vec3 vWV;',
      'void main() {',
      '  vec3 n = normalize(vN), v = normalize(vV);',
      '  float f = 1.0 - abs(dot(n, v));',                       // 0 in the middle, 1 at the rim
      '  float hue = f * 1.7 + time * 0.22 + n.y * 0.6 + vSeed * 0.11;',
      '  vec3 rb = 0.5 + 0.5 * cos(6.2831 * (hue + vec3(0.0, 0.33, 0.67)));',
      '  float film = smoothstep(0.05, 0.8, f);',
      '  float rim = pow(f, 2.0);',
      '  vec3 col = mix(vec3(0.78, 0.92, 1.0), rb, 0.7 + film * 0.3);',
      '  float core = pow(1.0 - f, 1.6);',
      '  col = mix(col, vTint * 1.15, core * tintK);',
      // round 3: glossy. A deep rainbow band just inside the edge (it stands out on bright sky and pale sand), then a
      // bright fresnel rim, then the sun's highlight in world space (it slides over the bubble as the camera passes),
      // a broad soft sheen, a sky window opposite, and a tiny star on the highlight that twinkles.
      `  float band = smoothstep(${G.bandIn.toFixed(2)}, ${(G.bandIn + 0.14).toFixed(2)}, f) * (1.0 - smoothstep(${G.rimIn.toFixed(2)}, ${(G.rimIn + 0.07).toFixed(2)}, f));`,
      `  col = mix(col, rb * ${G.bandDark.toFixed(2)}, band * ${G.band.toFixed(2)});`,
      `  float fres = smoothstep(${G.rimIn.toFixed(2)}, 1.0, f);`,
      `  col = mix(col, vec3(1.0), fres * ${G.rim.toFixed(2)});`,
      '  vec3 wn = normalize(vWN), wv = normalize(vWV);',
      '  float rl = max(dot(reflect(-sunDir, wn), wv), 0.0);',
      `  float spec = pow(rl, ${G.specPow.toFixed(1)}) * ${G.spec.toFixed(2)};`,
      `  float sheen = pow(rl, ${G.sheenPow.toFixed(1)}) * ${G.sheen.toFixed(2)};`,
      `  float spec2 = pow(max(dot(reflect(-normalize(vec3(-0.6, 0.45, -0.5)), wn), wv), 0.0), 26.0) * ${G.window.toFixed(2)};`,
      `  float tw = pow(0.5 + 0.5 * sin(time * ${G.twinkle.toFixed(1)} + vSeed * 2.3), 6.0);`,
      `  float star = pow(rl, 500.0) * tw * ${G.star.toFixed(1)};`,
      '  col += vec3(spec + sheen + spec2 + star);',
      '  float a = 0.34 + film * 0.3 + rim * 0.6 + band * 0.55 + fres * 0.4 + spec + sheen * 0.5 + spec2 + star + core * 0.18 * tintK;',
      '  gl_FragColor = vec4(col, clamp(a, 0.0, 0.96));',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
  bubbleMat.toneMapped = false;

  // ---- Shield glow: a soft blue-gold shell around the kart --------------------------------
  const shieldMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: { time: { value: 0 } },
    vertexShader: [
      'varying vec3 vN; varying vec3 vV;',
      'void main() {',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float time; varying vec3 vN; varying vec3 vV;',
      'void main() {',
      '  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));',
      '  float pulse = 0.85 + 0.15 * sin(time * 6.0);',
      '  vec3 col = mix(vec3(0.35, 0.55, 1.0), vec3(1.0, 0.85, 0.35), smoothstep(0.3, 1.0, f));',
      '  float a = (0.14 + pow(f, 2.0) * 0.85) * pulse;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
  shieldMat.toneMapped = false;

  // ---- icons: a white badge with a coloured rim, the drawn symbol on it ------------------
  const badgeGeo = new THREE.CylinderGeometry(1, 1, 0.14, 40).rotateX(Math.PI / 2);
  const rimGeo = new THREE.TorusGeometry(1, 0.16, 10, 44);
  const white = basic('#ffffff');
  const rimMats = {}, symMats = {};
  for (const p of POWERUPS) { rimMats[p] = basic(BUB.colour[p]); symMats[p] = basic(BUB.colour[p]); }
  const lightMats = { shield: basic('#a9a2ff'), puddle: basic('#ffffff'), magnet: basic('#8d96a6') };
  const geos = [sphere, badgeGeo, rimGeo];
  const ext = (shape, depth = 0.14) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -depth / 2); geos.push(g); return g; };
  const tube = (pts, r) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), 60, r, 8, false); geos.push(g); return g; };

  // symbols are built as groups of meshes sharing the materials above; z is toward the viewer
  const symbols = {};
  { // Spring: a coil with a plate on top and below
    const g = new THREE.Group();
    const pts = [];
    const turns = 5;
    for (let i = 0; i <= turns * 2; i++) pts.push(new THREE.Vector3(i % 2 ? 0.36 : -0.36, -0.5 + (i / (turns * 2)) * 1.0, 0));
    g.add(new THREE.Mesh(tube(pts, 0.075), symMats.spring));
    const plate = new THREE.BoxGeometry(0.86, 0.14, 0.2); geos.push(plate);
    const t = new THREE.Mesh(plate, symMats.spring); t.position.y = 0.62; g.add(t);
    const b = new THREE.Mesh(plate, symMats.spring); b.position.y = -0.62; g.add(b);
    symbols.spring = g;
  }
  { // Shield: a crest, lighter inside
    const mk = (s) => { const sh = new THREE.Shape(); sh.moveTo(-0.55 * s, 0.58 * s); sh.lineTo(0.55 * s, 0.58 * s); sh.lineTo(0.55 * s, 0.05 * s); sh.quadraticCurveTo(0.55 * s, -0.42 * s, 0, -0.74 * s); sh.quadraticCurveTo(-0.55 * s, -0.42 * s, -0.55 * s, 0.05 * s); sh.closePath(); return sh; };
    const g = new THREE.Group();
    g.add(new THREE.Mesh(ext(mk(1)), symMats.shield));
    const inner = new THREE.Mesh(ext(mk(0.62), 0.12), lightMats.shield); inner.position.set(0, 0.04, 0.05); g.add(inner);
    symbols.shield = g;
  }
  { // Zoom: two forward chevrons
    const ch = new THREE.Shape();
    ch.moveTo(-0.14, 0.6); ch.lineTo(0.28, 0); ch.lineTo(-0.14, -0.6); ch.lineTo(-0.5, -0.6); ch.lineTo(-0.08, 0); ch.lineTo(-0.5, 0.6); ch.closePath();
    const geo = ext(ch);
    const g = new THREE.Group();
    for (const x of [-0.2, 0.34]) { const m = new THREE.Mesh(geo, symMats.zoom); m.position.x = x; g.add(m); }
    symbols.zoom = g;
  }
  { // Magnet: a horseshoe with white tips
    const g = new THREE.Group();
    const arc = new THREE.TorusGeometry(0.4, 0.17, 12, 28, Math.PI); geos.push(arc);
    const a = new THREE.Mesh(arc, symMats.magnet); a.position.y = 0.05; g.add(a);
    const leg = new THREE.BoxGeometry(0.34, 0.42, 0.28); geos.push(leg);
    const tip = new THREE.BoxGeometry(0.34, 0.2, 0.3); geos.push(tip);
    for (const sx of [-1, 1]) {
      const l = new THREE.Mesh(leg, symMats.magnet); l.position.set(sx * 0.4, -0.16, 0); g.add(l);
      const t = new THREE.Mesh(tip, lightMats.magnet); t.position.set(sx * 0.4, -0.47, 0); g.add(t);
    }
    g.position.y = 0.12;
    symbols.magnet = g;
  }
  { // Puddle: a water drop with a shine
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.74); sh.bezierCurveTo(0.1, 0.42, 0.55, 0.15, 0.55, -0.2); sh.bezierCurveTo(0.55, -0.52, 0.3, -0.72, 0, -0.72);
    sh.bezierCurveTo(-0.3, -0.72, -0.55, -0.52, -0.55, -0.2); sh.bezierCurveTo(-0.55, 0.15, -0.1, 0.42, 0, 0.74);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(ext(sh), symMats.puddle));
    const shine = new THREE.Shape(); shine.absellipse(0, 0, 0.09, 0.2, 0, Math.PI * 2, false, 0);
    const s = new THREE.Mesh(ext(shine, 0.12), lightMats.puddle); s.position.set(-0.24, -0.16, 0.06); s.rotation.z = 0.35; g.add(s);
    symbols.puddle = g;
  }
  const badge = (p) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(badgeGeo, white));
    g.add(new THREE.Mesh(rimGeo, rimMats[p]));
    const s = symbols[p].clone(); s.scale.setScalar(0.95); s.position.z += 0.16; g.add(s);
    g.traverse((o) => { o.renderOrder = 6; });
    return g;
  };
  const badges = {};
  for (const p of POWERUPS) badges[p] = badge(p);

  // ---- puddle ----------------------------------------------------------------------------
  const puddleGeo = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
  const rippleGeo = new THREE.RingGeometry(0.52, 0.68, 36).rotateX(-Math.PI / 2);
  geos.push(puddleGeo, rippleGeo);

  // ---- round 2: the icons inside the bubbles, one atlas (the big button's own drawings) on one instanced plane ----
  const cell = 128, atlas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let atlasTex = null;
  if (atlas) {
    atlas.width = cell * POWERUPS.length; atlas.height = cell;
    const cx = atlas.getContext('2d');
    POWERUPS.forEach((p, k) => { cx.save(); cx.translate(k * cell, 0); drawUseIcon(cx, cell, p); cx.restore(); });
    atlasTex = new THREE.CanvasTexture(atlas); atlasTex.colorSpace = THREE.SRGBColorSpace;
  }
  const iconGeo = new THREE.PlaneGeometry(1, 1);
  const iconMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { map: { value: atlasTex }, cells: { value: POWERUPS.length } },
    vertexShader: [
      'attribute float aCell; uniform float cells; varying vec2 vUv;',
      'void main() { vUv = vec2((uv.x + aCell) / cells, uv.y); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    ].join('\n'),
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { vec4 c = texture2D(map, vUv); if (c.a < 0.05) discard; gl_FragColor = c; }',
  });
  iconMat.toneMapped = false;
  const ringGeo = new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2);
  geos.push(iconGeo, ringGeo);
  R = { sphere, bubbleMat, shieldMat, badges, puddleGeo, rippleGeo, geos, basic, iconGeo, iconMat, ringGeo };
  return R;
}

const easeOutBack = (t) => { const c = 1.9; const x = t - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _q2 = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _c = new THREE.Color();

export class PowerupVis {
  constructor(scene, parts) {
    this.scene = scene; this.parts = parts;
    this.race = null; this.root = null; this.inst = null; this.kartFx = []; this.puddleMeshes = [];
  }

  build(race) {
    this.dispose();
    const r = shared();
    this.race = race;
    const root = new THREE.Group(); this.root = root;
    // bubbles: one instanced mesh, one draw call
    const n = race.bubbles.length;
    this.inst = new THREE.InstancedMesh(r.sphere, r.bubbleMat, Math.max(1, n));
    this.inst.frustumCulled = false; this.inst.renderOrder = 4;
    this.inst.count = n;
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
    this.inst.geometry = r.sphere.clone(); this.inst.geometry.setAttribute('aTint', this.tint);
    root.add(this.inst);
    this.icons = new THREE.InstancedMesh(r.iconGeo.clone(), r.iconMat, Math.max(1, n));
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n)), 1);
    this.icons.geometry.setAttribute('aCell', this.cell);
    this.icons.frustumCulled = false; this.icons.renderOrder = 3; this.icons.count = n;
    root.add(this.icons);
    this.spark = 0;
    // per kart: its icon (all five badges, one shown at a time) and its Shield glow
    this.kartFx = race.karts.map(() => {
      const icon = new THREE.Group(); icon.visible = false;
      const badges = {};
      for (const p of POWERUPS) { const b = r.badges[p].clone(); b.visible = false; icon.add(b); badges[p] = b; }
      const shell = new THREE.Mesh(r.sphere, r.shieldMat); shell.visible = false; shell.renderOrder = 3; shell.scale.setScalar(BUB.shieldRadius);
      // Magnet: rings pulsing out from the kart to the magnet's reach (round 2: "what does the magnet do?")
      const rings = [];
      for (let q = 0; q < BUB.magnetRing.rings; q++) {
        const m = new THREE.Mesh(r.ringGeo, new THREE.MeshBasicMaterial({ color: BUB.colour.magnet, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
        m.visible = false; m.renderOrder = 3; root.add(m); rings.push(m);
      }
      root.add(icon, shell);
      return { icon, badges, shell, shown: null, rings };
    });
    // puddles: a small pool, each with its own faded material
    this.puddleMeshes = [];
    for (let i = 0; i < TUNING.puddleMax + 2; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#2f9bff', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const ripMat = new THREE.MeshBasicMaterial({ color: '#d6f0ff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const g = new THREE.Group(); g.visible = false;
      const body = new THREE.Mesh(r.puddleGeo, mat); body.renderOrder = 2;
      const rip = new THREE.Mesh(r.rippleGeo, ripMat); rip.renderOrder = 3; rip.position.y = 0.01;
      g.add(body, rip); root.add(g);
      this.puddleMeshes.push({ g, mat, ripMat, rip, p: null });
    }
    this.scene.add(root);
  }

  dispose() {
    if (!this.root) return;
    this.scene.remove(this.root);
    if (this.inst) { this.inst.geometry.dispose(); this.inst.dispose(); }
    if (this.icons) { this.icons.geometry.dispose(); this.icons.dispose(); }
    for (const fx of this.kartFx) for (const m of fx.rings || []) m.material.dispose();
    for (const m of this.puddleMeshes) { m.mat.dispose(); m.ripMat.dispose(); }
    this.root = null; this.inst = null; this.icons = null; this.kartFx = []; this.puddleMeshes = []; this.race = null;
  }

  // The rainbow burst when a kart pops a bubble.
  pop(b) {
    this.parts.burst(BUB.sparkles, b.x, b.y, b.z, BUB.sparkleSpeed, BUB.sparkleLife, BUB.sparkleSize, 4, BUB.sparkleColours);
    this.parts.burst(8, b.x, b.y, b.z, 3, 0.45, BUB.sparkleSize * 1.6, 0, ['#ffffff', '#e8f6ff']);
  }

  splash(p) { this.parts.burst(14, p.x, p.y + 0.4, p.z, 6, 0.55, 0.45, 9, ['#2f9bff', '#9fd8ff', '#ffffff']); }

  update(race, camera, clock) {
    if (!this.root || race !== this.race) return;
    const r = shared();
    r.bubbleMat.uniforms.time.value = clock; r.shieldMat.uniforms.time.value = clock;
    const bs = race.bubbles;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i];
      const s = b.ready ? easeOutBack(Math.min(1, b.age / BUB.growSeconds)) * BUB.radius : 0;
      _p.set(b.x, b.y + Math.sin(clock * BUB.bobSpeed + i * 1.3) * BUB.bobHeight, b.z);
      _m.compose(_p, _q.identity(), _s.setScalar(Math.max(0.0001, s)));
      this.inst.setMatrixAt(i, _m);
    }
    this.inst.instanceMatrix.needsUpdate = true;
    // round 2: the power-up inside each bubble (its icon, facing the camera, turning a little) and its glow colour
    this.spark += 1 / 60;
    const sparkle = this.spark >= BUB.sparkleEvery;
    if (sparkle) this.spark = 0;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i], pu = b.pu || 'zoom';
      _c.set(BUB.colour[pu]); this.tint.setXYZ(i, _c.r, _c.g, _c.b);
      this.cell.setX(i, POWERUPS.indexOf(pu));
      const s = b.ready ? easeOutBack(Math.min(1, b.age / BUB.growSeconds)) * BUB.iconInside : 0;
      _p.set(b.x, b.y + Math.sin(clock * BUB.bobSpeed + i * 1.3) * BUB.bobHeight + Math.sin(clock * 2.3 + i) * BUB.iconBobInside, b.z);
      _q.copy(camera.quaternion).multiply(_q2.setFromAxisAngle(_z, Math.sin(clock * BUB.iconSpin + i) * 0.25));
      _m.compose(_p, _q, _s.setScalar(Math.max(0.0001, s)));
      this.icons.setMatrixAt(i, _m);
      if (sparkle && b.ready && camera.position.distanceTo(_p) < BUB.sparkleNear) {
        const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), rr = BUB.radius * 1.05;
        this.parts.emit(b.x + Math.cos(a) * q * rr, _p.y + u * rr, b.z + Math.sin(a) * q * rr, 0, 0.6, 0, 0.55, 0.55, -0.5, 0, i % 2 ? '#ffffff' : BUB.colour[pu], 1);
      }
    }
    this.tint.needsUpdate = true; this.cell.needsUpdate = true; this.icons.instanceMatrix.needsUpdate = true;
    _q.identity();

    for (const k of race.karts) {
      const fx = this.kartFx[k.id];
      const on = !!k.pu && !k.falling;
      if (fx.shown !== (on ? k.pu : null)) {
        if (fx.shown) fx.badges[fx.shown].visible = false;
        fx.shown = on ? k.pu : null;
        if (fx.shown) fx.badges[fx.shown].visible = true;
      }
      fx.icon.visible = on;
      if (on) {
        const pop = Math.min(1, k.puAge / BUB.iconPopSeconds);
        let sc = easeOutBack(pop) * BUB.iconScale;
        if (k.puT < BUB.iconBlink) sc *= 0.82 + 0.18 * Math.sin(clock * 30); // about to run out
        fx.icon.position.set(k.x, k.y + BUB.iconY + Math.sin(clock * 3 + k.id) * BUB.iconBob, k.z);
        fx.icon.quaternion.copy(camera.quaternion);
        fx.icon.scale.setScalar(Math.max(0.0001, sc));
      }
      const mg = k.pu === 'magnet' && !k.falling, MR = BUB.magnetRing;
      fx.rings.forEach((m, q) => {
        m.visible = mg;
        if (!mg) return;
        const t = ((clock / MR.period) + q / MR.rings) % 1;
        m.position.set(k.x, k.y + MR.y, k.z);
        m.scale.setScalar(MR.from + (Math.min(MR.to, TUNING.magnetRadius) - MR.from) * t);
        m.material.opacity = MR.opacity * (1 - t) * (k.puT < BUB.iconBlink ? 0.5 + 0.5 * Math.sin(clock * 30) : 1);
      });
      const sh = k.pu === 'shield' && !k.falling;
      fx.shell.visible = sh;
      if (sh) {
        fx.shell.position.set(k.x, k.y + BUB.shieldY, k.z);
        fx.shell.scale.setScalar(BUB.shieldRadius * (k.puT < BUB.iconBlink ? 0.9 + 0.1 * Math.sin(clock * 30) : 1));
      }
    }

    // puddles: match the pool to race.puddles
    for (let i = 0; i < this.puddleMeshes.length; i++) {
      const m = this.puddleMeshes[i], p = race.puddles[i];
      if (!p) { m.g.visible = false; continue; }
      m.g.visible = true;
      const age = TUNING.puddleLife - p.life;
      const grow = easeOutBack(Math.min(1, age / BUB.puddlePop));
      const fade = Math.min(1, p.life / BUB.puddleFade);
      const wob = 1 + Math.sin(clock * 3 + i) * 0.03;
      const s = TUNING.puddleRadius * BUB.puddleScale * grow * wob;
      m.g.position.set(p.x, p.y + BUB.puddleY, p.z);
      m.g.scale.set(Math.max(0.0001, s), 1, Math.max(0.0001, s));
      m.mat.opacity = 0.82 * fade; m.ripMat.opacity = 0.9 * fade;
      m.rip.scale.setScalar(0.85 + 0.15 * Math.sin(clock * 4 + i));
    }
  }
}
