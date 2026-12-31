// What the wooden homepage and the wooden Games page share (plan docs/home/PROJECT-PLAN.md): the lights and the view, the
// plank sky with its clouds, and a picture's carved frame with the box behind it.
import { THREE, P, THICK, TAU, put, group, piece, paint, bake, colourPicture, carved, cloudy, withHole } from './home-wood-stuff.js';
import { studs } from './home-wood-page.js';
import { FULL } from './home-wood-quality.js';

const FOV = 22;
export const MAT = [P.red, P.yellow, P.teal, P.navy, '#7d5ba6']; // each picture's back board
export const QUIET = { x: 0, y: 0, on: false, moved: -99, down: false }; // no pointer
export const CHEER = 2.6; // how long the cats cheer after a press

// The renderer, its lights and the view, which leans a little with the pointer, so the boxes show their depth
export function stage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 200), world = group(scene);
  let look = FULL; const suns = [];
  renderer.info.autoReset = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; scene.background = new THREE.Color(P.sky);
  const light = (sc) => {
    const sun = new THREE.DirectionalLight('#fff6e6', 1.75), sh = sun.shadow; sun.position.set(-5, 8, 12); sun.castShadow = true;
    suns.push(sun); sh.mapSize.set(look.shadows, look.shadows); sh.radius = 5; sh.normalBias = 0.03; sh.bias = -0.0004; Object.assign(sh.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 50 });
    sc.add(new THREE.HemisphereLight('#ffffff', '#efe6da', 2.1), sun, sun.target);
  };
  light(scene); let over = null; // over: a second scene drawn into the same picture, see apart()
  const lean = new THREE.Vector2(), v = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); let L = null, dist = 26;
  const fit = (next) => {
    L = next; dist = L.hh / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, look.dpr)); renderer.setSize(L.W, L.H, false); camera.aspect = L.W / L.H; camera.updateProjectionMatrix();
  };
  return {
    renderer, scene, world, camera, fit, draw() {
      renderer.info.reset(); renderer.render(scene, camera); if (!over) return;
      renderer.autoClear = false; renderer.render(over, camera); renderer.autoClear = true;
    },
    // a group with a sun of its own: what hangs in it throws no shadow on the rest. It is still hidden by what stands before it.
    apart() { if (!over) light(over = new THREE.Scene()); return group(over); },
    // draw at another level of home-wood-quality.js, once every sun is up
    quality(next) {
      look = next; const n = look.shadows; renderer.shadowMap.enabled = n > 0;
      for (const sun of suns) { const sh = sun.shadow; sun.castShadow = n > 0; if (n && sh.mapSize.x !== n) { sh.mapSize.set(n, n); if (sh.map) { sh.map.dispose(); sh.map = null; } } }
      if (L) fit(L);
    },
    step(dt, t, ptr) {
      const near = ptr.on && t - ptr.moved < 5, lx = near ? ptr.x : Math.sin(t * 0.27) * 0.45, ly = near ? ptr.y : Math.sin(t * 0.21 + 1) * 0.3;
      lean.x += (lx - lean.x) * Math.min(1, dt * 2.5); lean.y += (ly - lean.y) * Math.min(1, dt * 2.5);
      camera.position.set(lean.x * 1.15, lean.y * 0.6, dist); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    },
    onPlane: (ptr, z, out) => { ray.setFromCamera(v.set(ptr.x, ptr.y, 0), camera); plane.constant = -z; return ray.ray.intersectPlane(plane, out) || out; }, // the pointer, on the plane at z
    px: (x, y) => { v.set(x, y, 0).project(camera); return [((v.x + 1) / 2) * L.W, ((1 - v.y) / 2) * L.H]; },
  };
}

// The sky: planks in two blues with small dots, and four clouds. white: planks in two greys, for a sky whose material
// is given its colour. Gives { sky, clouds(t) }.
export function woodSky(world, white = false) {
  const boards = colourPicture(256, 256, (c) => {
    c.fillStyle = white ? '#e6e6e6' : P.sky; c.fillRect(0, 0, 256, 256); c.fillStyle = white ? '#dcdcdc' : P.sky2; c.fillRect(128, 0, 128, 256); c.fillStyle = 'rgba(40,90,130,.22)'; c.fillRect(0, 0, 3, 256); c.fillRect(128, 0, 3, 256);
    c.fillStyle = 'rgba(255,255,255,.42)'; for (const [x, y] of [[64, 64], [192, 192]]) { c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); }
  });
  boards.repeat.set(26, 16); const sky = put(world, new THREE.PlaneGeometry(56, 34), paint('#ffffff', { id: 'sky' }), 0, 0, -4.2); sky.material.map = boards; sky.castShadow = false;
  const all = [[-9.5, 3.9, 1.5, -3.7], [-2.6, 4.75, 1.0, -3.8], [3.0, 4.3, 0.85, -3.6], [9.8, 4.4, 1.6, -3.7]].map(([x, y, s, z]) => { const g = group(world, x, y, z); piece(g, cloudy(s), '#ffffff'); return { g, x }; });
  return { sky, clouds: (t) => all.forEach((c, i) => { c.g.position.x = c.x + Math.sin(t * 0.09 + i * 1.7) * 0.7; }) };
}

// a picture's frame: carved cream on a coloured back board, with a box behind it for its scene
export function pictureBox(world, sc, i) {
  const g = group(world), box = group(g), cut = (w, h, n, o) => carved(w, h, i * 7 + n, o);
  piece(box, withHole(cut(4.42, 3.78, 2), cut(3.72, 3.08, 3, { inward: -1 })), P.white, 0, 0, 0, 1.1); piece(box, withHole(cut(4.62, 3.98, 4), carved(3.95, 3.3, 1, { wave: 0 })), MAT[i], 0, 0, -THICK - 0.03); studs(box, 4.06, 3.42, THICK * 1.1);
  const wall = paint(sc.back, { id: 'in' }), side = paint(sc.back, { id: 'side' }); wall.emissive.set(sc.back); wall.emissiveIntensity = 0.2;
  put(box, new THREE.BoxGeometry(4.2, 3.5, 0.06), wall, 0, 0, -1.15).receiveShadow = false;
  for (const [w, h, x, y] of [[4.2, 0.06, 0, 1.73], [4.2, 0.06, 0, -1.73], [0.06, 3.5, -2.1, 0], [0.06, 3.5, 2.1, 0]]) { const q = put(box, new THREE.BoxGeometry(w, h, 1.0), side, x, y, -0.62); q.castShadow = x > 0 || y < 0; q.receiveShadow = false; }
  bake(box); g.add(sc.g); return { g, sc };
}
