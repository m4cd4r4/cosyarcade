// kart3d: the chase camera. Pure sums, no DOM and no three.js (the pattern of Sky Hop 3D's camera, copied, not
// imported): the game copies pos and look onto the real camera, and tests/kart3d-sim.test.mjs runs it in Node.
// It sits behind and above the kart and swings round after it; it rises and falls with the ramp more slowly than the
// kart does, and jumps straight to its resting place on a start or when the kart is set back on the road.
// K3c: two views, far (the default, so the kart does not fill the screen) and near (K1a's distance). In both it looks at a point
// ahead of the kart, so the kart sits between the centre and the bottom of the screen (CAM.band), never dead centre.
// A switch of view eases across in about half a second.
// The third view, onboard, is at the driver's eyes and fixed to the kart (onboardEye), so
// a switch to or from it is a straight cut. The chase camera keeps following behind it: pos and look are always the
// chase's, and the finish starts from there.

export const CAM = {
  swing: 5,                        // how keenly it gets back behind the kart (1/s)
  ease: 8, lift: 4,                // position smoothing across and up (1/s)
  fov: 60,                         // degrees, upright (the game's camera uses the same)
  blend: 6,                        // how fast a switch of view eases across (1/s)
  mid: 0.8,                        // the kart's middle, this far over its road point: what CAM.band measures
  band: [0.65, 0.72],              // where the kart's middle sits on screen, as a share of the height from the top
  roofGap: 0.9, minUp: 1.2,        // L2: under a road deck the camera stays this far below it, never under kart.y + minUp
};

// Each view: behind (dist) and above (height) the kart; it looks `ahead` metres in front of the kart along the
// camera's line, `look` metres over the road. Solved so the kart's middle sits about 68% of the way down at rest.
export const VIEWS = {
  far: { dist: 14, height: 7, ahead: 12.8, look: 1.2 },
  near: { dist: 9, height: 4.5, ahead: 7.7, look: 1.2 },
};
export const VIEW_ORDER = ['far', 'near', 'onboard'];
export const DEFAULT_VIEW = 'far';

// Onboard: the eyes this far over the kart's middle and this far back from it (m), so its nose, front wheels and the paws
// on the wheel are in the picture; tipped down this much (rad), turned into a slide by this share of the kart's own slip.
export const ONBOARD = { up: 2.7, fwd: -1.15, down: 0.2, slip: 0.5 };
// kart: where it is drawn, { x, y, z, heading, pitch, slip } (pitch + is nose down, as the model's). Returns { pos, look }.
export function onboardEye(kart, E = ONBOARD) {
  const c = Math.cos(kart.pitch), s = Math.sin(kart.pitch), sit = kart.heading + kart.slip, to = kart.heading + kart.slip * E.slip;
  const f = E.up * s + E.fwd * c, tip = kart.pitch + E.down, L = 10; // the seat, tipped with the kart; then 10 m along the gaze
  const pos = { x: kart.x + Math.sin(sit) * f, y: kart.y + E.up * c - E.fwd * s, z: kart.z + Math.cos(sit) * f };
  return { pos, look: { x: pos.x + Math.sin(to) * Math.cos(tip) * L, y: pos.y - Math.sin(tip) * L, z: pos.z + Math.cos(to) * Math.cos(tip) * L } };
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mixOf = (a, b, t) => a + (b - a) * t;

export class ChaseCam {
  constructor(C = CAM, view = DEFAULT_VIEW) {
    this.C = C; this.yaw = 0; this.pos = { x: 0, y: 0, z: 0 }; this.look = { x: 0, y: 0, z: 0 };
    this.view = view; this.t = view === 'far' ? 0 : 1; // 0 is far, 1 is near (and behind onboard); eases to the view picked
  }

  // The next view in VIEW_ORDER (or the one named). The camera eases across on its next updates; out of onboard it cuts.
  setView(name = VIEW_ORDER[(VIEW_ORDER.indexOf(this.view) + 1) % VIEW_ORDER.length]) {
    if (!VIEW_ORDER.includes(name)) return this.view;
    if (this.view === 'onboard') { this.t = name === 'far' ? 0 : 1; this.off = null; }
    return (this.view = name);
  }

  // The numbers in use now, between the two views while a switch eases across.
  get shape() {
    const t = this.t, F = VIEWS.far, N = VIEWS.near;
    return { dist: mixOf(F.dist, N.dist, t), height: mixOf(F.height, N.height, t), ahead: mixOf(F.ahead, N.ahead, t), look: mixOf(F.look, N.look, t) };
  }

  // kart: { x, y, z, heading, speed }. snap: straight to the resting place (and the view picked).
  // roof(x, z, y): L2, optional, the lowest road underside over (x, z) above y, or null (graph.js roofOver). At the
  // camera's point and halfway to the kart, a camera over roof - roofGap comes down to it, never under kart.y + minUp
  // (Block Kart's graph camera, the roof half, copied). With no roof the camera is as before. A road the camera is already
  // above is no roof: a kart that leaves a lip at Zoom speed drops under the road it left while the camera is still over it.
  update(dt, kart, snap = false, roof = null) {
    const C = this.C, want0 = this.view === 'far' ? 0 : 1;
    this.t = snap ? want0 : this.t + (want0 - this.t) * (1 - Math.exp(-C.blend * dt));
    if (Math.abs(this.t - want0) < 1e-4) this.t = want0;
    const V = this.shape;
    // a reversing kart is followed nose first, as a driver looks back over the shoulder only in a real car
    this.yaw = snap ? kart.heading : wrap(this.yaw + wrap(kart.heading - this.yaw) * (1 - Math.exp(-C.swing * dt)));
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    // K3c: across, it eases its place relative to the kart (not on the ground), so it never falls back with speed and
    // the kart stays in CAM.band at any speed; up and down it eases on the ground, so it rides the ramp more slowly
    const want = { x: -sy * V.dist, z: -cy * V.dist }, was = snap ? -Infinity : this.pos.y;
    const k = snap ? 1 : 1 - Math.exp(-C.ease * dt), ky = snap ? 1 : 1 - Math.exp(-C.lift * dt);
    this.off = snap || !this.off ? want : { x: this.off.x + (want.x - this.off.x) * k, z: this.off.z + (want.z - this.off.z) * k };
    this.pos = { x: kart.x + this.off.x, y: this.pos.y + (kart.y + V.height - this.pos.y) * ky, z: kart.z + this.off.z };
    if (roof) for (const [x, z] of [[this.pos.x, this.pos.z], [(this.pos.x + kart.x) / 2, (this.pos.z + kart.z) / 2]]) {
      const c = roof(x, z, kart.y);
      if (c !== null && was <= c && this.pos.y > c - C.roofGap) this.pos.y = Math.max(kart.y + C.minUp, c - C.roofGap);
    }
    this.look = { x: kart.x + sy * V.ahead, y: kart.y + V.look, z: kart.z + cy * V.ahead };
    return this;
  }
}

// The camera's own axes (three.js lookAt with +y up): forward f, right r, up u.
function axes(cam) {
  let f = { x: cam.look.x - cam.pos.x, y: cam.look.y - cam.pos.y, z: cam.look.z - cam.pos.z };
  const lf = Math.hypot(f.x, f.y, f.z);
  if (lf < 1e-6) return null;
  f = { x: f.x / lf, y: f.y / lf, z: f.z / lf };
  let r = { x: -f.z, y: 0, z: f.x }; // f x up
  const lr = Math.hypot(r.x, r.z) || 1;
  r = { x: r.x / lr, y: 0, z: r.z / lr };
  const u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x };
  return { f, r, u };
}

// Where point p falls on the screen, top to bottom: 0 the top edge, 0.5 the centre, 1 the bottom edge (the upright
// field of view, so the screen's shape does not change it). Infinity behind the camera.
export function screenY(cam, p, C = CAM) {
  const a = axes(cam);
  if (!a) return Infinity;
  const q = { x: p.x - cam.pos.x, y: p.y - cam.pos.y, z: p.z - cam.pos.z };
  const depth = q.x * a.f.x + q.y * a.f.y + q.z * a.f.z;
  if (depth <= 1e-6) return Infinity;
  const up = q.x * a.u.x + q.y * a.u.y + q.z * a.u.z;
  return 0.5 - (0.5 * up) / depth / Math.tan(((C.fov / 2) * Math.PI) / 180);
}

// The kart's middle (CAM.mid over its road point) on the screen, top to bottom.
export const kartY = (cam, kart, C = CAM) => screenY(cam, { x: kart.x, y: kart.y + C.mid, z: kart.z }, C);

// Is point p inside the camera's view (a cone of the upright field of view, a little wide for the screen's sides)?
export function inView(cam, p, C = CAM) {
  const f = { x: cam.look.x - cam.pos.x, y: cam.look.y - cam.pos.y, z: cam.look.z - cam.pos.z };
  const q = { x: p.x - cam.pos.x, y: p.y - cam.pos.y, z: p.z - cam.pos.z };
  const lf = Math.hypot(f.x, f.y, f.z), lq = Math.hypot(q.x, q.y, q.z);
  if (lq < 1e-6 || lf < 1e-6) return false;
  const cos = (f.x * q.x + f.y * q.y + f.z * q.z) / (lf * lq);
  return cos > Math.cos(((C.fov / 2) * Math.PI) / 180);
}
