// Block Kart - the start/finish arch with bunting (round 2), for every track. Added into a Merge
// (shared/places/merge.js), so the whole arch is part of one mesh. The banner sits high (ARCH.bannerY) so the
// chase camera passes well under it at the start (lower, it showed as a black-and-white band over the top fifth
// of the screen at the Cottesloe start).
export const ARCH = {
  postH: 13.4, postW: 1.2, bannerY: 12.6, bannerH: 1.3, bannerD: 0.8,
  buntingDrop: 0.8,       // how far the bunting sags in the middle; its lowest flag stays 2.5 m+ over the chase camera
  flagW: 1.0, flagH: 1.1, flagEvery: 1.5,
  strings: 1,             // strings of bunting
};

// S = ribbon samples (cx, cz, h, rx, rz, tx, tz, hw) and i = the line's sample; flags = bunting colours.
export function addFinishArch(M, S, i, flags, ink = '#222233', light = '#ffffff') {
  const A = ARCH, hw = S.hw[i], yaw = Math.atan2(S.tx[i], S.tz[i]), y0 = S.h[i];
  const at = (lat, up) => [S.cx[i] + S.rx[i] * lat, y0 + up, S.cz[i] + S.rz[i] * lat];
  const span = hw + A.postW;
  for (const sg of [-1, 1]) { const [x, y, z] = at(sg * span, A.postH / 2); M.box(x, y, z, A.postW, A.postH, A.postW, ink, yaw); }
  // the banner: one row of black-and-white squares
  const cells = Math.max(6, Math.round(hw)) + 1, wd = (span * 2 + A.postW) / cells;
  for (let c = 0; c < cells; c++) { const [x, y, z] = at((c - (cells - 1) / 2) * wd, A.bannerY); M.box(x, y, z, wd, A.bannerH, A.bannerD, c % 2 ? light : ink, yaw); }
  // bunting: triangle flags on sagging strings between the posts, both faces
  for (let s = 0; s < A.strings; s++) {
    const top = A.bannerY - A.bannerH / 2 - 0.3 - s * 0.9, drop = A.buntingDrop + s * 0.6;
    const n = Math.floor((span * 2) / A.flagEvery);
    for (let k = 0; k <= n; k++) {
      const u = k / n, lat = -span + u * span * 2, up = top - drop * 4 * u * (1 - u);
      const a = at(lat - A.flagW / 2, up), b = at(lat + A.flagW / 2, up), c = at(lat, up - A.flagH);
      const col = flags[(k + s) % flags.length];
      M.tri(a, b, c, col); M.tri(b, a, c, col);
      if (k < n) { const u2 = (k + 1) / n, l2 = -span + u2 * span * 2, up2 = top - drop * 4 * u2 * (1 - u2); const p = at(lat, up + 0.03), q = at(l2, up2 + 0.03); M.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0.06, 0.06, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), ink, Math.atan2(q[0] - p[0], q[2] - p[2])); }
    }
  }
}
