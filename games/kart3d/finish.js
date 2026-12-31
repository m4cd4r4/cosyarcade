// kart3d: crossing the line for the last time. The results card waits
// FINISH.hold seconds; meanwhile the camera swings round from behind the kart to the driver's face, the driver cheers
// (kart-model.js cheerDriver) and confetti falls: every place gets some, first the most. When the card comes in, the
// picture slides over so the card is beside the driver (under it on a narrow screen), not on top.
// CAM.band (the kart 65% to 72% down the screen) holds up to the line; only this camera leaves it, after the line.
// With the device's reduced-motion setting on, the camera cuts to the face, nothing falls and the driver does not bounce.
// finishCam and aside are pure sums (tests/kart3d-finish.test.mjs runs them in Node).

export const FINISH = {
  hold: 2,                                                 // the results card comes this long after the line (s)
  swing: 1.2,                                              // the camera's way round to the front takes this long (s)
  front: { off: 0.45, dist: 6.4, height: 2.7, look: 2.0 }, // where it ends: off the nose (rad), away, up, looking this high (m)
  tall: 1.45,                                              // on a screen taller than it is wide, this many times further off
  slide: 0.5, asideX: 0.2, asideY: 0.2, wide: 900,         // the picture slides by this share of the screen, over this long (s);
                                                           // sideways from this width (style.css has the same), else up
  confetti: [220, 160, 130, 110],                          // pieces for 1st to 4th
  colours: ['#ff3b3b', '#ffd21f', '#2ecc40', '#2f7bff', '#a35bff', '#ff8a1f', '#ff6ec7'],
};
const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The camera t seconds after the line. chase: the ChaseCam, still following (the way round starts where it is, so there
// is no jump); kart: where it is drawn, { x, y, z, heading }; side: 1 round by the kart's left, -1 by its right;
// still: reduced motion; tall: the screen is taller than it is wide. Returns { pos, look, u } (u: 0 behind, 1 in front).
export function finishCam(chase, kart, t, side = 1, still = false, tall = false, F = FINISH) {
  const u = still ? 1 : smooth(t / F.swing), ox = chase.pos.x - kart.x, oz = chase.pos.z - kart.z;
  const from = Math.atan2(ox, oz), a = from + wrap(kart.heading + side * F.front.off - from) * u;
  const d = mix(Math.hypot(ox, oz), F.front.dist * (tall ? F.tall : 1), u);
  return {
    pos: { x: kart.x + Math.sin(a) * d, y: mix(chase.pos.y, kart.y + F.front.height, u), z: kart.z + Math.cos(a) * d },
    look: { x: mix(chase.look.x, kart.x, u), y: mix(chase.look.y, kart.y + F.front.look, u), z: mix(chase.look.z, kart.z, u) },
    u,
  };
}

// How far the picture slides t seconds after the line, in pixels: left on a wide screen, up on a narrow one.
export function aside(t, w, h, still = false, F = FINISH) {
  const u = t < F.hold ? 0 : still ? 1 : smooth((t - F.hold) / F.slide);
  return w >= F.wide ? { x: F.asideX * w * u, y: 0 } : { x: 0, y: F.asideY * h * u };
}

// The confetti: Block Kart's (games/kart/game.js burst and drawConfetti), copied, on its own canvas over the scene and
// under the HUD and the card.
export function mountConfetti() {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), bits = [];
  cv.className = 'confetti'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const wipe = () => c.clearRect(0, 0, cv.width, cv.height);
  return {
    burst(n) {
      cv.width = innerWidth; cv.height = innerHeight;
      const C = FINISH.colours, r = Math.random;
      for (let i = 0; i < n; i++) bits.push({ x: r() * cv.width, y: -20 - r() * 300, vx: (r() - 0.5) * 160, vy: 120 + r() * 260, r: r() * 6, vr: (r() - 0.5) * 10, c: C[i % C.length], s: 8 + r() * 10 });
    },
    update(dt) {
      if (!bits.length) return;
      wipe();
      for (let i = bits.length - 1; i >= 0; i--) {
        const p = bits[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.vx += Math.sin(p.r) * 20 * dt;
        if (p.y > cv.height + 30) { bits.splice(i, 1); continue; }
        c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore();
      }
    },
    clear() { bits.length = 0; wipe(); },
    get count() { return bits.length; },
  };
}
