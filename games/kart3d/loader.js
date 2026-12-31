// kart3d model and texture loader. Unlike shared/models.js (which turns every material flat for Block Kart and Pebble
// Isle), this keeps the glossy MeshStandardMaterial each file was made with. It REJECTS with the file's name on any
// failure and never resolves null: a check that quietly drew fewer blocks would report good numbers
// (docs/kart3d/PROJECT-PLAN.md, K0's page in detail).
import * as THREE from '../../vendor/three.module.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';

export const ASSETS = '../../assets/third_party/';
const gltf = new GLTFLoader();
const tex = new THREE.TextureLoader();
const url = (file) => new URL(ASSETS + file, import.meta.url).href;

// ?check=1&test=1&missing=1 asks for a file that is not there, so tests/kart3d.mjs can see the check refuse to start.
// The check's own fault seam: without ?check=1 it is off, so the game (which loads the ball for Bonk) never trips it.
const Q = new URLSearchParams(location.search);
const MISSING = Q.has('check') && Q.has('test') && Q.has('missing');

export class LoadError extends Error {
  constructor(file, cause) { super(`Could not load ${file}`); this.file = file; this.cause = cause; }
}

// One model: resolves with its scene (a Group), rejects with a LoadError naming the file.
export function loadModel(file) {
  const f = MISSING && /ball_red/.test(file) ? file.replace('ball_red', 'ball_missing') : file;
  return new Promise((ok, no) => {
    gltf.load(url(f), (g) => (g && g.scene ? ok(g.scene) : no(new LoadError(f))), undefined, (err) => no(new LoadError(f, err)));
  });
}

// A colour texture (sRGB), repeating. Rejects with a LoadError naming the file.
export function loadTexture(file, { repeat = true } = {}) {
  return new Promise((ok, no) => {
    tex.load(url(file), (t) => {
      if (!t || !t.image || !t.image.width) { no(new LoadError(file)); return; }
      t.colorSpace = THREE.SRGBColorSpace;
      if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
      t.anisotropy = 4;
      ok(t);
    }, undefined, (err) => no(new LoadError(file, err)));
  });
}

// Several models at once: { name: file } in, { name: scene } out. One failure rejects the lot.
export async function loadModels(map) {
  const names = Object.keys(map);
  const scenes = await Promise.all(names.map((n) => loadModel(map[n])));
  return Object.fromEntries(names.map((n, i) => [n, scenes[i]]));
}

// The flat twin of a glossy material: same colour map and colour, no shine (row 1, the flat control).
const flatCache = new Map();
export function flatTwin(m) {
  let f = flatCache.get(m.uuid);
  if (!f) {
    f = new THREE.MeshLambertMaterial({ map: m.map || null, color: m.color ? m.color.clone() : 0xffffff, transparent: m.transparent, opacity: m.opacity, side: m.side });
    flatCache.set(m.uuid, f);
  }
  return f;
}
