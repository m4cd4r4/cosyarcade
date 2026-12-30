// Black swan (Sky Hop's Perth boss, level 16). Our own round, friendly drawing in code: a black body with curly
// back feathers, white flight feathers that show when the wings open, a red beak with a white band, a long neck.
// Stompable three times, gently, but only while it is tired after a glide (games/platformer/boss.js).
// The dazed stars and the gust streaks stay in boss.js.
import { ell } from './draw.js';
import { kit } from './kit3d.js';

export const spec = {
  id: 'swan',
  name: 'Black Swan',
  size: { w: 64, h: 36 },
  palette: {
    ink: '#141019', body: '#2c2834', curl: '#4a4556', wingTip: '#f6f4ee', beak: '#e0393f', band: '#f6f4ee',
    eyeWhite: '#fff', pupil: '#1a0f05', legs: '#3b3a44', sweat: '#9fd8ff', blush: '#e87a8c',
  },
  stompable: true, friendly: false, avoidOnly: false,
};

// One wing from the shoulder, swept by angle a (0 = folded back along the body, PI/2 = straight up). White tips.
function wing(c, P, a, len) {
  c.save();
  c.rotate(a);
  c.fillStyle = P.body; c.strokeStyle = P.ink;
  c.beginPath();
  c.moveTo(0, -6); c.quadraticCurveTo(-len * 0.5, -14, -len, -4); c.quadraticCurveTo(-len * 0.55, 8, 0, 6); c.closePath();
  c.fill(); c.stroke();
  // white flight feathers along the far edge
  c.fillStyle = P.wingTip;
  for (let i = 0; i < 3; i++) {
    const fx = -len * (0.62 + i * 0.14);
    ell(c, fx, -1 + i * 1.5, len * 0.1, 4.5, P.wingTip, P.ink, 0.25);
  }
  c.restore();
}

// b = { x, y, w, h, dir, t, state ('walk' | 'flap' | 'honk' | 'glide' | 'tired'), flash, dazed }: box, facing,
// clock and state. Feet at b.y + b.h (in a glide the body floats there, feet tucked).
export function draw2D(c, b) {
  const P = spec.palette;
  const INK = P.ink;
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 3;
  c.translate(b.x + b.w / 2, b.y + b.h);
  c.scale(b.dir, 1); // art faces right
  if (b.flash > 0 && Math.floor(b.flash * 20) % 2 === 0) c.globalAlpha = 0.45;
  const st = b.state;
  const tired = st === 'tired' || b.dazed > 0;
  const bob = st === 'walk' ? Math.sin(b.t * 9) * 1.5 : tired ? Math.sin(b.t * 6) * 1.2 : 0;
  // legs and webbed feet (tucked back in a glide)
  if (st !== 'glide') {
    const s = st === 'walk' ? Math.sin(b.t * 9) * 4 : 0;
    c.strokeStyle = P.legs; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-6, -10); c.lineTo(-6 + s, -2); c.moveTo(6, -10); c.lineTo(6 - s, -2); c.stroke();
    c.fillStyle = P.legs; c.strokeStyle = INK; c.lineWidth = 2;
    for (const fx of [-6 + s, 6 - s]) { c.beginPath(); c.moveTo(fx - 2, -2); c.lineTo(fx + 7, 0); c.lineTo(fx - 4, 0); c.closePath(); c.fill(); c.stroke(); }
    c.lineWidth = 3;
  } else {
    c.strokeStyle = P.legs; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-14, -12); c.lineTo(-30, -8); c.stroke();
    c.lineWidth = 3;
  }
  // back wing (behind the body) when the wings are open
  const flapA = st === 'flap' ? 0.95 + Math.sin(b.t * 14) * 0.7 : st === 'glide' ? 0.2 + Math.sin(b.t * 4) * 0.08 : null;
  if (flapA !== null) { c.save(); c.translate(2, -26 + bob); wing(c, P, flapA + 0.3, 40); c.restore(); }
  // body: a round boat shape with a tail that curls up at the back
  c.fillStyle = P.body; c.strokeStyle = INK;
  c.beginPath();
  c.moveTo(-30, -26 + bob); c.quadraticCurveTo(-36, -34 + bob, -26, -36 + bob); // tail tip
  c.quadraticCurveTo(-10, -32 + bob, 10, -30 + bob);
  c.quadraticCurveTo(30, -30 + bob, 30, -18 + bob);
  c.quadraticCurveTo(26, -6 + bob, 4, -6 + bob);
  c.quadraticCurveTo(-24, -6 + bob, -30, -26 + bob);
  c.closePath(); c.fill(); c.stroke();
  // curly back feathers
  c.strokeStyle = P.curl; c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const fx = -20 + i * 9;
    c.beginPath(); c.arc(fx, -26 + bob, 3.5, Math.PI * 0.9, Math.PI * 2.1); c.stroke();
  }
  c.lineWidth = 3;
  // front wing: folded on the body, or open
  if (flapA !== null) { c.save(); c.translate(6, -24 + bob); wing(c, P, flapA, 44); c.restore(); }
  else {
    c.fillStyle = P.curl; c.strokeStyle = INK;
    c.beginPath(); c.moveTo(16, -24 + bob); c.quadraticCurveTo(-4, -30 + bob, -22, -20 + bob); c.quadraticCurveTo(-2, -12 + bob, 16, -24 + bob);
    c.closePath(); c.fill(); c.stroke();
    ell(c, -18, -21 + bob, 4, 2.5, P.wingTip, INK, -0.3);
  }
  // neck and head: tall S in a walk or flap, stretched forward to honk and glide, drooped when tired
  let hx = 30, hy = -64, nx = 34, ny = -44;
  if (st === 'honk') { hx = 46; hy = -50; nx = 44; ny = -30; }
  else if (st === 'glide') { hx = 52; hy = -30; nx = 42; ny = -26; }
  else if (tired) { hx = 42; hy = -20 + bob; nx = 40; ny = -38; }
  c.strokeStyle = INK; c.lineWidth = 11;
  c.beginPath(); c.moveTo(22, -22 + bob); c.quadraticCurveTo(nx, ny + bob, hx, hy + bob * 0.5); c.stroke();
  c.strokeStyle = P.body; c.lineWidth = 7;
  c.beginPath(); c.moveTo(22, -22 + bob); c.quadraticCurveTo(nx, ny + bob, hx, hy + bob * 0.5); c.stroke();
  c.lineWidth = 3;
  const Hy = hy + bob * 0.5;
  ell(c, hx, Hy, 8, 7, P.body, INK);
  // red beak with a white band; open while it honks
  const open = st === 'honk' ? 3 + Math.abs(Math.sin(b.t * 16)) * 4 : tired ? 1.5 : 0;
  c.fillStyle = P.beak; c.strokeStyle = INK; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(hx + 5, Hy - 4); c.lineTo(hx + 20, Hy - 1 - open * 0.3); c.lineTo(hx + 5, Hy + 1); c.closePath(); c.fill(); c.stroke();
  if (open > 0) { c.beginPath(); c.moveTo(hx + 5, Hy + 1); c.lineTo(hx + 18, Hy + 2 + open); c.lineTo(hx + 5, Hy + 4); c.closePath(); c.fill(); c.stroke(); }
  c.strokeStyle = P.band; c.lineWidth = 2;
  c.beginPath(); c.moveTo(hx + 15, Hy - 2.5); c.lineTo(hx + 15, Hy + 0.5); c.stroke();
  // honk: three sound rings spreading out from the beak
  if (st === 'honk') {
    for (let i = 0; i < 3; i++) {
      const u = (b.t * 2.2 + i / 3) % 1, r = 6 + u * 18;
      c.strokeStyle = P.ink; c.lineWidth = 4; c.beginPath(); c.arc(hx + 22, Hy, r, -0.7, 0.7); c.stroke();
      c.strokeStyle = P.wingTip; c.lineWidth = 2; c.beginPath(); c.arc(hx + 22, Hy, r, -0.7, 0.7); c.stroke();
    }
  }
  // eye: open and friendly, or shut in two soft arcs when tired
  if (tired) {
    c.strokeStyle = P.eyeWhite; c.lineWidth = 2;
    c.beginPath(); c.arc(hx + 2, Hy - 2, 3, 0.2, Math.PI - 0.2); c.stroke();
    ell(c, hx - 1, Hy + 3, 3, 1.8, P.blush);
  } else {
    c.lineWidth = 2;
    ell(c, hx + 2, Hy - 2, 3.4, 3.4, P.eyeWhite, INK);
    ell(c, hx + 3, Hy - 2, 1.6, 1.6, P.pupil);
  }
  // tired: a sweat drop by the head
  if (st === 'tired') {
    c.fillStyle = P.sweat; c.strokeStyle = INK; c.lineWidth = 2;
    for (const [ox, oy, ph] of [[-12, -12, 0], [4, -18, 0.5]]) {
      const dy = ((b.t * 0.9 + ph) % 1) * 12, sx = hx + ox, sy = Hy + oy + dy;
      c.beginPath(); c.moveTo(sx, sy - 9); c.quadraticCurveTo(sx - 6, sy + 1, sx, sy + 3); c.quadraticCurveTo(sx + 6, sy + 1, sx, sy - 9);
      c.closePath(); c.fill(); c.stroke();
    }
  }
  c.restore();
}

// The same swan in 3D (kit3d.js), standing, its wings folded. Kart 3D floats it on the river, sunk to SWIM so that its legs are
// under the water.
export const SWIM = 0.42;
export function build3D(THREE, opts = {}) {
  const { g, body, put, ball, group, eye } = kit(THREE, spec, 'cast-swan');
  void opts;
  const leg = new THREE.CapsuleGeometry(0.05, 0.3, 4, 8);
  for (const s of [-1, 1]) { put(g, leg, 'legs', s * 0.18, 0.24, 0); put(g, ball, 'legs', s * 0.18, 0.04, 0.1, 0.24, 0.08, 0.34); }
  put(body, ball, 'body', 0, 0.68, 0, 0.92, 0.74, 1.5);                           // a round boat of a body
  const rump = put(body, ball, 'body', 0, 0.86, -0.68, 0.4, 0.34, 0.6); rump.rotation.x = 0.6; // tail, curled up
  const wings = [];
  for (const s of [-1, 1]) {
    const w = group(body, s * 0.36, 0.84, 0.1);
    const blade = put(w, ball, 'curl', 0, 0, -0.12, 0.26, 0.56, 1.14); blade.rotation.x = 0.16;
    put(w, ball, 'wingTip', -s * 0.02, 0.02, -0.68, 0.2, 0.24, 0.42);             // the white flight feathers
    wings.push(w);
  }
  for (const [x, z] of [[-0.14, 0.12], [0.14, 0.02], [0, -0.22]]) put(body, ball, 'curl', x, 1.06, z, 0.26, 0.16, 0.34); // curly back feathers
  const neck = group(body, 0, 0.8, 0.52), V = (y, z) => new THREE.Vector3(0, y, z);
  put(neck, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.1, -0.08), V(0.2, 0.26), V(0.55, 0.18), V(0.86, 0), V(1.08, 0.12)]), 10, 0.12, 7, false), 'body', 0, 0, 0);
  const head = group(neck, 0, 1.12, 0.18);
  put(head, ball, 'body', 0, 0, 0, 0.36, 0.33, 0.44);
  const beak = put(head, new THREE.ConeGeometry(0.11, 0.42, 9), 'beak', 0, -0.05, 0.36); beak.rotation.x = Math.PI / 2;
  put(head, ball, 'band', 0, -0.05, 0.43, 0.15, 0.15, 0.06, 'noOutline');
  for (const s of [-1, 1]) eye(head, s * 0.14, 0.05, 0.1, 0.055, 'eyeWhite', 'pupil', s * 0.9);
  g.userData = {
    critter: spec.id, body, head, neck, wings,
    tick(t, hop = 0) {
      body.position.y = Math.sin(t * 1.8) * 0.015;
      neck.rotation.x = Math.sin(t * 0.7) * 0.08;
      head.rotation.y = Math.sin(t * 0.5) * 0.4;
      wings[0].rotation.z = -hop * 0.7 - 0.03; wings[1].rotation.z = hop * 0.7 + 0.03;
    },
  };
  return g;
}
