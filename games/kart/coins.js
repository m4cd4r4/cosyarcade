// Block Kart - the coin look (round 2: a plain flat coin did not read as treasure). Art is code.
// A thick toon-gold coin with a raised rim, a stamped star on both faces in a darker gold and a white highlight
// on the rim, merged into one vertex-coloured geometry and drawn instanced (one draw call for every coin), plus a
// faint glow disc on the ground under each coin (one more draw call). Both tracks types use it.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

export const COIN_VIS = {
  radius: 0.95, thick: 0.34,
  gold: '#ffc400', rim: '#ffdd55', star: '#e39a00', shine: '#ffffff', emissive: '#6a4400',
  glowRadius: 1.7, glowColour: '#ffd21f', glowOpacity: 0.55, glowY: 0.05,
  spin: 3, bob: 0.18, bobSpeed: 3,
};

let SHARED = null;
function paint(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
  const c = new THREE.Color(hex), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function shared() {
  if (SHARED) return SHARED;
  const V = COIN_VIS, R = V.radius, H = V.thick;
  const parts = [];
  parts.push(paint(new THREE.CylinderGeometry(R * 0.86, R * 0.86, H, 28).rotateX(Math.PI / 2), V.gold));       // the face
  parts.push(paint(new THREE.TorusGeometry(R * 0.88, H * 0.42, 8, 28).scale(1, 1, 1.25), V.rim));            // the raised rim
  // the stamped star, both faces
  const star = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? R * 0.26 : R * 0.6; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (k) star.lineTo(x, y); else star.moveTo(x, y); }
  star.closePath();
  for (const sg of [-1, 1]) {
    const s = new THREE.ExtrudeGeometry(star, { depth: 0.07, bevelEnabled: false });
    if (sg < 0) s.rotateY(Math.PI);
    s.translate(0, 0, sg * (H / 2 - 0.01));
    parts.push(paint(s, V.star));
  }
  // a white highlight along the upper-left of the rim, both faces
  for (const sg of [-1, 1]) {
    const arc = new THREE.TorusGeometry(R * 0.9, 0.06, 5, 12, Math.PI * 0.55).rotateZ(Math.PI * 0.55);
    arc.translate(0, 0, sg * H * 0.5);
    parts.push(paint(arc, V.shine));
  }
  const coinGeo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  const coinMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: V.emissive });
  // the ground glow: a soft round gradient drawn on a canvas
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let tex = null;
  if (cv) {
    cv.width = cv.height = 64;
    const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    tex = new THREE.CanvasTexture(cv);
  }
  const glowGeo = new THREE.CircleGeometry(V.glowRadius, 20).rotateX(-Math.PI / 2);
  const glowMat = new THREE.MeshBasicMaterial({ color: V.glowColour, map: tex, transparent: true, opacity: V.glowOpacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: true });
  for (const o of [coinGeo, coinMat, glowGeo, glowMat]) o.userData.shared = true;
  SHARED = { coinGeo, coinMat, glowGeo, glowMat };
  return SHARED;
}

// One instanced coin mesh and one instanced glow mesh for n coins. The geometry and materials are made once per page.
export function buildCoinMeshes(n) {
  const S = shared();
  const coinMesh = new THREE.InstancedMesh(S.coinGeo, S.coinMat, Math.max(1, n));
  coinMesh.frustumCulled = false; coinMesh.castShadow = true;
  const glowMesh = new THREE.InstancedMesh(S.glowGeo, S.glowMat, Math.max(1, n));
  glowMesh.frustumCulled = false; glowMesh.renderOrder = 2; glowMesh.userData.noToon = true;
  return { coinMesh, glowMesh };
}
