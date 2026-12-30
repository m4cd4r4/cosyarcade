// The wooden homepage's school page (index.html): it hangs blank above Start, wobbles, cracks and tears open on a
// sunburst, its torn flaps folding back out of the hole the cats come through. And the scraps that fly when it tears,
// and again on Start. Times: home-wood-plan.js T.
import { THREE, P, THICK, TAU, Spring, clamp, lerp, ease, span, hash, put, group, piece, paint, glow, bake, join, colourPicture, turned, disc, carved, withHole } from './home-wood-stuff.js';
import { T, PAGE } from './home-wood-plan.js';

export const HOLE = [2.2, 1.68];                 // the hole's half width and half height
export const PAGE_Z = 0.35;                      // the page's place in depth; the cats' is counted from it
const N = 10, TH = THICK * 0.7;                  // how many flaps, how thick the page is
const BEND = { far: 2.6, sharp: 0.12 };          // a flap folds this far round (radians), this close to its root

// four wooden pegs, one near each corner of w x h
const STUD = turned([[0.08, 0], [0.075, 0.02], [0.05, 0.045], [0, 0.05]], 16).rotateX(Math.PI / 2);
export const studs = (g, w, h, z) => { for (const x of [-1, 1]) for (const y of [-1, 1]) put(g, STUD, P.beech, (x * w) / 2, (y * h) / 2, z); };

const lined = () => colourPicture(1024, 768, (c, w, h) => { // ruled paper with a child's crayon in its corners
  c.fillStyle = P.white; c.fillRect(0, 0, w, h); c.fillStyle = '#b9d3ea'; for (let y = 40; y < h; y += 50) c.fillRect(0, y, w, 4); c.fillStyle = '#f3a6bd'; c.fillRect(178, 0, 4, h);
  const pen = (hex, n, at) => { c.strokeStyle = hex; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(...at((i / n) * TAU)); c.closePath(); c.stroke(); };
  const star = (x, y, r, hex) => pen(hex, 5, (a) => [x + Math.cos(a * 2 - Math.PI / 2) * r, y + Math.sin(a * 2 - Math.PI / 2) * r]);
  const heart = (x, y, r, hex) => pen(hex, 30, (a) => [x + Math.sin(a) ** 3 * r, y - (0.82 * Math.cos(a) - 0.3 * Math.cos(2 * a) - 0.12 * Math.cos(3 * a)) * r]);
  star(232, 172, 28, P.yellow); heart(790, 176, 25, P.red); heart(240, 596, 22, P.navy); star(792, 590, 27, P.teal);
});

const UNDER = [5, 6, 8];                         // the flaps the cats' front legs hang over: pressed flat to the page, and short

// One flap: the piece from the page's middle to two points of the hole's rim, A and B. bend(o): 0 flat in the page,
// 1 folded back. It is a strip of rows from A-B to the middle, front and back, each row turned a little on the last.
function flap(parent, mats, A, B, seed) {
  const nr = 12, nc = 4, W = nc + 1, K = W * (nr + 1); // rows, columns; K: points on one face
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], n = [-e[1], e[0]], deep = Math.abs(A[0] * n[0] + A[1] * n[1]);
  const pos = new Float32Array(K * 6), uv = new Float32Array(K * 4), across = [], front = [], back = [];
  for (let j = 0; j <= nr; j++) for (let i = 0; i <= nc; i++) {
    const u = 1 - (j / nr) * 0.995, x = lerp(A[0], B[0], i / nc) * u, y = lerp(A[1], B[1], i / nc) * u, k = j * W + i;
    across.push((x - A[0]) * e[0] + (y - A[1]) * e[1]); for (const q of [k, k + K]) uv.set([x, y], q * 2);
    if (j < nr && i < nc) { front.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); back.push(K + k, K + k + W, K + k + 1, K + k + 1, K + k + W, K + k + W + 1); }
  }
  for (let j = 0; j < nr; j++) { const a = j * W, b = a + W, c = a + nc, d = c + W; back.push(a, b, K + a, b, K + b, K + a, c, K + c, d, d, K + c, K + d); } // its two long edges
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex([...front, ...back]); g.addGroup(0, front.length, 0); g.addGroup(front.length, back.length, 1);
  const mesh = new THREE.Mesh(g, mats); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  const wild = UNDER.includes(seed) ? 1.13 : 0.88 + hash(seed, 6) * 0.24, short = UNDER.includes(seed) ? 0.52 : 0.56 + hash(seed, 7) * 0.12;
  const bend = (o) => {
    const dl = (deep * lerp(1, short, clamp(o))) / nr; let into = 0, z = 0;
    for (let j = 0; j <= nr; j++) {
      const th = o * wild * BEND.far * (1 - Math.exp(-((j + 0.5) * dl) / BEND.sharp)), nx = -Math.sin(th), nz = Math.cos(th);
      for (let i = 0; i <= nc; i++) for (const [q, t] of [[j * W + i, 0], [j * W + i + K, -TH]]) { const a = across[j * W + i], w = into + nx * t; pos[q * 3] = A[0] + e[0] * a + n[0] * w; pos[q * 3 + 1] = A[1] + e[1] * a + n[1] * w; pos[q * 3 + 2] = z + nz * t; }
      into += Math.cos(th) * dl; z += Math.sin(th) * dl;
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    if (o < 0.002) for (let k = 0; k < 2 * K; k++) g.attributes.normal.setXYZ(k, 0, 0, k < K ? 1 : -1); // flat: no seam shows in the blank page
  };
  bend(0); return { mesh, bend, s: new Spring(150, 13), was: 0 };
}

// { g, place([x, y, size]), settle() (torn already, at rest), step(dt, clock, t) }
export function schoolPage(world) {
  const g = group(world), burst = group(g, 0, 0, -0.8), rays = group(burst, 0, 0, 0.02); let size = 1;
  glow(piece(burst, disc(2.12, 2.12, 60), P.sunny, 0, 0, -0.06), 0.28);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, at = (b) => [Math.cos(b) * 2.08, Math.sin(b) * 2.08]; piece(rays, [[0, 0], at(a - 0.115), at(a + 0.115)], P.ray, 0, 0, 0, 0.4); }
  glow(bake(rays).children[0], 0.3);

  const rim = Array.from({ length: N }, (_, i) => { const a = ((i + 0.5 + (hash(i, 8) - 0.5) * 0.36) / N) * TAU, k = 0.95 + hash(i, 9) * 0.14; return [Math.cos(a) * HOLE[0] * k, Math.sin(a) * HOLE[1] * k]; });
  const face = paint('#ffffff', { id: 'page', two: true }), under = paint(P.beech, { id: 'under', two: true }); face.map = lined(); face.map.repeat.set(1 / 8, 1 / 6); face.map.offset.set(0.5, 0.5);
  put(g, new THREE.ExtrudeGeometry(withHole(carved(PAGE.w, PAGE.h, 11), rim), { depth: TH, bevelEnabled: false }), face, 0, 0, -TH);
  piece(g, withHole(carved(PAGE.w + 0.26, PAGE.h + 0.26, 5), disc(2.5, 1.95)), P.red, 0.02, -0.03, -TH - THICK - 0.02);
  studs(g, PAGE.w - 0.34, PAGE.h - 0.34, 0); join(g);
  const flaps = rim.map((a, i) => flap(g, [face, under], a, rim[(i + 1) % N], i));
  const ink = new THREE.MeshBasicMaterial({ color: P.ink, transparent: true, depthTest: false });
  const cracks = rim.map(([x, y]) => { // a jagged sliver from the middle to the rim, grown by its scale
    const c = group(g, 0, 0, 0.012), r = Math.hypot(x, y), pts = [[0, 0.035], [r * 0.3, 0.05], [r * 0.34, 0], [r * 0.66, 0.035], [r, 0], [r * 0.64, -0.03], [r * 0.3, -0.055], [0, -0.035]];
    const q = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([p, s]) => new THREE.Vector2(p, s * 0.5)))), ink); q.renderOrder = 3; c.rotation.z = Math.atan2(y, x); c.add(q); return c;
  });

  return {
    g, flaps: flaps.map((f) => f.mesh),
    place([x, y, k]) { size = k; g.position.set(x, y, PAGE_Z); },
    settle() { flaps.forEach((f) => { f.s.set(1); f.was = 1; f.bend(1); }); },
    step(dt, clock, t) {
      const torn = clock >= T.tear, since = clock - T.tear, wob = ease(span(clock, T.wobble, T.edge)) * (1 - ease(span(clock, T.tear, T.tear + 0.3)));
      g.rotation.z = 0.008 + Math.sin(clock * 38) * 0.02 * wob + Math.sin(t * 0.7) * 0.004; g.scale.setScalar(size * (1 + wob * 0.035 + (torn ? Math.exp(-since * 6) * 0.08 : 0)));
      cracks.forEach((c, i) => { const u = ease(span(clock, T.crack + (i % 3) * 0.08, T.edge + (i % 2) * 0.06)); c.visible = u > 0.01 && !torn; c.scale.set(Math.max(0.01, u), 0.5 + u, 1); });
      const flare = torn ? 1 + Math.exp(-since * 5) * 0.1 : 1; burst.visible = clock > T.crack; burst.scale.set(1.36 * flare, flare, 1); rays.rotation.z = -t * 0.09;
      flaps.forEach((f, i) => {
        f.s.goal = since > (i % 4) * 0.02 ? 1 : ease(span(clock, T.edge - 0.25, T.tear)) * 0.07;
        const o = f.s.step(dt) + (torn ? Math.sin(t * 1.3 + i * 1.9) * 0.012 : 0); if (Math.abs(o - f.was) > 0.0015) { f.was = o; f.bend(Math.max(0, o)); }
      });
    },
  };
}

// The scraps: one draw call. fly(n, [x, y, size], seed) throws n of them out of the page's hole
const M = 70;
export function scrapPile(world) {
  const cut = new THREE.Shape([[-0.16, -0.1], [0.1, -0.15], [0.17, 0.06], [0.02, 0.15], [-0.13, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)));
  const mesh = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(cut, { depth: 0.07, bevelEnabled: false }), paint('#ffffff', { id: 'scrap', two: true }), M);
  const bits = Array.from({ length: M }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, r: 0 })), o = new THREE.Object3D(), tint = new THREE.Color(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false; world.add(mesh);
  for (let i = 0; i < M; i++) { mesh.setColorAt(i, tint.set([P.white, P.yellow, P.white, P.red, P.teal, P.navy][i % 6])); mesh.setMatrixAt(i, none); }
  return {
    fly(n, [x, y, k], seed) {
      bits.slice(0, n).forEach((q, i) => {
        const a = hash(i, seed) * TAU, f = 2.5 + hash(i, 2) * 5; Object.assign(q, { on: true, s: 0.7 + hash(i, 5) * 0.8, r: hash(i, 6) * 9 });
        q.p.set(x + Math.cos(a) * 1.2 * k, y + Math.sin(a) * 0.9 * k, 0.9); q.v.set(Math.cos(a) * f, Math.sin(a) * f * 0.8 + 3.2, 1.5 + hash(i, 7) * 4);
      });
    },
    step(dt, t) {
      mesh.visible = bits.some((q) => q.on); if (!mesh.visible) return;
      bits.forEach((q, i) => {
        if (!q.on) return; q.v.y -= 9.5 * dt; q.v.multiplyScalar(1 - dt * 0.7); q.p.addScaledVector(q.v, dt); if (q.p.y < -9) { q.on = false; mesh.setMatrixAt(i, none); return; }
        o.position.copy(q.p); o.rotation.set(q.r + t * 5, q.r * 2 + t * 4, q.r); o.scale.setScalar(q.s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
