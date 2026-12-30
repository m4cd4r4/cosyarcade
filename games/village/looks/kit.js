// What an island's look is made of, sent from the worker that makes it (maker.js) to the game: shapes as bare numbers, paintings
// as bitmaps, lists as they are. pack() is the worker's side, unpack() the game's. No page and no scene in here.
import * as THREE from '../../../vendor/three.module.js';

const isCanvas = (v) => typeof OffscreenCanvas !== 'undefined' && v instanceof OffscreenCanvas;
async function wrap(v, move) {
  if (v && v.isBufferGeometry) {
    const at = {}; for (const [n, a] of Object.entries(v.attributes)) { const array = a.array.slice(); move.push(array.buffer); at[n] = [array, a.itemSize, a.normalized]; }
    const index = v.index ? v.index.array.slice() : null; if (index) move.push(index.buffer);
    return { shape: at, index };
  }
  // turned over here: a bitmap cannot be turned on its way to the graphics card, as a canvas is
  if (isCanvas(v)) { const b = await createImageBitmap(v, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); move.push(b); return { art: b }; }
  return { plain: v };
}
export async function pack(entries, move) {
  const out = []; for (const [k, v] of entries) out.push([k, await wrap(v, move)]); return out;
}
function unwrap(p) {
  if (p.art) return p.art;
  if (!p.shape) return p.plain;
  const g = new THREE.BufferGeometry(); for (const [n, [array, size, norm]] of Object.entries(p.shape)) g.setAttribute(n, new THREE.BufferAttribute(array, size, norm));
  if (p.index) g.setIndex(new THREE.BufferAttribute(p.index, 1));
  return g;
}
export const unpack = (list) => new Map(list.map(([k, p]) => [k, unwrap(p)]));
// keep(key, make): what is already made is taken, anything else is made on the spot
export const keeper = (have) => (key, make) => { if (have && have.has(key)) return have.get(key); return make(); };
