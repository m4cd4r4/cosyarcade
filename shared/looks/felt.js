// The felt look: wool felt, knitting and thread. Colours, the two cloths, and shapes a child knows from a sewing box: cut sheets,
// stitches, pom-poms, balls of yarn, buttons, cotton reels. Drawn in code, no files. Used by Pebble Isle's Critter Village.
import * as THREE from '../../vendor/three.module.js';
import { stuff, feltGrain, knitGrain, lumpy, paint, blend, join, ball, sausage, turned } from './stuff.js';
import { TAU, seeded } from './maths.js';

export const F = {
  moss: ['#86ad5c', '#9cc06c', '#769f55', '#a9c97c'], sage: '#c3d196', ochre: '#efbd57', rose: '#ee9a9c', berry: '#c8506d', plum: '#80507f', teal: '#46a39c', sky: '#97cbe0',
  navy: '#33508a', cream: '#fdf3df', oat: '#ecdab6', brown: '#8f6046', coral: '#f27f60', lilac: '#bfa9de', ink: '#3a3040', wood: ['#e9c48f', '#d7a86c'],
};
export const W = feltGrain(), N = knitGrain();
export const felt = (o = {}, g = {}) => stuff({ vertexColors: true, roughness: 0.96, envMapIntensity: 0.22, ...o }, { grain: W, scale: 0.75, bump: 1.5, tone: 0.3, glow: 0.3, fuzz: 0.3, ...g });
export const knit = (o = {}, g = {}) => felt(o, { grain: N, scale: 0.62, bump: 2.6, tone: 0.42, fuzz: 0.34, ...g });

const flat = { dark: 0 };
// A piece cut from a felt sheet: a THREE.Shape, this thick, with soft edges. Lies in x and y, its front at +z.
export const cut = (shape, thick = 0.1, hex = F.cream, { amp = 0.02, soft = 0.03, curve = 10 } = {}) => paint(lumpy(new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, thick - soft * 2), bevelEnabled: true, bevelSize: soft, bevelThickness: soft, bevelSegments: 2, curveSegments: curve }).translate(0, 0, -thick / 2 + soft), amp, 2.4), hex, flat);
export const shapeOf = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
export const heart = (s = 1) => { const h = new THREE.Shape(), p = (x, y) => [x * s, y * s]; h.moveTo(...p(0, -0.95)); h.bezierCurveTo(...p(-0.55, -0.5), ...p(-1.12, -0.05), ...p(-1.05, 0.42)); h.bezierCurveTo(...p(-0.98, 0.95), ...p(-0.25, 1.02), ...p(0, 0.5)); h.bezierCurveTo(...p(0.25, 1.02), ...p(0.98, 0.95), ...p(1.05, 0.42)); h.bezierCurveTo(...p(1.12, -0.05), ...p(0.55, -0.5), ...p(0, -0.95)); return h; };

// Thread along a line of points: a stitch every `step` metres, `long` of it showing. over(p, dir): where each one lies instead (blanket stitch).
const bit = new THREE.SphereGeometry(1, 5, 4), up = new THREE.Vector3(0, 1, 0);
export function stitch(from, to, r = 0.035, hex = F.cream) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), l = d.length();
  return paint(bit.clone().scale(r, l / 2 + r * 0.4, r).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), hex, flat);
}
export function sew(pts, { step = 0.3, long = 0.6, r = 0.035, hex = F.cream, closed = false } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), n = Math.max(1, Math.round(c.getLength() / step)), a = new THREE.Vector3(), b = new THREE.Vector3(), out = [];
  for (let i = 0; i < n; i++) { c.getPointAt((i + 0.5 - long / 2) / n, a); c.getPointAt((i + 0.5 + long / 2) / n, b); out.push(stitch(a.toArray(), b.toArray(), r, hex)); }
  return out;
}

// A pom-pom: a ball of wool ends, every one pointing out. tones: from the shade underneath to the light on top.
const strand = new THREE.ConeGeometry(0.075, 0.34, 4).translate(0, 0.1, 0);
export function pompom(r, tones, seed = 1, { thick = 1, squash = 0.94 } = {}) {
  const q = seeded(seed), n = Math.round(230 * r * r + 70), out = [paint(ball(r * 0.86, 1, squash, 1, 14, 10), tones[0], flat)], Q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 1.94, a = i * 2.39996 + q() * 0.4, k = Math.sqrt(Math.max(0, 1 - y * y)), s = (0.8 + q() * 0.5) * Math.min(1.25, 0.6 + r * 0.55) * thick;
    v.set(Math.cos(a) * k + (q() - 0.5) * 0.35, y + (q() - 0.5) * 0.35, Math.sin(a) * k + (q() - 0.5) * 0.35).normalize();
    out.push(paint(strand.clone().scale(s, s, s).applyQuaternion(Q.setFromUnitVectors(up, v)).translate(Math.cos(a) * k * r * 0.86, y * r * 0.86 * squash, Math.sin(a) * k * r * 0.86), blend(tones[1 + ((q() * (tones.length - 1)) | 0)], tones[0], Math.max(0, 0.45 - y * 0.6)), flat));
  }
  return out;
}
// A ball of yarn: thread wound this way and that round it, one end trailing off.
export function yarn(r, hex, dark, seed = 1, wraps = 15) {
  const q = seeded(seed), out = [paint(ball(r * 0.95, 1, 1, 1, 14, 10), dark, flat)], E = new THREE.Euler();
  for (let i = 0; i < wraps; i++) { const side = (i % 5 - 2) * r * 0.2, k = Math.sqrt(r * r - side * side); E.set(((i / 5) | 0) * 1.1 + q() * 0.2, i * 0.4, ((i / 5) | 0) * 0.9); out.push(paint(new THREE.TorusGeometry(k, r * 0.105, 5, 20).translate(0, 0, side).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(E)), blend(hex, dark, q() * 0.35), flat)); }
  return out.map((g) => g.translate(0, r, 0));
}
// A button, lying flat, its face up at y = 0.12: a rim and four holes with thread across them.
export function button(r, hex, thread = F.cream) {
  const s = r / 0.4;
  return [paint(turned([[0.001, 0.02], [0.36, 0.0], [0.4, 0.05], [0.38, 0.12], [0.3, 0.125], [0.27, 0.085], [0.001, 0.085]], 20).scale(s, s, s), hex, flat),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => paint(ball(0.045 * s, 1, 0.5, 1, 6, 4).translate(x * 0.085 * s, 0.088 * s, z * 0.085 * s), F.ink, flat)),
    stitch([-0.085 * s, 0.1 * s, -0.085 * s], [0.085 * s, 0.1 * s, 0.085 * s], 0.024 * s, thread), stitch([0.085 * s, 0.1 * s, -0.085 * s], [-0.085 * s, 0.1 * s, 0.085 * s], 0.024 * s, thread)];
}
// A cotton reel standing up: two wooden ends, thread wound between them, one turn lying across the rest.
export function reel(r, h, hex, dark = blend(hex, F.ink, 0.25)) {
  const e = Math.min(h * 0.2, 0.2), side = [[0.001, e]], n = Math.max(4, Math.round((h - 2 * e) / 0.11));
  for (let i = 0; i < n; i++) { const y = e + ((h - 2 * e) * i) / n, d = (h - 2 * e) / n; side.push([r * 0.8, y + d * 0.08], [r * 0.8 + 0.045, y + d * 0.5], [r * 0.8, y + d * 0.92]); }
  side.push([0.001, h - e]);
  const end = (y) => paint(turned([[0.001, 0], [r * 0.93, 0], [r, e * 0.3], [r, e * 0.7], [r * 0.93, e], [0.001, e]], 26).translate(0, y, 0), F.wood[0], { dark: 0.15, rise: e });
  return [end(0), end(h - e), paint(turned(side, 26), (x, y) => blend(hex, dark, 0.5 + 0.5 * Math.sin(y * 57)), flat), paint(ball(r * 0.2, 1, 0.12, 1, 12, 5).translate(0, h, 0), F.brown, flat)];
}
// a wooden knitting needle standing in the ground, its round end up
export const needle = (h, hex, r = 0.06) => [paint(sausage([[0, -0.1, 0], [0, h * 0.5, 0], [0, h, 0]], r, r, { seg: 3, round: 7 }), F.wood[1], { dark: 0.2, rise: 0.3 }), paint(ball(r * 2.3, 1, 0.9, 1, 9, 7).translate(0, h + r, 0), hex, flat)];
export const around = (n, r, y, f = (a) => a) => Array.from({ length: n }, (_, i) => { const a = f((i / n) * TAU); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
