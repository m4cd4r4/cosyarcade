// Chess pieces drawn in code: classic silhouettes (so a real board looks familiar later), toy colours and a
// small friendly face. No image files. Each piece is drawn in a unit box: x from -0.5 to 0.5, y from 0 (the
// base) up to about -1 (the top); the caller scales it to the square.

export const LOOK = {
  light: { top: '#fffaf0', bottom: '#f3d9a4', line: '#7a4a1e', shine: 'rgba(255,255,255,.75)' },
  dark: { top: '#7b80d6', bottom: '#3a3d8f', line: '#1d1f52', shine: 'rgba(255,255,255,.35)' },
  LINE_W: 0.035,        // outline width, in piece units
  EYE_R: 0.045,
  BLUSH: 'rgba(255,120,140,.45)',
  HEIGHT: { p: 0.8, r: 0.9, n: 0.95, b: 0.98, q: 1, k: 1.04 }, // relative heights, so the king stands tallest
};

const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };

function base(c) {
  c.beginPath();
  c.moveTo(-0.36, -0.03);
  c.quadraticCurveTo(-0.37, -0.13, -0.3, -0.14);
  c.lineTo(0.3, -0.14);
  c.quadraticCurveTo(0.37, -0.13, 0.36, -0.03);
  c.quadraticCurveTo(0, 0.03, -0.36, -0.03);
  c.closePath();
}

// Each shape: list of [path function] drawn and filled in order; face: where the eyes sit; faceSide: knight profile.
const SHAPES = {
  p: {
    parts: [
      (c) => { c.beginPath(); c.moveTo(-0.27, -0.12); c.bezierCurveTo(-0.24, -0.24, -0.12, -0.3, -0.1, -0.42); c.lineTo(0.1, -0.42); c.bezierCurveTo(0.12, -0.3, 0.24, -0.24, 0.27, -0.12); c.closePath(); },
      (c) => ell(c, 0, -0.44, 0.19, 0.05),
      (c) => ell(c, 0, -0.62, 0.18, 0.18),
    ],
    face: [0, -0.62, 0.8],
  },
  r: {
    parts: [
      (c) => { c.beginPath(); c.moveTo(-0.27, -0.12); c.lineTo(-0.21, -0.64); c.lineTo(0.21, -0.64); c.lineTo(0.27, -0.12); c.closePath(); },
      (c) => {
        c.beginPath(); c.moveTo(-0.3, -0.62);
        for (const [x, y] of [[-0.3, -0.88], [-0.18, -0.88], [-0.18, -0.79], [-0.06, -0.79], [-0.06, -0.88], [0.06, -0.88], [0.06, -0.79], [0.18, -0.79], [0.18, -0.88], [0.3, -0.88], [0.3, -0.62]]) c.lineTo(x, y);
        c.closePath();
      },
    ],
    face: [0, -0.42, 1],
  },
  n: {
    parts: [
      (c) => {
        c.beginPath();
        c.moveTo(0.25, -0.12); c.lineTo(-0.25, -0.12);
        c.bezierCurveTo(-0.2, -0.3, -0.04, -0.36, -0.1, -0.47);
        c.lineTo(-0.3, -0.52);
        c.bezierCurveTo(-0.42, -0.55, -0.4, -0.67, -0.3, -0.7);
        c.lineTo(-0.08, -0.86);
        c.lineTo(-0.04, -0.98);
        c.lineTo(0.05, -0.87);
        c.bezierCurveTo(0.26, -0.82, 0.32, -0.5, 0.25, -0.12);
        c.closePath();
      },
    ],
    face: [-0.13, -0.72, 0.9],
    faceSide: true,
  },
  b: {
    parts: [
      (c) => { c.beginPath(); c.moveTo(-0.27, -0.12); c.bezierCurveTo(-0.2, -0.3, -0.1, -0.4, -0.09, -0.52); c.lineTo(0.09, -0.52); c.bezierCurveTo(0.1, -0.4, 0.2, -0.3, 0.27, -0.12); c.closePath(); },
      (c) => ell(c, 0, -0.54, 0.18, 0.05),
      (c) => { c.beginPath(); c.moveTo(0, -0.95); c.bezierCurveTo(0.22, -0.8, 0.21, -0.62, 0.13, -0.57); c.lineTo(-0.13, -0.57); c.bezierCurveTo(-0.21, -0.62, -0.22, -0.8, 0, -0.95); c.closePath(); },
      (c) => ell(c, 0, -0.98, 0.05, 0.05),
    ],
    slit: true,
    face: [0, -0.7, 0.85],
  },
  q: {
    parts: [
      (c) => { c.beginPath(); c.moveTo(-0.28, -0.12); c.bezierCurveTo(-0.2, -0.3, -0.12, -0.45, -0.12, -0.6); c.lineTo(0.12, -0.6); c.bezierCurveTo(0.12, -0.45, 0.2, -0.3, 0.28, -0.12); c.closePath(); },
      (c) => ell(c, 0, -0.61, 0.2, 0.05),
      (c) => { c.beginPath(); c.moveTo(-0.19, -0.63); c.lineTo(-0.28, -0.86); c.lineTo(-0.12, -0.74); c.lineTo(0, -0.93); c.lineTo(0.12, -0.74); c.lineTo(0.28, -0.86); c.lineTo(0.19, -0.63); c.closePath(); },
      (c) => ell(c, -0.28, -0.88, 0.045, 0.045),
      (c) => ell(c, 0, -0.96, 0.05, 0.05),
      (c) => ell(c, 0.28, -0.88, 0.045, 0.045),
    ],
    face: [0, -0.42, 0.9],
  },
  k: {
    parts: [
      (c) => { c.beginPath(); c.moveTo(-0.28, -0.12); c.bezierCurveTo(-0.2, -0.3, -0.14, -0.45, -0.14, -0.62); c.lineTo(0.14, -0.62); c.bezierCurveTo(0.14, -0.45, 0.2, -0.3, 0.28, -0.12); c.closePath(); },
      (c) => ell(c, 0, -0.63, 0.21, 0.05),
      (c) => { c.beginPath(); c.moveTo(-0.18, -0.65); c.bezierCurveTo(-0.26, -0.8, -0.1, -0.87, 0, -0.85); c.bezierCurveTo(0.1, -0.87, 0.26, -0.8, 0.18, -0.65); c.closePath(); },
      (c) => { c.beginPath(); c.rect(-0.055, -1.12, 0.11, 0.3); },
      (c) => { c.beginPath(); c.rect(-0.14, -1.04, 0.28, 0.1); },
    ],
    face: [0, -0.43, 0.9],
  },
};

// opts: { t: seconds (blinks), happy: 0..1 (eyes squint into smiles), squash: 0..1 (landing squish), shadow: true,
//         sleep: true (eyes shut: a Snack time piece that never fights back) }
export function drawPiece(c, piece, x, y, size, opts = {}) {
  const kind = piece.toLowerCase();
  const pal = piece === piece.toUpperCase() ? LOOK.light : LOOK.dark;
  const shape = SHAPES[kind];
  const h = LOOK.HEIGHT[kind] * size;
  const sq = opts.squash || 0;
  c.save();
  if (opts.shadow !== false) {
    c.fillStyle = 'rgba(40,30,20,.28)';
    ell(c, x, y + size * 0.01, size * 0.34, size * 0.08);
    c.fill();
  }
  c.translate(x, y);
  c.scale(h * (1 + sq * 0.12), h * (1 - sq * 0.15));
  const grad = c.createLinearGradient(-0.35, 0, 0.35, -0.2);
  grad.addColorStop(0, pal.top); grad.addColorStop(1, pal.bottom);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.lineWidth = LOOK.LINE_W;
  c.strokeStyle = pal.line;
  c.fillStyle = grad;
  base(c); c.fill(); c.stroke();
  for (const part of shape.parts) { part(c); c.fill(); c.stroke(); }
  if (shape.slit) { c.beginPath(); c.moveTo(0.03, -0.86); c.lineTo(0.1, -0.7); c.lineWidth = LOOK.LINE_W * 1.2; c.stroke(); c.lineWidth = LOOK.LINE_W; }
  // shine: a soft stripe down the left side, the toy-plastic look
  c.strokeStyle = pal.shine; c.lineWidth = 0.05;
  c.beginPath(); c.moveTo(-0.17, -0.2); c.quadraticCurveTo(-0.13, -0.32, -0.08, -0.38); c.stroke();
  face(c, shape, opts, pal);
  c.restore();
}

function face(c, shape, opts, pal) {
  const [fx, fy, k] = shape.face;
  const t = opts.t || 0;
  const happy = opts.happy || 0;
  const blink = (t + fx * 3) % 4.2 < 0.12;
  const r = LOOK.EYE_R * k;
  const gap = shape.faceSide ? 0 : 0.075 * k;
  const eyes = shape.faceSide ? [fx] : [fx - gap, fx + gap];
  c.lineWidth = 0.028;
  c.strokeStyle = '#23180f';
  for (const ex of eyes) {
    if (opts.sleep) {
      c.beginPath(); c.arc(ex, fy - r * 0.3, r * 0.95, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); // shut eyes
    } else if (happy > 0.5 || blink) {
      c.beginPath(); c.arc(ex, fy + r * 0.4, r * 0.9, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    } else {
      c.fillStyle = '#fff'; ell(c, ex, fy, r * 1.05, r * 1.25); c.fill();
      c.fillStyle = '#23180f'; ell(c, ex + (shape.faceSide ? -r * 0.3 : 0), fy + r * 0.15, r * 0.7, r * 0.85); c.fill();
      c.fillStyle = '#fff'; ell(c, ex - r * 0.25, fy - r * 0.3, r * 0.25, r * 0.25); c.fill();
    }
  }
  // cheeks and smile
  c.fillStyle = LOOK.BLUSH;
  if (shape.faceSide) { ell(c, fx + 0.04, fy + 0.09, 0.05, 0.03); c.fill(); }
  else for (const s of [-1, 1]) { ell(c, fx + s * 0.13 * k, fy + 0.07 * k, 0.045 * k, 0.028 * k); c.fill(); }
  c.beginPath();
  if (shape.faceSide) c.arc(-0.3, -0.6, 0.06, Math.PI * 0.2, Math.PI * 0.8);
  else c.arc(fx, fy + 0.055 * k, (0.05 + happy * 0.02) * k, Math.PI * 0.15, Math.PI * 0.85);
  c.strokeStyle = pal === LOOK.dark ? '#141538' : '#5a3412';
  c.stroke();
  if (shape.faceSide) { c.fillStyle = '#23180f'; ell(c, -0.35, -0.63, 0.017, 0.017); c.fill(); }
}

// A five-point star centred on (x, y), outer radius r.
export function starPath(c, x, y, r, inner = 0.45) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
