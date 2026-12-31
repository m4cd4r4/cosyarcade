// The wooden Games page's picture (home-wood-games.html, plan docs/home/PROJECT-PLAN.md, G1): the cards on ropes, the picked
// game's scenery behind them, the ground in front, and the two cats. It draws and moves things; what a press does and the
// sounds are home-wood-games.js's, places home-wood-games-plan.js's.
import { THREE, P, TAU, THICK, Spring, clamp, lerp, back, hash, put, group, piece, paint, glow, bake, ball, disc, colourPicture, carved, shapeOf, withHole } from './home-wood-stuff.js';
import { stage, woodSky, pictureBox, MAT, QUIET, CHEER } from './home-wood-parts.js';
import { PIC } from './home-wood-plan.js';
import { NAMES, BOARD, RIM, T, upright, ringAt, away } from './home-wood-games-plan.js';
import { cat } from './home-wood-cats.js';
import { nameOf } from './home-wood-letters.js';
import { sceneOf } from './home-wood-scenes.js';
import { setOf } from './home-wood-games-sets.js';

const TILT = [0.035, -0.035, 0.03, -0.04, 0.03];
const WOOD = { skyhop: 0, kart: 1, isle: 2, chess: 3, kart3d: 4 }; // which painted back board (home-wood-parts.js MAT)
const DIM = new THREE.Color('#a8722e'), LIT = new THREE.Color('#ffd15c').multiplyScalar(1.5);

export function gamesScene(canvas, GAMES) { // GAMES: the ids on the ring, in order
  const view = stage(canvas), { world, renderer } = view, { sky, clouds } = woodSky(world, true), ground = groundInFront(world), dusk = spotlight(world);
  const hung = view.apart(), cards = GAMES.map((id) => card(hung, sceneOf(id), WOOD[id], id)) /* so the cards leave no dark patches on the scenery */, cats = ['batman', 'roxy'].map((id, who) => { const c = cat(id); world.add(c.g); return { ...c, id, who, hop: new Spring(150, 9), up: 0, glad: -99, at: 0 }; });
  const shows = GAMES.map((id) => { const s = setOf(id); world.add(s.g); return s; });
  const aim = new THREE.Vector3(), tone = new THREE.Color();
  let L = null, now = 0, picked = 0, first = 0, shown = 0, low = 0, since = 0, cheer = -99; const ring = new Spring(62, 11.5); // how far round the ring has turned, in cards
  const cheering = () => now - cheer < CHEER, wide = () => !upright(L.kind);

  function layout(next) {
    L = next; view.fit(L); ground.shape(L); dusk(L);
  }
  const seat = (who) => [...L.cats[who]];
  function under(ptr) { // which cat is under the pointer, or null (the cards are links, so the page knows about those)
    const p = view.onPlane(ptr, 1, aim); return (cats.find((c) => { const [x, y, s] = seat(c.who); return Math.hypot((p.x - x) / 1.2, (p.y - y - 1.6 * s) / 1.65) < s; }) || {}).id || null;
  }

  // ---------------------------------------------------------------- a frame
  function moveSets(dt, t) { // the old scenery sinks behind the ground in front, then the new one rises
    if (shown !== picked) { low += dt / T.sink; if (low >= 1) { shown = picked; low = 1; } } else if (low > 0) low = Math.max(0, low - dt / T.rise);
    const down = shown === picked ? 1 - back(1 - low) : low * low, [y, s] = L.set;
    shows.forEach((q, i) => {
      const on = i === shown; q.g.visible = on; if (!on) return;
      q.g.position.set(0, y - down * 5.4 * s, 0); q.g.scale.set(s, s, 1); q.step(dt, t);
    });
    const k = 1 - Math.exp(-dt * 9), show = shows[picked]; sky.material.color.lerp(tone.set(show.sky).multiplyScalar(1.22), dt ? k : 1); ground.paint(show.ground, dt ? k : 1);
  }
  function moveCards(dt, t) {
    const ch = cheering(), run = (now - since) % T.every, turned = ring.step(dt);
    cards.forEach((q, i) => {
      const [x, y, k, near] = ringAt(L, i - turned), on = i === picked; if (t >= away(i, first, GAMES.length) * T.drop + T.drop) q.in.goal = 1;
      const u = q.in.step(dt), o = q.on.step(dt), p = q.pop.step(dt); q.on.goal = on ? 1 : 0; q.t += dt; q.g.visible = u > 0.01; if (!q.g.visible) return;
      const sway = Math.sin(t * 0.7 + i * 1.7), size = k * (1 + p * 0.06);
      q.g.position.set(x + sway * 0.03, y + (BOARD / 2) * k + (1 - u) * (L.hh + 3 - y) + Math.sin(t * 0.9 + i * 1.3) * 0.02, 0.4 + near * 0.35); q.g.scale.setScalar(size);
      q.ropes.forEach((r) => { r.visible = wide() || near < 0.2; r.scale.y = 9 / size; });
      q.g.rotation.z = TILT[i] * (1 - o) + sway * 0.008 + p * 0.09 * (i % 2 ? 1 : -1); q.halo.scale.setScalar(lerp(0.9, 1, clamp(o, 0, 1.2))); q.halo.visible = o > 0.03;
      q.go.visible = o > 0.05; q.go.scale.setScalar(Math.max(0.01, o * (1 + (on && !ch ? Math.max(0, Math.sin(t * 2.4)) ** 6 * 0.1 : 0))));
      q.bulbs(o, t); q.sc.step(dt, q.t, !dt ? 0 : on && run < T.moment ? clamp(run / T.moment, 0.0001, 1) : 0);
    });
    if (ch && t - cheer < dt * 1.5) cards[picked].pop.kick(4);
  }
  function moveCats(dt, t, ptr) {
    const ch = cheering(), seen = ptr.on && t - ptr.moved < 2 ? view.onPlane(ptr, 2.5, aim) : aim.set(L.front[0], L.front[1], 0.6);
    for (const c of cats) {
      const [x, y, s] = seat(c.who); if (c.at && t >= c.at) { c.hop.kick(4.6); c.at = 0; }
      const i = Math.floor(t / 5.7 + c.who * 0.5); if (i !== c.beat) { c.beat = i; if (t > 2 && !ch && hash(i, c.who) > 0.35) c.hop.kick(3.4); } // now and then, a small hop
      const h = c.hop.step(dt), hop = Math.max(0, h) * 0.62 + (ch ? Math.abs(Math.sin((t - cheer) * 5.6 + c.who * 0.6)) * 0.55 : 0), sq = 1 + clamp(h, -0.25, 0.4) * 0.22;
      c.g.position.set(x, y + hop * s, 0.85 + c.who * 0.5); c.g.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq)); c.g.rotation.set(0.1, wide() ? (c.who ? -0.2 : 0.2) : -0.13, 0);
      c.up += ((ch ? 1 : 0) - c.up) * Math.min(1, dt * 14); c.shade.position.set(x, y + 0.1 * s, 0.35 + c.who * 0.5); c.shade.scale.setScalar(s * (1 - Math.min(0.4, hop * 0.4)));
      const look = ch ? [0, 0.15] : [clamp((seen.x - x) / 4.6, -1, 1), clamp((seen.y - y - 2.1 * s) / 4.5, -1, 1)];
      c.step(dt, t + c.who * 1.7, { look, happy: ch || t - c.glad < 0.75 ? 1 : 0, up: c.up, wave: 0, tuck: 0 });
    }
  }
  for (const c of cats) { c.shade = shade(1.15); world.add(c.shade); }

  return {
    layout, under, draw: view.draw, quality: view.quality, info: renderer.info,
    step(dt, t, ptr = QUIET) { now = t; view.step(dt, t, ptr); clouds(t); moveSets(dt, t); moveCards(dt, t); moveCats(dt, t, ptr); },
    // by: the way round, when the child asked for one; else the short way
    pick(id, by) { const to = GAMES.indexOf(id), d = away(to, picked, GAMES.length); ring.goal += by && Math.abs(d) * 2 === GAMES.length ? 2 * by : d; picked = to; since = now + 0.35; if (!now) { ring.set(ring.goal); first = to; } cats.forEach((c, i) => { c.at = now + 0.03 + i * 0.08; }); },
    nudge(id) { cards[GAMES.indexOf(id)].pop.kick(1.6); }, // the mouse has come over a card that is not in front
    settle() { ring.set(ring.goal); shown = picked; low = 0; cards.forEach((q, i) => { q.in.set(1); q.on.set(i === picked ? 1 : 0); q.pop.set(0); }); cats.forEach((c) => { c.hop.set(0); c.at = 0; }); }, // all in place at once: a still picture
    cheer() { cheer = now; },
    calm() { cheer = -99; }, // back from a game
    hop(id) { const c = cats.find((q) => q.id === id); c.hop.kick(8); c.glad = now; },
    // for the bots (home-wood-games.js, ?test=1)
    state() {
      const px = ([x, y, s]) => { const a = view.px(x - 1.2 * s, y + 3.3 * s), b = view.px(x + 1.2 * s, y); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; };
      return { scenery: GAMES[shown], low, cheering: cheering(),
        places: cards.map((q) => { const [x, y] = q.g.position, k = q.g.scale.x, a = view.px(x - (PIC.w / 2) * k, y + (PIC.h / 2) * k), b = view.px(x + (PIC.w / 2) * k, y - (PIC.h / 2 + BOARD) * k); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; }), // where the cards are drawn, in px
        moment: (now - since) % T.every < T.moment ? GAMES[picked] : null, in: cards.map((q) => q.in.x), on: cards.map((q) => q.on.x),
        cats: Object.fromEntries(cats.map((c) => [c.id, { mouth: c.g.userData.joy.visible ? 'joy' : 'calm', eyes: c.g.userData.eyes[0].lid.visible ? 'open' : 'shut', hop: c.hop.x, ...px(seat(c.who)) }])) };
    },
  };
}

// a soft dark oval on the ground under a cat, w its half width. The ground stands upright behind the cats, so a real shadow
// falls well away from them and they look in the air.
function shade(w) {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(disc(w, w * 0.17, 40))), new THREE.MeshBasicMaterial({ color: '#4a3a20', transparent: true, opacity: 0.22, depthWrite: false })); return m;
}

// The house lights go down: a blue dusk over the scenery, with a warm light behind the picked card, so the cards stand out
function spotlight(world) {
  const N = 256, veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); veil.position.z = -1.62; /* behind the ground in front, which stays in the light with the cats */ world.add(veil);
  return (L) => {
    const w = 2 * L.hw + 4, h = 2 * L.hh + 4, [fx, fy, k] = L.front, X = ((fx + w / 2) / w) * N, Y = ((h / 2 - fy) / h) * N, R = PIC.h * k;
    if (veil.material.map) veil.material.map.dispose(); veil.scale.set(w, h, 1);
    veil.material.map = colourPicture(N, N, (c) => {
      c.save(); c.translate(X, Y); c.scale(N / w, N / h); const g = c.createRadialGradient(0, 0, R * 0.55, 0, 0, R * 2.1);
      g.addColorStop(0, 'rgba(255,226,140,.8)'); g.addColorStop(0.22, 'rgba(255,214,130,.42)'); g.addColorStop(0.5, 'rgba(52,74,124,.4)'); g.addColorStop(1, 'rgba(26,40,86,.62)');
      c.fillStyle = g; c.fillRect(-w * 2, -h * 2, w * 4, h * 4); c.restore();
    });
    veil.material.needsUpdate = true;
  };
}

// ---------------------------------------------------------------- a card: the homepage's picture box, a name board under it, ropes, bulbs, and a gold rim that comes out when it is picked
function card(world, sc, i, id) {
  const { g } = pictureBox(world, sc, i), y = -PIC.h / 2 - BOARD / 2 + 0.04, signs = group(g);
  for (const s of [-1, 1]) piece(signs, [[-0.05, 0], [0.05, 0], [0.05, 0.4], [-0.05, 0.4]], P.brown2, s * 1.5, y + 0.32, -0.12, 0.8);
  piece(signs, carved(4.3, 0.98, i + 40), MAT[i], 0, y, -0.2); piece(signs, carved(4.06, 0.76, i + 50, { wave: 0.04 }), P.white, 0, y, -0.06); bake(signs);
  const { geo, w } = nameOf(NAMES[id]), h = Math.min(0.56, 3.6 / w); put(g, geo, P.ink, 0, y + (/[py]/.test(NAMES[id]) ? 0.05 : 0), -0.06 + THICK, [h, h, 1]);
  const ropes = [-1, 1].map((s) => put(g, new THREE.CylinderGeometry(0.045, 0.045, 1, 8).translate(0, 0.5, 0), '#d9a860', s * 1.35, PIC.h / 2 - 0.12, -0.3));
  const halo = group(g, 0, 0, -0.34); glow(piece(halo, withHole(carved(RIM.w, RIM.h, i + 60), carved(4.1, 3.5, 1, { wave: 0 })), P.yellow), 0.35);
  piece(halo, withHole(carved(4.8, 4.16, i * 7 + 4), carved(4.1, 3.5, 1, { wave: 0 })), P.ink, 0, 0, 0.05); // a dark line, so the gold stands apart from Block Kart's yellow frame
  const go = group(g, PIC.w / 2 - 0.3, -PIC.h / 2 + 0.62, 0.34, true); // the green button that says: this one plays
  piece(go, disc(0.6, 0.6, 48), P.ink); piece(go, disc(0.51, 0.51, 48), '#4fb944', 0, 0, 0.06); piece(go, [[-0.15, -0.25], [0.28, 0], [-0.15, 0.25]], P.white, 0, 0, 0.14); bake(go);
  // the bulbs stand along the frame's middle, off its four pegs, as one draw
  const spots = [], W = 4.06 / 2, H = 3.42 / 2; for (let k = 1; k < 9; k++) spots.push([-W + (k / 9) * 2 * W, H]); for (let k = 1; k < 7; k++) spots.push([W, H - (k / 7) * 2 * H]); for (let k = 1; k < 9; k++) spots.push([W - (k / 9) * 2 * W, -H]); for (let k = 1; k < 7; k++) spots.push([-W, -H + (k / 7) * 2 * H]);
  const mesh = new THREE.InstancedMesh(ball(0.075, 12, 8), new THREE.MeshLambertMaterial({ color: '#ffffff' }), spots.length), m = new THREE.Matrix4(), c = new THREE.Color(); mesh.frustumCulled = false; g.add(mesh);
  spots.forEach(([x, q], n) => { mesh.setMatrixAt(n, m.makeTranslation(x, q, THICK * 1.1 + 0.02)); mesh.setColorAt(n, DIM); });
  let was = -1;
  const bulbs = (on, t) => { if (on < 0.01 && was < 0.01) return; was = on; for (let n = 0; n < spots.length; n++) mesh.setColorAt(n, c.copy(DIM).lerp(LIT, clamp(on) * (0.7 + 0.3 * Math.sin(t * 4 - n * (TAU / 7))))); mesh.instanceColor.needsUpdate = true; };
  return { g, sc, ropes, halo, go, bulbs, in: new Spring(70, 11), on: new Spring(150, 14), pop: new Spring(200, 11), t: hash(i, 3) * 4 };
}

// ---------------------------------------------------------------- the ground in front: a pale rim, the slope that rises to the right, and a nearer mound
function groundInFront(world) {
  const paints = [0, 1, 2].map((i) => paint('#ffffff', { id: 'ground' + i })), all = group(world); let L = null;
  const top = (x) => { const u = clamp((x + L.hw + 1) / (2 * L.hw + 2)), [a, b] = L.band; return (1 - u) * (1 - u) * a + 2 * u * (1 - u) * (a - (a - b) * 0.35) + u * u * b; };
  const line = (f) => { const x0 = -L.hw - 1.5, w = 2 * L.hw + 3; return [[x0, -L.hh - 2], ...Array.from({ length: 61 }, (_, i) => { const x = x0 + (i / 60) * w; return [x, f(x)]; }), [x0 + w, -L.hh - 2]]; };
  return {
    shape(next) {
      L = next; all.children.slice().forEach((m) => { m.geometry.dispose(); m.removeFromParent(); });
      const rise = L.hh + L.band[0]; piece(all, line((x) => top(x) + 0.13), paints[2], 0, 0, -1.55); piece(all, line(top), paints[1], 0, 0, -1.2);
      piece(all, line((x) => -L.hh + rise * 0.42 + Math.sin((x / L.hw) * 2.2 + 0.7) * rise * 0.16), paints[0], 0, 0, -0.7);
    },
    paint(list, k) { list.forEach((hex, i) => paints[i].color.lerp(new THREE.Color(hex), k)); },
  };
}
