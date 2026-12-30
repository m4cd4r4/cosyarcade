// What every small thing drawn elsewhere (fruit, crops, the cat, the boat, furniture) wears on an island with a look: the island's
// own material. The cat and the tools live on from island to island, so changing the skin changes what they already wear.
//   skin: { grain, scale, bump, tone, glow, fuzz, rough, env, rimEnv, soft, fur, water }   soft: square boxes and rods are rounded
//   by hand first; fur: the cats grow real hair there (shared/fur.js); water: the cats and the horse are painted (shared/watercolour.js)
import * as THREE from '../../../vendor/three.module.js';
import { stuff, lumpy, turned } from '../../../shared/looks/stuff.js';
import { clamp } from '../../../shared/looks/maths.js';
import { FUR, furOn, furOff } from '../../../shared/fur.js';
import { waterOn, waterOff } from '../../../shared/watercolour.js';

const near = (v, lim) => clamp(v, -lim, lim);
export function puffBox({ width: w, height: h, depth: d }) {
  const n = (v) => clamp(Math.ceil(v / 0.3), 2, 9), r = Math.min(0.17, Math.min(w, h, d) * 0.42), g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(near(v.x, w / 2 - r), near(v.y, h / 2 - r), near(v.z, d / 2 - r)); v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  const thin = Math.min(w, h, d); return lumpy(g, thin < 0.2 ? 0 : Math.min(0.05, thin * 0.16), 2.2, w * 3 + h);   // a sign's plank stays flat: its word is painted just in front
}
function puffRod({ radiusTop: a, radiusBottom: b, height: h, radialSegments }) {
  const q = Math.min(h * 0.4, Math.max(a, b) * 0.3), y = h / 2, side = [[0.001, -y], [Math.max(0.002, b - q), -y], [b, -y + q], [(a + b) / 2, 0], [a, y - q], [Math.max(0.002, a - q), y], [0.001, y]];
  if (h < Math.min(a, b) * 0.4) return turned(side, 28);   // a sign's board: a picture lies on it, so it stays flat
  return lumpy(turned(side, clamp(radialSegments, 8, 16)), Math.min(0.04, Math.min(a, b) * 0.2), 2, h);
}
// Where a shape was put after it was made: a rod drawn from its foot is a rod moved up by half its length, and the new round shape
// must go there too. The move is found by setting the shape beside a fresh one of the same size: four corners not in a plane
// give it whole (moved, turned or stretched). null: not the same shape any more, so it is left as it is.
export function bakedMove(g) {
  const fresh = g.type === 'BoxGeometry' ? new THREE.BoxGeometry(...Object.values(g.parameters)) : new THREE.CylinderGeometry(...Object.values(g.parameters));
  const a = fresh.attributes.position, b = g.attributes.position; if (a.count !== b.count) return null;
  const at = (p, i) => new THREE.Vector3().fromBufferAttribute(p, i), frame = (p, i) => new THREE.Matrix4().makeBasis(...i.slice(1).map((j) => at(p, j).sub(at(p, i[0])))).setPosition(at(p, i[0]));
  let best = null, most = 0;
  for (let i = 1; i < a.count; i += 1) for (const [j, k] of [[a.count >> 1, a.count - 1], [a.count >> 2, a.count >> 1], [(a.count * 3) >> 2, a.count >> 2]]) { const v = Math.abs(frame(a, [0, i, j, k]).determinant()); if (v > most) { most = v; best = [0, i, j, k]; } }
  if (!best) return null;
  const m = frame(b, best).multiply(frame(a, best).invert()), e = 1e-3;
  for (let i = 0; i < a.count; i++) if (at(a, i).applyMatrix4(m).distanceTo(at(b, i)) > e) return null;
  return m;
}
function soften(o) {
  const g = o.geometry, P = g.parameters; if (o.isInstancedMesh || Array.isArray(o.material) || o.material.map || o.material.vertexColors) return;
  const move = g.type === 'BoxGeometry' || g.type === 'CylinderGeometry' ? bakedMove(g) : null; if (!move) return;
  if (g.type === 'BoxGeometry') o.geometry = puffBox(P).applyMatrix4(move);
  else if (g.type === 'CylinderGeometry' && !P.openEnded && P.thetaLength > 6.2 && P.radiusTop > 0.01 && P.radiusBottom > 0.01) o.geometry = puffRod(P).applyMatrix4(move);
}

let skin = null;
const worn = new Map(), lit = (m) => m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial;
function put(m) { // the skin on a material that is already worn
  const u = m.userData.u; u.uGrain.value = skin.grain; u.uG.value.set(skin.scale, skin.bump, skin.tone, m.userData.rim ? skin.fuzz : 0); u.uL.value.set(skin.glow, 0);
  m.roughness = skin.rough; m.envMapIntensity = m.userData.rim ? skin.rimEnv : skin.env;
}
const cats = new Set(); let skins = FUR.shells;           // the cats and the horse
function coat(cat) { if (skin.water) waterOn(THREE, cat); else waterOff(cat); if (!cat.userData.hair) return; if (skin.fur) furOn(THREE, cat).thin(skins); else furOff(cat); }
export function thinFur() { skins = FUR.few; for (const c of cats) if (c.userData.fur) c.userData.fur.thin(skins); }   // a slow machine
export function setSkin(s) { skin = s; for (const m of worn.values()) if (!m.userData.own) put(m); for (const c of cats) if (c.parent) coat(c); else cats.delete(c); }
function wear(src, rim) {
  const key = src.uuid + rim; if (worn.has(key)) return worn.get(key);
  const m = stuff({ color: src.color ? src.color.clone() : 0xffffff, map: src.map || null, side: src.side, transparent: !!src.transparent, opacity: src.opacity ?? 1, vertexColors: !!src.vertexColors, emissive: src.emissive ? src.emissive.clone() : 0x000000, fog: src.fog !== false }, { grain: skin.grain });
  m.name = src.name; m.userData.dressed = true; m.userData.rim = rim; put(m); m.addEventListener('dispose', () => worn.delete(key)); worn.set(key, m);
  return m;
}
export function dress(root, { rim = false } = {}) {
  root.traverse((o) => { if (!o.isMesh || o.userData.noToon) return; const swap = (m) => (lit(m) && !m.userData.dressed ? wear(m, rim) : m), first = !Array.isArray(o.material) && lit(o.material) && !o.material.userData.dressed; if (first && skin.soft) soften(o); o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material); });
  if (root.userData.hair || root.userData.wash) { cats.add(root); coat(root); }
  return root;
}
