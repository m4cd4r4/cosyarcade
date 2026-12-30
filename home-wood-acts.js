// What the two cats on the wooden homepage get up to when nobody has moved for a while (plan docs/home/PROJECT-PLAN.md, W2):
// a butterfly comes by and sits on Batman's nose, each washes its face, they rub heads, and Roxy nods off until Batman
// pats her awake. Which one, and when, is home-wood-plan.js's waiting(). Any move of the child's ends it.
import { THREE, P, TAU, Spring, clamp, lerp, ease, span, group, piece, ball, put, smoothly } from './home-wood-stuff.js';
import { waiting } from './home-wood-plan.js';

const REST = { tilt: 0, nod: 0, lid: 0, sleep: 0, ears: 0, cross: 0, paw: 0, rub: 0, pat: 0, lean: 0 }; // what each means: home-wood-cats.js
const hump = (u, a, b, c, d) => ease(span(u, a, b)) * (1 - ease(span(u, c, d))); // 0, up to 1 from a to b, down again from c to d

export function smallThings(world) {
  const at = waiting(), fly = butterfly(world), pose = [{ ...REST }, { ...REST }], nose = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let act = null, woke = -1, flying = false;

  // u: how far through, 0..1. Fills want, one pose for each cat (Batman, Roxy), and gives where each looks (null: as usual)
  const ACTS = {
    wash: (who, u, want) => { // paw to the mouth, then up over the ear and back, twice
      const on = hump(u, 0.03, 0.16, 0.86, 0.98), rub = 0.5 - 0.5 * Math.cos(clamp((u - 0.2) / 0.62) * TAU * 2);
      Object.assign(want[who], { paw: on, rub: rub * on, lid: on * (0.55 + 0.45 * Math.min(1, rub * 3)), nod: on * (0.2 - rub * 0.08), tilt: on * (who ? 1 : -1) * (0.05 + rub * 0.16) });
      const looks = [null, null]; looks[who] = [0, -0.1]; return looks;
    },
    washBatman: (u, want) => ACTS.wash(0, u, want),
    washRoxy: (u, want) => ACTS.wash(1, u, want),
    nuzzle: (u, want) => {
      const on = hump(u, 0.05, 0.25, 0.8, 0.97), r = Math.sin(clamp(span(u, 0.25, 0.8)) * TAU * 2);
      Object.assign(want[0], { lean: on, lid: on, tilt: on * (0.2 + r * 0.09), nod: on * (0.05 + r * 0.06) }); Object.assign(want[1], { lean: on, lid: on, tilt: on * (-0.24 + r * 0.09), nod: on * (0.05 - r * 0.06) });
      return [[-0.35, 0], [0.35, 0]];
    },
    doze: (u, want, cats) => { // the lids drop, come up once, drop again; a pat; awake with a start, and Batman looks elsewhere
      const first = hump(u, 0.02, 0.2, 0.24, 0.28) * 0.75, deep = ease(span(u, 0.3, 0.46)) * (1 - span(u, 0.765, 0.775)), pats = hump(u, 0.66, 0.7, 0.77, 0.82);
      Object.assign(want[1], { lid: Math.max(first, deep), sleep: deep, nod: first * 0.12 + deep * 0.24, tilt: -0.34 * deep, lean: deep * 0.7, ears: deep * 0.6 - hump(u, 0.77, 0.78, 0.86, 0.95) * 0.5 });
      Object.assign(want[0], { pat: pats * (0.8 + 0.2 * Math.sin(u * 190)), tilt: hump(u, 0.45, 0.55, 0.76, 0.8) * 0.12 });
      if (u > 0.77 && woke !== act.n) { woke = act.n; cats[1].hop.kick(4.5); }
      return [u > 0.45 && u < 0.78 ? [-0.8, -0.05] : u >= 0.78 && u < 0.97 ? [0.75, 0.7] : null, u > 0.78 && u < 0.97 ? [0.9, 0.1] : [0.1, -0.2]];
    },
    butterfly: (u, want, cats, L, t) => {
      const [px, py, k] = L.page, sat = span(u, 0.36, 0.38) * (1 - span(u, 0.62, 0.635)); fly.size(k); flying = true;
      cats[0].g.userData.head.updateWorldMatrix(true, false); cats[0].g.userData.head.localToWorld(nose.set(0, -0.12, 1.12));
      const roxy = b.set(px - 1.5 * k, py + 1.15 * k, 2.1);
      if (u < 0.37) { const e = ease(u / 0.37); a.set(L.hw + 1, py + 1.6 * k, 2).lerp(nose, e); a.y += Math.sin(e * Math.PI) * 0.9 * k; } else if (u < 0.625) a.copy(nose);
      else if (u < 0.8) a.copy(nose).lerp(roxy, ease(span(u, 0.625, 0.8))); else { const e = span(u, 0.8, 1); a.copy(roxy).lerp(b.set(-L.hw - 1.5, py + 3 * k, 2), e * e); }
      const loose = 1 - Math.max(sat, hump(u, 0.3, 0.37, 0.62, 0.68)); a.x += Math.sin(t * 5.1) * 0.12 * k * loose; a.y += Math.sin(t * 7.7) * 0.16 * k * loose; fly.at(a, sat);
      Object.assign(want[0], { cross: sat, nod: sat * 0.06, ears: hump(u, 0.05, 0.15, 0.6, 0.66) * -0.3 }); // and Roxy reaches for it as it goes by her
      Object.assign(want[1], { paw: hump(u, 0.68, 0.74, 0.8, 0.87) * 0.8, rub: hump(u, 0.7, 0.76, 0.78, 0.84), ears: hump(u, 0.3, 0.4, 0.86, 0.95) * -0.3 });
      return cats.map((c, who) => (who === 0 && sat > 0.5 ? [0, -0.05] : [clamp((a.x - c.g.position.x) / 2.6, -1, 1), clamp((a.y - c.g.position.y - 2.1 * k) / 2, -1, 1)]));
    },
  };

  return {
    // quiet: seconds since anything was pressed or moved. Gives { pose: one a cat, looks, act: its name or null }
    step(dt, t, quiet, cats, L) {
      act = at(quiet, Math.floor(t - quiet)); const want = [{ ...REST }, { ...REST }], looks = act ? ACTS[act.act](act.u, want, cats, L, t) : [null, null], k = Math.min(1, dt * 11);
      pose.forEach((p, i) => { for (const n in p) p[n] += (want[i][n] - p[n]) * k; });
      if (!act || act.act !== 'butterfly') { if (flying) flying = fly.away(dt, t, L); } fly.flap(t, flying);
      return { pose, looks, act: act && act.act };
    },
  };
}

// A wooden butterfly: two painted wings on a small body, the wings folding as it sits
function butterfly(world) {
  const g = group(world), wings = [], sit = new Spring(90, 14); g.visible = false; let size = 1;
  const upper = smoothly([[0.02, 0], [0.1, 0.24], [0.32, 0.36], [0.43, 0.22], [0.32, 0.04], [0.12, -0.02]], 36), lower = smoothly([[0.02, 0], [0.16, -0.02], [0.31, -0.1], [0.27, -0.28], [0.12, -0.24]], 30), dot = smoothly([[0.22, 0.2], [0.29, 0.26], [0.34, 0.2], [0.28, 0.13]], 18);
  for (const s of [-1, 1]) {
    const w = group(g); w.scale.x = s; piece(w, upper, P.red, 0, 0, 0, 0.35); piece(w, lower, P.yellow, 0, 0, -0.01, 0.35); piece(w, dot, P.cream, 0, 0, 0.03, 0.3); wings.push(w); w.children.forEach((m) => { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; });
  }
  put(g, ball(0.045, 12, 10), P.ink, 0, 0, 0.05, [1, 3.6, 1]); put(g, ball(0.06, 12, 10), P.ink, 0, 0.19, 0.06);
  return {
    size: (k) => { size = k; },
    at(p, sat) { g.visible = true; g.position.copy(p); sit.goal = sat; },
    away(dt, t, L) { sit.goal = 0; g.position.x += (g.position.x > 0 ? 3.4 : -3.4) * dt; g.position.y += (3.2 + Math.sin(t * 9)) * dt; return g.position.y < L.hh + 1 && Math.abs(g.position.x) < L.hw + 1; }, // the child is back: off it goes
    flap(t, on) { g.visible = on; if (!on) return; const s = clamp(sit.step(1 / 60)), open = lerp(0.15 + 0.95 * Math.abs(Math.sin(t * 11)), 0.75 + 0.3 * Math.sin(t * 2.6), s); wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * open; }); g.rotation.z = Math.sin(t * 3.1) * 0.18 * (1 - s); g.scale.setScalar(size * 0.85); },
  };
}
