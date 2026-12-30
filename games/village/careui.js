// Pebble Isle - looking after the horse: what is shown (phase 2). The rules are horsesim.js (care, Brushing),
// the wiring is game.js ("care" section), the things the cat holds are stableprops.js.
// Here: the hand button's pictures for hay, bucket and brush (svg, no words, no emoji a laptop may lack), the
// dusty patches on the horse's back, and the bond meter over the horse. Visual numbers: CARE_VIS.
import * as THREE from '../../vendor/three.module.js';

export const CARE_VIS = {
  paw: { x: 0.95, y: 0.95, z: 0.5, size: 1.25, popMs: 240 },          // hay or a treat in the cat's paw: where, how big, its pop in
  eat: { ms: 2600, in: 0.18, out: 0.85, lift: 0.5, reach: 0.55 },      // the horse eats from the paw: how long, when its head is down (shares of ms), the paw lifting and reaching towards it
  pour: {                                                               // the bucket at the trough
    ms: 1900, popMs: 240, tiltAt: 260, tiltMs: 320, tilt: 1.35, size: 1.5, x: 0.85, y: 1.25, reach: [0.6, 1.5],
    drops: 12, dropFrom: 520, dropEvery: 55, fallMs: 380, fillAt: 700, fillMs: 900,   // drops from the rim: how many, first at, one every, fall time; the trough fills from fillAt over fillMs
  },
  drink: 1.3,                                                           // how far the head goes down to drink (1 = the eating pose)
  // dusty patches along the horse's back, in its own space before HORSE_VIS.scale: [x, z] on the barrel, which
  // is centred (0, barrel.y, 0) with half-widths barrel.rx, ry, rz (horse.js buildHorseRound)
  patches: [[0.3, 0.55], [-0.3, 0.15], [0.3, -0.25], [-0.3, -0.65]],
  barrel: { y: 1.5, rx: 0.65, ry: 0.56, rz: 1.0 },
  patch: { r: 0.27, flat: 0.4, dust: 0xbfa27a, earth: 0x7a5230, glow: 0xfff0b0, pulse: 5, shrink: 0.8, popMs: 320 },
  soap: { r: 0.34, flat: 0.55, dust: 0xffffff, glow: 0xa8dcff },     // the wash's soapy patches (phase 4): bigger and rounder than the dust, white glowing blue
  rinse: { drops: 16, dropFrom: 520, dropEvery: 45, fillAt: 700, fillMs: 900, spread: 1.1 },   // the rinse bucket over the horse's back: its drops, and when the wash counts done   // a patch: size, how flat, its two colours and how fast it pulses between them, how much it shrinks as it is brushed, its pop in
  saddle: 0.6,                                                          // the saddle from the stand in the paw (scale)
  brush: { size: 1.5, lift: 0.3, scrub: 0.22, scrubSpeed: 16, glide: 12, starMs: 650, starR: 0.6, starRise: 0.7 },   // the brush over a patch: size, height, the scrub's reach and speed, how fast it glides on; the stars as a patch comes clean
  brushCam: { up: 8.5, back: 12, portraitUp: 12, portraitBack: 18 },     // the camera comes in on the horse while it is brushed
  dragPx: 110,                                                          // a finger this near a patch on screen is on it
  leavePx: 260,                                                         // a tap this far from the horse puts the brush away
  bond: { ms: 3600, lift: 1.7, full: '💗', empty: '🤍', edge: 8, hud: 86, hudNarrow: 160, narrow: 480 },   // the meter over the horse: how long it stays after a care, how far above its head, its hearts, the gap it keeps from the screen edge and the room it leaves the top bar (px; the bar is two rows on a screen up to `narrow` wide)
};

const INK = '#1b2a49';
const svg = (body) => `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">${body}</svg>`;
export const CARE_ICONS = {
  hay: svg(`<rect x="7" y="20" width="50" height="32" rx="6" fill="#f4cf5a" stroke="${INK}" stroke-width="3"/>
    <path d="M22 20 V52 M42 20 V52" stroke="#c98f1e" stroke-width="5"/>
    <path d="M12 28 h6 M27 30 h10 M47 27 h6 M12 43 h6 M28 44 h9 M46 42 h7" stroke="#d9a938" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M14 20 l-3 -8 M30 20 l1 -10 M50 20 l4 -7" stroke="#d9a938" stroke-width="3" stroke-linecap="round"/>`),
  bucket: svg(`<path d="M12 24 Q32 2 52 24" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M10 24 H54 L48 56 H16 Z" fill="#9aa3b2" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="32" cy="24" rx="22" ry="6.5" fill="#56c2ff" stroke="${INK}" stroke-width="3"/>
    <path d="M14 40 H50" stroke="#6a7282" stroke-width="3"/>`),
  sponge: svg(`<rect x="8" y="20" width="48" height="28" rx="8" fill="#ffd84a" stroke="${INK}" stroke-width="3"/>
    <circle cx="20" cy="30" r="3" fill="#e0b22a"/><circle cx="34" cy="38" r="3.5" fill="#e0b22a"/><circle cx="46" cy="29" r="2.5" fill="#e0b22a"/>
    <circle cx="16" cy="13" r="5" fill="#fff" stroke="#8fd3ff" stroke-width="2"/><circle cx="30" cy="9" r="4" fill="#fff" stroke="#8fd3ff" stroke-width="2"/><circle cx="44" cy="13" r="5.5" fill="#fff" stroke="#8fd3ff" stroke-width="2"/>`),
  fork: svg(`<path d="M46 6 L24 40" stroke="#8a5a32" stroke-width="5" stroke-linecap="round"/>
    <path d="M14 34 L30 46 M20 30 L10 48 M26 34 L16 54 M32 38 L24 58" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="46" cy="52" rx="14" ry="7" fill="#7a5a36" stroke="${INK}" stroke-width="3"/>`),
  straw: svg(`<ellipse cx="32" cy="46" rx="26" ry="11" fill="#f4cf5a" stroke="${INK}" stroke-width="3"/>
    <path d="M14 44 l10 -4 M28 48 l12 -3 M40 43 l10 3 M20 50 l8 1" stroke="#d9a938" stroke-width="3" stroke-linecap="round"/>
    <path d="M20 22 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 Z M44 16 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 Z" fill="#fff6b0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`),
  brush: svg(`<path d="M12 44 l-1 12 M20 44 l-1 13 M28 44 v13 M36 44 v13 M44 44 l1 13 M52 44 l1 12" stroke="#e8c98a" stroke-width="5" stroke-linecap="round"/>
    <rect x="6" y="26" width="52" height="20" rx="10" fill="#d9773a" stroke="${INK}" stroke-width="3"/>
    <path d="M18 26 Q32 4 46 26" fill="none" stroke="#e5533d" stroke-width="6" stroke-linecap="round"/>
    <path d="M18 26 Q32 4 46 26" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" transform="translate(0 -4)"/>`),
};

// The dusty patches, to sit on the horse's body group. Returns { group, meshes, mat, dust, glow }: mesh i is patch i.
// look = CARE_VIS.patch (the brush's dust) or CARE_VIS.soap (the wash's foam, phase 4).
export function buildPatches(look = CARE_VIS.patch) {
  const V = CARE_VIS, B = V.barrel, P = { ...V.patch, ...look }, group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: P.dust }), geo = new THREE.SphereGeometry(P.r, 14, 10);
  const meshes = V.patches.map(([x, z]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, B.y + B.ry * Math.sqrt(Math.max(0, 1 - (x / B.rx) ** 2 - (z / B.rz) ** 2)) + 0.02, z);
    m.rotation.z = -x / B.rx * 0.6;                                      // lying on the curve of the back
    m.scale.set(1, P.flat, 1);
    m.userData.noOutline = true;
    group.add(m);
    return m;
  });
  return { group, meshes, mat, dust: new THREE.Color(P.dust), glow: new THREE.Color(P.glow), flat: P.flat };
}
// Once a frame while the patches show: they glow in and out, and each shrinks as it is brushed (clean[i] 0..1).
export function animatePatches(patches, clean, t, popK = 1) {
  const P = CARE_VIS.patch;
  patches.mat.color.copy(patches.dust).lerp(patches.glow, 0.5 + 0.5 * Math.sin(t * P.pulse));
  patches.meshes.forEach((m, i) => {
    const s = Math.max(0.001, popK * (1 - P.shrink * clean[i]));
    m.visible = clean[i] < 1;
    m.scale.set(s, s * patches.flat, s);
  });
}

// The bond meter: a row of hearts over the horse, each filling a part at a time as the bond grows. It only
// ever fills. set(bond, perHeart, hearts) draws it (and bumps the heart that gained); show() brings it up for
// a while; step(dtMs, x, y) keeps it over the screen point (x, y), once a frame.
export function makeBondMeter() {
  const V = CARE_VIS.bond, el = document.createElement('div');
  el.className = 'bond'; el.hidden = true; el.setAttribute('aria-label', 'Bond');
  document.body.appendChild(el);
  let left = 0, shown = -1, cells = [];
  return {
    get showing() { return left > 0; },
    get value() { return { bond: shown, hearts: cells.length, fills: cells.map((c) => +c.dataset.k) }; },
    set(bond, perHeart, hearts) {
      if (cells.length !== hearts) {
        cells = Array.from({ length: hearts }, () => { const c = document.createElement('span'); c.className = 'h'; c.innerHTML = `${V.empty}<i>${V.full}</i>`; return c; });
        el.replaceChildren(...cells);
      }
      cells.forEach((c, i) => {
        const k = Math.max(0, Math.min(1, (bond - i * perHeart) / perHeart));
        if (shown >= 0 && bond > shown && +c.dataset.k !== k) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
        c.dataset.k = String(k); c.style.setProperty('--k', (k * 100).toFixed(0) + '%');
      });
      shown = bond;
    },
    show(ms = V.ms) { left = Math.max(left, ms); el.hidden = false; },
    hide() { left = 0; el.hidden = true; },
    step(dtMs, x, y) {
      if (left <= 0) return;
      left -= dtMs;
      if (left <= 0) { el.hidden = true; return; }
      const half = el.offsetWidth / 2;
      el.style.left = Math.max(half + V.edge, Math.min(window.innerWidth - half - V.edge, x)) + 'px';
      el.style.top = Math.max(el.offsetHeight + (window.innerWidth <= V.narrow ? V.hudNarrow : V.hud), y) + 'px';
    },
  };
}
