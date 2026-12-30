// Pictures for cards, pickers and bubbles: a photo of a real model, taken once with the game's own renderer and
// kept. They look the same on every machine, which emoji do not.
//   setUpPhotos(renderer, scene, things)   once, after the room is lit; things: the clay models of things.js, in a game with looks
//   photo(key)   an <img> of one of them, as text for innerHTML      photoOf(key, make)   of any model; make() gives { model, yaw, pitch }
import * as THREE from '../../../vendor/three.module.js';

const PX = 176, VIEW = { yaw: 0.35, pitch: 0.28 };       // the side of a photo in pixels; where the camera stands unless the thing says otherwise
let r = null, set = null, things = {};
const kept = new Map();
export function setUpPhotos(renderer, scene, models = {}) {
  r = renderer; things = models;
  const s = new THREE.Scene(), key = new THREE.DirectionalLight('#ffe6c4', 2.7), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  s.environment = scene.environment; key.position.set(-3, 5, 5); s.add(key, new THREE.HemisphereLight('#ffffff', '#c98f7a', 0.45));
  const to = new THREE.WebGLRenderTarget(PX, PX, { samples: 4, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8' });
  to.isXRRenderTarget = true;                            // so three gives it the screen's tone and colour, not raw light; RGBA8, or its smoothed copy has another format and stays blank
  set = { s, cam, to };
}
function frame(model, cam) { // the camera takes in the whole model and no more
  const box = new THREE.Box3(), v = new THREE.Vector3();
  model.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse)); });
  const x = (box.min.x + box.max.x) / 2, y = (box.min.y + box.max.y) / 2, h = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * 0.52;
  Object.assign(cam, { left: x - h, right: x + h, top: y + h, bottom: y - h }); cam.updateProjectionMatrix();
}
function take(make) {
  const { model, yaw = VIEW.yaw, pitch = VIEW.pitch } = make(), { s, cam, to } = set;
  s.add(model); model.updateMatrixWorld(true);
  cam.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(20); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); frame(model, cam);
  const was = r.getRenderTarget(), clear = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), data = new Uint8Array(PX * PX * 4);
  r.setRenderTarget(to); r.setClearColor(0x000000, 0); r.clear(); r.render(s, cam); r.readRenderTargetPixels(to, 0, 0, PX, PX, data);
  r.setRenderTarget(was); r.setClearColor(clear, alpha);
  s.remove(model); model.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  const c = document.createElement('canvas'); c.width = c.height = PX;
  const g = c.getContext('2d'), im = g.createImageData(PX, PX);
  for (let j = 0; j < PX; j++) for (let i = 0; i < PX; i++) { // it comes upside down, its soft edge mixed with black
    const a = ((PX - 1 - j) * PX + i) * 4, b = (j * PX + i) * 4, k = data[a + 3] ? 255 / data[a + 3] : 0;
    for (let n = 0; n < 3; n++) im.data[b + n] = data[a + n] * k;
    im.data[b + 3] = data[a + 3];
  }
  g.putImageData(im, 0, 0); return c.toDataURL();
}
export const photo = (key) => photoOf(key, things[key]);
export function photoOf(key, make) {
  if (!kept.has(key)) kept.set(key, take(make));
  return `<img class="photo" alt="" draggable="false" src="${kept.get(key)}">`;
}
