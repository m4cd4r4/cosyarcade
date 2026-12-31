// kart3d: the things to dodge, drawn (docs/kart3d/PROJECT-PLAN.md, slice A1). The rules are hazards.js, and pose() there says
// where each one is at a time; this file only draws it, in the level's own stuff: a wool ball, a crumpled paper ball, a
// turned wooden ball, or a gumnut with no style; folding gates; a block on ropes under a beam; skittles that fly when hit.
// Seven draw calls however many there are (and six more for the shadows): balls, panels, blocks, skittles, poles (posts,
// beams and ropes), knobs, and the band painted on the road where a thing moves across it. Art is code. Reads the race and
// never feeds back.
import * as THREE from '../../vendor/three.module.js';
import { HAZARD, pose } from './hazards.js';
import { heightOn, pointOn, rowAt } from './graph.js';
import { canvasTexture } from './look-apply.js';
import { batch, stuffOf } from './batch.js';
import { paint, merged, ball, pole, turned, cut } from './wake-style.js';

export const HVIS = {
  far: 330, behind: 14,                        // metres: further ahead than this, or this far behind the camera, is not drawn
  gate: { panels: 5, tall: 2.3, out: 0.5, bunch: 0.15, post: 3.6 }, // leaves a half folds into, their height, the post's metres past the road's edge, the share of its reach a half still takes when open, the post's height
  swing: { tall: 2.4, out: 0.7, over: 0.35, ropes: 0.85, thick: 0.34, rope: 0.08 }, // the block's height, the posts past the edge, the posts over the beam, the ropes from the block's middle; radii
  rock: { from: 0.7, by: 0.22, hz: 3.2 },      // a ball rocks this long before it rolls (s), this far (m), so often a second
  pin: { tall: 1.7, up: 7.5, fall: 22, on: 0.5, side: 3.5, turns: 1.25, lie: 0.7, fade: 0.35 }, // a hit skittle: thrown up (m/s), pulled down, share of the kart's speed it takes, pushed aside (m/s), turns in the air, seconds it lies there and shrinks
  band: { roll: 2, swing: 2, gate: 1 },        // road samples the band covers either way
};

const TAU = Math.PI * 2, H = HAZARD, r0 = H.roll.r, SW = HVIS.swing, PT = HVIS.pin.tall;
const box = (x, y, z, px = 0, py = 0, pz = 0) => new THREE.BoxGeometry(x, y, z).translate(px, py, pz);
const star = (R, k = 0.45) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? R * k : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
const diamond = (w, h) => [[0, -h], [w, 0], [0, h], [-w, 0]];
const hash = (x, y, z) => { const s = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.55; return s - Math.floor(s); };
// One colour a face, by where its middle is.
export function faces(geo, colour) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) { c.set(colour((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3)); for (let j = 0; j < 3; j++) c.toArray(a, (i + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const bend = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g; };
// A shape on the four upright faces of a block w wide, its front at w / 2.
const four = (w, make) => [0, 1, 2, 3].map((i) => make().translate(0, 0, w / 2).rotateY((i * Math.PI) / 2));
// A shape on both sides of a panel.
const both = (z, make) => [0, 1].map((i) => make().translate(0, 0, z).rotateY(i * Math.PI));
const lathe = (rows, n = 14) => rows.map(([pts, hex]) => paint(turned(pts, n).translate(0, -PT / 2, 0), hex));

// Each look's shapes. The balls roll about z, so their poles are on x and the turning shows. White takes the tint. A panel is
// 1 wide, stretched to fit; a block is 2 half wide and SW.tall high, its foot at 0; a skittle is centred on its middle.
const W = 2 * H.swing.half, GT = HVIS.gate.tall;
const KITS = {
  felt() {
    const wraps = [0, 1, 2].flatMap((n) => [-0.62, -0.22, 0.22, 0.62].map((t, i) => paint(new THREE.TorusGeometry(r0 * Math.sqrt(1 - t * t) * (0.97 + n * 0.015), 0.13, 4, 18).translate(0, 0, t * r0).rotateY(n * 1.15 + 0.3).rotateX(n * 1.9), i % 2 ? '#ffffff' : '#dcdcdc')));
    const puff = bend(new THREE.BoxGeometry(W, SW.tall, W, 5, 5, 5), (x, y, z) => { const k = 0.72 + 0.4 / Math.max(1.3, Math.hypot(x, y, z)); return [x * k, y * k, z * k]; });
    return {
      ball: merged(paint(new THREE.SphereGeometry(r0 * 0.95, 14, 10), '#c4c4c4'), ...wraps), balls: ['#d6456b', '#e8b23a', '#7a4fb0'],
      panel: merged(paint(box(1, GT, 0.22, 0, GT / 2), '#ffffff'), ...both(0.12, () => paint(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10).rotateX(Math.PI / 2).translate(0, GT / 2, 0), '#8a5fc0'))), panels: ['#d6456b', '#ffe9c4'],
      block: merged(paint(puff.translate(0, SW.tall / 2, 0), '#f07f5a'), ...four(W * 1.02, () => paint(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14).rotateX(Math.PI / 2).translate(0, SW.tall / 2, 0), '#fff0d2'))),
      pin: merged(...lathe([[[[0, 0], [0.4, 0.04], [0.46, 0.35], [0.4, 0.75]], '#f07f5a'], [[[0.4, 0.75], [0.3, 1.02]], '#fff0d2'], [[[0.3, 1.02], [0.2, 1.3], [0, 1.34]], '#f07f5a']]), paint(ball(0.26, 0, 1.44 - PT / 2, 0, 10, 7), '#d6456b')),
      pole: '#c99a63', rope: '#d6456b', knob: '#e8b23a', band: ['#b795dc', '#7a4fb0'],
    };
  },
  paper() {
    const crumple = faces(bend(new THREE.IcosahedronGeometry(r0, 2), (x, y, z) => { const k = 0.8 + 0.24 * hash(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)); return [x * k, y * k, z * k]; }), (x, y, z) => { const v = hash(x, y, z); return v < 0.16 ? '#1f7a78' : v < 0.28 ? '#efa93b' : v < 0.62 ? '#fdf0d5' : '#e6d5b2'; });
    const cone = [0, 1, 2, 3, 4].map((i) => paint(new THREE.CylinderGeometry(0.46 * (1 - (i + 1) / 5.4), 0.46 * (1 - i / 5.4), PT * 0.17, 9, 1, true).translate(0, PT * (0.085 + i * 0.17) - PT / 2, 0), i % 2 ? '#fdf0d5' : '#24365e'));
    return {
      ball: crumple, balls: ['#ffffff'],
      panel: merged(paint(box(1, GT, 0.05, 0, GT / 2), '#ffffff'), ...both(0.035, () => paint(cut(diamond(0.3, 0.62)).translate(0, GT / 2, 0), '#efa93b'))), panels: ['#24365e', '#fdf0d5'],
      block: merged(paint(box(W, SW.tall, W, 0, SW.tall / 2), '#1f7a78'), ...four(W, () => paint(cut([[-1.05, -0.95], [1.05, -0.95], [1.05, 0.95], [-1.05, 0.95]]).translate(0, SW.tall / 2, 0.015), '#fdf0d5')), ...four(W, () => paint(cut(star(0.78, 0.5)).translate(0, SW.tall / 2, 0.035), '#efa93b'))),
      pin: merged(...cone, paint(cut(star(0.3, 0.5), 0.06).translate(0, PT * 0.4, 0), '#efa93b')),
      pole: '#fdf0d5', rope: '#24365e', knob: '#efa93b', band: ['#f7b7a0', '#fdf0d5'],
    };
  },
  wood() {
    const rail = (x, y, w, h) => box(w, h, 0.09, x, y, 0.045);
    return {
      ball: faces(new THREE.SphereGeometry(r0, 20, 14).rotateZ(Math.PI / 2), (x) => { const u = Math.abs(x) / r0; return u < 0.2 ? '#f3ead8' : u < 0.62 ? '#38507f' : u < 0.8 ? '#e3a72f' : '#38507f'; }), balls: ['#ffffff'],
      panel: merged(paint(merged(box(0.13, GT, 0.2, -0.43, GT / 2), box(0.13, GT, 0.2, 0.43, GT / 2)), '#c4935a'), ...[0.4, 1.12, 1.84].map((y) => paint(box(0.8, 0.52, 0.12, 0, y), '#ffffff'))), panels: ['#c9523f', '#f3ead8'],
      block: merged(paint(box(W - 0.16, SW.tall - 0.1, W - 0.16, 0, SW.tall / 2), '#f3dcb0'), ...four(W - 0.18, () => paint(merged(rail(0, 0.17, W - 0.1, 0.3), rail(0, SW.tall - 0.17, W - 0.1, 0.3), rail(-W / 2 + 0.2, SW.tall / 2, 0.3, SW.tall - 0.6), rail(W / 2 - 0.2, SW.tall / 2, 0.3, SW.tall - 0.6)), '#c9523f')), ...four(W - 0.18, () => paint(cut(star(0.72), 0.1).translate(0, SW.tall / 2, 0.03), '#2f8f8b'))),
      pin: merged(...lathe([[[[0, 0], [0.3, 0], [0.45, 0.35], [0.42, 0.62]], '#2f8f8b'], [[[0.42, 0.62], [0.32, 0.88]], '#f3ead8'], [[[0.32, 0.88], [0.18, 1.1]], '#2f8f8b'], [[[0.18, 1.1], [0.28, 1.3], [0.27, 1.52], [0.14, 1.68], [0, 1.7]], '#e3a72f']])),
      pole: '#c4935a', rope: '#8a5a2c', knob: '#c9523f', band: ['#d08a4e', '#c9523f'],
    };
  },
  // The Perth city road (perth-scene.js): a roll of parcel tape, folding card gates, a crate on a crane's ropes, and coffee cups.
  card() {
    const w = 0.85, ring = paint(turned([[0.95, -w], [r0, -w], [r0, w], [0.95, w]], 22), '#e0b064'), core = paint(turned([[0.98, w * 1.04], [0.72, w * 1.04], [0.72, -w * 1.04], [0.98, -w * 1.04]], 18), '#8a5f3a');
    const marks = [0, 1, 2, 3].flatMap((i) => [-1, 1].map((k) => paint(box(0.34, 0.06, 0.5).translate(1.32, k * w, 0).rotateY((i * Math.PI) / 2), '#d0402f'))), rect = (x, y, a, b) => cut([[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]]);
    const label = () => [[rect(0, 0, 0.8, 0.62), '#fbfaf4', 0], [rect(0.5, 0, 0.22, 0.54), '#d0402f', 0.012], ...[-0.64, -0.5, -0.38, -0.2, -0.06, 0.08].map((x, i) => [rect(x, 0.2, i % 2 ? 0.025 : 0.05, 0.28), '#20242c', 0.012]), ...[-0.26, -0.42].map((y) => [rect(-0.28, y, 0.36, 0.04), '#20242c', 0.012])].map(([g, c, z]) => paint(g.translate(0, SW.tall / 2, 0.03 + z), c));
    return {
      ball: merged(ring, core, ...marks).rotateX(Math.PI / 2), balls: ['#ffffff'],
      panel: merged(paint(box(1, GT, 0.1, 0, GT / 2), '#ffffff'), paint(box(1, 0.2, 0.16, 0, GT - 0.1), '#c4a27c'), ...both(0.06, () => paint(cut([[-0.09, 0.5], [0.09, 0.5], [0.09, 1.2], [0.26, 1.2], [0, 1.65], [-0.26, 1.2], [-0.09, 1.2]]), '#c4a27c'))), panels: ['#d0402f', '#fbfaf4'],
      block: merged(paint(box(W, SW.tall, W, 0, SW.tall / 2), '#c9a680'), paint(box(0.5, SW.tall + 0.04, W + 0.04, 0, SW.tall / 2), '#e6cfa0'), paint(box(W + 0.04, 0.34, W + 0.04, 0, 0.17), '#b8946c'), ...[0, 1, 2, 3].flatMap((i) => label().map((g) => g.translate(0, 0, W / 2).rotateY((i * Math.PI) / 2)))),
      pin: merged(...lathe([[[[0, 0], [0.3, 0], [0.34, 0.45]], '#f3ead8'], [[[0.36, 0.45], [0.42, 1.0]], '#a5754a'], [[[0.41, 1.0], [0.45, 1.4]], '#f3ead8'], [[[0.5, 1.4], [0.5, 1.5], [0.42, 1.52], [0.4, 1.68], [0, 1.7]], '#4a3b35']])),
      pole: '#c4a27c', rope: '#f3ead8', knob: '#d0402f', band: ['#ffc93c', '#2b2320'],
    };
  },
  plain() {
    const nut = merged(paint(turned([[0, -0.98], [0.42, -0.94], [0.8, -0.66], [0.99, -0.1], [0.97, 0.3], [0.8, 0.7], [0.66, 0.94], [0.52, 0.94], [0.5, 0.72]].map(([x, y]) => [x * r0, y * r0]), 16), '#a87342'), paint(turned([[0.5, 0.74], [0, 0.6]].map(([x, y]) => [x * r0, y * r0]), 12), '#4b2f1c'),
      paint(turned([[1.0, 0.02], [1.03, 0.14], [0.98, 0.28]].map(([x, y]) => [x * r0, y * r0]), 16), '#d8a566'), paint(cut(star(0.62 * r0, 0.4), 0.12).rotateX(Math.PI / 2).translate(0, 0.86 * r0, 0), '#ffd98a'), paint(new THREE.CylinderGeometry(0.16, 0.24, 0.5, 7).translate(0, -1.05 * r0, 0), '#7f8f45')).rotateZ(-Math.PI / 2);
    const stripe = (x) => { const a = Math.max(-0.5, Math.min(0.5, x)), b = Math.max(-0.5, Math.min(0.5, x + 0.36)); return [[a, 0.1], [b, 0.1], [Math.min(0.5, b + 0.3), GT - 0.1], [Math.min(0.49, a + 0.3), GT - 0.1]]; };
    return {
      ball: nut, balls: ['#ffffff', '#ffe2b8'],
      panel: merged(paint(box(1, GT, 0.14, 0, GT / 2), '#ffffff'), ...both(0.08, () => paint(cut(stripe(-0.32)), '#ffffff'))), panels: ['#ff6b2c', '#ffffff'],
      block: merged(paint(bend(new THREE.BoxGeometry(W, SW.tall, W, 6, 6, 6), (x, y, z) => { const k = 0.97 + 0.06 * hash(Math.round(x * 9), Math.round(y * 9), Math.round(z * 9)); return [x * k, y * k, z * k]; }).translate(0, SW.tall / 2, 0), '#e9bf4e'), ...[-0.62, 0.62].map((x) => paint(box(0.16, SW.tall + 0.12, W + 0.12, x, SW.tall / 2), '#8c5a2b'))),
      pin: merged(paint(box(0.86, 0.1, 0.86, 0, 0.05 - PT / 2), '#ff6b2c'), ...lathe([[[[0.36, 0.1], [0.27, 0.6]], '#ff6b2c'], [[[0.27, 0.6], [0.19, 1.05]], '#ffffff'], [[[0.19, 1.05], [0.09, 1.62], [0, 1.66]], '#ff6b2c']])),
      pole: '#a9713f', rope: '#e8d2a0', knob: '#ffd23f', band: ['#ffd23f', '#ff6b2c'],
    };
  },
};

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _dir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

// look, scene: the page's; track: one with hazards; most: the hazards the busiest race has. track.style is the level's look or none.
export function createHazardVis(look, scene, track) {
  const S = track.style || null, K = KITS[S ? S.name : track.kit || 'plain'](), R = track.graph.main;
  const count = (kind) => track.hazards.reduce((n, [, k, , o = {}]) => n + (k === kind ? o.n || 1 : 0), 0);
  const many = (geo, n) => batch(look, scene, geo, stuffOf(S, () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 })), n);
  const gates = count('gate'), swings = count('swing'), G = HVIS.gate;
  const balls = many(K.ball, count('roll')), panels = many(K.panel, gates * 2 * G.panels), blocks = many(K.block, swings), pins = many(K.pin, count('pins') * 6);
  const poles = many(paint(new THREE.CylinderGeometry(1, 1, 1, S && S.folded ? 6 : 10), '#ffffff'), gates * 2 + swings * 5), knobs = many(paint(S && S.folded ? new THREE.IcosahedronGeometry(1, 1) : new THREE.SphereGeometry(1, 12, 8), '#ffffff'), gates * 2 + swings * 2);
  const all = [balls, panels, blocks, pins, poles, knobs];

  // The band on the road, for the hazards a race has: stripes along its two edges, so where a thing crosses is seen before it does.
  const bandMat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: canvasTexture(64, 128, (c) => {
    c.globalAlpha = 0.55; c.fillStyle = K.band[0]; c.fillRect(0, 0, 64, 128); c.globalAlpha = 1;
    for (const y of [0, 104]) { c.clearRect(0, y, 64, 24); c.fillStyle = K.band[0]; c.fillRect(0, y, 64, 24); c.fillStyle = K.band[1]; c.beginPath(); c.moveTo(0, y + 24); c.lineTo(24, y); c.lineTo(56, y); c.lineTo(32, y + 24); c.fill(); }
  }) });
  const band = new THREE.Mesh(new THREE.BufferGeometry(), bandMat); band.receiveShadow = true; band.renderOrder = 1; band.raycast = () => {}; scene.add(band);
  let made = null;
  function paintBand(race) {
    const pos = [], uv = [], nor = [], idx = [], spots = new Set();
    for (const h of race.hazards) {
      const reach = HVIS.band[h.kind]; if (!reach || spots.has(h.spot)) continue;
      spots.add(h.spot);
      const i0 = Math.round(h.d / R.step), b = pos.length / 3;
      for (let j = -reach; j <= reach; j++) for (const k of [-1, 1]) {
        const s = R.samples[rowAt(R, i0 + j)], lat = k * (s.hw - 0.1);
        pos.push(s.x - Math.cos(s.h) * lat, s.y + 0.06, s.z + Math.sin(s.h) * lat); nor.push(0, 1, 0); uv.push(lat / 2.2, (j + reach) / (2 * reach));
      }
      for (let j = 0; j < 2 * reach; j++) { const a = b + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    band.geometry.dispose(); band.geometry = new THREE.BufferGeometry();
    for (const [n, a, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) band.geometry.setAttribute(n, new THREE.Float32BufferAttribute(a, w));
    band.geometry.setIndex(idx); band.visible = idx.length > 0; made = race;
  }

  // A pole from one point to another.
  const stick = (a, b, r, tint) => { const d = _b.copy(b).sub(a), l = d.length(); _q2.setFromUnitVectors(UP, d.divideScalar(l)); poles.add(_p.copy(a).lerp(b, 0.5), _q2, r, l, r, tint); };
  const at = (h, lat, up, out = _a) => out.set(h.x - Math.cos(h.h) * lat, h.y + up, h.z + Math.sin(h.h) * lat);
  const lie = (h) => h.lie || (h.lie = new THREE.Quaternion().setFromEuler(_e.set(-Math.atan2(heightOn(R, h.d + 1) - heightOn(R, h.d - 1), 2), h.h, 0, 'YXZ')));
  const foot = new THREE.Vector3(), top = new THREE.Vector3();

  const DRAW = {
    roll(h, t, still) {
      const p = pose(h, t), Q = HVIS.rock, warn = !still && p.go > 0 && p.go < Q.from ? Math.sin(p.go * TAU * Q.hz) * Q.by * (1 - p.go / Q.from) : 0, lat = p.lat + warn;
      balls.add(at(h, lat, r0), _q.copy(lie(h)).multiply(_q2.setFromAxisAngle(Z, lat / r0)), 1, 1, 1, K.balls[h.spot % K.balls.length]);
    },
    gate(h, t) {
      const { shut } = pose(h, t), reach = h.hw + G.out - H.gate.post, w = reach / G.panels;
      shut.forEach((v, half) => {
        const k = half ? 1 : -1, span = reach * (G.bunch + (1 - G.bunch) * v * v * (3 - 2 * v)), fold = Math.acos(Math.min(1, span / reach)), post = h.hw + G.out;
        for (let i = 0; i < G.panels; i++) panels.add(at(h, k * (post - (span * (i + 0.5)) / G.panels), 0), _q.setFromAxisAngle(UP, h.h + (i % 2 ? -1 : 1) * fold), w, 1, 1, K.panels[i % 2]);
        stick(at(h, k * post, -0.6, foot), at(h, k * post, G.post, top), 0.26, K.pole);
        knobs.add(top, _q.identity(), 0.52, 0.52, 0.52, K.knob);
      });
    },
    swing(h, t) {
      const p = pose(h, t), high = H.swing.low + H.swing.rope, w = h.hw + SW.out;
      blocks.add(at(h, p.lat, p.up), lie(h), 1, 1, 1, '#ffffff');
      for (const k of [-1, 1]) {
        stick(at(h, k * w, -0.6, foot), at(h, k * w, high + SW.over, top), SW.thick, K.pole);
        knobs.add(top, _q.identity(), 0.6, 0.6, 0.6, K.knob);
        stick(at(h, p.lat + k * SW.ropes, p.up + SW.tall - 0.1, foot), at(h, k * SW.ropes, high, top), SW.rope, K.rope);
      }
      stick(at(h, -w - 0.5, high, foot), at(h, w + 0.5, high, top), SW.thick * 0.85, K.pole);
    },
    pins(h, t, still) {
      const P = HVIS.pin;
      for (const q of h.pins) {
        if (!q.down) { pins.add(_a.set(q.x, q.y + PT / 2, q.z), _q.setFromAxisAngle(UP, h.h), 1, 1, 1, '#ffffff'); continue; }
        const age = Math.max(0, t - q.down), up = still ? 0 : P.up, air = still ? 0.3 : (P.up + Math.sqrt(P.up ** 2 + 2 * P.fall * (PT / 2 - H.pins.r))) / P.fall, f = Math.min(age, air), size = 1 - Math.max(0, age - air - P.lie) / P.fade;
        if (size <= 0) continue;
        const go = still ? 3 : q.by.speed * P.on, vx = Math.sin(q.by.h) * go - Math.cos(h.h) * q.by.side * P.side, vz = Math.cos(q.by.h) * go + Math.sin(h.h) * q.by.side * P.side, v = Math.hypot(vx, vz) || 1;
        const y = still ? PT / 2 + (H.pins.r - PT / 2) * (f / air) : Math.max(H.pins.r, PT / 2 + up * f - (P.fall * f * f) / 2);
        _q.setFromAxisAngle(_b.set(vz / v, 0, -vx / v), (still ? 0.25 : P.turns) * TAU * (f / air)); // end over end, and lying down as it lands
        pins.add(_a.set(q.x + vx * f, q.y + y, q.z + vz * f), _q, size, size, size, '#ffffff');
      }
    },
  };

  return {
    // race: the sim's; t: the race's clock where this frame is drawn; still: reduced motion (nothing rocks or tumbles)
    update(race, camera, t, still = false) {
      if (made !== race) paintBand(race);
      camera.getWorldDirection(_dir);
      for (const k of all) k.begin();
      for (const h of race.hazards) {
        const x = h.x - camera.position.x, y = h.y - camera.position.y, z = h.z - camera.position.z;
        if (x * x + y * y + z * z < HVIS.far ** 2 && x * _dir.x + y * _dir.y + z * _dir.z > -HVIS.behind) DRAW[h.kind](h, t, still);
      }
      for (const k of all) k.end();
    },
    // What the last frame drew (tests/kart3d-wake.mjs).
    get state() { return { balls: balls.n, panels: panels.n, blocks: blocks.n, pins: pins.n, poles: poles.n, knobs: knobs.n, band: band.visible }; },
  };
}
