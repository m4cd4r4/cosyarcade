// kart3d: going fast, seen (docs/kart3d/PROJECT-PLAN.md, "The fill: one last try", "Seeing the speed"). White lines stream in
// from the edges of the screen, on a 2D canvas under the HUD with the middle kept clear for the kart, and the view widens a
// little. Copied and adapted from Block Kart (games/kart/speedfx.js). Presentation only: it reads the sim, never feeds back.
// Only on a track with a fill, and never with the device's reduced-motion setting on (game.js).
import { TUNING } from './sim.js';

export const SPEED = {
  lines: 46,                 // on screen at full strength
  inner: 0.62, outer: 1.5,   // where a line ends and starts, as a share of the half screen (an ellipse)
  travel: 1.6,               // a line's trip inward per second, in those units
  len: [0.16, 0.42], width: [1.5, 4.5], alpha: 0.75, // length and pixels at low and full strength
  centreY: 0.44,             // the point the lines run to, as a share of the height: where the road vanishes
  floor: 0.35,               // strength while a boost or Zoom runs, even before the kart is over its top speed
  attack: 6, release: 2.2,   // how fast the strength follows its target up and down (1/s)
  colour: '#ffffff',
  wider: 6,                  // degrees the view widens at full strength (Block Kart's is 9); game.js tilts with it, so the kart stays in CAM.band
};

// 0 to 1: how far over its own top speed a kart is; a boost's full pull is 1.
export function strengthOf(k) {
  if (k.fall || k.finished) return 0;
  const over = Math.max(0, Math.min(1, (k.speed / k.top - 1) / (TUNING.boostShare - 1)));
  return k.boost > 0 || k.pu === 'zoom' ? Math.max(SPEED.floor, over) : over;
}

export function mountSpeedLines() {
  const S = SPEED, cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.className = 'speed-lines'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const L = Array.from({ length: S.lines }, (_, i) => ({ a: (i / S.lines) * Math.PI * 2 + Math.random() * 0.12, t: Math.random(), v: 0.8 + Math.random() * 0.5, w: Math.random() }));
  let s = 0, drawn = 0;
  const clear = () => { if (drawn) c.clearRect(0, 0, cv.width, cv.height); drawn = 0; };
  return {
    // Follow target (0 to 1) by dt seconds and draw; nothing left on the canvas once it has faded.
    update(target, dt) {
      s += (target - s) * Math.min(1, dt * (target > s ? S.attack : S.release));
      if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
      clear();
      if (s < 0.02) { if (!target) s = 0; return; }
      const W = cv.width, H = cv.height, len = S.len[0] + (S.len[1] - S.len[0]) * s;
      c.lineCap = 'round'; c.strokeStyle = S.colour;
      for (const l of L) {
        l.t += dt * S.travel * l.v * (0.6 + 0.6 * s);
        if (l.t > 1) { l.t -= 1; l.a = Math.random() * Math.PI * 2; l.w = Math.random(); }
        if (l.w > 0.35 + 0.65 * s) continue; // fewer lines at low strength
        const r0 = S.outer - (S.outer - S.inner) * l.t, r1 = Math.max(S.inner, r0 - len), x = Math.cos(l.a) * W * 0.5, y = Math.sin(l.a) * H * 0.5;
        c.globalAlpha = S.alpha * s * Math.min(1, l.t * 4) * Math.min(1, (1 - l.t) * 5);
        c.lineWidth = S.width[0] + (S.width[1] - S.width[0]) * s * (0.5 + l.w * 0.5);
        c.beginPath(); c.moveTo(W / 2 + x * r0, H * S.centreY + y * r0); c.lineTo(W / 2 + x * r1, H * S.centreY + y * r1); c.stroke();
        drawn++;
      }
      c.globalAlpha = 1;
    },
    clear() { s = 0; clear(); },
    get strength() { return s; },
    get drawn() { return drawn; },
  };
}
