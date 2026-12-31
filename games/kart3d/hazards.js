// kart3d: things to dodge (docs/kart3d/PROJECT-PLAN.md, slice A1), which give the player more to do.
// Four kinds, each drawn in the look's own stuff by
// hazard-vis.js: a ball that rolls from side to side, a gate that shuts one half of the road and then the other, a block that
// swings across on ropes, and a stand of skittles to weave round or knock flying.
// The rules: seen at least 1.5 s ahead, always a way through, never on a blind bend (tests/kart3d-hazards.test.mjs). A hit
// costs about a second, never the race; nothing spins. Where one is depends only on the race's clock, so it can be read and
// timed. A track lists its own (wake.js HAZARDS); one with none runs as it did.
// Pure: no three.js, no DOM. Stepped by sim.js after the fill.
import { pointOn, heightOn, aheadBy, sepBy } from './graph.js';
import { emit } from './power.js';

export const HAZARD = {
  kart: 0.9, high: 2,                      // a kart's half width here (m, less than it looks, so a near miss is a miss), and how far over a thing it must be to clear it
  roll: { r: 1.7, cross: 2.2, rest: 1.2, over: 1 }, // the ball's radius; seconds to roll across, and to wait at the side; metres short of the edge it waits
  gate: { shut: 1.7, open: 1.5, move: 0.45, reach: 1, post: 0.3, hits: 0.5 }, // seconds a half stays across, and both stay open after it; a leaf's opening or shutting; metres along the road it fills; a kart this far over the middle clears it; shut less than this it lets a kart by
  swing: { half: 1.3, every: 5.2, rope: 8, low: 0.5, side: 1.6 }, // half the block; seconds there and back; metres of rope, over the road at its lowest, short of the edge at its widest
  pins: { r: 0.45, across: 1.9, along: 1.9, rows: 3, slow: 0.95 }, // a skittle's radius, their spacing, the speed left after each one
  hit: { speed: 0.5, wobble: 0.8, shove: 5 }, // what a hit leaves of the speed, seconds of wobble, the push away (m/s)
  look: 1.7,                               // a driver plans for the ones this many seconds ahead
};
// How many of a track's hazards each speed has: those marked up to this.
export const BUSY = { slow: 1, fast: 2, super: 3 };

const TAU = Math.PI * 2, frac = (x) => x - Math.floor(x), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// list: [metres along the main loop, kind, from which speed (1 every one, 2 Fast and Super, 3 Super), options]. Options: lat
// (skittles: metres right of the middle), n (balls side by side on a wide stretch), at (share of its beat it starts at).
export function openHazards(race) {
  const list = race.track.hazards;
  if (!list) return null;
  const R = race.graph.main, busy = BUSY[race.speed] ?? 2;
  return list.filter(([, , from]) => from <= busy).flatMap(([d, kind, , o = {}], spot) => Array.from({ length: kind === 'roll' ? o.n || 1 : 1 }, (_, j) => {
    const p = pointOn(R, d, 0), h = { kind, spot, d: p.s.d, x: p.x, z: p.z, y: heightOn(R, p.s.d), h: p.h, hw: p.s.hw, at: (o.at ?? frac(spot * 0.37)) + j / 2, lat: o.lat || 0, r: 0 };
    if (kind === 'pins') {
      const P = HAZARD.pins;
      h.pins = Array.from({ length: P.rows }, (_, row) => Array.from({ length: row + 1 }, (_, i) => ({ along: (row - 1) * P.along, lat: h.lat + (i - row / 2) * P.across, down: 0 }))).flat();
      for (const q of h.pins) { const s = pointOn(R, h.d + q.along, q.lat); q.x = s.x; q.z = s.z; q.y = heightOn(R, h.d + q.along); }
      h.lap = 1;
    }
    return h;
  }));
}

// A moving hazard at time t. Ball and block: { lat, up } (metres right, and over the road); the ball waits at a side, then rolls
// across (go: seconds until it does, for the drawing to rock it first). Gate: { shut: [left, right] }, each 0 open to 1 shut;
// one half, then none, then the other, so there is always a way through.
export function pose(h, t) {
  if (h.kind === 'roll') {
    const R = HAZARD.roll, half = R.cross + R.rest, u = frac(t / (2 * half) + h.at) * 2 * half, v = u % half, w = h.hw - R.over, dir = u < half ? 1 : -1;
    return { lat: v < R.rest ? -dir * w : -dir * w * Math.cos(Math.PI * (v - R.rest) / R.cross), up: R.r, go: v < R.rest ? R.rest - v : 0 };
  }
  if (h.kind === 'swing') {
    const S = HAZARD.swing, lat = Math.sin(TAU * (t / S.every + h.at)) * (h.hw - S.half - S.side);
    return { lat, up: S.low + S.rope - Math.sqrt(Math.max(0, S.rope ** 2 - lat ** 2)) };
  }
  if (h.kind === 'gate') {
    const G = HAZARD.gate, half = G.shut + G.open, u = frac(t / (2 * half) + h.at) * 2 * half;
    const leaf = (from) => { const v = (u - from + 2 * half) % (2 * half); return v < G.move ? v / G.move : v < G.shut - G.move ? 1 : v < G.shut ? (G.shut - v) / G.move : 0; };
    return { shut: [leaf(0), leaf(half)] };
  }
  return {};
}

// The stretches of road across it, metres right of the middle, that a kart's middle cannot go through at time t.
export function blocked(h, t) {
  const K = HAZARD.kart, p = pose(h, t);
  if (h.kind === 'roll') return [[p.lat - HAZARD.roll.r - K, p.lat + HAZARD.roll.r + K]];
  if (h.kind === 'swing') return p.up > HAZARD.high ? [] : [[p.lat - HAZARD.swing.half - K, p.lat + HAZARD.swing.half + K]];
  if (h.kind === 'gate') return [p.shut[0] > HAZARD.gate.hits && [-h.hw - 1, -HAZARD.gate.post], p.shut[1] > HAZARD.gate.hits && [HAZARD.gate.post, h.hw + 1]].filter(Boolean);
  return h.pins.filter((q) => !q.down).map((q) => [q.lat - HAZARD.pins.r - K, q.lat + HAZARD.pins.r + K]);
}

// The line past what is ahead: `lat`, or the nearest free line to the kart. lead: it aims for where a thing will be when it
// gets there; without it, a child's way, for where the thing is now.
export function around(race, k, lat, { lead = true, look = HAZARD.look } = {}) {
  if (!race.hazards || k.r !== 0 || k.speed < 4) return lat;
  const hw = race.graph.main.samples[k.hint].hw - race.T.kartRadius;
  let bars = null, near = Infinity;
  for (const h of race.hazards) {
    const ahead = aheadBy(race.ribbon, k.d, h.d);
    if (ahead < 0 || ahead > look * k.speed || ahead > near + 1) continue;
    const b = blocked(h, race.time + (lead ? ahead / k.speed : 0));
    bars = ahead < near - 1 || !bars ? b : bars.concat(b); near = Math.min(near, ahead);
  }
  if (!bars || !bars.length) return lat;
  const free = (x) => Math.abs(x) <= hw && !bars.some(([a, b]) => x > a && x < b);
  if (free(lat)) return lat;
  const ways = bars.flatMap(([a, b]) => [a - 0.3, b + 0.3]).filter(free);
  return ways.length ? ways.reduce((m, x) => (Math.abs(x - k.lat) < Math.abs(m - k.lat) ? x : m)) : lat;
}

// Metres along the road it fills either side of its own spot, and how far past that spot a kart is (under 0: still to come).
const deep = (h) => (h.pins ? HAZARD.pins.along * (HAZARD.pins.rows - 1) / 2 + HAZARD.pins.r : { roll: HAZARD.roll.r, gate: HAZARD.gate.reach, swing: HAZARD.swing.half }[h.kind]) + 0.9;
const alongside = (race, h, k) => sepBy(race.ribbon, h.d, k.d);

// How far a kart beside it is from being hit (m; under 0 in its way, Infinity with nothing across the road), or null for a
// kart not beside it, or well over or under it. chain.js reads its near misses from this.
export function closeness(race, h, k) {
  if (k.r !== 0 || k.caught || Math.abs(k.y - h.y) > HAZARD.high || Math.abs(alongside(race, h, k)) > deep(h)) return null;
  if (h.pins) return Math.min(...h.pins.filter((q) => !q.down).map((q) => Math.hypot(k.x - q.x, k.z - q.z) - HAZARD.pins.r - HAZARD.kart));
  return Math.min(...blocked(h, race.time).map(([a, b]) => Math.max(a - k.lat, k.lat - b)));
}

// After the karts have moved. lose(k): sim.js ends its slide with nothing and its Zoom.
export function stepHazards(race, lose) {
  const P = HAZARD.pins, lap = Math.max(1, ...race.karts.filter((k) => !k.rival).map((k) => k.lap));
  for (const h of race.hazards) {
    if (h.pins && h.lap !== lap) { h.lap = lap; for (const q of h.pins) q.down = 0; } // stood up again for the player's new lap
    let bars = null;
    for (const k of race.karts) {
      if (k.finished || k.caught || k.r !== 0 || k.y > h.y + HAZARD.high || k.y < h.y - HAZARD.high) continue;
      const along = alongside(race, h, k);
      if (Math.abs(along) > 6) continue;
      if (h.pins) {
        for (const q of h.pins) {
          if (q.down || Math.hypot(k.x - q.x, k.z - q.z) > P.r + HAZARD.kart) continue;
          q.down = race.time; q.by = { h: k.heading, speed: k.speed, side: Math.sign(q.lat - k.lat) || 1 };
          if (k.pu !== 'shield') k.speed *= P.slow;
          emit(race, k, 'skittle', { x: q.x, y: q.y, z: q.z });
        }
        continue;
      }
      if (k.safe > 0) continue;
      if (Math.abs(along) > deep(h)) continue;
      bars = bars || blocked(h, race.time);
      const bar = bars.find(([a, b]) => k.lat > a && k.lat < b);
      if (!bar) continue;
      k.safe = race.T.safeTime;
      if (k.pu === 'shield') { emit(race, k, 'pop', { x: k.x, z: k.z }); continue; } // it bounces off the Shield
      lose(k);
      const H = HAZARD.hit, side = k.lat - (bar[0] + bar[1]) / 2 >= 0 ? 1 : -1, sh = Math.sin(h.h), ch = Math.cos(h.h);
      k.boost = 0; k.speed *= H.speed; k.wobble = H.wobble; k.squash = race.T.squashTime;
      k.px -= ch * side * H.shove; k.pz += sh * side * H.shove; // to its own side of it (right of the road is -x for a road facing +z)
      emit(race, k, 'knock', { kind: h.kind, x: k.x, y: k.y, z: k.z });
    }
  }
}
