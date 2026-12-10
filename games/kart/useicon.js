// Block Kart - the power-up icon in the big on-screen button (K1b), drawn on a 2D canvas.
// Same five symbols and colours as the badge over the kart (bubbles.js), so the child learns one picture.
// No words: the icon is the label. Art is code, no image files.
import { BUB } from './bubbles.js';

const TAU = Math.PI * 2;

// Draw one power-up (or an empty ring when pu is null) centred in a size x size canvas context.
export function drawUseIcon(ctx, size, pu) {
  const c = size / 2, r = size * 0.44;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(c, c);
  if (!pu) { // empty: a faint dashed ring, nothing to fire
    ctx.setLineDash([size * 0.07, size * 0.06]);
    ctx.lineWidth = size * 0.05;
    ctx.strokeStyle = 'rgba(27,42,73,.5)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, TAU); ctx.stroke();
    ctx.restore();
    return;
  }
  const col = BUB.colour[pu];
  // white badge, coloured rim
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.lineWidth = size * 0.085; ctx.strokeStyle = col;
  ctx.beginPath(); ctx.arc(0, 0, r - size * 0.04, 0, TAU); ctx.stroke();
  const u = r * 0.62; // symbol half-size
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (pu === 'spring') { // a coil with a plate on top and below
    ctx.lineWidth = u * 0.2;
    ctx.beginPath();
    const n = 5;
    for (let i = 0; i <= n * 2; i++) { const x = (i % 2 ? 0.55 : -0.55) * u, y = (-0.72 + (i / (n * 2)) * 1.44) * u; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.fillRect(-0.7 * u, -0.95 * u, 1.4 * u, 0.2 * u);
    ctx.fillRect(-0.7 * u, 0.75 * u, 1.4 * u, 0.2 * u);
  } else if (pu === 'shield') { // a crest, lighter inside
    const crest = (s) => { ctx.beginPath(); ctx.moveTo(-0.78 * u * s, -0.8 * u * s); ctx.lineTo(0.78 * u * s, -0.8 * u * s); ctx.lineTo(0.78 * u * s, -0.05 * u * s); ctx.quadraticCurveTo(0.78 * u * s, 0.6 * u * s, 0, 1.02 * u * s); ctx.quadraticCurveTo(-0.78 * u * s, 0.6 * u * s, -0.78 * u * s, -0.05 * u * s); ctx.closePath(); };
    crest(1); ctx.fill();
    ctx.fillStyle = '#a9a2ff'; ctx.translate(0, u * 0.04); crest(0.6); ctx.fill();
  } else if (pu === 'zoom') { // two forward chevrons
    for (const dx of [-0.42, 0.28]) {
      ctx.beginPath();
      ctx.moveTo((dx + 0.14) * u, -0.9 * u); ctx.lineTo((dx + 0.7) * u, 0); ctx.lineTo((dx + 0.14) * u, 0.9 * u);
      ctx.lineTo((dx - 0.28) * u, 0.9 * u); ctx.lineTo((dx + 0.28) * u, 0); ctx.lineTo((dx - 0.28) * u, -0.9 * u);
      ctx.closePath(); ctx.fill();
    }
  } else if (pu === 'magnet') { // a horseshoe with white tips
    ctx.lineWidth = u * 0.5; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(0, -0.1 * u, 0.62 * u, Math.PI, TAU); ctx.lineTo(0.62 * u, 0.55 * u); ctx.moveTo(-0.62 * u, -0.1 * u); ctx.lineTo(-0.62 * u, 0.55 * u); ctx.stroke();
    ctx.fillStyle = '#8d96a6';
    for (const sx of [-1, 1]) ctx.fillRect(sx * 0.62 * u - 0.25 * u, 0.55 * u, 0.5 * u, 0.4 * u);
  } else if (pu === 'puddle') { // a water drop with a shine
    ctx.beginPath();
    ctx.moveTo(0, -1.0 * u);
    ctx.bezierCurveTo(0.15 * u, -0.55 * u, 0.78 * u, -0.2 * u, 0.78 * u, 0.3 * u);
    ctx.bezierCurveTo(0.78 * u, 0.75 * u, 0.42 * u, 1.0 * u, 0, 1.0 * u);
    ctx.bezierCurveTo(-0.42 * u, 1.0 * u, -0.78 * u, 0.75 * u, -0.78 * u, 0.3 * u);
    ctx.bezierCurveTo(-0.78 * u, -0.2 * u, -0.15 * u, -0.55 * u, 0, -1.0 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-0.3 * u, 0.3 * u, 0.12 * u, 0.28 * u, 0.35, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
