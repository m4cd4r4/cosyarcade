// Sky Hop bosses: one per island, beaten with 3 stomps. Pure logic (no DOM) plus a canvas drawer.
// Plan: docs/SKYHOP-PLAN.md. Gentle on purpose: a stomped boss is dazed and harmless for a moment,
// and touching it only costs a heart, like any other critter.
//
// Emu: paces, stops and bobs its head (the tell), then charges across the arena. Faster after each hit.
// Goanna: waddles toward the cat and leaps every few seconds. Faster after each hit.
// Black swan (Perth, rulings row "Rest of Perth" item 4): waddles toward the cat, stands and flaps its wings (a gust
// that pushes the cat back, never a heart), honks (the tell), then glides low across the shallows past the cat (jump
// it). After a glide it lands tired, head down: the only time a stomp on its back counts. Faster after each hit.

import { draw2D as drawEmu } from '../../shared/cast/emu.js';
import { draw2D as drawGoanna } from '../../shared/cast/goanna.js';
import { draw2D as drawSwan } from '../../shared/cast/swan.js';

export const BOSS = {
  hp: 3,
  dazed: 1.4,         // seconds harmless and still after a stomp
  stompDepth: 26,     // px: how far into the boss's top a falling cat can be and still count as a stomp
  range: 15,          // tiles left of its start the boss may roam (the level edge is its right wall)
  emu: { w: 44, h: 60, walk: 70, charge: 230, chargeUp: 35, pace: 2.2, tell: 0.9, chargeTime: 1.5 },
  goanna: { w: 66, h: 30, walk: 55, walkUp: 18, leapEvery: 2.6, leapV: -520, leapVx: 140, gravity: 1500 },
  // walkS: waddle time before it flaps. gustRange px in front of it, gustV px/s push (full close up, half at the
  // range's end). glideLift: px its feet float over the ground in a glide (the cat jumps it). glideOver: px past
  // the cat (where it was at the end of the honk) the glide lands. tiredS: the stomp window, tiredDown less per hit.
  swan: {
    w: 64, h: 36, walk: 45, walkS: 1.4, near: 90, flapS: 1.8, gustRange: 288, gustV: 170, gustH: 140, honkS: 0.9,
    glide: 250, glideUp: 30, glideLift: 12, glideOver: 110, glideMin: 128, glideMaxS: 2.6, tiredS: 2.6, tiredDown: 0.2,
  },
};

export function newBoss(kind, x, groundY, levelW, tile = 32) {
  const k = BOSS[kind];
  return {
    kind, w: k.w, h: k.h, x, y: groundY - k.h, groundY, vx: 0, vy: 0, dir: -1, hp: BOSS.hp,
    dazed: 0, state: 'walk', st: 0, t: 0, alive: true, onGround: true, flash: 0,
    minX: x - BOSS.range * tile, maxX: levelW - k.w - 2,
  };
}

// px = the cat's centre x. Returns nothing; mutates b.
export function updateBoss(b, dt, px) {
  if (!b.alive) return;
  b.t += dt;
  if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
  if (b.dazed > 0) { b.dazed -= dt; b.vx = 0; if (b.kind === 'goanna') fall(b, dt); return; }
  const hits = BOSS.hp - b.hp;
  b.st += dt;
  if (b.kind === 'emu') {
    const k = BOSS.emu;
    if (b.state === 'walk') {
      b.vx = b.dir * k.walk;
      if (b.st >= k.pace) { b.state = 'tell'; b.st = 0; b.dir = px < b.x + b.w / 2 ? -1 : 1; }
    } else if (b.state === 'tell') {
      b.vx = 0;
      if (b.st >= k.tell) { b.state = 'charge'; b.st = 0; }
    } else if (b.state === 'charge') {
      b.vx = b.dir * (k.charge + hits * k.chargeUp);
      if (b.st >= k.chargeTime) { b.state = 'walk'; b.st = 0; }
    }
  } else if (b.kind === 'swan') {
    swanStep(b, dt, px, hits);
  } else {
    const k = BOSS.goanna;
    if (b.onGround) {
      b.dir = px < b.x + b.w / 2 ? -1 : 1;
      b.vx = b.dir * (k.walk + hits * k.walkUp);
      if (b.st >= k.leapEvery) { b.st = 0; b.vy = k.leapV; b.vx = b.dir * k.leapVx; b.onGround = false; }
    }
    fall(b, dt);
  }
  b.x += b.vx * dt;
  if (b.x < b.minX) { b.x = b.minX; b.dir = 1; if (b.state === 'charge') { b.state = 'walk'; b.st = 0; } if (b.state === 'glide') land(b); }
  if (b.x > b.maxX) { b.x = b.maxX; b.dir = -1; if (b.state === 'charge') { b.state = 'walk'; b.st = 0; } if (b.state === 'glide') land(b); }
}

const face = (b, px) => (px < b.x + b.w / 2 ? -1 : 1);

function swanStep(b, dt, px, hits) {
  const k = BOSS.swan;
  const cx = b.x + b.w / 2;
  if (b.state === 'walk') {
    b.dir = face(b, px);
    b.vx = Math.abs(px - cx) > k.near ? b.dir * k.walk : 0;
    if (b.st >= k.walkS) { b.state = 'flap'; b.st = 0; }
  } else if (b.state === 'flap') {
    b.vx = 0; b.dir = face(b, px);
    if (b.st >= k.flapS) { b.state = 'honk'; b.st = 0; }
  } else if (b.state === 'honk') {
    b.vx = 0;
    if (b.st >= k.honkS) {
      // glide past where the cat is now, at least glideMin, kept inside the arena
      let tx = px + b.dir * k.glideOver - b.w / 2;
      if ((tx - b.x) * b.dir < k.glideMin) tx = b.x + b.dir * k.glideMin;
      b.tx = Math.max(b.minX, Math.min(b.maxX, tx));
      b.state = 'glide'; b.st = 0; b.y = b.groundY - b.h - k.glideLift;
    }
  } else if (b.state === 'glide') {
    b.vx = b.dir * (k.glide + hits * k.glideUp);
    if ((b.tx - (b.x + b.vx * dt)) * b.dir <= 0 || b.st >= k.glideMaxS) { b.x = b.st >= k.glideMaxS ? b.x : b.tx; land(b); }
  } else if (b.state === 'tired') {
    b.vx = 0;
    if (b.st >= k.tiredS - hits * k.tiredDown) { b.state = 'walk'; b.st = 0; }
  }
}

function land(b) { b.state = 'tired'; b.st = 0; b.vx = 0; b.y = b.groundY - b.h; }

// The swan's wing gust while it flaps: px/s to push the cat (p: x, y, w, h) along x, or 0. It blows away from the
// swan, only in front of it and near the ground, full close up and half at gustRange. Never a heart.
export function bossGust(b, p) {
  if (!b.alive || b.kind !== 'swan' || b.state !== 'flap' || b.dazed > 0) return 0;
  const k = BOSS.swan;
  const dx = p.x + p.w / 2 - (b.x + b.w / 2);
  if (Math.sign(dx) !== b.dir || Math.abs(dx) > k.gustRange) return 0;
  if (p.y + p.h < b.groundY - k.gustH) return 0;
  return b.dir * k.gustV * (1 - 0.5 * Math.abs(dx) / k.gustRange);
}

function fall(b, dt) {
  if (b.onGround) return;
  b.vy += BOSS.goanna.gravity * dt;
  b.y += b.vy * dt;
  if (b.y >= b.groundY - b.h) { b.y = b.groundY - b.h; b.vy = 0; b.onGround = true; b.vx = 0; }
}

// The cat (p: x, y, w, h, vy) touches the boss. Returns 'stomp', 'defeat', 'bounce' (dazed, no harm),
// 'hurt' or null (no touch).
export function touchBoss(b, p) {
  if (!b.alive) return null;
  if (!(p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y)) return null;
  const fromAbove = p.vy > 0 && p.y + p.h - b.y < BOSS.stompDepth;
  if (b.dazed > 0) return fromAbove ? 'bounce' : null;
  if (b.kind === 'swan' && b.state === 'tired') { if (!fromAbove) return null; } // tired: harmless, its back stompable
  else if (b.kind === 'swan') return fromAbove ? 'bounce' : 'hurt'; // a stomp only counts while it is tired
  if (!fromAbove) return 'hurt';
  b.hp--;
  b.flash = 0.5;
  b.dazed = BOSS.dazed;
  b.state = 'walk'; b.st = 0;
  if (b.hp <= 0) { b.alive = false; return 'defeat'; }
  return 'stomp';
}

// ---------------------------------------------------------------- drawing (feet at b.y + b.h)
function ell(c, x, y, rx, ry, fill, stroke, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.stroke(); }
}

export function drawBoss(c, b) {
  if (!b.alive) return;
  // the body is drawn by the shared cast (shared/cast/emu.js, goanna.js)
  if (b.kind === 'emu') drawEmu(c, b); else if (b.kind === 'swan') drawSwan(c, b); else drawGoanna(c, b);
  const cx = b.x + b.w / 2;
  // the swan's wing gust: soft white streaks blowing away in front of it
  if (b.kind === 'swan' && b.state === 'flap' && b.dazed <= 0) {
    c.save();
    c.lineCap = 'round';
    const span = BOSS.swan.gustRange * 0.8;
    for (let i = 0; i < 6; i++) {
      const u = (b.t * 1.6 + i / 6) % 1;
      const x = cx + b.dir * (30 + u * span), y = b.groundY - 12 - ((i * 29) % 80);
      c.globalAlpha = 0.95 * (1 - u * u);
      for (const [col, lw] of [['rgba(40,80,130,0.45)', 7], ['#ffffff', 3.5]]) {
        c.strokeStyle = col; c.lineWidth = lw;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + b.dir * 18, y - 7, x + b.dir * 40, y); c.stroke();
      }
    }
    c.restore();
  }
  // dazed stars
  if (b.dazed > 0) {
    for (let i = 0; i < 3; i++) {
      const a = b.t * 5 + (i * Math.PI * 2) / 3;
      ell(c, cx + Math.cos(a) * 18, b.y - 8 + Math.sin(a) * 5, 4, 4, '#ffe14d', '#8a5a00');
    }
  }
}
