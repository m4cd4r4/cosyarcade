// Die-cut stickers for the home pages (2026-11-16, moved out of home-montage.js 2026-11-17 so the
// poster home screen shares it). A sticker is { draw(ctx) } with its feet at (0, 0); bake() adds
// s.img (art + white edge + soft shadow) and s.ax, s.ay (where the feet sit in s.img).

export const blank = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

// Where the art really is (in its own units), found once by drawing it and reading the pixels.
export function measure(draw) {
  const R = 220, K = 1, n = R * 2 * K, cv = blank(n, n), c = cv.getContext('2d', { willReadFrequently: true });
  c.translate(n / 2, n / 2); c.scale(K, K); draw(c);
  const d = c.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0: (x0 - 1) / K - R, y0: (y0 - 1) / K - R, x1: (x1 + 2) / K - R, y1: (y1 + 2) / K - R };
}

// A die-cut sticker h px tall: the art, a white edge round it (the art's shape, grown), a soft shadow under that.
export function bake(s, h, edge) {
  const b = s.box || (s.box = measure(s.draw));
  const k = h / (b.y1 - b.y0), w = (b.x1 - b.x0) * k, pad = Math.ceil(edge * 3.2);
  const raw = blank(w + pad * 2, h + pad * 2), rc = raw.getContext('2d');
  rc.translate(pad - b.x0 * k, pad - b.y0 * k); rc.scale(k, k); s.draw(rc);
  const cut = blank(raw.width, raw.height), cc = cut.getContext('2d');
  for (let i = 0; i < 24; i++) cc.drawImage(raw, Math.cos(i * Math.PI / 12) * edge, Math.sin(i * Math.PI / 12) * edge);
  cc.globalCompositeOperation = 'source-in'; cc.fillStyle = '#fff'; cc.fillRect(0, 0, cut.width, cut.height);
  cc.globalCompositeOperation = 'source-over';
  const out = blank(raw.width, raw.height), oc = out.getContext('2d');
  oc.shadowColor = 'rgba(25,25,60,.38)'; oc.shadowBlur = edge * 1.6; oc.shadowOffsetY = edge * 0.9;
  oc.drawImage(cut, 0, 0);
  oc.shadowColor = 'transparent'; oc.drawImage(raw, 0, 0);
  s.img = out; s.ax = pad - b.x0 * k; s.ay = pad - b.y0 * k;
}
