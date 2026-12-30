// The small wooden things Sky Hop's hero picker and world map share (wood.js): gum trees, stars, crowns, padlocks, signs, a ribbon.
import { THREE, P, THICK, put, group, piece, ball, disc, smoothly, carved, turned } from '../../home-wood-stuff.js';
import { nameOf } from '../../home-wood-letters.js';

export const starPts = (r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, k = i % 2 ? r * 0.5 : r; return [Math.cos(a) * k, Math.sin(a) * k]; });
export const star = (g, x, y, z, r, on) => { piece(g, starPts(r * 1.32), on ? P.ink : '#8d7458', x, y, z, 0.5); piece(g, starPts(r), on ? '#ffc93a' : '#d9c6a2', x, y, z + 0.05, 0.6); };

export function ribbon(pts, half, n = 40) { // a strip along a curve
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))), a = [], b = [];
  for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n); a.push([p.x + t.y * half, p.y - t.x * half]); b.push([p.x - t.y * half, p.y + t.x * half]); }
  return [...a, ...b.reverse()];
}
export function gumTree(g, x, y, z, s) { // a pale trunk in two forks, and a crown of flat olive balls
  const at = (pts) => pts.map(([a, b]) => [a * s, b * s]);
  piece(g, at([[-0.07, 0], [0.07, 0], [0.04, 0.52], [-0.04, 0.52]]), '#f1e8d8', x, y, z, 0.7);
  for (const k of [-1, 1]) piece(g, at([[-0.03, 0.4], [0.03, 0.4], [k * 0.2 + 0.02, 0.72], [k * 0.2 - 0.02, 0.72]]), '#f1e8d8', x, y, z, 0.6);
  for (const [dx, dy, r, hex] of [[-0.2, 0.74, 0.22, '#6f9448'], [0.21, 0.78, 0.23, '#7fa552'], [0, 0.95, 0.24, '#8eb45c']]) put(g, ball(r * s, 18, 12), hex, x + dx * s, y + dy * s, z + 0.09, [1, 0.85, 0.45]);
}
export function crown(g, x, y, z, s) { // its foot at y
  const pts = [[-0.32, 0], [0.32, 0], [0.38, 0.36], [0.17, 0.18], [0, 0.42], [-0.17, 0.18], [-0.38, 0.36]].map(([a, b]) => [a * s, b * s]);
  piece(g, pts.map(([a, b]) => [a * 1.17, (b - 0.18 * s) * 1.22 + 0.18 * s]), P.ink, x, y, z, 0.6); piece(g, pts, '#ffc93a', x, y, z + 0.06, 0.8);
  for (const [a, b, hex] of [[-0.38, 0.38, P.red], [0, 0.44, P.teal], [0.38, 0.38, P.red]]) put(g, ball(0.055 * s, 12, 8), hex, x + a * s, y + b * s, z + 0.12);
}
export function padlock(parent, x, y, z, s) { // on its own, so it can wiggle
  const g = group(parent, x, y, z, true); g.scale.setScalar(s);
  put(g, new THREE.TorusGeometry(0.15, 0.045, 10, 22, Math.PI), '#8a93a6', 0, 0.08, 0.07); for (const k of [-1, 1]) piece(g, [[-0.045, -0.05], [0.045, -0.05], [0.045, 0.09], [-0.045, 0.09]], '#8a93a6', k * 0.15, 0, 0.02, 0.7);
  piece(g, smoothly([[-0.27, -0.28], [0.27, -0.28], [0.28, 0.04], [-0.28, 0.04]], 40), P.ink, 0, 0, 0); piece(g, smoothly([[-0.22, -0.23], [0.22, -0.23], [0.23, 0], [-0.23, 0]], 40), P.yellow, 0, 0, 0.06);
  piece(g, disc(0.05, 0.05, 16), P.ink, 0, -0.08, 0.17, 0.3); piece(g, [[-0.022, -0.18], [0.022, -0.18], [0.022, -0.08], [-0.022, -0.08]], P.ink, 0, 0, 0.17, 0.3);
  return g;
}
export const CUPS = { gold: '#ffc93a', silver: '#cfd6de', bronze: '#c9824a' };
export function cup(g, x, y, z, s, hex = CUPS.gold) { // an island's trophy
  const q = group(g, x, y, z); q.scale.setScalar(s);
  put(q, turned([[0, 0], [0.24, 0], [0.24, 0.1], [0.09, 0.14], [0.06, 0.34], [0.2, 0.44], [0.29, 0.62], [0.31, 0.86], [0.26, 0.86], [0, 0.7]], 26), hex); for (const k of [-1, 1]) put(q, new THREE.TorusGeometry(0.12, 0.035, 8, 20), hex, k * 0.33, 0.67, 0);
}
// A painted board with words on it, h high, its middle at 0,0. no: a number on a badge before the words. Gives { g, w }
export function board(parent, text, h, hex, seed, no) {
  const g = group(parent), { geo, w } = nameOf(text), k = h * 0.47, bw = no ? h * 0.72 : 0, gap = no ? h * 0.2 : 0, W = w * k + bw + gap + h * 0.75;
  piece(g, carved(W + 0.14, h + 0.14, seed, { wave: 0.03 }), hex, 0, 0, 0); piece(g, carved(W - 0.04, h - 0.04, seed + 9, { wave: 0.025 }), P.white, 0, 0, 0.09);
  const x0 = -W / 2 + h * 0.36; put(g, geo, P.ink, x0 + bw + gap + (w * k) / 2, /[gjpy]/.test(text) ? h * 0.035 : -h * 0.02, 0.09 + THICK, [k, k, 0.7]);
  if (no) { piece(g, disc(bw / 2, bw / 2, 30), hex, x0 + bw / 2, 0, 0.09 + THICK * 0.6, 0.8); const n = nameOf(String(no), 0.1), q = Math.min(bw * 0.56, (bw * 0.74) / n.w); put(g, n.geo, P.white, x0 + bw / 2, -q * 0.05, 0.09 + THICK * 1.4, [q, q, 0.7]); }
  return { g, w: W + 0.14 };
}

// Take a group's pieces away for good
export function clear(g) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); g.removeFromParent(); }
