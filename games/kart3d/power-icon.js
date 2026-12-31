// kart3d: the five power-up pictures, drawn on a 2D canvas (docs/kart3d/PROJECT-PLAN.md, "The fill: one last try"). Copied
// from Block Kart (games/kart/useicon.js), so a child who knows that game knows these. The same picture is in the bubble, over
// the kart while it runs (power-vis.js) and in the item slot (hud.js). No words: the picture is the label.

// One hue each, so a child tells them apart by colour before shape.
export const PU_COLOUR = { spring: '#1fb54a', shield: '#5b4bff', zoom: '#ff7a00', magnet: '#e5232f', puddle: '#12a4e8' };

const TAU = Math.PI * 2;

// Draw one power-up centred in a size x size canvas context; nothing for null (the empty slot is its own ring).
export function drawPowerIcon(ctx, size, pu) {
  const c = size / 2, r = size * 0.44;
  ctx.clearRect(0, 0, size, size);
  if (!pu) return;
  ctx.save();
  ctx.translate(c, c);
  const col = PU_COLOUR[pu];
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
