// Batman and Roxy on the wooden homepage (index.html): turned from one smooth ball for the head and one for the body,
// the coat painted on by a rule, big clear eyes low on the face, no brows, a neutral mouth that opens only
// in joy, with the eyes shut (2026-12-24). Drawn in code from the
// family's cats. Sitting, feet at y 0, facing +z, about 3.3 units tall. The colours are this page's
// own, lighter than shared/cats.js's, for this page's lights: a change of coat there does not reach here.
import { THREE, paint, clamp, lerp, ease, hash, join, TAU } from './home-wood-stuff.js';

const COAT = {
  batman: { main: '#26252d', dark: '#26252d', white: '#fffdf8', eye: '#f2c33c', eyeDark: '#b9790f', nose: '#f58fa5', line: '#b9b5c9' },
  roxy: { main: '#a8937a', dark: '#55432f', white: '#fffaf0', eye: '#e2ae3f', eyeDark: '#94631a', nose: '#f29aa4', line: '#4a392b' },
};
const sm = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const band = (x, at, w) => 1 - sm(w * 0.6, w * 1.25, Math.abs(x - at)); // 1 on a stripe, 0 off it

// Each rule: a point on a ball (x across, y up, z to the front) -> [white, stripe], 0..1
const RULE = {
  batman: {
    head: (x, y, z) => { const ax = Math.abs(x), w = lerp(0.055, 0.25, sm(0.4, -0.3, y)); return [z < 0 ? 0 : Math.max((1 - sm(w, w + 0.035, ax)) * (1 - sm(0.42, 0.52, y)), 1 - sm(0.92, 1.05, Math.hypot(x / 0.5, (y + 0.52) / 0.34))), 0]; },
    body: (x, y, z) => [z < 0 ? 0 : 1 - sm(0.92, 1.04, Math.hypot(x / 0.55, (y - 0.12) / 0.86)), 0],
  },
  roxy: {
    head: (x, y, z) => {
      const ax = Math.abs(x), w = lerp(0.06, 0.34, sm(0.45, -0.25, y));
      const white = z < 0 ? 0 : Math.max((1 - sm(w, w + 0.04, ax)) * (1 - sm(0.44, 0.54, y)), 1 - sm(0.93, 1.04, Math.hypot(x / 0.78, (y + 0.62) / 0.4)));
      const crown = sm(0.38, 0.5, y) * Math.max(band(ax, 0.15, 0.045), band(ax, 0.36, 0.05), band(ax, 0.58, 0.05)); // straight up, never down to the nose
      const cheek = sm(0.68, 0.78, ax) * Math.max(band(y + ax * 0.2, 0.16, 0.05), band(y + ax * 0.2, -0.08, 0.05));
      return [white, Math.max(crown, cheek) * 0.85];
    },
    body: (x, y, z) => [z < 0 ? 0 : 1 - sm(0.94, 1.04, Math.hypot(x / 0.68, (y + 0.02) / 1.02)), sm(0.35, 0.5, Math.abs(x) - z * 0.3) * Math.max(...[0.55, 0.22, -0.1, -0.42].map((a) => band(y + Math.abs(x) * 0.15, a, 0.07))) * 0.8],
  },
};
function coatMap(id, part, n = 512) { // painted once on the ball's own picture, soft edges
  const C = COAT[id], rule = RULE[id][part], d = new Uint8Array(n * (n / 2) * 4), c = new THREE.Color(), main = new THREE.Color(C.main), dark = new THREE.Color(C.dark), white = new THREE.Color(C.white), out = new THREE.Color();
  for (let j = 0; j < n / 2; j++) for (let i = 0; i < n; i++) {
    const th = (1 - (j + 0.5) / (n / 2)) * Math.PI, ph = ((i + 0.5) / n) * TAU, x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th), [w, s] = rule(x, y, z);
    c.copy(main).lerp(dark, s).lerp(white, w); out.copy(c).convertLinearToSRGB(); d.set([out.r * 255, out.g * 255, out.b * 255, 255], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(d, n, n / 2, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- the face
const pic = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const disc = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
function dome(rx, ry, rise) { // a shallow bowl, facing +z, its picture laid flat on it
  const rings = new THREE.RingGeometry(0.0001, 1, 36, 6), p = rings.attributes.position, uv = rings.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, x / 2 + 0.5, y / 2 + 0.5); p.setXYZ(i, x * rx, y * ry, rise * Math.sqrt(Math.max(0, 1 - x * x - y * y))); }
  rings.computeVertexNormals(); return rings;
}
function eyeParts(C) {
  const iris = pic(256, (c, n) => { disc(c, n / 2, n / 2, n * 0.5, n * 0.5, '#17121a'); const g = c.createRadialGradient(n / 2, n * 0.72, n * 0.05, n / 2, n * 0.5, n * 0.5); g.addColorStop(0, '#fff0a8'); g.addColorStop(0.5, C.eye); g.addColorStop(1, C.eyeDark); disc(c, n / 2, n / 2, n * 0.43, n * 0.43, g); });
  const pupil = pic(256, (c, n) => { disc(c, n / 2, n / 2, n * 0.33, n * 0.38, '#120d14'); disc(c, n * 0.36, n * 0.32, n * 0.11, n * 0.12, '#fff'); disc(c, n * 0.62, n * 0.66, n * 0.05, n * 0.05, 'rgba(255,255,255,.85)'); });
  return { iris: new THREE.MeshBasicMaterial({ map: iris, transparent: true, alphaTest: 0.5 }), pupil: new THREE.MeshBasicMaterial({ map: pupil, transparent: true, depthWrite: false }) };
}
const bow = (w, h, r = 0.02) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-w, 0, 0), new THREE.Vector3(0, h, 0), new THREE.Vector3(w, 0, 0)), 14, r, 6);

// body: false for a head only; detail: how round the head is
export function buildCat(id, { body: hasBody = true, detail = 48 } = {}) {
  const C = COAT[id], roxy = id === 'roxy', g = new THREE.Group(), hips = new THREE.Group(); g.add(hips);
  const coat = (map) => { const m = paint('#ffffff', { id: map.uuid }); m.map = map; return m; };
  const add = (p, geo, mat, x, y, z, s = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const u = { id, hips, eyes: [], ears: [], legs: [], feet: [], tail: [], look: new THREE.Vector2(), happy: 0 };

  // the head: one ball, wider at the cheeks, flatter behind
  const head = new THREE.Group(); u.head = head; hips.add(head); head.position.set(0, hasBody ? 2.25 : 0, hasBody ? 0.28 : 0);
  const hg = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.75)), p = hg.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ch = Math.exp(-((y + 0.28) ** 2) / 0.14); x *= 1.1 + ch * (roxy ? 0.2 : 0.13); z *= z > 0 ? 0.9 + ch * 0.05 : 0.86; y *= 0.9; p.setXYZ(i, x, y, z); }
  hg.computeVertexNormals();
  add(head, hg, coat(coatMap(id, 'head')), 0, 0, 0);
  // ears: soft cones, pink inside
  const ear = new THREE.LatheGeometry([[0.4, -0.1], [0.4, 0.06], [0.33, 0.28], [0.2, 0.55], [0.09, 0.7], [0.0, 0.74]].map(([a, b]) => new THREE.Vector2(a, b)), 22);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.66, 0.6, -0.02); e.rotation.set(-0.05, s * 0.28, -s * 0.4); head.add(e);
    add(e, ear, paint(C.main), 0, 0, 0, [1, 1, 0.5]); add(e, ear, paint('#f4a9b4'), 0, 0.04, 0.09, [0.62, 0.72, 0.4]); u.ears.push({ g: e, s, z: e.rotation.z });
  }
  // eyes: big, wide apart, a little below the middle
  const E = eyeParts(C), big = dome(0.27, 0.32, 0.12);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.47, 0.03, 0.83); e.rotation.set(-0.02, s * 0.42, 0); head.add(e);
    const lid = new THREE.Group(); e.add(lid);
    const iris = new THREE.Mesh(big, E.iris), pu = new THREE.Mesh(big, E.pupil); pu.position.z = 0.012; pu.renderOrder = 2; lid.add(iris, pu);
    const shut = new THREE.Mesh(bow(0.24, 0.3, 0.032), new THREE.MeshBasicMaterial({ color: id === 'batman' ? '#e9e4f2' : C.line })); shut.position.set(0, -0.06, 0.13); shut.visible = false; e.add(shut);
    u.eyes.push({ lid, pu, shut, s });
  }
  // muzzle, nose, mouth and whiskers
  const puff = new THREE.SphereGeometry(1, 26, 18), wm = paint(C.white);
  for (const s of [-1, 1]) add(head, puff, wm, s * 0.17, -0.37, 0.83, [0.25, 0.19, 0.2]);
  add(head, puff, wm, 0, -0.55, 0.76, [0.2, 0.14, 0.18]);
  add(head, puff, paint(C.nose), 0, -0.23, 1.02, [0.105, 0.075, 0.07]);
  const ink = new THREE.MeshBasicMaterial({ color: '#4a2a33' });
  const mouth = new THREE.Group(); mouth.position.set(0, -0.44, 1.035); head.add(mouth); u.mouth = mouth;
  const calm = new THREE.Group(), joy = new THREE.Group(), line = (...p) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(...p.map(([x, y]) => new THREE.Vector3(x, y, 0))), 14, 0.016, 6), ink); mouth.add(calm, joy); Object.assign(u, { calm, joy });
  calm.add(line([0, 0.12], [0, 0.06], [0, 0])); // calm: a line down from the nose, then one out to each side with no upturned end
  for (const s of [-1, 1]) { calm.add(line([0, 0], [s * 0.06, -0.045], [s * 0.15, -0.045])); const m = new THREE.Mesh(bow(0.1, -0.12, 0.018), ink); m.position.set(s * 0.1, 0.01, -0.01); m.rotation.y = s * 0.3; joy.add(m); }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.045, -0.05); joy.add(jaw); u.jaw = jaw;
  const half = new THREE.CircleGeometry(1, 24, Math.PI, Math.PI), flat = (hex, x, y, z, sx, sy) => { const m = new THREE.Mesh(half, new THREE.MeshBasicMaterial({ color: hex })); m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.rotation.x = 0.1; jaw.add(m); };
  flat('#8c2b3d', 0, 0, 0.06, 0.13, 0.2); const tg = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: '#ff8c9f' })); tg.position.set(0, -0.12, 0.062); tg.scale.set(0.08, 0.055, 1); jaw.add(tg);
  const wh = new THREE.CylinderGeometry(0.006, 0.012, 0.75, 5).rotateZ(Math.PI / 2).translate(0.37, 0, 0), whm = new THREE.MeshBasicMaterial({ color: id === 'batman' ? '#efeaf6' : '#fff7e8' });
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { const w = new THREE.Mesh(wh, whm); w.position.set(s * 0.34, -0.36 - k * 0.05, 0.93); w.rotation.set(0, s > 0 ? -0.35 : Math.PI + 0.35, (s > 0 ? -1 : 1) * k * 0.16); head.add(w); }

  if (hasBody) {
    const bg = new THREE.SphereGeometry(1, 40, 30), b = bg.attributes.position; // a pear, sitting
    for (let i = 0; i < b.count; i++) { const y = b.getY(i), w = lerp(0.82, 0.56, ease((y + 0.7) / 1.6)); b.setXYZ(i, b.getX(i) * w * (roxy ? 1.12 : 1), y * 0.98 + 0.95, b.getZ(i) * w * (y < 0 ? 1.1 : 1)); }
    bg.computeVertexNormals(); u.body = add(hips, bg, coat(coatMap(id, 'body')), 0, 0, 0);
    const arm = new THREE.CapsuleGeometry(0.19, 0.66, 6, 16).translate(0, -0.36, 0).rotateX(-0.2), paw = new THREE.SphereGeometry(1, 20, 14);
    for (const s of [-1, 1]) {
      const l = new THREE.Group(); l.position.set(s * 0.33, 1.08, 0.66); hips.add(l); u.legs.push(l);
      add(l, arm, paint(C.main), 0, 0, 0); add(l, paw, paint(C.white), 0, -0.88, 0.25, [0.245, 0.19, 0.31]);
      if (roxy) for (const y of [-0.16, -0.36]) add(l, new THREE.TorusGeometry(0.185, 0.02, 6, 20).rotateX(Math.PI / 2 - 0.2), paint(C.dark), 0, y, -y * 0.2);
      add(hips, paw, paint(C.main), s * 0.68, 0.42, 0.1, [0.42, 0.46, 0.58]); u.feet.push(add(hips, paw, paint(C.white), s * 0.72, 0.15, 0.62, [0.22, 0.15, 0.32]));
    }
    // the tail: ten links, each turned a little on the last
    let at = new THREE.Group(); at.position.set(0.3, 0.3, -0.6); at.rotation.set(-0.3, 0, -1.25); hips.add(at);
    for (let i = 0; i < 11; i++) { const r = (roxy ? 0.24 : 0.15) * (1 - i * 0.022), dark = roxy ? i % 3 === 2 || i > 8 : false; add(at, new THREE.CapsuleGeometry(r, 0.2, 5, 14).translate(0, 0.1, 0), paint(!roxy && i > 9 ? C.white : dark ? C.dark : C.main), 0, 0, 0); const next = new THREE.Group(); next.position.y = 0.21; at.add(next); u.tail.push(at); at = next; }
  }
  g.userData = u; return join(g, [u.body, ...u.feet]);
}

// ---------------------------------------------------------------- alive
// s: { look: [x, y] to where it looks (-1..1), happy 0..1 (eyes shut, mouth open), wag 0..1, and, for the small things it
// gets up to (home-wood-acts.js): tilt and nod: the head, in radians; lid 0..1: the eyes close, the mouth stays neutral;
// sleep 0..1: closed as in sleep; ears: 1 droops, below 0 pricks them; cross 0..1: both eyes to the nose }
const SHUT = 0.86; // from here on the eyes are drawn as closed lines
export function live(g, dt, t, s = {}) {
  const u = g.userData, seed = u.id === 'roxy' ? 3.7 : 0, k = 1 - Math.exp(-dt * 9), near = (o, key, v, f = k) => { o[key] += (v - o[key]) * f; };
  const [lx, ly] = s.look || [Math.sin(t * 0.31 + seed) * 0.4, Math.sin(t * 0.23 + seed) * 0.2];
  near(u.look, 'x', clamp(lx, -1, 1)); near(u.look, 'y', clamp(ly, -1, 1)); near(u, 'happy', s.happy || 0);
  const w = Math.floor(t / 3.1), at = w * 3.1 + 0.3 + hash(w, seed) * 2.2, two = hash(w + 0.5, seed) < 0.3, bl = (a) => { const d = t - a; return d > 0 && d < 0.16 ? Math.sin((d / 0.16) * Math.PI) : 0; };
  const glad = ease(u.happy * 1.4 - 0.4), shut = Math.max(bl(at), two ? bl(at + 0.28) : 0, glad, s.lid || 0), cross = s.cross || 0, joy = glad > SHUT;
  for (const e of u.eyes) { const c = shut > SHUT; e.lid.visible = !c; e.shut.visible = c; e.lid.scale.y = Math.max(0.08, 1 - shut); e.shut.scale.y = s.sleep > 0.5 ? -0.7 : 1; e.pu.position.x = u.look.x * 0.055 - e.s * cross * 0.085; e.pu.position.y = u.look.y * 0.05 - cross * 0.06; }
  u.head.rotation.y = u.look.x * 0.42; u.head.rotation.x = -u.look.y * 0.24 + (s.nod || 0); u.head.rotation.z = Math.sin(t * 0.7 + seed) * 0.035 - u.look.x * 0.07 + (s.tilt || 0);
  const tw = Math.floor(t / 4.3), ta = t - (tw * 4.3 + hash(tw, seed + 9) * 3.4), flick = ta > 0 && ta < 0.3 ? Math.sin((ta / 0.3) * Math.PI * 2) * 0.22 : 0;
  for (const e of u.ears) e.g.rotation.z = e.z - e.s * (s.ears || 0) * 0.4 + (e.s > 0 === hash(tw, seed) > 0.5 ? flick : 0);
  u.calm.visible = !joy; u.joy.visible = joy; u.jaw.scale.y = u.happy; // the mouth opens only once the eyes are shut
  if (u.body) {
    const b = Math.sin(t * 1.9 + seed) * 0.014; u.body.scale.set(1 + b * 0.8, 1 + b, 1 + b * 0.8); u.head.position.y = 2.25 + b * 1.6;
    u.tail.forEach((l, i) => { if (i) { l.rotation.z = 0.24 + Math.sin(t * (1.6 + (s.wag || 0) * 5) - i * 0.42 + seed) * (0.07 + (s.wag || 0) * 0.06); l.rotation.x = 0.05; } });
  }
}
const pose = (g, left, right, side = 0) => { const [a, b] = g.userData.legs; a.rotation.set(-left, 0, -side); b.rotation.set(-right, 0, side); };

// A whole cat, or only a head, and how it moves each frame.
// s: { look, happy, up: how high both arms are thrown (0..1), wave: how much one arm waves (0..1), side: which, 1 the one on the
// right of the picture, -1 the left; paw 0..1: that arm to the mouth, rub 0..1: and on over the ear; pat 0..1: the left arm out to the side,
// tuck: 1 hides the hind feet, for a cat sitting in the page's hole, whose feet would poke out through the page }
// In the hole the front legs hang over the torn edge: how far each one, left and right, moves [x, y, z] from where a sitting cat has it
const OVER = { batman: [[0, 0, 0.1], [0, 0.03, 0.1]], roxy: [[0.06, 0.3, 0.42], [0, 0.1, 0.42]] }, FLUNG = 0.6; // and how far forward when both are thrown up
const moved = (l, x, y, z) => { l.position.x += x; l.position.y += y; l.position.z += z; };
export function cat(who) {
  const g = buildCat(who);
  return { g, step(dt, t, s) {
    live(g, dt, t, { ...s, wag: s.happy });
    const rest = 0.78, a = s.up, swing = Math.sin(t * 17) * 0.14; pose(g, rest * (1 - a), rest * (1 - a));
    g.userData.feet.forEach((f) => { f.visible = !(s.tuck >= 1); if (f.visible) f.scale.set(0.22, 0.15, 0.32).multiplyScalar(1 - (s.tuck || 0)); });
    g.userData.body.position.z = -0.35 * (s.tuck || 0); g.userData.body.rotation.x = 0.2 * (s.tuck || 0); // in the hole: the belly back, so it does not push through the page
    const [l, r] = g.userData.legs; l.rotation.z = -a * (1.95 + swing); r.rotation.z = a * (1.95 + swing);
    const side = s.side || 1, arm = side > 0 ? r : l, { wave = 0, paw = 0, rub = 0, pat = 0 } = s;
    [l, r].forEach((q, i) => { const k = (s.tuck || 0) * (1 - Math.max(q === arm ? Math.max(wave, paw) : 0, i ? 0 : pat)), [x, y, z] = OVER[who][i]; q.position.set((i ? 0.33 : -0.33) + x * k * (1 - a), 1.08 + y * k * (1 - a), 0.66 + lerp(z, FLUNG, a) * k); }); // one raised alone: as ever
    if (wave) { moved(arm, side * wave * 0.17, wave * 0.32, wave * 0.34); arm.rotation.x = lerp(arm.rotation.x, 0, wave); arm.rotation.y = -side * wave * 0.4; arm.rotation.z = side * wave * (2.05 + Math.sin(t * 13) * 0.32); }
    if (paw > 0.01) { moved(arm, side * paw * 0.16, paw * 0.3, paw * 0.5); arm.rotation.x = lerp(arm.rotation.x, -2.5, paw); arm.rotation.z = lerp(arm.rotation.z, side * lerp(-0.45, 0.3, rub), paw); }
    if (pat > 0.01) { moved(l, -pat * 0.15, pat * 0.3, pat * 0.4); l.rotation.x = lerp(l.rotation.x, 0, pat); l.rotation.z = -1.75 * pat; }
  } };
}
export function head(who, detail = 26) {
  const g = buildCat(who, { body: false, detail });
  return { g, step: (dt, t, look, happy = 0) => live(g, dt, t, { look, happy }) };
}
