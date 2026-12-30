// The wooden homepage's picture (index.html, plan docs/home/PROJECT-PLAN.md): the sky and hill, the school page and
// the cats that burst out of it, the four pictures, Start and the title. It draws and moves things; what a press does,
// the sounds and the once-a-day rule are home-wood.js's, times and places home-wood-plan.js's.
// Two times: clock is the opening's (a skip jumps it to T.settle); t is the page's own and never jumps.
import { THREE, P, TAU, Spring, clamp, lerp, ease, back, span, hash, put, group, piece, bake, join, turned, ball, disc } from './home-wood-stuff.js';
import { T, PICS, PIC, PAGE } from './home-wood-plan.js';
import { cat } from './home-wood-cats.js';
import { titleLetters, playSign } from './home-wood-letters.js';
import { PAGE_Z, schoolPage, scrapPile, HOLE } from './home-wood-page.js';
import { scenes } from './home-wood-scenes.js';
import { smallThings } from './home-wood-acts.js';
import { stage, woodSky, pictureBox, QUIET, CHEER } from './home-wood-parts.js';

const CUT = 0.25; // how fast a moment ends when it is cut short
const GREET = 1.3; // how long a cat waves back at a press on nothing
const TILT = [0.025, -0.03, -0.02, 0.028]; // each picture's lean
const TURNS = [1, 0, 3, 2];                            // the order the pictures take when they play on their own

export function woodScene(canvas) {
  const view = stage(canvas), { renderer, world, onPlane, px } = view;
  const { clouds } = woodSky(world), hill = greenHill(world), page = schoolPage(world), scraps = scrapPile(world), start = startButton(world);
  const pics = scenes().map((sc, i) => ({ ...pictureBox(world, sc, i), id: PICS[i], i, in: new Spring(95, 11), pop: new Spring(200, 11), t: hash(i, 3) * 4, from: -99, tapped: false, cut: -99, left: 0, hot: 0, big: 0 }));
  const cats = ['batman', 'roxy'].map((id, who) => { const c = cat(id); world.add(c.g); return { ...c, id, who, at: T[id], u: 0, hop: new Spring(150, 9), up: 0, greet: -99 }; }), small = smallThings(world);
  const letters = titleLetters().map((l, n) => { const g = group(world); g.add(l.g); return { ...l, g, n, s: new Spring(180, 8), lean: (hash(n, 3) - 0.5) * 0.14, y: 0, h: 1, kick: 0 }; });

  // Between the page and the left pictures is a narrow gap, and the light through it falls on the wall as a bright drip
  // beside Start. An unseen board behind the gap closes it: it only casts a shadow, and comes and goes with its picture.
  const boards = [0, 2].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, PIC.h + 0.4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); m.castShadow = true; m.position.z = -0.6; pics[i].g.add(m); return m; });

  let L = null, now = 0, clock = 0, doing = null, cheer = -99, next = T.first, turn = 0, torn = false, landed = false, hot = null;
  const aim = new THREE.Vector3();
  const hump = (s) => (s > 0 && s < GREET ? ease(s / 0.2) * (1 - ease((s - GREET + 0.25) / 0.25)) : 0);
  const cheering = () => now - cheer < CHEER, running = (q) => now - q.from < T.moment;
  const ripple = () => letters.forEach((l) => { l.kick = now + 1e-6 + l.n * 0.045; });

  // ---------------------------------------------------------------- places
  function layout(next) {
    L = next; view.fit(L); hill.position.y = L.horizon; page.place(L.page);
    boards.forEach((m, n) => { const [x, , k] = L.pics[n * 2], a = PIC.w / 2 - 0.3, b = (-(PAGE.w / 2) * L.page[2] - x) / k + 0.4; m.visible = L.kind === 'wide'; m.scale.x = Math.max(0.01, b - a); m.position.x = (a + b) / 2; });
    for (const l of letters) { const [, x, y, h] = L.title.find(([w]) => w === l.word); l.y = y; l.h = h; l.g.position.x = x + l.x * h; l.g.scale.setScalar(h); }
  }
  const seat = (who) => { const [x, y, k] = L.page; return [x + (who ? -1.04 : 1.06) * k, y - (HOLE[1] + 0.5) * k, PAGE_Z - (who ? 1 : 0.83) * k, (who ? 0.93 : 0.96) * k]; }; // x, y, z, size: all from the page's own, so the legs hang over its edge alike on every screen
  function under(ptr) { // what is under the pointer: 'start', 'batman', 'roxy', a picture's id or null
    const p = onPlane(ptr, 0.4, aim); if (Math.hypot(p.x - L.start[0], p.y - L.start[1]) < L.start[2]) return 'start';
    for (const c of cats) { const [x, y, , s] = seat(c.who); if (c.u >= 1 && Math.hypot((p.x - x) / 1.15, (p.y - y - 2.1 * s) / 1.5) < s) return c.id; }
    const q = L.pics.findIndex(([x, y, k]) => Math.abs(p.x - x) < 2.2 * k && Math.abs(p.y - y) < 1.9 * k); return q < 0 ? null : PICS[q];
  }

  // ---------------------------------------------------------------- a frame
  function moveCats(dt, t, ptr) {
    const watched = pics.find((q) => now - q.from < T.moment + 0.3), seen = ptr.on && t - ptr.moved < 2.4 ? onPlane(ptr, 3, aim) : watched ? aim.set(L.pics[watched.i][0], L.pics[watched.i][1], 1.5) : null;
    const ch = cheering(), k = L.page[2], idle = small.step(dt, t, Math.min(t - ptr.moved, t - cheer, clock - T.settle), cats, L); doing = idle.act; if (doing) next = Math.max(next, clock + 1.5); // the pictures wait for the cats
    for (const c of cats) {
      if (clock >= c.at) c.u = Math.min(1, c.u + dt / T.fly); // after a skip too, so a cat always leaps out, never pops up
      const { u, who } = c, [x, y, z, s] = seat(who), e = ease(u), arc = Math.sin(u * Math.PI), fly = u > 0 && u < 1;
      const hop = Math.max(0, c.hop.step(dt)) * 0.5 + (ch ? Math.abs(Math.sin((t - cheer) * 5.6 + who * 0.6)) * 0.55 * k : 0);
      c.g.visible = u > 0; c.g.position.set(lerp(L.page[0], x, e), y + (lerp(1.55, 0, e) + arc * 0.3) * k + hop, z + arc * 0.9 - (1 - u) * 0.1);
      c.g.scale.setScalar(s * Math.max(0.01, lerp(0.35, 1, back(u)))); c.g.rotation.x = 0.27 * e; c.g.rotation.z = (who ? 0.06 : -0.06) + (1 - u) * (who ? 0.5 : -0.5);
      const hi = hump(now - c.greet), wave = Math.max(hi, !who && clock > T.wave && clock < T.settle && !ch ? ease(span(clock, T.wave, T.wave + 0.2)) * (1 - ease(span(clock, T.settle - 0.25, T.settle))) : 0), p = idle.pose[who];
      c.up += ((fly || ch ? 1 : 0) - c.up) * Math.min(1, dt * 14);
      const look = fly || ch ? [0, 0.15] : idle.looks[who] ? idle.looks[who] : seen ? [clamp((seen.x - x) / 4.2, -1, 1), clamp((seen.y - y - 2.1 * s) / 3, -1, 1)] : [Math.sin(t * 0.43 + who * 2) * 0.35, 0.05];
      c.g.position.x += p.lean * (who ? 0.16 : -0.1) * k; c.g.rotation.z += p.lean * (who ? -0.07 : 0.05); c.g.rotation.y = (who ? Math.min(0, c.g.userData.look.x) : c.g.userData.look.x) * 0.12 * e; // Roxy only outwards: inwards her paw would come through the torn paper
      if (u > 0) c.step(dt, t + who * 1.7, { ...p, ears: p.ears - hi * 0.5, side: who ? -1 : 1, look, happy: ch || Math.abs(c.hop.x) > 0.15 ? 1 : 0, up: c.up, wave, tuck: ease(span(u, 0.65, 1)) });
    }
    if (!landed && cats[0].u >= 1) { landed = true; ripple(); } // Batman's landing shakes the title
  }
  function movePictures(dt, t) {
    const ch = cheering();
    if (clock > next && !ch && !pics.some(running)) act(pics[TURNS[turn++ % 4]]);
    for (const q of pics) {
      const [x, y, k] = L.pics[q.i], side = x < 0 ? -1 : 1; if (clock > T.pics + q.i * T.gap) q.in.goal = 1;
      const u = q.in.step(dt), pop = q.pop.step(dt), fun = running(q) ? clamp((t - q.from) / T.moment, 0.0001, 1) : ch ? clamp(((t - cheer) / T.moment) % 1, 0.0001, 1) : t - q.cut < CUT ? lerp(q.left, 1, (t - q.cut) / CUT) : 0;
      q.t += dt; const chosen = q.tapped && running(q) ? 1 : 0; q.big += (chosen - q.big) * Math.min(1, dt * 7); q.hot += ((hot === q.id ? 1 : 0) - q.hot) * Math.min(1, dt * 12); q.g.visible = u > 0.01; if (!q.g.visible) continue;
      q.g.position.set(x * (1 - q.big * 0.07) + (1 - u) * side * (L.hw + 2.4 * k - Math.abs(x)), y + Math.sin(t * 0.8 + q.i * 1.6) * 0.035, 0.15 + q.hot * 0.3 + q.big * 0.5); q.g.scale.setScalar(k * (1 + q.hot * 0.035 + q.big * 0.06 + pop * 0.06));
      q.g.rotation.z = TILT[q.i] + (1 - u) * side * -0.5 + Math.sin(t * 0.6 + q.i * 2) * 0.006; q.sc.step(dt, q.t, fun);
    }
  }
  function step(dt, opening, t, ptr = QUIET) {
    now = t; clock = opening; hot = ptr.on ? under(ptr) : null;
    view.step(dt, t, ptr); clouds(t);
    if (!torn && clock >= T.tear) { torn = true; scraps.fly(40, L.page, 1); }
    page.step(dt, clock, t); moveCats(dt, t, ptr); movePictures(dt, t); scraps.step(dt, t);
    const idle = t - Math.max(ptr.moved, cheer) > 4 && clock > T.settle ? Math.max(0, Math.sin(t * 2.1)) ** 6 * 0.045 : 0; // nobody has moved for a while: Start breathes
    start.step(dt, t, L.start, { down: t - cheer < 0.24 || (ptr.down && hot === 'start'), big: 1 + (hot === 'start' ? 0.05 : 0) + idle, lit: (clock - T.tear) * 2.2 });
    for (const l of letters) { if (l.kick && t >= l.kick) { l.s.kick(2.8); l.kick = 0; } const s = l.s.step(dt); l.g.position.y = l.y + (s * 0.5 + Math.sin(t * 1.4 - l.n * 0.45) * 0.018) * l.h; l.g.position.z = 0.1; l.g.rotation.z = l.lean + s * 0.45; }
  }

  // ---------------------------------------------------------------- what the page asks for
  function act(q, tapped = false) { if (!running(q)) { q.from = now; q.pop.kick(1.1); } q.tapped = tapped; next = clock + T.every; }
  return {
    layout, step, under, quality: view.quality, info: renderer.info,
    draw: view.draw,
    settle() { torn = landed = true; page.settle(); cats.forEach((c) => { c.u = 1; }); pics.forEach((q) => q.in.set(1)); }, // no opening today: all in place from the first frame
    cheer() { cheer = now; scraps.fly(70, L.page, now); ripple(); pics.forEach((q) => q.pop.kick(1)); },
    hop: (id) => cats.find((c) => c.id === id).hop.kick(8),
    greet(ptr) { const x = onPlane(ptr, 0.4, aim).x, c = cats[x > L.page[0] ? 0 : 1]; if (now - c.greet > GREET && c.u >= 1 && !cheering()) c.greet = now; }, // a press on nothing: the nearer cat waves back
    // a tapped picture plays its moment; false while another tapped one still plays. One that plays on its own gives way:
    // it runs to its end in CUT seconds, and the cats turn to the tapped one
    moment(id) {
      if (pics.some((q) => q.tapped && running(q))) return false;
      for (const q of pics) if (q.id !== id) { if (running(q)) { q.left = (now - q.from) / T.moment; q.cut = now; } q.from = -99; }
      act(pics.find((q) => q.id === id), true); return true;
    },
    // for the bots: how much of each front leg, 0..1, the torn paper hides from the child: { batman: [left, right], roxy: [...] }
    paws() {
      const eye = view.camera.position, ray = new THREE.Raycaster(), p = new THREE.Vector3(), n = new THREE.Vector3(), to = new THREE.Vector3(); world.updateMatrixWorld(true); page.flaps.forEach((f) => f.geometry.computeBoundingSphere());
      const leg = (l) => {
        let all = 0, hid = 0;
        l.traverse((o) => {
          if (!o.isMesh) return; const { position: q, normal: m } = o.geometry.attributes;
          for (let i = 0; i < q.count; i += 5) {
            p.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); to.copy(p).sub(eye); if (n.fromBufferAttribute(m, i).transformDirection(o.matrixWorld).dot(to) > 0) continue; // its far side
            ray.far = to.length() - 0.01; ray.set(eye, to.normalize()); all++; if (ray.intersectObjects(page.flaps, false).length) hid++;
          }
        });
        return +(hid / all).toFixed(3);
      };
      return Object.fromEntries(cats.map((c) => [c.id, c.g.userData.legs.map(leg)]));
    },
    // for the bots (home-wood.js, ?test=1): what is where, in px
    state() {
      const box = new THREE.Box3().setFromObject(pics[2].sc.horse), a = px(box.min.x, box.max.y), b = px(box.max.x, box.min.y);
      return { torn, act: doing, cheering: cheering(), moment: (pics.find((q) => q.tapped && running(q)) || pics.find(running) || {}).id || null, moments: pics.filter(running).map((q) => q.id), pics: pics.filter((q) => q.g.visible).map((q) => q.id), horse: { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] },
        cats: Object.fromEntries(cats.map((c) => { const [x, y, , s] = seat(c.who), p = px(x - 1.15 * s, y + 3.5 * s), q = px(x + 1.15 * s, y + 0.9 * s); return [c.id, { mouth: c.g.userData.joy.visible ? 'joy' : 'calm', eyes: c.g.userData.eyes[0].lid.visible ? 'open' : 'shut', out: c.u, hop: c.hop.x, waves: now - c.greet < GREET, look: c.g.userData.look.x, x: p[0], y: p[1], w: q[0] - p[0], h: q[1] - p[1] }]; })) };
    },
  };
}

// ---------------------------------------------------------------- the round green hill in three layers, with daisies
function greenHill(world) {
  const hill = group(world), rounded = (h, r) => [[-15, -12], ...Array.from({ length: 91 }, (_, i) => { const x = -15 + i / 3; return [x, h - (x * x) / r + Math.sin(x * 0.55 + r) * 0.08]; }), [15, -12]];
  [[0.12, 75, -3.3], [-0.75, 85, -2.75], [-2.35, 110, -2.2]].forEach(([h, r, z], i) => { piece(hill, rounded(h, r), P.hills[i], 0, 0, z, 1.6).castShadow = i > 0; });
  for (let i = 0; i < 26; i++) { // daisies, off the middle where the title stands
    const x = (i % 2 ? 1 : -1) * (2.95 + hash(i) * 6.6), y = -2.45 - hash(i, 2) * 1.15 - (x * x) / 110, f = group(hill, x, y, -1.95 + hash(i, 5) * 0.2), c = ['#ffffff', P.red, P.yellow][i % 3];
    f.scale.setScalar(0.75 + hash(i, 4) * 0.5); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; piece(f, disc(0.075, 0.075, 14), c, Math.cos(a) * 0.1, 0.32 + Math.sin(a) * 0.1, 0, 0.5); }
    piece(f, disc(0.07, 0.07, 14), c === P.yellow ? '#fffaf0' : P.yellow, 0, 0.32, 0.05, 0.6); piece(f, [[-0.018, 0], [0.018, 0], [0.018, 0.26], [-0.018, 0.26]], '#3f8f43', 0, 0, -0.02, 0.4);
  }
  return bake(hill);
}

// Start: a green cap that goes down, in a red ring of 16 bulbs
function startButton(world) {
  const g = group(world), cap = group(g), press = new Spring(260, 14), round = (pts, hex, p = g) => put(p, turned(pts, 64).rotateX(Math.PI / 2), hex), R = 1.22; // R: its radius as built
  round([[0, -0.16], [1.16, -0.16], [1.22, -0.1], [1.22, 0], [1.16, 0.06], [0, 0.06]], P.ink); round([[0, 0], [1.14, 0], [1.16, 0.06], [1.16, 0.14], [1.1, 0.2], [0.94, 0.2], [0.92, 0.1]], P.red);
  round([[0, 0], [0.93, 0], [0.93, 0.2], [0.89, 0.32], [0.78, 0.39], [0.45, 0.45], [0, 0.46]], P.green, cap); put(cap, playSign(0.42), '#fffdf6', -0.04, 0, 0.42); join(g);
  // the bulbs in one draw: aLit is how brightly each one glows
  const lamp = new THREE.MeshLambertMaterial({ color: '#ffd15c', emissive: '#ff9d1e' }), geo = ball(0.055, 14, 10), glows = new THREE.InstancedBufferAttribute(new Float32Array(16), 1), bulbs = new THREE.InstancedMesh(geo, lamp, 16), m = new THREE.Matrix4();
  lamp.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aLit; varying float vLit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
    sh.fragmentShader = 'varying float vLit;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vLit;');
  };
  geo.setAttribute('aLit', glows); bulbs.receiveShadow = true; g.add(bulbs);
  for (let i = 0; i < 16; i++) { const a = Math.PI / 2 - (i / 16) * TAU; bulbs.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 1.03, Math.sin(a) * 1.03, 0.21)); }
  return { step(dt, t, [x, y, r], { down, big, lit }) {
    press.goal = down ? -0.24 : 0; cap.position.z = 0.08 + press.step(dt); g.position.set(x, y, 0.5); g.scale.setScalar((r / R) * big);
    for (let i = 0; i < 16; i++) glows.setX(i, clamp(lit - Math.min(i, 16 - i) / 8) * (0.72 + 0.28 * Math.sin(t * 2.4 - i * (TAU / 8)))); glows.needsUpdate = true; // lit from the top round both sides
  } };
}
