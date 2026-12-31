// kart3d: the words along the Perth city road (docs/kart3d/perth/PLAN.md), so a player
// can tell which city it is: PERTH under the start arch, and the names of four places as the road comes to
// them. Painted card on two posts, right over the road, so no driver can miss one and nobody can hit one. One piece, one picture.
import * as THREE from '../../vendor/three.module.js';
import { pointOn } from './graph.js';
import { Shape, COLOURS } from './perth-card.js';

export const SIGNS = {
  foot: 8, thick: 0.5, post: 1.7,      // metres: a board's foot over the road, how thick it is, its posts past the road's edge
  letter: 3,                           // metres from the top of one line to the next
  sight: 45,                           // it is turned to face whoever comes, this far back
  start: { word: 'PERTH', foot: 7.9, size: 4.4, gap: 0.5, beam: 13.2 }, // five squares hung on string from the arch's beam
  // metres along the road, and the lines of the board; clear of leaps, forks and things to dodge
  roads: [[185, ['Kings Park']], [1050, ['St Georges', 'Terrace']], [1668, ['William', 'Street']], [2322, ['Riverside', 'Drive']]],
};
const N = 2048, H = 1536, PX = 64, GREEN = '#1f7a4d', CREAM = '#fff7e2', INKS = ['#d8574a', '#e09a1f', '#4c8fc9', '#3f9b58', '#8a63b8'];
const font = (size) => `900 ${size}px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif`;

// Where each stands, and the way it faces: { d, lines, x, y (the road's), z, yaw, hw, h (the road's heading) }.
export function signSpots(track, S = SIGNS) {
  const R = track.graph.main;
  return S.roads.map(([d, lines]) => { const p = pointOn(R, d, 0), q = pointOn(R, d - S.sight, 0); return { d, lines, x: p.x, y: p.s.y, z: p.z, yaw: Math.atan2(q.x - p.x, q.z - p.z), hw: p.s.hw, h: p.h }; });
}

// The picture: the five squares, then the boards, and a white corner that everything plain wears. Returns [texture, rects],
// each { u0, v0, u1, v1, wide, high (m) }.
function picture(S) {
  const cv = document.createElement('canvas'), rects = [], at = { x: 0, y: 0, row: 0 }; cv.width = N; cv.height = H;
  const c = cv.getContext('2d');
  const card = (w, h, col, lines, size, line) => {
    if (at.x + w > N) { at.x = 0; at.y += at.row + 8; at.row = 0; }
    if (at.y + h > H - 24) throw new Error(`signs: no room in the picture for ${lines.join(' ')}`);
    const { x, y } = at; at.x += w + 8; at.row = Math.max(at.row, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(60,30,5,.07)'; for (let i = 0; i < w; i += 9) c.fillRect(x + i, y, 4, h);
    c.strokeStyle = CREAM; c.lineWidth = 9; c.strokeRect(x + 13, y + 13, w - 26, h - 26);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font(size); c.fillStyle = CREAM; c.strokeStyle = 'rgba(40,20,5,.45)'; c.lineWidth = size * 0.07; c.lineJoin = 'round';
    lines.forEach((t, i) => { const X = x + w / 2, Y = y + h / 2 + (i - (lines.length - 1) / 2) * line + size * 0.05; c.strokeText(t, X, Y); c.fillText(t, X, Y); });
    c.restore(); rects.push({ u0: x / N, u1: (x + w) / N, v0: 1 - (y + h) / H, v1: 1 - y / H, wide: w / PX, high: h / PX });
  };
  const s = S.start.size * PX, size = S.letter * PX * 0.9;
  [...S.start.word].forEach((l, i) => card(s, s, INKS[i % 5], [l], s * 0.84, 0));
  for (const [, lines] of S.roads) { c.font = font(size); card(Math.ceil(Math.max(...lines.map((t) => c.measureText(t).width)) + 90), Math.ceil(lines.length * S.letter * PX + 60), GREEN, lines, size, S.letter * PX); }
  c.fillStyle = '#ffffff'; c.fillRect(N - 24, H - 24, 24, 24);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return [map, rects];
}

export function signs(track, S = SIGNS) {
  const [map, rects] = picture(S), G = new Shape(), C = (v) => new THREE.Color(v), white = C('#ffffff'), edge = C(COLOURS.walls[1]), pale = C(COLOURS.pale), D = Array(4).fill([1 - 12 / N, 12 / H]);
  // points on a thing at o: `a` metres to the right as you come to it, `b` up, `c` towards you
  const spot = (o) => { const s = Math.sin(o.yaw), k = Math.cos(o.yaw); return [(a, b, c) => [o.x + a * k + c * s, b, o.z - a * s + c * k], (a, c) => [a * k + c * s, 0, -a * s + c * k]]; };
  function board(o, a, y, r) { // the same words on its back
    const [P, F] = spot(o), L = a - r.wide / 2, R = a + r.wide / 2, T = S.thick / 2, top = y + r.high, U = [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]];
    G.quad(P(L, y, T), P(R, y, T), P(R, top, T), P(L, top, T), F(0, 1), U, white); G.quad(P(R, y, -T), P(L, y, -T), P(L, top, -T), P(R, top, -T), F(0, -1), U, white);
    for (const [x, e] of [[L, -1], [R, 1]]) G.quad(P(x, y, T), P(x, y, -T), P(x, top, -T), P(x, top, T), F(e, 0), D, edge);
    for (const [h, e] of [[y, -1], [top, 1]]) G.quad(P(L, h, T), P(R, h, T), P(R, h, -T), P(L, h, -T), [0, e, 0], D, edge);
  }
  function bar(o, a0, a1, y0, y1, w) { // a post, a string or a tie: a plain stick, w its half thickness front to back
    const [P, F] = spot(o); for (const e of [-1, 1]) { G.quad(P(a0, y0, w * e), P(a1, y0, w * e), P(a1, y1, w * e), P(a0, y1, w * e), F(0, e), D, pale); const x = e < 0 ? Math.min(a0, a1) : Math.max(a0, a1); G.quad(P(x, y0, -w), P(x, y0, w), P(x, y1, w), P(x, y1, -w), F(e, 0), D, pale); }
  }
  const p = pointOn(track.graph.main, track.startAt, 0), word = [...S.start.word], o = { x: p.x, z: p.z, yaw: p.h + Math.PI };
  word.forEach((_, i) => { const a = (i - (word.length - 1) / 2) * (S.start.size + S.start.gap), y = p.s.y + S.start.foot + (i % 2 ? 0.25 : -0.1); board(o, a, y, rects[i]); for (const e of [-1.5, 1.5]) bar(o, a + e - 0.06, a + e + 0.06, y + S.start.size, p.s.y + S.start.beam, 0.06); });
  signSpots(track, S).forEach((q, i) => {
    const r = rects[word.length + i], y = q.y + S.foot, out = (q.hw + S.post) / Math.abs(Math.cos(q.yaw - q.h));
    board(q, 0, y, r);
    for (const e of [-1, 1]) { bar(q, e * out - 0.35, e * out + 0.35, q.y - 4, y + r.high + 0.5, 0.35); if (out > r.wide / 2) for (const h of [0.6, r.high - 0.6]) bar(q, (e * r.wide) / 2, e * out, y + h - 0.18, y + h + 0.18, 0.12); }
  });
  // a little light of its own, so the words read at sunset
  return { geometry: G.geometry(), material: new THREE.MeshLambertMaterial({ map, vertexColors: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.22 }) };
}
