// The card everything is laid on: one thick handmade card, the same shape and size on every island, painted once as a frame that
// CSS stretches (border-image). Only the thin trim round it changes: a clay coil, twine and leaves, a line of stitches, or a string of beads. Styles: style.css, "body.looks".
import { mix, seeded } from '../../../shared/looks/maths.js';

const N = 240, CUT = 80, IN = 24, R = 50, TAU = Math.PI * 2;    // the painting's side; how much of it is a corner; how far in the trim runs, and round what radius
// r: a bead's half length and half width; slant: how far it lies across the line; corner, side: beads round one corner and along one side
const TRIMS = {
  clay: { tones: ['#f2866c', '#ffab88'], dark: '#c4573f', r: [13, 9.5], slant: 0.95, corner: 5, side: 4 },
  leaf: { tones: ['#d9b98a', '#c9a271'], dark: '#8d6745', r: [8, 4.4], slant: 0.75, corner: 9, side: 8, sprig: ['#6f9b4c', '#94b95e', '#58824a'] },
  beads: { tones: ['#e0483a', '#f7c53d', '#3b80cf'], darks: ['#a3281d', '#b98312', '#224f8c'], dark: '#a3281d', r: [10.5, 10.5], slant: 0, corner: 5, side: 4 },   // round beads on a string, three colours in turn
  thread: { tones: ['#f27f60', '#f6a78c'], dark: '#c9553c', r: [11.5, 3.6], slant: 0, corner: 4, side: 3 },
};
const oval = (g, a, b) => { g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, TAU); g.fill(); };
const round = (g, inset, r) => { g.beginPath(); g.roundRect(inset, inset, N - 2 * inset, N - 2 * inset, r); };

function beadsOf(T) { // where the beads lie: one corner and one side, then turned three times
  const one = [], e = CUT - IN - R, len = e * 2 + (R * Math.PI) / 2, all = [];
  for (let i = 0; i < T.corner; i++) {
    const d = ((i + 0.5) / T.corner) * len, a = Math.PI + (d - e) / R;
    one.push(d < e ? [IN, CUT - d, -Math.PI / 2] : d > len - e ? [CUT - (len - d), IN, 0] : [IN + R + Math.cos(a) * R, IN + R + Math.sin(a) * R, a + Math.PI / 2]);
  }
  for (let i = 0; i < T.side; i++) one.push([mix(CUT, N - CUT, (i + 0.5) / T.side), IN, 0]);
  for (let k = 0; k < 4; k++) for (const [x, y, a] of one) {
    const t = (k * Math.PI) / 2, X = x - N / 2, Y = y - N / 2;
    all.push([N / 2 + X * Math.cos(t) - Y * Math.sin(t), N / 2 + X * Math.sin(t) + Y * Math.cos(t), a + t]);
  }
  return all;
}
function bead(g, T, [x, y, a], i, under) {
  g.save(); g.translate(x, y); g.rotate(a + T.slant);
  const n = i % T.tones.length, dark = T.darks ? T.darks[n] : T.dark;
  if (under) { g.fillStyle = dark; oval(g, T.r[0] + 1.6, T.r[1] + 1.6); } else {
    const s = g.createRadialGradient(-T.r[0] * 0.3, -T.r[1] * 0.4, 0.5, 0, 0, T.r[0]);
    s.addColorStop(0, '#fff1e0'); s.addColorStop(0.35, T.tones[n]); s.addColorStop(1, dark); g.fillStyle = s; oval(g, T.r[0], T.r[1]);
  }
  g.restore();
}
function sprig(g, T, k) {
  g.save(); g.translate(N / 2, N / 2); g.rotate((k * Math.PI) / 2); g.translate(IN + 15 - N / 2, IN + 15 - N / 2); g.strokeStyle = 'rgba(50,80,40,0.55)'; g.lineWidth = 1.2;
  [[-0.75, 30], [2.35, 30], [-0.1, 22], [1.67, 22], [0.79, 20]].forEach(([a, len], i) => {
    g.save(); g.rotate(a); g.fillStyle = T.sprig[i % 3];
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.85, 0); g.stroke(); g.restore();
  });
  g.restore();
}
function paintCard(trim) {
  const T = TRIMS[trim], c = document.createElement('canvas'), g = c.getContext('2d'), q = seeded(7), beads = beadsOf(T); c.width = c.height = N;
  g.fillStyle = '#fff5e0'; round(g, IN - 4, R + 4); g.fill(); g.save(); g.clip();
  for (let i = 0; i < 2600; i++) { g.save(); g.fillStyle = q() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(196,150,96,0.10)'; g.translate(q() * N, q() * N); g.rotate(q() * 3); oval(g, 0.6 + q() * 2.6, 0.5 + q()); g.restore(); }   // pressed fibre
  for (let k = 0; k < 7; k++) { g.lineWidth = 20 + k * 5; g.strokeStyle = 'rgba(176,112,62,0.045)'; round(g, IN, R); g.stroke(); }   // it dips towards its rim
  g.restore();
  beads.forEach((b, i) => bead(g, T, b, i, true)); beads.forEach((b, i) => bead(g, T, b, i, false));
  if (T.sprig) for (let k = 0; k < 4; k++) sprig(g, T, k);
  return c.toDataURL();
}
const kept = {};
export function layCards(trim) { // each time an island is loaded
  kept[trim] ||= paintCard(trim);
  const b = document.body; b.classList.add('looks');
  b.style.setProperty('--card', `url(${kept[trim]})`); b.style.setProperty('--trim', TRIMS[trim].tones[0]); b.style.setProperty('--trim-dark', TRIMS[trim].dark);
}
