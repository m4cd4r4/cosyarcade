// Sky Hop world map: pure data and rules (no DOM, no canvas), so node tests can drive it.
// Plan: docs/SKYHOP-PLAN.md. The map is drawn in game.js from these numbers.
//
// Map space is MAP.w x MAP.h; game.js fits it to the screen. A node is one level dot.
// Outback (4 levels + emu boss), then Sky Island (4 levels + goanna boss), then Perth (Kings Park). The next island shows
// on the map, locked, so the children can see where the path goes next.

export const MAP = {
  w: 960, h: 540,
  nodeR: 30,          // dot radius in map px (tap target is nodeR * 1.6, well over 64 css px)
  walkSpeed: 420,     // map px per second the cat walks between dots
  outPause: 1.8,      // seconds the "out of lives" moment shows before the map
  nutsPerLife: 50,    // every 50th gumnut (running count across levels, per child) gives a life
  livesMax: 9,        // 1-ups stop adding lives here
  dotCss: 64,         // on an upright screen a dot is drawn at least this many css px across, and the map slides
  head: 44,           // how far the cat stands up over the map's top edge on the highest dot, map px
  foot: 496,          // the lowest thing drawn on the map (the Outback sign), map px
  lockShake: 0.5,     // seconds a locked dot's padlock wiggles when tapped or stepped toward (it says "not yet")
};

export const ISLANDS = [
  { id: 'outback', name: 'Outback', ready: true, cx: 330, cy: 350, rx: 300, ry: 150 },
  { id: 'sky', name: 'Sky Island', ready: true, cx: 600, cy: 150, rx: 300, ry: 58 },
  { id: 'reef', name: 'Reef', ready: false, cx: 800, cy: 432, rx: 100, ry: 45 },
  // Rainforest (island 4) joins the map in wave 6. Reef and Rainforest slot in before Perth once built.
  // Perth sits top-left, a short hop over the water from the Sky Island boss (dot 10): any leg to the
  // bottom-right would have to cross the Outback path or the Outback-to-Sky leg.
  // grown for Fremantle (Perth grown and its dots re-laid): a wider main island and a south-west
  // lobe that holds Cottesloe, so six stops (five levels and the swan boss) sit 96+ apart
  { id: 'perth', name: 'Perth', ready: true, cx: 165, cy: 110, rx: 140, ry: 80, lobe: { cx: 80, cy: 214, rx: 60, ry: 44 } },
];

// One node per playable level, in play order. `level` indexes LEVELS in levels.js. boss: a boss dot.
export const NODES = [
  { level: 0, island: 'outback', x: 120, y: 390 },
  { level: 1, island: 'outback', x: 245, y: 300 },
  { level: 2, island: 'outback', x: 385, y: 380 },
  { level: 3, island: 'outback', x: 520, y: 300 },
  { level: 4, island: 'outback', x: 610, y: 410, boss: true },
  { level: 5, island: 'sky', x: 840, y: 180 },
  { level: 6, island: 'sky', x: 730, y: 120 },
  { level: 7, island: 'sky', x: 610, y: 170 },
  { level: 8, island: 'sky', x: 490, y: 115 },
  { level: 9, island: 'sky', x: 360, y: 150, boss: true },
  { level: 10, island: 'perth', x: 294, y: 79 }, // Kings Park (up by the city)
  { level: 11, island: 'perth', x: 84, y: 52 }, // Rottnest Island (out west, as it really is)
  { level: 12, island: 'perth', x: 71, y: 148 }, // Cottesloe Beach (the west coast)
  { level: 13, island: 'perth', x: 35, y: 239 }, // Cottesloe Terraces (on the south-west lobe)
  { level: 14, island: 'perth', x: 163, y: 114 }, // Pirate Ship (the beach playground). All seven Perth dots re-laid 2026-11-29 to fit it: 96+ apart, no leg
  // through another dot, clear of the Perth sign and its trophy (now left of the sign)
  { level: 15, island: 'perth', x: 133, y: 228 }, // Fremantle port
  // the black swan, on Perth's south shore. Its old locked stop (288,50) was too near the top for a boss dot: the
  // crown would be cut off on a 16:9 screen, and the city and the Perth sign sat under it (2026-11-22)
  { level: 16, island: 'perth', x: 248, y: 170, boss: true },
];

// The island name signs: [island id, text, x, y, side the trophy sits on]. Drawn in game.js.
export const ISLAND_SIGNS = [['outback', 'Outback', 250, 476, 1], ['sky', 'Sky Island', 875, 72, -1], ['perth', 'Perth', 222, 26, -1]];

// What a dot takes up on the map, as boxes. hard: the dot with its number badge and a boss's crown, and for the dot
// the cat stands on, the cat (about 70 px tall at map scale, standing on the dot's top half). soft: the stars above
// a finished dot and the gold coins under it, which a passing sign may cover if nothing nearer is clear.
export function dotBox(i, withCat = false) {
  const n = NODES[i], R = MAP.nodeR * (n.boss ? 1.25 : 1);
  const hard = { x0: n.x - R - 4, x1: n.x + R + 4, y0: n.y - R - (n.boss ? 46 : 4), y1: n.y + R + 4 };
  if (withCat) { hard.x0 = Math.min(hard.x0, n.x - 42); hard.x1 = Math.max(hard.x1, n.x + 42); hard.y0 = Math.min(hard.y0, n.y - 92); }
  return { hard, soft: { x0: n.x - R - 14, x1: n.x + R + 14, y0: n.y - R - (n.boss ? 46 : 26), y1: n.y + R + 25 } };
}

// The shapes a dot is drawn with (game.js drawMap), at their largest (finished, three gold coins): circles
// { x, y, r } for the dot, its three stars and its coins, and a box for a boss's crown.
export function dotParts(i) {
  const n = NODES[i], R = MAP.nodeR * (n.boss ? 1.25 : 1);
  const circles = [{ x: n.x, y: n.y, r: R + 2.5 }];
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + (k - 1) * 0.8;
    circles.push({ x: n.x + Math.cos(a) * (R + 11), y: n.y + Math.sin(a) * (R + 11), r: 12 });
    circles.push({ x: n.x + (k - 1) * 19, y: n.y + R + 15, r: 8 });
  }
  return { circles, boxes: n.boss ? [{ x0: n.x - 19, x1: n.x + 19, y0: n.y - R - 46, y1: n.y - R - 2 }] : [] };
}

// Where dot i's number badge goes: on the rim, low on the left if that is clear of every other dot's shapes and its
// own coins, else the nearest clear spot round the lower rim (dot 11 sits just over the black swan's crown and
// beside the goanna's stars). Radius BADGE_R map px. clear: false if no spot is clear (the test fails on it).
export const BADGE_R = 11;
export function badgeAt(i) {
  const n = NODES[i], R = MAP.nodeR * (n.boss ? 1.25 : 1), m = BADGE_R + 1;
  const free = (x, y) => NODES.every((_, j) => {
    const p = dotParts(j), cs = j === i ? p.circles.filter((c, k) => k > 0 && c.y > n.y) : p.circles; // own coins only
    return cs.every((c) => Math.hypot(x - c.x, y - c.y) >= c.r + m)
      && p.boxes.every((b) => Math.hypot(x - Math.max(b.x0, Math.min(b.x1, x)), y - Math.max(b.y0, Math.min(b.y1, y))) >= m);
  });
  for (const d of [1, 0.9, 0.8]) for (const deg of [135, 120, 150, 45, 60, 30]) { // on the rim first
    const a = (deg * Math.PI) / 180, x = n.x + Math.cos(a) * R * d, y = n.y + Math.sin(a) * R * d;
    if (free(x, y)) return { x, y, clear: true };
  }
  return { x: n.x - R * 0.5, y: n.y + R * 0.5, clear: false };
}

const area = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
export const SIGN_SOFT = 0.05; // map px of distance one square map px of covered stars or coins costs the sign

// Where the level-name sign for dot i goes ("15 Pirate Ship", shown while the cat stands on the dot). It never hides
// a dot, a badge, a crown, the cat, or anything in keep (island signs, buttons over the map); of the spots that hide
// none of those it takes the nearest, counting covered stars and coins as extra distance. w, h: the sign's size in
// map px. view: the part of map space on screen { x0, y0, x1, y1 }, which on a tall screen runs well past the map,
// so the sign can sit above or below it. Returns the sign's box; clear: false only if no spot was clear (then the
// one hiding the least). Run once per dot and screen size (game.js keeps the answer), not per frame.
export function signSpot(i, w, h, view, keep = []) {
  const n = NODES[i];
  const boxes = NODES.map((_, j) => dotBox(j, j === i));
  const hard = [...boxes.map((b) => b.hard), ...keep], soft = boxes.map((b) => b.soft);
  const pad = 6;
  let best = null;
  for (let cy = view.y0 + pad + h / 2; cy <= view.y1 - pad - h / 2; cy += 8) {
    for (let cx = view.x0 + pad + w / 2; cx <= view.x1 - pad - w / 2; cx += 8) {
      const b = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 };
      const cover = hard.reduce((t, k) => t + area(b, k), 0);
      const d = Math.hypot(cx - n.x, (cy - n.y) * (cy > n.y ? 1.15 : 1)) // a shade keener on above than below
        + SIGN_SOFT * soft.reduce((t, k) => t + area(b, k), 0);
      if (!best || cover < best.cover || (cover === best.cover && d < best.d)) best = { ...b, cover, d };
    }
  }
  if (!best) return { x0: n.x - w / 2, x1: n.x + w / 2, y0: n.y - h / 2, y1: n.y + h / 2, clear: false }; // view smaller than the sign
  return { x0: best.x0, x1: best.x1, y0: best.y0, y1: best.y1, clear: best.cover === 0 };
}

// Locked stops shown past the last node: where the path goes once later waves build them.
// None now: Perth's boss (the black swan, level 17) is built. Reef shows as a locked island (bottom right), off the
// path until it is built.
export const COMING = [];

export const isOpen = (i, unlocked) => i >= 0 && i < NODES.length && i < unlocked;
// How many dots the map opens: what the child earned (save.unlocked), or every one when a grown-up turned on
// "Open every level" for this child (shared/settings.js). The save itself never changes.
export const openCount = (unlocked, all) => (all ? NODES.length : unlocked);

// Move the cursor one dot left (-1) or right (+1); stays put at an end or a locked dot.
export function stepNode(cur, dir, unlocked) {
  const next = cur + Math.sign(dir);
  return isOpen(next, unlocked) ? next : cur;
}

// The dot under a map-space point, or -1. Locked dots count too (game.js wiggles the padlock of one tapped).
export function nodeAt(x, y) {
  const r = MAP.nodeR * 1.6;
  for (let i = 0; i < NODES.length; i++) {
    const n = NODES[i];
    if ((x - n.x) ** 2 + (y - n.y) ** 2 <= r * r) return i;
  }
  return -1;
}

// Where the cursor starts: the newest open dot (the next level to beat).
export const startNode = (unlocked) => Math.max(0, Math.min(NODES.length, unlocked) - 1);

// Lose one life. Out of lives: back to the map with a full set; unlocked levels never change.
export function loseLife(lives, full) {
  const left = lives - 1;
  return left <= 0 ? { lives: full, out: true } : { lives: left, out: false };
}

// Gain one life (a 1-up, or a 50th gumnut), never past MAP.livesMax.
export const gainLife = (lives) => Math.min(MAP.livesMax, (lives | 0) + 1);

// One more gumnut on the running count. life: this one earns a life.
export function addNut(nuts) {
  const n = (nuts | 0) + 1;
  return { nuts: n, life: n % MAP.nutsPerLife === 0 };
}

// Fit the map into a view of vw x vh (any units): scale s and offset ox, oy. The whole map shows, centred, unless the
// screen is upright and that would draw the dots under MAP.dotCss wide: then it is drawn bigger and only part of it
// shows (pans), round the map point cam, never past the map's own edge.
// css: css px in one view unit. top, floor: the part of the view, down the screen, clear of buttons (a map that pans
// stays inside it if it can). cam, returned: the map point really in the middle.
export function fitMap(vw, vh, { css = 1, cam = null, top = 0, floor = vh } = {}) {
  const fit = Math.min(vw / MAP.w, vh / MAP.h), big = MAP.dotCss / (2 * MAP.nodeR * css);
  if (vh <= vw || fit >= big) return { s: fit, ox: (vw - MAP.w * fit) / 2, oy: (vh - MAP.h * fit) / 2, pans: false, cam: { x: MAP.w / 2, y: MAP.h / 2 } };
  const s = big, c = cam || { x: MAP.w / 2, y: MAP.h / 2 };
  const along = (a, b, len, at) => (b - a >= len ? a + (b - a - len) / 2 : Math.max(b - len, Math.min(a, (a + b) / 2 - at * s)));
  const ox = along(0, vw, MAP.w * s, c.x), oy = along(top, floor, (MAP.head + MAP.foot) * s, c.y + MAP.head) + MAP.head * s;
  return { s, ox, oy, pans: true, cam: { x: (vw / 2 - ox) / s, y: ((top + floor) / 2 - oy) / s } };
}

// The x to look at while the cat stands on dot i, on a map that pans: the cat's, leaning just far enough towards the
// next dot to show that one too. half: half the width on screen, map px.
export function lookX(i, half) {
  const x = NODES[i].x, next = NODES[i + 1];
  if (!next) return x;
  const edge = half - MAP.nodeR * 1.25 - 14, over = Math.abs(next.x - x) - edge;
  return over <= 0 ? x : x + Math.sign(next.x - x) * Math.min(over, edge);
}
