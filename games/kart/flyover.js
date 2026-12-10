// Block Kart - course intro flyover (round 3): before the countdown the camera sweeps over the track in short cuts
// while a sign card shows the track's name. Pure camera maths over the track's main line (track.s works for the ring
// tracks and for Cottesloe's main ribbon alike); game.js shows the card, handles the skip and starts the countdown.
//  cut 1: a low pass alongside the road, a third of the way round
//  cut 2: a high, slow turn over the whole track (left out of the short version a Trophy race uses)
//  cut 3: down from high behind the start line to the chase camera behind the player's kart
export const FLY = {
  pass: { at: 0.3, span: 0.07, side: 20, up: 13, look: 14, secs: 1.6 },  // fractions of a lap, m, samples ahead, s
  orbit: { radius: 0.62, up: 0.42, turn: 0.9, secs: 1.6 },               // x the track's size, rad turned, s
  land: { back: 46, up: 34, secs: 1.5 },                                   // m behind / above the line at the start of the cut, s
  chase: { back: 10, up: 5.5 },                                            // where it ends: game.js's camSnap spot
};

const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// track, the player kart (its start), short = the Trophy race version. Returns { secs, at(t, pos, look) } where pos and
// look are THREE.Vector3s to fill.
export function makeFlyover(track, player, short = false) {
  const S = track.s, N = track.N;
  const wrap = (i) => ((Math.round(i) % N) + N) % N;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, hy = -1e9;
  for (let i = 0; i < N; i++) { x0 = Math.min(x0, S.cx[i]); x1 = Math.max(x1, S.cx[i]); z0 = Math.min(z0, S.cz[i]); z1 = Math.max(z1, S.cz[i]); hy = Math.max(hy, S.h[i]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, size = Math.max(x1 - x0, z1 - z0);
  const P = FLY.pass, O = FLY.orbit, L = FLY.land, C = FLY.chase;
  const cuts = [];
  cuts.push({ secs: P.secs, at(u, pos, look) {
    const i = wrap(N * (P.at + P.span * ease(u))), j = wrap(i + P.look);
    pos.set(S.cx[i] + S.rx[i] * P.side, S.h[i] + P.up, S.cz[i] + S.rz[i] * P.side);
    look.set(S.cx[j], S.h[j], S.cz[j]);
  } });
  if (!short) cuts.push({ secs: O.secs, at(u, pos, look) {
    const a = Math.atan2(S.cx[0] - cx, S.cz[0] - cz) + Math.PI * 0.6 + O.turn * ease(u);
    pos.set(cx + Math.sin(a) * size * O.radius, hy + size * O.up, cz + Math.cos(a) * size * O.radius);
    look.set(cx, hy * 0.5, cz);
  } });
  cuts.push({ secs: L.secs, at(u, pos, look) {
    const e = ease(u), fx = Math.sin(player.heading), fz = Math.cos(player.heading);
    const back = lerp(L.back, C.back, e), up = lerp(L.up, C.up, e);
    pos.set(player.x - fx * back, player.y + up, player.z - fz * back);
    look.set(player.x + fx * 5, player.y + 1.4, player.z + fz * 5); // the chase camera's own look point
  } });
  const secs = cuts.reduce((a, c) => a + c.secs, 0);
  return {
    secs, cuts: cuts.length,
    // which cut is showing at time t (tests and the sign card read it)
    cutAt(t) { let s = 0; for (let k = 0; k < cuts.length; k++) { s += cuts[k].secs; if (t < s) return k; } return cuts.length - 1; },
    at(t, pos, look) {
      let s = 0;
      for (const c of cuts) { if (t < s + c.secs) return c.at(Math.max(0, (t - s) / c.secs), pos, look); s += c.secs; }
      cuts[cuts.length - 1].at(1, pos, look);
    },
  };
}
