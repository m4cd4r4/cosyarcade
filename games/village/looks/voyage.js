// The crossing on an island with a look (the flat one is boatui.js makeCrossing; same names, plus the ones marked +).
//   A  on the old island   the cat hops along the dock into the boat, the sail fills, the boat turns out to sea
//   B  at sea              a stage of its own (scene, lights, camera): rows of toy-theatre waves. Half way the old island's sea turns
//                          into the new one's along a line that passes the boat; then the new island rises ahead
//   C  on the new island   the boat glides to its dock, the island pops up, the cat hops ashore, the camera ends where the game wants it
// The new island is loaded under the cut from A to B. If it is not made yet (ahead.js) the clock waits at sea, T.wait at most:
// sailing on is better than a picture that stands still while the island is made on the spot.
//   active, t, start, skip, step(dt)    + hold: nothing pops up yet   + atSea   + view: what to draw instead of the game's own scene
//   + placeCat(): after the game has placed the cat   + film(): after the game has aimed its camera (step calls it)
// Reduced motion: no travel, no line: the picture fades from the dock to a still sea to the landing.
import * as THREE from '../../../vendor/three.module.js';
import { place } from '../../../shared/looks/stuff.js';
import { clamp, mix, smooth, spring } from '../../../shared/looks/maths.js';
import { DOCK_VIS } from '../dock.js';
import { makeWindow } from './seawindow.js';

const T = { arm: 350, cast: 640, sea: 1200, hold: 1400, turn: 1500, turned: 2080, land: 2900, end: 4100, wait: 20000, frame: 100, cut: 260 };   // ms on the crossing's clock
const ROWS = 22, COLS = 31, GAP = 2.6, WIDE = 3.9, FAR = -44;     // the waves: rows, how many in a row, metres between rows and between waves, where the furthest row is
const PLANK = DOCK_VIS.planks.lift + DOCK_VIS.planks.h / 2, BOAT = DOCK_VIS.boat, SEAT = 1.1;   // SEAT: how far behind the mast the cat stands
const part = (t, a, b) => clamp((t - a) / (b - a)), ease = (k) => k * k * (3 - 2 * k);

// o: scene, sun, hemi (the game's), canvas, draw() draws what is on screen now, cat, walker(), dockTo(id) the dock prop whose boat goes
// there, camera, styleOf(id), setSkin, prepare, prepared, sunDir, power { sun, hemi }, onLand() the boat is about to arrive
export function makeVoyage(o) {
  const { scene, cat, camera } = o, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const over = document.createElement('canvas'); over.className = 'cut'; over.hidden = true; document.body.appendChild(over);
  let run = null, fadeK = 0, S = null;

  // ---------------------------------------------------------------- the stage at sea
  const seas = new Map(), fars = new Map(), eye = new THREE.PerspectiveCamera(camera.fov, 1, 0.5, 300);
  function stage() {
    if (S) return S;
    const s = new THREE.Scene(), sun = o.sun.clone(), hemi = o.hemi.clone(), rig = new THREE.Group();
    s.background = new THREE.Color(); s.fog = new THREE.Fog(0xffffff, 26, 66);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(...o.sunDir).multiplyScalar(60); sun.target.position.set(0, 0, -3);
    s.add(sun, sun.target, hemi, rig);
    const pane = makeWindow({ onPlop: () => o.reef?.plop(), onLand: () => o.reef?.landed() }); s.add(pane.g);
    return (S = { s, sun, hemi, rig, pane });
  }
  function seaOf(style) { // one of each style, made the first time it is sailed through and kept
    const V = style.sea; if (seas.has(V)) return seas.get(V);
    const g = new THREE.Group(), wave = new THREE.InstancedMesh(V.wave(), V.waveMat, ROWS * COLS), col = new THREE.Color();
    wave.castShadow = wave.receiveShadow = true; wave.frustumCulled = false; wave.setColorAt(0, col.set('#ffffff'));
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(220, 160).rotateX(-Math.PI / 2).translate(0, 0, -80), V.bedMat); bed.receiveShadow = true;
    const boat = V.boat(), fish = [V.fish(), V.fish()], gull = V.gull();
    for (const m of [boat, gull, ...fish]) m.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; });
    fish.forEach((f, i) => { f.rotation.order = 'YXZ'; f.scale.setScalar(i ? 0.95 : 1.3); f.visible = false; }); gull.visible = false; gull.scale.setScalar(1.25);
    g.add(wave, bed, gull, ...fish); stage().s.add(g); S.rig.add(boat);
    const sea = { V, g, wave, bed, boat, fish, gull, tints: V.tints.map((h) => new THREE.Color(h)) }; seas.set(V, sea); return sea;
  }
  function farOf(isle, style) {
    const id = style.key || isle;
    if (!fars.has(id)) { const f = style.sea.far(style.own); f.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); stage().s.add(f); fars.set(id, f); }
    return fars.get(id);
  }
  const M = new THREE.Matrix4(), V3 = new THREE.Vector3(), HIDE = 0.02;
  // none over the window, nor so close in front of it that it would hide it
  const off = (x, z) => { const { at } = S.pane; return S.pane.g.visible ? Math.max(smooth(0, 0.8, Math.abs(x - at.x) - at.r - 1.2), smooth(0, 0.8, at.z - at.r - 0.2 - z), smooth(0, 0.8, z - at.z - at.r - 2.4)) : 1; };
  // share(z): how much of itself a wave in the row at z shows; none stand where the hull is
  function waves(sea, clock, share) {
    const R = o.rider && o.rider(), bay = R && R.swims ? { x: 5.4, z: 4.8 } : { x: 2.3, z: 2.3 };   // how far the calm water reaches to the right and to the viewer: round a horse too
    const { wave, tints, V } = sea, span = ROWS * GAP, half = Math.tan(THREE.MathUtils.degToRad(eye.fov / 2)) * eye.aspect, slant = V3.set(0, 0, -1).applyQuaternion(eye.quaternion).x / -V3.z; let n = 0;
    for (let r = 0; r < ROWS; r++) {
      const z = FAR + ((r * GAP + clock * 3.4) % span), k = share(z), side = r % 2 ? 1 : -1, away = eye.position.z - z, reach = away * half * 1.25 + 5; if (k < HIDE || away < 0) continue;
      const mid = eye.position.x + away * slant, first = Math.round(mid / WIDE) - (COLS - 1) / 2;       // the row's middle is the middle of the picture
      for (let c = first; c < first + COLS; c++) {
        const x = c * WIDE + side * ((clock * 0.8 + r * 0.37) % 1) * WIDE; if (Math.abs(x - mid) > reach) continue;
        const clear = Math.max(smooth(0, 1.3, Math.max(-x - 2.3, x - bay.x)), smooth(0, 1.2, Math.max(-z - 2.3, z - bay.z))), bare = Math.min(clear, off(x, z)), s = k * bare; if (s < HIDE || bare < 0.4) continue;   // no scraps of wave round the boat
        const lift = Math.sin(clock * 2.1 + r * 1.3 + c * 0.7);
        wave.setMatrixAt(n, place(x, (V.low || -0.3) + lift * 0.16 - (1 - s) * 0.7, z, { roll: lift * 0.05, s: s * 1.06, sz: 1 }, M)); wave.setColorAt(n++, tints[(r * 5 + (c + 400) * 3) % tints.length]);
      }
    }
    wave.count = n; wave.visible = n > 0; wave.instanceMatrix.needsUpdate = true; wave.instanceColor.needsUpdate = true;
  }
  const A = new THREE.Color();
  function light(k) { // from one island's air and sun to the other's
    const a = run.from.LIGHT, b = run.to.LIGHT, put = (c, key) => c.set(a[key]).lerp(A.set(b[key]), k);
    put(S.s.background, 'air'); S.s.fog.color.copy(S.s.background); put(S.sun.color, 'sun'); put(S.hemi.color, 'sky'); put(S.hemi.groundColor, 'ground');
  }
  const sail = (boat, k, clock, out = 0.3) => { const m = boat.children[4]; m.scale.z = 1 + k * 0.9; m.rotation.y = -Math.PI / 2 + k * (out + Math.sin(clock * 2.3) * 0.06); };   // out: how far it swings to the left
  const paint = (boat, hex) => { if (hex) boat.userData.hull.material.color.copy(hex); o.dressBoat?.(boat); };   // and its sail wears the child's paper

  function toSea() {
    run.stage = 'B'; stage(); run.old = seaOf(run.from); S.s.environment = scene.environment; S.sun.intensity = o.power.sun; S.hemi.intensity = o.power.hemi;
    paint(run.old.boat, run.hull); S.rig.add(cat); cat.scale.setScalar(1);
    for (const s of seas.values()) s.g.visible = s.boat.visible = s === run.old; for (const f of fars.values()) f.visible = false;
    run.style = run.from; light(0); overReef(); atSea(0);
  }
  // What lay in the boat goes down on the reef (reefgame.js cross: saved there, before any of it shows). The clock waits for it once, at T.hold.
  const crossReef = () => { if (run.crossed) return null; run.crossed = true; return o.reef ? o.reef.cross() : null; };
  function overReef() {
    const R = crossReef(), rack = run.old.boat.userData.corals; S.pane.g.visible = !!R; if (!R) return;
    S.pane.put(camera.aspect < 1); S.pane.g.updateMatrixWorld(true); S.pane.lay(R.pieces, still ? R.now : R.was); S.rig.position.y = -0.55; S.rig.updateMatrixWorld(true);
    if (rack) rack.visible = false;
    if (!still && R.down && rack) S.pane.drop(R.down, R.now, (i) => { const m = rack.children[R.down - 1 - i]; return m ? { at: m.getWorldPosition(new THREE.Vector3()), size: m.scale.x, turn: m.rotation.y } : null; });   // the newest stands first
    else if (rack) rack.visible = !R.down;
  }
  function load() { // the new island takes the old one's place, out of sight
    run.mid = true; run.onMid(); o.setSkin(run.style.SKIN); run.isle = farOf(run.toId, run.to); run.isle.visible = false;
    if (run.to.sea !== run.from.sea) { o.setSkin(run.to.SKIN); run.next = seaOf(run.to); o.setSkin(run.style.SKIN); paint(run.next.boat, run.hull); run.next.g.visible = run.next.boat.visible = false; }
  }
  // from one place to the other as k goes from 0 to 1; bent over the window while a piece goes down
  const OVER_WIDE = [-3.1, 6.6, 7.4, -2.9, -0.9, -0.9], OVER_TALL = [1.1, 8.6, 12.6, 0.9, 0.5, 2.6];   // tall: aimed high enough that the heads in the boat stay below the buttons
  function film3(x0, x1, y0, y1, z0, z1, lx0, lx1, ly, k, over) {
    const b = S.pane.g.visible ? S.pane.lean : 0; eye.position.set(mix(mix(x0, x1, k), over[0], b), mix(mix(y0, y1, k), over[1], b), mix(mix(z0, z1, k), over[2], b));
    eye.lookAt(mix(mix(lx0, lx1, k), over[3], b), mix(ly, over[4], b), mix(-4, over[5], b));
  }
  function change() { // the line has reached the boat
    run.style = run.to; o.setSkin(run.to.SKIN); if (run.next) { run.old.boat.visible = false; paint(run.next.boat, run.hull); run.next.boat.visible = true; }
  }
  function atSea(dt) {
    const c = (run.clock += dt / 1000), t = run.t, roll = still ? 0 : c, w = still ? 0 : 1;
    const go = run.mid ? part(t, T.turn, T.turned) : 0, line = go >= 1 ? 90 : mix(FAR - 6, 14, go), gone = still ? go > 0 : line > 0;
    if (gone && run.style !== run.to) { if (still) cut(); change(); }
    if (run.next) {
      const sw = still ? gone : go > 0; run.next.g.visible = sw; run.old.g.visible = !(still ? gone : go >= 1);
      if (run.old.g.visible) waves(run.old, roll, (z) => (still ? 1 : 1 - smooth(-5, 0, line - z)));
      if (sw) waves(run.next, roll, (z) => (still ? 1 : spring(clamp((line - z) / 11))));
      run.next.bed.position.set(0, -0.93, still ? 80 : line);
    } else waves(run.old, roll, () => 1);
    run.old.bed.position.set(0, -0.95, 80);
    light(still ? +gone : ease(go));
    // the boat, and the cat at its stern
    S.rig.position.y = -0.55 + Math.sin(c * 2.6) * 0.13 * w; S.rig.rotation.set(Math.sin(c * 2.6 + 1) * 0.055 * w, Math.sin(c * 0.9) * 0.05 * w, Math.sin(c * 1.9) * 0.05 * w);
    const boat = run.next && gone ? run.next.boat : run.old.boat; sail(boat, 0.8, c * w, 1.15);   // well out, so it is seen from behind and leaves the island ahead clear
    const pop = run.next && gone && !still ? spring(clamp(line / 60 + part(t, T.turned, T.turned + 350) * 0.6)) : 1; boat.scale.setScalar(0.8 + 0.2 * pop);
    // two fish leap beside the boat in the old sea, a gull passes over the new one
    run.old.fish.forEach((f, i) => { const u = (c - 0.12 - i * 0.16) / 0.72; f.visible = !still && u > 0 && u < 1 && run.old.g.visible; f.position.set(-6.4 + u * 3.4 - i * 0.5, -1 + Math.sin(u * Math.PI) * (2.9 - i * 0.6), -2.6 - i * 1.3); f.rotation.set(-Math.cos(u * Math.PI) * 1.0, Math.PI / 2, 0); });
    const G = (run.next || run.old).gull, u = part(t, T.turn + 150, T.land + 150); G.visible = !still && u > 0 && run.mid; G.position.set(mix(-9, 8, u), 4.6 + Math.sin(u * 3) * 0.6, mix(1, -14, u)); G.rotation.y = Math.atan2(17, -15); G.userData.wings.forEach((x, i) => { x.rotation.z = (i ? 1 : -1) * (0.1 + Math.sin(c * 11) * 0.38); });
    const tall = camera.aspect < 1, pane = S.pane; if (pane.g.visible) { pane.put(tall); pane.step(still ? 0 : dt); }
    if (run.isle) { const k = part(t, T.turned - 330, T.land - 120); run.isle.visible = still ? gone : k > 0; run.isle.scale.setScalar(tall ? 0.62 : 0.9); run.isle.position.set(tall ? 7.2 : 19, -0.95 - 9 * (1 - (still ? 1 : spring(k * 0.86))), mix(-33, -25, still ? 0.5 : part(t, T.turned - 330, T.land))); }
    // the camera sits low behind the boat and drifts in a little
    const k = still ? 0.5 : smooth(T.sea, T.land, t); eye.aspect = camera.aspect; eye.fov = camera.fov; eye.updateProjectionMatrix();
    if (tall) { film3(2.2, 1.2, 5.2, 4.8, 15.5, 14.2, 0.4, 1.7, 1.4, k, OVER_TALL); } else { film3(-1.6, -2.8, 4.2, 3.8, 9.8, 9.2, 0.3, 1.9, 1.5, k, OVER_WIDE); }
  }

  // ---------------------------------------------------------------- the two docks
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), START = new THREE.Vector3(), LOOK = new THREE.Vector3(), turnA = new THREE.Quaternion(), look = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
  const dockAt = (d, x, y, z) => new THREE.Vector3(d.pivot.position.x + x, d.pivot.position.y + y, d.pivot.position.z + z);
  function seat(d, style, z = SEAT, x = 0) { const b = d.owned.userData.boat; b.updateWorldMatrix(true, false); return b.localToWorld(new THREE.Vector3(x, style.own ? style.sea.stern : 1.0, z)); }
  // stops: [at ms, place, how high the hop to it, how far it swings out towards the viewer]; the cat looks where it goes
  function hops(stops, t, bow, cat = o.cat) {
    let i = 1; while (i < stops.length - 1 && t >= stops[i][0]) i++;
    const [a, from] = stops[i - 1], [b, to, high, out = 0] = stops[i], u = part(t, a, b), arc = Math.sin(u * Math.PI);
    cat.position.lerpVectors(from, to, u); cat.position.y += arc * high; cat.position.z += arc * out;
    const way = Math.atan2(to.x - from.x, to.z - from.z); cat.rotation.y = u >= 1 ? bow : i === stops.length - 1 && u > 0.7 ? turn(way, bow, (u - 0.7) / 0.3) : way;
    const sy = u >= 1 ? 1 : 1 + 0.16 * arc - 0.14 * (1 - arc) ** 4; cat.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
  }
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  // A friend coming along (visitgame.js): { g, side, land, swims }. It hops aboard behind the cat and sits beside the mast, on the side the
  // sail leaves clear, half turned to the cat (which moves over for it); the horse swims beside the boat instead, and is waiting on the sand.
  const BOW = -0.35, SIDE = 0.62, OVER = -0.34;
  function placeRider(R) {
    const g = R.g, w = R.swims; g.visible = true; g.scale.setScalar(1);
    if (run.stage === 'B') {
      if (g.parent !== S.rig) S.rig.add(g);
      const c = still ? 0 : run.clock;
      if (w) { g.position.set(2.9, -2.45 + Math.sin(c * 3.1) * 0.12, 0.2); g.rotation.set(-0.12, Math.PI - 0.25, 0); } else { g.position.set(SIDE, run.style.own ? run.style.sea.stern : 1.0, BOW); g.rotation.set(0, -0.15 + Math.sin(c * 1.4) * 0.3, 0); }
      return;
    }
    if (g.parent !== scene) scene.add(g);
    g.rotation.set(0, 0, 0);
    if (still || w || !run.stage || run.t >= T.end) { g.visible = false; return; }
    const d = run.dock; if (!d) return;
    const b = d.owned.userData.boat, late = 170;
    if (run.stage === 'A') {
      const from = run.at.clone().add(new THREE.Vector3(1.5, 0, 0.4)), pop = part(run.t, 0, 170);
      hops([[0, from], [190, dockAt(d, -0.4, PLANK, 2.0), 0.9], [380, dockAt(d, 0.2, PLANK, 4.6), 0.9], [T.cast - 30, seat(d, run.from, BOW, SIDE), 2.0, 1.2]], Math.max(0, run.t - late * (run.t < T.cast ? 1 : 0)), b.rotation.y, g);
      if (run.t > T.cast) { g.position.copy(seat(d, run.from, BOW, SIDE)); g.rotation.y = b.rotation.y; g.scale.setScalar(1); }
      g.scale.multiplyScalar(Math.max(0.01, pop));
    } else {
      const c = run.t - T.land - late, land = new THREE.Vector3(R.land.x, R.land.y, R.land.z), at = seat(d, run.to, BOW, SIDE);
      hops([[0, at], [500, at, 0], [740, dockAt(d, 0.75, PLANK, 5.0), 1.8, 1.4], [880, dockAt(d, 0.3, PLANK, 2.2), 0.8], [1000, dockAt(d, 0.6, 0.05, -1.2), 0.8], [T.end - T.land - late, land, 0.9]], Math.max(0, c), 0, g);
      if (c < 500) g.rotation.y = b.rotation.y;
    }
  }
  function placeCat() {
    if (!run) return;
    const R = o.rider && o.rider(); if (R) placeRider(R);
    if (run.stage === 'B') { cat.position.set(R && !R.swims ? OVER : 0, run.style.own ? run.style.sea.stern : 1.0, SEAT); cat.rotation.y = Math.PI; return; }
    if (still || !run.stage || run.t >= T.end) { cat.scale.setScalar(1); return; }
    const w = o.walker();
    if (run.stage === 'A') {
      const d = run.dock, b = d.owned.userData.boat, k = part(run.t, T.cast, T.sea + 200);
      b.rotation.y = BOAT.yaw + ease(Math.min(1, k * 1.25)) * 2.35; b.position.x = BOAT.x + k * k * 6.5; b.position.z = BOAT.z + smooth(0, 1, k) * 3.4; sail(b, smooth(T.cast - 220, T.cast + 120, run.t) * 0.9, run.t / 1000);
      hops([[0, run.at], [190, dockAt(d, 0.3, PLANK, 2.4), 0.7], [400, dockAt(d, 0.75, PLANK, 5.3), 0.8], [T.cast + 40, seat(d, run.from), 1.9, 1.5]], run.t, b.rotation.y + Math.PI);
    } else {
      const d = run.dock, b = d.owned.userData.boat, c = run.t - T.land, k = 1 - (1 - part(c, 0, 640)) ** 3; if (!d) return;
      b.position.x = BOAT.x + (1 - k) * 9; b.position.z = BOAT.z + (1 - k) * 2.2; b.rotation.y = BOAT.yaw + (1 - k) * 0.3; sail(b, 1 - smooth(300, 640, c), run.t / 1000);
      const land = new THREE.Vector3(w.x, cat.position.y, w.z), at = seat(d, run.to);
      hops([[0, at], [500, at, 0], [740, dockAt(d, 0.75, PLANK, 5.3), 1.7, 1.4], [890, dockAt(d, 0.3, PLANK, 2.4), 0.8], [1030, dockAt(d, 0, 0.05, -1.4), 0.8], [T.end - T.land, land, 0.9]], c, w.heading);
      if (c < 500) cat.rotation.y = b.rotation.y + Math.PI;
    }
  }
  function aim(px, py, pz, x, y, z, k) { // k: how far from where the camera is now to there
    P.set(px, py, pz); Q.set(x, y, z); look.lookAt(P, Q, UP); turnA.setFromRotationMatrix(look); camera.position.lerp(P, k); camera.quaternion.slerp(turnA, k);
  }
  function film() { // the game has just put its own camera where it wants it
    if (!run || run.stage === 'B' || still || run.t >= T.end) return;
    const tall = camera.aspect < 1, up = tall ? 1.45 : 1, d = run.dock, b = d.owned.userData.boat, x = d.pivot.position.x, y = d.pivot.position.y, z = d.pivot.position.z;
    if (run.stage === 'A') { camera.position.copy(START); camera.quaternion.copy(run.turn); aim(x + b.position.x + 1.5, y + 5.6 * up, z + b.position.z + 12 * up, x + b.position.x - 0.4, y + 1.2, z + b.position.z - 2, smooth(120, T.sea + 250, run.t)); } else aim(x + 5.5, y + 5.4 * up, z + 17 * up, x + 2.4, y + 1.8, z - 2, 1 - smooth(260, T.end - T.land, run.t - T.land));
    camera.updateMatrixWorld();
  }

  // ---------------------------------------------------------------- the clock and the cuts
  function cut() { // what is on screen now stays, as a picture that fades, while everything behind it changes
    film(); o.draw(); const g = o.canvas; over.width = g.width; over.height = g.height; over.getContext('2d').drawImage(g, 0, 0); over.hidden = false; fadeK = 1; over.style.opacity = '1';
  }
  function toLand() {
    run.stage = 'C'; if (run.style !== run.to) change(); scene.add(cat); run.dock = o.dockTo(run.fromId) || run.dock; placeCat(); o.onLand(run.dock);
  }
  return {
    get active() { return !!run; }, get t() { return run ? Math.round(run.t) : -1; }, get atSea() { return !!run && run.stage === 'B'; }, get hold() { return !!run && run.stage !== 'C'; },
    get view() { return run && run.stage === 'B' ? { scene: S.s, camera: eye, y: 0.47 } : null; },
    start(fromId, toId, onMid) {
      if (run) return;
      const dock = o.dockTo(toId), w = o.walker(), hull = dock && dock.owned.userData.boat.userData.hull; o.prepare(toId); document.body.classList.add('sailing');
      START.copy(camera.position); run = { t: 0, ms: 0, clock: 0, stage: 'A', mid: false, onMid, fromId, toId, from: o.styleOf(fromId), to: o.styleOf(toId), dock, at: new THREE.Vector3(w.x, cat.position.y, w.z), turn: camera.quaternion.clone(), hull: hull && hull.material.color.clone() };
    },
    skip() {
      if (!run || run.t < T.arm || run.t >= T.end) return;
      cut(); crossReef(); if (!run.mid) { run.style = run.to; run.mid = true; run.onMid(); } if (run.stage !== 'C') toLand(); run.t = T.end; placeCat();
    },
    step(dt) {
      dt = Math.min(dt, T.frame);
      if (fadeK > 0) { fadeK = Math.max(0, fadeK - dt / T.cut); over.style.opacity = ease(fadeK).toFixed(3); if (!fadeK) over.hidden = true; }
      if (!run) return;
      run.ms += dt; run.t += still && run.stage === 'A' ? dt * 4 : dt;
      if (run.stage === 'A' && run.t >= T.sea) { cut(); if (o.prepared(run.toId)) { run.style = run.from; load(); } toSea(); }
      if (!run.mid) { if (run.stage === 'B' && (o.prepared(run.toId) || run.ms > T.wait)) load(); else run.t = Math.min(run.t, T.hold); }
      if (run.stage === 'B' && S.pane.g.visible && S.pane.busy) run.t = Math.min(run.t, T.hold);   // the piece on its way down is worth the wait
      if (run.stage === 'B' && run.t >= T.land) { cut(); toLand(); if (still) run.t = T.end; }
      if (run.stage === 'B') atSea(dt); else film();
      if (run.t >= T.end && !fadeK) { run = null; cat.scale.setScalar(1); document.body.classList.remove('sailing'); }
    },
    placeCat,
  };
}
