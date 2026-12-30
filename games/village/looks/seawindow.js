// The round window of clear water beside the boat, out at sea, and the reef that stands in it (rules: reefsim.js; voyage.js sails with it).
// It works in every sea, whatever that sea's bed is made of: the hollow and the corals are drawn first, then an unseen lid lies over them
// at the height of the bed, so the bed (drawn after, a little lower) stays out of the round. The clear water goes on last.
// The hollow's floor leans towards the viewer, as a stage does: from a boat you see the far side of a hole and never its floor.
//   put(tall)               where it lies, for a wide or a tall screen
//   lay(pieces, stage)      the reef as it stands: stage 0 to 5 (reefsim.js), higher and clearer with each
//   drop(n, stage, from)    the last n pieces leave the boat: from(i) is where the i-th of them stood and its size, or null for one that
//                           was not in sight (it lies there already). onPlop(), onLand() as each meets the water and the sand
//   step(dt)                busy: something still falls; lean: 0 to 1, how far the camera should bend over to look
import * as THREE from '../../../vendor/three.module.js';
import { clamp, mix, smooth } from '../../../shared/looks/maths.js';
import { CORAL_VIS } from '../reefprops.js';
import { shape, cloth } from './coral.js';

export const WINDOW = {
  r: 2.15, y: -0.9,                                 // how wide it is, and the height of its lid: just over both beds (-0.93 and -0.95)
  wide: { x: -4.0, z: -0.9 }, tall: { x: 0.9, z: 3.7 },
  room: 25,                                         // corals it holds
  deep: [1.75, 1.7, 1.52, 1.34, 1.16, 1.0], murk: [0.42, 0.36, 0.25, 0.15, 0.08, 0.03],   // at each stage: how far down the middle of the floor is, how much the water hides
  lean: 0.46, size: 0.4, spread: 1.62,              // the floor's slope (up at the back); a coral's size, and how far from the middle the last one stands
  sand: ['#1c62ae', '#1f8fbb', '#6fd3cf', '#d9efcf'],   // the hollow from its rim down to the floor
  water: '#2c86c4', glint: '#e8fdff', foam: { n: 84, r: 0.13, hex: '#f2fbff' },
  drop: { wait: 260, gap: 230, fly: 520, arc: 2.3, sink: 560, settle: 260, look: 380 },   // ms: before the first one goes, between two, through the air, through the water, its little squash; and for the camera
  ring: 620, bubbles: { n: 7, ms: 900 },
};
const W = WINDOW, D = W.drop, BASE = 1.5, GOLD = Math.PI * (3 - Math.sqrt(5)), TAU = Math.PI * 2;
const spotOf = (i) => { const r = W.spread * Math.sqrt((i + 0.35) / W.room), a = i * GOLD + 3.6; return [Math.cos(a) * r, Math.sin(a) * r - 0.15]; };

function hollow() {
  const pts = [[W.r, 0], [W.r * 0.99, -0.35], [W.r * 0.94, -0.85], [W.r * 0.82, -1.3], [W.r * 0.5, -BASE], [0.001, -BASE]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 48), p = g.attributes.position, c = new Float32Array(p.count * 3), tones = W.sand.map((h) => new THREE.Color(h)), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = clamp(-y / BASE), u = k * (tones.length - 1), j = Math.min(tones.length - 2, Math.floor(u)); p.setY(i, y - p.getZ(i) * W.lean * k);
    t.copy(tones[j]).lerp(tones[j + 1], u - j); c.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}
// The clear water: a net of light that wanders over it, thicker water towards the rim.
const waterMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, murk: { value: 0 }, water: { value: new THREE.Color(W.water) }, glint: { value: new THREE.Color(W.glint) } },
  vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vP; uniform float t, murk; uniform vec3 water, glint;
    void main() { vec2 p = vP * 1.5 - 250.0, i = p; float c = 1.0;
      for (int n = 1; n < 5; n++) { float s = t * (1.0 - 3.5 / float(n)); i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1.0 / length(vec2(p.x * 0.005 / sin(i.x + s), p.y * 0.005 / cos(i.y + s))); }
      float net = smoothstep(0.12, 0.7, pow(abs(1.17 - pow(c / 4.0, 1.4)), 8.0)), edge = smoothstep(0.62, 1.0, length(vP) / ${W.r.toFixed(2)});
      float a = clamp(murk + edge * 0.45, 0.0, 0.9), g = net * 0.38; gl_FragColor = vec4(mix(water, glint, g / max(0.001, a + g)), a + g * (1.0 - a));
      #include <colorspace_fragment>
    }`,
});

export function makeWindow({ onPlop, onLand } = {}) {
  const g = new THREE.Group(), reef = new THREE.Group(), bowl = hollow(), first = -30;
  const disc = new THREE.CircleGeometry(W.r, 56).rotateX(-Math.PI / 2), lid = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ colorWrite: false })), sheet = new THREE.Mesh(disc, waterMat());
  const white = new THREE.MeshLambertMaterial({ color: W.foam.hex, emissive: W.foam.hex, emissiveIntensity: 0.28 }), foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), white, W.foam.n);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 48).rotateX(-Math.PI / 2), white), bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), white, W.bubbles.n);
  bowl.renderOrder = reef.renderOrder = bubbles.renderOrder = first; lid.renderOrder = first + 1; sheet.position.y = 0.02; ring.visible = bubbles.visible = false; foam.frustumCulled = bubbles.frustumCulled = false;
  bowl.receiveShadow = foam.receiveShadow = true;
  g.add(bowl, reef, lid, sheet, foam, ring, bubbles); g.position.y = W.y;

  const at = { x: 0, z: 0, r: W.r }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  let all = [], falls = [], clock = 0, deep = W.deep[0], murk = W.murk[0], to = 0, ringT = -1, bubT = -1, ran = 0, total = 0;
  const bubAt = new THREE.Vector3(), floorAt = (z) => -deep - z * W.lean * (deep / BASE), set = (e, x, y, z, turn, wide, high = wide) => e.mesh.setMatrixAt(e.j, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.set(wide, high, wide)));

  function stand() { // every coral that is not on its way, and the floor under it
    bowl.scale.y = deep / BASE; sheet.material.uniforms.murk.value = murk;
    for (const e of all) if (!e.fall) set(e, e.x, floorAt(e.z), e.z, e.turn, W.size);
    for (const m of reef.children) m.instanceMatrix.needsUpdate = true;
  }
  function froth() { // the foam laps at the rim
    for (let i = 0; i < W.foam.n; i++) {
      const a = (i / W.foam.n) * TAU, s = W.foam.r * (0.95 + 0.3 * Math.sin(i * 5.3) + 0.2 * Math.sin(clock * 1.9 + i * 1.7)), r = W.r + 0.04 + 0.05 * Math.sin(i * 0.9 + clock * 1.3);
      foam.setMatrixAt(i, M.compose(P.set(Math.cos(a) * r, 0.01, Math.sin(a) * r), Q.identity(), S.set(s * 1.3, s * 0.42, s * 1.3)));
    }
    foam.instanceMatrix.needsUpdate = true;
  }
  function plop(f) { ring.position.set(f.e.x, 0.05, f.e.z); ringT = 0; onPlop?.(); }
  function fall(f, dt) {
    const e = f.e, u0 = f.t; f.t += dt; if (f.t < 0) { set(e, f.a.x, f.a.y, f.a.z, f.turn, f.size); return true; }
    if (f.t < D.fly) { const k = f.t / D.fly; set(e, mix(f.a.x, e.x, k), mix(f.a.y, 0.1, k) + Math.sin(k * Math.PI) * D.arc, mix(f.a.z, e.z, k), f.turn + k * TAU, mix(f.size, W.size, k)); return true; }
    if (u0 < D.fly) plop(f);
    const low = floorAt(e.z), k = (f.t - D.fly) / D.sink;
    if (k < 1) { const s = 1 - (1 - k) ** 2; set(e, e.x + Math.sin(k * 9) * 0.14 * (1 - k), mix(0.1, low, s), e.z, mix(f.turn, e.turn, s), W.size); return true; }
    if (u0 < D.fly + D.sink) { bubAt.set(e.x, low + 0.3, e.z); bubT = 0; onLand?.(); }
    const b = clamp((f.t - D.fly - D.sink) / D.settle), q = Math.sin(b * Math.PI) * (1 - b) * 0.5; set(e, e.x, low, e.z, e.turn, W.size * (1 + q * 0.6), W.size * (1 - q)); return b < 1;
  }
  return {
    g, at, get busy() { return falls.length > 0; },
    get lean() { return falls.length ? smooth(0, D.look, ran) * (1 - smooth(total - D.look * 0.6, total, ran)) : 0; },
    put(tall) { const p = tall ? W.tall : W.wide; at.x = g.position.x = p.x; at.z = g.position.z = p.z; },
    lay(pieces, stage) { // one draw for each model and material
      for (const m of reef.children) m.dispose(); reef.clear(); falls = []; ringT = bubT = -1; ring.visible = bubbles.visible = false;
      const sets = new Map(); all = pieces.slice(0, W.room).map((p, i) => { const [x, z] = spotOf(i), e = { p, x, z, turn: Math.sin(i * 2.3) * 0.5 }, k = p.s + '-' + p.m; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(e); return e; });
      for (const list of sets.values()) {
        const m = new THREE.InstancedMesh(shape(list[0].p.s, list[0].p.m), cloth(list[0].p.m), list.length); m.renderOrder = first; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
        list.forEach((e, j) => { e.mesh = m; e.j = j; m.setColorAt(j, C.set(CORAL_VIS.tints[e.p.c])); }); reef.add(m);
      }
      to = stage; deep = W.deep[to]; murk = W.murk[to]; stand(); froth();
    },
    drop(n, stage, from) {
      let k = 0; ran = 0;
      all.slice(-n).forEach((e, i) => { const f = from(i); if (!f) return; g.worldToLocal(f.at); e.fall = true; falls.push({ e, a: f.at, size: f.size, turn: f.turn, t: -D.wait - k++ * D.gap }); });
      to = stage; total = D.wait + Math.max(0, k - 1) * D.gap + D.fly + D.sink + D.settle;
    },
    step(dt) {
      clock += dt / 1000; sheet.material.uniforms.t.value = clock * 0.7 + 3; ran += dt; froth();
      falls = falls.filter((f) => fall(f, dt) || (f.e.fall = false));
      if (!falls.length && deep !== W.deep[to]) { const k = 1 - Math.exp(-dt / 260); deep = mix(deep, W.deep[to], k); murk = mix(murk, W.murk[to], k); if (Math.abs(deep - W.deep[to]) < 0.004) { deep = W.deep[to]; murk = W.murk[to]; } }   // a fifth of the way more: it stands higher
      stand();
      if (ringT >= 0) { const k = Math.min(1, (ringT += dt) / W.ring), s = 0.2 + 0.85 * (1 - (1 - k) ** 2); ring.visible = k < 1; ring.scale.set(s, 1 - k, s); if (k >= 1) ringT = -1; }
      if (bubT >= 0) {
        const B = W.bubbles, k = Math.min(1, (bubT += dt) / B.ms); bubbles.visible = k < 1;
        for (let i = 0; i < B.n; i++) { const u = clamp(k * 1.5 - (i / B.n) * 0.5), s = 0.075 * (0.7 + (i % 3) * 0.3) * Math.sin(u * Math.PI); bubbles.setMatrixAt(i, M.compose(P.set(bubAt.x + Math.sin(i * 2.1 + u * 5) * 0.28, mix(bubAt.y, -0.06, u), bubAt.z + Math.cos(i * 2.7) * 0.2), Q.identity(), S.setScalar(Math.max(0.001, s)))); }
        bubbles.instanceMatrix.needsUpdate = true; if (k >= 1) bubT = -1;
      }
    },
  };
}
