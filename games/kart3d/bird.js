// kart3d: the giant magpie's rules (docs/kart3d/PROJECT-PLAN.md, "Islands wake up", "The magpie"). Lap 1: it sits on a
// trunk bent over the road and watches the player. Lap 2: it calls, flies at the player down the road and drops a trail of coins to pick up. Lap 3:
// it calls, its shadow settles on whoever leads, and it snatches coins, which spill on the road for the karts behind. A
// Shield keeps it off. Pure: no three.js, no DOM; bird-vis (in wake-scene.js) draws race.bird. Stepped by sim.js after the
// fill, on a track with a `bird`; its coins are the fill's own, marked `bird`, and off the road until it drops them.
import { pointOn, heightOn } from './graph.js';
import { emit } from './power.js';

export const BIRD = {
  from: [10, 60],            // the player's metres on lap 2 between which it takes off to swoop
  swoop: { start: 292, end: 138, speed: 40, rise: 2, over: 5.5, home: 1.8 }, // it joins the road here, leaves it there; m/s; s; m over the road; s
  drops: { from: 286, step: 9, n: 14, wave: 3.4, up: 1.3, fall: 14 }, // the coins it lets go, one every `step` metres; m/s they fall
  chase: { from: 120, to: 420, rise: 1.8, hover: 1.3, over: 9.5, ahead: 13, dive: 0.35, low: 3.4, home: 2.2 }, // lap 3: the leader's metres; seconds of each part; m over the kart and ahead of it, so the player still sees the road; m over at the snatch
  spill: { n: 6, first: 7, step: 5, wave: 3 },   // coins spilled behind the kart it robs
  homeSpeed: 70,             // m/s back to the perch at most, on average
  take: 3, slow: 0.94,       // coins off the player's count (never under a full seven already paid), and the speed left
};
const smooth = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
const mix = (a, b, u) => a + (b - a) * u;
// A point on the road between its samples (pointOn steps a metre at a time, which shows on something this big).
function on(R, d, lat) {
  const i = Math.floor(d / R.step), u = d / R.step - i, a = pointOn(R, i * R.step, lat), b = pointOn(R, (i + 1) * R.step, lat);
  return { x: mix(a.x, b.x, u), z: mix(a.z, b.z, u), h: a.h + Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h)) * u };
}

// The coins it will drop, for the track's fill: [the swoop's], [the spill's, placed when it robs a kart].
export function birdCoins(track, B = BIRD) {
  const R = track.graph.main, D = B.drops;
  const at = (d, lat, up) => { const p = pointOn(R, d, lat); return { r: 0, d, lat, x: p.x, y: heightOn(R, d) + up, z: p.z, h: p.h }; };
  return [
    ...Array.from({ length: D.n }, (_, i) => ({ ...at(D.from - i * D.step, Math.sin(i * 0.9) * D.wave, D.up), bird: 'swoop' })),
    ...Array.from({ length: B.spill.n }, () => ({ ...at(0, 0, 0), arc: true, bird: 'spill' })), // arc: no light on the road under it, as it lands anywhere
  ];
}

export function openBird(race) {
  if (!race.track.bird) return null;
  const [x, y, z] = race.track.bird.perch;
  return { mode: 'perch', t: 0, x, y, z, yaw: race.track.bird.yaw || 0, bank: 0, done: 0, prey: null, shadow: null };
}

const sets = (race, kind) => race.fill.coins.filter((c) => c.home.bird === kind);
function face(b, dx, dz) { if (Math.hypot(dx, dz) > 1e-4) { const y = Math.atan2(dx, dz), d = Math.atan2(Math.sin(y - b.yaw), Math.cos(y - b.yaw)); b.bank = Math.max(-0.7, Math.min(0.7, -d * 6)); b.yaw = y; } }
function go(b, mode) { b.mode = mode; b.t = 0; b.x0 = b.x; b.y0 = b.y; b.z0 = b.z; }
function to(b, x, y, z) { face(b, x - b.x, z - b.z); b.x = x; b.y = y; b.z = z; }

export function stepBird(race, B = BIRD) {
  const b = race.bird, dt = race.T.dt, R = race.graph.main, D = race.fill;
  const players = race.karts.filter((k) => !k.rival), me = players.reduce((a, k) => (!a || k.place < a.place ? k : a), null);
  b.t += dt; b.shadow = null; if (b.mode !== 'hunt') b.aim = null;
  for (const c of D.coins) if (c.home.bird && !c.got && c.drop > 0) { c.drop = Math.max(0, c.drop - B.drops.fall * dt); c.y = c.home.y + c.drop; } // still falling
  const over = (d, lat, up) => { const p = on(R, d, lat); return [p.x, heightOn(R, d) + up, p.z]; };

  if (b.mode === 'perch') {
    if (!me) return;
    if (b.done < 2 && me.lap === 2 && !me.finished && me.r === 0 && me.d > B.from[0] && me.d < B.from[1]) { b.done = 2; go(b, 'rise'); emit(race, me, 'caw'); return; }
    const first = race.karts.find((k) => k.place === 1);
    if (b.done < 3 && first && first.lap === 3 && !first.finished && !first.fall && first.d > B.chase.from && first.d < B.chase.to) { b.done = 3; b.prey = first.i; go(b, 'hunt'); emit(race, me, 'caw'); }
  } else if (b.mode === 'rise') { // up off the perch and round onto the road, facing the karts
    const S = B.swoop, u = smooth(b.t / S.rise), [x, y, z] = over(S.start, 0, S.over);
    to(b, mix(b.x0, x, u), mix(b.y0, y, u) + 4 * Math.sin(u * Math.PI), mix(b.z0, z, u));
    b.shadow = 1 - 0.4 * (1 - u);
    if (b.t >= S.rise) go(b, 'swoop');
  } else if (b.mode === 'swoop') {
    const S = B.swoop, d = S.start - S.speed * b.t, lat = Math.sin(((S.start - d) / B.drops.step) * 0.9) * B.drops.wave * 0.6;
    to(b, ...over(d, lat, S.over)); b.shadow = 1;
    for (const c of sets(race, 'swoop')) if (!c.out && c.home.d >= d) { c.out = true; c.got = false; c.x = c.home.x; c.z = c.home.z; c.drop = S.over - 1; c.y = c.home.y + c.drop; emit(race, me, 'drop', { x: b.x, y: b.y, z: b.z }); }
    if (d <= S.end) go(b, 'home');
  } else if (b.mode === 'hunt') { // over the leader: its shadow is on the kart well before it strikes
    const C = B.chase, k = race.karts[b.prey];
    if (k.finished || k.fall) { go(b, 'home'); return; }
    const u = smooth(b.t / C.rise), dive = smooth((b.t - C.rise - C.hover) / C.dive);
    const Q = race.graph.ribbons[k.r], d = k.d + C.ahead * (1 - dive), p = on(Q, Q.closed ? d : Math.min(d, Q.length), k.lat * 0.7);
    // the point ahead moves over when the kart changes road (a turn-off, a rejoin): glide across, never jump
    if (b.aim && Math.hypot(p.x - b.aim.x, p.z - b.aim.z) > 2) { b.off.x += b.aim.x - p.x; b.off.z += b.aim.z - p.z; }
    if (!b.aim) b.off = { x: 0, z: 0 };
    b.aim = { x: p.x, z: p.z }; const ease = Math.exp(-3 * dt); b.off.x *= ease; b.off.z *= ease; p.x += b.off.x; p.z += b.off.z;
    to(b, mix(b.x0, p.x, u), mix(b.y0, k.y + mix(C.over, C.low, dive), u), mix(b.z0, p.z, u));
    b.yaw = p.h; b.bank = 0; b.shadow = u;
    if (b.t >= C.rise + C.hover + C.dive) { rob(race, k, B); go(b, 'home'); }
  } else { // home to the perch
    const [x, y, z] = race.track.bird.perch, far = Math.hypot(b.x0 - x, b.y0 - y, b.z0 - z);
    const u = smooth(b.t / Math.max(b.done === 3 ? B.chase.home : B.swoop.home, far / B.homeSpeed)); // longer from further off, so it never darts
    to(b, mix(b.x0, x, u), mix(b.y0, y, u) + 6 * Math.sin(u * Math.PI), mix(b.z0, z, u));
    if (u >= 1) { b.mode = 'perch'; b.t = 0; b.bank = 0; b.yaw = race.track.bird.yaw || 0; b.prey = null; }
  }
}

// Three coins off the player's count (never into a seven it has been paid for) and some speed; six coins on the road behind.
function rob(race, k, B) {
  if (k.pu === 'shield') { emit(race, k, 'pop', { x: k.x, z: k.z }); return; }
  if (!k.rival) k.coins -= Math.min(B.take, k.coins % 7);
  k.speed *= B.slow; k.squash = Math.max(k.squash, race.T.squashTime);
  const R = race.graph.ribbons[k.r], S = B.spill;
  sets(race, 'spill').forEach((c, i) => {
    let d = k.d - S.first - i * S.step; if (R.closed) d = (d + R.length) % R.length; else if (d < 0) return;
    const p = pointOn(R, d, Math.sin(i * 2.2) * S.wave);
    if (p.s.gap) return;
    Object.assign(c, { got: false, out: true, x: p.x, z: p.z, drop: 3, y: heightOn(R, d) + B.drops.up + 3 });
    c.home = { ...c.home, x: p.x, z: p.z, y: heightOn(R, d) + B.drops.up }; // this race's own home, never the track's
  });
  emit(race, k, 'steal', { x: k.x, y: k.y, z: k.z });
}
