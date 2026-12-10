// Sky Hop caves, drawing only (docs/skyhop/ROOT-CAVE-PLAN.md): the hollow stump and the exit stump on the surface,
// the cave's back wall, its roots (glowing, grey, reeling), the root tangles, mushrooms, puddles and opal seam, and
// the dark circle that closes on the cat between rooms. cave.js holds the rules; game.js calls these.
// Own drawings in code: no sprites, no copies.

const T = 32;
const h3 = (a, b) => { let h = (a * 73856093) ^ (b * 19349663); h = (h ^ (h >>> 13)) >>> 0; return h % 1000; };

// The dark circle: everything dark but a round hole of radius R around (cx, cy), in screen space.
export function drawIris(ctx, cx, cy, R, w, h) {
  ctx.save();
  ctx.fillStyle = '#0d0a12';
  ctx.beginPath();
  ctx.rect(-10, -10, w + 20, h + 20);
  if (R > 0.5) ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill('evenodd');
  if (R > 0.5) { // a soft warm rim so the circle reads as a hole, not a cut
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,214,140,.25)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// A gum stump, 2 tiles tall: grey-brown bark with grooves, roots flaring into the lawn, the cut top as rings.
// way 'in' has a dark hole on top with gold sparkles drifting up out of it; 'out' is whole with a leafy shoot.
export function drawStump(ctx, s, t, way) {
  const x = s.x, w = s.w, top = s.y, bot = s.y + 2 * T, mx = x + w / 2;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // flared roots into the grass
  ctx.fillStyle = '#6d5a48';
  for (const [dx, sp] of [[-1, 18], [1, 18], [-0.35, 8], [0.35, 8]]) {
    ctx.beginPath();
    const ex = mx + dx * (w / 2 + sp);
    ctx.moveTo(mx + dx * (w / 2 - 12), bot - 22);
    ctx.quadraticCurveTo(mx + dx * (w / 2 + 2), bot - 6, ex, bot + 2);
    ctx.lineTo(mx + dx * (w / 2 - 16), bot + 2);
    ctx.closePath(); ctx.fill();
  }
  // trunk: a little wider at the base
  ctx.beginPath();
  ctx.moveTo(x + 3, top + 8); ctx.lineTo(x - 2, bot); ctx.lineTo(x + w + 2, bot); ctx.lineTo(x + w - 3, top + 8); ctx.closePath();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#5f4d3e'); g.addColorStop(0.45, '#8a735c'); g.addColorStop(1, '#584536');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3a2c20'; ctx.stroke();
  // bark grooves
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(58,44,32,.55)';
  for (let k = 1; k < 5; k++) {
    const gx = x + (w * k) / 5;
    ctx.beginPath(); ctx.moveTo(gx, top + 14); ctx.quadraticCurveTo(gx + (k % 2 ? 3 : -3), top + 34, gx + (k - 2.5) * 1.2, bot - 4); ctx.stroke();
  }
  // the cut top: pale wood rings
  ctx.beginPath(); ctx.ellipse(mx, top + 8, w / 2 - 2, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e0c28e'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#3a2c20'; ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#b8955f';
  ctx.beginPath(); ctx.ellipse(mx, top + 8, w / 2 - 9, 6, 0, 0, Math.PI * 2); ctx.stroke();
  if (way === 'in') {
    // the hollow: dark, with a glint of gold deep inside
    ctx.beginPath(); ctx.ellipse(mx, top + 8, w / 2 - 12, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1b120c'; ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) { // sparkles drifting up out of the hole
      const ph = (t * 0.6 + k / 4) % 1;
      const sx = mx + Math.sin(t * 1.3 + k * 2.1) * 9, sy = top + 6 - ph * 46, a = Math.sin(ph * Math.PI) * 0.9;
      ctx.fillStyle = `rgba(255,214,90,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 1.4, sy - 1.4); ctx.lineTo(sx + 4, sy); ctx.lineTo(sx + 1.4, sy + 1.4);
      ctx.lineTo(sx, sy + 4); ctx.lineTo(sx - 1.4, sy + 1.4); ctx.lineTo(sx - 4, sy); ctx.lineTo(sx - 1.4, sy - 1.4); ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  } else {
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#b8955f';
    ctx.beginPath(); ctx.ellipse(mx, top + 8, 4, 2, 0, 0, Math.PI * 2); ctx.stroke();
    // a new leafy shoot growing from the side
    ctx.strokeStyle = '#4f8a34'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + w - 6, top + 22); ctx.quadraticCurveTo(x + w + 6, top + 12, x + w + 8, top); ctx.stroke();
    ctx.fillStyle = '#79c454';
    for (const [lx, ly, a] of [[x + w + 8, top, -0.6], [x + w + 3, top + 12, 0.5]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, 6, 3, a, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---- the cave room

// The back wall, in screen space: warm earth in wavy bands that slide slower than the room, pebbles in them, and
// dim root shapes far back. Dark enough that the cat's glow and the glow-worms carry the light.
export function drawCaveBack(ctx, th, camX, camY, w, h, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#24181a'); g.addColorStop(1, '#3a2822');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const px = camX * 0.35;
  const bands = ['#3b2a24', '#45302a', '#3d2b28', '#4b352b', '#3f2d26'];
  for (let b = 0; b < bands.length; b++) {
    const y0 = h * (0.12 + b * 0.18) - camY * 0.2;
    ctx.fillStyle = bands[b];
    ctx.beginPath(); ctx.moveTo(-10, h + 10);
    for (let x = -10; x <= w + 20; x += 20) {
      const wx = x + px;
      ctx.lineTo(x, y0 + Math.sin(wx * 0.012 + b * 1.7) * 10 + Math.sin(wx * 0.031 + b) * 4);
    }
    ctx.lineTo(w + 20, h + 10); ctx.closePath(); ctx.fill();
  }
  // pebbles in the bands
  for (let i = 0; i < 46; i++) {
    const wx = i * 97 + (i * i * 13) % 61, x = ((wx - px) % (w + 80) + w + 80) % (w + 80) - 40;
    const y = h * 0.15 + ((i * 53) % 100) / 100 * h * 0.8 - camY * 0.2;
    ctx.fillStyle = i % 3 ? 'rgba(120,92,72,.45)' : 'rgba(150,120,96,.35)';
    ctx.beginPath(); ctx.ellipse(x, y, 3 + (i % 4), 2 + (i % 3), (i % 5) * 0.6, 0, Math.PI * 2); ctx.fill();
  }
  // far roots: dim curves down from the top
  ctx.strokeStyle = 'rgba(90,64,48,.55)'; ctx.lineCap = 'round';
  const fx = camX * 0.55;
  for (let i = 0; i < 9; i++) {
    const x = ((i * 173 - fx) % (w + 200) + w + 200) % (w + 200) - 100, len = h * (0.25 + (i % 4) * 0.1);
    ctx.lineWidth = 5 - (i % 3);
    ctx.beginPath(); ctx.moveTo(x, -5);
    ctx.bezierCurveTo(x + 20, len * 0.3, x - 18, len * 0.6, x + Math.sin(t * 0.4 + i) * 4, len);
    ctx.stroke();
  }
}

// A tile colour as the night mask leaves it (drawNight: shade laid over at alpha dark), so earth drawn after the
// mask matches the masked tiles beside it.
const rgb = (s) => s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.split(',').map(Number);
const dim = (hex, shade, dark) => { const a = rgb(hex), b = rgb(shade); return `rgb(${a.map((v, i) => Math.round(v * (1 - dark) + b[i] * dark)).join(',')})`; };

// Packed earth over a world rect: strata lines, pebbles, and (above the roof) faint roots reaching down from the
// park overhead. World-anchored, so it scrolls with the room.
function earth(ctx, x0, y0, x1, y1, th, dark, roots) {
  const sh = th.shade || '14,16,52', base = dim(th.ground, sh, dark), dot = dim(th.groundD, sh, dark), line = dim(th.edge, sh, dark * 0.5);
  ctx.fillStyle = base; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = line; ctx.globalAlpha = 0.45; ctx.lineWidth = 2.5; // strata
  for (let sy = Math.floor(y0 / 88) * 88; sy < y1; sy += 88) {
    ctx.beginPath();
    for (let x = Math.floor(x0 / 24) * 24; x <= x1 + 24; x += 24) {
      const yy = sy + Math.sin(x * 0.011 + sy) * 7 + Math.sin(x * 0.037) * 2;
      if (x <= x0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const C = 40; // pebbles, one chance per 40 px cell
  for (let cy = Math.floor(y0 / C); cy * C < y1; cy++) for (let cx = Math.floor(x0 / C); cx * C < x1; cx++) {
    const h = h3(cx, cy + 977);
    if (h % 3) continue;
    ctx.fillStyle = h % 2 ? dot : line;
    ctx.beginPath(); ctx.ellipse(cx * C + (h % C), cy * C + ((h >> 4) % C), 2.5 + (h % 4), 1.8 + (h % 3), (h % 7) * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  if (roots) { // faint roots from the trees above, down into the roof
    ctx.strokeStyle = dim(th.root || '#8a6a4a', sh, dark * 0.8);
    for (let k = Math.floor(x0 / 150); k * 150 < x1; k++) {
      const h = h3(k, 31);
      if (h % 3 === 0) continue;
      const rx = k * 150 + (h % 90);
      ctx.lineWidth = 2 + (h % 3);
      ctx.beginPath(); ctx.moveTo(rx, y0);
      ctx.bezierCurveTo(rx + 18, y0 + (y1 - y0) * 0.35, rx - 14, y0 + (y1 - y0) * 0.7, rx + (h % 13) - 6, y1);
      ctx.stroke();
      ctx.lineWidth = 1.2; // a side root
      const my = y0 + (y1 - y0) * (0.4 + (h % 30) / 100);
      ctx.beginPath(); ctx.moveTo(rx + 4, my); ctx.quadraticCurveTo(rx + 20, my + 10, rx + 30, my + 26); ctx.stroke();
    }
  }
  ctx.restore();
}

// Around the room, after the night mask: earth over the roof (a tall screen shows a lot of it) and under the ledges,
// and the pits fading to black at the bottom so they read as drops, not floors.
export function drawCaveFill(ctx, L, cam, w, h, th, dark) {
  const xa = cam.x - 20, xb = cam.x + w + 20, bot = L.ny * T, yb = cam.y + h + 20;
  if (cam.y < 0) earth(ctx, xa, cam.y - 20, xb, 0, th, dark, true);
  const solid = (tx) => L.tiles[(L.ny - 1) * L.nx + tx] === 1;
  const t0 = Math.max(0, Math.floor(xa / T)), t1 = Math.min(L.nx - 1, Math.ceil(xb / T));
  for (let tx = t0; tx <= t1;) { // runs of the bottom row: ledge (earth under it) or pit (black under it)
    const s = solid(tx);
    let e = tx; while (e + 1 <= t1 && solid(e + 1) === s) e++;
    const x0 = tx * T, x1 = (e + 1) * T;
    if (s) { if (yb > bot) earth(ctx, x0, bot, x1, yb, th, dark, false); }
    else {
      const g = ctx.createLinearGradient(0, bot - 3.5 * T, 0, bot);
      g.addColorStop(0, 'rgba(10,6,5,0)'); g.addColorStop(0.6, 'rgba(10,6,5,.55)'); g.addColorStop(1, 'rgba(10,6,5,.96)');
      ctx.fillStyle = g; ctx.fillRect(x0, bot - 3.5 * T, x1 - x0, 3.5 * T);
      ctx.fillStyle = 'rgb(10,6,5)'; ctx.fillRect(x0, bot, x1 - x0, Math.max(0, yb - bot));
    }
    tx = e + 1;
  }
}

// A cave's '=' shelf: a thick root lying across, bark grain along it, a knot here and there, rootlets hanging under.
// joinL / joinR: another shelf tile on that side (no rounded end there). Fits the cloud's box, so the night mask fits.
export function drawRootShelf(ctx, x, y, joinL, joinR, h) {
  const x0 = joinL ? x - 1 : x + 1, x1 = joinR ? x + T + 1 : x + T - 1, rL = joinL ? 0 : 7, rR = joinR ? 0 : 7;
  ctx.save();
  ctx.lineCap = 'round';
  const o0 = joinL ? x : x0 - 1, o1 = joinR ? x + T : x1 + 1; // the outline stops at a join, so no dark seam shows
  ctx.fillStyle = '#3a2618'; ctx.beginPath(); ctx.roundRect(o0, y - 3, o1 - o0, 17, [rL, rR, rR, rL]); ctx.fill();
  ctx.fillStyle = '#7a5638'; ctx.beginPath(); ctx.roundRect(x0, y - 1.5, x1 - x0, 14, [rL, rR, rR, rL]); ctx.fill();
  ctx.fillStyle = '#a27c54'; ctx.fillRect(x0 + (joinL ? 0 : 4), y - 1, x1 - x0 - (joinL ? 0 : 4) - (joinR ? 0 : 4), 3); // lit top
  ctx.strokeStyle = '#523826'; ctx.lineWidth = 1.2; // grain
  for (const gy of [y + 5, y + 9]) {
    ctx.beginPath(); ctx.moveTo(x0 + 2, gy);
    ctx.bezierCurveTo(x0 + 10, gy - 1.5 + (h % 3), x1 - 12, gy + 1.5, x1 - 2, gy + ((h >> 2) % 3) - 1); ctx.stroke();
  }
  if (h % 3 === 0) { // a knot
    ctx.fillStyle = '#5e4130'; ctx.beginPath(); ctx.ellipse(x + 10 + (h % 12), y + 6, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2618'; ctx.stroke();
  }
  if (!joinL) { ctx.fillStyle = '#c9a77a'; ctx.beginPath(); ctx.ellipse(x0 + 3, y + 5.5, 2.5, 5.5, 0, 0, Math.PI * 2); ctx.fill(); } // cut ends
  if (!joinR) { ctx.fillStyle = '#c9a77a'; ctx.beginPath(); ctx.ellipse(x1 - 3, y + 5.5, 2.5, 5.5, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#6e5038'; ctx.lineWidth = 1.4; // rootlets under it
  for (let k = 0; k < 2; k++) {
    const rx = x + 8 + k * 14 + (h >> k) % 5, len = 7 + ((h >> (k + 2)) % 8);
    ctx.beginPath(); ctx.moveTo(rx, y + 12); ctx.quadraticCurveTo(rx + 3, y + 12 + len * 0.6, rx - 1, y + 12 + len); ctx.stroke();
  }
  ctx.restore();
}

// Root tangles hanging from the roof (instead of triangle spikes), mushrooms and puddles on the floor, and an opal
// seam in the walls. World space, for the tiles in view; shapes from the tile position, so they stay put.
export function drawCaveDecor(ctx, L, x0, x1, t, solid) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let tx = x0; tx <= x1; tx++) {
    for (let ty = 0; ty < L.ny; ty++) {
      if (!solid(tx, ty)) continue;
      const x = tx * T, y = ty * T, h = h3(tx, ty);
      // a roof tile with air under it: a tangle of thin roots
      if (!solid(tx, ty + 1) && ty < L.ny - 1) {
        const n = 2 + (h % 3);
        for (let k = 0; k < n; k++) {
          const rx = x + 5 + ((h >> k) % 22), len = 14 + ((h * (k + 3)) % 30);
          const sway = Math.sin(t * 0.9 + tx * 0.7 + k) * 2.5;
          ctx.strokeStyle = k % 2 ? '#6e5038' : '#87664a'; ctx.lineWidth = 3 - k * 0.6;
          ctx.beginPath(); ctx.moveTo(rx, y + T - 2);
          ctx.quadraticCurveTo(rx + 6 + sway, y + T + len * 0.5, rx - 2 + sway * 1.6, y + T + len);
          ctx.stroke();
          ctx.lineWidth = 1.2; // a little side root
          ctx.beginPath(); ctx.moveTo(rx + 3, y + T + len * 0.45); ctx.lineTo(rx + 9 + sway, y + T + len * 0.62); ctx.stroke();
        }
      }
      // a floor tile with air over it (the floor, not the roof's top): mushrooms and puddles
      if (!solid(tx, ty - 1) && ty > 0) {
        if (h % 5 === 0) { // two little glowing mushrooms
          for (const [dx, s] of [[8, 1], [16, 0.7]]) {
            const mx = x + dx + (h % 7), my = y - 1;
            ctx.fillStyle = '#e8dcc4'; ctx.fillRect(mx - 1.5, my - 7 * s, 3, 7 * s);
            const glow = 0.6 + 0.4 * Math.sin(t * 1.5 + tx);
            ctx.fillStyle = `rgba(150,235,200,${glow.toFixed(3)})`;
            ctx.beginPath(); ctx.ellipse(mx, my - 7 * s, 6 * s, 4 * s, 0, Math.PI, 0); ctx.fill();
          }
        } else if (h % 7 === 3 && solid(tx + 1, ty) && !solid(tx + 1, ty - 1)) { // a puddle with a glint
          ctx.fillStyle = 'rgba(90,130,160,.75)';
          ctx.beginPath(); ctx.ellipse(x + T, y + 2, 18, 3.5, 0, 0, Math.PI * 2); ctx.fill();
          const gl = (t * 0.5 + tx * 0.13) % 1;
          ctx.fillStyle = 'rgba(220,245,255,.8)';
          ctx.fillRect(x + T - 14 + gl * 24, y + 1, 5, 1.5);
        }
      }
      // the opal seam: a few walls hold coloured specks that twinkle
      if (h % 9 === 4 && solid(tx, ty - 1) && solid(tx, ty + 1)) {
        const cols = ['#7fe8ff', '#ff9ad2', '#b8ff9a', '#ffe27a'];
        for (let k = 0; k < 3; k++) {
          const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2 + h + k * 2.2));
          ctx.globalAlpha = a; ctx.fillStyle = cols[(h + k) % 4];
          ctx.beginPath(); ctx.arc(x + 7 + k * 8, y + 10 + ((h >> k) % 12), 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.restore();
}

// A root hanging from the roof (a rope with a kind, cave.js): from its tie down to its tip (r.x, r.y), a wavy taper
// with a knobbly handle the cat holds. glow: pale green, softly lit. snap: dry grey with cracks; it shakes while
// held, and once it has snapped only a broken stub hangs. reel: thick, glowing, a knot for a handle.
export function drawRoot(ctx, r, t) {
  const { px, py } = r;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // a knot of root where it comes out of the roof
  ctx.fillStyle = '#6e5038';
  ctx.beginPath(); ctx.ellipse(px, py + 2, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (r.dead) { // a broken stub
    ctx.strokeStyle = '#8f8a82'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 2, py + 20); ctx.stroke();
    ctx.strokeStyle = '#6b665e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px - 3, py + 18); ctx.lineTo(px + 1, py + 24); ctx.lineTo(px + 5, py + 18); ctx.stroke();
    ctx.restore();
    return;
  }
  const shake = r.kind === 'snap' && r.snapT !== undefined ? Math.sin(t * 60) * 1.6 : 0;
  const dx = r.x - px, dy = r.y - py, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const wob = (k) => Math.sin(k * 7 + px * 0.05) * 4 + shake; // the root's own wiggle
  const pts = [];
  for (let i = 0; i <= 8; i++) { const k = i / 8, wv = i === 0 || i === 8 ? 0 : wob(k); pts.push([px + dx * k + nx * wv, py + dy * k + ny * wv]); }
  const line = (w, c) => {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    ctx.lineTo(pts[8][0], pts[8][1]); ctx.stroke();
  };
  if (r.kind === 'snap') {
    line(8, '#5e5a54'); line(5, '#a9a49c');
    ctx.strokeStyle = '#5e5a54'; ctx.lineWidth = 1.5; // cracks across it
    for (let i = 2; i < 8; i += 2) {
      const [cx, cy] = pts[i];
      ctx.beginPath(); ctx.moveTo(cx - nx * 4, cy - ny * 4); ctx.lineTo(cx + nx * 1 + dx / len * 3, cy + ny * 1 + dy / len * 3); ctx.lineTo(cx + nx * 4, cy + ny * 4); ctx.stroke();
    }
  } else {
    const thick = r.kind === 'reel' ? 1.4 : 1;
    ctx.globalCompositeOperation = 'lighter'; // a soft glow round it
    line(18 * thick, 'rgba(120,240,190,.10)');
    line(11 * thick, 'rgba(120,240,190,.14)');
    ctx.globalCompositeOperation = 'source-over';
    line(8 * thick, '#4f7a5a'); line(5 * thick, '#9ff0c8');
    for (let i = 1; i < 8; i++) { // little lit beads along it
      const a = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3 + px);
      ctx.fillStyle = `rgba(230,255,240,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], 1.8 * thick, 0, Math.PI * 2); ctx.fill();
    }
  }
  // the handle: a knobbly lump at the tip
  const col = r.kind === 'snap' ? ['#c9c4bb', '#5e5a54'] : ['#c8ffe4', '#3f6a4c'];
  ctx.beginPath(); ctx.ellipse(r.x, r.y + 2, r.kind === 'reel' ? 10 : 8, r.kind === 'reel' ? 11 : 9, -r.a, 0, Math.PI * 2);
  ctx.fillStyle = col[0]; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = col[1]; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(r.x - 2, r.y, 3, 4, -r.a, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
