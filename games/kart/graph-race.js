// Block Kart - races on a graph track with OPEN GROUND (the Cottesloe track; engine: docs/kart/COTTESLOE-DESIGN.md).
// The Race from sim.js, with the ground, walls, progress, respawn and AI overridden. Speed, steering feel, hops,
// coins, puddles, bubbles and every TUNING number stay sim.js's own.
//
// The ground is the union of
//  - the driving AREA: one big polygon (sand + shallows) at height 0, with holes for solid blocks. You can drive
//    anywhere inside it; its edge is a wall;
//  - every raised road ribbon (Marine Parade, ramps, the pine lawn, the seawall jump, the jetty): walled roads.
// Beach-level ribbons are paint (guides): they carry lap progress, the AI's lines and the coin trails, but they do
// not hold a kart in. On open ground lap progress comes from the nearest guide point (a precomputed field), and it
// can only grow as fast as the kart actually drives, so cutting across the sand never skips part of a lap.
import { Race, TUNING, LAPS, barRefill, barCoin } from './sim.js';
import { buildGraph, buildRibbon, query, progAt, walk } from './graph.js';

export const OPEN_TUNING = {
  breadcrumb: 1.0,       // seconds between respawn points (saved while grounded on the area or a road)
  wrongWaySeconds: 1.5,  // progress falling this long = wrong way
  aiSideShare: 0.5,      // computer karts take a side route this often (per fork, per lap): ruling "about half the time"
  stepUp: 1.3,           // a surface this far above the feet is still ground (ramps, a ramp's low side)
  stepDown: 1.6,         // ground this far below the feet: the kart is in the air (a drop off the seawall)
  levelDy: 1.0,          // surfaces this close in height are one level (a road meeting the sand)
  obstacleTop: 6,        // a raised road between stepUp and this above the feet is a solid block (a ramp's side)
  edgeMargin: 1.3,       // karts stay this far inside the area's edge (the kart's radius and a little)
  progSlack: 1.7,        // progress grows at most this many times as fast as the kart drives (no skipping across the sand)
  progExtra: 0.6,        // ... plus this many samples a step
  debtMax: 100,          // samples the guide's progress may run ahead of (or behind) the lap progress
  idleAssist: 1.3,       // per second: with no steering input the player's nose eases towards the guide ahead (a child who never steers still gets round)
  idleLook: 14,          // samples ahead on the easy route it eases towards (plus speed * 0.3)
  approachLook: 20, approachHeadingAssist: 3.2, approachPull: 1.6, // before a kicker: ease onto the road line, like sim.js
  launchVy: 6.5,         // up speed off the seawall kicker (Spring adds springJumpMul)
  aiOpenLaneMul: 2.2,    // on open ground the computer karts spread out: their lane offsets times this
  aiOpenLaneShare: 0.75, // ... up to this share of the guide's half width
  aiLaneWobble: 3.5,
  obstacleR: { pillar: 1.6 },
  fieldCell: 4,          // metres per cell of the nearest-guide field
  fieldMaxH: 3,          // guide samples up to this high count for the field (the beach level and the low jetty)
  wadeEvery: 0.12,       // seconds between splash events while driving in the shallows (splashes only, no slow-down)
};

const wrapN = (i, n) => ((i % n) + n) % n;
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const GRAV = TUNING.gravity, TOP = TUNING.topSpeed;

// ---- polygons -------------------------------------------------------------
export function inPoly(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
export const inArea = (A, x, z) => inPoly(A.outer, x, z) && !A.holes.some((h) => inPoly(h, x, z));
// Nearest point on the area's edge (outer and holes): { x, z, d (signed: + inside), tx, tz (edge direction) }
export function areaEdge(A, x, z) {
  let best = null, bd = 1e18;
  for (const P of [A.outer, ...A.holes]) {
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, az] = P[j], [bx, bz] = P[i];
      const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
      const t = clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1);
      const px = ax + ex * t, pz = az + ez * t, d2 = (x - px) ** 2 + (z - pz) ** 2;
      if (d2 < bd) { bd = d2; const l = Math.sqrt(l2); best = { x: px, z: pz, tx: ex / l, tz: ez / l }; }
    }
  }
  best.d = Math.sqrt(bd) * (inArea(A, x, z) ? 1 : -1);
  return best;
}

// ---- the track ------------------------------------------------------------
// gdef: { id, name, def: () => { main, branches }, area, solids, roofs, bubbles, coins, pads, hw: {...}, jettyKick }
export function buildGraphTrack(tdef) {
  const g = tdef.graph;
  const raw = g.def();
  const flat = { flatH: true };
  const mainHW = (u, x, z, y) => (y > 1.5 ? g.hwDeck : g.hwDeck + (g.hwBeach - g.hwDeck) * clamp(1.5 - y, 0, 1.5) / 1.5);
  // branch ends: the main samples nearest the given points
  const M0 = buildRibbon(raw.main, mainHW, true, flat);
  const nearestMain = ([x, z]) => { let b = 0, bd = 1e18; for (let i = 0; i < M0.N; i++) { const d = (M0.cx[i] - x) ** 2 + (M0.cz[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b / M0.N; };
  const def = {
    main: { points: raw.main, hw: mainHW, opts: flat, kind: 'road' },
    branches: raw.branches.map((b) => ({
      id: b.id, kind: b.kind, from: nearestMain(b.near[0]), to: nearestMain(b.near[1]), points: b.points, hw: b.hw,
      opts: { flatH: true, gaps: b.gaps, kick: g.jettyKick || 12, rise: 1.2 },
    })),
  };
  const G = buildGraph(def), M = G.main, N = M.N;
  const area = g.area;
  // the nearest-guide field for open ground: cell -> packed (ribbon << 16 | sample), -1 = none
  const C = OPEN_TUNING.fieldCell;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [x, z] of area.outer) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  x0 -= 8; z0 -= 8; x1 += 8; z1 += 8;
  const fw = Math.ceil((x1 - x0) / C), fh = Math.ceil((z1 - z0) / C), cells = new Int32Array(fw * fh).fill(-1);
  const cand = [];
  G.ribbons.forEach((R, r) => { for (let i = 0; i < R.N; i++) if (R.h[i] < OPEN_TUNING.fieldMaxH && (!R.solid || R.solid[i])) cand.push(r, i, R.cx[i], R.cz[i]); });
  for (let cz = 0; cz < fh; cz++) for (let cx = 0; cx < fw; cx++) {
    const x = x0 + (cx + 0.5) * C, z = z0 + (cz + 0.5) * C;
    let bd = 1e18, bc = -1;
    for (let k = 0; k < cand.length; k += 4) { const d = (cand[k + 2] - x) ** 2 + (cand[k + 3] - z) ** 2; if (d < bd) { bd = d; bc = (cand[k] << 16) | cand[k + 1]; } }
    cells[cz * fw + cx] = bc;
  }
  const field = { x0, z0, C, fw, fh, cells };
  const rib = (id) => G.ribbons.find((R) => R.id === id);
  const at = (id, u) => { const R = rib(id); return [R, Math.round(clamp(u, 0, 1) * (R.N - 1))]; };
  const HOVER = 1.9;
  const bubbles = [];
  for (const [id, u, lanes] of g.bubbles) {
    const [R, i] = at(id, u);
    for (const lane of lanes) bubbles.push({ r: G.ribbons.indexOf(R), i, lane, x: R.cx[i] + R.rx[i] * lane, y: R.h[i] + HOVER, z: R.cz[i] + R.rz[i] * lane });
  }
  const coins = [];
  for (const [id, a, b, count, lane0, wave] of g.coins) {
    for (let k = 0; k < count; k++) {
      const u = count === 1 ? 0 : k / (count - 1);
      const [R, i] = at(id, a + (b - a) * u);
      if (R.solid && !R.solid[i]) continue;
      const lane = clamp(lane0 + (wave ? Math.sin(u * Math.PI * 2) * wave : 0), -(R.hw[i] - 2.2), R.hw[i] - 2.2);
      coins.push({ x: R.cx[i] + R.rx[i] * lane, y: R.h[i] + 1.3, z: R.cz[i] + R.rz[i] * lane, gy: R.h[i] });
    }
  }
  const pads = g.pads.map(([id, u]) => { const [R, i] = at(id, u); return { x: R.cx[i], y: R.h[i], z: R.cz[i], tx: R.tx[i], tz: R.tz[i], hw: 3.4, len: 3.75 }; });
  // deck pillars: under raised road 6.5 m+ up, at both edges every 6 samples, never on a guide or a road below
  const pillars = [];
  G.ribbons.forEach((R) => {
    for (let i = 0; i < R.N; i += 6) {
      if (!R.phys || !R.phys[i] || R.h[i] < 6.5) continue;
      for (const sg of [-1, 1]) {
        const px = R.cx[i] + R.rx[i] * sg * (R.hw[i] - 1.6), pz = R.cz[i] + R.rz[i] * sg * (R.hw[i] - 1.6);
        if (query(G, px, pz).some((h) => h.y < R.h[i] - 2 && Math.abs(h.lat) < h.hw + 3)) continue; // a road or a guide below
        if (g.solids.some((s) => inPoly(s.poly, px, pz) || inPoly(s.poly, R.cx[i], R.cz[i]))) continue; // on the seawall: no pillar needed
        pillars.push({ x: px, z: pz, top: R.h[i] - 1.6, r: OPEN_TUNING.obstacleR.pillar, inArea: inArea(area, px, pz) });
      }
    }
  });
  const obstacles = pillars.filter((p) => p.inArea);
  const s = { ...M, solid: new Uint8Array(N).fill(1), ramp: new Uint8Array(N), bridge: new Uint8Array(N), gapLen: new Float32Array(N), landing: new Uint8Array(N) };
  return {
    def: tdef, graph: true, G, N, ds: M.ds, len: M.len, s, pads, spinners: [], coins, bubbles, cps: [0], gaps: [],
    halfWidth: M.hw[0], walls: true, area, solids: g.solids, roofs: g.roofs, field, pillars, obstacles, coast: g.coast,
  };
}

// The nearest guide sample to (x, z) on open ground, refined along its ribbon. { r, i, f } or null.
export function nearestGuide(T, x, z) {
  const F = T.field, cx = Math.floor((x - F.x0) / F.C), cz = Math.floor((z - F.z0) / F.C);
  if (cx < 0 || cz < 0 || cx >= F.fw || cz >= F.fh) return null;
  const code = F.cells[cz * F.fw + cx];
  if (code < 0) return null;
  const r = code >> 16, R = T.G.ribbons[r];
  let i = code & 0xffff, bd = 1e18, bi = i;
  for (let o = -8; o <= 8; o++) {
    const j = R.closed ? wrapN(i + o, R.N) : clamp(i + o, 0, R.N - 1);
    const d = (R.cx[j] - x) ** 2 + (R.cz[j] - z) ** 2;
    if (d < bd) { bd = d; bi = j; }
  }
  i = bi;
  const s = (x - R.cx[i]) * R.tx[i] + (z - R.cz[i]) * R.tz[i];
  const lat = (x - R.cx[i]) * R.rx[i] + (z - R.cz[i]) * R.rz[i];
  return { r, i, f: clamp(s / R.ds, -1, 1), lat, hw: R.hw[i] };
}

// The coast's x at z (the water's edge): west of it is the shallows.
export function coastX(T, z) {
  const C = T.coast;
  for (let k = 0; k < C.length - 1; k++) if (z >= C[k][1] && z <= C[k + 1][1]) return C[k][0] + (C[k + 1][0] - C[k][0]) * (z - C[k][1]) / (C[k + 1][1] - C[k][1]);
  return C[0][0];
}

export class GraphRace extends Race {
  constructor(track, color, opts = {}) {
    super(track, color, opts);
    this.G = track.G;
    this.forkOf = {}; for (const f of this.G.forks) this.forkOf[f.r] = f; // the ribbon a kart means to take wins in a fork mouth
    for (const k of this.karts) this.graphReset(k);
  }
  reset() { super.reset(); if (this.G) for (const k of this.karts) this.graphReset(k); }
  graphReset(k) {
    k.r = 0; k.pf = k.prog; k.pt = k.prog; k.crumbT = 0; k.route = {}; k.routeLap = 0; k.wrongT = 0; k.wrong = false;
    k.level = k.y; k.choose = null; k.open = false; k.wade = false; k.wadeT = 0; k.launchFrom = null; k.lastRoad = { r: 0, i: k.idx };
    k.crumb = { x: k.x, y: k.y, z: k.z, heading: k.heading, prog: k.prog, pf: k.prog, r: 0, i: k.idx };
    k.sides = {}; // side routes taken, by id (tests read it)
  }

  // which way at a fork: a bot's own rule, else a coin flip per fork per lap
  takes(k, f) {
    if (k.choose) return k.choose(f, k);
    if (k.isPlayer && !k.auto) return false; // the player's idle assist follows the easy route
    if (k.routeLap !== k.lap) { k.routeLap = k.lap; k.route = {}; }
    if (!(f.id in k.route)) k.route[f.id] = this.rng() < OPEN_TUNING.aiSideShare;
    return k.route[f.id];
  }

  // Ground under (x, z) for a kart with feet at ky: the highest surface at or below ky + stepUp among the raised
  // roads and the area. Also every ribbon hit (guides too), for progress.
  surf(k, x, z, ky = k.y) {
    const T = this.T, O = OPEN_TUNING, G = this.G;
    const hits = query(G, x, z);
    const inA = inArea(T.area, x, z);
    let best = null;
    const consider = (c) => {
      if (c.y > ky + O.stepUp) return;
      if (!best || c.y > best.y + O.levelDy) { best = c; return; }
      if (c.y < best.y - O.levelDy) return;
      const sc = (q) => (q.on ? 4 : 0) + (q.road ? 1 : 0) - (q.hw ? Math.abs(q.lat) / q.hw : 0);
      if (sc(c) > sc(best)) best = c;
    };
    const roads = [];
    for (const h of hits) {
      const R = G.ribbons[h.r];
      if (!R.phys[h.i]) continue;
      h.road = true; roads.push(h); consider(h);
    }
    consider({ area: true, y: 0, on: inA, lat: 0, hw: 0 });
    return { best, hits, roads, inA };
  }

  aiInput(k, dt) {
    const G = this.G, R = G.ribbons[k.r], O = OPEN_TUNING;
    const look = Math.floor(TUNING.aiLookBase + k.speed * TUNING.aiLookSpeed);
    const [tr, ti] = walk(G, k.r, k.idx, look, (f) => this.takes(k, f));
    const T = G.ribbons[tr];
    const open = !T.phys[ti];
    let lane = k.lane * (open ? O.aiOpenLaneMul : 1) + Math.sin(this.clock * 0.6 + k.phase) * (open ? O.aiLaneWobble : TUNING.aiLaneWobble);
    const maxL = T.hw[ti] * (open ? O.aiOpenLaneShare : TUNING.aiLaneMaxShare);
    lane = clamp(lane, -maxL, maxL);
    // straight at a kicker or a gap: on the centre line
    for (let o = 0; o < look + 6; o++) { const [r2, i2] = walk(G, k.r, k.idx, o, (f) => this.takes(k, f)); const R2 = G.ribbons[r2]; if (R2.launch[i2] || R2.gapLen[i2] > 0) { lane = 0; break; } }
    const tx = T.cx[ti] + T.rx[ti] * lane, tz = T.cz[ti] + T.rz[ti] * lane;
    let diff = wrapA(Math.atan2(tx - k.x, tz - k.z) - k.heading);
    if (k.mistakeT > 0) diff += Math.sin(this.clock * 9 + k.phase) * TUNING.aiMistakeSwerve;
    const steer = clamp(-diff * TUNING.aiSteerGain, -1, 1);
    const [r2, t2] = walk(G, k.r, k.idx, look * 2, (f) => this.takes(k, f));
    const R2 = G.ribbons[r2];
    const kappa = Math.abs(wrapA(Math.atan2(R2.tx[t2], R2.tz[t2]) - Math.atan2(R.tx[k.idx], R.tz[k.idx])));
    const curve = 1 - Math.min(TUNING.aiCurveSlow, kappa * TUNING.aiCurveGain);
    const d = (k.prog - this.player.prog) * this.T.ds;
    let rub = 1;
    if (d > TUNING.rubberStart) rub = 1 - Math.min(TUNING.rubberSlowMax, (d - TUNING.rubberStart) / TUNING.rubberSpan);
    else if (d < -TUNING.rubberStart) rub = 1 + Math.min(TUNING.rubberFastMax, (-d - TUNING.rubberStart) / TUNING.rubberSpan);
    if (this.player.finished) rub = Math.max(rub, TUNING.rubberAfterFinish);
    k.mistakeT = Math.max(0, k.mistakeT - dt);
    k.nextMistake -= dt;
    if (k.nextMistake <= 0) { k.mistakeT = TUNING.aiMistakeSeconds; k.nextMistake = 7 + this.rng() * 9; }
    k.cap = k.skill * rub * curve * (k.mistakeT > 0 ? TUNING.aiMistakeCap : 1);
    // boost bar: on a straight along its own route, never before a kicker, never well ahead of the player
    let boost = false;
    if (k.bar > 0 && d < TUNING.aiBarLead && k.mistakeT <= 0) {
      const [rb, ib] = walk(G, k.r, k.idx, TUNING.aiBarLook, (f) => this.takes(k, f)), RB = G.ribbons[rb];
      boost = Math.abs(wrapA(Math.atan2(RB.tx[ib], RB.tz[ib]) - Math.atan2(R.tx[k.idx], R.tz[k.idx]))) < TUNING.aiBarStraight;
      for (let o = 0; boost && o <= 30; o += 3) { const [r3, i3] = walk(G, k.r, k.idx, o, (f) => this.takes(k, f)); if (G.ribbons[r3].launch[i3] || G.ribbons[r3].gapLen[i3] > 0) boost = false; }
    }
    return { steer, thr: 1, brake: 0, hop: false, boost };
  }

  stepKart(k, dt, inp) {
    const G = this.G, N = G.N, T = this.T, O = OPEN_TUNING;
    if (k.falling) { k.vy -= GRAV * dt; k.y += k.vy * dt; k.fallT -= dt; if (k.fallT <= 0) this.respawn(k); return; }
    k.boostT = Math.max(0, k.boostT - dt); k.coinT = Math.max(0, k.coinT - dt); k.slowT = Math.max(0, k.slowT - dt);
    if (k.pu) { k.puAge += dt; k.puT -= dt; if (k.puT <= 0) { this.events.push({ t: 'puEnd', k, pu: k.pu }); k.pu = null; k.puT = 0; } }
    const spring = k.pu === 'spring', shield = k.pu === 'shield', zoom = k.pu === 'zoom';
    k.hitCD = Math.max(0, k.hitCD - dt); k.hopCD = Math.max(0, k.hopCD - dt);
    if (k.spin > 0) k.spin = Math.max(0, k.spin - dt * 1.6);

    // speed (sim.js, the boost bar included)
    this.speedStep(k, dt, inp);

    // steering (sim.js), plus the idle assist: a player who is not steering eases towards the easy route
    const sr = (k.grounded ? 1 : TUNING.steerAirShare) * TUNING.steerRate * Math.min(1, TUNING.steerLowSpeedBase + k.speed / TUNING.steerLowSpeedRange) * (1 - TUNING.steerHighSpeedLoss * Math.min(1, k.speed / TOP));
    k.heading -= inp.steer * sr * dt;
    k.steerVis += (inp.steer - k.steerVis) * Math.min(1, dt * 8);
    if (k.isPlayer && !k.auto && k.grounded && Math.abs(inp.steer) < 0.05 && O.idleAssist > 0) {
      const [r, i] = walk(G, k.r, k.idx, Math.floor(O.idleLook + k.speed * 0.3), () => false);
      const R = G.ribbons[r];
      k.heading += wrapA(Math.atan2(R.cx[i] - k.x, R.cz[i] - k.z) - k.heading) * Math.min(1, O.idleAssist * dt);
    }
    k.x += Math.sin(k.heading) * k.speed * dt;
    k.z += Math.cos(k.heading) * k.speed * dt;
    if (inp.hop && k.grounded && k.hopCD <= 0) { k.vy = TUNING.hopVy * (spring ? TUNING.springHopMul : 1); k.grounded = false; k.hopCD = TUNING.hopCooldown; this.events.push({ t: 'hop', k }); }

    const prevY = k.y;
    let q = this.surf(k, k.x, k.z);
    // walls: keep a grounded kart inside the union of the area and the raised roads at its own level
    if (k.grounded) { if (this.walls(k, q, dt)) q = this.surf(k, k.x, k.z); }
    const b = q.best;
    k.shadowY = b && b.on ? b.y : null;
    if (k.grounded) {
      if (b && b.on && b.y >= k.y - O.stepDown) { k.y = b.y; k.vy = 0; }
      else this.leaveGround(k, spring);
    }
    if (!k.grounded) {
      const R = G.ribbons[k.r];
      const th = Math.atan2(R.tx[k.idx], R.tz[k.idx]);
      k.heading += wrapA(th - k.heading) * Math.min(1, TUNING.airHeadingAssist * dt);
      k.vy -= GRAV * (spring ? TUNING.springGravMul : 1) * dt; k.y += k.vy * dt; k.airT += dt;
      if (b && b.on && k.vy <= 0 && k.y <= b.y && prevY >= b.y - 1.3) {
        k.y = b.y; k.vy = 0; k.grounded = true;
        if (spring && k.airT >= TUNING.springLandMinAir) k.boostT = Math.max(k.boostT, TUNING.springLandBoost);
        this.events.push({ t: 'land', k });
      }
    }
    if (k.grounded) k.airT = 0;
    k.onRoad = !!(b && b.on);
    k.open = !!(b && b.area);

    // progress: a ribbon the kart is on at its level (road or guide), else the nearest guide on open ground
    let src = null;
    for (const h of q.hits) { if (!h.on || Math.abs(h.y - (b ? b.y : k.y)) > O.levelDy) continue; const sc = (h.r === k.r ? 0.3 : 0) - Math.abs(h.lat) / h.hw + (h.r !== 0 && this.takes(k, this.forkOf[h.r]) ? 0.6 : 0); if (!src || sc > src.sc) src = { h, sc }; }
    let pr = null, ri = null;
    if (src) { pr = progAt(G, src.h); ri = [src.h.r, src.h.i]; }
    else if (k.y < O.fieldMaxH + 1) {
      const n = nearestGuide(T, k.x, k.z);
      if (n) { pr = progAt(G, { r: n.r, i: n.i, f: n.f }); ri = [n.r, n.i]; }
    }
    if (pr !== null) {
      let dP = pr - k.pf; if (dP > N / 2) dP -= N; else if (dP < -N / 2) dP += N;
      // the guide's progress (k.pt) runs ahead freely, up to debtMax; the lap progress follows it no faster than the
      // kart drives, so a lap always costs at least len / progSlack metres of driving (no skipping across the sand)
      const lim = (Math.abs(k.speed) * dt / T.ds) * O.progSlack + O.progExtra;
      k.pt = clamp(k.pt + dP, k.prog - O.debtMax, k.prog + O.debtMax);
      k.prog = k.pt > k.prog ? Math.min(k.pt, k.prog + lim) : Math.max(k.pt, k.prog - lim);
      k.pf = pr; k.idxF = pr;
      [k.r, k.idx] = ri;
      if (k.r !== 0) k.sides[G.ribbons[k.r].id] = (k.sides[G.ribbons[k.r].id] || 0) + dt;
      k.wrongT = dP < -0.01 ? k.wrongT + dt : Math.max(0, k.wrongT - dt * 2);
      k.wrong = k.wrongT > O.wrongWaySeconds;
    }
    if (k.grounded && b) k.level = b.y;
    k.lap = clamp(Math.floor(k.prog / N) + 1, 1, LAPS);
    barRefill(k); // a new lap: the boost bar is full again
    if (b && b.road) k.lastRoad = { r: b.r, i: b.i }; else if (k.grounded) k.lastRoad = null;

    // the kicker before the jetty gap: ease onto the road line so a kart that never steers still clears it
    if (k.grounded && b && b.road) {
      const R = G.ribbons[b.r];
      let near = false;
      for (let o = 0; o <= O.approachLook; o++) { const j = b.i + o; if (j < R.N && (R.gapLen[j] > 0)) { near = true; break; } }
      if (near) {
        const th = Math.atan2(R.tx[b.i], R.tz[b.i]);
        k.heading += wrapA(th - k.heading) * Math.min(1, O.approachHeadingAssist * dt);
        const pull = Math.min(1, O.approachPull * dt) * b.lat;
        k.x -= R.rx[b.i] * pull; k.z -= R.rz[b.i] * pull;
      }
    }

    // respawn point
    k.crumbT += dt;
    if (k.grounded && b && b.on && k.crumbT >= O.breadcrumb && !k.wrong && k.speed > 3) {
      k.crumbT = 0; k.crumb = { x: k.x, y: k.y, z: k.z, heading: k.heading, prog: k.prog, pf: k.pf, r: k.r, i: k.idx };
    }
    // the shallows: splashes only (ruling: no slow-down)
    k.wade = k.grounded && b && b.area && k.x < coastX(T, k.z) - 1;
    if (k.wade && k.speed > 4) { k.wadeT -= dt; if (k.wadeT <= 0) { k.wadeT = O.wadeEvery; this.events.push({ t: 'wade', k }); } }

    this.pickups(k, dt, shield);
    // fall: well below the ground under the kart, or the last ground when there is none (off the jetty, into the sea)
    if (k.y < (q.best ? q.best.y : k.level) - TUNING.fallDepth) { k.falling = true; k.fallT = TUNING.fallSeconds; k.speed = 0; this.events.push({ t: 'fall', k }); }
    if (!k.finished && k.prog >= LAPS * N) { k.finished = true; k.finishT = this.time; k.auto = true; this.order.push(k); this.events.push({ t: 'finish', k }); }
  }

  // Leaving the ground: off a kicker (the jetty gap, the seawall edge) it is a jump, otherwise a drop.
  leaveGround(k, spring) {
    const L = k.lastRoad, R = L && this.G.ribbons[L.r];
    k.grounded = false; k.vy = Math.min(k.vy, 0);
    if (R && R.launch[L.i]) {
      const j = Math.min(R.N - 1, L.i + 2);
      if (R.gapLen[j] > 0 || R.gapLen[Math.min(R.N - 1, L.i + 1)] > 0) {
        const gl = Math.max(R.gapLen[j], R.gapLen[Math.min(R.N - 1, L.i + 1)]);
        k.speed = Math.max(k.speed, TUNING.gapMinSpeed);
        const air = (gl / k.speed) * TUNING.gapAirMul;
        k.vy = clamp(GRAV * air * 0.5, TUNING.gapVyMin, TUNING.gapVyMax) * (spring ? TUNING.springJumpMul : 1);
      } else k.vy = OPEN_TUNING.launchVy * (spring ? TUNING.springJumpMul : 1);
      this.events.push({ t: 'jump', k });
    }
    k.lastRoad = null;
  }

  // Walls. Returns true if the kart was moved.
  walls(k, q, dt) {
    const T = this.T, O = OPEN_TUNING, G = this.G, M = TUNING.wallMargin;
    let moved = false;
    const lv = q.roads.filter((h) => Math.abs(h.y - k.y) <= O.levelDy);
    const areaLevel = Math.abs(k.y) <= O.levelDy;
    let inside = lv.some((h) => Math.abs(h.lat) <= h.hw - M);
    let edge = null;
    if (!inside && areaLevel) { edge = areaEdge(T.area, k.x, k.z); if (edge.d >= O.edgeMargin) inside = true; }
    if (!inside && (lv.length || areaLevel)) {
      // the smallest push back in: across a road's edge, or back inside the area's edge
      let best = null;
      for (const h of lv) { const ex = Math.abs(h.lat) - (h.hw - M); if (!best || ex < best.ex) { const R = G.ribbons[h.r]; const sg = Math.sign(h.lat); best = { ex, dx: -R.rx[h.i] * sg, dz: -R.rz[h.i] * sg, tx: R.tx[h.i], tz: R.tz[h.i] }; } }
      if (edge) {
        const ex = O.edgeMargin - edge.d;
        let dx = edge.x - k.x, dz = edge.z - k.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        if (edge.d > 0) { dx = -dx; dz = -dz; } // inside but too close: push away from the edge
        if (!best || ex < best.ex) best = { ex, dx, dz, tx: edge.tx, tz: edge.tz };
      }
      if (best) {
        k.x += best.dx * best.ex; k.z += best.dz * best.ex;
        k.speed *= 1 - TUNING.wallDrag * dt;
        let th = Math.atan2(best.tx, best.tz);
        if (Math.abs(wrapA(th - k.heading)) > Math.PI / 2) th = wrapA(th + Math.PI); // slide the way the kart is going
        k.heading += clamp(wrapA(th - k.heading), -TUNING.wallTurnMax, TUNING.wallTurnMax) * Math.min(1, TUNING.wallTurn * dt);
        this.wallHits = (this.wallHits || 0) + 1;
        moved = true;
      }
    }
    // a raised road's side is a solid block for a kart on the ground beside it (a ramp's side)
    for (const h of q.roads) {
      const top = h.y - k.y;
      if (top <= O.stepUp || top >= O.obstacleTop || Math.abs(h.lat) > h.hw + TUNING.kartRadius) continue;
      const R = G.ribbons[h.r], sg = Math.sign(h.lat) || 1, ex = h.hw + TUNING.kartRadius - Math.abs(h.lat);
      k.x += R.rx[h.i] * sg * ex; k.z += R.rz[h.i] * sg * ex; k.speed *= 1 - TUNING.wallDrag * dt; moved = true;
    }
    // pillars
    for (const o of T.obstacles) {
      if (k.y > o.top - 2) continue;
      const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz), m = o.r + TUNING.kartRadius;
      if (d < m && d > 0.001) { k.x = o.x + (dx / d) * m; k.z = o.z + (dz / d) * m; k.speed *= 1 - TUNING.wallDrag * dt; moved = true; }
    }
    return moved;
  }

  // Pads, puddles, bubbles, the coin pull and coins: as sim.js, with pads placed in the world.
  pickups(k, dt, shield) {
    if (k.grounded) {
      for (const p of this.T.pads) {
        const dx = k.x - p.x, dz = k.z - p.z, along = dx * p.tx + dz * p.tz, lat = dx * p.tz - dz * p.tx;
        if (Math.abs(along) <= p.len && Math.abs(lat) < p.hw && Math.abs(k.y - p.y) < 1.5) { if (k.boostT < 0.3) this.events.push({ t: 'boost', k }); k.boostT = 1.5; }
      }
    }
    if (k.grounded && k.slowT <= 0 && !shield) {
      const r2 = TUNING.puddleRadius * TUNING.puddleRadius;
      for (const p of this.puddles) {
        if (p.owner === k.id) continue;
        const dx = k.x - p.x, dz = k.z - p.z;
        if (dx * dx + dz * dz < r2 && Math.abs(k.y - p.y) < TUNING.puddleDy) { k.slowT = TUNING.puddleSlowT; k.speed *= TUNING.puddleHitSpeedMul; this.events.push({ t: 'splash', k, p }); break; }
      }
    }
    if (!k.falling && !k.hold) {
      const r2 = TUNING.bubbleRadius * TUNING.bubbleRadius;
      for (const bb of this.bubbles) {
        if (!bb.ready) continue;
        const dx = bb.x - k.x, dz = bb.z - k.z;
        if (dx * dx + dz * dz < r2 && Math.abs(bb.y - (k.y + TUNING.bubbleKartY)) < TUNING.bubbleDy) { bb.ready = false; bb.respawnT = TUNING.bubbleRespawn; this.store(k, this.bubbleGives(k, bb), bb); break; }
      }
    }
    if (k.isPlayer && !k.finished) {
      const mg = k.pu === 'magnet';
      const R = mg ? TUNING.magnetRadius : TUNING.coinPullRadius, step = (mg ? TUNING.magnetSpeed : TUNING.coinPullSpeed) * dt;
      if (R > 0) for (const c of this.coins) {
        if (c.got) continue;
        const dx = k.x - c.x, dz = k.z - c.z, dy = k.y + TUNING.magnetKartY - c.y, d = Math.hypot(dx, dz, dy);
        if (d < R && Math.abs(dy) < TUNING.magnetDy && d > 0.01) { const m = Math.min(1, step / d); c.x += dx * m; c.y += dy * m; c.z += dz * m; }
      }
      for (const c of this.coins) {
        if (c.got) continue;
        const dx = c.x - k.x, dz = c.z - k.z, dy = c.y - k.y - TUNING.coinKartY;
        if (dx * dx + dz * dz < TUNING.coinRadius * TUNING.coinRadius && Math.abs(dy) < TUNING.coinDy) { c.got = true; k.coins++; k.coinT = Math.min(1.6, k.coinT + 0.7); barCoin(k); this.events.push({ t: 'coin', c, k }); }
      }
    }
  }

  respawn(k) {
    const c = k.crumb;
    k.falling = false; k.x = c.x; k.z = c.z; k.y = c.y + 0.2; k.vy = 0; k.grounded = true; k.level = c.y;
    k.heading = c.heading; k.speed = TUNING.respawnSpeed; k.r = c.r; k.idx = c.i; k.prog = c.prog; k.pt = c.prog; k.pf = c.pf;
    k.boostT = 0; k.hitCD = 0.5; k.slowT = 0; k.airT = 0; k.lastRoad = null;
    this.events.push({ t: 'respawn', k });
  }

  // Computer karts fire on the sim.js rules, read along their own route.
  aiUse(k, dt) {
    if (!k.hold || k.finished || k.falling) return;
    k.holdT += dt;
    if (k.holdT < k.holdWait) return;
    const G = this.G;
    let go = k.holdT >= TUNING.aiHoldCap;
    if (!go && k.grounded) {
      const ahead = (n, f) => { for (let o = 0; o <= n; o++) { const [r, i] = walk(G, k.r, k.idx, o, (fk) => this.takes(k, fk)); if (f(G.ribbons[r], i)) return true; } return false; };
      switch (k.hold) {
        case 'zoom': {
          const [r, i] = walk(G, k.r, k.idx, 20, (fk) => this.takes(k, fk)), R = G.ribbons[r], R0 = G.ribbons[k.r];
          const turn = Math.abs(wrapA(Math.atan2(R.tx[i], R.tz[i]) - Math.atan2(R0.tx[k.idx], R0.tz[k.idx])));
          go = turn < TUNING.aiZoomStraight && !ahead(30, (R2, j) => R2.launch[j] || R2.gapLen[j] > 0);
          break;
        }
        case 'spring': go = ahead(TUNING.aiSpringLook, (R2, j) => R2.launch[j] || R2.gapLen[j] > 0); break;
        case 'puddle': {
          const sh = Math.sin(k.heading), ch = Math.cos(k.heading);
          go = this.karts.some((o) => { if (o === k || o.finished || o.falling) return false; const dx = o.x - k.x, dz = o.z - k.z, along = dx * sh + dz * ch, lat = dx * ch - dz * sh; return along < -2 && along > -TUNING.aiPuddleBehind && Math.abs(lat) < TUNING.aiPuddleLat; });
          break;
        }
        case 'shield': go = this.karts.some((o) => o !== k && !o.falling && Math.hypot(o.x - k.x, o.z - k.z) < TUNING.aiShieldNear); break;
        default: go = true;
      }
    }
    if (go) this.fire(k);
  }
}

// The race for a track: the graph race for a graph track, sim.js's own for the ring tracks.
export const makeRace = (T, color, opts) => (T.graph ? new GraphRace(T, color, opts) : new Race(T, color, opts));
