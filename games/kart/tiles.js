// Block Kart - code-drawn pictures for the track tiles on the menu (no image files).
// Cottesloe: the sea, the sand with a painted guide, the Indiana teahouse, Norfolk pines, Marine Parade up high.
// Sunny Loop and Sky Zigzag (UX audit 2026-12-06, finding 6: only Cottesloe had a picture): their own sky, road,
// curb and ramp colours from track.js, so the tile looks like the race.
import { spec } from '../../shared/places/cottesloe.js';
import { TRACKS } from './track.js';

function sky(c, w, h, [top, bot]) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function cloud(c, x, y, r) {
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [dx, dy, k] of [[0, 0, 1], [r * 0.9, r * 0.2, 0.75], [-r * 0.9, r * 0.25, 0.7]]) { c.beginPath(); c.arc(x + dx, y + dy, r * k, 0, Math.PI * 2); c.fill(); }
}

// Sunny Loop: a sun, green grass, and a wide grey loop with red and white curbs and the orange ramp.
function sunny(c, w, h, t) {
  const C = t.colors;
  sky(c, w, h * 0.45, t.sky);
  c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(w * 0.12, h * 0.2, h * 0.13, 0, Math.PI * 2); c.fill();
  cloud(c, w * 0.72, h * 0.16, h * 0.08);
  c.fillStyle = C.island; c.fillRect(0, h * 0.38, w, h);
  const cx = w * 0.5, cy = h * 0.68, rx = w * 0.36, ry = h * 0.24;
  const ring = (r, col, lw, dash = []) => { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash); c.beginPath(); c.ellipse(cx, cy, rx * r, ry * r, 0, 0, Math.PI * 2); c.stroke(); };
  ring(1, C.curbA, 15);
  ring(1, C.curbB, 15, [6, 6]);
  ring(1, C.roadA, 11);
  c.setLineDash([]);
  // the ramp on the near side of the loop
  c.fillStyle = C.ramp; c.beginPath(); c.moveTo(cx - 12, cy + ry + 5); c.lineTo(cx + 12, cy + ry + 5); c.lineTo(cx + 8, cy + ry - 6); c.lineTo(cx - 8, cy + ry - 6); c.closePath(); c.fill();
}

// Sky Zigzag: a purple-to-pink sky, clouds, floating islands, and a teal road zigzagging over a wooden bridge.
function zigzag(c, w, h, t) {
  const C = t.colors;
  sky(c, w, h, t.sky);
  cloud(c, w * 0.15, h * 0.22, h * 0.09); cloud(c, w * 0.84, h * 0.3, h * 0.08);
  for (const [x, y, r] of [[w * 0.12, h * 0.8, 16], [w * 0.88, h * 0.78, 14]]) {
    c.fillStyle = C.island; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.lineTo(x, y + r * 0.9); c.closePath(); c.fill();
    c.fillStyle = '#5fcf5f'; c.fillRect(x - r, y - 3, r * 2, 4);
  }
  const pts = [[w * 0.06, h * 0.55], [w * 0.3, h * 0.3], [w * 0.5, h * 0.7], [w * 0.72, h * 0.32], [w * 0.95, h * 0.58]];
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = C.curbB; c.lineWidth = 14; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  c.strokeStyle = C.roadA; c.lineWidth = 10; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  // the bridge: wooden planks across the middle run
  const [ax, ay] = pts[2], [bx, by] = pts[3];
  c.strokeStyle = C.bridge; c.lineWidth = 3;
  for (let k = 0.2; k <= 0.8; k += 0.15) { const x = ax + (bx - ax) * k, y = ay + (by - ay) * k; c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x + 6, y + 4); c.stroke(); }
  // a ramp on the first climb
  const [rx, ry] = [pts[0][0] + (pts[1][0] - pts[0][0]) * 0.6, pts[0][1] + (pts[1][1] - pts[0][1]) * 0.6];
  c.fillStyle = C.ramp; c.beginPath(); c.arc(rx, ry, 5, 0, Math.PI * 2); c.fill();
}

export function drawTrackTile(c, id, w, h) {
  const t = TRACKS.find((x) => x.id === id);
  if (id === 'sunny' && t) { sunny(c, w, h, t); return; }
  if (id === 'zigzag' && t) { zigzag(c, w, h, t); return; }
  if (id !== 'cottesloe') return;
  const P = spec.palette;
  const sky = c.createLinearGradient(0, 0, 0, h * 0.5); sky.addColorStop(0, P.skyTop); sky.addColorStop(1, P.skyBot);
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const hz = h * 0.48;
  // the sea on the left, the sand sweeping across, Marine Parade's seawall on the right
  c.fillStyle = P.sea; c.beginPath(); c.moveTo(0, hz); c.lineTo(w * 0.55, hz); c.lineTo(w * 0.18, h); c.lineTo(0, h); c.closePath(); c.fill();
  c.fillStyle = P.shallows; c.beginPath(); c.moveTo(w * 0.42, hz); c.lineTo(w * 0.55, hz); c.lineTo(w * 0.3, h); c.lineTo(w * 0.16, h); c.closePath(); c.fill();
  c.fillStyle = P.sand; c.beginPath(); c.moveTo(w * 0.55, hz); c.lineTo(w * 0.8, hz); c.lineTo(w * 0.86, h); c.lineTo(w * 0.28, h); c.closePath(); c.fill();
  c.fillStyle = P.limestone; c.fillRect(w * 0.8, hz - h * 0.12, w * 0.2, h * 0.64);
  c.fillStyle = P.grassD; c.fillRect(w * 0.8, hz - h * 0.14, w * 0.2, h * 0.03);
  c.fillStyle = P.road; c.fillRect(w * 0.82, hz - h * 0.2, w * 0.18, h * 0.06);
  // the painted guide on the sand: dashes and a chevron
  c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.setLineDash([5, 5]);
  c.beginPath(); c.moveTo(w * 0.62, hz + 2); c.lineTo(w * 0.5, h); c.stroke();
  c.beginPath(); c.moveTo(w * 0.7, hz + 2); c.lineTo(w * 0.72, h); c.stroke();
  c.setLineDash([]); c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.56, h * 0.86); c.lineTo(w * 0.62, h * 0.74); c.lineTo(w * 0.68, h * 0.86); c.stroke();
  // the Indiana teahouse: cream with arches, a sage roof and cupola
  const tx = w * 0.62, ty = hz - 2, tw = w * 0.2, th = h * 0.2;
  c.fillStyle = P.sage; c.fillRect(tx - tw * 0.45, ty - th - 5, tw * 0.9, 5); c.beginPath(); c.arc(tx, ty - th - 5, 5, Math.PI, 0); c.fill();
  c.fillStyle = P.cream; c.fillRect(tx - tw / 2, ty - th, tw, th);
  c.fillStyle = P.arch; for (let k = 0; k < 5; k++) { const ax = tx - tw / 2 + 3 + k * (tw - 6) / 5; c.fillRect(ax, ty - th * 0.45, (tw - 6) / 5 - 2, th * 0.45); }
  c.fillStyle = P.awning; c.fillRect(tx - tw * 0.22, ty - th * 0.55, tw * 0.44, 3);
  // Norfolk pines: tall trunks, level tiers
  for (const [px, ph] of [[w * 0.86, h * 0.62], [w * 0.95, h * 0.5], [w * 0.47, h * 0.36]]) {
    c.fillStyle = P.trunk; c.fillRect(px - 1, hz - ph, 2, ph);
    c.fillStyle = P.pine; for (let k = 0; k < 5; k++) { const yy = hz - ph + k * ph * 0.16, ww = 3 + k * 2.4; c.fillRect(px - ww, yy, ww * 2, 2.5); }
  }
  // a dolphin leaping out at sea
  c.strokeStyle = '#2f5d7a'; c.lineWidth = 3; c.beginPath(); c.arc(w * 0.16, hz + h * 0.22, 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
}
