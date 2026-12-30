import { HEROES, TUNING, airJump, airControl, drawHero, drawCollectible, dressBuddy, drawBuddy, drawHelmetShape } from './hero.js';
import { newBuddy, snapBuddy, updateBuddy } from './buddy.js';
import { normalise, catFor, buddyOf } from '../../shared/cats.js';
import * as profiles from '../../shared/profiles.js';
import { settingOf } from '../../shared/settings.js';
import { LEVELS, THEMES, CAVES } from './levels.js';
import { stumpsOf, stumpAt, onStump, newIris, stepIris, irisOpen, holdRoot, mendRoot } from './cave.js';
import * as CD from './cave-draw.js';
import { newBoss, updateBoss, touchBoss, drawBoss, bossGust } from './boss.js';
import { newLog, updateLog, touchLog } from './log.js';
import { CRUMB, newCrumbs, touchCrumb, stepCrumbs, resetCrumbs } from './crumble.js';
import { newRope, updateRope, canGrab, hangRope, releaseRope } from './rope.js';
import { newRooCoin, takeRooCoin, groundJumpV, rooTakesHit, rooOff } from './roo.js';
import { newOpal, takeOpal, opalOn, tickOpal, runSpeed, opalRescue, opalOff } from './opal.js';
import { newBoomItem, takeBoom, canThrow, throwBoom, stepBoom, boomHits, loseBoom } from './boomerang.js';
import { newKooka, stepKooka, laughing, newDrop, stepDrop } from './kooka.js';
import { newWater, inWater, surfaceAt, swimStep, splashIn, saltAt, headUnder, breathStep, bubblesLeft } from './swim.js';
import { newFerry, stepFerry, keepOnDeck, jettyGate, newQuokka, stepQuokka, floatStep } from './rottnest.js';
import { newCrane, stepCrane, keepOnRoof, craneLead } from './fremantle.js';
import { newRing, stepRing, newShark, stepShark, sharkTouches, newLeaper, stepLeaper, leaperTouches, newDolphinItem, takeDolphin, dolphinTakesHit, dolphinOff, dolphinJump, tickFlip, flipK, swimShare } from './cottesloe.js';
import { newGlow, stepGlow, glowRadius } from './glow.js';
import { newBoab, stepBoab, runsOf, towerTop } from './park.js';
import { newMagpie, stepMagpie, magpieHits, bonkMagpie, newHelmet, takeHelmet, blocksSwoop, helmetOff } from './magpie.js';
import { MAP, NODES, COMING, ISLANDS, ISLAND_SIGNS, isOpen, openCount, stepNode, nodeAt, startNode, loseLife, gainLife, addNut, fitMap, lookX, signSpot, badgeAt, BADGE_R } from './map.js';
import { drawLevelArt } from './map-art.js';
import { sfx, unlock, setMuted, setView, islandMusic } from './audio.js';
import { adopt as adoptMute } from '../../shared/mute.js';
import { starsFor, bestStars, awardTrophy, TROPHY_NAMES, insertPirateShip } from './reward.js';
import { normSpeed, simDt } from './speed.js';
import { newZoom, zoomCat, stepZoom, zoomTarget, tickZoom, zoomOff } from './zoom.js';
import { laddersOf, ladderAt, climbStep, drainsOf, drainAt, enterDrain, stepDrain, newBather, stepBather, bumpBather, newBasket, landBasket, stepSandwich, takeSandwich, newGull, stepGull, gullHits, throwChips, aimChips, stepChips, newBallSpawner, stepSpawner, stepBall, hitBall, newUmbrella, stepUmbrella, landUmbrella } from './terraces.js';
import * as TD from './terraces-draw.js';
import { newGift, stepGift, newTramp, stepRooFriend, gainHeart } from './gift.js';
import { slidesOf, slideAt, enterSlide, stepSlide, shipsOf, mastsOf, framesOf, newMermaid, stepMermaid } from './pirate.js';
import * as PD from './pirate-draw.js';
import { isSculpt, sculptTile, sculpturesOf } from './sculpture.js';
import { drawSculpture, sculptBox } from './sculpture-draw.js';
import { Input, BUTTONS } from '../../shared/input.js';
import { mountWorld } from '../../shared/world.js';
import * as voice from '../../shared/voice.js';
import { draw2D as draw2DToad } from '../../shared/cast/cane-toad.js';
import { draw2D as draw2DKangaroo } from '../../shared/cast/kangaroo.js';
import { draw2D as draw2DDolphin } from '../../shared/cast/dolphin.js';
import { draw2D as draw2DShark, drawLeaper2D } from '../../shared/cast/shark.js';
import { draw2D as draw2DMagpie } from '../../shared/cast/magpie.js';
import { draw2D as draw2DKooka } from '../../shared/cast/kookaburra.js';
import { draw2D as draw2DQuokka } from '../../shared/cast/quokka.js';
import { draw2D as draw2DBee } from '../../shared/cast/bee.js';

// ---------------------------------------------------------------- constants
const T = TUNING.tile; // tile size in world px
const BASE_H = 450; // logical view height
const STEP = 1 / 60;
const GRAV = TUNING.gravity;
const MAXFALL = TUNING.maxFall;
const RUN = TUNING.run;
const JUMP_V = TUNING.jumpV;
const COYOTE = TUNING.coyote;
const BUFFER = TUNING.buffer;
const PW = TUNING.heroW;
const PH = TUNING.heroH;
const SAVE_KEY = 'skyhop.v1';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');

// ---------------------------------------------------------------- save
// A picked child keeps their own map progress and lives in the profiles store. The shared
// localStorage save (from before profiles) seeds a child once, and is only written with nobody picked.
function loadSave() {
  const d = { unlocked: 1, hero: null, best: {}, gold: {}, stars: {}, trophies: {}, speed: 'fast', nuts: 0, muted: false, lives: TUNING.lives };
  let shared = null, mine = null;
  try { shared = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* storage unavailable: all fine */ }
  if (!shared || typeof shared !== 'object') shared = {};
  try { mine = profiles.current() ? profiles.gameData('platformer') : null; } catch (e) { mine = null; }
  const src = insertPirateShip(mine && mine.unlocked ? mine : shared); // saves from before the Pirate Ship move up one
  d.layout = 2;
  d.unlocked = Math.max(1, Math.min(LEVELS.length, (src.unlocked | 0) || 1));
  d.hero = normalise(shared.hero);
  d.best = src.best && typeof src.best === 'object' ? src.best : {};
  d.gold = src.gold && typeof src.gold === 'object' ? src.gold : {}; // level index -> bitmask of gold coins found
  // polish round: best 1-3 stars per level, best trophy per island, Slow / Fast (all per child, in the platformer data;
  // Slow / Fast is set in the grown-ups' panel)
  const own = src;
  d.stars = own.stars && typeof own.stars === 'object' ? own.stars : {};
  d.trophies = own.trophies && typeof own.trophies === 'object' ? own.trophies : {};
  // the child's own setting even before they have played (the panel may set Slow for a new player)
  d.speed = normSpeed(mine && mine.speed !== undefined ? mine.speed : own.speed);
  d.muted = !!shared.muted;
  d.lives = src.lives >= 1 && src.lives <= MAP.livesMax ? src.lives | 0 : TUNING.lives;
  d.nuts = src.nuts >= 0 ? src.nuts | 0 : 0; // running gumnut count: every MAP.nutsPerLife gives a life
  return d;
}
const save = loadSave();
// Grown-up preview: ?test=1&unlock opens every level (?test=1&unlock=11 opens up to level 11) for this visit only.
// Nothing is saved while it is on, so a child's real progress, gold and lives stay as they were.
const PREVIEW_UNLOCK = (() => {
  const q = new URLSearchParams(location.search);
  if (!q.has('test') || !q.has('unlock')) return 0;
  const n = parseInt(q.get('unlock'), 10);
  return n >= 1 ? Math.min(n, LEVELS.length) : LEVELS.length;
})();
if (PREVIEW_UNLOCK) save.unlocked = Math.max(save.unlocked, PREVIEW_UNLOCK);
// Every level open when a grown-up turned on "Open every level" for this child (the grown-ups' panel); nobody picked
// plays as a new player, locked. Only the map's idea of "open" changes: save.unlocked keeps each child's real
// progress, so turning it off again takes nothing away.
let OPEN_ALL = (() => { try { return settingOf(profiles.current(), 'levels.openAll') === true; } catch (e) { return false; } })(); // the test hook can set it
const openTo = () => openCount(save.unlocked, OPEN_ALL);
function persist() {
  if (PREVIEW_UNLOCK) return;
  let child = null;
  try { child = profiles.current(); } catch (e) { child = null; }
  if (child) {
    profiles.setGameData('platformer', { unlocked: save.unlocked, best: save.best, gold: save.gold, stars: save.stars, trophies: save.trophies, speed: save.speed, nuts: save.nuts, lives: save.lives, layout: save.layout });
    try {
      const shared = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...shared, hero: save.hero, muted: save.muted }));
    } catch (e) { /* ignore */ }
    return;
  }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}

// ---------------------------------------------------------------- view
let dpr = 1, scale = 1, cssW = 800, cssH = 450, viewW = 800, viewH = BASE_H;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); // 3 drew 2.25x the pixels of 2 for no visible gain (perf audit, 2026-11-19)
  cssW = window.innerWidth;
  cssH = window.innerHeight;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  scale = Math.min(cssH / BASE_H, cssW / 560);
  viewW = cssW / scale;
  viewH = cssH / scale;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resize();

// ---------------------------------------------------------------- state
const game = {
  mode: 'start', // start | map | intro (level name sign + camera peek) | play | celebrate | out | card
  intro: null,   // { t, from, far } while the level name sign plays
  speedK: 0, slines: [], // speed lines: strength 0-1 (eased) and the lines on screen (screen px)
  map: { node: 0, at: 0, x: 0, y: 0, facing: 1, prevDir: 0, go: false, t: 0, nope: -1, nopeT: 0 }, // cursor dot, dot the cat stands on, cat position
  outT: 0,
  reveal: -1, revealT: 0, // a dot that just opened: it bursts open when the map shows it
  hero: save.hero,
  levelIdx: 0,
  L: null,
  p: null,
  cam: { x: 0, y: 0 },
  t: 0,
  parts: [],
  flash: 0,
  celT: 0,
  collected: 0,
  menuT: 0,
  moved: false, idleT: 0, buddySaid: false, // voice: Level 1 jump tip, buddy arrow (once per level)
};

// ---------------------------------------------------------------- input
const keys = new Set();
const touch = { left: false, right: false, jump: false, down: false };
let jumpHeld = false;
let jumpPressed = false;
let padLast = false; // the last thing pressed was on a game pad: hints show its button, not the key
let throwPressed = false; // boomerang: X or E, pad X or Y, or the touch button (only while the cat has one)

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const THROW_KEYS = ['KeyX', 'KeyE'];
// Cottesloe Terraces: up climbs a ladder (the touch jump button counts), down climbs down or goes into a drain; only
// Space or pad A / B jumps off a ladder (ArrowUp and W are jump keys too, but at a ladder they climb).
const UP_KEYS = ['ArrowUp', 'KeyW'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const upHeld = () => UP_KEYS.some((c) => keys.has(c)) || pad.held('up') || touch.jump;
const downHeld = () => DOWN_KEYS.some((c) => keys.has(c)) || pad.held('down') || touch.down;
const jumpOffHeld = () => keys.has('Space') || pad.held('a') || pad.held('b');

function setJump(down) {
  if (down && !jumpHeld) jumpPressed = true;
  jumpHeld = down;
}
// Gamepad (shared layer): stick or d-pad walks, A or B jumps.
const pad = new Input({ home: $('home') });
// The top bar (mute, clock, pause), warning and lock for the current child (shared/world.js). Sound on or off is the
// device's (shared/mute.js); this game's old saved mute is handed over once.
adoptMute(save.muted, localStorage);
const ltw = mountWorld({ game: 'platformer', pad, onMute: (m) => setMuted(m) });
function refreshJumpFromSources() {
  const k = JUMP_KEYS.some((c) => keys.has(c)) || touch.jump || pad.held('a') || pad.held('b');
  setJump(k);
}
window.addEventListener('keydown', (e) => {
  unlock();
  const playing = game.mode === 'play' || game.mode === 'celebrate' || game.mode === 'map' || game.mode === 'intro';
  if (playing && [...LEFT_KEYS, ...RIGHT_KEYS, ...JUMP_KEYS, ...DOWN_KEYS].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  padLast = false;
  if (game.mode === 'map' && (e.code === 'Enter' || e.code === 'NumpadEnter')) jumpPressed = true;
  if (THROW_KEYS.includes(e.code) && game.mode !== 'intro') throwPressed = true;
  keys.add(e.code);
  refreshJumpFromSources();
  if (game.mode === 'intro') endIntro(); // any key skips the level name sign (and is not also a jump)
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  refreshJumpFromSources();
});
window.addEventListener('blur', () => {
  keys.clear();
  touch.left = touch.right = touch.jump = touch.down = false;
  setJump(false);
  document.querySelectorAll('.tbtn.down').forEach((b) => b.classList.remove('down'));
});
document.addEventListener('pointerdown', unlock, { capture: true });
document.addEventListener('pointerdown', () => { if (game.mode === 'intro') endIntro(); }); // a tap skips the sign
document.addEventListener('contextmenu', (e) => e.preventDefault());

function bindTouch(id, name) {
  const el = $(id);
  const on = (e) => {
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    touch[name] = true;
    el.classList.add('down');
    refreshJumpFromSources();
  };
  const off = (e) => {
    e.preventDefault();
    touch[name] = false;
    el.classList.remove('down');
    refreshJumpFromSources();
  };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('lostpointercapture', off);
}
bindTouch('t-left', 'left');
bindTouch('t-right', 'right');
bindTouch('t-jump', 'jump');
bindTouch('t-down', 'down');
$('t-throw').addEventListener('pointerdown', (e) => { e.preventDefault(); throwPressed = true; });

const wantsTouchUi = () =>
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
  navigator.maxTouchPoints > 0 || /[?&]touch/.test(location.search);
let touchUi = wantsTouchUi();
window.addEventListener('touchstart', () => { touchUi = true; updateTouchVisibility(); }, { passive: true });
function updateTouchVisibility() {
  $('touch').classList.toggle('hidden', !(touchUi && (game.mode === 'play' || game.mode === 'celebrate' || game.mode === 'map')));
  document.body.classList.toggle('touch-on', touchUi); // the map's Change hero button sits above the touch buttons
  $('t-throw').classList.toggle('hidden', !(game.mode === 'play' && game.p && (game.p.boom || game.p.chips))); // only while the cat has a boomerang or chips
  $('t-throw').classList.toggle('chips', !!(game.p && game.p.chips && !game.p.boom));
  $('t-down').classList.toggle('hidden', !(game.mode === 'play' && game.L && (game.L.ladders.length || game.L.drains.length || game.L.stumps.length))); // ladders, drains and stumps only
}

// ---------------------------------------------------------------- level parsing
// goldBase: a cave room's gold coins take the level's bits after its surface coins (save.gold stays per level).
function parseLevel(def, goldBase = 0) {
  const rows = def.rows;
  const ny = rows.length;
  const nx = rows[0].length;
  const tiles = new Uint8Array(nx * ny);
  const L = {
    def, nx, ny, tiles, items: [], enemies: [], springs: [], checks: [], goal: null,
    gifts: [], plats: [], golds: [], ups: [], logs: [], tramps: [], zooms: [], ropes: [], roos: [], opals: [], booms: [], mags: [], helmets: [], kookas: [], glows: [], boabs: [], towers: [], quokkas: [], sharks: [], leapers: [], dolphins: [], bathers: [], baskets: [], sandwiches: [], gulls: [], chipsItems: [], spawners: [], balls: [], umbs: [], mermaids: [], look: new Map(), start: { x: 2 * T + 5, y: 10 * T }, total: 0, boss: null, shallows: null,
  };
  const d = Math.max(1, Math.min(5, def.diff || 1)) - 1; // difficulty ramp, TUNING.diff*
  L.critterMul = TUNING.diffCritter[d];
  L.beeMul = TUNING.diffBee[d];
  const speedMul = TUNING.diffPlat[d];
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const c = rows[y][x];
      const cx = x * T;
      const cy = y * T;
      switch (c) {
        case '#': tiles[y * nx + x] = 1; break;
        case '=': tiles[y * nx + x] = 2; break;
        case '%': tiles[y * nx + x] = CRUMB; break;
        // Kings Park: walkway deck and tower treads act as clouds, stepping stones as ground; L.look keeps which
        // one each tile is, so drawTiles draws glass, white steel or rock instead of cloud or dirt
        case 'F': case 'n': tiles[y * nx + x] = 2; L.look.set(y * nx + x, c); break;
        case 'r': case 'X': tiles[y * nx + x] = 1; L.look.set(y * nx + x, c); break; // X: a shipping container (Fremantle)
        // caves (cave.js): the hollow stump down and the exit stump up are solid, drawn whole (cave-draw.js)
        case 't': case 'V': tiles[y * nx + x] = 1; L.look.set(y * nx + x, c); break;
        // a cave's roots: ropes with a kind; a reeling root's length is set once the tiles exist (below)
        case '1': case '2': case '3': {
          const r = newRope(cx, cy, x * 0.9, def.diff || 1);
          r.kind = c === '1' ? 'glow' : c === '2' ? 'snap' : 'reel';
          if (r.kind === 'reel') r.amp = TUNING.reelAmp;
          L.ropes.push(r);
          break;
        }
        case 'N': L.towers.push({ x: cx, y: cy + T, top: towerTop(rows, x) * T }); break;
        case 'A': L.boabs.push(newBoab(cx + T / 2, cy + T)); break;
        // Rottnest: the ferry sails over the sea to the right of it, as far as the far jetty (rottnest.js)
        case 'f': {
          let e = x + 1; while (e < nx && rows[y][e] === 'w') e++;
          L.plats.push(newFerry(cx, cy, Math.max(0, (e - x - TUNING.ferryTiles) * T), speedMul));
          break;
        }
        // Fremantle: a crane container at the near quay's edge; it swings a riding cat over the open water to the far quay
        case 'y': {
          let e = x + 1; while (e < nx && rows[y][e] === '.') e++;
          L.plats.push(newCrane(cx, cy, Math.max(0, (e - x - TUNING.craneTiles) * T)));
          break;
        }
        case 'q': L.quokkas.push(newQuokka(cx + T / 2, cy + T, x * 0.7)); L.total++; break; // its selfie gumnut counts
        // Cottesloe: swim rings float on the sea; a shark cruises the run of water in its row (cottesloe.js)
        case 'i': L.plats.push(newRing(cx, cy, x * 0.8)); break;
        case 'I': L.plats.push(newRing(cx, cy, x * 0.8, TUNING, true)); break; // drifts to and fro
        case 'j': L.leapers.push(newLeaper(cx + T, cy, x * 0.37)); break; // leaps across the 2-tile gap starting here
        case 's': {
          const wetC = (c) => c === 'w' || c === 's' || c === 'i' || c === '$';
          let a = x; while (a > 0 && wetC(rows[y][a - 1])) a--;
          let b = x; while (b < nx - 1 && wetC(rows[y][b + 1])) b++;
          L.sharks.push(newShark(cx, cy, a * T, (b + 1) * T, L.critterMul, x * 0.7)); // its surface is set once the water map exists
          break;
        }
        case 'd': L.dolphins.push(newDolphinItem(cx + 16, cy + 16, (x * 0.7 + y) % 6)); break;
        // Cottesloe Terraces (terraces.js): the ladder's top rung is a ledge (a cloud tile); steps and baskets are solid
        case 'x': if (y === 0 || rows[y - 1][x] !== 'x') { tiles[y * nx + x] = 2; L.look.set(y * nx + x, c); } break;
        case 'e': tiles[y * nx + x] = 1; L.look.set(y * nx + x, c); break;
        // Sculpture by the Sea (sculpture.js): cubes, wave and crab are solid, the ring's band one-way; drawn whole
        case '8': case '0': case '~': case '*': tiles[y * nx + x] = sculptTile(c); L.look.set(y * nx + x, c); break;
        // Pirate Ship (pirate.js): stumps and the hull are solid, the plank, frame bars and yardarms clouds; drawn by pirate-draw.js
        case '5': case '9': tiles[y * nx + x] = 1; L.look.set(y * nx + x, c); break;
        case '_': case '7': case '-': tiles[y * nx + x] = 2; L.look.set(y * nx + x, c); break;
        case 'Z': L.mermaids.push(newMermaid(cx + T / 2, cy + T, x * 0.7)); L.total++; break; // her seaweed flower counts
        case '4': L.items.push({ x: cx + 16, y: cy + 16, got: false, ph: (x * 0.7 + y) % 6, weed: true }); L.total++; break;
        case 'P': tiles[y * nx + x] = 1; L.look.set(y * nx + x, c); L.baskets.push(newBasket(cx, cy + T)); L.total++; break; // its sandwich counts
        case 'a': L.bathers.push(newBather(cx, cy + T, x * 0.37)); break;
        case 'm': L.gulls.push(newGull(cx + 16, cy + T, x * 0.9, def.diff || 1)); break;
        case 'c': L.chipsItems.push({ x: cx + 16, y: cy + 16, got: false, ph: (x * 0.7 + y) % 6 }); break;
        case 'R': L.spawners.push(newBallSpawner(cx, cy, x * 0.5)); break;
        case 'u': L.umbs.push(newUmbrella(cx, cy, x * 0.7)); break;
        case 'o': L.items.push({ x: cx + 16, y: cy + 16, got: false, ph: (x * 0.7 + y) % 6 }); L.total++; break;
        case '$': L.golds.push({ x: cx + 16, y: cy + 16, got: false, had: false, bit: 0, ph: (x * 0.7 + y) % 6 }); break;
        case '+': L.ups.push({ x: cx + 16, y: cy + 16, got: false, ph: (x * 0.7 + y) % 6 }); break;
        case 'k': L.roos.push(newRooCoin(cx + 16, cy + 16, (x * 0.7 + y) % 6)); break;
        case 'Q': L.opals.push(newOpal(cx + 16, cy + 16, (x * 0.7 + y) % 6)); break;
        case 'B': L.booms.push(newBoomItem(cx + 16, cy + 16, (x * 0.7 + y) % 6)); break;
        case 'M': L.mags.push(newMagpie(cx + 16, cy + T, x * 0.9, def.diff || 1)); break;
        case 'U': L.kookas.push(newKooka(cx + 16, cy - 6, x * 0.9)); L.total += TUNING.kookaDrops; break; // its drops count in the level's gumnuts
        case 'J': L.glows.push(newGlow(cx + 16, cy + 12, x * 0.9)); break;
        case 'H': L.helmets.push(newHelmet(cx + 16, cy + 16, (x * 0.7 + y) % 6)); break;
        case '@': L.start = { x: cx + 5, y: cy + T - PH }; break;
        case 'S': L.springs.push({ x: cx, y: cy, squash: 0, cool: 0 }); break;
        case 'T': L.tramps.push(newTramp(cx, cy, x * 0.7)); break;
        case 'z': L.zooms.push(newZoom(cx, cy, 1)); break; // zoom pad, pushing right (zoom.js)
        case 'C': L.checks.push({ x: cx, y: cy, active: false, pop: 0 }); break;
        case 'G': L.goal = { x: cx, y: cy - 2 * T, w: T, h: 3 * T }; break;
        // boss levels have no G: the flag drops when the boss is beaten (step)
        case 'E': L.boss = newBoss('emu', cx, cy + T, nx * T, T); break;
        case 'K': L.boss = newBoss('goanna', cx, cy + T, nx * T, T); break;
        // the black swan: its arena floor is the river shallows (looks only: the cat wades, never swims)
        case 'W': L.boss = newBoss('swan', cx, cy + T, nx * T, T); L.shallows = { x0: L.boss.minX - 4 * T, x1: nx * T, y: cy + T }; break;
        case 'L': L.logs.push(newLog(cx + T / 2, cy, x * 0.9, def.diff || 1)); break;
        case 'Y': L.ropes.push(newRope(cx, cy, x * 0.9, def.diff || 1)); break;
        case 'g': L.enemies.push({ type: 'blob', x: cx + 3, y: cy + T - 22, w: 26, h: 22, dir: -1, alive: true, t: x }); break;
        case 'p': L.enemies.push({ type: 'pine', x: cx + 4, y: cy + T - 24, w: 24, h: 24, dir: -1, alive: true, t: x, rot: 0 }); break;
        case 'b': L.enemies.push({ type: 'bee', x: cx, y: cy, bx: cx + 2, by: cy + 8, w: 28, h: 24, dir: 1, alive: true, t: x * 0.5, ph: x * 1.3 }); break;
        case 'h': L.plats.push({ kind: 'h', x0: cx, y0: cy, x: cx, y: cy, w: TUNING.platformW, h: 14, range: TUNING.platformRangeH, w0: TUNING.platformSpeed * speedMul, dx: 0, dy: 0 }); break;
        case 'v': L.plats.push({ kind: 'v', x0: cx, y0: cy, x: cx, y: cy, w: TUNING.platformW, h: 14, range: TUNING.platformRangeV, w0: TUNING.platformSpeed * speedMul, dx: 0, dy: 0 }); break;
        default: break;
      }
    }
  }
  for (const m of L.mags.concat(L.gulls)) { // each post (a gull's light pole) stands on the first solid tile below the bird (looks only)
    const tx = Math.floor(m.px / T);
    let ty = Math.floor(m.py / T);
    while (ty < ny && tiles[ty * nx + tx] !== 1) ty++;
    m.gy = ty * T;
    // Fremantle: a gull over a crane's jib perches on the jib (no pole); the jib's top is drawCrane's jibY - 9
    for (const pl of L.plats) {
      if (!pl.crane || m.py > pl.y0) continue;
      const jibY = Math.max(16, pl.y0 - 5 * T);
      if (m.px > pl.x0 - 86 && m.px < pl.x0 + pl.range + pl.w + 10 && Math.abs(m.py - (jibY - 9)) < T) { m.py = m.y = jibY - 9; m.jib = true; }
    }
  }
  L.crumbs = newCrumbs(tiles, def.diff || 1);
  L.water = newWater(rows, T); // billabong water (swim.js)
  for (const s of L.sharks) { const tx = Math.floor((s.x + T / 2) / T); s.surf = L.water.top[tx]; stepShark(s, 0); } // the net line hangs from the sea's top
  for (const s of L.leapers) { s.surf = L.water.top[Math.floor(s.cx / T)]; stepLeaper(s, 0); }
  L.walks = runsOf(rows, 'F'); // Federation Walkway decks (park.js)
  L.ladders = laddersOf(rows, T); L.drains = drainsOf(rows, T); // Cottesloe Terraces (terraces.js)
  L.sculptures = sculpturesOf(rows); // Sculpture by the Sea (sculpture.js)
  L.slides = slidesOf(rows, T); L.ships = shipsOf(rows, T); L.masts = mastsOf(rows, T); L.frames = framesOf(rows, T); // Pirate Ship (pirate.js)
  for (const u of L.umbs) u.gy = floorAt(L, u.poleX, u.y + T);
  L.golds.sort((a, b) => a.x - b.x).forEach((g, k) => { g.bit = 1 << (goldBase + (def.goldSlots ? def.goldSlots[k] : k)); }); // coin k = bit k, left to right, unless the level pins its slots
  L.opals.sort((a, b) => a.x - b.x); // Cloud Hop has two (QA fix 5): the first one met is opals[0], not the highest
  L.stumps = stumpsOf(rows, T); // caves (cave.js): each way down, paired with its way out
  for (const r of L.ropes) if (r.kind === 'reel') { // from its tie down to a tile above the floor; reels up to 2 tiles
    r.fullLen = r.len = floorAt(L, r.px + 1, r.py) - T - r.py;
    r.topLen = Math.min(r.fullLen, 2 * T);
  }
  L.goldN = L.golds.length; // gold coins in the whole level, its cave's too (the HUD, the card)
  if (def.cave) { // the cave's gumnuts and gold count in this level's
    const cv = parseLevel(CAVES[def.cave], L.golds.length);
    L.total += cv.total; L.goldN += cv.golds.length;
  }
  return L;
}

function tileAt(L, tx, ty) {
  if (tx < 0 || tx >= L.nx) return 1;
  if (ty < 0 || ty >= L.ny) return 0;
  return L.tiles[ty * L.nx + tx];
}

// The top of the first solid, cloud or crumbly tile at or below y under x (Infinity over a pit).
function floorAt(L, x, y) {
  const tx = Math.floor(x / T);
  for (let ty = Math.max(0, Math.floor(y / T)); ty < L.ny; ty++) if (tileAt(L, tx, ty) > 0) return ty * T;
  return Infinity;
}

// ---------------------------------------------------------------- start / flow
function newPlayer(L) {
  return {
    x: L.start.x, y: L.start.y, w: PW, h: PH, vx: 0, vy: 0, facing: 1, onGround: false,
    coyote: 0, buffer: 0, jumpsUsed: 0, hearts: TUNING.hearts, inv: 0, stun: 0, t: 0, gliding: false,
    riding: null, cp: { x: L.start.x, y: L.start.y }, trail: 0,
    airTop: L.start.y, leaveY: L.start.y, landSq: 0, zoom: 0, zoomDir: 1, // landing puff (top of the jump, take-off y), zoom pad
  };
}

// intro: show the level name sign while the camera peeks ahead (entered from the map or Next!). The bots and the test
// hooks call startLevel(i) without it, straight into play.
function startLevel(i, intro = false) {
  game.levelIdx = i;
  islandMusic(LEVELS[i].island);
  game.L = parseLevel(LEVELS[i]);
  game.p = newPlayer(game.L);
  game.buddy = newBuddy(0, 0); snapBuddy(game.buddy, game.p);
  game.parts = [];
  game.fly = null;
  game.chips = null; // thrown chips on the lawn (terraces.js)
  game.cave = null; game.iris = null; game.caveRooms = {}; // caves (cave.js): the surface while below, the dark circle, rooms met
  game.collected = 0;
  { const had = save.gold[i] | 0; for (const g of game.L.golds) g.had = !!(had & g.bit); } // found before: shown faded
  game.flash = 0;
  game.celT = 0;
  game.cam.x = 0;
  game.cam.y = game.L.ny * T + 48 - viewH;
  jumpPressed = false;
  game.moved = false; game.idleT = 0; game.buddySaid = false;
  game.reveal = -1;
  game.speedK = 0; game.slines = [];
  $('banner').classList.add('hidden');
  if (intro) beginIntro(); else setMode('play');
  voice.say('sh.start.' + (i + 1)); // the voice line already says the level's name
}

// ---------------------------------------------------------------- caves (cave.js, ROOT-CAVE-PLAN.md)
// The cat goes down a hollow stump into the level's cave room and comes back up out of the exit stump. Hearts, suits,
// gumnuts, gold and the level stay as they are: only game.L swaps. A room keeps what was taken in it (its cached L).
function placeCat(p, at) {
  p.x = at.x; p.y = at.y; p.vx = 0; p.vy = 0; p.onGround = false;
  p.riding = null; p.rope = null; p.climb = null; p.drain = null; p.slide = null; p.fling = false; p.buffer = 0; p.coyote = 0;
  p.airTop = p.leaveY = p.y; p.landSq = 0; zoomOff(p);
  if (game.buddy) snapBuddy(game.buddy, p); // comes through the cave door with the cat
  game.parts = []; game.fly = null; game.chips = null;
  updateCamera(0, true);
}

function enterCave(s) {
  const surf = game.L, p = game.p, name = surf.def.cave;
  let L = game.caveRooms[name];
  if (!L) {
    L = game.caveRooms[name] = parseLevel(CAVES[name], surf.golds.length);
    const had = save.gold[game.levelIdx] | 0; for (const g of L.golds) g.had = !!(had & g.bit);
  } else for (const r of L.ropes) mendRoot(r);
  L.total = surf.total; L.goldN = surf.goldN;
  game.cave = { surf, out: s.out };
  game.L = L;
  p.cp = { x: L.start.x, y: L.start.y }; // a fall in the cave: back to its door
  placeCat(p, L.start);
  sfx.drainOut();
}

function exitCave() {
  const c = game.cave, p = game.p;
  game.L = c.surf; game.cave = null;
  const at = onStump(c.out, p);
  p.cp = { x: at.x, y: at.y }; // the exit stump is the new respawn: a fall never sends the cat back underground
  placeCat(p, at);
  p.vy = -260; // pops up out of the stump
  sfx.drainOut();
  for (let k = 0; k < 10; k++) spawn({ kind: 'conf', x: c.out.x + c.out.w / 2, y: c.out.y, vx: (Math.random() - 0.5) * 220, vy: -120 - Math.random() * 160, g: 500, life: 1.2, max: 1.2, size: 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 9, color: k % 2 ? '#8fc75a' : '#c8a24a' });
  puff(c.out.x + c.out.w / 2, c.out.y);
}

// ---------------------------------------------------------------- level name sign (polish round)
// The sign card shows the level's name while the camera runs ahead along the level to the flag (or the boss) and back,
// TUNING.introS in all. The cat cannot move and nothing moves or hurts while it plays; any key, tap or pad button
// skips it. Only on entering a level, never on a respawn.
function beginIntro() {
  const L = game.L;
  updateCamera(0, true);
  const from = game.cam.x, maxX = Math.max(0, L.nx * T - viewW);
  const target = L.goal ? L.goal.x : L.boss ? L.boss.x : L.nx * T;
  game.intro = { t: 0, from, far: Math.max(from, Math.min(maxX, target + T - viewW * 0.6)) };
  $('sign-name').textContent = L.def.name;
  const s = $('sign');
  s.classList.remove('hidden'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
  setMode('intro');
}
// 0 at the start, 1 at the far end (held there for introHold), back to 0 at the end; eased both ways
function introPeek(t, tu = TUNING) {
  const go = (tu.introS - tu.introHold) / 2, ease = (k) => k * k * (3 - 2 * k);
  if (t <= go) return ease(t / go);
  if (t <= go + tu.introHold) return 1;
  return ease(Math.max(0, 1 - (t - go - tu.introHold) / go));
}
function stepIntro(dt) {
  const it = game.intro;
  if (!it) return;
  it.t += dt;
  game.cam.x = it.from + (it.far - it.from) * introPeek(it.t);
  if (it.t >= TUNING.introS) endIntro();
}
function endIntro() {
  if (game.mode !== 'intro') return;
  game.intro = null;
  $('sign').classList.add('hidden');
  updateCamera(0, true);
  setMode('play');
}

function setMode(m) {
  game.mode = m;
  if (m === 'start') game.eyed = game.hero || 'batman';
  if (wood.it) wood.late = false; // it came too late for the last screen: from the next one it is used
  if (m !== 'map' && m !== 'start') showWood(false);
  if (m === 'map' || m === 'start' || m === 'celebrate') islandMusic(null); // the flag's jingle plays alone
  $('screen-start').classList.toggle('hidden', m !== 'start');
  $('screen-map').classList.toggle('hidden', m !== 'map');
  $('screen-card').classList.toggle('hidden', m !== 'card');
  updateTouchVisibility();
  jumpPressed = false;
  if (m === 'map' || m === 'start') document.getElementById('banner').classList.add('hidden');
  if (m !== 'intro') { game.intro = null; $('sign').classList.add('hidden'); }
  if (m === 'map') { enterMap(); if (game.reveal >= 0) { game.revealT = 0; sfx.checkpoint(); } }
  if (m === 'start') voice.say('sh.hero');
  if (m === 'map') { voice.say('sh.levels'); voice.say('sh.lvl.' + (NODES[game.map.node].level + 1), { queue: true }); }
  if (m !== 'play') document.activeElement && document.activeElement.blur && document.activeElement.blur();
}

let bannerTimer = 0;
function showBanner(text) {
  const b = $('banner');
  b.textContent = text;
  b.classList.remove('hidden');
  b.style.animation = 'none';
  void b.offsetWidth;
  b.style.animation = '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.add('hidden'), 2500);
}

// ---------------------------------------------------------------- the painted wood
// The hero picker and the world map are drawn in the homepage's painted wood (wood.js), which loads after this page.
// Until it is up they are plain sky; if that takes longer than WOOD_WAIT, or there is no WebGL, they are drawn in 2D.
//   ?wood=0   always 2D
const WOOD_WAIT = 4000; // ms
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HERO_CHEER = 900; // ms the picked cat cheers before the map opens
const wood = { it: null, on: false, late: false, off: new URLSearchParams(location.search).get('wood') === '0', from: performance.now() };
function woodFailed(err) { console.warn('Sky Hop: the wooden screens are off,', err && err.message); wood.off = true; showWood(false); freeHeroes(); }
const freeHeroes = () => document.querySelectorAll('.hero-btn').forEach((b) => b.removeAttribute('style')); // back to their places in the 2D picker
if (!wood.off) {
  $('wood').addEventListener('webglcontextlost', () => woodFailed(new Error('the picture was lost')));
  import('./wood.js').then((m) => { wood.it = m.makeWood($('wood'), { first: game.mode, still: STILL }); }).catch(woodFailed);
}
function showWood(on) {
  document.body.classList.remove('wood-wait');
  if (wood.on === on) return;
  wood.on = on;
  document.body.classList.toggle('wood-on', on);
  if (!on) freeHeroes();
}
// Draws the picker or the map in wood. False: draw it in 2D. took: seconds since the last frame
function drawWood(took) {
  if (!wood.it && !wood.off && performance.now() - wood.from > WOOD_WAIT) wood.late = true;
  if (wood.off || wood.late) { showWood(false); return false; }
  try {
    if (wood.it && wood.it.frame(game.mode, took, game.mode === 'start' ? { hero: game.eyed, onPlace: placeHeroes } : woodMap())) { showWood(true); return true; }
  } catch (err) { woodFailed(err); return false; }
  document.body.classList.add('wood-wait');
  ctx.fillStyle = '#7cc9de'; ctx.fillRect(0, 0, viewW, viewH);
  return true;
}
// The picker's two buttons lie over the wooden frames.
function placeHeroes(boxes) {
  document.querySelectorAll('.hero-btn').forEach((b, i) => { const r = boxes[i]; b.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; });
}
// The lives chip on the wooden map keeps clear of the bar on the right and of the dots: beside the bar on a wide screen,
// under it on a phone on its side, and in the middle on an upright one (on a row of its own if the bar leaves no room).
const isShort = () => innerHeight <= 520 && innerWidth >= 560; // style.css has the same numbers
function placeLives() {
  const el = $('map-lives'), bar = document.querySelector('.ltw-bar'), b = bar ? bar.getBoundingClientRect() : { left: innerWidth, bottom: 0 }, w = el.offsetWidth, home = $('home').getBoundingClientRect().right + 8;
  let left = b.left - 10 - w, top = '';
  if (isShort()) { left = innerWidth - 12 - w; top = `${b.bottom + 8}px`; }
  else if (viewH > viewW) { left = Math.min((innerWidth - w) / 2, left + 2); if (left < home) { left = (innerWidth - w) / 2; top = `${b.bottom + 10}px`; } }
  left = `${Math.round(left)}px`; if (el.style.left !== left) el.style.left = left; if (el.style.top !== top) el.style.top = top;
}
// What the wooden map shows this frame.
function woodMap() {
  placeLives();
  const m = game.map, f = mapFit(), px = f.s * scale;
  if (m.signT > 0 && isOpen(m.node, openTo())) { const z = wood.it.map.signSize(m.node, px, f.pans, cssW); placeSign(f, z.w, z.h, 7); }
  const lives = '\u00d7' + save.lives, el = $('map-lives'), hero = game.hero || 'batman';
  if (el.lastElementChild.textContent !== lives) el.lastElementChild.textContent = lives;
  el.classList.toggle('roxy', hero === 'roxy');
  return { hero, m, fit: { s: px, ox: f.ox * scale, oy: f.oy * scale, pans: f.pans }, openTo: openTo(), best: save.best, stars: save.stars, gold: save.gold, goldN: GOLD_N, trophies: save.trophies, reveal: game.reveal, revealT: game.revealT };
}

// ---------------------------------------------------------------- world map
// The cat stands on a dot; left/right walks it dot by dot along the path, jump (or Enter, or a
// tap on the dot) starts that level. A tap on another open dot walks there and shows its name; a second tap on it
// starts it (the name sign comes before the level).
game.map.node = game.map.at = startNode(save.unlocked);
function enterMap() {
  const m = game.map;
  m.node = Math.max(0, Math.min(m.node, openTo() - 1));
  m.at = Math.max(0, Math.min(m.at, NODES.length - 1));
  m.x = NODES[m.at].x; m.y = NODES[m.at].y;
  m.go = false; m.prevDir = 0;
  m.cam = null; m.look = false;
}
// Where the map sits on screen. On an upright screen it is bigger than the screen (map.js fitMap) and slides to keep
// the cat in view. cam: the map point to put in the middle, m.cam unless given.
const SIGN_STRIP = 46; // css px kept free under the top buttons for the level-name sign, on a map that pans
const WOOD_STRIP = 62; // the same for the wooden sign, which is taller
const WOOD_EDGE = { x: 0.022, y: 0.046 }; // the wooden tray's edge, as a share of the screen, each side
const edgeOf = (e, side) => { const r = e && e.getBoundingClientRect(); return r && r.height ? r[side] / scale : 0; };
const mapTop = () => Math.max(66, edgeOf($('home'), 'bottom'), edgeOf(document.querySelector('.ltw-bar'), 'bottom'), edgeOf($('map-lives'), 'bottom')) + 4;
function mapFit(cam = game.map.cam || mapLook()) {
  const floor = (edgeOf($('change-hero'), 'top') || viewH) - 4;
  const px = wood.on && viewH <= viewW ? viewW * WOOD_EDGE.x : 0, py = px && viewH * WOOD_EDGE.y; // clear of the wooden tray's edge
  const f = fitMap(viewW - 2 * px, viewH - 2 * py, { css: scale, cam, top: mapTop() + (wood.on ? WOOD_STRIP : SIGN_STRIP) / scale, floor });
  return { ...f, ox: f.ox + px, oy: f.oy + py };
}
// The point the map slides to by itself: the walking cat, or the dot it stands on with the next one.
function mapLook() {
  const m = game.map, there = m.at === m.node && Math.hypot(m.x - NODES[m.at].x, m.y - NODES[m.at].y) < 1;
  return { x: there ? lookX(m.at, (viewW * scale * MAP.nodeR) / MAP.dotCss) : m.x, y: m.y };
}
function mapDir() {
  let d = 0;
  if (LEFT_KEYS.some((c) => keys.has(c)) || touch.left || pad.held('left')) d -= 1;
  if (RIGHT_KEYS.some((c) => keys.has(c)) || touch.right || pad.held('right')) d += 1;
  return d;
}
function updateMap(dt) {
  const m = game.map;
  m.t += dt;
  if (m.nopeT > 0) m.nopeT = Math.max(0, m.nopeT - dt);
  if (game.reveal >= 0) { game.revealT += dt; if (game.revealT > 1.6) game.reveal = -1; }
  const arrived = m.at === m.node && Math.hypot(m.x - NODES[m.at].x, m.y - NODES[m.at].y) < 1;
  const d = mapDir();
  if (d !== 0 && m.prevDir === 0 && arrived) {
    const n = stepNode(m.node, d, openTo());
    if (n !== m.node) { m.node = n; sfx.rooJump(); } else if (m.node + d >= 0 && m.node + d < NODES.length) notYet(m.node + d);
  }
  m.prevDir = d;
  if (jumpPressed) { jumpPressed = false; m.go = true; }
  // walk one dot at a time toward the cursor
  if (m.at !== m.node || !arrived) {
    const next = m.at === m.node ? m.at : m.at + Math.sign(m.node - m.at);
    const tx = NODES[next].x, ty = NODES[next].y;
    const dx = tx - m.x, dy = ty - m.y, dist = Math.hypot(dx, dy);
    const stepLen = MAP.walkSpeed * dt;
    if (Math.abs(dx) > 0.5) m.facing = dx > 0 ? 1 : -1;
    if (dist <= stepLen) {
      m.x = tx; m.y = ty; m.at = next;
      if (m.at === m.node) voice.say('sh.lvl.' + (NODES[m.at].level + 1));
    } else { m.x += (dx / dist) * stepLen; m.y += (dy / dist) * stepLen; }
  } else if (m.go) {
    m.go = false;
    sfx.click();
    startLevel(NODES[m.node].level, true);
  }
  // the map slides after the cat, unless a finger slid it somewhere else (m.look) and the cat has stood still since
  if (d !== 0 || m.at !== m.node || !arrived) m.look = false;
  if (!m.look) {
    const to = mapFit(mapLook()).cam, from = m.cam || to, k = 1 - Math.exp(-6 * dt);
    m.cam = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
  }
  // the level-name sign: shows while the cat stands on a dot (signT: seconds it has stood there)
  const here = m.at === m.node && Math.hypot(m.x - NODES[m.at].x, m.y - NODES[m.at].y) < 1;
  m.signT = here ? (m.signT || 0) + dt : 0;
}
// A tap or click on the map, in css px.
function mapTap(cx, cy) {
  const f = mapFit();
  const i = nodeAt((cx / scale - f.ox) / f.s, (cy / scale - f.oy) / f.s);
  if (i < 0) return;
  if (!isOpen(i, openTo())) { notYet(i); return; }
  const m = game.map;
  if (i === m.node) m.go = true; // the dot the cat is on (or walking to): in
  else { m.node = i; m.go = false; sfx.rooJump(); } // another dot: walk there, and its name shows on arrival
}
// A locked dot: its padlock wiggles and a soft "nope" plays (no dead tap), with the "Not yet!" line when there is a voice.
function notYet(i) {
  const m = game.map;
  m.nope = i; m.nopeT = MAP.lockShake;
  sfx.nope(); voice.say('sh.lvl.locked');
}
// Where dot i is on screen, in css px (the bot taps there).
function dotCss(i) {
  const f = mapFit();
  return { x: (NODES[i].x * f.s + f.ox) * scale, y: (NODES[i].y * f.s + f.oy) * scale };
}
// A finger that slides moves the map where it pans (an upright screen); one that does not is a tap, on letting go.
const SLIDE = 14; // css px a finger moves before it is a slide: a child's tap wobbles
const fingers = new Map(); // every finger on the map, by pointer id: a resting thumb does not block a tap
let drag = null; // the id of the one finger that moves the map
const lift = (id) => { fingers.delete(id); if (drag === id) drag = null; };
const mapLayer = $('screen-map');
mapLayer.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  unlock();
  fingers.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, slid: false });
  mapLayer.setPointerCapture(e.pointerId);
});
mapLayer.addEventListener('pointermove', (e) => {
  const finger = fingers.get(e.pointerId);
  if (!finger) return;
  const f = mapFit(), m = game.map;
  if (!finger.slid && !(f.pans && Math.hypot(e.clientX - finger.x0, e.clientY - finger.y0) > SLIDE)) return;
  finger.slid = true;
  if (drag === null) drag = e.pointerId;
  if (drag === e.pointerId) {
    m.look = true;
    m.cam = mapFit({ x: f.cam.x - (e.clientX - finger.x) / scale / f.s, y: f.cam.y - (e.clientY - finger.y) / scale / f.s }).cam;
  }
  finger.x = e.clientX; finger.y = e.clientY;
});
mapLayer.addEventListener('pointerup', (e) => {
  const t = fingers.get(e.pointerId);
  if (!t) return;
  lift(e.pointerId);
  unlock();
  if (!t.slid && game.mode === 'map') mapTap(t.x0, t.y0);
});
for (const ev of ['pointercancel', 'lostpointercapture']) mapLayer.addEventListener(ev, (e) => lift(e.pointerId));

let heroGoing = 0; // the wait while the picked cat cheers
document.querySelectorAll('.hero-btn').forEach((b) => {
  voice.bindFocus(b, 'sh.hero.' + b.dataset.hero);
  const eye = () => { if (!heroGoing) game.eyed = b.dataset.hero; }; // the frame that lights up
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') eye(); });
  b.addEventListener('focus', eye);
  b.addEventListener('click', () => {
    if (heroGoing) return;
    eye();
    game.hero = b.dataset.hero;
    save.hero = game.hero;
    if (ltw.child) profiles.setCat(game.hero);
    persist();
    sfx.rooJump();
    if (!wood.on || STILL) { setMode('map'); return; }
    wood.it.pick(game.hero); wood.it.cheer(); // the cat cheers, then the map opens
    heroGoing = setTimeout(() => { heroGoing = 0; if (game.mode === 'start') setMode('map'); }, HERO_CHEER);
  });
});
$('change-hero').addEventListener('click', () => { sfx.click(); setMode('start'); });
// Slow / Fast is set per child in the grown-ups' panel (shared/settings.js) and read in loadSave; no game screen shows it.
$('card-levels').addEventListener('click', () => { sfx.click(); setMode('map'); });
$('card-next').addEventListener('click', () => {
  sfx.click();
  // after a boss the island is done: show the map, where the next island's first dot opens
  if (game.levelIdx + 1 < LEVELS.length && !LEVELS[game.levelIdx].boss) startLevel(game.levelIdx + 1, true);
  else setMode('map');
});

// ---------------------------------------------------------------- particles
function spawn(o) { game.parts.push(Object.assign({ life: 1, max: 1, vx: 0, vy: 0, g: 0, size: 4, rot: 0, vr: 0, kind: 'spark', color: '#fff' }, o)); }
function burstStars(x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 90 + Math.random() * 110;
    spawn({ kind: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 300, life: 0.7, max: 0.7, size: 7 + Math.random() * 4, color: i % 2 ? '#ffe14d' : '#ff9ad2', vr: 6 });
  }
}
function burstSparks(x, y, color, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    spawn({ kind: 'spark', x, y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80 - 20, life: 0.45, max: 0.45, size: 3.5, color });
  }
}
function puff(x, y) {
  for (let i = 0; i < 5; i++) spawn({ kind: 'puff', x: x + (Math.random() - 0.5) * 14, y, vx: (Math.random() - 0.5) * 60, vy: 10 + Math.random() * 20, life: 0.4, max: 0.4, size: 5 + Math.random() * 3, color: '#ffffff' });
}
// landing puff (polish round): dust kicked out both ways from the feet; a bigger landing kicks up more
function dust(x, y, big) {
  const th = THEMES[game.L.def.theme] || {}, color = th.style === 'sky' ? '#ffffff' : '#f6e6c4';
  const n = big ? 11 : 7, k = big ? 1.45 : 1;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    spawn({ kind: 'dust', x: x + side * (3 + Math.random() * 6), y: y - 2, vx: side * (40 + Math.random() * 70) * k, vy: -(15 + Math.random() * 45) * k, g: 160, life: 0.38, max: 0.38, size: (3.5 + Math.random() * 2.5) * k, color });
  }
}
// A landing from a jump or a fall: dust at the feet, a short squash and a soft thud. Never for a 1-tile step down;
// a ring gets a splash instead (water itself already splashes on the way in).
function land(p, drop, below) {
  if (drop < TUNING.landMinDrop) return;
  const x = p.x + p.w / 2, y = p.y + p.h, big = below >= TUNING.landBigDrop;
  p.landSq = TUNING.landSqS;
  if (p.riding && p.riding.ring) { splash(x, y); return; }
  dust(x, y, big);
  sfx.land(big);
}
// billabong splash: drops thrown up from the surface, and a plop
function splash(x, y) {
  for (let i = 0; i < 8; i++) spawn({ kind: 'drop', x: x + (Math.random() - 0.5) * 18, y, vx: (Math.random() - 0.5) * 140, vy: -120 - Math.random() * 140, g: 900, life: 0.6, max: 0.6, size: 3 + Math.random() * 2 });
  sfx.splash(x);
}
const CONF = ['#ff5d8f', '#ffd23f', '#4cc9f0', '#6be07a', '#b07bff', '#ff9a3c'];
function confetti(n) {
  for (let i = 0; i < n; i++) {
    spawn({
      kind: 'conf', x: game.cam.x + Math.random() * viewW, y: game.cam.y - 10 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 120, vy: 60 + Math.random() * 120, g: 40, life: 3.2, max: 3.2,
      size: 5 + Math.random() * 4, color: CONF[(Math.random() * CONF.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
    });
  }
}
function updateParts(dt) {
  const arr = game.parts;
  for (let i = arr.length - 1; i >= 0; i--) {
    const q = arr[i];
    q.life -= dt;
    if (q.life <= 0) { arr.splice(i, 1); continue; }
    q.vy += q.g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.rot += q.vr * dt;
    if (q.kind === 'conf') q.vx += Math.sin(q.rot * 2) * 40 * dt;
  }
}

// ---------------------------------------------------------------- physics
function moveX(L, p, dx) {
  p.x += dx;
  const y0 = Math.floor((p.y + 1) / T);
  const y1 = Math.floor((p.y + p.h - 1) / T);
  if (dx > 0) {
    const tx = Math.floor((p.x + p.w) / T);
    for (let ty = y0; ty <= y1; ty++) if (tileAt(L, tx, ty) === 1) { p.x = tx * T - p.w; p.vx = 0; break; }
  } else if (dx < 0) {
    const tx = Math.floor(p.x / T);
    for (let ty = y0; ty <= y1; ty++) if (tileAt(L, tx, ty) === 1) { p.x = (tx + 1) * T; p.vx = 0; break; }
  }
}

function moveY(L, p, dy) {
  const prevBottom = p.y + p.h;
  p.y += dy;
  p.onGround = false;
  p.riding = null;
  const x0 = Math.floor((p.x + 1) / T);
  const x1 = Math.floor((p.x + p.w - 1) / T);
  if (dy >= 0) {
    const ty = Math.floor((p.y + p.h) / T);
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(L, tx, ty);
      if (t === 1 || ((t === 2 || t === CRUMB) && prevBottom <= ty * T + 0.5)) {
        p.y = ty * T - p.h; p.vy = 0; p.onGround = true; break;
      }
    }
    // moving platforms, and the top of a swinging log: land on it and ride it (bouncing off the log made Roxy
    // hover and jitter over it)
    for (const pl of L.logs.length ? L.plats.concat(L.logs) : L.plats) {
      if (p.x + p.w > pl.x + 2 && p.x < pl.x + pl.w - 2 && p.vy >= 0 &&
          prevBottom <= pl.y + 4 + Math.abs(pl.dy) && p.y + p.h >= pl.y) {
        p.y = pl.y - p.h; p.vy = 0; p.onGround = true; p.riding = pl; break;
      }
    }
  } else {
    const ty = Math.floor(p.y / T);
    for (let tx = x0; tx <= x1; tx++) {
      if (tileAt(L, tx, ty) === 1) { p.y = (ty + 1) * T; p.vy = 0; break; }
    }
  }
}

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// A fall costs a heart. Out of hearts costs a life: hearts refill at the checkpoint.
// Out of lives: back to the map with a full set of lives (map.js loseLife).
function respawn(fromFall) {
  const p = game.p;
  if (fromFall) p.hearts--;
  if (p.hearts <= 0) {
    const r = loseLife(save.lives, TUNING.lives);
    save.lives = r.lives;
    persist();
    if (r.out) { outOfLives(); return; }
    p.hearts = TUNING.hearts;
    showBanner('\u{1F431} \u00D7 ' + save.lives);
  }
  p.x = p.cp.x; p.y = p.cp.y; p.vx = 0; p.vy = 0;
  p.inv = 1.5; p.stun = 0; p.riding = null; p.jumpsUsed = 1; p.rope = null; p.fling = false; p.climb = null; p.drain = null; p.slide = null;
  p.airTop = p.leaveY = p.y; p.landSq = 0; zoomOff(p);
  rooOff(p); dolphinOff(p); opalOff(p); dropBoom(p); helmetOff(p); // a fall takes the kangaroo or dolphin suit, the opal, the boomerang and the helmet too
  resetCrumbs(game.L.crumbs, game.L.tiles); // the ledges are whole again for the next try
  for (const r of game.L.ropes) if (r.kind) mendRoot(r); // and a cave's snapped roots grow back
  game.flash = 1;
  if (game.buddy) { snapBuddy(game.buddy, p); burstStars(game.buddy.x, game.buddy.y - 14, 6); } // it fell in after the cat: back beside it with a puff of stars
  sfx.respawn();
  game.cam.x = Math.max(0, Math.min(game.L.nx * T - viewW, p.x - viewW * 0.4));
}

// A gumnut, picked up by the cat or grabbed by the boomerang.
function collectNut(it) {
  it.got = true;
  game.collected++;
  { const r = addNut(save.nuts); save.nuts = r.nuts; if (r.life) oneMoreLife(it.x, it.y); }
  sfx.collect();
  burstSparks(it.x, it.y, '#7fdcff', 7);
}

// The boomerang in flight: knocks out critters (never a boss), grabs gumnuts, comes back to the cat.
function updateFly(L, p, dt) {
  const f = game.fly;
  if (stepBoom(f, p.x + p.w / 2, p.y + p.h / 2, dt)) { game.fly = null; sfx.boomCatch(); return; }
  for (const e of L.enemies) {
    if (!e.alive || !boomHits(f, e)) continue;
    e.alive = false;
    burstStars(e.x + e.w / 2, e.y + e.h / 2, 9);
    sfx.stomp(e.x + e.w / 2);
  }
  for (const it of L.items) if (!it.got && boomHits(f, { x: it.x - 11, y: it.y - 11, w: 22, h: 22 })) collectNut(it);
}

// A knock or a fall loses the boomerang, flying or held.
function dropBoom(p) {
  if (game.fly) { puff(game.fly.x, game.fly.y); game.fly = null; }
  loseBoom(p);
  updateTouchVisibility();
}

// A 1-up or a 50th gumnut: one more life (capped at MAP.livesMax), saved at once.
function oneMoreLife(x, y) {
  save.lives = gainLife(save.lives);
  persist();
  sfx.oneUp();
  voice.say('sh.oneup');
  burstStars(x, y, 10);
  showBanner('\u{1F431} \u00D7 ' + save.lives);
}

function outOfLives() {
  game.mode = 'out';
  game.outT = 0;
  game.flash = 1;
  game.map.node = game.map.at = Math.min(game.levelIdx, openTo() - 1);
  updateTouchVisibility();
  showBanner('Oh no!');
}

// A knock throws the cat back and up, away from what hit it. On a crane container it only flinches: a knock there
// never throws the cat off into the harbour (a heart, not a heart and a fall).
function knockBack(p, fromX) {
  if (p.riding && p.riding.crane) { p.vx = 0; p.vy = 0; return; }
  p.vx = (p.x + p.w / 2 < fromX ? -1 : 1) * 240;
  p.vy = -330;
  p.onGround = false;
}

function hurt(fromX) {
  const p = game.p;
  if (p.inv > 0 || opalOn(p)) return; // nothing hurts a shimmering cat
  if (p.boom) dropBoom(p); // a knock loses the boomerang
  if (p.helmet) { helmetOff(p); puff(p.x + p.w / 2, p.y); } // and the helmet
  zoomOff(p); // a knock ends a zoom
  if (rooTakesHit(p) || dolphinTakesHit(p)) { // the kangaroo or dolphin suit takes the knock: no heart lost
    sfx.rooOff();
    p.rope = null; p.fling = false;
    p.inv = 1.6; p.stun = 0.28;
    knockBack(p, fromX);
    for (let k = 0; k < 3; k++) puff(p.x + p.w / 2 + (k - 1) * 10, p.y + 10 + k * 6);
    return;
  }
  p.hearts--;
  sfx.hurt();
  if (p.hearts <= 0) { voice.say('sh.fall'); respawn(false); return; }
  voice.say('sh.hurt');
  p.rope = null; p.fling = false; // a knock lets go of a rope
  p.inv = 1.6; p.stun = 0.28;
  knockBack(p, fromX);
  burstSparks(p.x + p.w / 2, p.y + 8, '#ff7a99', 6);
}

function updatePlatforms(L, dt) {
  for (const pl of L.plats) {
    if (pl.crane) { stepCrane(pl, game.p.riding === pl, dt); continue; } // waits for the cat, swings it across (fremantle.js)
    if (pl.ferry) { stepFerry(pl, game.t); continue; } // waits at each jetty, sails between (rottnest.js)
    if (pl.ring) { stepRing(pl, game.t); continue; } // bobs on the swell (cottesloe.js)
    const px = pl.x, py = pl.y;
    const k = 0.5 * (1 - Math.cos(game.t * pl.w0));
    if (pl.kind === 'h') pl.x = pl.x0 + pl.range * k;
    else pl.y = pl.y0 - pl.range * k;
    pl.dx = pl.x - px;
    pl.dy = pl.y - py;
  }
}

function updateEnemies(L, dt) {
  for (const e of L.enemies) {
    if (!e.alive) continue;
    e.t += dt;
    if (e.type === 'bee') {
      e.x = e.bx + Math.sin(e.t * 0.9 + e.ph) * TUNING.beeDriftX * L.beeMul;
      e.y = e.by + Math.sin(e.t * 2.1 + e.ph) * TUNING.beeDriftY * L.beeMul;
      e.dir = Math.cos(e.t * 0.9 + e.ph) >= 0 ? 1 : -1;
    } else {
      const sp = (e.type === 'pine' ? TUNING.pineSpeed : TUNING.blobSpeed) * L.critterMul;
      e.x += e.dir * sp * dt;
      if (e.type === 'pine') e.rot += e.dir * sp * dt / 12;
      const front = e.dir > 0 ? e.x + e.w : e.x;
      const midTy = Math.floor((e.y + e.h / 2) / T);
      if (tileAt(L, Math.floor(front / T), midTy) === 1) {
        e.dir *= -1; e.x += e.dir * 2;
      } else if (tileAt(L, Math.floor((front + e.dir * 2) / T), Math.floor((e.y + e.h + 4) / T)) === 0) {
        e.dir *= -1;
      }
    }
  }
}

// Cottesloe Terraces (terraces.js): sunbathers, umbrellas, sandwiches, thrown chips, seagulls, beach balls.
function updateTerraces(L, p, dt) {
  for (const b of L.bathers) stepBather(b, dt);
  for (const u of L.umbs) stepUmbrella(u, dt);
  for (const sw of L.sandwiches) stepSandwich(sw, dt);
  for (const k of L.baskets) if (k.pop > 0) k.pop = Math.max(0, k.pop - dt * 2);
  for (const d of L.drains) if (d.used > 0) d.used = Math.max(0, d.used - dt);
  const ch = game.chips;
  if (ch) {
    const r = stepChips(ch, dt, (x) => floorAt(L, x, ch.y));
    if (r === 'land') puff(ch.x + ch.w / 2, ch.y + ch.h);
    if (r === 'gone' || ch.y > L.ny * T) game.chips = null;
  }
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  for (const m of L.gulls) { // a gull on a crane's jib aims where the crane will carry the cat by mid-swoop
    const lead = m.jib && p.riding && p.riding.crane ? craneLead(p.riding, m.swoopS / 2) : 0;
    const r = stepGull(m, cx + lead, cy, game.chips, dt);
    if (r === 'warn' || r === 'decoy') sfx.gullCall(m.x); else if (r === 'swoop') sfx.magSwoop(m.x);
  }
  for (const sp of L.spawners) { // only rolls balls while the cat is near (a screen or so)
    if (Math.abs(sp.x - cx) > viewW * 1.1) { sp.t = 0; continue; }
    const b = stepSpawner(sp, dt);
    if (b) { b.x0 = b.x; L.balls.push(b); }
  }
  for (let i = L.balls.length - 1; i >= 0; i--) {
    const b = L.balls[i];
    stepBall(b, dt, (x) => floorAt(L, x, b.y));
    if (b.y > L.ny * T + 40 || b.x0 - b.x > 26 * T || tileAt(L, Math.floor((b.x - b.r) / T), Math.floor(b.y / T)) === 1) { puff(b.x, b.y); L.balls.splice(i, 1); }
  }
}

// The ladder whose top the cat stands on (to climb down it), or null.
function ladderTop(L, p) {
  if (!p.onGround) return null;
  const cx = p.x + p.w / 2;
  for (const ld of L.ladders) if (cx >= ld.x + TUNING.climbIn && cx <= ld.x + T - TUNING.climbIn && Math.abs(p.y + p.h - ld.top) < 2) return ld;
  return null;
}

// Ladders, drains and stumps: true while one of them moves the cat this step (step() then skips the run and jump).
function updateClimb(L, p, dt, celebrating) {
  if (!L.ladders.length && !L.drains.length && !L.stumps.length) return false;
  if (p.drain) {
    if (stepDrain(p, dt) === 'out') { sfx.drainOut(); puff(p.x + p.w / 2, p.y + p.h / 2); p.airTop = p.leaveY = p.y; }
    return true;
  }
  if (celebrating || p.rope || p.wet) { p.climb = null; return false; }
  const up = upHeld(), down = downHeld();
  if (!p.climb) {
    if (p.stun > 0) return false;
    const d = down ? drainAt(L.drains, p) : null;
    if (d) { enterDrain(p, d); p.buffer = 0; p.riding = null; sfx.drainIn(); puff(d.x + d.w / 2, d.y); return true; }
    const s = down && L.def.cave ? stumpAt(L.stumps, p) : null; // down a hollow stump into the cave, behind the dark circle
    if (s) { p.vx = 0; p.buffer = 0; game.iris = newIris(() => enterCave(s)); sfx.drainIn(); puff(s.x + s.w / 2, s.y); return true; }
    const ld = up ? ladderAt(L.ladders, p) : down ? ladderTop(L, p) : null;
    if (!ld) return false;
    p.climb = ld; p.buffer = 0; p.gliding = false; p.boost = false; p.riding = null; p.coyote = 0;
    if (down) p.y += 2;
  }
  if (p.buffer > 0 && jumpOffHeld()) { // Space or pad A: jump off the ladder
    p.climb = null; p.vy = JUMP_V; p.buffer = 0; p.jumpsUsed = 1; p.onGround = false;
    sfx.jump();
    return false;
  }
  p.buffer = 0;
  const dir = up ? -1 : down ? 1 : 0;
  const r = climbStep(p, p.climb, dir, dt);
  p.onGround = false; p.jumpsUsed = 0;
  if (r === 'top' || r === 'bottom') { p.climb = null; p.onGround = true; }
  else if (!ladderAt(L.ladders, p)) p.climb = null;
  if (dir && Math.floor(p.t * 6) !== Math.floor((p.t - dt) * 6)) sfx.climb();
  p.airTop = p.leaveY = p.y;
  return true;
}

// The Pirate Ship's slide: true while it moves the cat this step (step() then skips the run and jump).
function updateSlide(L, p, dt, celebrating) {
  if (p.slide) {
    if (stepSlide(p, dt) === 'out') { p.fling = true; p.jumpsUsed = 1; p.boost = true; puff(p.x + p.w / 2, p.y + p.h); }
    p.airTop = p.leaveY = p.y;
    return true;
  }
  if (!L.slides.length || celebrating || p.rope || p.wet || p.climb || p.drain) return false;
  const s = slideAt(L.slides, p);
  if (!s) return false;
  enterSlide(p, s); p.riding = null; p.buffer = 0; p.gliding = false; p.coyote = 0; zoomOff(p);
  sfx.slide();
  return true;
}

function step(dt) {
  if (game.mode === 'out') {
    game.outT += dt;
    if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 1.5);
    updateParts(dt);
    if (game.outT >= MAP.outPause) setMode('map');
    return;
  }
  if (game.iris) { // the dark circle into or out of a cave: the cat waits; the rooms swap while it is shut (cave.js)
    game.t += dt;
    updateParts(dt);
    const r = stepIris(game.iris, dt);
    if (r === 'swap') game.iris.act();
    else if (r === 'done') game.iris = null;
    return;
  }
  game.t += dt;
  const L = game.L;
  const p = game.p;
  const heroId = game.hero || 'batman';
  const celebrating = game.mode === 'celebrate' || game.mode === 'card';
  p.t += dt;
  if (game.buddy) { // the buddy turns into whatever the hero turns into, with a puff of stars (hero.js dressBuddy)
    const ch = dressBuddy(game.buddy, p);
    if (ch === 'on') burstStars(game.buddy.x, game.buddy.y - 24, 8);
    else if (ch === 'off') puff(game.buddy.x, game.buddy.y - 12);
  }
  if (game.mode === 'play') {
    if (game.buddy && game.buddy.hint && !game.buddySaid) { game.buddySaid = true; voice.say('sh.buddy.' + buddyOf(heroId), { prio: 2 }); }
    if (game.levelIdx === 0 && !game.moved) { game.idleT += dt; if (game.idleT >= 4) { game.moved = true; voice.say('sh.tip.jump'); } }
  }
  if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 2.5);

  updatePlatforms(L, dt);
  updateEnemies(L, dt);
  for (const lg of L.logs) { const ox = lg.x, oy = lg.y; updateLog(lg, game.t); lg.dx = lg.live ? lg.x - ox : 0; lg.dy = lg.live ? lg.y - oy : 0; lg.live = true; } // dx, dy: a cat standing on it rides along
  for (const r of L.ropes) { updateRope(r, game.t); if (r.cool > 0) r.cool -= dt; }
  if (L.boss) {
    const b = L.boss;
    updateBoss(b, dt, p.x + p.w / 2);
    // the swan's wing gust pushes the cat back (never a heart); a honk is its tell before a glide
    const gv = bossGust(b, p);
    if (gv && game.mode === 'play') moveX(L, p, gv * dt);
    if (b.state !== b.heard && b.alive && b.kind === 'swan') {
      const bx = b.x + b.w / 2;
      if (b.state === 'flap') sfx.gust(bx); else if (b.state === 'honk') sfx.honk(bx); else if (b.state === 'glide') sfx.magSwoop(bx);
      else if (b.state === 'tired' && b.heard === 'glide') { splash(b.x + b.w / 2, b.groundY); }
      b.heard = b.state;
    }
  }
  for (const k of L.kookas) { // kookaburras: laugh and drop gumnuts as the cat comes
    const d = stepKooka(k, p.x + p.w / 2, dt);
    if (d) { L.items.push({ ...newDrop(d.x, d.y), got: false, ph: 0, fall: true }); sfx.kookaLaugh(k.x); }
  }
  for (const g of L.glows) if (stepGlow(g, p.x + p.w / 2, p.y + p.h / 2, dt)) sfx.glow(g.x); // glow-worms wake as the cat comes
  for (const b of L.boabs) stepBoab(b, p, dt); // the boab's hollow opens up as the cat comes close
  for (const q of L.quokkas) { // quokkas: the first time the cat reaches one, it smiles for a selfie and gives a gumnut
    if (stepQuokka(q, p.x + p.w / 2, p.y + p.h / 2, dt) !== 'selfie') continue;
    L.gifts.push(newGift('nut', q.x + q.face * 14, q.y - q.hop - 15)); // out of its paw
    game.flash = Math.max(game.flash, 0.35); // the camera flash
    sfx.selfie(q.x);
  }
  for (const tr of L.tramps) { // the kangaroo on its trampoline: a heart for the cat, then away over the cliff
    const r = tr.roo;
    if (r.state === 'hop' || r.state === 'gave') r.y = rooMatY(tr);
    if (stepRooFriend(r, p.x + p.w / 2, p.y + p.h / 2, dt, (x, y) => floorAt(L, x, y), game.cam.x + viewW) === 'give') { L.gifts.push(newGift('heart', r.x - 4, r.y - 18)); sfx.boomThrow(); }
  }
  for (let i = L.gifts.length - 1; i >= 0; i--) { // presents on their way over: they always arrive
    const gf = L.gifts[i];
    if (!stepGift(gf, p.x + p.w / 2, p.y + p.h / 2, dt)) continue;
    L.gifts.splice(i, 1);
    if (gf.kind === 'nut') collectNut(gf);
    else { // with four hearts already there is none to add: the pickup sound and pop all the same
      if (gainHeart(p)) sfx.oneUp(); else sfx.collect();
      p.heartPop = 1; burstSparks(gf.x, gf.y, '#ff7a99', 8);
    }
  }
  if (p.heartPop > 0) p.heartPop = Math.max(0, p.heartPop - dt);
  for (const m of L.mermaids) { // the mermaid: the first time the cat reaches her, she smiles, waves and gives a seaweed flower
    if (stepMermaid(m, p.x + p.w / 2, p.y + p.h / 2, dt) !== 'wave') continue;
    L.items.push({ ...newDrop(m.x + 14, m.y - m.h - 16), got: false, ph: 0, fall: true, weed: true });
    sfx.mermaid(m.x);
    burstStars(m.x, m.y - m.h, 6);
  }
  for (const s of L.sharks) stepShark(s, dt); // sharks cruise along the net (cottesloe.js)
  for (const s of L.leapers) stepLeaper(s, game.t); // and one leaps across its gap now and then
  for (const it of L.items) {
    if (!it.fall || it.landed || it.got) continue;
    stepDrop(it, dt, (x, y) => floorAt(L, x, y));
    if (it.y > L.ny * T) it.got = true; // over a pit: gone (never counted)
  }
  for (const m of L.mags) { // magpies: call and flap, then swoop at where the cat is
    const r = stepMagpie(m, p.x + p.w / 2, p.y + p.h / 2, dt);
    if (r === 'warn') sfx.magWarn(m.x); else if (r === 'swoop') sfx.magSwoop(m.x);
  }

  if (L.ladders.length || L.gulls.length || L.spawners.length || L.bathers.length || L.umbs.length || L.baskets.length) updateTerraces(L, p, dt);

  for (const z of L.zooms) stepZoom(z, dt);
  const wasGround = p.onGround; // landing puff: the step the cat lands

  // carried by a moving platform
  if (p.riding) { p.x += p.riding.dx; p.y += p.riding.dy; }
  p.prevBottom = p.y + p.h; // where the feet were before this step's move (sunbathers, balls, umbrellas)
  const onCrane = p.riding && p.riding.crane ? p.riding : null; // held on the roof while the crane swings
  const onFerry = p.riding && p.riding.ferry ? p.riding : null; // its rails hold the cat on deck while it sails

  // input
  let dir = 0;
  if (!celebrating && p.stun <= 0) {
    if (LEFT_KEYS.some((c) => keys.has(c)) || touch.left || pad.held('left')) dir -= 1;
    if (RIGHT_KEYS.some((c) => keys.has(c)) || touch.right || pad.held('right')) dir += 1;
  }
  if ((jumpPressed || dir !== 0) && !celebrating) game.moved = true; // any input: no tip
  if (jumpPressed && !celebrating) p.buffer = BUFFER;
  jumpPressed = false;
  // boomerang: throw it, fly it, catch it
  if (throwPressed && !celebrating && canThrow(p, game.fly)) { game.fly = throwBoom(p); sfx.boomThrow(); }
  else if (throwPressed && !celebrating && p.chips && !game.chips) { game.chips = throwChips(p); sfx.chipsThrow(); updateTouchVisibility(); }
  throwPressed = false;
  if (game.fly) updateFly(L, p, dt);
  if (p.stun > 0) p.stun -= dt;
  if (p.inv > 0) p.inv -= dt;
  if (tickOpal(p, dt)) sfx.opalEnd();
  tickZoom(p, dt);
  if (opalOn(p) && !celebrating) { // the shimmer leaves a trail of opal-coloured sparks
    p.trail -= dt;
    if (p.trail <= 0) { p.trail = 0.05; spawn({ kind: 'spark', x: p.x + p.w / 2 + (Math.random() - 0.5) * 16, y: p.y + 6 + Math.random() * 18, vx: -p.facing * 30, vy: -20, life: 0.5, max: 0.5, size: 3.5, color: OPAL_C[Math.floor(Math.random() * OPAL_C.length)] }); }
  }

  // billabong: the cat swims while its middle is in the water; falling in, the splash slows it
  const wet = !p.rope && inWater(L.water, p);
  if (wet && !p.wet) { splashIn(p); splash(p.x + p.w / 2, surfaceAt(L.water, p.x + p.w / 2)); }
  p.wet = wet;
  if (!wet) p.air = TUNING.airS; // out of the water: a full breath
  if (wet || p.rope) zoomOff(p); // water or a rope ends a zoom
  const zt = zoomTarget(p); // a zoom pad's push holds the speed for a moment, whatever is held
  const target = zt !== null ? zt : dir * runSpeed(p) * (wet ? swimShare(p) : 1); // a dolphin swims fast
  tickFlip(p, dt);
  const accel = (p.onGround ? 2600 : 1700) * dt;
  if (p.onGround) p.fling = false;
  if (p.fling && dir === 0) {
    // flung off a rope with nothing held: keep the swing's speed until landing
  } else if (p.stun <= 0) {
    if (p.vx < target) p.vx = Math.min(target, p.vx + accel * (dir === 0 ? 1.2 : 1));
    else if (p.vx > target) p.vx = Math.max(target, p.vx - accel * (dir === 0 ? 1.2 : 1));
  } else {
    p.vx *= 0.96;
  }
  if (dir !== 0) p.facing = dir;

  // rope swing: holding on, the rope carries the cat; a jump press lets go with the rope's swing
  if (p.rope) {
    const r = p.rope;
    const held = r.kind && !celebrating ? holdRoot(r, dt) : null; // a cave root: grey ones snap, the reeling one pulls up
    if (held === 'snap') { // dropped with the root's swing, no hop; it grows back after a fall
      p.vx = r.vx; p.vy = Math.max(r.vy, 0); p.rope = null; p.jumpsUsed = 1; p.fling = true;
      sfx.rootSnap();
      for (let k = 0; k < 6; k++) spawn({ kind: 'conf', x: r.x, y: r.y - k * 12, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80, g: 700, life: 1, max: 1, size: 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, color: '#a9a49c' });
    } else if (held === 'top') { // up through the hole in the roof: out of the cave
      hangRope(r, p);
      if (!game.iris) game.iris = newIris(exitCave);
    } else if (p.buffer > 0 && !celebrating) {
      releaseRope(r, p);
      p.rope = null; p.buffer = 0; p.jumpsUsed = 1; p.boost = true; p.fling = true; // Batman keeps their air jump
      sfx.ropeLetGo();
    } else {
      hangRope(r, p);
      p.buffer = 0;
      if (Math.abs(r.vx) > 20) p.facing = Math.sign(r.vx);
    }
  }

  if (updateSlide(L, p, dt, celebrating)) {
    // riding the Pirate Ship's slide: it moves the cat (pirate.js)
  } else if (updateClimb(L, p, dt, celebrating)) {
    // on a ladder or in a drain tunnel: it moves the cat (terraces.js), not the run and jump
  } else if (!p.rope && wet) {
    // swimming: hold jump to swim up, let go to sink; rising to the surface with jump held leaps out
    p.coyote = 0; p.buffer = 0; p.gliding = false; p.boost = false;
    const surf = surfaceAt(L.water, p.x + p.w / 2);
    if (saltAt(L.water, p.x + p.w / 2, p.y + p.h / 2)) { // salt lake: the cat floats on top; a jump press jumps out
      if (floatStep(p, jumpHeld && !celebrating, surf, dt) === 'jump') { splash(p.x + p.w / 2, surf); sfx.jump(); }
    } else if (swimStep(p, jumpHeld && !celebrating, surf, dt) === 'leap') {
      splash(p.x + p.w / 2, p.y + 4);
      if (p.dolphin) { dolphinJump(p, true); sfx.dolphinJump(); } // a dolphin leaps high out of the sea with a backflip
    }
    // breath clock: 10 s with the head under, then a heart (or a suit) goes and the cat pops up out of the water
    if (!celebrating && breathStep(p, headUnder(p, surf), dt) === 'out') {
      hurt(p.x + p.w / 2);
      if (game.mode === 'out') return;
      // pop up (not after the last heart: respawn() has already moved the cat out of the water)
      if (inWater(L.water, p)) { p.vx = 0; p.vy = TUNING.swimLeapV; p.boost = true; p.dip = 0; splash(p.x + p.w / 2, surf); }
    }
    p.trail -= dt;
    if (p.trail <= 0) { p.trail = 0.35; spawn({ kind: 'bubble', x: p.x + p.w / 2 + p.facing * 8, y: p.y + 6, vx: 0, vy: -45, life: 0.8, max: 0.8, size: 3 }); }
    moveX(L, p, p.vx * dt);
    moveY(L, p, p.vy * dt);
  } else if (!p.rope) {
  // zoom pad: shoots the cat forward with a hop (a jump pressed on it this step still jumps, at the zoom's speed)
  if (!celebrating) for (const z of L.zooms) {
    if (!zoomCat(z, p)) continue;
    p.coyote = COYOTE; p.jumpsUsed = 0;
    sfx.zoom();
    burstSparks(p.x + p.w / 2, z.y - 2, '#ffe14d', 8);
    break;
  }
  // jump
  if (p.onGround) { p.coyote = COYOTE; p.jumpsUsed = 0; } else {
    p.coyote -= dt;
    if (p.coyote <= 0 && p.jumpsUsed === 0) p.jumpsUsed = 1;
  }
  p.buffer -= dt;
  if (p.buffer > 0 && p.stun <= 0) {
    if (p.coyote > 0) {
      p.vy = groundJumpV(p); p.coyote = 0; p.buffer = 0; p.jumpsUsed = 1; p.onGround = false; p.riding = null;
      if (p.dolphin) { dolphinJump(p, false); sfx.dolphinJump(); } // a high backflip (cottesloe.js)
      else if (p.roo) sfx.rooJump(); else sfx.jump();
    } else if (airJump(heroId, p)) {
      p.buffer = 0;
      sfx.airJump();
      puff(p.x + p.w / 2, p.y + p.h);
    }
  }

  // gravity (variable jump height: stronger gravity if jump released while rising)
  // (a trampoline bounce always flies full height: p.boost lasts until the cat starts to fall)
  if (p.vy >= 0) p.boost = false;
  const gm = p.vy < 0 && !jumpHeld && !p.boost ? 2.4 : 1;
  p.vy = Math.min(MAXFALL, p.vy + GRAV * gm * dt);
  airControl(heroId, p, jumpHeld && !celebrating, dt);
  if (p.gliding) {
    p.trail -= dt;
    if (p.trail <= 0) { p.trail = 0.06; spawn({ kind: 'spark', x: p.x + p.w / 2 - p.facing * 6, y: p.y + 6, vx: -p.facing * 20, vy: 20, life: 0.5, max: 0.5, size: 3.5, color: Math.random() < 0.5 ? '#ffe14d' : '#ff9ad2' }); }
  }

  moveX(L, p, p.vx * dt);
  if (onCrane && p.vy >= 0) keepOnRoof(onCrane, p);
  if (onFerry && p.vy >= 0) keepOnDeck(onFerry, p); // a jump (rising) clears the rail
  for (const pl of L.plats) if (pl.ferry) jettyGate(pl, p); // the jetty gate is shut while the ferry is away
  moveY(L, p, p.vy * dt);

  // catch a rope: any cat in the air that touches the handle holds on (jump presses before the catch are dropped)
  if (!celebrating) for (const r of L.ropes) {
    if (!canGrab(r, p)) continue;
    p.rope = r; p.buffer = 0; p.coyote = 0; p.boost = false; p.fling = false; p.gliding = false; p.riding = null;
    hangRope(r, p);
    sfx.ropeGrab();
    break;
  }
  } // !p.rope

  // landing puff (polish round): drop = from the top of the jump or fall; below = how far under the take-off point
  if (p.onGround) {
    if (!wasGround && !celebrating && !p.wet && !p.rope) land(p, p.y - p.airTop, p.y - p.leaveY);
    p.airTop = p.leaveY = p.y;
  } else p.airTop = Math.min(p.airTop, p.y);
  if (p.landSq > 0) p.landSq = Math.max(0, p.landSq - dt);

  // Cottesloe Terraces: landing on a basket pops it open; landing on an umbrella's canopy bounces the cat high
  if (!celebrating) {
    for (const k of L.baskets) {
      const sw = landBasket(k, p);
      if (sw) { L.sandwiches.push(sw); sfx.basketPop(k.x + k.w / 2); burstStars(k.x + k.w / 2, k.y, 6); }
    }
    for (const u of L.umbs) {
      if (!landUmbrella(u, p)) continue;
      p.jumpsUsed = 1; p.coyote = 0; p.riding = null; p.gliding = false;
      sfx.umbrella(u.x + u.w / 2);
      burstSparks(p.x + p.w / 2, u.y, '#ffd23f', 8);
    }
  }

  // crumbly ledges: landing starts a shake; dropped tiles fall as chunks and come back later
  if (p.onGround && !p.riding) {
    const ty = Math.floor((p.y + p.h + 1) / T);
    for (let tx = Math.floor((p.x + 1) / T); tx <= Math.floor((p.x + p.w - 1) / T); tx++) {
      if (tileAt(L, tx, ty) === CRUMB) touchCrumb(L.crumbs, ty * L.nx + tx);
    }
  }
  const inSpot = (i) => overlap(p, { x: (i % L.nx) * T, y: Math.floor(i / L.nx) * T - 2, w: T, h: T + 2 });
  for (const i of stepCrumbs(L.crumbs, L.tiles, dt, inSpot)) {
    const cx = (i % L.nx) * T, cy = Math.floor(i / L.nx) * T;
    for (let k = 0; k < 4; k++) spawn({ kind: 'chunk', x: cx + 4 + k * 8, y: cy + 6, vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 60, g: 900, life: 1, max: 1, size: 7 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8 });
  }

  if (celebrating && p.onGround) { p.vy = -380; p.onGround = false; }

  // opal rescue jump: a lit cat falling into a pit is thrown back up out of it
  if (!p.rope && !p.wet && opalRescue(p, (L.ny - 3) * T)) { sfx.opalRescue(); burstStars(p.x + p.w / 2, p.y + p.h, 8); }

  // fell off the bottom: back to the checkpoint, one heart lost
  if (p.y > L.ny * T + 70) { voice.say('sh.fall'); respawn(true); if (game.mode === 'out') return; }
  if (p.onGround) p.flip = 0; // landed: any backflip is over

  // sharks: never stomped; a touch costs a heart (or the dolphin suit)
  if (!celebrating) for (const s of L.sharks) if (sharkTouches(s, p)) { hurt(s.x + s.w / 2); if (game.mode === 'out') return; break; }
  if (!celebrating) for (const s of L.leapers) if (leaperTouches(s, p)) { hurt(s.x); if (game.mode === 'out') return; break; }

  // collectibles
  const pc = { x: p.x - 4, y: p.y - 4, w: p.w + 8, h: p.h + 8 };
  for (const it of L.items) {
    if (it.got) continue;
    if (pc.x < it.x + 11 && pc.x + pc.w > it.x - 11 && pc.y < it.y + 11 && pc.y + pc.h > it.y - 11) collectNut(it);
  }
  for (const sw of L.sandwiches) if (takeSandwich(sw, p)) collectNut(sw); // a picnic basket's sandwich is a gumnut
  // chips to throw at the seagulls (one bag held at a time)
  for (const ch of L.chipsItems) {
    if (ch.got || p.chips) continue;
    if (pc.x < ch.x + 14 && pc.x + pc.w > ch.x - 14 && pc.y < ch.y + 14 && pc.y + pc.h > ch.y - 14) {
      ch.got = true; p.chips = true;
      p.chipsFrom = { x: ch.x, y: ch.y, t: game.t }; // it flies into the paw: no star burst, or it reads as a coin collected
      sfx.boomCatch();
      updateTouchVisibility();
    }
  }
  // boomerangs to pick up
  for (const b of L.booms) {
    if (b.got) continue;
    const R = TUNING.boomItemR;
    if (pc.x < b.x + R && pc.x + pc.w > b.x - R && pc.y < b.y + R && pc.y + pc.h > b.y - R && takeBoom(b, p)) {
      sfx.boomCatch();
      burstStars(b.x, b.y, 8);
      updateTouchVisibility();
    }
  }
  // bike helmets: block magpie swoops until a knock or a fall (magpie.js)
  for (const h of L.helmets) {
    if (h.got) continue;
    const R = TUNING.helmetR;
    if (pc.x < h.x + R && pc.x + pc.w > h.x - R && pc.y < h.y + R && pc.y + pc.h > h.y - R && takeHelmet(h, p)) {
      sfx.helmetOn();
      burstStars(h.x, h.y, 8);
    }
  }
  // 1-ups
  for (const u of L.ups) {
    if (u.got) continue;
    const R = TUNING.goldR;
    if (pc.x < u.x + R && pc.x + pc.w > u.x - R && pc.y < u.y + R && pc.y + pc.h > u.y - R) { u.got = true; oneMoreLife(u.x, u.y); }
  }
  // kangaroo coins: the cat dresses as a kangaroo until hurt (roo.js)
  for (const c of L.roos) {
    if (c.got) continue;
    const R = TUNING.rooCoinR;
    if (pc.x < c.x + R && pc.x + pc.w > c.x - R && pc.y < c.y + R && pc.y + pc.h > c.y - R && takeRooCoin(c, p)) {
      sfx.rooOn();
      burstStars(c.x, c.y, 10);
    }
  }
  // dolphins: the cat becomes a dolphin until hurt (cottesloe.js)
  for (const c of L.dolphins) {
    if (c.got) continue;
    const R = TUNING.dolCoinR;
    if (pc.x < c.x + R && pc.x + pc.w > c.x - R && pc.y < c.y + R && pc.y + pc.h > c.y - R && takeDolphin(c, p)) {
      sfx.dolphinOn();
      burstSparks(c.x, c.y, '#7fe8ff', 10);
      burstStars(c.x, c.y, 6);
    }
  }
  // opals: about 10 s of shimmer (opal.js)
  for (const o of L.opals) {
    if (o.got) continue;
    const R = TUNING.opalR;
    if (pc.x < o.x + R && pc.x + pc.w > o.x - R && pc.y < o.y + R && pc.y + pc.h > o.y - R && takeOpal(o, p)) {
      sfx.opalOn();
      burstSparks(o.x, o.y, '#7fe8ff', 8); burstSparks(o.x, o.y, '#ff9ad2', 8);
    }
  }
  // gold coins: saved the moment they are found, so running out of lives never loses one
  for (const g of L.golds) {
    if (g.got) continue;
    const R = TUNING.goldR;
    if (pc.x < g.x + R && pc.x + pc.w > g.x - R && pc.y < g.y + R && pc.y + pc.h > g.y - R) {
      g.got = true;
      burstSparks(g.x, g.y, '#ffd23f', 14);
      if (g.had) sfx.collect();
      else { save.gold[game.levelIdx] = (save.gold[game.levelIdx] | 0) | g.bit; persist(); sfx.checkpoint(); voice.say('sh.gold'); }
    }
  }

  // springs
  for (const s of L.springs) {
    if (s.cool > 0) s.cool -= dt;
    if (s.squash > 0) s.squash -= dt * 3;
    const r = { x: s.x + 2, y: s.y + 10, w: T - 4, h: T - 10 };
    if (s.cool <= 0 && p.vy >= 0 && overlap(p, r)) {
      // full height without the jump button held (p.boost), like the trampoline: Roxy has no second jump,
      // so a short bounce left them no way up to the spring's cloud
      p.vy = TUNING.springV; p.onGround = false; p.jumpsUsed = 1; p.coyote = 0; p.riding = null; p.boost = true;
      s.squash = 1; s.cool = 0.3;
      sfx.spring();
      burstSparks(s.x + 16, s.y + 6, '#ff9ad2', 6);
    }
  }

  // roo trampolines: running or landing on the mat sends the cat high up (Batman keeps their air jump)
  for (const tr of L.tramps) {
    if (tr.cool > 0) tr.cool -= dt;
    if (tr.squash > 0) tr.squash -= dt * 2.5;
    const r = { x: tr.x + 4, y: tr.y + T - 10, w: tr.w - 8, h: 10 };
    if (tr.cool <= 0 && p.vy >= 0 && overlap(p, r)) {
      p.vy = TUNING.trampV; p.onGround = false; p.jumpsUsed = 1; p.coyote = 0; p.riding = null; p.boost = true;
      tr.squash = 1; tr.cool = TUNING.trampCool;
      sfx.tramp();
      burstSparks(p.x + p.w / 2, tr.y + T - 4, '#ffd23f', 8);
    }
  }

  // checkpoints
  for (const c of L.checks) {
    if (c.pop > 0) c.pop -= dt;
    if (!c.active && overlap(p, { x: c.x - 4, y: c.y - 2 * T, w: T + 8, h: 3 * T })) {
      c.active = true; c.pop = 0.6;
      p.cp = { x: c.x + 5, y: c.y + T - p.h };
      sfx.checkpoint();
      voice.say('sh.checkpoint');
      burstStars(c.x + 16, c.y - 20, 8);
    }
  }

  // enemies
  if (!celebrating) {
    for (const e of L.enemies) {
      if (!e.alive || !overlap(p, e)) continue;
      const depth = p.y + p.h - e.y;
      if (opalOn(p)) { // a shimmering cat knocks critters out just by touching them
        e.alive = false;
        burstStars(e.x + e.w / 2, e.y + e.h / 2, 9);
        sfx.stomp(e.x + e.w / 2);
      } else if (p.vy > 0 && depth < 18) {
        e.alive = false;
        burstStars(e.x + e.w / 2, e.y + e.h / 2, 9);
        sfx.stomp(e.x + e.w / 2);
        p.vy = jumpHeld ? TUNING.stompHeldV : TUNING.stompV;
        p.jumpsUsed = Math.min(p.jumpsUsed, 1);
        p.onGround = false;
      } else {
        hurt(e.x + e.w / 2);
      }
    }
    // magpies: a swoop bonks off a helmet (or a shimmering cat) and knocks a bare-headed cat back.
    // Either way the magpie flies home, so one swoop is one knock at most.
    for (const m of L.mags) {
      if (!magpieHits(m, p)) continue;
      if (blocksSwoop(p) || opalOn(p)) { sfx.bonk(m.x); burstStars(m.x, m.y, 5); }
      else hurt(m.x);
      bonkMagpie(m);
    }
    // Cottesloe Terraces: sunbathers and beach balls nudge the cat back (never a heart) or bounce it off their tops;
    // a seagull's swoop is a magpie's (a heart), and the gull flies home
    for (const b of L.bathers) {
      const r = bumpBather(b, p);
      if (r === 'top') { p.jumpsUsed = Math.min(p.jumpsUsed, 1); sfx.spring(); }
    }
    for (const b of L.balls) {
      const r = hitBall(b, p);
      if (r) { sfx.ballBoing(b.x); if (r === 'top') p.jumpsUsed = Math.min(p.jumpsUsed, 1); }
    }
    for (const m of L.gulls) {
      if (!gullHits(m, p)) continue;
      if (blocksSwoop(p) || opalOn(p)) { sfx.bonk(m.x); burstStars(m.x, m.y, 5); }
      else hurt(m.x);
      bonkMagpie(m);
      if (game.mode === 'out') return;
    }
    // swinging logs: land on top to bounce off; walk into one and it knocks the cat back
    for (const lg of L.logs) {
      const r = touchLog(lg, p);
      if (r === 'bounce') {
        p.vy = jumpHeld ? TUNING.stompHeldV : TUNING.stompV;
        p.jumpsUsed = Math.min(p.jumpsUsed, 1);
        p.onGround = false;
        sfx.spring();
      } else if (r === 'hurt') hurt(lg.x + lg.w / 2);
    }
  }

  // boss: 3 stomps, then the goal flag drops at the far end of the arena
  if (L.boss && !celebrating) {
    const b = L.boss;
    const r = touchBoss(b, p);
    if (r === 'stomp' || r === 'defeat' || r === 'bounce') {
      p.vy = jumpHeld ? TUNING.stompHeldV : TUNING.stompV;
      p.jumpsUsed = Math.min(p.jumpsUsed, 1);
      p.onGround = false;
    }
    if (r === 'stomp') {
      burstStars(b.x + b.w / 2, b.y, 9);
      sfx.stomp(b.x + b.w / 2);
      voice.say('sh.boss.hit');
    } else if (r === 'defeat') {
      burstStars(b.x + b.w / 2, b.y + b.h / 2, 16);
      sfx.stomp(b.x + b.w / 2);
      sfx.checkpoint();
      voice.say('sh.boss.win');
      confetti(40);
      let gx = (L.nx - 3) * T;
      if (Math.abs(p.x - gx) < 3 * T) gx = Math.max(T, gx - 6 * T);
      L.goal = { x: gx, y: b.groundY - 3 * T, w: T, h: 3 * T, drop: 1 };
    } else if (r === 'hurt') hurt(b.x + b.w / 2);
  }
  if (L.goal && L.goal.drop > 0) L.goal.drop = Math.max(0, L.goal.drop - dt * 2.5);

  // goal: a cat passing anywhere over the flag counts too (a dolphin backflip or a long glide can sail over its top)
  if (game.mode === 'play' && L.goal && overlap(p, { x: L.goal.x, y: -1e4, w: L.goal.w, h: L.goal.y + L.goal.h + 1e4 })) {
    setMode('celebrate');
    voice.say('sh.goal');
    game.celT = 0;
    sfx.jingle();
    confetti(80);
  }
  if (game.mode === 'celebrate') {
    game.celT += dt;
    if (Math.floor((game.celT - dt) * 25) !== Math.floor(game.celT * 25)) confetti(3);
    if (game.celT > 2.3) finishLevel();
  }
  if (game.mode === 'card' && Math.random() < 0.6) confetti(1);

  // speed lines (polish round): strength from how far over normal speed the cat is, sideways (run speed) or rising
  // (a plain jump's rise); a trampoline, spring, opal run, dolphin swim or zoom pad all count. Eased so they fade.
  {
    const over = Math.max(Math.abs(p.vx) / RUN - 1, p.vy < 0 ? -p.vy / -JUMP_V - 1 : 0);
    const k = celebrating || p.rope ? 0 : Math.max(0, Math.min(1, (over - TUNING.speedLineMin) / (TUNING.speedLineFull - TUNING.speedLineMin)));
    game.speedK += (k - game.speedK) * Math.min(1, dt * (k > game.speedK ? 14 : 5));
    const sp = Math.hypot(p.vx, p.vy);
    if (k > 0 && sp > 1) game.speedDir = { x: p.vx / sp, y: p.vy / sp };
  }

  // the buddy does whatever the cat did a moment ago, ropes and logs too (buddy.js). After the
  // cat, the logs and the platforms have moved, so on a log it stands where the log is now.
  if (game.buddy && game.L === L) updateBuddy(game.buddy, p, L.goal, dt, { floorAt: (x, y) => floorAt(L, x, y), flip: p.flip > 0 ? -(p.facing || 1) * 2 * Math.PI * flipK(p) : 0 });
  updateCamera(dt, false);
  updateParts(dt);
}

function finishLevel() {
  const i = game.levelIdx;
  const was = save.unlocked;
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2));
  if (save.unlocked > was) { game.reveal = save.unlocked - 1; game.revealT = 0; }
  game.map.at = Math.min(i, NODES.length - 1); // back on the map, the cat walks on to the next dot
  game.map.node = Math.min(i + 1, openTo() - 1, NODES.length - 1);
  save.best[i] = Math.max(save.best[i] || 0, game.collected);
  // stars (gumnut share >= 0.9 = 3, >= 0.5 = 2, else 1): the best per level is kept, and an island with every level
  // finished earns its trophy (reward.js); a better one replaces it
  const stars = starsFor(game.collected, game.L.total);
  save.stars = { ...save.stars, [i]: bestStars(save.stars[i], stars) };
  const aw = awardTrophy(save.trophies, LEVELS[i].island, save.stars);
  save.trophies = aw.trophies;
  game.trophyEarned = aw.earned;
  persist();
  voice.sayNumberLine('sh.fish.pre', game.collected, 'sh.fish.post', { queue: true });
  if (i + 1 >= LEVELS.length) voice.say('sh.all', { queue: true });
  ltw.levelDone({ stars, sticker: 'skyhop-' + (i + 1) });
  const last = i + 1 >= LEVELS.length;
  $('card-title').textContent = last ? 'You did it!' : 'Hooray!';
  $('card-sub').textContent = last ? 'All done!' : 'Level ' + (i + 1) + ' done!';
  $('card-count').textContent = game.collected + ' / ' + game.L.total;
  $('card-next').textContent = last ? 'More!' : 'Next!';
  setMode('card');
  drawCardIcon();
  drawCardStars(stars);
  drawCardGold(i);
  drawCardTrophy(aw.earned);
}

// The end card's three star slots: filled for this run's stars, an empty outline for the rest.
function drawCardStars(n) {
  const cv = $('card-stars'), c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  for (let k = 0; k < 3; k++) starSlot(c, 46 + k * 80, k === 1 ? 40 : 46, k === 1 ? 36 : 31, k < n);
  cv.dataset.stars = String(n);
}
// A star slot (also the map dots): a gold star with a shine when earned, a pale dashed outline when not.
function starSlot(c, x, y, r, full) {
  c.save();
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.46 : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
  c.lineJoin = 'round';
  if (full) {
    c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = Math.max(2, r / 7); c.strokeStyle = '#8a5a00'; c.stroke();
    c.beginPath(); c.ellipse(x - r * 0.22, y - r * 0.22, r * 0.16, r * 0.26, -0.6, 0, 7); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
  } else {
    c.fillStyle = 'rgba(255,247,214,.85)'; c.fill();
    c.lineWidth = Math.max(2, r / 9); c.setLineDash([r / 4, r / 5]); c.strokeStyle = '#8a5a00'; c.stroke();
  }
  c.restore();
}

// The island trophy, drawn in code (our own design): a cup with two handles on a stem and a two-step base, in gold,
// silver or bronze, with a shine and a star on its front. (x, y) = the middle of its base's bottom; h = its height.
const TROPHY_C = {
  gold: ['#ffd23f', '#fff3a0', '#9a6a00'],
  silver: ['#d7dde6', '#ffffff', '#5d6878'],
  bronze: ['#d98a4a', '#ffd2a8', '#7a3d14'],
};
function drawTrophy(c, x, y, h, kind) {
  const [body, hi, edge] = TROPHY_C[kind] || TROPHY_C.gold, s = h / 100;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = edge;
  // handles
  c.beginPath(); c.moveTo(-26, -86); c.bezierCurveTo(-52, -86, -50, -56, -22, -54); c.lineWidth = 9; c.stroke();
  c.beginPath(); c.moveTo(26, -86); c.bezierCurveTo(52, -86, 50, -56, 22, -54); c.stroke();
  c.lineWidth = 4.5; c.strokeStyle = body;
  c.beginPath(); c.moveTo(-26, -86); c.bezierCurveTo(-52, -86, -50, -56, -22, -54); c.stroke();
  c.beginPath(); c.moveTo(26, -86); c.bezierCurveTo(52, -86, 50, -56, 22, -54); c.stroke();
  c.lineWidth = 5; c.strokeStyle = edge;
  // base, two steps, and the stem
  c.fillStyle = body;
  c.beginPath(); c.roundRect(-30, -14, 60, 14, 4); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(-20, -26, 40, 13, 4); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-6, -27); c.lineTo(-8, -42); c.lineTo(8, -42); c.lineTo(6, -27); c.closePath(); c.fill(); c.stroke();
  // cup
  c.beginPath(); c.moveTo(-32, -96); c.lineTo(32, -96); c.quadraticCurveTo(30, -48, 0, -42); c.quadraticCurveTo(-30, -48, -32, -96); c.closePath(); c.fill(); c.stroke();
  // shine down the left side, and a star on the front
  c.beginPath(); c.moveTo(-22, -90); c.quadraticCurveTo(-22, -62, -10, -52); c.lineWidth = 5; c.strokeStyle = hi; c.globalAlpha = 0.85; c.stroke(); c.globalAlpha = 1;
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 5.5 : 12; c.lineTo(Math.cos(a) * r + 2, -72 + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = hi; c.fill(); c.lineWidth = 2.5; c.strokeStyle = edge; c.stroke();
  c.restore();
}
// On the end card: the trophy just earned (or upgraded), big, with its name. Hidden when none.
function drawCardTrophy(kind) {
  const box = $('card-trophy');
  box.classList.toggle('hidden', !kind);
  if (!kind) return;
  const cv = $('card-trophy-art'), c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  drawTrophy(c, cv.width / 2, cv.height - 6, cv.height - 14, kind);
  $('card-trophy-name').textContent = TROPHY_NAMES[kind];
  box.dataset.trophy = kind;
}

function drawCardIcon() {
  const c = $('card-icon').getContext('2d');
  c.clearRect(0, 0, 96, 96);
  drawCollectible(c, game.L.def.coin || 'gumnut', 48, 48, 0, 30);
}

// A gold coin slot: the coin when found, a dashed empty ring when not.
function goldPip(c, x, y, s, found, t) {
  if (found) { drawCollectible(c, 'gold', x, y, t, s); return; }
  c.save();
  c.beginPath(); c.arc(x, y, s, 0, 7); c.fillStyle = 'rgba(255,247,214,.85)'; c.fill();
  c.lineWidth = Math.max(2, s / 5); c.setLineDash([s / 3, s / 3]); c.strokeStyle = '#8a5a00'; c.stroke();
  c.restore();
}
function drawCardGold(i) {
  const cv = $('card-gold'), c = cv.getContext('2d'), n = game.L.goldN, have = save.gold[i] | 0;
  c.clearRect(0, 0, cv.width, cv.height);
  cv.classList.toggle('hidden', !n);
  for (let k = 0; k < n; k++) goldPip(c, 42 + k * 84, 42, 30, !!(have & (1 << k)), 0);
}

function updateCamera(dt, snap) {
  const L = game.L;
  const p = game.p;
  const maxX = Math.max(0, L.nx * T - viewW);
  const tx = Math.max(0, Math.min(maxX, p.x + p.w / 2 - viewW * 0.42 + p.facing * 36));
  const base = L.ny * T + 48 - viewH;
  const ty = Math.min(base, p.y - viewH * 0.5);
  const k = snap ? 1 : 1 - Math.exp(-dt * 7);
  game.cam.x += (tx - game.cam.x) * k;
  game.cam.y += (ty - game.cam.y) * (snap ? 1 : 1 - Math.exp(-dt * 4));
  setView(game.cam.x + viewW / 2, viewW); // sounds on screen pan left or right of its centre (audio.js)
}

// ---------------------------------------------------------------- drawing helpers
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circ(x, y, r, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function hash(a, b) {
  let h = (a * 73856093) ^ (b * 19349663);
  h = (h ^ (h >>> 13)) >>> 0;
  return h % 1000;
}

// The underside of a floating island (the old one hung a same-sized triangle under every tile).
// Each stretch of bottom-row ground gets one lumpy belly: deepest in the middle, tapering to the ends, with bands of
// earth, pebbles and roots that sway; on the sky islands a soft cloud bottom instead. Shapes come from hash(), so a
// level looks the same every time. Depth stays under 50 px, the strip the night level's dark mask covers.
function undersideRuns(L) {
  if (L.unders) return L.unders;
  const ty = L.ny - 1, runs = [];
  for (let tx = 0; tx < L.nx; tx++) {
    const plain = L.tiles[ty * L.nx + tx] === 1 && !L.look.has(ty * L.nx + tx);
    if (plain && (!runs.length || runs[runs.length - 1].b !== tx - 1)) runs.push({ a: tx, b: tx });
    else if (plain) runs[runs.length - 1].b = tx;
  }
  return (L.unders = runs);
}
function drawUndersides(L, x0, x1, sky, DIRT, DIRT_D, EDGE) {
  const top = (L.ny - 1) * T + T - 1;
  for (const { a, b } of undersideRuns(L)) {
    if (b < x0 - 2 || a > x1 + 2) continue;
    const left = a * T, w = (b - a + 1) * T, n = Math.max(2, Math.round(w / 16));
    // the belly's lower edge: n+1 points. A plain dome made long runs one flat band (the camera shows only the top
    // ~30 px), so the depth is lumps instead: two sines in world x (about 5 and 2 tiles long, phase from hash) give
    // hanging lumps of earth with sky between them, tapered to nothing over 80 px at each end, never deeper than 48 px
    const p1 = (hash(a, 41) % 628) / 100, p2 = (hash(b, 43) % 628) / 100, pts = [];
    for (let i = 0; i <= n; i++) {
      const x = left + (i / n) * w, edge = Math.min(x - left, left + w - x);
      const taper = Math.min(1, edge / Math.min(80, w / 2)), tap = taper * taper * (3 - 2 * taper);
      const s = 0.5 + 0.38 * Math.sin((x / (5 * T)) * 2 * Math.PI + p1) + 0.18 * Math.sin((x / (2 * T)) * 2 * Math.PI + p2);
      const lump = Math.max(0, Math.min(1, s)) ** 1.6, rough = ((hash(a * 7 + i, 91) % 100) / 100 - 0.5) * 4;
      pts.push([x, top + Math.min(48, Math.max(i === 0 || i === n ? 0 : 3, tap * (12 + 34 * lump + rough)))]);
    }
    const belly = (k, dy = 0) => { // the lower edge scaled by k (1 = full depth), as one closed path from the top
      ctx.beginPath(); ctx.moveTo(left, top);
      for (let i = 0; i < pts.length - 1; i++) {
        const [px, py] = pts[i], [qx, qy] = pts[i + 1];
        const my = top + ((py + qy) / 2 - top) * k + dy;
        ctx.quadraticCurveTo(px, top + (py - top) * k + dy, (px + qx) / 2, my);
      }
      ctx.lineTo(left + w, top); ctx.closePath();
    };
    if (sky) { // a cloud bottom: pale blue puffs under a white rim
      belly(1); ctx.fillStyle = '#cfe6fb'; ctx.fill();
      for (let i = 1; i < pts.length - 1; i++) circ(pts[i][0], pts[i][1] - 6, 9 + (hash(a + i, 17) % 5), '#e6f2ff');
      belly(0.45); ctx.fillStyle = '#ffffff'; ctx.fill();
      continue;
    }
    belly(1); ctx.fillStyle = DIRT_D; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = EDGE; ctx.stroke();
    belly(0.62); ctx.fillStyle = DIRT; ctx.fill(); // a lighter band of earth under the grass
    ctx.save(); belly(1); ctx.clip();
    for (let i = 1; i < n; i++) { // pebbles in the dark band
      const h = hash(a * 13 + i, 53);
      if (h % 3) circ(pts[i][0] + (h % 9) - 4, top + 6 + (pts[i][1] - top) * (0.68 + (h % 20) / 100), 2 + (h % 3), EDGE);
    }
    ctx.restore();
    ctx.lineCap = 'round'; ctx.strokeStyle = EDGE; // roots hanging out of the belly, swaying a little
    for (let i = 1; i < n; i++) { // about one in two points; longest where the belly is shallow, ending above top+50
      const h = hash(a * 5 + i, 29);
      if (h % 2) continue;
      const [rx, ry] = pts[i], len = Math.min(top + 50 - ry, 12 + (h % 22)), sw = Math.sin(game.t * 1.6 + i + a) * 3;
      if (len < 8) continue;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(rx, ry - 3); ctx.quadraticCurveTo(rx + 4, ry + len * 0.5, rx + sw, ry + len); ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(rx + 2, ry + len * 0.45); ctx.lineTo(rx + 7 + sw * 0.5, ry + len * 0.7); ctx.stroke();
    }
    ctx.lineCap = 'round'; // drawTiles draws with round caps
  }
}
const mod = (a, n) => ((a % n) + n) % n;

// ---------------------------------------------------------------- background
const CLOUDS = Array.from({ length: 9 }, (_, i) => ({ ox: i * 260 + (i * 97) % 120, y: 40 + ((i * 53) % 150), s: 0.8 + ((i * 37) % 10) / 14 }));

function drawCloud(x, y, s, fill, edge) {
  const puffs = [[0, 0, 26], [28, -10, 32], [62, 0, 26], [32, 8, 28]];
  ctx.fillStyle = edge;
  for (const [dx, dy, r] of puffs) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, (r + 3) * s, 0, 7); ctx.fill(); }
  ctx.fillStyle = fill;
  for (const [dx, dy, r] of puffs) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill(); }
}

function hillLayer(par, base, a1, f1, a2, f2, color, edge, camX, seed) {
  ctx.beginPath();
  ctx.moveTo(0, viewH + 10);
  for (let x = 0; x <= viewW + 8; x += 8) {
    const wx = x + camX * par;
    const y = viewH - base - (Math.sin(wx * f1 + seed) * a1 + Math.sin(wx * f2 + seed * 2.3) * a2);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(viewW + 8, viewH + 10);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = edge; ctx.stroke();
}

// Flat-topped red hills (outback mesas), repeating every `gap` px of parallax world.
function mesaLayer(par, base, hgt, gap, color, edge, camX, seed) {
  const off = camX * par;
  const first = Math.floor(off / gap) - 1;
  ctx.fillStyle = color; ctx.strokeStyle = edge; ctx.lineWidth = 3;
  for (let i = first; i < first + Math.ceil(viewW / gap) + 3; i++) {
    const hh = hash(i, seed);
    const x = i * gap - off + (hh % 80);
    const w = gap * (0.45 + (hh % 30) / 100);
    const h = hgt * (0.7 + (hh % 40) / 100);
    const y = viewH - base - h;
    ctx.beginPath();
    ctx.moveTo(x - 30, viewH + 10); ctx.lineTo(x, y + 14); ctx.lineTo(x + 10, y);
    ctx.lineTo(x + w - 10, y); ctx.lineTo(x + w, y + 14); ctx.lineTo(x + w + 30, viewH + 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 6, y + 18, w - 12, 5);
    ctx.fillStyle = color;
  }
}
// A small floating island far away (sky theme).
// Its underside is a lumpy rock belly (deepest left of centre) with one root hanging out, not a cone.
function farIsland(x, y, s, top, rock) {
  const line = 'rgba(70,110,170,.45)', lumps = [[-34, 0], [-24, 13], [-10, 28], [4, 22], [16, 30], [28, 12], [34, 0]];
  ctx.fillStyle = rock; ctx.strokeStyle = line; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + lumps[0][0] * s, y + lumps[0][1] * s);
  for (let i = 1; i < lumps.length - 1; i++) {
    const [ax, ay] = lumps[i], [bx, by] = lumps[i + 1];
    ctx.quadraticCurveTo(x + ax * s, y + ay * s, x + ((ax + bx) / 2) * s, y + ((ay + by) / 2) * s);
  }
  ctx.lineTo(x + 34 * s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.22)'; // a lighter band of rock under the grass
  ctx.beginPath(); ctx.ellipse(x - 2 * s, y + 6 * s, 28 * s, 7 * s, 0, 0, Math.PI); ctx.fill();
  ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 12 * s, y + 24 * s);
  ctx.quadraticCurveTo(x + 16 * s, y + 34 * s, x + 11 * s, y + 42 * s); ctx.stroke();
  ctx.fillStyle = top;
  ctx.beginPath(); ctx.ellipse(x, y, 36 * s, 8 * s, 0, 0, 7); ctx.fill(); ctx.stroke();
}
// Perth from Kings Park (Perth island): the city across the Swan River with the Bell Tower and the Elizabeth Quay
// arch, the Narrows Bridge low over the water, sailboats, then the escarpment bush and its gums in front.
// Our own simple shapes; no memorial, no cultural designs (SKYHOP-PLAN.md, Perth row).
// PERTH_CBD: the city seen AT AN ANGLE from the Kings Park lookout, looking east along St Georges Terrace
// Mia Yellagonga (Woodside) at the west end is closest, bottom-left and biggest; the tallest
// towers stand further back around the middle; Perth Water and the Narrows Bridge open out to the right (south).
// World units are about a metre (heights and widths as measured off a 2023 photo, Wikimedia Commons "Skyline of Perth
// seen from Kings Park, October 2023"): e = distance east of the lookout, n = distance north of it (left on screen),
// w = width across the front (west) face, d = depth back along the south face (default 0.8 w), h = height.
// cityProj() turns (e, n) into screen px; each building shows its sunlit west face and its south face running
// back towards the vanishing point. kind picks the roof:
//   mast: flat roof + thin antenna (mx from the left, mh = tip height)    box: a raised box on the roof (bx, bw, bh)
//   band: a white sign band along the top    cap: a pale top storey    rim: flat top with an overhanging rim
//   round: rounded top corners    cp: Central Park (two chamfered set-backs to a crown, mast, outriggers)
//   bf: Brookfield Place (two open goalpost frames over a flat glass roof)    pyr: 108 St Georges Tce (pyramid + antenna)
// Perth Water's north shore and the far (South Perth) shore, as (e, n) points from near to far (e must rise).
// Laid out from Google Earth views east from the lookout: the north shore runs from Elizabeth
// Quay, about mid-screen, DOWN-RIGHT to the bottom; Perth Water fills the right half back to the horizon; South
// Perth's Mill Point pokes in, curved, at the right edge where the Narrows Bridge lands, its shore running far back.
const PERTH_SHORE = [[600, -212], [727, -212], [857, -196], [1091, -159], [1500, -94], [2182, 45], [2824, 206], [4000, 208], [8000, 250], [16000, 333]];
const PERTH_FAR_SHORE = [[774, -710], [857, -661], [960, -720], [1143, -893], [1412, -1176], [1846, -1461], [3000, -1875], [6000, -2125], [13714, -1428]];
function shoreN(pts, e) {
  if (e <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (e <= pts[i][0]) { const [e0, n0] = pts[i - 1], [e1, n1] = pts[i]; return n0 + (n1 - n0) * (e - e0) / (e1 - e0); }
  return pts[pts.length - 1][1];
}
const PERTH_CBD = [
  { e: 1000, n: 980, w: 40, h: 40, c: '#e3ddd0' }, { e: 1120, n: 900, w: 46, h: 62, c: '#d4cdbd' }, { e: 1260, n: 860, w: 38, h: 48, c: '#b9c0c8' }, // West Perth flats
  { e: 800, n: 560, w: 110, h: 205, c: '#2f5f93', kind: 'band', curve: true },        // Mia Yellagonga (Woodside)
  { e: 950, n: 430, w: 50, h: 90, c: '#cfd3d6', curve: true }, { e: 1080, n: 380, w: 46, h: 115, c: '#4f6f8f', curve: true }, // round towers on Mounts Bay Rd
  { e: 1060, n: 520, w: 104, h: 105, d: 60, c: '#2b4d73' },                             // Mia Yellagonga 2 (low glass)
  { e: 1180, n: 470, w: 54, h: 200, c: '#5a7896' },                                     // Mia Yellagonga 3
  { e: 1330, n: 640, w: 113, h: 233, d: 60, c: '#d8dadc', kind: 'mast', mx: 58, mh: 262 }, // QV.1
  { e: 1440, n: 520, w: 88, h: 173, c: '#2d4468', kind: 'box', bx: 8, bw: 45, bh: 7 },  // 240 St Georges Tce
  { e: 1560, n: 640, w: 48, h: 147, c: '#b9bec4', kind: 'cap' },                        // Forrest Centre
  { e: 1640, n: 470, w: 60, h: 142, c: '#d2c2a2', kind: 'cap' },                        // Governor Stirling Tower
  { e: 1700, n: 700, w: 55, h: 98, c: '#cdbb9c' }, { e: 1760, n: 610, w: 50, h: 110, c: '#3d5470' },
  { e: 1800, n: 520, w: 46, h: 235, d: 46, c: '#c4cad3', kind: 'cp' },                  // Central Park
  { e: 1880, n: 640, w: 90, h: 95, c: '#3f6280' }, { e: 1940, n: 380, w: 80, h: 107, c: '#cdb99a' },
  { e: 1960, n: 470, w: 97, h: 245, d: 70, c: '#2e5487', kind: 'bf' },                  // Brookfield Place
  { e: 2120, n: 560, w: 52, h: 195, c: '#2c4743', kind: 'pyr', curve: true },          // 108 St Georges Tce
  { e: 2240, n: 650, w: 55, h: 115, c: '#33475e' }, { e: 2300, n: 420, w: 97, h: 90, c: '#d6c8ad' },
  { e: 2380, n: 560, w: 48, h: 145, c: '#ecebe6' },                                     // St Martins Tower
  { e: 2460, n: 640, w: 47, h: 145, c: '#55708f' },                                     // Allendale Square
  { e: 2380, n: 350, w: 48, h: 143, c: '#3f78b8', kind: 'band', curve: true },         // Exchange Plaza
  { e: 2180, n: 300, w: 60, h: 105, d: 90, c: '#3a3f47', kind: 'box', bx: 15, bw: 40, bh: 30 }, // One The Esplanade (Chevron)
  { e: 1150, n: 300, kind: 'conv' },                                                    // Convention Centre: big, in front of the city, left of EQ
  { e: 2560, n: 340, w: 66, h: 237, d: 50, c: '#8e959e', kind: 'rim' },                 // EQ West, at the water left of the quay
  { e: 2700, n: 330, w: 25, h: 80, c: '#e6e1d6' },                                      // Ritz-Carlton
  { e: 2950, n: 235, w: 40, h: 170, c: '#5b4e44', curve: true }, { e: 3080, n: 215, w: 45, h: 140, c: '#6a5c50', curve: true }, // The Towers at Elizabeth Quay, at the water right of it
  { e: 3100, n: 480, w: 30, h: 89, c: '#eeeeea' }, { e: 3250, n: 380, w: 52, h: 67, c: '#e2e2de' }, { e: 3400, n: 560, w: 38, h: 98, c: '#555c66' }, // East Perth
  { e: 3600, n: 420, w: 44, h: 55, c: '#e8e4da' }, { e: 3850, n: 520, w: 56, h: 38, c: '#d9d3c6' }, { e: 4100, n: 380, w: 40, h: 28, c: '#e3ddd0' },
  { e: 2600, n: 215, kind: 'bell' }, { e: 2760, n: 230, kind: 'quay' },                 // the Bell Tower; Elizabeth Quay (inlet, bridge, paving)
  { e: 3050, n: 200, kind: 'jetty' },                                                   // Barrack Street Jetty, just right of the quay
  // far off across the river at Burswood: Optus Stadium, and the Crown casino's outline (drawn bigger than life)
  { e: 9000, n: -2300, kind: 'optus' }, { e: 10000, n: -2900, kind: 'crown' },
  // South Perth: apartment towers set back a little from the far shore, running back from Mill Point (e, set-back, w, h)
  ...[[1000, 40, 44, 95, '#ece6da'], [1120, 30, 40, 125, '#d9d2c4'], [1260, 45, 50, 85, '#f2eee6'], [1420, 30, 38, 120, '#cfd6dc'],
    [1600, 50, 48, 100, '#e6dfd0'], [1850, 35, 40, 95, '#dfe3e6'], [2150, 60, 46, 70, '#ece6da'], [2500, 40, 40, 85, '#d8d0c0'],
    [2900, 70, 60, 45, '#e0d8c8'], [3500, 50, 50, 60, '#e6dfd0'], [4300, 80, 60, 35, '#d8d0c0']]
    .map(([e, back, w, h, c]) => ({ e, n: shoreN(PERTH_FAR_SHORE, e) - back - w / 2, w, h, c })),
  // the tree-lined foreshore park along the north shore, from Elizabeth Quay down towards the lookout
  ...Array.from({ length: 19 }, (_, i) => { const e = 820 + i * 100; return { e, n: shoreN(PERTH_SHORE, e) + 22, kind: 'tree' }; }),
].sort((a, b) => b.e - a.e); // far to near, so nearer buildings stand in front
// The towers stand a third taller than life, as they look from the lookout (the camera is a long way back).
for (const b of PERTH_CBD) { if (b.h > 60) b.h *= 1.35; if (b.mh) b.mh *= 1.35; }
// The lookout's camera: focal length (px), height above the river (world units), and where the eye's line falls on
// the backdrop strip CITY_W px wide (it slides across the level so all of it passes behind the walk).
const CITY_F = 480, CITY_EYE = 100, CITY_CX = 430, CITY_W = 840;
// The Narrows Bridge: from the land at A (where the Mitchell Freeway climbs onto it) across to Mill Point at B, deck
// height in world units. Placed so the bridge stays above the play area's grass line (about 65 px below the horizon).
const NARROWS_A = [695, -174], NARROWS_B = [860, -661], NARROWS_DECK = 16;

// light buildings (concrete, pale cladding) show rows of windows; glass ones show a sheen and a few glints
function cityLight(c) { const n = parseInt(c.slice(1), 16); return ((n >> 16) + ((n >> 8) & 255) + (n & 255)) / 3 > 150; }
function shade(c, k) {
  const n = parseInt(c.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function drawCityTower(b, X, base, K, roofOnly) {
  const w = b.w * K, h = b.h * K, Y = base - h;
  const body = (x, y, ww, hh) => { ctx.fillRect(x, y, ww, hh); ctx.strokeRect(x, y, ww, hh); };
  ctx.lineWidth = 1.5; ctx.strokeStyle = shade(b.c, 0.62); ctx.fillStyle = b.c;
  if (roofOnly) { /* a curved tower drew its own body (drawCurvedTower) */ } else if (b.kind === 'round') {
    const r = w * 0.45;
    ctx.beginPath(); ctx.moveTo(X, base); ctx.lineTo(X, Y + r); ctx.quadraticCurveTo(X, Y, X + r, Y); ctx.lineTo(X + w - r, Y);
    ctx.quadraticCurveTo(X + w, Y, X + w, Y + r); ctx.lineTo(X + w, base); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else body(X, Y, w, h);
  if (roofOnly) { /* no flat facade on a curved tower */ } else {
  // a soft shaded strip down one side
  ctx.fillStyle = shade(b.c, 0.8); ctx.fillRect(X + 1, Y + (b.kind === 'round' ? w * 0.45 : 1), w * 0.28, h - 2 - (b.kind === 'round' ? w * 0.45 : 0));
  // facade: window rows on light buildings, glass sheen and gold glints on dark ones
  if (cityLight(b.c)) {
    ctx.fillStyle = shade(b.c, 0.78);
    for (let y = Y + 6; y < base - 4; y += 6) ctx.fillRect(X + w * 0.32, y, w * 0.6, 2);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(X + w * 0.55, Y + 2, w * 0.12, h - 4); ctx.fillRect(X + w * 0.76, Y + 2, w * 0.06, h - 4);
    ctx.fillStyle = 'rgba(255,214,120,.75)';
    for (let y = Y + 8; y < base - 6; y += 9) for (let x = X + w * 0.34; x < X + w - 4; x += 7) if (hash((x - X) | 0, (y - Y) | 0) % 9 === 0) ctx.fillRect(x, y, 3, 3);
  }
  }
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = shade(b.c, 0.62);
  if (b.kind === 'band') { ctx.fillStyle = '#f4f2ea'; ctx.fillRect(X, Y, w, 5); }
  if (b.kind === 'cap') { ctx.fillStyle = shade(b.c, 1.12); ctx.fillRect(X + 2, Y - 4, w - 4, 4); }
  if (b.kind === 'box') { ctx.fillStyle = shade(b.c, b.bh > 10 ? 1 : 1.6); body(X + b.bx * K, Y - b.bh * K, b.bw * K, b.bh * K); }
  if (b.kind === 'rim') { ctx.fillStyle = shade(b.c, 1.15); ctx.fillRect(X - 2, Y - 3, w + 4, 4); ctx.fillStyle = shade(b.c, 0.85); for (let k = 1; k < 4; k++) ctx.fillRect(X + (w * k) / 4, Y + 3, 1.5, h - 4); }
  if (b.kind === 'mast') { ctx.fillStyle = shade(b.c, 0.7); ctx.fillRect(X, Y, w, 4); ctx.fillStyle = '#7d8590'; ctx.fillRect(X + b.mx * K, base - b.mh * K, 2, (b.mh - b.h) * K); }
  if (b.kind === 'cp') {
    // Central Park: two chamfered set-backs to a small crown, a tall mast, the red-on-white sign, white outriggers
    const s1 = 10 * K, s2 = 20 * K;
    ctx.fillStyle = b.c; ctx.beginPath();
    ctx.moveTo(X, Y); ctx.lineTo(X + s1, Y - s1); ctx.lineTo(X + s1, Y - s1 - 5); ctx.lineTo(X + s2, Y - s2 - 5);
    ctx.lineTo(X + w - s2, Y - s2 - 5); ctx.lineTo(X + w - s1, Y - s1 - 5); ctx.lineTo(X + w - s1, Y - s1); ctx.lineTo(X + w, Y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8a929c'; ctx.fillRect(X + w / 2 - 1, Y - s2 - 5 - 22 * K, 2, 22 * K);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(X + 4, Y + 6, w - 8, 5); ctx.fillStyle = '#d8312e'; ctx.fillRect(X + 7, Y + 7, w - 14, 3);
    ctx.strokeStyle = '#f4f4f0'; ctx.lineWidth = 2; ctx.beginPath();
    const oy = base - h * 0.36; ctx.moveTo(X + w, oy - 22); ctx.lineTo(X + w + 7, oy); ctx.lineTo(X + w, oy + 22); ctx.stroke();
  }
  if (b.kind === 'bf') {
    // Brookfield Place: two open steel frames, like goalposts with rungs, rising over the glass roof; a red sign
    const fh = 45 * K, half = w / 2;
    ctx.strokeStyle = '#eef0f2'; ctx.lineWidth = 2;
    for (const fx of [X + 2, X + half + 1]) {
      ctx.strokeRect(fx, Y - fh, half - 3, fh);
      ctx.beginPath(); for (let k = 1; k < 3; k++) { ctx.moveTo(fx, Y - (fh * k) / 3); ctx.lineTo(fx + half - 3, Y - (fh * k) / 3); } ctx.stroke();
    }
    ctx.fillStyle = '#d8312e'; ctx.fillRect(X + half + 8, Y - fh * 0.66, half - 16, 5);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X + 3, Y + 4);
    for (let k = 0; k < 6; k++) ctx.lineTo(X + (k % 2 ? 3 : 8), Y + 4 + (k + 1) * (h * 0.14)); ctx.stroke();
  }
  if (b.kind === 'pyr') {
    // 108 St Georges Terrace: a pointed top rising to an apex just right of centre, a thin antenna from it
    const ax = X + w * 0.56, ay = Y - 30 * K;
    ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(X, Y + 1); ctx.lineTo(ax, ay); ctx.lineTo(X + w, Y + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let k = 1; k < 4; k++) { const t = k / 4; ctx.moveTo(X + (ax - X) * t, Y + (ay - Y) * t); ctx.lineTo(X + w - (X + w - ax) * t, Y + (ay - Y) * t); } ctx.stroke();
    ctx.fillStyle = '#7d8590'; ctx.fillRect(ax - 1, ay - 30 * K, 2, 30 * K);
  }
}

// The Bell Tower: a glass spire with copper sails either side (s = px per world unit / 0.45).
function drawBellTower(tx, tb, s) {
  ctx.fillStyle = '#c9844a';
  ctx.beginPath(); ctx.moveTo(tx - 6 * s, tb - 20 * s); ctx.quadraticCurveTo(tx - 30 * s, tb - 70 * s, tx - 8 * s, tb - 118 * s); ctx.lineTo(tx - 4 * s, tb - 20 * s); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tx + 6 * s, tb - 20 * s); ctx.quadraticCurveTo(tx + 30 * s, tb - 70 * s, tx + 8 * s, tb - 118 * s); ctx.lineTo(tx + 4 * s, tb - 20 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9d6ea'; ctx.strokeStyle = '#6f9bb3'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(tx - 11 * s, tb); ctx.lineTo(tx - 7 * s, tb - 120 * s); ctx.lineTo(tx, tb - 158 * s); ctx.lineTo(tx + 7 * s, tb - 120 * s); ctx.lineTo(tx + 11 * s, tb); ctx.closePath(); ctx.fill(); ctx.stroke();
}
// Elizabeth Quay: a pale paved promenade around a round inlet of river water, a little island with its kiosk, and
// the white bridge whose two arches lean across the inlet's mouth, standing on the paving at both ends.
function drawQuay(x, y, s, th) {
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#ebe3cf'; ctx.strokeStyle = '#b9ae94';
  ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 46 * s, 9 * s, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = th.river; ctx.strokeStyle = '#3f7fb3';
  ctx.beginPath(); ctx.ellipse(x - 2 * s, y - 2 * s, 30 * s, 5.5 * s, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = th.river; ctx.fillRect(x - 8 * s, y - 2 * s, 16 * s, 11 * s); // the mouth, open to the river
  ctx.fillStyle = '#ebe3cf'; ctx.beginPath(); ctx.ellipse(x - 14 * s, y - 3 * s, 6 * s, 2 * s, 0, 0, 7); ctx.fill(); // the island
  ctx.fillStyle = '#e9e4da'; ctx.fillRect(x - 16 * s, y - 7 * s, 4 * s, 4 * s); ctx.fillStyle = '#c96a4a'; ctx.fillRect(x - 17 * s, y - 8 * s, 6 * s, 1.5 * s);
  // the bridge: a walkway hump between two leaning white arches
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d9d3c4'; ctx.lineWidth = Math.max(1.5, 2.5 * s);
  ctx.beginPath(); ctx.moveTo(x - 14 * s, y + 4 * s); ctx.quadraticCurveTo(x, y - 3 * s, x + 14 * s, y + 4 * s); ctx.stroke();
  for (const [lw, col] of [[4.5, '#8c96a3'], [2.5, '#ffffff']]) {
    ctx.lineWidth = Math.max(1, lw * s); ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(x - 16 * s, y + 5 * s); ctx.bezierCurveTo(x - 12 * s, y - 26 * s, x + 8 * s, y - 28 * s, x + 12 * s, y + 3 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 10 * s, y + 3 * s); ctx.bezierCurveTo(x - 6 * s, y - 22 * s, x + 14 * s, y - 24 * s, x + 17 * s, y + 5 * s); ctx.stroke();
  }
}
// A tower with a rounded plan: one curved body shaded light (west, towards the low sun) to dark, with curved floor
// bands and window lines bunching towards the edges so it reads round; then its roof (band, pyramid...) on top.
function drawCurvedTower(b, px, py, K) {
  const r = b.w / 2, xl = px(b.e, b.n + r), xr = px(b.e, b.n - r), xm = (xl + xr) / 2, hw = (xr - xl) / 2;
  const yb = py(b.e, 0), ybF = py(b.e - r, 0), yt = py(b.e, b.h), ytF = py(b.e - r, b.h);
  const g = ctx.createLinearGradient(xl, 0, xr, 0);
  g.addColorStop(0, shade(b.c, 1.25)); g.addColorStop(0.3, shade(b.c, 1.08)); g.addColorStop(0.7, b.c); g.addColorStop(1, shade(b.c, 0.68));
  ctx.fillStyle = g; ctx.strokeStyle = shade(b.c, 0.6); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(xl, yt); ctx.quadraticCurveTo(xm, 2 * ytF - yt, xr, yt); ctx.lineTo(xr, yb);
  ctx.quadraticCurveTo(xm, 2 * ybF - yb, xl, yb); ctx.closePath(); ctx.fill(); ctx.stroke();
  const light = cityLight(b.c);
  ctx.strokeStyle = light ? shade(b.c, 0.8) : 'rgba(255,255,255,.2)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let k = -4; k <= 4; k++) { // window lines: evenly round the curve, so they crowd at the edges
    const a = (k / 5) * (Math.PI / 2), x = xm + Math.sin(a) * hw, c = Math.cos(a);
    ctx.moveTo(x, yt + (ytF - yt) * c); ctx.lineTo(x, yb + (ybF - yb) * c);
  }
  const rows = Math.floor((b.h * K) / 9);
  for (let i = 1; i < rows; i++) { // floor bands, bowed like the top and bottom edges
    const z = (b.h * i) / rows, y = py(b.e, z), yF = py(b.e - r, z);
    ctx.moveTo(xl, y); ctx.quadraticCurveTo(xm, 2 * yF - y, xr, y);
  }
  ctx.stroke();
  // a soft highlight down the lit side of the curve
  ctx.fillStyle = 'rgba(255,240,200,.18)'; ctx.fillRect(xl + hw * 0.25, Math.min(yt, ytF) + 3, hw * 0.18, yb - yt - 4);
  if (b.kind) drawCityTower(b, xl, ytF + b.h * K, K, true);
}
// The Convention Centre: a long, big building in front of the city, its silver roof a row of gently curved bays
// (each bay a low hump with a ridge line), glass along the front.
function drawConvention(x, y, s) {
  const w = 150 * s, h = 14 * s, bays = 8, bw = w / bays, x0 = x - w / 2;
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#6c747e';
  ctx.fillStyle = '#7f8a96'; ctx.fillRect(x0, y - h, w, h); ctx.strokeRect(x0, y - h, w, h);
  ctx.fillStyle = 'rgba(190,220,240,.55)'; ctx.fillRect(x0 + 2, y - h * 0.7, w - 4, h * 0.42); // the glass front
  ctx.fillStyle = 'rgba(255,214,120,.6)'; for (let k = 6; k < w - 4; k += 8) ctx.fillRect(x0 + k, y - h * 0.55, 3, 2);
  // the roof: one gentle overall curve, made of bays that each bulge up
  const lift = (u) => 8 * s * Math.sin(Math.PI * u); // the whole roof rises a little towards the middle
  ctx.fillStyle = '#d3d8de'; ctx.beginPath(); ctx.moveTo(x0 - 3, y - h);
  for (let i = 0; i < bays; i++) {
    const xa = x0 + i * bw, xb = xa + bw, ya = y - h - lift(i / bays), yb = y - h - lift((i + 1) / bays);
    ctx.quadraticCurveTo((xa + xb) / 2, Math.min(ya, yb) - 7 * s, xb, yb);
  }
  ctx.lineTo(x0 + w + 3, y - h); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1; ctx.beginPath(); // a bright ridge on each bay
  for (let i = 0; i < bays; i++) { const xm = x0 + (i + 0.5) * bw, ym = y - h - lift((i + 0.5) / bays) - 5 * s; ctx.moveTo(xm - bw * 0.3, ym + 1.5 * s); ctx.quadraticCurveTo(xm, ym - 1.5 * s, xm + bw * 0.3, ym + 1.5 * s); }
  ctx.stroke();
  ctx.strokeStyle = '#8b939c'; ctx.beginPath(); // the seams between bays
  for (let i = 1; i < bays; i++) { const xs = x0 + i * bw; ctx.moveTo(xs, y - h - lift(i / bays)); ctx.lineTo(xs, y - h); }
  ctx.stroke();
}
// Barrack Street Jetty: a pale timber jetty out into the water, a little white building with a red roof on it.
function drawJetty(x, y, s, x2) {
  ctx.fillStyle = '#d9cbb0'; ctx.strokeStyle = '#9c8c70'; ctx.lineWidth = 1;
  ctx.fillRect(x, y - 1.5 * s, x2 - x, 2.5 * s); ctx.strokeRect(x, y - 1.5 * s, x2 - x, 2.5 * s);
  ctx.fillStyle = '#f2efe8'; ctx.fillRect(x + (x2 - x) * 0.35, y - 6 * s, 8 * s, 4.5 * s);
  ctx.fillStyle = '#c4533f'; ctx.beginPath(); ctx.moveTo(x + (x2 - x) * 0.35 - 1.5 * s, y - 6 * s); ctx.lineTo(x + (x2 - x) * 0.35 + 4 * s, y - 9 * s);
  ctx.lineTo(x + (x2 - x) * 0.35 + 9.5 * s, y - 6 * s); ctx.closePath(); ctx.fill();
}
// A foreshore tree: a short trunk and a round dark-green crown.
function drawShoreTree(x, y, s, v) {
  ctx.fillStyle = '#6b5a44'; ctx.fillRect(x - 0.8 * s, y - 5 * s, 1.6 * s, 5 * s);
  circ(x, y - 7 * s, 4.2 * s, v ? '#4f7f3a' : '#5d8c41'); circ(x + 2.2 * s, y - 8.5 * s, 2.8 * s, v ? '#5d8c41' : '#6c9846');
}
// A small car seen side-on: body, a cabin with a pale window, two dark wheels (s = half its length).
function drawCar(x, y, s, dir, col) {
  ctx.fillStyle = '#2b2d31'; circ(x - 0.55 * s, y, 0.3 * s, '#2b2d31'); circ(x + 0.55 * s, y, 0.3 * s, '#2b2d31');
  ctx.fillStyle = col; ctx.strokeStyle = 'rgba(40,40,50,.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x - s, y - 0.65 * s, 2 * s, 0.5 * s, 0.18 * s); ctx.fill(); ctx.stroke();
  const cx = x - dir * 0.12 * s; // the cabin sits a little back from the bonnet
  ctx.beginPath(); ctx.moveTo(cx - 0.55 * s, y - 0.65 * s); ctx.lineTo(cx - 0.35 * s, y - s); ctx.lineTo(cx + 0.35 * s, y - s); ctx.lineTo(cx + 0.55 * s, y - 0.65 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#cfe6f5'; ctx.beginPath(); ctx.moveTo(cx - 0.42 * s, y - 0.7 * s); ctx.lineTo(cx - 0.28 * s, y - 0.93 * s); ctx.lineTo(cx + 0.28 * s, y - 0.93 * s); ctx.lineTo(cx + 0.42 * s, y - 0.7 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(cx - 0.03 * s, y - 0.95 * s, 0.06 * s, 0.27 * s); // the pillar between the windows
}
// Optus Stadium far off: a round bowl with a bronze wall and a white roof ring, softened by the haze.
function drawOptus(x, y, s) {
  const w = 300 * s / 2, h = 45 * s;
  ctx.fillStyle = 'rgba(176,132,98,.85)'; ctx.strokeStyle = 'rgba(120,96,80,.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w, y - h, x, y - h); ctx.quadraticCurveTo(x + w, y - h, x + w, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(250,248,240,.95)'; ctx.lineWidth = Math.max(1.5, 3 * s);
  ctx.beginPath(); ctx.ellipse(x, y - h * 0.82, w * 0.86, h * 0.25, 0, Math.PI, 2 * Math.PI); ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(250,248,240,.7)'; ctx.beginPath();
  for (let k = -3; k <= 3; k++) { ctx.moveTo(x + k * w * 0.25, y - h * 0.82 - Math.cos(k / 4) * h * 0.22); ctx.lineTo(x + k * w * 0.28, y - h * 0.15); }
  ctx.stroke();
}
// The Crown casino's outline far off: a low wide base and the curved hotel tower beside it, pale in the haze.
function drawCrown(x, y, s) {
  ctx.fillStyle = 'rgba(160,170,186,.8)'; ctx.strokeStyle = 'rgba(110,120,140,.5)'; ctx.lineWidth = 1;
  ctx.fillRect(x - 70 * s, y - 14 * s, 120 * s, 14 * s);
  ctx.beginPath(); ctx.moveTo(x + 10 * s, y); ctx.lineTo(x + 10 * s, y - 70 * s); ctx.quadraticCurveTo(x + 32 * s, y - 84 * s, x + 54 * s, y - 70 * s);
  ctx.lineTo(x + 54 * s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(x - 50 * s, y - 34 * s, 36 * s, 20 * s);
}

function drawPerthBackdrop(th, camX) {
  const hz = viewH - 215; // the horizon (the eye's level)
  // The view is drawn once (it is one real view): across the level the CITY_W strip slides from its left end to its
  // right end, so the whole of it passes behind the walk.
  const maxCam = Math.max(1, game.L ? game.L.nx * TUNING.tile - viewW : 1), t = Math.max(0, Math.min(1, camX / maxCam));
  const bx = viewW >= CITY_W ? (viewW - CITY_W) / 2 : -t * (CITY_W - viewW);
  // world (e east, n north, z up) to screen
  const px = (e, n) => bx + CITY_CX - (n * CITY_F) / e;
  const py = (e, z) => hz + ((CITY_EYE - z) * CITY_F) / e;
  const poly = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
  // the Darling Range: a low blue-grey line on the horizon
  ctx.fillStyle = 'rgba(120,140,170,.45)'; ctx.beginPath(); ctx.moveTo(0, hz);
  for (let x = 0; x <= viewW; x += 40) ctx.lineTo(x, hz - 18 - Math.sin((x - bx) * 0.004) * 6);
  ctx.lineTo(viewW, hz); ctx.closePath(); ctx.fill();
  // the ground: the city's side of the river, Perth Water, and the South Perth shore across it
  const shore = PERTH_SHORE.map(([e, n]) => [px(e, n), py(e, 0)]);
  const far = PERTH_FAR_SHORE.map(([e, n]) => [px(e, n), py(e, 0)]);
  const nearX = shore[0][0];
  ctx.fillStyle = '#a9ab86'; poly([[-10, hz], ...shore.slice().reverse(), [nearX, viewH], [-10, viewH]]); ctx.fill();
  ctx.fillStyle = th.river; poly([...shore, ...far.slice().reverse(), [viewW + 10, far[0][1]], [viewW + 10, viewH], [nearX, viewH]]); ctx.fill();
  ctx.fillStyle = '#9fae7c'; poly([...far, [viewW + 10, hz], [viewW + 10, far[0][1]]]); ctx.fill();
  // a pale strip of foreshore park along the water's edge
  ctx.strokeStyle = '#8fb267'; ctx.lineWidth = 3; ctx.beginPath(); shore.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  // sparkles drifting on the water, smaller further off
  ctx.strokeStyle = th.riverHi; ctx.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const e = 450 + (i * 331) % 3600, lo = shoreN(PERTH_FAR_SHORE, e) + 40, hi = shoreN(PERTH_SHORE, e) - 25;
    const n = lo + (hi - lo) * (((i * 0.618) % 1 + game.t * 0.004 * (i % 2 ? 1 : -1)) % 1 + 1) % 1;
    const x = px(e, n), y = py(e, 0), k = CITY_F / e;
    if (x < -20 || x > viewW + 20) continue;
    ctx.lineWidth = Math.max(1, 2.5 * k); ctx.globalAlpha = 0.35 + 0.35 * Math.sin(game.t * 2 + i);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14 * k, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // the Mitchell Freeway on the land in front of the city: a wide ribbon curving across the foreground below the
  // Convention Centre (with an interchange loop), climbing onto the Narrows Bridge at NARROWS_A. Wider than life.
  { const road = [[NARROWS_A[0], NARROWS_A[1], NARROWS_DECK], [760, -110, 8], [830, 0, 2], [880, 130, 0], [905, 260, 0], [900, 390, 0], [870, 520, 0], [840, 700, 0]];
    const hw = 55, R = (e, n, z) => [px(e, n), py(e, z)];
    // the interchange loop first: a ring of slip road on the ground, curling off the freeway towards the city
    ctx.lineWidth = 3; ctx.strokeStyle = '#8c8f94'; ctx.beginPath();
    for (let k = 0; k <= 32; k++) { const a = (k / 32) * Math.PI * 2, [x, y] = R(1010 + 90 * Math.cos(a), 150 + 120 * Math.sin(a), 0); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = '#6f7177';
    for (let i = road.length - 2; i >= 0; i--) { // far to near: the road, with a darker edge line on each side
      const [e0, n0, z0] = road[i], [e1, n1, z1] = road[i + 1], sh = Math.min(1, z0 / NARROWS_DECK);
      ctx.fillStyle = '#8c8f94'; poly([R(e0 - hw * (1 - sh * 0.7), n0, z0), R(e0 + hw * (1 - sh * 0.7), n0, z0), R(e1 + hw * (1 - Math.min(1, z1 / NARROWS_DECK) * 0.7), n1, z1), R(e1 - hw * (1 - Math.min(1, z1 / NARROWS_DECK) * 0.7), n1, z1)]); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.beginPath(); // lane lines down the middle
    for (let i = 0; i < road.length - 1; i++) { const a = R(...road[i]), b2 = R(...road[i + 1]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); }
    ctx.stroke();
    for (let i = 0; i < 5; i++) { // cars along it
      const dir = i % 2 ? 1 : -1, f = ((i / 5 + dir * game.t * 0.02) % 1 + 1) % 1, seg = f * (road.length - 1), j = Math.floor(seg), u = seg - j;
      const [e0, n0, z0] = road[j], [e1, n1, z1] = road[j + 1], e = e0 + (e1 - e0) * u + dir * hw * 0.5;
      const [x, y] = R(e, n0 + (n1 - n0) * u, z0 + (z1 - z0) * u);
      if (x < -10 || x > viewW + 10) continue;
      drawCar(x, y, Math.max(2, 6 * CITY_F / e), dir, ['#e2574c', '#ffffff', '#3d8be0', '#f2b233', '#5fae5a'][i]);
    } }
  // the buildings, far to near: a roof (only on ones below the eye), the south face running back, then the west face
  for (const b of PERTH_CBD) {
    const K = CITY_F / b.e;
    if (b.kind === 'bell') { drawBellTower(px(b.e, b.n), py(b.e, 0), K / 0.45 * 0.4); continue; } // 82 m against EQ West's 237
    if (b.kind === 'quay') { drawQuay(px(b.e, b.n), py(b.e, 0), K / 0.45 * 1.7, th); continue; }
    if (b.kind === 'conv') { drawConvention(px(b.e, b.n), py(b.e, 0), K / 0.45); continue; }
    if (b.kind === 'jetty') { drawJetty(px(b.e, b.n + 20), py(b.e, 0), K * 2.4, px(b.e, b.n - 90)); continue; }
    if (b.kind === 'tree') { drawShoreTree(px(b.e, b.n), py(b.e, 0), K * 2.2, (b.e / 100) % 2); continue; }
    if (b.kind === 'optus') { drawOptus(px(b.e, b.n), py(b.e, 0), K * 3); continue; }
    if (b.kind === 'crown') { drawCrown(px(b.e, b.n), py(b.e, 0), K * 3); continue; }
    const xl = px(b.e, b.n + b.w / 2), xr = px(b.e, b.n - b.w / 2);
    if (xl > viewW + 20 || xr + 200 * K < -20) continue;
    if (b.curve) { drawCurvedTower(b, px, py, K); continue; }
    const e2 = b.e + (b.d || b.w * 0.8), nr = b.n - b.w / 2, xr2 = px(e2, nr);
    ctx.lineWidth = 1.5; ctx.strokeStyle = shade(b.c, 0.62);
    if (b.h < CITY_EYE) { ctx.fillStyle = shade(b.c, 1.08); poly([[xl, py(b.e, b.h)], [xr, py(b.e, b.h)], [xr2, py(e2, b.h)], [px(e2, b.n + b.w / 2), py(e2, b.h)]]); ctx.fill(); ctx.stroke(); }
    if (xr2 > xr + 0.5) {
      ctx.fillStyle = shade(b.c, 0.86);
      poly([[xr, py(b.e, 0)], [xr, py(b.e, b.h)], [xr2, py(e2, b.h)], [xr2, py(e2, 0)]]); ctx.fill(); ctx.stroke();
      // floor lines running back towards the vanishing point
      ctx.strokeStyle = shade(b.c, cityLight(b.c) ? 0.74 : 1.18); ctx.lineWidth = 1; ctx.beginPath();
      const rows = Math.floor((b.h * K) / 8);
      for (let r = 1; r < rows; r++) { const z = (b.h * r) / rows; ctx.moveTo(xr, py(b.e, z)); ctx.lineTo(xr2, py(e2, z)); }
      ctx.stroke();
    }
    drawCityTower(b, xl, py(b.e, 0), K);
  }
  // sailboats on Perth Water, drifting across, smaller further off
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? 1 : -1, e = 1150 + i * 330, lo = shoreN(PERTH_FAR_SHORE, e) + 120, hi = shoreN(PERTH_SHORE, e) - 60;
    const n = lo + (hi - lo) * ((((i * 0.37 + dir * game.t * 0.01) % 1) + 1) % 1);
    const x = px(e, n), y = py(e, 0), s = CITY_F / e / 0.6;
    if (x < -40 || x > viewW + 40) continue;
    ctx.fillStyle = '#3d4a5a'; ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 2 * s); ctx.lineTo(x + 12 * s, y - 2 * s); ctx.lineTo(x + 8 * s, y + 3 * s); ctx.lineTo(x - 8 * s, y + 3 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, y - 4 * s); ctx.lineTo(x, y - 32 * s); ctx.lineTo(x + 14 * s * dir, y - 4 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ['#ff6b6b', '#4aa8ff', '#ffd23f'][i % 3]; ctx.fillRect(dir > 0 ? x : x - 4 * s, y - 14 * s, 4 * s, 4 * s);
  }
  // the Narrows Bridge, nearest of all: twin freeway decks (road, lane marks, cars) on slim piers, running low and
  // close, nearly level, across the bottom right to Mill Point. Decks are drawn wider than life so they read as a road.
  { const A = NARROWS_A, B = NARROWS_B, deck = NARROWS_DECK, thick = 7, half = 17, piers = 16;
    for (const de of [50, 0]) { // the far deck first
      const P = (f, de2, z) => { const e = A[0] + (B[0] - A[0]) * f + de2, n = A[1] + (B[1] - A[1]) * f; return [px(e, n), py(e, z)]; };
      ctx.fillStyle = '#a49d90';
      for (let k = 0; k <= piers; k++) {
        const [x, y0] = P(k / piers, de, 0), [, y1] = P(k / piers, de, deck - thick), e = A[0] + (B[0] - A[0]) * (k / piers) + de;
        if (x < -10 || x > viewW + 10) continue;
        const w = Math.max(2, 7 * CITY_F / e); ctx.fillRect(x - w / 2, y1, w, y0 - y1);
      }
      // the side facing the lookout, then the road on top
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#7d776c'; ctx.fillStyle = '#ece6da';
      poly([P(0, de - half, deck), P(1, de - half, deck), P(1, de - half, deck - thick), P(0, de - half, deck - thick)]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8c8f94';
      poly([P(0, de - half, deck), P(1, de - half, deck), P(1, de + half, deck), P(0, de + half, deck)]); ctx.fill(); ctx.stroke();
      // white lane dashes, then cars driving each way
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let k = 0; k < 40; k += 2) { const a = P(k / 40, de, deck), b2 = P((k + 1) / 40, de, deck); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); }
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const dir = i % 2 ? 1 : -1, f = ((i / 7 + dir * game.t * 0.015 + de * 0.003) % 1 + 1) % 1, [x, y] = P(f, de + dir * half * 0.5, deck);
        if (x < -10 || x > viewW + 10) continue;
        const s = Math.max(2, 7 * CITY_F / (A[0] + (B[0] - A[0]) * f + de));
        drawCar(x, y, s, (B[1] < A[1] ? 1 : -1) * dir, ['#e2574c', '#ffffff', '#3d8be0', '#f2b233', '#3a3f46', '#ffffff', '#5fae5a'][i]);
      }
    } }
  // the escarpment: bush and tall white-trunked gums, then the near lawn rise
  hillLayer(0.4, 72, 16, 0.006, 8, 0.017, th.mid, 'rgba(60,80,30,.35)', camX, 2);
  const goff = Math.floor(camX * 0.4 / 150) * 150;
  for (let x = -150; x < viewW + 300; x += 150) {
    const wx = x + goff, h = hash(wx / 150 | 0, 7);
    const gx = wx - camX * 0.4 + (h % 60), gy = viewH - 72 - (Math.sin(wx * 0.006 + 2) * 16 + Math.sin(wx * 0.017 + 4.6) * 8) + 4;
    const tall = 70 + (h % 40);
    ctx.lineWidth = 6; ctx.strokeStyle = '#e9e2d4'; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 10, gy - tall * 0.5, gx + (h % 20) - 10, gy - tall); ctx.stroke();
    for (const [dx, dy, r] of [[-16, 0, 16], [14, 4, 15], [0, -12, 18]]) circ(gx + (h % 20) - 10 + dx, gy - tall + dy, r, h % 2 ? '#5f8a3e' : '#6c9846');
  }
  hillLayer(0.65, 36, 10, 0.009, 5, 0.022, th.near, 'rgba(40,70,25,.4)', camX, 6);
}

// Rottnest Island: open turquoise sea to the horizon with a ferry far out, low dunes with the Wadjemup Lighthouse
// on its hill (a white stone tower, a dark lantern with a gallery rail), then a pale bike path with parked bikes
// along the near dune.
function drawRottnestBackdrop(th, camX) {
  const hy = viewH - 175; // the horizon
  ctx.fillStyle = th.sea; ctx.fillRect(0, hy, viewW, viewH - hy);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, hy, viewW, 3);
  ctx.strokeStyle = th.seaHi; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = mod(i * 113 - camX * 0.1 + game.t * 6, viewW + 40) - 20, y = hy + 8 + (i * 17) % 70;
    ctx.globalAlpha = 0.3 + 0.35 * Math.sin(game.t * 2 + i); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // a ferry far out on the horizon, sailing slowly
  { const x = mod(game.t * 10 - camX * 0.05, viewW + 160) - 80, y = hy + 10;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 14, y - 7, 28, 5); ctx.fillRect(x - 6, y - 11, 14, 4);
    ctx.fillStyle = '#e2574c'; ctx.fillRect(x - 16, y - 2, 32, 3); }
  // the far dunes, with the lighthouse on the highest one
  const par = 0.25, base = 120, a1 = 22, f1 = 0.004, a2 = 8, f2 = 0.013, seed = 2;
  const duneY = (sx) => { const wx = sx + camX * par; return viewH - base - (Math.sin(wx * f1 + seed) * a1 + Math.sin(wx * f2 + seed * 2.3) * a2); };
  const span = 2600, lx = mod(viewW * 0.62 - camX * par, span) - 200;
  hillLayer(par, base, a1, f1, a2, f2, th.far, 'rgba(90,120,60,.3)', camX, seed);
  if (lx > -80 && lx < viewW + 80) {
    const gy = duneY(lx) + 4, H = 118, wb = 13, wt = 9;
    ctx.fillStyle = '#d9d2c2'; ctx.beginPath(); ctx.ellipse(lx, gy, 26, 7, 0, 0, 7); ctx.fill(); // the keepers' wall at its foot
    ctx.fillStyle = '#f7f3ea'; ctx.strokeStyle = '#b8ae98'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(lx - wb, gy); ctx.lineTo(lx - wt, gy - H); ctx.lineTo(lx + wt, gy - H); ctx.lineTo(lx + wb, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(184,174,152,.45)'; ctx.fillRect(lx + 3, gy - H, wt - 3, H); // shade down one side
    ctx.fillStyle = '#5b6470'; for (const k of [0.3, 0.55, 0.8]) ctx.fillRect(lx - 2, gy - H * k, 4, 6); // windows
    ctx.fillStyle = '#3f4650'; ctx.fillRect(lx - wt - 4, gy - H - 4, 2 * wt + 8, 4); // gallery
    ctx.strokeStyle = '#3f4650'; ctx.lineWidth = 1.2; ctx.strokeRect(lx - wt - 3, gy - H - 10, 2 * wt + 6, 6); // rail
    ctx.fillStyle = '#fff6c8'; ctx.fillRect(lx - 6, gy - H - 20, 12, 12); // the lantern's glass
    ctx.strokeStyle = '#3f4650'; ctx.strokeRect(lx - 6, gy - H - 20, 12, 12);
    ctx.fillStyle = '#3f4650'; ctx.beginPath(); ctx.moveTo(lx - 8, gy - H - 20); ctx.quadraticCurveTo(lx, gy - H - 32, lx + 8, gy - H - 20); ctx.fill(); // dome
    ctx.fillRect(lx - 1, gy - H - 36, 2, 6);
  }
  // low scrub on the mid dunes
  hillLayer(0.45, 78, 14, 0.007, 6, 0.019, th.mid, 'rgba(70,110,40,.35)', camX, 4);
  // the bike path along the near dune, with bikes parked every so often
  const py = viewH - 52;
  ctx.fillStyle = th.sand; ctx.fillRect(0, py, viewW, 12);
  const boff = Math.floor(camX * 0.6 / 330) * 330;
  for (let x = -330; x < viewW + 660; x += 330) {
    const wx = x + boff, h = hash(wx / 330 | 0, 11);
    if (h % 3 === 0) continue;
    const bx = wx - camX * 0.6 + (h % 90), by = py + 2, col = ['#e2574c', '#3d8be0', '#f2b233'][h % 3];
    ctx.lineWidth = 2; ctx.strokeStyle = '#3a3f46';
    ctx.beginPath(); ctx.arc(bx - 9, by, 6, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(bx + 9, by, 6, 0, 7); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.lineTo(bx - 2, by - 9); ctx.lineTo(bx + 6, by - 9); ctx.lineTo(bx + 9, by); ctx.moveTo(bx - 2, by - 9); ctx.lineTo(bx, by); ctx.lineTo(bx + 6, by - 9); ctx.stroke();
    ctx.strokeStyle = '#3a3f46'; ctx.beginPath(); ctx.moveTo(bx - 4, by - 12); ctx.lineTo(bx + 1, by - 12); ctx.moveTo(bx + 6, by - 9); ctx.lineTo(bx + 5, by - 13); ctx.stroke();
  }
  hillLayer(0.65, 30, 8, 0.009, 4, 0.022, th.near, 'rgba(60,100,35,.4)', camX, 6);
}

// A Norfolk Island pine: a tall straight trunk with tiers of level, drooping branches, narrowing to a point. Dark.
function norfolkPine(x, gy, h, c = '#2d5a3c') {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = Math.max(2, h * 0.03);
  ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - h); ctx.stroke();
  const tiers = Math.max(5, Math.round(h / 16));
  for (let k = 0; k < tiers; k++) {
    const f = k / tiers, y = gy - h * 0.18 - (h * 0.8) * f, w = (1 - f) * h * 0.24 + 4;
    ctx.fillStyle = k % 2 ? c : shade(c, 1.12);
    ctx.beginPath(); ctx.moveTo(x - w, y + 3); ctx.quadraticCurveTo(x - w * 0.5, y - 5, x, y - 4); ctx.quadraticCurveTo(x + w * 0.5, y - 5, x + w, y + 3);
    ctx.quadraticCurveTo(x, y + 1, x - w, y + 3); ctx.fill();
  }
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 3, gy - h + 6); ctx.lineTo(x, gy - h - 6); ctx.lineTo(x + 3, gy - h + 6); ctx.fill();
}

// The Indiana teahouse at Cottesloe, our own simple version: cream two storeys, a ground floor of big round arches,
// white-framed upper windows with fan tops, a pale sage hipped roof with small corner turrets and a central octagonal
// cupola, a blue awning, and wide steps down to the sand. (x, gy): the middle of its base on the sand.
function indianaTeahouse(x, gy) {
  const W = 210, g1 = 40, g2 = 34, cream = '#f1e4c6', creamD = '#d8c49c', white = '#fffdf6', sage = '#b7ceae', sageD = '#89a67e', line = '#8f7a55';
  const L0 = x - W / 2, top = gy - g1 - g2;
  ctx.lineJoin = 'round'; ctx.lineWidth = 1.5; ctx.strokeStyle = line;
  // corner turrets behind the roof line: little square towers with their own pointed sage roofs
  for (const tx of [L0 + 6, L0 + W - 30]) {
    ctx.fillStyle = cream; ctx.fillRect(tx, top - 16, 24, 18); ctx.strokeRect(tx, top - 16, 24, 18);
    ctx.fillStyle = '#7c95a0'; ctx.fillRect(tx + 8, top - 12, 8, 9);
    ctx.fillStyle = sage; ctx.beginPath(); ctx.moveTo(tx - 3, top - 16); ctx.lineTo(tx + 12, top - 34); ctx.lineTo(tx + 27, top - 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // the hipped roof
  ctx.fillStyle = sage; ctx.beginPath(); ctx.moveTo(L0 + 2, top); ctx.lineTo(L0 + 34, top - 24); ctx.lineTo(L0 + W - 34, top - 24); ctx.lineTo(L0 + W - 2, top); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = sageD; ctx.fillRect(L0 + 34, top - 24, W - 68, 3);
  // the central octagonal cupola: a drum with little windows, a sage dome and a finial
  const cx = x;
  ctx.fillStyle = cream; ctx.beginPath(); ctx.moveTo(cx - 17, top - 22); ctx.lineTo(cx - 17, top - 40); ctx.lineTo(cx - 11, top - 44); ctx.lineTo(cx + 11, top - 44); ctx.lineTo(cx + 17, top - 40); ctx.lineTo(cx + 17, top - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = creamD; ctx.beginPath(); ctx.moveTo(cx - 11, top - 44); ctx.lineTo(cx - 11, top - 22); ctx.moveTo(cx + 11, top - 44); ctx.lineTo(cx + 11, top - 22); ctx.stroke(); ctx.strokeStyle = line;
  ctx.fillStyle = '#7c95a0'; for (const wx of [-7, 0, 7]) { rr(cx + wx - 2.5, top - 39, 5, 11, 2.5); ctx.fill(); }
  ctx.fillStyle = sage; ctx.beginPath(); ctx.moveTo(cx - 19, top - 44); ctx.quadraticCurveTo(cx - 14, top - 62, cx, top - 66); ctx.quadraticCurveTo(cx + 14, top - 62, cx + 19, top - 44); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = sageD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, top - 66); ctx.lineTo(cx, top - 75); ctx.stroke(); circ(cx, top - 76, 2, sageD);
  ctx.lineWidth = 1.5; ctx.strokeStyle = line;
  // the two storeys
  ctx.fillStyle = cream; ctx.fillRect(L0, top, W, g1 + g2); ctx.strokeRect(L0, top, W, g1 + g2);
  ctx.fillStyle = 'rgba(180,150,100,.18)'; ctx.fillRect(L0 + W - 22, top, 22, g1 + g2); // the shady end
  ctx.fillStyle = white; ctx.fillRect(L0 - 3, top + g2 - 2, W + 6, 4); ctx.fillRect(L0 - 3, top - 2, W + 6, 3); // cornices
  // upper floor: white-framed windows with fan tops
  for (let k = 0; k < 9; k++) {
    const wx = L0 + 14 + k * ((W - 28) / 8) - 6;
    ctx.fillStyle = white; rr(wx - 2, top + 6, 16, 22, 3); ctx.fill();
    ctx.fillStyle = '#7c95a0'; ctx.fillRect(wx, top + 14, 12, 12);
    ctx.beginPath(); ctx.arc(wx + 6, top + 14, 6, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = white; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(wx + 6, top + 14); ctx.lineTo(wx + 6, top + 8); ctx.moveTo(wx + 6, top + 14); ctx.lineTo(wx + 1.5, top + 10); ctx.moveTo(wx + 6, top + 14); ctx.lineTo(wx + 10.5, top + 10); ctx.moveTo(wx, top + 20); ctx.lineTo(wx + 12, top + 20); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = line;
  }
  // ground floor: a row of big round arches
  const gy0 = top + g2, n = 7, aw = (W - 16) / n;
  for (let k = 0; k < n; k++) {
    const ax = L0 + 8 + k * aw, r = aw / 2 - 3;
    ctx.fillStyle = white; ctx.beginPath(); ctx.moveTo(ax + 1, gy); ctx.lineTo(ax + 1, gy0 + 6 + r); ctx.arc(ax + aw / 2, gy0 + 6 + r, aw / 2 - 1, Math.PI, 0); ctx.lineTo(ax + aw - 1, gy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d7480'; ctx.beginPath(); ctx.moveTo(ax + 4, gy); ctx.lineTo(ax + 4, gy0 + 8 + r); ctx.arc(ax + aw / 2, gy0 + 8 + r, r, Math.PI, 0); ctx.lineTo(ax + aw - 4, gy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(ax + 6, gy0 + 10 + r, 3, g1 - 14 - r);
  }
  // the blue awning over the middle arches
  ctx.fillStyle = '#2f6fb8'; ctx.beginPath(); ctx.moveTo(x - 46, gy0 + 4); ctx.lineTo(x + 46, gy0 + 4); ctx.lineTo(x + 52, gy0 + 16); ctx.lineTo(x - 52, gy0 + 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; for (let k = -5; k < 5; k += 2) ctx.fillRect(x + k * 10 + 2, gy0 + 6, 8, 9);
  ctx.fillStyle = '#2f6fb8'; for (let k = -52; k < 52; k += 8) { ctx.beginPath(); ctx.arc(x + k + 4, gy0 + 16, 4, 0, Math.PI); ctx.fill(); }
  // wide steps down to the sand
  ctx.fillStyle = '#e9dcbc';
  for (let s = 0; s < 4; s++) { const sw = 70 + s * 14; ctx.fillRect(x - sw / 2, gy - 8 + s * 3, sw, 3); }
  ctx.strokeStyle = 'rgba(143,122,85,.6)'; ctx.lineWidth = 1;
  for (let s = 0; s < 4; s++) { const sw = 70 + s * 14; ctx.beginPath(); ctx.moveTo(x - sw / 2, gy - 8 + s * 3); ctx.lineTo(x + sw / 2, gy - 8 + s * 3); ctx.stroke(); }
}

// Grassy terraces on grey limestone block walls, stepping up from the sand, with people sunbathing and picnicking.
// (x, gy): the bottom left of the lowest wall; w: its width.
function cottesloeTerraces(x, gy, w) {
  const tiers = 4, th = 15;
  for (let k = tiers - 1; k >= 0; k--) {
    const y = gy - (k + 1) * th, inset = k * 10, tw = w - inset;
    ctx.fillStyle = '#b9b4a5'; ctx.fillRect(x + inset, y + 4, tw, th - 4); // the limestone wall
    ctx.strokeStyle = '#8f8a7c'; ctx.lineWidth = 1;
    for (let r = 0; r < 2; r++) for (let b = 0; b < tw / 16; b++) { const bx = x + inset + b * 16 + (r ? 8 : 0); ctx.strokeRect(bx, y + 4 + r * 5.5, 16, 5.5); }
    ctx.fillStyle = '#79b657'; ctx.fillRect(x + inset - 1, y, tw + 1, 5); // the lawn on top
    ctx.fillStyle = '#9fd37a'; ctx.fillRect(x + inset - 1, y, tw + 1, 1.5);
    // people on the lawn: towels with someone lying on them, and a few sitting up
    for (let j = 0; j < 4; j++) {
      const h = hash(k * 7 + j, 13), px = x + inset + 10 + ((j * 47 + h) % Math.max(10, tw - 26));
      if (h % 3 === 0) { // sitting up
        circ(px, y - 7, 2.2, ['#8a5a3c', '#e0b48a', '#5a3a28'][h % 3]);
        ctx.fillStyle = ['#e2574c', '#ffffff', '#3d8be0', '#f2b233'][h % 4]; ctx.fillRect(px - 2.2, y - 5, 4.4, 5);
      } else { // lying on a towel
        ctx.fillStyle = ['#ff8fb8', '#3d8be0', '#f2b233', '#ffffff', '#7fdcff'][h % 5]; ctx.fillRect(px - 7, y - 1.5, 14, 2.5);
        ctx.fillStyle = ['#8a5a3c', '#e0b48a', '#c98f62'][h % 3]; ctx.fillRect(px - 5, y - 3, 9, 2); circ(px + 5.5, y - 2.4, 1.8, ctx.fillStyle);
      }
    }
  }
}

// Cottesloe Beach: low white buildings and a car park along Marine Parade behind, the Indiana teahouse with its
// grassy terraces to its left and tall Norfolk Island pines around it, white sand, then bright turquoise water with
// darker reef patches, small waves and a yellow-and-black pole buoy. (The play area is out on the water in front.)
function drawCottesloeBackdrop(th, camX) {
  const sandY = viewH - 118, seaY = viewH - 100;
  // Marine Parade, far behind: low white buildings, a few Norfolk pines, the car park's cars
  const par0 = 0.12, off0 = Math.floor(camX * par0 / 90) * 90;
  for (let x = -90; x < viewW + 180; x += 90) {
    const wx = x + off0, h = hash(wx / 90 | 0, 21), bx = wx - camX * par0;
    const bw = 50 + (h % 30), bh = 18 + (h % 4) * 7;
    ctx.fillStyle = h % 2 ? '#f6f3ec' : '#ece6d8'; ctx.fillRect(bx, sandY - 34 - bh, bw, bh + 6);
    ctx.fillStyle = '#9fb6c4'; for (let k = 0; k < bw / 12 - 1; k++) ctx.fillRect(bx + 5 + k * 12, sandY - 30 - bh + 4, 6, 4);
    if (h % 4 === 0) norfolkPine(bx + bw + 8, sandY - 24, 70 + (h % 20), '#3e6b4a');
  }
  ctx.fillStyle = '#a7a59e'; ctx.fillRect(0, sandY - 28, viewW, 8); // Marine Parade and the car park
  const coff = Math.floor(camX * par0 / 40) * 40;
  for (let x = -40; x < viewW + 80; x += 40) {
    const wx = x + coff, h = hash(wx / 40 | 0, 23); if (h % 3 === 0) continue;
    const cx = wx - camX * par0 + (h % 12), cy = sandY - 22;
    ctx.fillStyle = ['#ffffff', '#e2574c', '#3d8be0', '#3a3f46', '#c9d2da'][h % 5]; rr(cx - 8, cy - 5, 16, 5, 2); ctx.fill(); rr(cx - 5, cy - 8, 9, 4, 2); ctx.fill();
    circ(cx - 5, cy, 1.6, '#222'); circ(cx + 5, cy, 1.6, '#222');
  }
  // the foreshore lawn and the sand
  ctx.fillStyle = '#86bf62'; ctx.fillRect(0, sandY - 20, viewW, 6);
  ctx.fillStyle = th.sand; ctx.fillRect(0, sandY - 14, viewW, seaY - sandY + 16);
  // the teahouse scene, once per span: terraces on its left, pines around it
  const par = 0.3, span = 2000, sx = mod(viewW * 0.55 - camX * par, span) - 400;
  if (sx > -500 && sx < viewW + 500) {
    norfolkPine(sx - 190, sandY - 6, 150); norfolkPine(sx + 150, sandY - 8, 160); norfolkPine(sx + 196, sandY - 4, 132);
    norfolkPine(sx - 262, sandY - 4, 126, '#335f40');
    cottesloeTerraces(sx - 300, sandY, 190);
    indianaTeahouse(sx, sandY);
    norfolkPine(sx - 120, sandY + 2, 104);
    pirateShip(sx + 305, sandY + 2); // the pirate ship playground, along the beach to the right of the pines
  }
  // beach umbrellas and swimmers' towels along the sand
  const par2 = 0.4, off2 = Math.floor(camX * par2 / 140) * 140;
  for (let x = -140; x < viewW + 280; x += 140) {
    const wx = x + off2, h = hash(wx / 140 | 0, 29); if (h % 2) continue;
    const ux = wx - camX * par2 + (h % 60), uy = seaY - 6, col = ['#e2574c', '#f2b233', '#3d8be0', '#ff8fb8'][h % 4];
    ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ux, uy); ctx.lineTo(ux + 2, uy - 20); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ux - 12, uy - 16); ctx.quadraticCurveTo(ux + 2, uy - 30, ux + 16, uy - 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(ux - 2, uy - 21); ctx.quadraticCurveTo(ux + 2, uy - 28, ux + 6, uy - 20); ctx.closePath(); ctx.fill();
  }
  // the sea: bright turquoise, darker reef and weed patches, small breaking waves
  ctx.fillStyle = th.sea; ctx.fillRect(0, seaY, viewW, viewH - seaY);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(0, seaY, viewW, 3); // the wash on the sand
  const par3 = 0.5;
  for (let i = 0; i < 9; i++) {
    const x = mod(i * 260 + (i * 71) % 90 - camX * par3, viewW + 300) - 150, y = seaY + 22 + (i * 23) % 40;
    ctx.fillStyle = th.reef; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.ellipse(x, y, 46 + (i % 3) * 18, 7 + (i % 2) * 4, 0, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = th.seaHi; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = mod(i * 97 - camX * par3 + game.t * 8, viewW + 40) - 20, y = seaY + 10 + (i * 19) % 80;
    ctx.globalAlpha = 0.3 + 0.35 * Math.sin(game.t * 2 + i); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // a yellow-and-black pole buoy standing out of the water, with its cross on top
  const bx = mod(viewW * 0.25 - camX * par3, 1500) - 100;
  if (bx > -40 && bx < viewW + 40) {
    const by = seaY + 30, bob = Math.sin(game.t * 1.6) * 1.5;
    ctx.fillStyle = '#f2c230'; ctx.fillRect(bx - 3, by - 46 + bob, 6, 46);
    ctx.fillStyle = '#1f1f1f'; ctx.fillRect(bx - 3, by - 30 + bob, 6, 12);
    ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx - 7, by - 58 + bob); ctx.lineTo(bx + 7, by - 46 + bob); ctx.moveTo(bx + 7, by - 58 + bob); ctx.lineTo(bx - 7, by - 46 + bob); ctx.stroke();
    ctx.strokeStyle = th.seaHi; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.lineTo(bx + 9, by); ctx.stroke();
  }
}

// The pirate ship playground on the beach at Cottesloe, our own small cartoon version: a brown slatted hull with white
// steel ribs, a pointed bow, white rails, three white masts with T-yardarms, a mesh cabin with a yellow door, and a
// yellow wavy slide off the bow down to the sand, under a yellow shade sail on blue poles. (x, gy): the middle of the
// hull's foot on the sand.
function pirateShip(x, gy) {
  const L0 = x - 92, R0 = x + 78, deck = gy - 34, ink = '#3a2a1c', white = '#f4f2ea';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // the shade sail on its blue poles, behind
  ctx.strokeStyle = '#2f6fd0'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(L0 - 18, gy + 2); ctx.lineTo(L0 - 12, gy - 112); ctx.moveTo(R0 + 52, gy + 2); ctx.lineTo(R0 + 44, gy - 104); ctx.stroke();
  ctx.fillStyle = '#f7c531'; ctx.strokeStyle = '#c99a16'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(L0 - 12, gy - 112); ctx.quadraticCurveTo(x, gy - 98, R0 + 44, gy - 104); ctx.lineTo(x + 10, gy - 126); ctx.closePath(); ctx.fill(); ctx.stroke();
  // three masts with T-yardarms and antenna tips
  for (const [mx, h] of [[x - 56, 64], [x - 6, 76], [x + 40, 62]]) {
    ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx, deck); ctx.lineTo(mx, deck - h); ctx.stroke();
    ctx.strokeStyle = white; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mx, deck - h); ctx.lineTo(mx, deck - h - 12); ctx.stroke(); circ(mx, deck - h - 13, 1.8, '#e2574c');
    for (const yy of h > 70 ? [deck - h + 6, deck - h + 24] : [deck - h + 6]) {
      ctx.fillStyle = white; ctx.strokeStyle = ink; ctx.lineWidth = 1.5; rr(mx - 15, yy - 2, 30, 5, 2.5); ctx.fill(); ctx.stroke();
    }
  }
  // the mesh cabin with its yellow door, near the bow
  const cx = R0 - 50;
  ctx.fillStyle = '#3d8be0'; ctx.strokeStyle = ink; ctx.lineWidth = 1.5; rr(cx - 2, deck - 25, 34, 5, 2); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(cx, deck - 20, 30, 20); ctx.clip();
  ctx.strokeStyle = 'rgba(120,130,138,.7)'; ctx.lineWidth = 0.8;
  for (let k = -20; k < 30; k += 5) { ctx.beginPath(); ctx.moveTo(cx + k, deck); ctx.lineTo(cx + k + 20, deck - 20); ctx.moveTo(cx + k + 20, deck); ctx.lineTo(cx + k, deck - 20); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#f7c531'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx + 10, deck); ctx.lineTo(cx + 10, deck - 16); ctx.lineTo(cx + 20, deck - 16); ctx.lineTo(cx + 20, deck); ctx.stroke();
  // the hull: slats, ribs, a pointed bow on the right
  const hull = () => {
    ctx.beginPath(); ctx.moveTo(L0, deck); ctx.lineTo(R0, deck); ctx.lineTo(R0 + 16, deck - 5);
    ctx.quadraticCurveTo(R0 + 4, gy - 10, R0 - 10, gy); ctx.lineTo(L0 + 4, gy); ctx.quadraticCurveTo(L0 - 4, gy - 16, L0, deck); ctx.closePath();
  };
  hull(); ctx.fillStyle = '#a8683a'; ctx.fill();
  ctx.save(); hull(); ctx.clip();
  for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#93582f' : '#b5753f'; ctx.fillRect(L0 - 6, deck + 4 + k * 7, R0 - L0 + 30, 6); }
  ctx.strokeStyle = white; ctx.lineWidth = 3;
  for (let rx = L0 + 12; rx < R0 + 6; rx += 22) { ctx.beginPath(); ctx.moveTo(rx, deck); ctx.quadraticCurveTo(rx + 3, gy - 14, rx - 1, gy); ctx.stroke(); }
  ctx.restore();
  hull(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#7a4a26'; rr(x - 30, deck + 10, 34, 14, 3); ctx.fill(); ctx.stroke(); // the blank plaque
  // the deck rails: white pickets at each end, rope swags between
  ctx.strokeStyle = white; ctx.lineWidth = 1.8;
  for (const [a, b] of [[L0 + 2, L0 + 40], [R0 - 30, R0 + 4]]) {
    for (let px = a; px <= b; px += 5) { ctx.beginPath(); ctx.moveTo(px, deck); ctx.lineTo(px, deck - 9); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(a, deck - 9); ctx.lineTo(b, deck - 9); ctx.stroke();
  }
  for (let px = L0 + 40; px < R0 - 30; px += 21) { ctx.beginPath(); ctx.moveTo(px, deck - 8); ctx.quadraticCurveTo(px + 10, deck - 2, Math.min(px + 21, R0 - 30), deck - 8); ctx.stroke(); }
  // the yellow wavy slide off the bow, on two blue legs
  ctx.strokeStyle = '#2f6fd0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(R0 + 30, gy - 18); ctx.lineTo(R0 + 30, gy); ctx.moveTo(R0 + 50, gy - 8); ctx.lineTo(R0 + 50, gy); ctx.stroke();
  const sp = (k) => [R0 + 12 + 50 * k, deck + 2 + 32 * k + Math.sin(k * Math.PI * 3) * 3];
  ctx.beginPath(); for (let k = 0; k <= 1.001; k += 0.05) { const [px, py] = sp(k); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.strokeStyle = ink; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#f7c531'; ctx.lineWidth = 6; ctx.stroke();
}

// A small mermaid on a limestone rock out in the sea, our own design (dark hair, a sea-green tail): she waves and
// flicks her tail now and then. (x, y): the rock's waterline middle.
function seaMermaid(x, y) {
  const ink = '#3a2a1c', k = (game.t % 6) / 6, wave = k > 0.75 ? Math.sin(game.t * 12) * 0.5 : 0, flick = k > 0.4 && k < 0.55 ? Math.sin((k - 0.4) / 0.15 * Math.PI) * 0.6 : 0;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = '#d9cfb0'; ctx.strokeStyle = '#a39875'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.quadraticCurveTo(x - 20, y - 16, x - 4, y - 18); ctx.quadraticCurveTo(x + 18, y - 16, x + 24, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(x + 6, y - 16); ctx.rotate(0.3 - flick); // the tail, down the rock's side
  ctx.fillStyle = '#2fae8e'; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(8, 2, 14, 10); ctx.lineTo(10, 13); ctx.quadraticCurveTo(4, 6, -6, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5fd0b0'; ctx.beginPath(); ctx.moveTo(12, 11); ctx.lineTo(20, 8); ctx.lineTo(17, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#f2c7a0'; rr(x - 9, y - 30, 9, 13, 3); ctx.fill(); ctx.stroke(); // her body
  circ(x - 7, y - 26, 2.2, '#ffb347'); circ(x - 2.5, y - 26, 2.2, '#ffb347');
  ctx.strokeStyle = '#f2c7a0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 2, y - 27); ctx.lineTo(x + 3 + Math.sin(wave) * 3, y - 38); ctx.stroke(); // the waving arm
  circ(x - 4.5, y - 34, 6, '#5a3622'); circ(x - 4.5, y - 35, 4.5, '#f2c7a0'); circ(x - 9, y - 37, 1.6, '#ff9ad2');
}

// Pirate Ship: the beach playground at Cottesloe, looking out to sea. The sea to the horizon with Fremantle's cranes
// far off on the left and white houses on the headland on the right, the mermaid on her rock, then the beach: Norfolk
// Island pines on a lawn, timber poles, the surfer statue, the yellow shade sail on blue poles. (The play area is the
// sand in front.)
function drawPlaygroundBackdrop(th, camX) {
  const hz = Math.min(viewH - 270, viewH * 0.5), beachY = viewH - 178; // a strip of beach and lawn shows above the play sand
  ctx.fillStyle = th.sea; ctx.fillRect(0, hz, viewW, beachY - hz + 6);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, hz, viewW, 2);
  // Fremantle's cranes on the horizon, far to the south
  const fx = viewW * 0.08 - camX * 0.006;
  ctx.strokeStyle = '#8ea0b0'; ctx.lineWidth = 2;
  for (let k = 0; k < 4; k++) {
    const x = fx + k * 24;
    ctx.beginPath(); ctx.moveTo(x - 5, hz); ctx.lineTo(x - 3, hz - 24); ctx.moveTo(x + 5, hz); ctx.lineTo(x + 3, hz - 24); ctx.moveTo(x - 10, hz - 24); ctx.lineTo(x + 16, hz - 26); ctx.lineTo(x + 2, hz - 34); ctx.stroke();
  }
  // a headland to the north with white houses
  const nx = viewW * 0.8 - camX * 0.02;
  ctx.fillStyle = '#a9b98e'; ctx.beginPath(); ctx.moveTo(nx - 160, hz + 1); ctx.quadraticCurveTo(nx - 40, hz - 34, nx + 160, hz - 30); ctx.lineTo(nx + 260, hz + 1); ctx.closePath(); ctx.fill();
  for (let k = 0; k < 7; k++) {
    const h = hash(k, 31), x = nx - 90 + k * 34, y = hz - 14 - Math.min(16, k * 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 8 - (h % 6), 22, 10 + (h % 6)); ctx.fillStyle = h % 2 ? '#c96a4a' : '#8a9aa6'; ctx.fillRect(x - 2, y - 10 - (h % 6), 26, 3);
  }
  // reef patches and little waves
  for (let i = 0; i < 7; i++) {
    const x = mod(i * 280 + (i * 53) % 90 - camX * 0.2, viewW + 300) - 150, y = hz + 30 + (i * 29) % 70;
    ctx.fillStyle = th.reef; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.ellipse(x, y, 40 + (i % 3) * 16, 5 + (i % 2) * 3, 0, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.strokeStyle = th.seaHi; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = mod(i * 101 - camX * 0.2 + game.t * 6, viewW + 40) - 20, y = hz + 10 + (i * 17) % (beachY - hz - 16);
    ctx.globalAlpha = 0.3 + 0.3 * Math.sin(game.t * 2 + i); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // the mermaid on her rock, once, near the start (the level's own mermaid is near the end)
  const mx = viewW * 0.62 - camX * 0.2;
  if (mx > -60 && mx < viewW + 60) seaMermaid(mx, hz + 62);
  // the beach
  ctx.fillStyle = th.sand; ctx.fillRect(0, beachY, viewW, viewH - beachY);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(0, beachY, viewW, 3); // the wash
  const par = 0.35, span = 1600, sx = mod(viewW * 0.4 - camX * par, span) - 300;
  if (sx > -500 && sx < viewW + 500) {
    ctx.fillStyle = th.lawn; ctx.beginPath(); ctx.ellipse(sx - 120, beachY + 30, 170, 16, 0, 0, 7); ctx.fill();
    norfolkPine(sx - 220, beachY + 26, 150); norfolkPine(sx - 150, beachY + 30, 120, '#335f40'); norfolkPine(sx - 30, beachY + 28, 136);
    // the surfer statue on its plinth
    const ux = sx - 90, uy = beachY + 22;
    ctx.fillStyle = '#b9b4a5'; ctx.fillRect(ux - 8, uy - 10, 16, 10);
    ctx.strokeStyle = '#6b7a7e'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(ux - 4, uy - 10); ctx.lineTo(ux, uy - 22); ctx.lineTo(ux + 4, uy - 10); ctx.moveTo(ux, uy - 22); ctx.lineTo(ux, uy - 34); ctx.moveTo(ux - 9, uy - 30); ctx.lineTo(ux + 9, uy - 28); ctx.stroke();
    circ(ux, uy - 38, 3.5, '#6b7a7e');
    ctx.fillStyle = '#7f9094'; ctx.beginPath(); ctx.ellipse(ux + 12, uy - 24, 3, 14, 0.2, 0, 7); ctx.fill(); // the board under the arm
    // the shade sail on blue poles
    ctx.strokeStyle = '#2f6fd0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx + 80, beachY + 40); ctx.lineTo(sx + 86, beachY - 100); ctx.moveTo(sx + 330, beachY + 40); ctx.lineTo(sx + 322, beachY - 86); ctx.stroke();
    ctx.fillStyle = 'rgba(247,197,49,.92)'; ctx.strokeStyle = '#c99a16'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx + 86, beachY - 100); ctx.quadraticCurveTo(sx + 200, beachY - 84, sx + 322, beachY - 86); ctx.lineTo(sx + 220, beachY - 122); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // timber poles along the beach
  const off = Math.floor(camX * 0.45 / 120) * 120;
  for (let x = -120; x < viewW + 240; x += 120) {
    const wx = x + off, h = hash(wx / 120 | 0, 37); if (h % 3 === 0) continue;
    const px = wx - camX * 0.45 + (h % 40), ph = 28 + (h % 14);
    ctx.fillStyle = '#9a6a3c'; ctx.fillRect(px - 3, beachY + 20 - ph, 6, ph); ctx.fillStyle = '#e0b47a'; ctx.fillRect(px - 3, beachY + 20 - ph, 6, 3);
  }
}

// Cottesloe Terraces, looking out from the lawn: the sea to the horizon with darker reef, the long limestone groyne
// running out into it, the beach below with umbrellas, Norfolk Island pines along the foreshore, and the lawn's far
// tiers at the bottom. (The play area is the tiers in front.)
function drawTerracesBackdrop(th, camX) {
  const hz = viewH * 0.5, beachY = viewH - 150;
  ctx.fillStyle = th.sea; ctx.fillRect(0, hz, viewW, beachY - hz);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, hz, viewW, 2);
  const par0 = 0.06;
  for (let i = 0; i < 6; i++) { // reef patches
    const x = mod(i * 330 + (i * 71) % 90 - camX * par0, viewW + 400) - 200, y = hz + 18 + (i * 29) % Math.max(20, beachY - hz - 30);
    ctx.fillStyle = th.reef; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.ellipse(x, y, 60 + (i % 3) * 20, 6 + (i % 2) * 3, 0, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the groyne: a long low line of pale limestone rocks out to sea, once per span
  const par1 = 0.15, gx = mod(viewW * 0.3 - camX * par1, 1800) - 300;
  if (gx > -400 && gx < viewW + 100) {
    ctx.fillStyle = '#cdbf98';
    ctx.beginPath(); ctx.moveTo(gx, beachY); ctx.lineTo(gx + 260, hz + 22); ctx.lineTo(gx + 300, hz + 20); ctx.lineTo(gx + 304, hz + 26); ctx.lineTo(gx + 60, beachY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a99a72'; for (let k = 0; k < 9; k++) { const t = k / 9; circ(gx + 30 + t * 260, beachY - t * (beachY - hz - 22) - 2, 5 - t * 3, '#a99a72'); }
  }
  ctx.strokeStyle = th.seaHi; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const x = mod(i * 113 - camX * 0.12 + game.t * 6, viewW + 40) - 20, y = hz + 10 + (i * 23) % Math.max(20, beachY - hz - 14);
    ctx.globalAlpha = 0.25 + 0.3 * Math.sin(game.t * 2 + i); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // the beach and its umbrellas
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(0, beachY - 3, viewW, 3);
  ctx.fillStyle = th.sand; ctx.fillRect(0, beachY, viewW, viewH - beachY);
  const par2 = 0.25, off2 = Math.floor(camX * par2 / 120) * 120;
  for (let x = -120; x < viewW + 240; x += 120) {
    const wx = x + off2, h = hash(wx / 120 | 0, 31); if (h % 3 === 0) continue;
    const ux = wx - camX * par2 + (h % 50), uy = beachY + 26, col = ['#e2574c', '#f2b233', '#3d8be0', '#ff8fb8'][h % 4];
    ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ux, uy); ctx.lineTo(ux + 2, uy - 18); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ux - 11, uy - 14); ctx.quadraticCurveTo(ux + 2, uy - 27, ux + 15, uy - 16); ctx.closePath(); ctx.fill();
  }
  // Norfolk pines along the foreshore
  const par3 = 0.35, off3 = Math.floor(camX * par3 / 170) * 170;
  for (let x = -170; x < viewW + 340; x += 170) {
    const wx = x + off3, h = hash(wx / 170 | 0, 37); if (h % 4 === 0) continue;
    norfolkPine(wx - camX * par3 + (h % 60), beachY + 50, 130 + (h % 40), h % 2 ? '#2d5a3c' : '#335f40');
  }
  // the far tiers: low limestone walls with lawn, stepping down toward the sand
  const par4 = 0.5, off4 = Math.floor(camX * par4 / 220) * 220;
  for (let x = -220; x < viewW + 440; x += 220) {
    const wx = x + off4, bx = wx - camX * par4, h = hash(wx / 220 | 0, 41), y = viewH - 64 + (h % 3) * 8;
    ctx.fillStyle = '#d9cba0'; ctx.fillRect(bx, y + 6, 222, viewH - y);
    ctx.strokeStyle = 'rgba(120,98,58,.35)'; ctx.lineWidth = 1; for (let k = 0; k < 14; k++) ctx.strokeRect(bx + k * 16 + ((h % 2) * 8), y + 8, 16, 8);
    ctx.fillStyle = '#6cb04a'; ctx.fillRect(bx, y, 222, 8);
  }
}

// Fremantle port: the harbour from the quay. Far shore with its container cranes and stacks small on the horizon,
// the Round House (a low white twelve-sided limestone house) on its knoll, fishing boats bobbing at their moorings,
// and the harbour water filling the bottom of the screen, so every gap between the quays reads as water.
function drawFremantleBackdrop(th, camX) {
  const hz = viewH * 0.52;
  // the far shore: a low grey strip, tiny gantry cranes and container stacks along it
  ctx.fillStyle = th.far; ctx.fillRect(0, hz - 16, viewW, 18);
  const par0 = 0.08, off0 = Math.floor(camX * par0 / 150) * 150;
  for (let x = -150; x < viewW + 300; x += 150) {
    const wx = x + off0, h = hash(wx / 150 | 0, 51), bx = wx - camX * par0 + (h % 40);
    if (h % 3 === 0) { // a gantry crane: two legs, a boom
      ctx.strokeStyle = h % 2 ? '#d9574a' : '#7f8c99'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx, hz - 14); ctx.lineTo(bx + 4, hz - 62); ctx.moveTo(bx + 22, hz - 14); ctx.lineTo(bx + 18, hz - 62);
      ctx.moveTo(bx - 24, hz - 58); ctx.lineTo(bx + 52, hz - 58); ctx.moveTo(bx + 4, hz - 40); ctx.lineTo(bx + 18, hz - 40); ctx.stroke();
    }
    for (let k = 0; k < 3; k++) { // container stacks, small and bright
      ctx.fillStyle = BOX_C[(h + k) % BOX_C.length][0]; ctx.globalAlpha = 0.7;
      ctx.fillRect(bx + 40 + k * 15, hz - 16 - (k % 2 + 1) * 6, 14, (k % 2 + 1) * 6);
    }
    ctx.globalAlpha = 1;
  }
  // the harbour
  const g = ctx.createLinearGradient(0, hz, 0, viewH);
  g.addColorStop(0, '#6fb3da'); g.addColorStop(1, th.sea);
  ctx.fillStyle = g; ctx.fillRect(0, hz + 2, viewW, viewH - hz);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(0, hz + 2, viewW, 2);
  // the Round House on its limestone knoll, once per span
  const par1 = 0.18, rx = mod(viewW * 0.2 - camX * par1, 1700) - 300;
  if (rx > -200 && rx < viewW + 200) {
    ctx.fillStyle = '#d9c99c'; ctx.beginPath(); ctx.ellipse(rx, hz + 4, 120, 34, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f4efe2'; ctx.strokeStyle = '#a89a78'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rx - 44, hz - 22); ctx.lineTo(rx - 38, hz - 52); ctx.lineTo(rx + 38, hz - 52); ctx.lineTo(rx + 44, hz - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9bf9e'; for (const dx of [-20, 20]) ctx.fillRect(rx + dx - 1, hz - 52, 2, 30); // the corners of its sides
    ctx.fillStyle = '#e8e0cc'; ctx.fillRect(rx - 40, hz - 58, 80, 7);
    ctx.fillStyle = '#6e6250'; rr(rx - 6, hz - 42, 12, 20, 5); ctx.fill(); // its door
    ctx.fillStyle = '#5d7f9a'; ctx.fillRect(rx - 31, hz - 44, 7, 8); ctx.fillRect(rx + 24, hz - 44, 7, 8);
    ctx.strokeStyle = '#7a7a7a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(rx + 30, hz - 58); ctx.lineTo(rx + 30, hz - 84); ctx.stroke(); // flagpole
    ctx.fillStyle = '#3d8be0'; ctx.beginPath(); ctx.moveTo(rx + 30, hz - 84); ctx.lineTo(rx + 44, hz - 80 + Math.sin(game.t * 3)); ctx.lineTo(rx + 30, hz - 76); ctx.closePath(); ctx.fill();
  }
  // fishing boats at their moorings, bobbing
  const par2 = 0.3, off2 = Math.floor(camX * par2 / 230) * 230;
  for (let x = -230; x < viewW + 460; x += 230) {
    const wx = x + off2, h = hash(wx / 230 | 0, 53); if (h % 3 === 0) continue;
    const bx = wx - camX * par2 + (h % 80), by = hz + 26 + (h % 4) * 9 + Math.sin(game.t * 1.4 + h) * 2;
    const hull = ['#ffffff', '#e2574c', '#3d8be0', '#f2b233'][h % 4], trim = hull === '#ffffff' ? '#3d8be0' : '#ffffff';
    ctx.fillStyle = hull; ctx.strokeStyle = '#3c4650'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx - 30, by - 10); ctx.lineTo(bx + 34, by - 12); ctx.lineTo(bx + 24, by); ctx.lineTo(bx - 24, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = trim; ctx.fillRect(bx - 27, by - 8, 56, 2);
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(bx - 14, by - 24, 20, 13); ctx.strokeRect(bx - 14, by - 24, 20, 13); // the wheelhouse
    ctx.fillStyle = '#7fc6ec'; ctx.fillRect(bx - 10, by - 21, 6, 5); ctx.fillRect(bx - 1, by - 21, 5, 5);
    ctx.strokeStyle = '#5a5f66'; ctx.beginPath(); ctx.moveTo(bx + 14, by - 11); ctx.lineTo(bx + 14, by - 46); ctx.lineTo(bx + 32, by - 12); ctx.moveTo(bx + 14, by - 46); ctx.lineTo(bx - 26, by - 11); ctx.stroke(); // mast and its lines
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(bx - 34, by + 2); ctx.lineTo(bx + 30, by + 2); ctx.stroke();
  }
  // ripples, and the near water a shade darker
  ctx.strokeStyle = th.seaHi; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const x = mod(i * 109 - camX * 0.4 + game.t * 7, viewW + 40) - 20, y = hz + 14 + (i * 31) % Math.max(30, viewH - hz - 20);
    ctx.globalAlpha = 0.25 + 0.3 * Math.sin(game.t * 2 + i); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBackground(theme, camX, camY) {
  const th = THEMES[theme] || THEMES.meadow;
  const g = ctx.createLinearGradient(0, 0, 0, viewH);
  g.addColorStop(0, th.skyTop); g.addColorStop(1, th.skyBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, viewH);
  const sx = viewW - 110, sy = 84;
  if (th.night) {
    // stars that twinkle slowly, then a round moon with a soft glow and a few pale craters
    for (let i = 0; i < 60; i++) {
      const x = mod(i * 157 + (i * i * 31) % 97 - camX * 0.03, viewW + 40) - 20, y = 12 + (i * 89) % Math.max(60, viewH * 0.62);
      const a = 0.45 + 0.4 * Math.sin(game.t * (0.8 + (i % 5) * 0.3) + i);
      circ(x, y, i % 7 === 0 ? 2.2 : 1.3, `rgba(255,250,220,${a.toFixed(2)})`);
    }
    circ(sx, sy, 74, 'rgba(255,246,208,.12)');
    circ(sx, sy, 58, 'rgba(255,246,208,.18)');
    ctx.lineWidth = 3; circ(sx, sy, 42, th.sun, '#d8c98a');
    circ(sx - 13, sy - 8, 8, '#efe3b4'); circ(sx + 12, sy + 10, 6, '#efe3b4'); circ(sx + 8, sy - 16, 4, '#efe3b4');
  } else if (th.style === 'perth') {
    // golden afternoon: a low, warm sun with a wide glow
    const px = viewW * 0.8, py = viewH * 0.34;
    circ(px, py, 120, 'rgba(255,214,140,.22)'); circ(px, py, 84, 'rgba(255,228,160,.32)');
    ctx.lineWidth = 3; circ(px, py, 46, th.sun, '#f0a83c');
  } else {
    // sun
    circ(sx, sy, 60, 'rgba(255,255,255,.25)');
    circ(sx, sy, 44, th.sun, '#f0b429');
  }
  // clouds, slow
  const span = Math.max(1900, viewW + 500);
  for (const c of CLOUDS) {
    const x = mod(c.ox - camX * 0.12 - 120, span) - 140;
    drawCloud(x, c.y - camY * 0.04, c.s, th.cloud, 'rgba(120,170,220,.35)');
  }
  ctx.lineJoin = 'round';
  if (th.style === 'perth') { drawPerthBackdrop(th, camX); return; }
  if (th.style === 'rottnest') { drawRottnestBackdrop(th, camX); return; }
  if (th.style === 'cottesloe') { drawCottesloeBackdrop(th, camX); return; }
  if (th.style === 'terraces') { drawTerracesBackdrop(th, camX); return; }
  if (th.style === 'fremantle') { drawFremantleBackdrop(th, camX); return; }
  if (th.style === 'playground') { drawPlaygroundBackdrop(th, camX); return; }
  if (th.style === 'mesa') {
    mesaLayer(0.2, 120, 110, 420, th.far, 'rgba(120,60,40,.3)', camX, 1);
    mesaLayer(0.4, 70, 80, 340, th.mid, 'rgba(110,45,20,.35)', camX, 3);
    hillLayer(0.65, 40, 12, 0.008, 6, 0.02, th.near, 'rgba(90,36,16,.45)', camX, 5);
    // spinifex tufts on the near rise
    const off = Math.floor(camX * 0.65 / 90) * 90;
    ctx.strokeStyle = '#b9a24a'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let x = -90; x < viewW + 180; x += 90) {
      const wx = x + off;
      const wxp = wx - camX * 0.65 + (hash(wx / 90 | 0, 4) % 40);
      const y = viewH - 40 - (Math.sin(wx * 0.008 + 5) * 12 + Math.sin(wx * 0.02 + 11.5) * 6) + 6;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(wxp, y); ctx.lineTo(wxp + k * 4, y - 10 + Math.abs(k) * 2); ctx.stroke(); }
    }
    return;
  }
  if (th.style === 'sky') {
    // far floating islands, then a soft cloud sea at the bottom
    const span = Math.max(1600, viewW + 400);
    for (let i = 0; i < 5; i++) {
      const x = mod(i * 340 + 90 - camX * 0.18, span) - 120;
      farIsland(x, 150 + ((i * 71) % 130) - camY * 0.05, 0.7 + (i % 3) * 0.25, th.near, th.rock || '#c9b8a6');
    }
    for (let x = -60; x < viewW + 120; x += 70) {
      const wx = x + mod(-camX * 0.3, 70);
      circ(wx, viewH - 18 + Math.sin(x * 0.05) * 6, 46, th.far);
    }
    for (let x = -40; x < viewW + 120; x += 90) {
      const wx = x + mod(-camX * 0.5, 90);
      circ(wx, viewH + 6 + Math.cos(x * 0.04) * 6, 44, th.sea || '#ffffff');
    }
    return;
  }
  hillLayer(0.2, 150, 40, 0.0042, 18, 0.011, th.far, 'rgba(60,90,140,.25)', camX, 1);
  hillLayer(0.4, 100, 30, 0.006, 14, 0.015, th.mid, 'rgba(40,100,60,.3)', camX, 3);
  // near layer with tiny flowers
  hillLayer(0.65, 46, 20, 0.008, 9, 0.02, th.near, 'rgba(30,110,50,.45)', camX, 5);
  const off = Math.floor(camX * 0.65 / 70) * 70;
  for (let x = -70; x < viewW + 140; x += 70) {
    const wx = x + off;
    const hh = hash(wx / 70 | 0, 9);
    const wxp = wx - camX * 0.65;
    const y = viewH - 46 - (Math.sin(wx * 0.008 + 5) * 20 + Math.sin(wx * 0.02 + 11.5) * 9) + 4;
    const col = ['#ff6fa8', '#fff2a0', '#ffffff', '#c59bff'][hh % 4];
    ctx.strokeStyle = '#2f8a2c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(wxp + 12, y); ctx.lineTo(wxp + 12, y + 8); ctx.stroke();
    circ(wxp + 12, y, 4, col, '#7a3b0e');
  }
}

// ---------------------------------------------------------------- world drawing
const DIRT = '#b9783c', EDGE = '#5a3216', GRASS = '#5fd35a', GRASS_D = '#2f8a2c'; // menu meadow strip

// Billabong water: a deep layer behind the cat and items, a thin one in front (so a swimming cat looks under
// water), and a rippling light line on the surface.
// The black swan's arena: a sheet of river shallows over the ground top (looks only). The back layer is the water
// with drifting ripples, the front a thin see-through band over the feet so the cat and swan wade; under a gliding
// swan, its shadow and a wake.
function drawShallows(L, cam, front) {
  const S = L.shallows;
  if (!S) return;
  const th = THEMES[L.def.theme] || {};
  const river = th.river || '#4a98d2', hi = th.riverHi || '#bfe3f7';
  const x0 = Math.max(S.x0, cam.x - T), x1 = Math.min(S.x1, cam.x + viewW + T);
  if (x1 <= x0) return;
  ctx.save();
  if (!front) {
    ctx.globalAlpha = 0.85; ctx.fillStyle = river; ctx.fillRect(x0, S.y - 5, x1 - x0, 14);
    ctx.globalAlpha = 0.9; ctx.strokeStyle = hi; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let x = Math.floor(x0 / 48) * 48; x < x1; x += 48) {
      const dx = ((game.t * 14 + x * 0.37) % 48);
      ctx.beginPath(); ctx.moveTo(x + dx, S.y + 1); ctx.lineTo(x + dx + 14, S.y + 1); ctx.stroke();
    }
  } else {
    ctx.globalAlpha = 0.35; ctx.fillStyle = river; ctx.fillRect(x0, S.y - 6, x1 - x0, 6);
    const b = L.boss;
    if (b && b.alive && b.state === 'glide') {
      const cx = b.x + b.w / 2;
      ctx.globalAlpha = 0.25; ctx.fillStyle = '#1b3550';
      ctx.beginPath(); ctx.ellipse(cx, S.y - 1, b.w * 0.6, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.8; ctx.strokeStyle = hi; ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) { const wx = cx - b.dir * i * 22; ctx.beginPath(); ctx.ellipse(wx, S.y - 2, 6 + i * 4, 2, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  ctx.restore();
}

function drawWater(L, cam, front) {
  const W = L.water;
  if (!W || !W.any) return;
  const x0 = Math.max(0, Math.floor(cam.x / T) - 1), x1 = Math.min(L.nx - 1, Math.ceil((cam.x + viewW) / T) + 1);
  ctx.save();
  ctx.globalAlpha = front ? 0.32 : 0.75;
  const th = THEMES[L.def.theme] || {};
  const fresh = front ? '#5cc6d0' : (th.sea || '#2f8f9c'), salty = front ? (th.lakeHi || '#ffe0ea') : (th.lake || '#f2a3bd'); // Rottnest: salt lake pink
  for (let ty = 0; ty < L.ny; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * L.nx + tx;
    if (!W.wet[i]) continue;
    ctx.fillStyle = W.salt && W.salt[i] ? salty : fresh;
    ctx.fillRect(tx * T, ty * T, T, T);
  }
  if (front) {
    ctx.globalAlpha = 0.9; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let tx = x0; tx <= x1; tx++) {
      const sy = W.top[tx];
      if (!isFinite(sy)) continue;
      ctx.strokeStyle = W.salt && W.salt[Math.floor(sy / T) * L.nx + tx] ? '#fff4f7' : '#d8f6fa';
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) { const x = tx * T + k * 4, y = sy + 2 + Math.sin(game.t * 3 + x * 0.12) * 2; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Night (a theme with night: true): the ground and clouds are darkened, except in soft circles of light around the
// cat and each glow-worm colony. Drawn on its own canvas: a mask of the tiles in view, the dark filled into it,
// then the light cut out. The cat, gumnuts, critters and flags are drawn after, so they always show clearly.
let nightCv = null, nightCtx = null;
function drawNight(L, cam, p) {
  const th = THEMES[L.def.theme] || {};
  if (!th.night) return;
  if (!nightCv) { nightCv = document.createElement('canvas'); nightCtx = nightCv.getContext('2d'); }
  if (nightCv.width !== canvas.width || nightCv.height !== canvas.height) { nightCv.width = canvas.width; nightCv.height = canvas.height; }
  const o = nightCtx;
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.globalCompositeOperation = 'source-over';
  o.clearRect(0, 0, nightCv.width, nightCv.height);
  o.setTransform(ctx.getTransform());
  const x0 = Math.max(0, Math.floor(cam.x / T) - 1), x1 = Math.min(L.nx - 1, Math.ceil((cam.x + viewW) / T) + 1);
  o.fillStyle = '#000';
  for (let ty = 0; ty < L.ny; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = L.tiles[ty * L.nx + tx];
    if (t === 1) o.fillRect(tx * T, ty * T, T, ty === L.ny - 1 ? T + 50 : T); // the bottom row: its rocky underside too
    else if (t === 2) { // the cloud's own shape (as drawTiles draws it), so no dark box shows under it
      const x = tx * T, y = ty * T;
      o.beginPath(); o.roundRect(x - 1, y - 2, T + 2, 15, 7); o.fill();
      if (th.style !== 'cave') { o.beginPath(); o.arc(x + 10, y - 2, 6, 0, 7); o.arc(x + 22, y - 3, 7, 0, 7); o.fill(); } // a cave's root shelf has no puffs
    }
  }
  o.globalCompositeOperation = 'source-in';
  o.fillStyle = `rgba(${th.shade || '14,16,52'},${TUNING.nightDark})`; // night blue, or the theme's own dark (a cave: warm)
  o.fillRect(cam.x - 20, cam.y - 20, viewW + 40, viewH + 120);
  o.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => {
    const g = o.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.7})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g; o.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  hole(p.x + p.w / 2, p.y + p.h / 2, TUNING.nightCatR, 0.85);
  for (const g of L.glows) { const r = glowRadius(g); if (r > 4) hole(g.x, g.y, r, Math.min(1, g.lit)); }
  for (const r of L.ropes) if (r.kind && r.kind !== 'snap' && !r.dead) hole(r.x, r.y, 70, 0.55); // a cave's glowing roots light round their tips
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(nightCv, 0, 0); ctx.restore();
}

// Glow-worms: a curtain of silk threads under a cloud, each with a blue-green bead of light at its tip.
function drawGlowWorms(L) {
  for (const g of L.glows) {
    const top = g.y - 12; // the cloud's underside
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 18 + 34 * g.lit, halo = ctx.createRadialGradient(g.x, g.y + 6, 0, g.x, g.y + 6, r);
    halo.addColorStop(0, `rgba(110,240,210,${(0.32 * g.lit).toFixed(3)})`); halo.addColorStop(1, 'rgba(110,240,210,0)');
    ctx.fillStyle = halo; ctx.fillRect(g.x - r, g.y + 6 - r, 2 * r, 2 * r);
    ctx.restore();
    ctx.lineWidth = 1; ctx.strokeStyle = `rgba(220,240,255,${(0.25 + 0.35 * g.lit).toFixed(3)})`;
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * 6 + Math.sin(g.ph + i * 2.1) * 2, len = 9 + ((i * 7 + 3) % 5) * 4;
      const sway = Math.sin(g.t * 1.4 + g.ph + i) * 1.5, tx = g.x + dx + sway, ty = top + len;
      ctx.beginPath(); ctx.moveTo(g.x + dx, top); ctx.lineTo(tx, ty); ctx.stroke();
      const tw = 0.75 + 0.25 * Math.sin(g.t * 3 + i * 1.7);
      circ(tx, ty, 2.4, `rgba(160,255,225,${(Math.min(1, 0.3 + 0.7 * g.lit) * tw).toFixed(3)})`);
    }
  }
}

function drawTiles(L, cam) {
  const th = THEMES[L.def.theme] || {};
  const DIRT = th.ground || '#b9783c', DIRT_D = th.groundD || '#8d5526', EDGE = th.edge || '#5a3216';
  const GRASS = th.top || '#5fd35a', GRASS_D = th.topD || '#2f8a2c', GRASS_HI = th.topHi || '#8df27a';
  const sky = th.style === 'sky', mesa = th.style === 'mesa', terr = th.style === 'terraces', port = th.style === 'fremantle';
  const cave = th.style === 'cave'; // a cave room: no grass on the roof, no flowers, no floating-island underside
  const x0 = Math.max(0, Math.floor(cam.x / T) - 1);
  const x1 = Math.min(L.nx - 1, Math.ceil((cam.x + viewW) / T) + 1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let ty = 0; ty < L.ny; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = L.tiles[ty * L.nx + tx];
      const x = tx * T, y = ty * T;
      const lk = L.look.size ? L.look.get(ty * L.nx + tx) : undefined;
      if (lk) { drawParkTile(L, lk, tx, ty, x, y); continue; }
      if (t === 1) {
        const above = cave ? ty > 0 && tileAt(L, tx, ty - 1) !== 1 // a cave's floor gets its earthy top, the roof none
          : tileAt(L, tx, ty - 1) !== 1 || ty === 0 || L.look.get((ty - 1) * L.nx + tx) === 'P'; // lawn under a basket
        ctx.fillStyle = DIRT; ctx.fillRect(x, y, T, T);
        const h = hash(tx, ty);
        if (terr) TD.limestoneBlocks(ctx, x, y, tx, ty); // Cottesloe Terraces: limestone block walls
        else {
          ctx.fillStyle = DIRT_D;
          circ(x + 6 + (h % 20), y + 12 + (h % 7) * 2, 2.4, DIRT_D);
          circ(x + 22 - (h % 11), y + 22, 2, DIRT_D);
        }
        ctx.fillStyle = EDGE;
        if (tileAt(L, tx - 1, ty) !== 1) ctx.fillRect(x, y, 3, T);
        if (tileAt(L, tx + 1, ty) !== 1) ctx.fillRect(x + T - 3, y, 3, T);
        if (ty < L.ny - 1 && tileAt(L, tx, ty + 1) !== 1) ctx.fillRect(x, y + T - 3, T, 3);
        if (ty === L.ny - 1 && port) {
          // Fremantle: the quay stands on timber piles down into the harbour
          ctx.fillStyle = '#6b5640';
          for (const px of [x + 6, x + T - 12]) { ctx.fillRect(px, y + T - 1, 6, 40); ctx.fillStyle = '#8a7258'; ctx.fillRect(px, y + T - 1, 2, 40); ctx.fillStyle = '#6b5640'; }
        } // the floating island's underside: one shape per stretch of ground, drawn after this loop (drawUndersides)
        if (above) {
          const lx = tileAt(L, tx - 1, ty) === 1 ? x - 1 : x;
          const rx = tileAt(L, tx + 1, ty) === 1 ? x + T + 1 : x + T;
          ctx.fillStyle = GRASS_D; ctx.fillRect(lx, y - 3, rx - lx, 14);
          ctx.fillStyle = GRASS; ctx.fillRect(lx, y - 3, rx - lx, 9);
          ctx.fillStyle = GRASS_HI; ctx.fillRect(lx, y - 3, rx - lx, 3);
          ctx.fillStyle = GRASS;
          if (sky) for (let k = 0; k < 3; k++) circ(x + 6 + k * 10, y - 4, 7, '#ffffff');
          if (port) { // the quay's concrete lip with a yellow safety line near the edge of the water
            ctx.fillStyle = '#f2c230';
            if (tileAt(L, tx - 1, ty) !== 1) ctx.fillRect(x + 4, y - 3, 5, 9);
            if (tileAt(L, tx + 1, ty) !== 1) ctx.fillRect(x + T - 9, y - 3, 5, 9);
            ctx.fillRect(lx, y + 4, rx - lx, 2);
          } else for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + 4 + k * 8, y + 6, 4.5, 0, Math.PI); ctx.fill(); }
          ctx.fillStyle = EDGE; ctx.fillRect(lx, y - 5, rx - lx, 2);
          if (tileAt(L, tx - 1, ty) !== 1) ctx.fillRect(x - 1, y - 5, 3, 16);
          if (tileAt(L, tx + 1, ty) !== 1) ctx.fillRect(x + T - 2, y - 5, 3, 16);
        }
      } else if (t === 2 && cave) {
        CD.drawRootShelf(ctx, x, y, tileAt(L, tx - 1, ty) === 2, tileAt(L, tx + 1, ty) === 2, hash(tx, ty)); // a cave's '=': a thick root lying across
      } else if (t === 2) {
        // fluffy cloud platform
        ctx.fillStyle = '#9ccdf0';
        rr(x - 1, y - 2, T + 2, 15, 7); ctx.fill();
        ctx.fillStyle = '#fff';
        rr(x, y - 1, T, 12, 6); ctx.fill();
        circ(x + 10, y - 2, 6, '#fff'); circ(x + 22, y - 3, 7, '#fff');
        ctx.fillStyle = '#e4f2ff'; ctx.fillRect(x + 3, y + 6, T - 6, 3);
      } else if (t === CRUMB) {
        // crumbly red-dirt slab: cracked, and it shakes harder the closer it is to dropping
        const c = L.crumbs.at.get(ty * L.nx + tx);
        const k = c && c.shake >= 0 ? c.shake / L.crumbs.delay : 0;
        const sx = k ? Math.sin(game.t * 70 + tx) * (1 + 2.5 * k) : 0, sy = k * 3;
        const h = hash(tx, ty);
        ctx.save(); ctx.translate(sx, sy);
        ctx.fillStyle = '#5a2410'; rr(x, y - 2, T, 18, 4); ctx.fill();
        ctx.fillStyle = '#c4562a'; rr(x + 2, y, T - 4, 14, 3); ctx.fill();
        ctx.fillStyle = '#d9b75a'; ctx.fillRect(x + 2, y, T - 4, 4);
        ctx.strokeStyle = '#5a2410'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 8 + (h % 8), y + 2); ctx.lineTo(x + 13 + (h % 6), y + 8); ctx.lineTo(x + 10 + (h % 5), y + 14);
        ctx.moveTo(x + 22 + (h % 4), y + 5); ctx.lineTo(x + 26, y + 11); ctx.stroke();
        // loose crumbs under the slab
        circ(x + 9, y + 18, 2.2, '#9a3f1c'); circ(x + 23, y + 19, 1.8, '#9a3f1c');
        ctx.restore();
      }
    }
  }
  if (cave) CD.drawCaveDecor(ctx, L, x0, x1, game.t, (tx, ty) => tileAt(L, tx, ty) === 1 && !L.look.has(ty * L.nx + tx));
  else if (!port) drawUndersides(L, x0, x1, sky, DIRT, DIRT_D, EDGE);
  // flowers on the grass
  for (let tx = x0; tx <= x1; tx++) {
    for (let ty = 0; ty < L.ny; ty++) {
      if (L.tiles[ty * L.nx + tx] === 1 && tileAt(L, tx, ty - 1) !== 1 && !L.look.has(ty * L.nx + tx)) {
        const h = hash(tx, ty + 40);
        if (port) {
          // a mooring bollard now and then (never under a crane tower: those stand at a quay's water edge)
          if (h % 7 === 0 && tileAt(L, tx + 1, ty) === 1 && tileAt(L, tx - 1, ty) === 1) {
            const bx = tx * T + 16, by = ty * T - 3;
            ctx.fillStyle = '#3c4650'; rr(bx - 6, by - 12, 12, 13, 3); ctx.fill(); rr(bx - 9, by - 15, 18, 5, 2); ctx.fill();
          }
        } else if (mesa && h % 5 < 2) {
          // spinifex tuft
          const fx = tx * T + 6 + (h % 20), fy = ty * T - 3;
          ctx.strokeStyle = '#8a7a2a'; ctx.lineWidth = 2;
          for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(fx, fy + 2); ctx.lineTo(fx + k * 3.5, fy - 9 + Math.abs(k) * 2); ctx.stroke(); }
        } else if (!sky && !mesa && !cave && h % 5 < 2) {
          const fx = tx * T + 6 + (h % 20), fy = ty * T - 3;
          const col = ['#ff6fa8', '#fff2a0', '#ffffff', '#c59bff', '#ff9a3c'][h % 5];
          ctx.strokeStyle = GRASS_D; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(fx, fy + 2); ctx.lineTo(fx, fy - 6); ctx.stroke();
          for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; circ(fx + Math.cos(a) * 3.2, fy - 8 + Math.sin(a) * 3.2, 2.5, col); }
          circ(fx, fy - 8, 2, '#ffb800');
        }
      }
    }
  }
}

// ---------------------------------------------------------------- Kings Park pieces (park.js)
// One tile of a Kings Park piece: 'F' walkway deck (steel deck, glass rail behind the cat), 'n' DNA Tower tread
// (white steel step), 'r' creek stepping stone (a rounded rock, mossy on top; the water's front layer covers its foot).
function drawParkTile(L, lk, tx, ty, x, y) {
  const at = (dx, dy) => L.look.get((ty + dy) * L.nx + tx + dx);
  if (isSculpt(lk)) return; // Sculpture by the Sea: drawn whole by drawSculpture
  if (PD.isPirate(lk)) { PD.drawTile(ctx, lk, x, y, at); return; } // Pirate Ship: stumps and the plank; the ship and frame drawn whole
  if (lk === 'e') { TD.drawStep(ctx, x, y); return; } // Cottesloe Terraces: a stone step
  if (lk === 'x' || lk === 'P') return; // a ladder's top rung and a picnic basket: drawn with the ladders and baskets
  if (lk === 't' || lk === 'V') return; // a stump: drawn whole (cave-draw.js drawStump)
  if (lk === 'X') { drawContainerTile(at, tx, ty, x, y); return; }
  if (lk === 'F') {
    ctx.fillStyle = 'rgba(190,236,250,.36)'; ctx.fillRect(x, y - 26, T, 26);         // glass panel
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;                       // a glint across it
    ctx.beginPath(); ctx.moveTo(x + 8, y - 4); ctx.lineTo(x + 18, y - 22); ctx.stroke();
    ctx.fillStyle = '#9aa4b0'; ctx.fillRect(x - 1, y - 27, 3, 27);                     // post
    if (at(1, 0) !== 'F') ctx.fillRect(x + T - 2, y - 27, 3, 27);
    ctx.fillStyle = '#d7dee6'; ctx.fillRect(x - 1, y - 29, T + 2, 4);                   // handrail
    ctx.fillStyle = '#545c68'; ctx.fillRect(x, y, T, 10);                               // steel deck
    ctx.fillStyle = '#8f99a6'; ctx.fillRect(x, y, T, 3);
    ctx.fillStyle = '#3e444e'; ctx.fillRect(x, y + 10, T, 2);
  } else if (lk === 'n') {
    ctx.fillStyle = '#7d8794'; rr(x + 2, y + 5, T - 4, 7, 3); ctx.fill();              // shadow under the step
    ctx.fillStyle = '#ffffff'; rr(x, y - 1, T, 9, 3); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#9aa6b4'; ctx.stroke();
  } else if (lk === 'r') {
    const top = at(0, -1) !== 'r', h = hash(tx, ty);
    ctx.fillStyle = '#6d604f';
    if (top) { rr(x + 1, y + 1, T - 2, T + 2, 13); ctx.fill(); } else ctx.fillRect(x + 2, y - 2, T - 4, T + 2);
    ctx.fillStyle = '#b5a387';
    if (top) { rr(x + 4, y + 4, T - 8, T, 10); ctx.fill(); } else ctx.fillRect(x + 5, y - 2, T - 10, T + 2);
    circ(x + 10 + (h % 9), y + 18 + (h % 7), 2.4, '#988670');
    if (top) {
      ctx.fillStyle = '#ddd0b6'; ctx.beginPath(); ctx.ellipse(x + 13, y + 8, 7, 3, -0.2, 0, 7); ctx.fill();
      for (let k = 0; k < 3; k++) circ(x + 9 + k * 7, y + 3 + (k % 2), 3.2, '#7cae4c'); // moss
    }
  }
}

// Fremantle: one tile of a shipping container. A run of 'X' in a row is split into containers of up to 4 tiles
// (8 = two of 4, 6 = two of 3); each has its own bright colour, ribbed sides and a dark frame.
const BOX_C = [['#d9573f', '#9c3526'], ['#2f78c4', '#1f4f86'], ['#3fa35e', '#28703f'], ['#f0952e', '#b0651a'], ['#2aa5a0', '#1b706c'], ['#e8bd34', '#a8841c']];
function drawContainerTile(at, tx, ty, x, y) {
  let s = 0, e = 0;
  while (at(s - 1, 0) === 'X') s--;
  while (at(e + 1, 0) === 'X') e++;
  const n = e - s + 1, k = Math.ceil(n / 4), i = -s, ci = Math.floor((i * k) / n);
  const first = i === 0 || Math.floor(((i - 1) * k) / n) !== ci, last = i === n - 1 || Math.floor(((i + 1) * k) / n) !== ci;
  const [c, d] = BOX_C[hash(tx + s + ci * 4, ty) % BOX_C.length];
  ctx.fillStyle = c; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = d;
  for (let r = 4; r < T; r += 6) ctx.fillRect(x + r, y + 4, 2, T - 8);   // ribs
  ctx.fillRect(x, y, T, 3); ctx.fillRect(x, y + T - 3, T, 3);             // top and bottom rails
  if (first) ctx.fillRect(x, y, 4, T); // end frames (no doors: the stacks are terrain only)
  if (last) ctx.fillRect(x + T - 4, y, 4, T);
  if (at(0, -1) !== 'X') { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, T, 2); } // the roof catches the light
}

// Fremantle: a dockside crane. Its yellow tower stands on the quay just behind the container's waiting spot, the jib
// reaches out over the harbour to the far quay, and the trolley on it runs above the container, which hangs on two
// cables. The container's roof is the platform top the cat rides.
function drawCrane(pl) {
  const baseY = pl.y0, jibY = Math.max(16, pl.y0 - 5 * T), tx = pl.x0 - 26, cx = pl.x + pl.w / 2;
  const far = pl.x0 + pl.range + pl.w + 10;
  ctx.save(); ctx.lineJoin = 'round';
  // tower: two legs with cross bracing
  ctx.strokeStyle = '#8a6412'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(tx - 12, baseY); ctx.lineTo(tx - 12, jibY); ctx.moveTo(tx + 12, baseY); ctx.lineTo(tx + 12, jibY); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let y = baseY; y > jibY + 10; y -= 24) { ctx.moveTo(tx - 12, y); ctx.lineTo(tx + 12, y - 24); ctx.moveTo(tx + 12, y); ctx.lineTo(tx - 12, y - 24); }
  ctx.stroke();
  ctx.strokeStyle = '#f2b632'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(tx - 12, baseY); ctx.lineTo(tx - 12, jibY); ctx.moveTo(tx + 12, baseY); ctx.lineTo(tx + 12, jibY); ctx.stroke();
  // the cab, the jib out over the water, the counter-jib and its weight
  ctx.fillStyle = '#f2b632'; ctx.strokeStyle = '#8a6412'; ctx.lineWidth = 3;
  rr(tx - 60, jibY - 9, far - tx + 60, 12, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6e7884'; rr(tx - 58, jibY + 2, 28, 18, 4); ctx.fill();
  ctx.fillStyle = '#f2b632'; rr(tx - 16, jibY - 30, 32, 24, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#bfe6f7'; rr(tx - 10, jibY - 25, 20, 11, 3); ctx.fill();
  // trolley and cables
  ctx.fillStyle = '#5a5f66'; rr(cx - 14, jibY + 1, 28, 8, 3); ctx.fill();
  ctx.strokeStyle = '#3c3f44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 6, jibY + 8); ctx.lineTo(pl.x + 10, pl.y - 6); ctx.moveTo(cx + 6, jibY + 8); ctx.lineTo(pl.x + pl.w - 10, pl.y - 6); ctx.stroke();
  // the spreader bar and the container under it
  ctx.fillStyle = '#5a5f66'; ctx.fillRect(pl.x + 4, pl.y - 7, pl.w - 8, 5);
  const [c, d] = BOX_C[hash(pl.x0 / T | 0, 7) % BOX_C.length];
  ctx.fillStyle = c; rr(pl.x, pl.y, pl.w, 28, 3); ctx.fill();
  ctx.fillStyle = d;
  for (let r = 8; r < pl.w - 6; r += 7) ctx.fillRect(pl.x + r, pl.y + 5, 2, 18);
  ctx.fillRect(pl.x, pl.y, pl.w, 3); ctx.fillRect(pl.x, pl.y + 25, pl.w, 3); ctx.fillRect(pl.x, pl.y, 4, 28); ctx.fillRect(pl.x + pl.w - 4, pl.y, 4, 28);
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(pl.x + 2, pl.y + 3, pl.w - 4, 2);
  ctx.restore();
}

// Behind the tiles: treetops in each walkway gully with the steel arch over them, the DNA Tower's mast and helix,
// and the giant boab (trunk, branches and its dark hollow).
function drawParkBack(L) {
  const x0 = game.cam.x - 200, x1 = game.cam.x + viewW + 200;
  for (const w of L.walks) {
    const deckY = w.y * T, gx0 = (w.x0 + 1) * T, gx1 = w.x1 * T, groundY = deckY + 3 * T;
    if (gx1 < x0 || gx0 > x1) continue;
    // escarpment gums growing up out of the gully, their crowns just under the deck
    for (let cx = gx0 + 22, k = 0; cx < gx1 - 10; cx += 58, k++) {
      const h = hash(k, w.x0), cy = deckY + 30 + (h % 3) * 10;
      ctx.lineWidth = 7; ctx.strokeStyle = '#8f8678'; ctx.beginPath(); ctx.moveTo(cx, L.ny * T + 60); ctx.lineTo(cx + (h % 11) - 5, cy); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = '#efe7d8'; ctx.stroke();
      for (const [dx, dy, r, c] of [[-20, 8, 22, '#5a7f39'], [18, 6, 24, '#5a7f39'], [0, -6, 26, '#6e9447'], [-8, -10, 12, '#8db560'], [12, -4, 10, '#8db560']]) circ(cx + dx, cy + dy, r, c);
    }
    // steel arch from gully wall to gully wall, hangers up to the deck
    const mid = (gx0 + gx1) / 2, peak = deckY + 16;
    const archY = (x) => { const u = (x - mid) / ((gx1 - gx0) / 2); return peak + (groundY - peak) * u * u; };
    ctx.strokeStyle = '#6e7884'; ctx.lineWidth = 3;
    for (let x = gx0 + 32; x < gx1 - 16; x += 32) { ctx.beginPath(); ctx.moveTo(x, deckY + 10); ctx.lineTo(x, archY(x)); ctx.stroke(); }
    for (const [lw, col] of [[9, '#59626d'], [5, '#a3adb8']]) {
      ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath();
      for (let x = gx0; x <= gx1; x += 8) { if (x === gx0) ctx.moveTo(x, archY(x)); else ctx.lineTo(x, archY(x)); }
      ctx.stroke();
    }
  }
  for (const tw of L.towers) {
    if (tw.x < x0 || tw.x > x1) continue;
    const base = tw.y, top = tw.top - 34, hgt = base - top;
    ctx.fillStyle = '#cfd6de'; ctx.fillRect(tw.x - 3, top, 6, hgt);                              // the mast
    ctx.fillStyle = '#c9c1b2'; rr(tw.x - 26, base - 8, 52, 10, 4); ctx.fill();                       // its footing
    const strand = (s, y) => tw.x + 1.8 * T * Math.sin((base - y) / 46 + s * Math.PI);
    const RUNG = ['#ff6b6b', '#ffd23f', '#5fd35a', '#4aa8ff'];
    ctx.lineWidth = 3;
    for (let y = base - 10, k = 0; y > top + 6; y -= 16, k++) {                                       // rungs between the strands
      ctx.strokeStyle = RUNG[k % 4]; ctx.beginPath(); ctx.moveTo(strand(0, y), y); ctx.lineTo(strand(1, y), y); ctx.stroke();
    }
    for (const s of [0, 1]) for (const [lw, col] of [[8, '#8c98a6'], [5, '#ffffff']]) {             // the two strands
      ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath();
      for (let y = base; y >= top; y -= 4) { if (y === base) ctx.moveTo(strand(s, y), y); else ctx.lineTo(strand(s, y), y); }
      ctx.stroke();
    }
    // the lookout's railing, a little flag on the mast
    ctx.fillStyle = '#dfe5ea';
    ctx.fillRect(tw.x - 4 * T, tw.top - 24, 8 * T, 4);
    for (let k = 0; k <= 8; k++) ctx.fillRect(tw.x - 4 * T + k * T - 1, tw.top - 24, 3, 24);
    ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.moveTo(tw.x + 3, top); ctx.lineTo(tw.x + 26, top + 7 + Math.sin(game.t * 4) * 2); ctx.lineTo(tw.x + 3, top + 15); ctx.closePath(); ctx.fill();
  }
  for (const b of L.boabs) {
    if (b.x < x0 || b.x > x1) continue;
    const x = b.x, y = b.y, H = 4.2 * T;
    // stubby branches and a few leaf clumps
    ctx.lineCap = 'round'; ctx.strokeStyle = '#94796a'; ctx.lineWidth = 8;
    for (const [dx, dy] of [[-1.7, -1.0], [-0.8, -1.5], [0.1, -1.4], [0.9, -1.6], [1.7, -0.9]]) {
      ctx.beginPath(); ctx.moveTo(x + dx * 0.3 * T, y - H + 6); ctx.lineTo(x + dx * T, y - H + dy * T); ctx.stroke();
      circ(x + dx * T, y - H + dy * T - 6, 11, '#6f9a44'); circ(x + dx * T + 8, y - H + dy * T + 2, 8, '#86b057');
    }
    // the bottle-shaped trunk
    ctx.beginPath(); ctx.moveTo(x - 1.5 * T, y + 2);
    ctx.bezierCurveTo(x - 2.3 * T, y - 1.6 * T, x - 1.5 * T, y - 3.3 * T, x - 0.6 * T, y - H);
    ctx.lineTo(x + 0.6 * T, y - H);
    ctx.bezierCurveTo(x + 1.5 * T, y - 3.3 * T, x + 2.3 * T, y - 1.6 * T, x + 1.5 * T, y + 2);
    ctx.closePath(); ctx.fillStyle = '#b79c8b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#7d6658'; ctx.stroke();
    ctx.strokeStyle = 'rgba(125,102,88,.55)'; ctx.lineWidth = 2;
    for (const k of [-1.1, -0.5, 0.5, 1.1]) { ctx.beginPath(); ctx.moveTo(x + k * T, y - 0.3 * T); ctx.quadraticCurveTo(x + k * 1.3 * T, y - 2.2 * T, x + k * 0.5 * T, y - 3.8 * T); ctx.stroke(); }
    // the hollow: dark inside, a lighter rim
    ctx.beginPath(); ctx.ellipse(b.hx, b.hy + 6, 0.8 * T, 1.1 * T, 0, 0, 7);
    ctx.fillStyle = '#3b2a22'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#8e7364'; ctx.stroke();
  }
}

// In front of the 1-up, behind the cat: the boab hollow's dark cover, lifting as the cat comes (park.js stepBoab).
// While it is shut a small star twinkles in the hollow now and then, so the child knows to look.
function drawParkFront(L) {
  for (const b of L.boabs) {
    ctx.save(); ctx.globalAlpha = b.cover;
    ctx.beginPath(); ctx.ellipse(b.hx, b.hy + 6, 0.8 * T - 2, 1.1 * T - 2, 0, 0, 7); ctx.fillStyle = '#3b2a22'; ctx.fill();
    ctx.restore();
    const tw = Math.max(0, Math.sin(game.t * 2.2)) ** 6 * b.cover;
    if (tw > 0.05) { ctx.save(); ctx.globalAlpha = tw; ctx.lineWidth = 1.5; drawStar(b.hx + 6, b.hy - 8, 7, '#ffe14d', '#8a5a00', game.t); ctx.restore(); }
  }
}

// The ferry: a white hull sitting in the water with a red stripe and a little wheelhouse, a rail at each end that
// faces the sea (the end at a jetty is open), and a timber jetty post at each dock. The deck is the platform top.
function drawFerry(pl) {
  const x = pl.x, y = pl.y, w = pl.w, bob = Math.sin(game.t * 2.2) * 1.5;
  // jetty posts at both docks (fixed, not moving with the ferry)
  ctx.fillStyle = '#8a6a44';
  for (const jx of [pl.x0 - 6, pl.x0 + pl.range + w + 2]) ctx.fillRect(jx, y - 4, 5, 2 * T);
  ctx.save(); ctx.translate(0, bob);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#33506b'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + w + 8, y); ctx.lineTo(x + w - 6, y + 26); ctx.lineTo(x + 6, y + 26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e2574c'; ctx.fillRect(x + 2, y + 10, w, 5);
  ctx.fillStyle = '#9fd3ef'; for (let k = 0; k < 4; k++) circ(x + 18 + k * (w - 36) / 3, y + 20, 3, '#9fd3ef');
  ctx.fillStyle = '#c9d6e0'; ctx.fillRect(x - 2, y - 2, w + 6, 4); // deck edge
  // wheelhouse behind the deck (drawn behind the cat: it is part of the boat, not a wall)
  ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(x + w / 2 - 18, y - 30, 36, 28, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5aa9d6'; ctx.fillRect(x + w / 2 - 13, y - 25, 26, 9);
  ctx.fillStyle = '#e2574c'; ctx.fillRect(x + w / 2 - 20, y - 34, 40, 5);
  // rails: the one facing a jetty opens while the ferry waits there
  ctx.strokeStyle = '#33506b'; ctx.lineWidth = 2.5;
  const rail = (rx) => { ctx.beginPath(); ctx.moveTo(rx, y); ctx.lineTo(rx, y - 20); ctx.moveTo(rx - 3, y - 20); ctx.lineTo(rx + 3, y - 20); ctx.moveTo(rx, y - 11); ctx.lineTo(rx + (rx < x + w / 2 ? 8 : -8), y - 11); ctx.stroke(); };
  if (pl.k !== 0) rail(x + 2);
  if (pl.k !== 1) rail(x + w - 2);
  ctx.restore();
}

// The jetty gate, drawn IN FRONT of the cat: a cat held by it stands right against it, so drawn behind the cat it
// was hidden and the cat seemed to stop for nothing. Shut (ferry away): a red-and-white striped arm standing up at
// the end of the left jetty, taller than the cat, with a red stop disc. Open (ferry docked): the arm lies down flat
// along the jetty, pointing back the way the cat came.
function drawJettyGates(L) {
  for (const pl of L.plats) {
    if (!pl.ferry) continue;
    const gx = pl.x0 - 3, gy = pl.y0 - 2, len = 46;
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(pl.k === 0 ? -Math.PI / 2 : 0);
    ctx.lineWidth = 2; ctx.strokeStyle = '#33506b';
    rr(-3, -len, 7, len, 3); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2574c';
    for (let s = 0; s < 3; s++) ctx.fillRect(-2, -len + 6 + s * 14, 5, 7);
    circ(0.5, -len - 6, 8, '#e2574c'); ctx.beginPath(); ctx.arc(0.5, -len - 6, 8, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, -len - 7.5, 9, 3);
    ctx.restore();
    circ(gx + 0.5, gy, 4, '#33506b'); // the hinge
  }
}

// A quokka: round brown body, little round ears, a short tail, and a big smile while it poses for its selfie.
function drawQuokka(q) {
  draw2DQuokka(ctx, { ...q, holds: !q.gave });
  if (!q.gave) drawCollectible(ctx, game.L.def.coin || 'gumnut', q.x + q.face * 14, q.y - q.hop - 15, 0, 7.5); // held out for the cat
  if (q.wave > 0 || q.smile > 0) drawHeart(q.x - q.face * 2, q.y - q.hop - 54 - Math.sin(game.t * 4) * 2, 13, true); // pleased to see the cat
}

// A swim ring floating on the water, seen from the side: a fat striped ring with its hole showing, half sunk (the
// water's front layer tints its lower half). Its top is the platform top.
const RING_C = [['#ff5a5a', '#ffffff'], ['#ffd23f', '#3d8be0'], ['#ff8fd0', '#ffffff'], ['#ff9a3c', '#ffffff'], ['#5fd3a0', '#ffffff']];
function drawRing(pl) {
  const [a, b] = RING_C[hash(pl.x0 / T | 0, 31) % RING_C.length];
  const cx = pl.x + pl.w / 2, cy = pl.y + 9, rx = pl.w / 2 + 3, ry = 11;
  ctx.save();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#7a2a3a';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fillStyle = a; ctx.fill(); ctx.stroke();
  // stripes: wedges of the second colour round the ring
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, 7); ctx.clip();
  ctx.fillStyle = b;
  for (let k = 0; k < 6; k += 2) { const a0 = k * Math.PI / 3 + 0.3, a1 = a0 + Math.PI / 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * 80, cy + Math.sin(a0) * 80); ctx.lineTo(cx + Math.cos(a1) * 80, cy + Math.sin(a1) * 80); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // the hole, with the water inside it
  ctx.beginPath(); ctx.ellipse(cx, cy - 1, rx - 15, 4, 0, 0, 7); ctx.fillStyle = '#1fa9b8'; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(cx - rx * 0.5, cy - 6, 6, 2, -0.2, 0, 7); ctx.fill(); // shine
  ctx.restore();
}

// The shark net: a float line of round yellow floats along the top of the water over the shark's stretch, and the net
// hanging under it to the sea bed, behind the shark.
function drawSharkNets(L) {
  for (const s of L.sharks) {
    const top = s.surf, bed = top + 2 * T;
    ctx.save();
    ctx.strokeStyle = 'rgba(30,60,70,.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = s.x0 + 8; x < s.x1 - 8; x += 14) { ctx.moveTo(x, top + 4); ctx.lineTo(x + 14, bed); ctx.moveTo(x + 14, top + 4); ctx.lineTo(x, bed); }
    ctx.stroke();
    ctx.strokeStyle = '#f7f3e8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x0 + 4, top + 3); ctx.lineTo(s.x1 - 4, top + 3); ctx.stroke(); // the float line
    for (let x = s.x0 + 14; x < s.x1 - 8; x += 40) circ(x, top + 2 + Math.sin(game.t * 2 + x * 0.05) * 1.2, 4.5, '#ffbf2f', '#9a6a00');
    ctx.restore();
  }
}

// A shark, gentle-looking: a round grey-blue body with a pale belly, a forked tail, a small round eye and a closed
// smile (no teeth). Its dorsal fin cuts the top of the water above it with a little white wake, so it shows from the rings.
function drawShark(s) {
  draw2DShark(ctx, s);
}

// The leaping shark: under the water only its fin shows, circling in its gap; leaping, the same gentle shark arcs out
// nose up and dives back in nose down, with a splash ring where it breaks the water.
function drawLeaper(s) {
  drawLeaper2D(ctx, s, TUNING, game.t);
}

// Holding its breath: a row of bubbles over a cat whose head is under the water, one popping each second; the last
// three go pink so the child knows to come up.
function drawBreath(p) {
  if (!p.wet || p.air === undefined || p.air >= TUNING.airS - 0.25) return;
  const n = bubblesLeft(p), cx = p.x + p.w / 2, y = p.y - 26, gap = 10;
  ctx.save(); ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const x = cx + (i - (n - 1) / 2) * gap;
    ctx.beginPath(); ctx.arc(x, y + Math.sin(game.t * 5 + i) * 1.2, 4.2, 0, 7);
    ctx.fillStyle = n <= 3 ? '#ff7a99' : '#ffffff'; ctx.fill();
    ctx.strokeStyle = n <= 3 ? '#b03a5b' : '#2f6f8a'; ctx.stroke();
  }
  ctx.restore();
}

// The dolphin item: a turquoise coin with a leaping dolphin on it, turning slowly, like the kangaroo coin.
function drawDolphinItem(x, y, t) {
  draw2DDolphin(ctx, { x, y, t });
}

function drawPlats(L) {
  for (const pl of L.plats) {
    if (pl.ferry) { drawFerry(pl); continue; }
    if (pl.ring) { drawRing(pl); continue; }
    if (pl.crane) { drawCrane(pl); continue; }
    ctx.lineWidth = 3; ctx.strokeStyle = '#6a2a8c';
    rr(pl.x, pl.y, pl.w, 18, 9);
    ctx.fillStyle = '#d7b6ff'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2e4ff';
    rr(pl.x + 6, pl.y + 3, pl.w - 12, 5, 3); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    circ(pl.x + 12, pl.y + 11, 3); circ(pl.x + pl.w - 12, pl.y + 11, 3);
    circ(pl.x + 12, pl.y + 11, 3, '#ffd23f'); circ(pl.x + pl.w - 12, pl.y + 11, 3, '#ffd23f');
    // little arrows hint
    ctx.fillStyle = '#6a2a8c';
    const mx = pl.x + pl.w / 2, my = pl.y + 11;
    if (pl.kind === 'h') { ctx.beginPath(); ctx.moveTo(mx - 12, my); ctx.lineTo(mx - 5, my - 4); ctx.lineTo(mx - 5, my + 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(mx + 12, my); ctx.lineTo(mx + 5, my - 4); ctx.lineTo(mx + 5, my + 4); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(mx, my - 6); ctx.lineTo(mx - 5, my - 1); ctx.lineTo(mx + 5, my - 1); ctx.fill(); ctx.beginPath(); ctx.moveTo(mx, my + 6); ctx.lineTo(mx - 5, my + 1); ctx.lineTo(mx + 5, my + 1); ctx.fill(); }
  }
}

// A pale gum standing at tx whose limb reaches over (px, py): the swinging log and the rope swing hang from it.
function gumLimb(px, py, tx) {
  const groundY = py + 6 * T;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = '#e9dfcc'; ctx.strokeStyle = '#8a7a62'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(tx - 15, groundY); ctx.quadraticCurveTo(tx - 9, py + 60, tx - 10, py - 26);
  ctx.lineTo(tx + 10, py - 30); ctx.quadraticCurveTo(tx + 8, py + 60, tx + 15, groundY); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b9ad98';
  ctx.beginPath(); ctx.ellipse(tx - 2, py + 70, 4, 10, 0.2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(tx + 4, py + 130, 3, 8, -0.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a7a62'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(tx, py - 6); ctx.quadraticCurveTo(px - 40, py - 14, px + 66, py - 2); ctx.stroke();
  ctx.strokeStyle = '#e9dfcc'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(tx, py - 6); ctx.quadraticCurveTo(px - 40, py - 14, px + 66, py - 2); ctx.stroke();
  for (const [lx, ly, r] of [[tx - 6, py - 44, 26], [tx + 26, py - 54, 22], [px - 30, py - 32, 22], [px + 30, py - 28, 20], [px + 68, py - 16, 16]]) {
    circ(lx, ly, r, '#6f9a4a', '#3f6a2a');
    circ(lx - r * 0.3, ly - r * 0.3, r * 0.45, '#8cb85e');
  }
}

// Swinging log: a pale gum whose limb reaches over the path, two ropes, a level log with ringed ends.
function drawLog(lg) {
  const { px, py } = lg;
  gumLimb(px, py, px - 132); // trunk left of the swing, behind the cat
  // ropes: both at the same angle, so the log stays level
  const top = lg.y, mx = lg.x + lg.w / 2;
  ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px - 30, py); ctx.lineTo(mx - 30, top + 4);
  ctx.moveTo(px + 30, py); ctx.lineTo(mx + 30, top + 4);
  ctx.stroke();
  // the log: bark body, ropes wrapped round it, ringed ends
  rr(lg.x + 6, top, lg.w - 12, lg.h, 9);
  ctx.fillStyle = '#9a6634'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4e2f12'; ctx.stroke();
  ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lg.x + 18, top + 8); ctx.lineTo(lg.x + 44, top + 8); ctx.moveTo(lg.x + 52, top + 15); ctx.lineTo(lg.x + 80, top + 15); ctx.stroke();
  ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(mx - 30, top + 1); ctx.lineTo(mx - 30, top + lg.h - 1); ctx.moveTo(mx + 30, top + 1); ctx.lineTo(mx + 30, top + lg.h - 1); ctx.stroke();
  for (const ex of [lg.x + 7, lg.x + lg.w - 7]) {
    ctx.beginPath(); ctx.ellipse(ex, top + lg.h / 2, 7, lg.h / 2, 0, 0, 7);
    ctx.fillStyle = '#e8c48a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#4e2f12'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(ex, top + lg.h / 2, 3.5, 5.5, 0, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = '#a87a42'; ctx.stroke();
  }
}

// Rope swing: the gum on the near ledge, a knotted rope to a fat handle with a loop. While the cat holds
// on, its paws cover the handle.
function drawRope(r) {
  const { px, py } = r;
  gumLimb(px, py, px - 150); // trunk on the near ledge, clear of the pit edge
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(px, py - 2); ctx.lineTo(r.x, r.y); ctx.stroke();
  ctx.strokeStyle = '#d8b878'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(px, py - 2); ctx.lineTo(r.x, r.y); ctx.stroke();
  // twists along the rope
  const ux = (r.x - px) / r.len, uy = (r.y - py) / r.len;
  ctx.strokeStyle = '#9a7840'; ctx.lineWidth = 1.5;
  for (let k = 14; k < r.len - 10; k += 14) {
    const qx = px + ux * k, qy = py + uy * k;
    ctx.beginPath(); ctx.moveTo(qx - uy * 3 - ux * 2, qy + ux * 3 - uy * 2); ctx.lineTo(qx + uy * 3 + ux * 2, qy - ux * 3 + uy * 2); ctx.stroke();
  }
  // the knot round the limb, and the handle at the tip
  circ(px, py - 2, 5, '#c9a66b', '#5a3a14');
  ctx.beginPath(); ctx.ellipse(r.x, r.y + 2, 7, 9, r.a * -1, 0, 7);
  ctx.fillStyle = '#c9a66b'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5a3a14'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(r.x, r.y + 2, 3, 4.5, r.a * -1, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = '#8a6430'; ctx.stroke();
}

// Roo trampoline: a round-ended frame sunk at ground level, a springy mat, and a friendly roo hopping on it.
const rooHopK = (tr) => Math.abs(Math.sin(game.t * TUNING.rooHopRate + tr.ph));
const rooSag = (tr, hop) => Math.max(0, tr.squash) * 9 + (hop < 0.25 ? (0.25 - hop) * 16 : 0);
const rooMatY = (tr) => tr.y + T - 10 + rooSag(tr, rooHopK(tr)) - rooHopK(tr) * TUNING.rooHop; // its feet while it hops on the mat
function drawTramp(tr) {
  const away = tr.roo.state === 'leave' || tr.roo.state === 'gone';
  const base = tr.y + T, sag = rooSag(tr, away ? 1 : rooHopK(tr));
  const x0 = tr.x + 2, x1 = tr.x + tr.w - 2, mx = (x0 + x1) / 2;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // legs and frame
  ctx.strokeStyle = '#2b4a6b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x0 + 8, base - 8); ctx.lineTo(x0 + 2, base + 2); ctx.moveTo(x1 - 8, base - 8); ctx.lineTo(x1 - 2, base + 2); ctx.stroke();
  // mat (dips under the roo or after a bounce)
  ctx.beginPath(); ctx.moveTo(x0, base - 10); ctx.quadraticCurveTo(mx, base - 10 + sag * 2, x1, base - 10);
  ctx.lineWidth = 7; ctx.strokeStyle = '#1d1d24'; ctx.stroke();
  // padded rim: red and yellow
  for (const [ax, c] of [[x0, '#e8452c'], [x1, '#e8452c']]) circ(ax, base - 10, 6, c, '#7a1d10');
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) { const sx = x0 + 10 + k * ((x1 - x0 - 20) / 5); circ(sx, base - 10 + (sag * 2) * (1 - Math.pow((sx - mx) / (mx - x0), 2)) * 0.5, 2.6, k % 2 ? '#ffd23f' : '#e8452c'); }
  if (!away) drawRooFriend(tr.roo); // at the left end: the gumnut arc rises over the right end
}

// The kangaroo: facing the cat with a heart in its pouch, or bounding away to the right.
function drawRooFriend(r) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.save(); ctx.translate(r.x, r.y); if (r.state === 'leave') ctx.scale(-1, 1);
  draw2DKangaroo(ctx, { x: 0, y: 0 });
  if (r.state === 'hop') drawHeart(-4, -25, 14, true);
  ctx.restore();
}

function drawSpring(s) {
  const sq = Math.max(0, s.squash);
  const cx = s.x + 16;
  const base = s.y + T;
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#1f6b2b';
  // stem + leaf
  const h = 24 - sq * 8;
  ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - h); ctx.strokeStyle = '#1f6b2b'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = '#4cc95a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx + 8, base - 8, 7, 3.5, -0.5, 0, 7); ctx.fillStyle = '#4cc95a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1f6b2b'; ctx.stroke();
  // petals
  const fy = base - h - 2;
  const sx = 1 + sq * 0.35, sy = 1 - sq * 0.3;
  ctx.save();
  ctx.translate(cx, fy + 4); ctx.scale(sx, sy);
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#a0225f';
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 6 - 2, 7, 5, a * 0.5, 0, 7);
    ctx.fillStyle = k % 2 ? '#ff6fa8' : '#ff93c0'; ctx.fill(); ctx.stroke();
  }
  circ(0, -2, 6.5, '#ffd23f', '#c98a00');
  ctx.fillStyle = '#7a3b0e';
  circ(-2.2, -3, 1.1, '#7a3b0e'); circ(2.2, -3, 1.1, '#7a3b0e');
  ctx.restore();
}

function drawFlag(x, y, topH, active, goal, t, pop) {
  const px = x + 16;
  ctx.lineWidth = 3;
  ctx.fillStyle = '#e8e8f0'; ctx.strokeStyle = '#5a3216';
  rr(px - 3, y + T - topH, 6, topH, 3); ctx.fill(); ctx.stroke();
  circ(px, y + T - topH - 2, 6, '#ffd23f', '#5a3216');
  const wave = Math.sin(t * 5) * 3;
  const fy = y + T - topH + 4;
  const fw = goal ? 46 : 34;
  const fh = goal ? 32 : 24;
  ctx.beginPath();
  ctx.moveTo(px + 3, fy);
  ctx.quadraticCurveTo(px + fw * 0.5, fy - 4 + wave, px + fw, fy + wave * 0.4);
  ctx.lineTo(px + fw - 4, fy + fh / 2 + wave * 0.4);
  ctx.lineTo(px + fw, fy + fh + wave * 0.3);
  ctx.quadraticCurveTo(px + fw * 0.5, fy + fh + 4 - wave, px + 3, fy + fh);
  ctx.closePath();
  if (goal) {
    const g = ctx.createLinearGradient(0, fy, 0, fy + fh);
    g.addColorStop(0, '#ff5d8f'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#4cc9f0');
    ctx.fillStyle = g;
  } else {
    // red-and-yellow lifesaver flag: red top half, yellow bottom half; pale until reached
    const g = ctx.createLinearGradient(0, fy, 0, fy + fh);
    g.addColorStop(0, '#e8342e'); g.addColorStop(0.5, '#e8342e'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ffd23f');
    ctx.fillStyle = g;
    if (!active) ctx.globalAlpha = 0.5;
  }
  ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
  if (goal) { ctx.lineWidth = 2; drawStar(px + 22, fy + fh / 2 + wave * 0.3, 7, '#fff', '#5a3216', t); }
  else if (active) { ctx.lineWidth = 2; drawStar(px + 16, fy + fh / 2, 5, '#fff', '#8a1a14', 0); }
  if (pop > 0) { circ(px, y - 20, 30 * (1 - pop / 0.6) + 8, 'rgba(255,255,255,' + pop + ')'); }
}
function drawStar(x, y, r, fill, stroke, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

function drawEnemy(e) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  if (e.type === 'blob') {
    draw2DToad(ctx, e);
  } else if (e.type === 'pine') {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(e.rot);
    circ(0, 0, 12, '#b97a3d', '#5a3216');
    ctx.lineWidth = 1.8; ctx.strokeStyle = '#6a3d17';
    for (let r = -1; r <= 1; r++) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-8 + k * 8 + (r % 2 ? 4 : 0), r * 7 + 2, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.restore();
    circ(cx - 4, cy - 2, 3.2, '#fff', '#5a3216'); circ(cx + 4, cy - 2, 3.2, '#fff', '#5a3216');
    circ(cx - 4 + e.dir, cy - 2, 1.5, '#222'); circ(cx + 4 + e.dir, cy - 2, 1.5, '#222');
    ctx.strokeStyle = '#3a1d08'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 7); ctx.lineTo(cx - 2, cy - 5); ctx.moveTo(cx + 8, cy - 7); ctx.lineTo(cx + 2, cy - 5); ctx.stroke();
  } else {
    draw2DBee(ctx, e); // grumpy bee
  }
}

function drawWorld() {
  const L = game.L, cam = game.cam, p = game.p;
  const th = THEMES[L.def.theme] || {};
  if (th.style === 'cave') CD.drawCaveBack(ctx, th, cam.x, cam.y, viewW, viewH, game.t); // no sky in a cave
  else drawBackground(L.def.theme, cam.x, cam.y);
  ctx.save();
  ctx.translate(-Math.round(cam.x * scale) / scale, -Math.round(cam.y * scale) / scale);
  drawParkBack(L);
  if (L.def.theme === 'terraces' && L.goal) indianaTeahouse(L.goal.x + T / 2, L.goal.y + 3 * T); // the flag at the Indiana's steps
  for (const m of L.masts) PD.drawMast(ctx, m); // Pirate Ship: masts behind the hull, the frame and the slide in front of it
  drawTiles(L, cam);
  for (const s of L.ships) PD.drawShip(ctx, s, game.t);
  for (const f of L.frames) PD.drawFrame(ctx, f);
  for (const s of L.slides) PD.drawSlide(ctx, s);
  for (const s of L.sculptures) { const b = sculptBox(s); if (b.x1 > cam.x && b.x0 < cam.x + viewW) drawSculpture(ctx, s, game.t); }
  drawNight(L, cam, p);
  drawGlowWorms(L);
  drawWater(L, cam, false);
  drawSharkNets(L);
  drawPlats(L);
  for (const lg of L.logs) drawLog(lg);
  for (const r of L.ropes) if (r.kind) CD.drawRoot(ctx, r, game.t); else drawRope(r);
  for (const s of L.stumps) { CD.drawStump(ctx, s, game.t, 'in'); CD.drawStump(ctx, s.out, game.t, 'out'); }
  if (th.style === 'cave') CD.drawCaveFill(ctx, L, cam, viewW, viewH, th, TUNING.nightDark, game.t);
  for (const tr of L.tramps) drawTramp(tr);
  for (const z of L.zooms) drawZoom(z);
  for (const m of L.mags) drawPost(m);
  for (const m of L.gulls) if (!m.jib) TD.drawGullPole(ctx, m);
  for (const ld of L.ladders) (th.style === 'playground' ? PD.drawNet : TD.drawLadder)(ctx, ld); // the playground's ladders are rope nets
  for (const d of L.drains) TD.drawDrain(ctx, d, game.t);
  for (const u of L.umbs) TD.drawUmbrella(ctx, u);
  for (const sp of L.spawners) TD.drawBallBag(ctx, sp, game.t);
  for (const k of L.baskets) TD.drawBasket(ctx, k, game.t);
  for (const b of L.bathers) TD.drawBather(ctx, b, game.t);
  for (const k of L.kookas) { gumLimb(k.x - 40, k.y + 6, k.x - 170); drawKooka(k); }
  for (const s of L.springs) drawSpring(s);
  for (const c of L.checks) drawFlag(c.x, c.y, 62, c.active, false, game.t + c.x, c.pop);
  if (L.goal) {
    const drop = L.goal.drop ? L.goal.drop * L.goal.drop * 260 : 0;
    drawFlag(L.goal.x, L.goal.y + 2 * T - drop, 96, true, true, game.t, 0);
  }
  for (const it of L.items) {
    if (!it.got && it.weed) PD.drawWeedFlower(ctx, it.x, it.y + (it.fall ? 0 : Math.sin(game.t * 3 + it.ph) * 2), game.t + it.ph);
    else if (!it.got) drawCollectible(ctx, L.def.coin || 'gumnut', it.x, it.y + (it.fall ? 0 : Math.sin(game.t * 3 + it.ph) * 3), game.t + it.ph, 11);
  }
  for (const u of L.ups) if (!u.got) drawOneUp(u.x, u.y + Math.sin(game.t * 2.5 + u.ph) * 4, u.ph);
  for (const c of L.roos) if (!c.got) drawRooCoin(c.x, c.y + Math.sin(game.t * 2.5 + c.ph) * 4, game.t + c.ph);
  for (const c of L.dolphins) if (!c.got) drawDolphinItem(c.x, c.y + Math.sin(game.t * 2.5 + c.ph) * 4, game.t + c.ph);
  for (const o of L.opals) if (!o.got) {
    const y = o.y + Math.sin(game.t * 2.5 + o.ph) * 4;
    drawOpal(o.x, y, game.t + o.ph, 1);
    gloss(o.x, y, 16, 12, o.ph); // polish round: a glossy highlight that slides as the camera passes, and a twinkle
  }
  for (const sw of L.sandwiches) if (!sw.got) TD.drawSandwich(ctx, sw, game.t);
  for (const ch of L.chipsItems) if (!ch.got) TD.drawChips(ctx, ch.x, ch.y + Math.sin(game.t * 2.5 + ch.ph) * 4, 1.3, game.t);
  if (game.chips) TD.drawChipsDown(ctx, game.chips, game.t);
  for (const b of L.booms) if (!b.got) drawBoomerang(b.x, b.y + Math.sin(game.t * 2.5 + b.ph) * 4, Math.sin(game.t * 2 + b.ph) * 0.4, 1.2);
  for (const h of L.helmets) if (!h.got) { ctx.save(); ctx.translate(h.x, h.y + 4 + Math.sin(game.t * 2.5 + h.ph) * 4); ctx.rotate(Math.sin(game.t * 2 + h.ph) * 0.15); ctx.scale(1.3, 1.3); drawHelmetShape(ctx, 0, 0, true); ctx.restore(); }
  for (const g of L.golds) {
    if (g.got) continue;
    ctx.save(); if (g.had) ctx.globalAlpha = 0.45;
    const gy = g.y + Math.sin(game.t * 2 + g.ph) * 4;
    drawCollectible(ctx, 'gold', g.x, gy, game.t + g.ph, 15);
    gloss(g.x, gy, 15 * Math.max(0.3, Math.abs(Math.cos((game.t + g.ph) * 1.6))), 15, g.ph); // the coin turns: so does its gloss
    ctx.restore();
  }
  drawParkFront(L);
  for (const q of L.quokkas) drawQuokka(q);
  for (const m of L.mermaids) PD.drawMermaid(ctx, m, game.t);
  for (const e of L.enemies) if (e.alive) drawEnemy(e);
  for (const s of L.sharks) drawShark(s);
  for (const s of L.leapers) drawLeaper(s);
  for (const m of L.mags) drawMagpie(m);
  for (const m of L.gulls) TD.drawGull(ctx, m, game.t);
  for (const b of L.balls) TD.drawBall(ctx, b);
  drawShallows(L, cam, false);
  if (L.boss) drawBoss(ctx, L.boss);
  // the swan resting tired: a bobbing arrow over its back says "land on it now" (no reading)
  if (L.boss && L.boss.alive && L.boss.kind === 'swan' && L.boss.state === 'tired' && L.boss.dazed <= 0) TD.drawHintArrow(ctx, L.boss.x + L.boss.w / 2 - 6 * L.boss.dir, L.boss.y - 30, 1, game.t);
  // buddy (the other cat), behind the hero
  if (game.buddy) drawBuddy(ctx, buddyOf(game.hero || 'batman'), game.buddy);
  // hero
  const vis = !p.drain && !(p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0); // in a drain tunnel: out of sight
  if (game.mode === 'play' && (L.ladders.length || L.stumps.length) && !p.climb && !p.drain && !game.iris) { // a hint arrow over the cat at a ladder, a drain mouth or a hollow stump
    if (drainAt(L.drains, p) || (L.def.cave && stumpAt(L.stumps, p))) TD.drawHintArrow(ctx, p.x + p.w / 2, p.y - 22, 1, game.t);
    else if (ladderAt(L.ladders, p) && p.onGround) TD.drawHintArrow(ctx, p.x + p.w / 2, p.y - 22, -1, game.t);
    else if (ladderTop(L, p)) TD.drawHintArrow(ctx, p.x + p.w / 2, p.y - 22, 1, game.t);
  }
  if (game.speedK > 0.02 && game.mode === 'play') drawStreak(p, game.speedK, game.speedDir || { x: p.facing, y: 0 });
  if (opalOn(p) && (p.opal > TUNING.opalWarnS || Math.floor(p.opal * 8) % 2 === 0)) drawShimmer(p.x + p.w / 2, p.y + p.h / 2, game.t);
  if (vis && p.boom && !game.fly) drawBoomerang(p.x + p.w / 2 - p.facing * 12, p.y + 4, -p.facing * 0.6, 0.7); // carried on its back
  for (const tr of L.tramps) if (tr.roo.state === 'leave') drawRooFriend(tr.roo); // in front of the cliff it clears
  if (game.fly) drawBoomerang(game.fly.x, game.fly.y, game.fly.spin, 1);
  if (vis) {
    drawHero(ctx, game.hero || 'batman', {
      x: p.x + p.w / 2, y: p.y + p.h, facing: p.facing, t: p.t, vx: p.vx, vy: p.vy, onGround: p.onGround, gliding: p.gliding, roo: p.roo, helmet: p.helmet,
      land: p.landSq > 0 ? p.landSq / TUNING.landSqS : 0, // landing squash
      dolphin: p.dolphin, flip: p.flip > 0 ? -(p.facing || 1) * 2 * Math.PI * flipK(p) : 0, // a backflip: head back over the tail
    });
  }
  // the chips it holds, in front of it; near a gull, dots show where a throw lands and the throw button shows itself
  if (p.chips && !p.drain) {
    const from = p.chipsFrom, k = from ? Math.min(1, (game.t - from.t) / TUNING.chipsPickS) : 1;
    TD.drawChipsHeld(ctx, p.x + p.w / 2 + p.facing * 17, p.y + 16, from, k, game.t);
  }
  const aim = chipsAim();
  if (aim) {
    TD.drawChipsAim(ctx, aim, game.t);
    if (!touchUi) TD.drawThrowKey(ctx, p.x + p.w / 2, p.y - 34, padLast, game.t);
  }
  $('t-throw').classList.toggle('now', !!aim);
  drawJettyGates(L);
  drawWater(L, cam, true);
  drawShallows(L, cam, true);
  for (const gf of L.gifts) { // a friend's present on its way, a little bigger in mid-air
    const s = 1 + 0.5 * Math.sin(Math.PI * gf.k);
    if (gf.kind === 'nut') drawCollectible(ctx, L.def.coin || 'gumnut', gf.x, gf.y, game.t, 10 * s); else drawHeart(gf.x, gf.y - 8 * s, 22 * s, true);
  }
  drawBreath(p); // over the water's front layer, so it shows under the surface
  // particles
  for (const q of game.parts) {
    const a = Math.min(1, q.life / (q.max * 0.5));
    ctx.globalAlpha = a;
    if (q.kind === 'star') { ctx.lineWidth = 1.5; drawStar(q.x, q.y, q.size, q.color, '#8a5a00', q.rot); }
    else if (q.kind === 'chunk') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = '#b54e24'; ctx.strokeStyle = '#5a2410'; ctx.lineWidth = 2; ctx.fillRect(-q.size / 2, -q.size / 2, q.size, q.size); ctx.strokeRect(-q.size / 2, -q.size / 2, q.size, q.size); ctx.restore(); }
    else if (q.kind === 'conf') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.color; ctx.fillRect(-q.size / 2, -q.size / 4, q.size, q.size / 2); ctx.restore(); }
    else if (q.kind === 'puff') circ(q.x, q.y, q.size * (1.4 - a * 0.4), 'rgba(255,255,255,.9)');
    else if (q.kind === 'dust') { ctx.globalAlpha = a * 0.85; circ(q.x, q.y, q.size * (1.7 - a * 0.7), q.color); ctx.globalAlpha = a * 0.35; ctx.lineWidth = 1.5; ctx.strokeStyle = '#8a6a44'; ctx.stroke(); }
    else if (q.kind === 'drop') circ(q.x, q.y, q.size, '#bfe9f2');
    else if (q.kind === 'bubble') { ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q.x + Math.sin(q.life * 14) * 2, q.y, q.size, 0, Math.PI * 2); ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
    else circ(q.x, q.y, q.size * a + 0.5, q.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// The throw to show: only while one can be made.
function chipsAim() {
  const p = game.p, L = game.L;
  if (game.mode !== 'play' || !p.chips || p.boom || game.chips || p.drain || p.climb || game.iris) return null;
  return aimChips(p, L.gulls, (x, y) => floorAt(L, x, y));
}

function drawHeart(x, y, s, full) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.1, y - s * 0.2, x - s * 0.6, y - s * 0.1, x - s * 0.5, y + s * 0.2);
  ctx.bezierCurveTo(x - s * 0.45, y + s * 0.5, x - s * 0.1, y + s * 0.65, x, y + s * 0.85);
  ctx.bezierCurveTo(x + s * 0.1, y + s * 0.65, x + s * 0.45, y + s * 0.5, x + s * 0.5, y + s * 0.2);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 0.1, x + s * 0.1, y - s * 0.2, x, y + s * 0.35);
  ctx.closePath();
  ctx.fillStyle = full ? '#ff4d79' : 'rgba(255,255,255,.55)';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#7a1d3a'; ctx.lineJoin = 'round'; ctx.stroke();
  if (full) { ctx.beginPath(); ctx.ellipse(x - s * 0.22, y + s * 0.12, s * 0.09, s * 0.14, 0.5, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); }
}

function drawHud() {
  const p = game.p;
  const narrow = cssW < 560;
  const left = narrow ? 26 : 160;
  const top = narrow ? 80 : 16;
  ctx.save();
  ctx.fillStyle = 'rgba(255,247,214,.9)';
  rr(left - 14, top - 4, 3 * 40 + 28 + 120 + 92, 54, 27);
  ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#5a2d0c'; ctx.stroke();
  const hn = Math.max(TUNING.hearts, p.hearts), hs = hn > TUNING.hearts ? 28 : 34; // the kangaroo's extra heart: four fit in the same room
  for (let i = 0; i < hn; i++) {
    const pop = p.heartPop > 0 && i === p.hearts - 1 ? 1 + 0.35 * Math.sin(Math.PI * p.heartPop) : 1;
    drawHeart(left + 14 + i * (hn > TUNING.hearts ? 31 : 40), top + 4 + (34 - hs * pop) / 2, hs * pop, i < p.hearts);
  }
  drawCollectible(ctx, game.L.def.coin || 'gumnut', left + 3 * 40 + 22, top + 23, game.t, 13);
  ctx.font = '900 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a2d0c';
  ctx.fillText(game.collected + '/' + game.L.total, left + 3 * 40 + 42, top + 24);
  drawLives(left + 3 * 40 + 132, top + 4);
  const gn = game.L.goldN; // the whole level's, its cave's too (coin k = bit k)
  if (gn) { // gold coin slots under the main pill
    const have = save.gold[game.levelIdx] | 0;
    ctx.fillStyle = 'rgba(255,247,214,.9)'; rr(left - 14, top + 56, gn * 34 + 18, 40, 20); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#5a2d0c'; ctx.stroke();
    for (let k = 0; k < gn; k++) goldPip(ctx, left + 7 + k * 34, top + 76, 12, !!(have & (1 << k)), 0);
  }
  ctx.restore();
}

// Glossy pickups (polish round): over an item's round body (rx, ry), a bright band that slides across as the camera
// passes (from the item's screen x: it shines from the right as it comes in and from the left as it goes), a soft
// top-left highlight, and now and then a little four-point twinkle on its rim.
function gloss(x, y, rx, ry, ph) {
  const sx = x - game.cam.x, k = Math.max(-1, Math.min(1, (sx / viewW) * 2 - 1)); // -1 at the left edge, 1 at the right
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx - 1), ry - 1, 0, 0, 7); ctx.clip();
  const bx = x - k * rx * 1.1, g = ctx.createLinearGradient(bx - rx * 0.7, y - ry, bx + rx * 0.7, y + ry);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.7)');
  g.addColorStop(0.58, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(x - rx - 2, y - ry - 2, 2 * rx + 4, 2 * ry + 4);
  const h = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 0, x - rx * 0.35, y - ry * 0.45, Math.max(rx, ry) * 0.7);
  h.addColorStop(0, 'rgba(255,255,255,.55)'); h.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = h; ctx.fillRect(x - rx - 2, y - ry - 2, 2 * rx + 4, 2 * ry + 4);
  ctx.restore();
  const tw = Math.pow(Math.max(0, Math.sin(game.t * 2.3 + ph * 1.7)), 12); // a short twinkle about every 2.7 s
  if (tw > 0.02) {
    const tx = x + rx * 0.62, ty = y - ry * 0.62, s = 3 + 6 * tw;
    ctx.save(); ctx.globalAlpha = tw; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(tx, ty - s); ctx.quadraticCurveTo(tx, ty, tx + s, ty); ctx.quadraticCurveTo(tx, ty, tx, ty + s);
    ctx.quadraticCurveTo(tx, ty, tx - s, ty); ctx.quadraticCurveTo(tx, ty, tx, ty - s); ctx.fill();
    ctx.restore();
  }
}

// Zoom pad (zoom.js): a dark inlay sunk in the ground, bright yellow arrows scrolling the way it pushes, and a soft
// glow over it (brighter for a moment when it fires). Drawn after the night, so it glows on a night level too.
function drawZoom(z) {
  const x = z.x, y = z.y, w = z.w, t = game.t;
  ctx.save();
  // Glow drawn with normal blending in a warm orange-yellow, so it shows on Sky Island's white ground as well as on
  // dark ground ('lighter' vanished on white; the pad is big so it is easy to see).
  const pulse = 0.75 + 0.25 * Math.sin(t * 5) + z.glow * 0.8;
  for (const [r, a] of [[w * 0.9, 0.3], [w * 0.55, 0.4]]) {
    const g = ctx.createRadialGradient(x + w / 2, y - 6, 0, x + w / 2, y - 6, r);
    g.addColorStop(0, `rgba(255,176,20,${Math.min(0.75, a * pulse).toFixed(3)})`); g.addColorStop(1, 'rgba(255,176,20,0)');
    ctx.fillStyle = g; ctx.fillRect(x + w / 2 - r, y - 6 - r, 2 * r, 2 * r);
  }
  ctx.restore();
  ctx.save();
  const py = y - 13, ph = 18; // twice the old 9 px, standing on the ground line
  rr(x + 1, py, w - 2, ph, 6); ctx.fillStyle = '#2a2140'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffb514'; ctx.stroke();
  rr(x + 1, py, w - 2, ph, 6); ctx.clip();
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffe14d';
  const step = 18, off = ((t * 44) % step) * z.dir, my = py + ph / 2;
  for (let ax = x - step; ax < x + w + step; ax += step) {
    const cx = ax + off;
    ctx.beginPath(); ctx.moveTo(cx - 5 * z.dir, my - 5.5); ctx.lineTo(cx + 3 * z.dir, my); ctx.lineTo(cx - 5 * z.dir, my + 5.5); ctx.stroke();
  }
  ctx.restore();
  // a big arrow standing over the pad, bobbing the way it pushes, so the child sees what it does
  ctx.save();
  ctx.translate(x + w / 2 + Math.sin(t * 6) * 3 * z.dir, y - 28); ctx.scale(z.dir, 1);
  ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(2, -4); ctx.lineTo(2, -9); ctx.lineTo(12, 0); ctx.lineTo(2, 9); ctx.lineTo(2, 4); ctx.lineTo(-10, 4); ctx.closePath();
  ctx.fillStyle = '#ffe14d'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5a2d0c'; ctx.stroke();
  ctx.restore();
}

// Motion streak (polish round): soft white bands behind the cat along its way of travel, longer the faster it goes.
function drawStreak(p, k, d) {
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2, len = 18 + 46 * k;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [off, wdt, a] of [[-7, 4, 0.35], [0, 7, 0.5], [7, 4, 0.35]]) {
    const ox = -d.y * off, oy = d.x * off;
    const x0 = cx + ox - d.x * 6, y0 = cy + oy - d.y * 6, x1 = x0 - d.x * len, y1 = y0 - d.y * len;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(255,255,255,${(a * k).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g; ctx.lineWidth = wdt;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}

// Speed lines (polish round): white lines streaming in from the screen edge the cat is heading for and running back
// past it, more and longer the faster it goes. Screen space, over the world (the night too), never over the HUD or
// the touch buttons (clipped out).
function drawSpeedLines(dt) {
  const k = game.speedK, d = game.speedDir || { x: 1, y: 0 };
  const arr = game.slines;
  if (k > 0.03) {
    const rate = k * 60 * dt, n = Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0); // up to 60 lines a second
    const ahead = Math.abs(d.x) * viewW / 2 + Math.abs(d.y) * viewH / 2, across = Math.abs(d.x) * viewH / 2 + Math.abs(d.y) * viewW / 2;
    for (let i = 0; i < n; i++) {
      // a start point just inside the leading edge: from the centre out along d, spread across the screen
      const spread = (Math.random() - 0.5) * 2 * across * 0.95, out = ahead * (0.85 + Math.random() * 0.25);
      arr.push({ x: viewW / 2 + d.x * out - d.y * spread, y: viewH / 2 + d.y * out + d.x * spread, life: 0.3, max: 0.3, len: 90 + Math.random() * 120, w: 2 + Math.random() * 2, k });
    }
  }
  const sp = 1500; // px/s the lines run back past the cat
  for (let i = arr.length - 1; i >= 0; i--) {
    const q = arr[i];
    q.life -= dt; q.x -= d.x * sp * dt; q.y -= d.y * sp * dt;
    if (q.life <= 0) arr.splice(i, 1);
  }
  if (!arr.length) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(-10, -10, viewW + 20, viewH + 20);
  for (const r of noLineRects()) ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip('evenodd');
  ctx.lineCap = 'round';
  for (const q of arr) {
    // each line tapers away at its tail (the end nearest the cat), so it reads as a streak, not a ledge
    const a = Math.min(1, q.life / (q.max * 0.4)) * Math.min(1, 0.35 + q.k), len = q.len * (0.6 + 0.4 * q.k);
    const x1 = q.x + d.x * len, y1 = q.y + d.y * len;
    const edge = ctx.createLinearGradient(q.x, q.y, x1, y1), core = ctx.createLinearGradient(q.x, q.y, x1, y1);
    edge.addColorStop(0, 'rgba(40,70,130,0)'); edge.addColorStop(1, 'rgba(40,70,130,.55)'); // a soft blue edge: readable on a white sky
    core.addColorStop(0, 'rgba(255,255,255,0)'); core.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.globalAlpha = a;
    ctx.strokeStyle = edge; ctx.lineWidth = q.w + 2.5; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = core; ctx.lineWidth = q.w; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
// The HUD pills and the on-screen touch buttons, in view px: speed lines stay off them.
function noLineRects() {
  const out = [];
  const narrow = cssW < 560, left = narrow ? 26 : 160, top = narrow ? 80 : 16, s = 1 / scale, pad = 6;
  out.push({ x: (left - 14 - pad) * s, y: (top - 4 - pad) * s, w: (3 * 40 + 28 + 120 + 92 + 2 * pad) * s, h: (54 + 2 * pad) * s });
  if (game.L && game.L.goldN) out.push({ x: (left - 14 - pad) * s, y: (top + 56 - pad / 2) * s, w: (game.L.goldN * 34 + 18 + 2 * pad) * s, h: (40 + pad * 1.5) * s });
  for (const el of document.querySelectorAll('#touch:not(.hidden) .tbtn:not(.hidden), .chip')) {
    const b = el.getBoundingClientRect();
    if (b.width) out.push({ x: (b.left - pad) * s, y: (b.top - pad) * s, w: (b.width + 2 * pad) * s, h: (b.height + 2 * pad) * s });
  }
  return out;
}

// 1-up: the hero in a green bubble with a pink plus badge; glossy, with a light rainbow rim (polish round).
function drawOneUp(x, y, ph = 0) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fillStyle = 'rgba(141,242,122,.9)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#2f8a2c'; ctx.stroke();
  const cg = ctx.createConicGradient && ctx.createConicGradient(game.t * 0.8 + ph, x, y);
  if (cg && cg.addColorStop) { // the rainbow rim, just inside the green edge, turning slowly
    ['#ff9ad2', '#ffd23f', '#9dffb0', '#7fe8ff', '#c9a8ff', '#ff9ad2'].forEach((c, i, a) => cg.addColorStop(i / (a.length - 1), c));
    ctx.beginPath(); ctx.arc(x, y, 15.6, 0, 7); ctx.lineWidth = 2.6; ctx.strokeStyle = cg; ctx.globalAlpha = 0.8; ctx.stroke(); ctx.globalAlpha = 1;
  }
  drawHero(ctx, game.hero || 'batman', { x, y: y + 13, facing: 1, t: 0, vx: 0, vy: 0, onGround: true, gliding: false, scale: 0.62 });
  gloss(x, y, 17, 17, ph);
  ctx.beginPath(); ctx.arc(x + 14, y - 14, 8, 0, 7); ctx.fillStyle = '#ff8fb8'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5a2d0c'; ctx.stroke();
  ctx.fillStyle = '#5a2d0c'; ctx.fillRect(x + 10, y - 15, 8, 2.4); ctx.fillRect(x + 12.8, y - 18, 2.4, 8);
  ctx.restore();
}

// Kangaroo coin: a big copper coin with a roo's head on it, turning slowly.
function drawRooCoin(x, y, t) {
  const sq = 0.55 + 0.45 * Math.abs(Math.cos(t * 1.6)); // the coin turns: squashed sideways
  ctx.save(); ctx.translate(x, y); ctx.scale(sq, 1);
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fillStyle = '#e8913a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#7a3d10'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffc27a'; ctx.stroke();
  const fur = '#7a4a22';
  for (const ex of [-4, 3]) { ctx.beginPath(); ctx.ellipse(ex, -7, 2.4, 6, ex * 0.06, 0, 7); ctx.fillStyle = fur; ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(-1, 2, 7, 6, -0.3, 0, 7); ctx.fillStyle = fur; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-6, 4, 3.5, 2.6, -0.3, 0, 7); ctx.fill();
  circ(-2, 0, 1.6, '#ffe7c2');
  ctx.restore();
}

// Kookaburra: cream head with a dark eye stripe, a big two-tone bill, brown wings with blue flecks, a barred
// rufous tail. It faces the cat; laughing, it throws its head back, opens its bill and cocks its tail.
function drawKooka(k) {
  const p = game.p;
  draw2DKooka(ctx, k, p && p.x + p.w / 2 < k.x ? -1 : 1, laughing(k));
}

// Magpie's post: a weathered wooden fence post from the ground up to its feet, with a flat cap.
function drawPost(m) {
  const x = m.px, top = m.py, h = (m.gy || top + 4 * T) - top;
  ctx.fillStyle = '#8a7a66'; ctx.fillRect(x - 5, top, 10, h);
  ctx.fillStyle = '#6b5d4c'; ctx.fillRect(x + 1, top, 4, h);
  ctx.strokeStyle = '#3f352a'; ctx.lineWidth = 2; ctx.strokeRect(x - 5, top, 10, h);
  ctx.fillStyle = '#5a4e40'; ctx.fillRect(x - 7, top - 1, 14, 4);
  ctx.strokeStyle = 'rgba(63,53,42,.6)'; ctx.lineWidth = 1;
  for (let y = top + 14; y < top + h - 6; y += 22) { ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 2, y + 6); ctx.stroke(); }
}

// Magpie: black and white, white nape and shoulder, pale bill, red-brown eye. Perched it sits on the
// post; warning, it flaps and calls (sound marks by its beak); swooping, it leans into the dive.
function drawMagpie(m) {
  draw2DMagpie(ctx, m);
}

// Boomerang: a plain brown wooden toy, a bent bar with rounded ends (no patterns, ruling 2026-11-14).
function drawBoomerang(x, y, rot, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-14, 7); ctx.quadraticCurveTo(-4, -8, 0, -9); ctx.quadraticCurveTo(4, -8, 14, 7);
  ctx.lineWidth = 10; ctx.strokeStyle = '#5a3216'; ctx.stroke();
  ctx.lineWidth = 6.5; ctx.strokeStyle = '#b97a3c'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-11, 4); ctx.quadraticCurveTo(-4, -6, 0, -7); ctx.lineWidth = 1.6; ctx.strokeStyle = '#e0a868'; ctx.stroke();
  ctx.restore();
}

// Opal: a rounded gem with flashes of colour that move across it. s = scale.
const OPAL_C = ['#7fe8ff', '#6be07a', '#ff9ad2', '#ffb347', '#b07bff'];
function drawOpal(x, y, t, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, 7); ctx.fillStyle = '#3d7fd6'; ctx.fill();
  ctx.save(); ctx.clip();
  for (let k = 0; k < 7; k++) {
    const a = t * 1.3 + k * 2.1;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, Math.sin(a * 1.3) * 6, 6, 4, a, 0, 7);
    ctx.fillStyle = OPAL_C[k % OPAL_C.length]; ctx.globalAlpha = 0.75; ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#1d3a6b'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-6, -5, 4, 2.2, -0.5, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
  ctx.restore();
}
// The lit opal round the cat: a ring of the opal's colours, turning.
function drawShimmer(x, y, t) {
  ctx.save(); ctx.translate(x, y);
  for (let k = 0; k < 10; k++) {
    const a = t * 3 + (k * Math.PI) / 5;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 26, Math.sin(a) * 26, 4.5, 0, 7);
    ctx.fillStyle = OPAL_C[k % OPAL_C.length]; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fillStyle = 'rgba(160,230,255,.22)'; ctx.fill();
  ctx.restore();
}

// Lives: a small cat and the count. x, y = top-left of a 90 x 46 slot.
function drawLives(x, y) {
  drawHero(ctx, game.hero || 'batman', { x: x + 18, y: y + 40, facing: 1, t: 0, vx: 0, vy: 0, onGround: true, gliding: false, scale: 1 });
  ctx.font = '900 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a2d0c';
  ctx.fillText('\u00D7' + save.lives, x + 38, y + 20);
}

// ---------------------------------------------------------------- map drawing
const goldsIn = (rows) => rows.join('').split('$').length - 1;
const GOLD_N = LEVELS.map((l) => goldsIn(l.rows) + (l.cave ? goldsIn(CAVES[l.cave].rows) : 0)); // gold coins per level, its cave's too
const RED = '#d9652b', RED_D = '#a8461c', SAND = '#f2d38b', INK = '#5a2d0c';
function blob(cx, cy, rx, ry, wob, seed) {
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const k = 1 + wob * Math.sin(a * 3 + seed) + wob * 0.6 * Math.sin(a * 5 + seed * 2);
    const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function gumTree(x, y, s) {
  ctx.fillStyle = '#efe6d6'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x - 3 * s, y); ctx.lineTo(x - 1.5 * s, y - 22 * s); ctx.lineTo(x + 1.5 * s, y - 22 * s); ctx.lineTo(x + 3 * s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const [dx, dy, r] of [[-8, -26, 10], [7, -28, 11], [0, -36, 10]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fillStyle = '#7f9f52'; ctx.fill(); ctx.stroke();
  }
}
function padlock(x, y, s) {
  ctx.lineWidth = 3.5 * s; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.arc(x, y - 4 * s, 7 * s, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; rr(x - 10 * s, y - 4 * s, 20 * s, 16 * s, 4 * s); ctx.fill(); ctx.lineWidth = 3 * s; ctx.stroke();
}
function termiteMound(x, y, s) {
  ctx.fillStyle = '#b5532a'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 34 * s, y + 18 * s); ctx.quadraticCurveTo(x - 22 * s, y - 40 * s, x - 6 * s, y - 52 * s); ctx.quadraticCurveTo(x + 8 * s, y - 40 * s, x + 12 * s, y - 30 * s);
  ctx.quadraticCurveTo(x + 22 * s, y - 34 * s, x + 34 * s, y + 18 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
}
// a dot's number, small, on a white badge
const BADGES = NODES.map((_, i) => badgeAt(i));
function numBadge(x, y, num) {
  ctx.beginPath(); ctx.arc(x, y, BADGE_R, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.font = '900 15px "Trebuchet MS", Verdana, sans-serif'; ctx.fillStyle = INK; ctx.fillText(String(num), x, y + 1);
}
function crown(x, y, s) {
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 16 * s, y); ctx.lineTo(x - 18 * s, y - 16 * s); ctx.lineTo(x - 8 * s, y - 8 * s); ctx.lineTo(x, y - 20 * s);
  ctx.lineTo(x + 8 * s, y - 8 * s); ctx.lineTo(x + 18 * s, y - 16 * s); ctx.lineTo(x + 16 * s, y); ctx.closePath(); ctx.fill(); ctx.stroke();
}
function drawMap() {
  const m = game.map;
  // sea
  const g = ctx.createLinearGradient(0, 0, 0, viewH);
  g.addColorStop(0, '#5cc8f2'); g.addColorStop(1, '#1f8fd0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, viewH);
  const f = mapFit();
  ctx.save();
  ctx.translate(f.ox, f.oy); ctx.scale(f.s, f.s);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const wx = ((i * 173 + m.t * 18) % (MAP.w + 80)) - 40, wy = 30 + ((i * 97) % (MAP.h - 40));
    ctx.beginPath(); ctx.arc(wx, wy, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  for (const isl of ISLANDS) {
    if (isl.id === 'outback') {
      blob(isl.cx, isl.cy + 8, isl.rx + 22, isl.ry + 22, 0.05, 1); ctx.fillStyle = SAND; ctx.fill();
      blob(isl.cx, isl.cy, isl.rx, isl.ry, 0.06, 1); ctx.fillStyle = RED; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = RED_D; ctx.stroke();
      for (const [x, y, s] of [[76, 340, 1.1], [180, 430, 1], [190, 285, 1.1], [450, 450, 1.2], [455, 330, 1], [330, 470, 0.9]]) gumTree(x, y, s);
      // spinifex tufts
      ctx.strokeStyle = '#b9a24a'; ctx.lineWidth = 3;
      for (const [x, y] of [[150, 340], [300, 330], [430, 300], [210, 380], [480, 400]]) {
        for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + k * 5, y - 12 + Math.abs(k) * 2); ctx.stroke(); }
      }
    } else if (isl.id === 'sky') {
      // a long floating island: rocky underside, green top, cloud puffs along the bottom
      const bob = Math.sin(m.t * 1.3) * 4;
      ctx.save(); ctx.translate(0, bob);
      ctx.fillStyle = '#b89a7a'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      // the rock bottom: rounded lumps (deepest under the middle) instead of a zigzag
      const lumpY = (k) => isl.cy + isl.ry * 0.6 + 6 + Math.sin((Math.PI * k) / 10) * 34 + [0, 10, 2, 16, 4, 12, 0, 14, 3, 8, 0][k];
      ctx.beginPath(); ctx.moveTo(isl.cx - isl.rx, isl.cy + 4);
      for (let k = 1; k < 10; k++) {
        const x = isl.cx - isl.rx + (k * 2 * isl.rx) / 10, nx = isl.cx - isl.rx + ((k + 1) * 2 * isl.rx) / 10;
        ctx.quadraticCurveTo(x, lumpY(k), (x + nx) / 2, (lumpY(k) + lumpY(k + 1)) / 2);
      }
      ctx.lineTo(isl.cx + isl.rx, isl.cy + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); // no roots: they hung onto the Outback
      blob(isl.cx, isl.cy, isl.rx, isl.ry, 0.05, 3); ctx.fillStyle = '#8fdc8a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#4f9f55'; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc(isl.cx - isl.rx + 30 + k * (2 * isl.rx - 60) / 8, isl.cy + isl.ry * 0.75 + (k % 3) * 3, 13 + (k % 2) * 5, 0, 7); ctx.fill(); }
      ctx.restore();
    } else if (isl.id === 'perth') {
      // Perth: green park on a sandy shore, the river winding through, a small city skyline, gums
      // the south-west lobe (Cottesloe, Fremantle) is part of the same land: both outlines
      // first, then both fills on top, so only the outline of the joined shape shows
      const lb = isl.lobe;
      blob(isl.cx, isl.cy + 6, isl.rx + 18, isl.ry + 18, 0.05, 7); ctx.fillStyle = SAND; ctx.fill();
      blob(lb.cx, lb.cy + 6, lb.rx + 18, lb.ry + 18, 0.05, 8); ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = '#4f9f55';
      blob(isl.cx, isl.cy, isl.rx, isl.ry, 0.06, 7); ctx.stroke();
      blob(lb.cx, lb.cy, lb.rx, lb.ry, 0.06, 8); ctx.stroke();
      ctx.fillStyle = '#8fd46a';
      blob(isl.cx, isl.cy, isl.rx, isl.ry, 0.06, 7); ctx.fill();
      blob(lb.cx, lb.cy, lb.rx, lb.ry, 0.06, 8); ctx.fill();
      ctx.lineCap = 'round'; ctx.strokeStyle = '#4a98d2'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(isl.cx - isl.rx + 14, isl.cy + 26); ctx.quadraticCurveTo(isl.cx, isl.cy - 30, isl.cx + isl.rx - 10, isl.cy + 6); ctx.stroke();
      ctx.fillStyle = '#8fa3bd'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      for (const [dx, w, h] of [[24, 12, 34], [37, 12, 50], [50, 14, 28], [65, 10, 42]]) { ctx.fillRect(isl.cx + dx, isl.cy - 20 - h, w, h); ctx.strokeRect(isl.cx + dx, isl.cy - 20 - h, w, h); }
      gumTree(isl.cx - 82, isl.cy - 12, 0.9); // one gum only: the re-laid dots leave no clear spot for a second
    } else {
      blob(isl.cx, isl.cy, isl.rx + 16, isl.ry + 16, 0.06, 5); ctx.fillStyle = 'rgba(120,230,220,.6)'; ctx.fill();
      blob(isl.cx, isl.cy, isl.rx, isl.ry, 0.07, 5); ctx.fillStyle = SAND; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#c9a25a'; ctx.stroke();
    }
    if (!isl.ready) padlock(isl.cx, isl.cy + 4, 1.2); // an island not built yet: locked
  }
  // path: done/open legs solid sand, locked legs faint
  const pts = [...NODES, ...COMING];
  ctx.lineCap = 'round'; ctx.setLineDash([2, 18]); ctx.lineWidth = 9;
  for (let i = 0; i + 1 < pts.length; i++) {
    ctx.strokeStyle = isOpen(i + 1, openTo()) ? '#fff3c4' : 'rgba(255,243,196,.45)';
    ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // termite mound beside the Outback boss dot
  termiteMound(530, 462, 0.8);
  // coming stops: the next island, locked
  for (const c of COMING) {
    ctx.beginPath(); ctx.arc(c.x, c.y, MAP.nodeR * 0.8, 0, 7); ctx.fillStyle = '#d8dbe6'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    padlock(c.x, c.y, 1);
  }
  // level dots
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  NODES.forEach((n, i) => {
    const open = isOpen(i, openTo()), done = save.best[n.level] !== undefined;
    const r = MAP.nodeR * (n.boss ? 1.25 : 1) * (i === m.node ? 1 + 0.06 * Math.sin(m.t * 5) : 1);
    ctx.beginPath(); ctx.arc(n.x, n.y + 5, r, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
    ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 7);
    ctx.fillStyle = !open ? '#d8dbe6' : done ? '#ffd23f' : '#ff8fb8'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    if (open) { // the level's picture (map-art.js), and its number on a badge low on the rim (badgeAt, map.js)
      drawLevelArt(ctx, LEVELS[n.level].name, n.x, n.y, r);
      numBadge(BADGES[i].x, BADGES[i].y, i + 1);
    } else padlock(n.x + (i === m.nope && m.nopeT > 0 ? Math.sin(m.nopeT * 40) * 6 * (m.nopeT / MAP.lockShake) : 0), n.y + 2, 1);
    if (n.boss) crown(n.x, n.y - r - (save.best[n.level] !== undefined ? 24 : 4), 1);
    if (i === game.reveal) {
      const k = Math.min(1, game.revealT / 1.2);
      ctx.save(); ctx.globalAlpha = 1 - k;
      padlock(n.x + k * 40, n.y + 2 - k * 90, 1 + k * 0.4);
      ctx.restore();
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2, d = r + 10 + k * 50;
        ctx.globalAlpha = 1 - k; ctx.lineWidth = 2;
        drawStar(n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, 9, '#ffe14d', '#8a5a00', k * 3);
      }
      ctx.globalAlpha = 1;
    }
    if (done) { // the best 1-3 stars, in an arc over the dot (a boss dot's crown sits above them)
      const got = save.stars[n.level] || 1;
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI / 2 + (k - 1) * 0.8, d = r + 11;
        starSlot(ctx, n.x + Math.cos(a) * d, n.y + Math.sin(a) * d, 12, k < got);
      }
    }
    const gn = GOLD_N[n.level];
    if (open && gn) { // gold coins found, under the dot
      const have = save.gold[n.level] | 0;
      for (let k = 0; k < gn; k++) goldPip(ctx, n.x + (k - (gn - 1) / 2) * 19, n.y + r + 15, 8, !!(have & (1 << k)), 0);
    }
  });
  // island signs (one word or two)
  ctx.font = ISLAND_FONT;
  for (const [id, txt, x, y, side] of ISLAND_SIGNS) {
    const w = ctx.measureText(txt).width + 26;
    ctx.fillStyle = '#fff7d6'; rr(x - w / 2, y - 18, w, 36, 12); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.fillText(txt, x, y + 1);
    const tr = save.trophies[id]; // the island's best trophy, beside its name (polish round)
    if (tr) drawTrophy(ctx, x + side * (w / 2 + 26), y + 20, 46, tr);
  }
  ctx.textAlign = 'start';
  // the cat
  const walking = m.at !== m.node || Math.hypot(m.x - NODES[m.at].x, m.y - NODES[m.at].y) >= 1;
  drawHero(ctx, game.hero || 'batman', { x: m.x, y: m.y - MAP.nodeR * 0.55, facing: m.facing, t: m.t, vx: walking ? 200 * m.facing : 0, vy: 0, onGround: true, gliding: false, scale: 2.2 });
  if (m.signT > 0 && isOpen(m.node, openTo())) drawLevelSign(f);
  ctx.restore();
  // lives chip, top centre
  const cw = 120, cx = viewW / 2 - cw / 2;
  ctx.fillStyle = 'rgba(255,247,214,.92)'; rr(cx, 12, cw, 50, 25); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  drawLives(cx + 12, 14);
}

const ISLAND_FONT = '900 22px "Trebuchet MS", Verdana, sans-serif';
// What the level-name sign must not cover besides the dots, in map px: the buttons over the map, the lives chip and
// the island signs with their trophies.
function mapKeep(f) {
  const toMap = (r) => ({ x0: (r.left / scale - f.ox) / f.s, x1: (r.right / scale - f.ox) / f.s, y0: (r.top / scale - f.oy) / f.s, y1: (r.bottom / scale - f.oy) / f.s });
  const keep = [...document.querySelectorAll('#home, .ltw-bar, #map-lives, #screen-map button, .tbtn')]
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map(toMap);
  if (!wood.on) keep.push(toMap({ left: (viewW / 2 - 64) * scale, right: (viewW / 2 + 64) * scale, top: 8 * scale, bottom: 66 * scale })); // lives chip
  ctx.font = ISLAND_FONT;
  for (const [id, txt, x, y, side] of ISLAND_SIGNS) {
    const w = wood.on ? wood.it.map.boardW(id) : ctx.measureText(txt).width + 26;
    keep.push({ x0: x - w / 2 - 2, x1: x + w / 2 + 2, y0: y - 20, y1: y + 20 });
    if (save.trophies[id]) { const tx = x + side * (w / 2 + 26); keep.push({ x0: tx - 26, x1: tx + 26, y0: y - 6, y1: y + 46 }); }
  }
  return keep;
}
// Works out where the level-name sign goes (m.sign, map px): w x h map px, with room for tl more on every side.
function placeSign(f, w, h, tl) {
  const m = game.map, i = m.node, text = i + 1 + ' ' + LEVELS[NODES[i].level].name;
  const key = [i, viewW, viewH, Math.round(w), wood.on, $('map-lives').style.left, Object.keys(save.trophies).length].join();
  if (f.pans) {
    const x = (viewW / 2 - f.ox) / f.s, y = (mapTop() - f.oy) / f.s + (wood.on ? 9 : 3);
    m.signKey = '';
    m.sign = { x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, clear: true, text };
  } else if (m.signKey !== key) {
    const ex = wood.on ? viewW * WOOD_EDGE.x : 0, ey = wood.on ? viewH * WOOD_EDGE.y * 0.2 : 0; // clear of the rim of the wooden tray
    const view = { x0: (ex - f.ox) / f.s, y0: (ey - f.oy) / f.s, x1: (viewW - ex - f.ox) / f.s, y1: (viewH - ey - f.oy) / f.s };
    const s = signSpot(i, w + 2 * tl, h + 2 * tl, view, mapKeep(f));
    m.signKey = key;
    m.sign = { x0: s.x0 + tl, x1: s.x1 - tl, y0: s.y0 + tl, y1: s.y1 - tl, clear: s.clear, text };
  }
}
// The level's number and name on a sign while the cat stands on its dot ("15 Pirate Ship"), popping in, with a
// little point towards the dot. signSpot (map.js) keeps it off every other dot; its text is never under 18 css px,
// however small the map is drawn. The spot is worked out once per dot and screen size, not every frame. On a map that
// pans there is seldom a clear spot near the dot, so the sign has a place of its own: under the top buttons, no point.
function drawLevelSign(f) {
  const m = game.map, i = m.node, n = NODES[i];
  const fs = Math.max(15, 18 / (f.s * scale)); // font size, map px
  const name = LEVELS[n.level].name, bw = fs * 1.3;
  ctx.font = `900 ${fs}px "Trebuchet MS", Verdana, sans-serif`;
  const w = Math.ceil(fs * 0.5 + bw + fs * 0.4 + ctx.measureText(name).width + fs * 0.7), h = Math.ceil(fs * 1.9);
  const tl = Math.min(14, fs * 0.6); // the point's length: the spot has room for it on every side
  placeSign(f, w, h, tl);
  const b = m.sign, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const u = Math.min(1, m.signT / 0.25), pop = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; // ease out, a small overshoot
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(pop, pop); ctx.translate(-cx, -cy);
  ctx.fillStyle = '#fff7d6'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  // the point: from the side of the sign that faces the dot
  ctx.beginPath();
  if (f.pans) { /* no point */ } else if (n.y > b.y1 || n.y < b.y0) {
    const px = Math.max(b.x0 + tl * 1.5, Math.min(b.x1 - tl * 1.5, n.x)), ey = n.y > b.y1 ? b.y1 : b.y0, d = n.y > b.y1 ? 1 : -1;
    ctx.moveTo(px - tl, ey); ctx.lineTo(px, ey + d * tl); ctx.lineTo(px + tl, ey);
  } else {
    const py = Math.max(b.y0 + tl, Math.min(b.y1 - tl, n.y)), ex = n.x > b.x1 ? b.x1 : b.x0, d = n.x > b.x1 ? 1 : -1;
    ctx.moveTo(ex, py - tl * 0.8); ctx.lineTo(ex + d * tl, py); ctx.lineTo(ex, py + tl * 0.8);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  rr(b.x0, b.y0, w, h, h * 0.3); ctx.fill(); ctx.stroke();
  // the number on its own badge, as on the dot, then the name
  const bx = b.x0 + fs * 0.5 + bw / 2;
  ctx.beginPath(); ctx.arc(bx, cy, bw / 2, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = INK; ctx.textBaseline = 'middle';
  ctx.textAlign = 'center'; ctx.font = `900 ${fs * 0.8}px "Trebuchet MS", Verdana, sans-serif`; ctx.fillText(String(i + 1), bx, cy + 1);
  ctx.textAlign = 'start'; ctx.font = `900 ${fs}px "Trebuchet MS", Verdana, sans-serif`; ctx.fillText(name, bx + bw / 2 + fs * 0.4, cy + 1);
  ctx.restore();
}

// ---------------------------------------------------------------- menu backdrop
function drawMenuBackdrop(dt) {
  game.menuT += dt;
  const camX = game.menuT * 40;
  drawBackground('meadow', camX, 0);
  // meadow strip
  const gy = viewH - 38;
  ctx.fillStyle = DIRT; ctx.fillRect(0, gy, viewW, 60);
  ctx.fillStyle = GRASS_D; ctx.fillRect(0, gy - 3, viewW, 14);
  ctx.fillStyle = GRASS; ctx.fillRect(0, gy - 3, viewW, 9);
  ctx.fillStyle = '#8df27a'; ctx.fillRect(0, gy - 3, viewW, 3);
  ctx.fillStyle = EDGE; ctx.fillRect(0, gy - 5, viewW, 2);
}

function drawPortraits() {
  for (const id of Object.keys(HEROES)) {
    const c = $('portrait-' + id).getContext('2d');
    c.clearRect(0, 0, 240, 240);
    // little cloud to stand on
    c.fillStyle = '#fff'; c.strokeStyle = '#9ccdf0'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(120, 214, 78, 16, 0, 0, 7); c.fill(); c.stroke();
    const hop = Math.abs(Math.sin(game.menuT * 3 + (id === 'roxy' ? 1.2 : 0))) * 14;
    drawHero(c, id, { x: 120, y: 206 - hop, facing: 1, t: game.menuT, vx: 0, vy: hop > 1 ? 1 : 0, onGround: hop < 1, gliding: HEROES[id].glide && hop > 4, scale: 3.8 });
  }
}

// ---------------------------------------------------------------- main loop
let last = performance.now();
let acc = 0;
function frame(now) {
  pad.poll();
  if (Object.keys(BUTTONS).some((b) => pad.pressed(b))) padLast = true;
  refreshJumpFromSources();
  if (game.mode === 'play' && (pad.pressed('x') || pad.pressed('y'))) throwPressed = true;
  let dt = (now - last) / 1000;
  const took = dt;
  last = now;
  if (dt > 0.1) dt = 0.1;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  try {
    if (game.mode === 'start') {
      ltw.frame(false);
      if (!drawWood(took)) { drawMenuBackdrop(dt); drawPortraits(); }
    } else if (game.mode === 'map') {
      ltw.frame(false);
      updateMap(dt);
      if (game.mode === 'map' && !drawWood(took)) drawMap();
    } else if (game.mode === 'intro') {
      ltw.frame(true);
      if (Object.keys(BUTTONS).some((b) => pad.pressed(b))) { Object.keys(BUTTONS).forEach((b) => pad.held(b) && pad.use(b)); endIntro(); } // a pad button skips
      else stepIntro(dt);
      acc = 0;
      drawWorld();
    } else {
      if (ltw.frame(game.mode === 'play' || game.mode === 'celebrate')) acc = 0; else acc += dt;
      let n = 0;
      // Slow / Fast: each fixed real step advances the game by simDt (speed.js), so Slow slows everything at once
      const gdt = simDt(STEP, save.speed);
      while (acc >= STEP && n < 6) { step(gdt); acc -= STEP; n++; }
      if (n === 6) acc = 0;
      drawWorld();
      if (game.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (game.flash * 0.7) + ')'; ctx.fillRect(0, 0, viewW, viewH); }
      if (game.iris) { // the dark circle into or out of a cave, closing on (then opening from) the cat
        const p = game.p, R = irisOpen(game.iris) * Math.hypot(viewW, viewH);
        CD.drawIris(ctx, p.x + p.w / 2 - game.cam.x, p.y + p.h / 2 - game.cam.y, R, viewW, viewH);
      }
      if (game.mode === 'play' || game.mode === 'celebrate') drawSpeedLines(dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (game.mode === 'play' || game.mode === 'celebrate') drawHud();
    }
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(frame);
}

// A picked child starts as their own cat, focused first on the picker (they can still choose).
if (ltw.child) game.hero = catFor(profiles.current());
{
  const mine = document.querySelector(`.hero-btn[data-hero="${game.hero || 'batman'}"]`);
  document.querySelectorAll('.hero-btn').forEach((b) => b.toggleAttribute('data-pad-primary', b === mine));
}
// A picked child chose their cat in setup, so they go straight to the map; "Change hero" there still opens the
// picker (UX audit 2026-12-06, finding 5: it asked "Pick your hero!" on every visit). Nobody picked: the picker first.
setMode(ltw.child ? 'map' : 'start');
requestAnimationFrame(frame);

// test hook: only with ?test=1 (bot runner tests/platformer.mjs)
if (new URLSearchParams(location.search).has('test')) window.__skyhop = { game, wood, LEVELS, CAVES, TUNING, NODES, save, startLevel, step, setMode, updateMap, mapTap, dotCss, setSpeed: (s) => { save.speed = normSpeed(s); }, stepIntro, endIntro, simDt, get keys() { return keys; }, get openAll() { return OPEN_ALL; }, set openAll(v) { OPEN_ALL = !!v; } };
