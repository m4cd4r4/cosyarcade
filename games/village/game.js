// Pebble Isle - rendering, input and the walking cat (wave 7). Logic lives in sim.js.
// Plan: docs/VILLAGE-PLAN.md. Look (2026-11-13): console-cartoon style from shared/toon.js:
// toon shading, outlines, bright colours, a round walking cat, and bouncy motion.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { TUNING, ISLANDS, tuningFor, Walker, edgeR, settle, inside, pickTarget, pickTap, stopBeside, newState, shakeTree, pickUp, slotsFor, emptyPocket, sleep as sleepState, migrate, nextVariant, FRUITS, CROPS, plantSeed, waterSquare, harvestSquare, isGrown, canSail, sailTo, COATS, chooseCoat, SADDLES, bookIds } from './sim.js';
import { Horse, Brushing, care, careDone, giveTreat, treatIn, horseAction, soaping, saddleOpen, chooseSaddle, bondHearts } from './horsesim.js';
import { HORSE_VIS, buildHorseRound, animateHorseRound, coatIcon, buildSaddle, seatSaddle, saddleIcon } from './horse.js';
import { makePicker } from './picker.js';
import { buildDock, animateDock, dockPoints, addSignWord } from './dock.js';
import { buildStable, buildPaddock, buildFence, buildTrough, buildHayStore, setTroughLevel, buildHayBundle, buildBucket, buildBrush, buildWashTub, buildSponge, buildMuckPile, buildBarrow, buildStrawBed, buildSaddleStand, buildTrail, buildTrailLog, buildOldLog, buildStallBoard } from './stableprops.js';
import { makeStall } from './stallgame.js';
import { makeRide, RIDE_VIS } from './ridegame.js';
import { makeBoard } from './boardgame.js';
import { makeVillage } from './villagegame.js';
import { makeSwap } from './swapgame.js';
import { makeDecor } from './decorgame.js';
import { buildChest } from './decorprops.js';
import { buildHut, buildPorch, buildPond, buildSwapStall, furnitureIcon } from './villageprops.js';
import { buildPlaza, buildPairsTable, buildSortStand, buildPebblePath, buildPier, pairsIcon } from './gamesprops.js';
import { refresh as refreshToday, presentsWaiting, boxesFilled, grownUpsList } from './todaysim.js';
import { makePresents } from './presentgame.js';
import { makeOpenings } from './opengame.js';
import { makeTodayUI, pausePanel } from './todayui.js';
import { makeBugs, bookPic, buildBookStand } from './bookgame.js';
import { makeBookUI, BOOK_ICON, friendIcon } from './bookui.js';
import { omImg, OM } from '../../shared/openmoji.js';
import { findGarden, findFriends, payPages, openBook as openBookRule, bookTotals } from './booksim.js';
import { makeGames } from './gamesgame.js';
import { CARE_VIS, CARE_ICONS, buildPatches, animatePatches, makeBondMeter } from './careui.js';
import { BOAT_VIS, makeCrossing, makeNeedBubble } from './boatui.js';
import { HOUSE_VIS } from './houseprops.js';
import { makeHouse } from './housegame.js';
import { makeUpstairs } from './upstairsgame.js';
import { makeCafe, showWear } from './cafegame.js';
import { buildCafe } from './cafeprops.js';
import { makeArcade } from './arcadegame.js';
import { buildArcade } from './arcadeprops.js';
import { makePress } from './pressgame.js';
import { makeReef } from './reefgame.js';
import { makeReefIsle } from './reefisle.js';
import { buildQueenBed } from './reefprops.js';
import { setUpPhotos } from './looks/photo.js';
import { buildPressHouse } from './pressprops.js';
import { makeWhale, buildWhale, buildPump, buildCrate, buildBallBox } from './whalegame.js';
import { makeVisit } from './visitgame.js';
import { makeStory } from './storygame.js';
import { homeLookNext, sailsAlong, LEVELS as READING } from './storysim.js';
import { makePaws } from './pawsgame.js';
import { sleepStars, canClimb, gardenMud, bedtimeBegun } from './housesim.js';
import { makeFade, HOUSE_UI } from './houseui.js';
import * as profiles from '../../shared/profiles.js';
import { settingOf } from '../../shared/settings.js';
import { byId as stickerById } from '../../shared/stickers.js';
import { unlock, sfx, setMuted, prepare as prepareSound, where as soundFrom, footstep, setPlaces, listen } from './audio.js';
import { surfaceAt, placesFor } from './soundscape.js';
import * as voice from '../../shared/voice.js';
import { Input } from '../../shared/input.js';
import { mountWorld } from '../../shared/world.js';
import { dayOf } from '../../shared/clock.js';
import { reads, label } from './words.js';
import { onBox, touched } from './taps.js';
import { buildCatRound, animateCatRound, catFor, buddyOf } from '../../shared/cats.js';
import { loadModels } from '../../shared/models.js';
import { cartoon, toonify, setOutlineSize, greenLeaves, disposeOwned, setDress } from '../../shared/toon.js';

// Every visual number lives here (gameplay numbers are in sim.js TUNING).
export const VIS = {
  aside: { turn: 1.05, horse: 1.3, ms: 380 },   // the cat steps this far round (radians) from in front of what it is busy with, over this long
  hayInPaw: 1.7,                                // the hay in its paw, big enough to see from behind
  sandY: 1.0, grassY: 1.2,    // top of the sand ring and of the grass
  colours: {
    skyTop: 0x3fb4ff, skyHorizon: 0xd8f4ff, sea: 0x1fb6ea, shallows: 0x6fe3f2, foam: 0xffffff,
    sand: 0xffe0a0, sandSide: 0xe8b86a, shell: 0xfff2d6, shellSide: 0xf0d3a0, grass: 0x6fd64a, grassSide: 0x4fae37, cloud: 0xffffff,
  },
  edgePoints: 128,            // points round the island outline
  cam: { up: 12, back: 18, portraitUp: 17, portraitBack: 25, follow: 4, look: 1, turn: 2.2, turnBack: 5, dockLean: 7, dockNear: 6, dockFar: 14 },  // dockLean: near a dock the camera drifts this far out to sea, so the boat (towards the viewer, under the pocket bar otherwise) is in the picture; in full within dockNear of the dock, none beyond dockFar
  fov: 50,
  sunDir: [0.5, 1, 0.35], hemi: 1.25, sun: 1.6, sunColour: 0xfff1d6,
  shadowSize: 2048, shadowRange: 40,
  fogNear: 90, fogFar: 300,
  catScale: 1.1,
  noOutline: ['flower', 'grass', 'mushroom'],  // too small: an outline swallows them, toon shading only
  kindScale: { tree: 1.5, flower: 2, mushroom: 2, grass: 1.6 }, // on top of LAYOUT s, so the cat reads as small among them
  hop: { stride: 1.5, height: 0.22, squash: 0.14 },  // a hop per stride, squashing on each landing
  breathe: 0.025,             // idle body swell
  ashore: 5.5,                                       // a look's crossing: how far up the beach from its dock the cat steps off
  pop: { ms: 520, stagger: 18, overshoot: 1.7 },     // props pop up in a ripple out from the cat
  wobble: { kick: 0.32, spring: 60, damp: 6, reach: 0.35 }, // trees and bushes the cat brushes against
  sway: { flower: 0.09, speed: 2.1 },
  waves: { foam: 0.012, speed: 1.3 },
  clouds: [[-40, 26, -60, 1.4], [30, 30, -80, 1.8], [70, 24, -20, 1.2], [-75, 28, 10, 1.6], [10, 32, -120, 2.2]],
  tapRing: { ms: 700, size: 1.2 },
  marker: { colour: 0xffd400, lift: 0.9, bounce: 0.35, speed: 6, ringPad: 0.7, ringColour: 0xffe14d },  // the target arrow and ring
  doorStep: 1.6,             // coming out of the house the cat stands this far in front of its door
  stairsFoot: { x: 9.0, z: 3.2 },   // coming down from upstairs the cat stands here, at the foot of the stairs (islands/house.js)
  lineVariants: 3,            // wordings of v.basket, v.sleep, v.harvest (taking turns) and v.plant, v.water, v.grown (one per day)
  pickPx: 70,                // a tap this near a thing on screen is a tap on the thing
  shake: { kick: 7, bareKick: 2 },  // wobble kick when the action shakes a tree (a bare one barely moves)
  fruit: {
    colours: { apple: { body: 0xff3b30, leaf: 0x3fae4a }, orange: { body: 0xff9f1c, leaf: 0x3fae4a }, pear: { body: 0xc8e04a, leaf: 0x3fae4a } },
    onTree: { count: 6, scale: 1.15, radius: 0.46, low: 0.5, high: 0.82 },  // hanging fruit: how many, size, ring radius (of crown width), height band (of tree height)
    ground: { scale: 1.2, lift: 0.34, bob: 0.06, spin: 1.2 },
    fallMs: 650, fallArc: 1.1, popMs: 260,
  },
  hearts: { fly: { ms: 950, stagger: 110, max: 12, arc: 90 }, icon: '❤️' },  // hearts flying from the basket to the counter
  basketShow: 8,              // most fruit shown heaped in the basket
  house: { w: 5.2, d: 4.0, h: 2.6, roofH: 2.3, wall: 0xfff0d0, roof: 0xe8590c, door: 0x2f9bff, trim: 0xffffff, glass: 0xbfe9ff, chimney: 0xc9683a },
  basket: { wicker: 0xc98f4a, rim: 0xa8702f },
  jobSign: { post: 0x8a5a32, frame: 0xa8702f, board: 0xfff8e8, pics: [0xffd43b, 0xff8fab, 0x74c0fc], tick: 0x2fbf71 },   // today's jobs' sign by the house door (phase 7)
  sleep: { in: 0.32, hold: 0.36, armMs: 350, fadeEase: 9, fillMs: 520, stars: 46 },  // the night fade: share of SLEEP_MS fading in, holding dark (the rest fades out); a press this soon after starting is not a skip; fade speed; fruit refill pop; stars in the sky
  fullPocket: { shakeMs: 520, shakeAngle: 0.55, coolMs: 1800 },  // a full pocket: the cat shakes its head, at most this often
  fruitIcons: { apple: '🍎', orange: '🍊', pear: '🍐' },  // pocket bar and basket icons
  pocketUi: { slot: 64, minRow: 48, minSlot: 40, gap: 6, handClear: 128, narrow: 720 },  // pocket slot size (px; one row only while slots stay at least minRow), the room kept clear for the hand button, and the width below which the bar sits under the hand
  icons: { shake: '🌳', basket: '🧺', door: '🚪', plant: '🌱', water: '💧', harvest: '🌾', boat: '⛵', horse: '🐴', jobs: '📋', book: BOOK_ICON, idle: omImg(OM.hand, '78px') },  // the hand button shows what it will do (a garden square: plant, water or harvest by its state)
  garden: {
    frame: { thick: 0.3, h: 0.46, wood: 0x9a5b2e, post: 0xc07a3c, base: 0x2e1c0e },   // the raised wooden edge of a bed, and the dark soil under the squares
    ringLift: 0.62,
    soil: { dry: 0x93612f, wet: 0x3a2410, size: 1.42, h: 0.2 },                     // one square: dry and watered colours, width, height
  },
  harvest: { ms: 640, rise: 1.4, burstMs: 700, stars: 6, starR: 0.75, starRise: 0.9, nudgeMs: 450, flyMs: 760 },   // picking a crop: the pop's length and rise, the star burst, the wiggle of a crop that cannot be picked (full pocket), the flight to the pocket
  water: {
    ms: 1300, popMs: 240, tiltMs: 260, soilAt: 760, soilSpeed: 3.2,   // the whole pour, the can popping in and out, tipping, when the soil starts darkening (ms), how fast it darkens
    can: { size: 1.7, x: 0.95, y: 0.85, minReach: 0.55, maxReach: 1.5, tilt: 0.85, body: 0x3fb0ff, rim: 0x1d78c4 },   // the can in the paw: place beside the cat, reach towards the square, tip angle, colours
    drops: 14, dropFrom: 280, dropEvery: 38, fallMs: 420, dropColour: 0x56c2ff,   // droplets from the spout: how many, first at, one every, fall time
    sparkMs: 800, sparkR: 0.5, sparkRise: 0.7,                                    // the sparkle after the water lands
  },
  crops: {
    grownAfter: 3, maxStage: 3, popMs: 420, pickerGap: 12, itemScale: 0.42,   // the grown stage, a planted crop's pop, the gap between the seed row and the hand button (px), crop size heaped in the basket
    mound: 0x7a4a26,
    icons: { carrot: '🥕', pumpkin: '🎃', tomato: '🍅', lettuce: '🥬', sunflower: '🌻', tulip: '🌷' },   // pocket, basket and seed packet pictures
    packet: { carrot: '#ffb066', pumpkin: '#ff9a3c', tomato: '#ff7a6e', lettuce: '#9be86a', sunflower: '#ffe066', tulip: '#ff9ec4' },   // the seed packet's colour
    tops: { carrot: [0.3, 0.5, 0.75, 0.95], pumpkin: [0.3, 0.45, 0.55, 1.0], tomato: [0.3, 0.5, 0.85, 1.35], lettuce: [0.3, 0.5, 0.5, 0.9], sunflower: [0.3, 0.5, 1.2, 2.4], tulip: [0.3, 0.5, 0.85, 1.4] },   // height of each crop at each stage above the soil (target arrow, droplet)
    colours: {
      carrot: { body: 0xff8a1f, dark: 0xe06a00, leaf: 0x39b34a, seed: 0xffa24a },
      pumpkin: { body: 0xff8c1a, dark: 0xd96a00, leaf: 0x3fae4a, stem: 0x6a8f2f, seed: 0xffe08a },
      tomato: { body: 0xff3b30, leaf: 0x3fae4a, stem: 0x4f9a3a, young: 0x9ed64a, seed: 0xff7a6a },
      lettuce: { body: 0x9be25a, light: 0xc9f27f, leaf: 0x6ccf4e, seed: 0xd8f5a0 },
      sunflower: { petal: 0xffd21f, disc: 0x6b3f1d, centre: 0x4a2a12, leaf: 0x3fae4a, stem: 0x4c9a34, seed: 0x3a2a1a },
      tulip: { body: 0xff4d8d, inner: 0xff8fb5, leaf: 0x3fae4a, seed: 0xffffff },
    },
    droplet: { body: 0x2f9bff },
    drop: { scale: 0.65, lift: 0.3, bob: 0.1, speed: 3.2 },    // the droplet over a thirsty square: size, height over the plant, bob
    sparkle: { count: 3, radius: 0.75, height: 0.55, bob: 0.15, speed: 1.6 },   // the stars round a grown crop
  },
  minFps: 40,                 // below this for 2 s the pixel ratio and shadows step down
};

// A look of its own for each island (looks/index.js), everybody's since 30 December 2026: it takes over the shading of everything drawn here,
// moulds the island's big things and draws the frame through a lens. ?look=old: the cartoon the islands were before.
// &isle=stable opens on that island, to look at it without sailing there.
const look3 = new URLSearchParams(location.search).get('look') !== 'old' ? await import('./looks/index.js') : null;
const storyOn = new URLSearchParams(location.search).get('story') !== '0';   // the story (storysim.js); ?story=0 leaves it out
const readAs = READING.find((l) => l === new URLSearchParams(location.search).get('read')) || null;   // ?read=listen, sound, read or story: look at one reading level
if (look3) { setDress(look3.dress); const { cam, ...rest } = look3.VIS; Object.assign(VIS, rest); Object.assign(VIS.cam, cam); }

// Model for each LAYOUT kind (Kenney Nature Kit, CC0, assets/README.md).
const MODELS = {
  treeOak: 'kenney-nature-kit/tree_oak.glb',
  treeFat: 'kenney-nature-kit/tree_fat.glb',
  treeDefault: 'kenney-nature-kit/tree_default.glb',
  treePine: 'kenney-nature-kit/tree_pineDefaultA.glb',
  treePalm: 'kenney-nature-kit/tree_palm.glb',
  treePalmTall: 'kenney-nature-kit/tree_palmTall.glb',
  rockLargeA: 'kenney-nature-kit/rock_largeA.glb',
  rockLargeC: 'kenney-nature-kit/rock_largeC.glb',
  rockTall: 'kenney-nature-kit/rock_tallA.glb',
  rockSmall: 'kenney-nature-kit/rock_smallA.glb',
  bush: 'kenney-nature-kit/plant_bush.glb',
  bushLarge: 'kenney-nature-kit/plant_bushLarge.glb',
  flowerRed: 'kenney-nature-kit/flower_redA.glb',
  flowerYellow: 'kenney-nature-kit/flower_yellowA.glb',
  flowerPurple: 'kenney-nature-kit/flower_purpleA.glb',
  mushroom: 'kenney-nature-kit/mushroom_red.glb',
  grass: 'kenney-nature-kit/grass_large.glb',
};
// Loaded once, at module level (never in the frame loop).
const modelsReady = loadModels(MODELS);
// The loading picture (index.html, loading.css) goes once the island stands; after 30 s whatever happens, so a model that never comes cannot leave it up.
let loading = document.getElementById('loading');
function dropLoading() { const el = loading; if (!el) return; loading = null; el.classList.add('gone'); setTimeout(() => el.remove(), 500); }
setTimeout(dropLoading, 30000);

const $ = (id) => document.getElementById(id);
const ITEM_ICONS = { ...VIS.fruitIcons, ...VIS.crops.icons };   // pocket and basket pictures: fruit and crops
const C = VIS.colours;
let basketLine = 0, sleepLine = 0, harvestLine = 0; // which wording of v.basket / v.sleep / v.harvest played last (nextVariant)
// Once-a-visit lines take the day's wording, so the child hears a different one on each new day.
const dayVariant = () => ((state.day - 1) % VIS.lineVariants + VIS.lineVariants) % VIS.lineVariants + 1;

// ---------------------------------------------------------------- renderer --
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !look3 });
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(C.skyHorizon, VIS.fogNear, VIS.fogFar);
const camera = new THREE.PerspectiveCamera(VIS.fov, 1, 0.5, 900);
// A point in the world to the screen: { x, y } in page pixels and z (over 1 = behind the camera). The canvas's box is read
// once and again after a resize, never per call: the pointer asks every frame, and a layout read each frame cost the 1440 walks.
let canvasBox = null;
const canvasRect = () => canvasBox || (canvasBox = canvas.getBoundingClientRect());
const projV = new THREE.Vector3();
function toScreen(x, y, z) {
  const v = projV.set(x, y, z).project(camera), r = canvasRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, z: v.z };
}

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x9cc4e0, VIS.hemi);   // the house dims it for lights out (housegame.js)
scene.add(hemiLight);
const sun = new THREE.DirectionalLight(VIS.sunColour, VIS.sun);
sun.castShadow = true;
sun.shadow.mapSize.set(VIS.shadowSize, VIS.shadowSize);
Object.assign(sun.shadow.camera, { left: -VIS.shadowRange, right: VIS.shadowRange, top: VIS.shadowRange, bottom: -VIS.shadowRange, near: 1, far: 200 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);
if (look3) { look3.setUp({ renderer, scene, sun, animals: { cat: () => catBody, horse: () => buildHorseRound(state.horse.coat || COATS[0]) } }); Object.assign(BOAT_VIS.need, look3.hearts()); } else setUpPhotos(renderer, scene);
const lens = look3 ? look3.makeLens(renderer) : null;

// Sky: a dome fading from deep blue overhead to pale at the horizon.
{
  const geo = new THREE.SphereGeometry(700, 24, 12);
  const top = new THREE.Color(C.skyTop), low = new THREE.Color(C.skyHorizon), col = [];
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const k = Math.max(0, Math.min(1, pos.getY(i) / 700 * 2.2));
    const c = low.clone().lerp(top, k);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1;
  if (!look3) scene.add(sky);
}

// ------------------------------------------------------------------ island --
// The island in view: { id, data, T (tuning for it), layout, terrain, stand, foam, props, walker }.
// loadIsland(id) builds one from games/village/islands/<id>.js and disposes the one it replaces.
let isl = null;
// This child's island: day, hearts, trees, fruit on the ground, pocket, basket, where the cat is (the v1 save blob).
// Read once from the profile through migrate(), written back on every change that matters.
let state = migrate(profiles.gameData('village'), ISLANDS.home.layout);
if (look3 && storyOn) look3.whoStays(() => homeLookNext(state));   // the Queen of Feltland at Home Isle: it is felt for the day
// today's jobs (phase 7): the button and board, set up after the hearts; a test may name the real day (?test=1&day=YYYY-MM-DD)
let todayUi = null, sayBoardFor = '', todayOverride = (() => { const q = new URLSearchParams(location.search); return q.has('test') ? q.get('day') : null; })();
let bookUi = null;                                   // the picture book (phase 8): made with today's board, below
const rng = Math.random;
let savedAt = '';
const placeKey = () => Math.round(walker.x * 100) / 100 + ',' + Math.round(walker.z * 100) / 100;
// persist: an action happened (every action saves): a job it finished ticks now, then the save. The walk's own position
// save (the frame, every TUNING.SAVE_MS) is saveOnly: walking finishes no job, so the board is not checked for it.
function persist() { saveOnly(true); }
function saveOnly(action = false) {
  if (!walker || !isl) return;
  const cur = profiles.current();
  if (!cur || !ltw.child || cur.id !== ltw.child.id) return;     // another child was picked since this page opened: never write into their save
  if (action) checkToday();
  state.island = isl.id;
  state.cat = { x: Math.round(walker.x * 100) / 100, z: Math.round(walker.z * 100) / 100 };
  profiles.setGameData('village', JSON.parse(JSON.stringify(state)));
  savedAt = placeKey();
}
const edge = (a) => edgeR(a, isl.T);
function blobShape(inset) {
  const s = new THREE.Shape();
  for (let i = 0; i <= VIS.edgePoints; i++) {
    const a = (i / VIS.edgePoints) * Math.PI * 2, r = edge(a) - inset;
    // Shape y becomes world -z once the extrusion is turned to stand on the sea.
    const x = Math.cos(a) * r, y = -Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  return s;
}
const toonMat = (colour, extra = {}) => toonify(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: colour, ...extra }))).material;
// A slab: flat top in one colour, sides in a darker one, so the island edge reads clearly.
function slab(inset, height, top, side, receive = true) {
  const g = new THREE.ExtrudeGeometry(blobShape(inset), { depth: height, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.5, bevelSegments: 3, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, [toonMat(top), toonMat(side)]);
  // ExtrudeGeometry groups: 0 = caps (top and bottom), 1 = sides
  m.receiveShadow = receive;
  return m;
}
// The sea is shared by every island.
const sea = new THREE.Mesh(new THREE.CircleGeometry(600, 48), toonMat(C.sea));
sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true;
scene.add(sea);
function buildTerrain() {
  sea.visible = !isl.isle;                               // a look brings its own sea
  if (isl.isle) return isl.isle.terrain();
  const g = new THREE.Group();
  const shallows = new THREE.Mesh(new THREE.ExtrudeGeometry(blobShape(-7), { depth: 0.05, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2), toonMat(C.shallows, { transparent: true, opacity: 0.7 }));
  shallows.position.y = 0.02;
  const foam = new THREE.Mesh(new THREE.ExtrudeGeometry(blobShape(-1.8), { depth: 0.05, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2), toonMat(C.foam, { transparent: true, opacity: 0.85 }));
  foam.position.y = 0.06;
  const sand = slab(0, VIS.sandY - 0.25, C.sand, C.sandSide);
  const grass = isl.data.sand ? slab(isl.T.BEACH, VIS.grassY - 0.25, C.shell, C.shellSide) : slab(isl.T.BEACH, VIS.grassY - 0.25, C.grass, C.grassSide);
  cartoon(sand); cartoon(grass);
  g.add(shallows, foam, sand, grass);
  return { group: g, foam };
}

// Clouds: puffs of spheres drifting slowly.
const clouds = new THREE.Group();
{
  const puff = new THREE.SphereGeometry(1, 14, 10), mat = new THREE.MeshLambertMaterial({ color: C.cloud });
  for (const [x, y, z, s] of VIS.clouds) {
    const c = new THREE.Group();
    for (const [px, py, pz, r] of [[0, 0, 0, 3], [3, -0.6, 0.4, 2.2], [-3, -0.7, 0.2, 2.3], [1.4, 1.4, -0.4, 2]]) {
      const m = new THREE.Mesh(puff, mat); m.position.set(px, py, pz); m.scale.setScalar(r); c.add(m);
    }
    c.position.set(x, y, z); c.scale.setScalar(s);
    c.userData.drift = 0.6 + s * 0.2;
    clouds.add(cartoon(c));
  }
  scene.add(clouds);
}

// Ground height under a point: grass inland, sand on the beach, a soft step between.
function groundY(x, z) {
  if (isl.data.indoor) return HOUSE_VIS.floorY;        // the house: one flat floor
  const d = Math.hypot(x, z), e = edge(Math.atan2(z, x)) - isl.T.BEACH;
  const t = Math.max(0, Math.min(1, (d - (e - 0.6)) / 1.2));
  return VIS.grassY + (VIS.sandY - VIS.grassY) * t + (isl.isle ? isl.isle.relief(x, z) : 0);
}

// ------------------------------------------------------------------- fruit --
// Fruit are drawn in code: bright primitives, toon-shaded, one template per kind (clones share it).
const fruitTemplates = {};
function fruitTemplate(kind) {
  if (fruitTemplates[kind]) return fruitTemplates[kind];
  const col = VIS.fruit.colours[kind], g = new THREE.Group();
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const add = (geo, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const leaf = (x, y, z) => { const l = add(new THREE.SphereGeometry(0.12, 8, 6), col.leaf, x, y, z, 1.3, 0.35, 0.8); l.rotation.z = -0.4; };
  if (kind === 'pear') {
    add(new THREE.SphereGeometry(0.3, 14, 10), col.body, 0, 0.3, 0);
    add(new THREE.SphereGeometry(0.19, 12, 8), col.body, 0, 0.62, 0);
    add(new THREE.CylinderGeometry(0.025, 0.03, 0.14, 6), 0x7a4a24, 0, 0.82, 0);
    leaf(0.1, 0.8, 0);
  } else if (kind === 'orange') {
    add(new THREE.SphereGeometry(0.34, 14, 10), col.body, 0, 0.34, 0);
    add(new THREE.SphereGeometry(0.05, 6, 4), 0x7a4a24, 0, 0.68, 0);
    leaf(0.1, 0.68, 0);
  } else {
    add(new THREE.SphereGeometry(0.32, 14, 10), col.body, 0, 0.3, 0, 1, 0.92, 1);
    add(new THREE.CylinderGeometry(0.025, 0.03, 0.14, 6), 0x7a4a24, 0, 0.66, 0);
    leaf(0.1, 0.7, 0);
  }
  g.traverse((o) => { if (o.isMesh) o.userData.shared = true; });  // the template owns the geometry; clones only share it
  fruitTemplates[kind] = cartoon(g, { rim: true });
  return fruitTemplates[kind];
}
const fruitMesh = (kind) => fruitTemplate(kind).clone();

// Fruit lying on the ground (state.ground items): { item, mesh, t (0..1 while falling), from, dying }.
const groundFruit = new Map();
function addGroundFruit(item, from = null) {
  const mesh = fruitMesh(item.k);
  mesh.scale.setScalar(VIS.fruit.ground.scale);
  isl.ground.add(mesh);
  const e = { item, mesh, t: from ? 0 : 1, from, dying: -1, seed: Math.random() * 6.28 };
  groundFruit.set(item, e);
  placeFruit(e, 0);
}
function placeFruit(e, time) {
  const { item, mesh } = e, G = VIS.fruit.ground, y1 = groundY(item.x, item.z) + G.lift - 0.3;
  if (e.t < 1) {
    const k = e.t, f = e.from;
    mesh.position.set(f.x + (item.x - f.x) * k, f.y + (y1 - f.y) * k * k + Math.sin(Math.PI * k) * VIS.fruit.fallArc, f.z + (item.z - f.z) * k);
  } else {
    mesh.position.set(item.x, y1 + Math.abs(Math.sin(time * 2 + e.seed)) * G.bob, item.z);
  }
  mesh.rotation.y = e.seed + time * G.spin * (e.t < 1 ? 4 : 1);
}
function animateFruit(dtMs, t) {
  for (const [item, e] of groundFruit) {
    if (e.dying >= 0) {
      e.dying += dtMs;
      const k = Math.min(1, e.dying / VIS.fruit.popMs);
      e.mesh.scale.setScalar(VIS.fruit.ground.scale * (k < 0.35 ? 1 + k * 1.6 : 1.56 * (1 - (k - 0.35) / 0.65)));
      e.mesh.position.y += dtMs * 0.004;
      if (k >= 1) { isl.ground.remove(e.mesh); groundFruit.delete(item); }
      continue;
    }
    if (e.t < 1) { e.t = Math.min(1, e.t + dtMs / VIS.fruit.fallMs); if (e.t >= 1) sfx.thud(); }
    placeFruit(e, t);
  }
}
// A moulded crown is lumpy, so each fruit is moved in from the ring until it sits in the leaves.
const crownRay = new THREE.Raycaster();
function pressOn(f, q, w) {
  const { x, y, z } = f.position, l = Math.hypot(x, z) || 1, out = new THREE.Vector3(x / l, 0, z / l);
  crownRay.set(out.clone().multiplyScalar(w).setY(y).add(q.pivot.position), out.clone().negate());
  q.pivot.updateWorldMatrix(true, true);
  const [leaf] = crownRay.intersectObject(q.owned, true);
  if (leaf) f.position.copy(leaf.point).sub(q.pivot.position).addScaledVector(out, 0.08);
}
// Fruit hanging on a tree: a ring of small fruit on its crown, shown while the tree is full.
function hangFruit(q) {
  const F = VIS.fruit.onTree, box = new THREE.Box3().setFromObject(q.pivot);
  const w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z), cx = (box.min.x + box.max.x) / 2 - q.pivot.position.x, cz = (box.min.z + box.max.z) / 2 - q.pivot.position.z;
  const g = new THREE.Group();
  for (let i = 0; i < F.count; i++) {
    const a = (i / F.count) * Math.PI * 2 + i * 0.4, f = fruitMesh(q.p.fruit);
    f.scale.setScalar(F.scale);
    f.position.set(cx + Math.cos(a) * w * F.radius, q.top * (F.low + (F.high - F.low) * ((i * 0.37) % 1)) - 0.25, cz + Math.sin(a) * w * F.radius);
    f.rotation.y = i;
    if (isl.isle) pressOn(f, q, w);
    g.add(f);
  }
  q.pivot.add(g);
  q.crown = g;
}
// What the basket holds, shown as a heap of fruit in it (a few at most; the real count is the save).
function renderBasket() {
  const q = props.find((x) => x.fill);
  if (!q) return;
  q.fill.clear();
  const list = [];
  for (const [k, n] of Object.entries(state.basket)) for (let i = 0; i < n; i++) list.push(k);
  list.length = Math.min(list.length, VIS.basketShow);
  list.forEach((k, i) => {
    const isFruit = FRUITS.includes(k), f = isFruit ? fruitMesh(k) : cropItem(k), a = i * 2.4, r = i === 0 ? 0 : 0.26 + (i > 4 ? 0.1 : 0);
    f.scale.setScalar(isFruit ? 0.85 : VIS.crops.itemScale);
    f.position.set(Math.cos(a) * r, 0.5 + (i > 4 ? 0.28 : 0), Math.sin(a) * r);
    q.fill.add(f);
  });
}
const crownPoint = (q) => new THREE.Vector3(q.p.x, groundY(q.p.x, q.p.z) + q.top * 0.65, q.p.z);
function syncTrees() { for (const q of props) if (q.crown) q.crown.visible = state.trees[q.p.id] === 'full'; }

// ------------------------------------------------------------------- props --
// Simple shapes stand in until the models arrive (and stay if a file fails to load).
const plainMat = (c) => new THREE.MeshLambertMaterial({ color: c });
// Things drawn in code (not from the Nature Kit): the house, the basket by its door, the door spot.
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function buildHouse() {
  const H = VIS.house, g = new THREE.Group();
  const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  box(H.w, H.h, H.d, H.wall, 0, H.h / 2, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, H.roofH, 4), mat(H.roof));
  roof.rotation.y = Math.PI / 4; roof.scale.set((H.w + 0.7) / Math.SQRT2, 1, (H.d + 0.7) / Math.SQRT2); roof.position.y = H.h + H.roofH / 2 - 0.02;
  g.add(roof);
  box(0.6, 1.3, 0.6, H.chimney, 1.3, H.h + 1.2, -0.5);
  box(1.05, 1.85, 0.14, H.door, 0, 0.93, H.d / 2 + 0.05);                 // the door
  box(1.25, 2.05, 0.1, H.trim, 0, 1.03, H.d / 2 + 0.02);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xffd400)); knob.position.set(0.32, 0.9, H.d / 2 + 0.16); g.add(knob);
  for (const x of [-1.75, 1.75]) { box(0.95, 0.95, 0.1, H.trim, x, 1.55, H.d / 2 + 0.02); box(0.78, 0.78, 0.12, H.glass, x, 1.55, H.d / 2 + 0.04); }
  box(1.9, 0.12, 0.9, 0xbdb6a8, 0, 0.06, H.d / 2 + 0.5);                   // the doorstep
  return cartoon(g);
}
function buildBasket() {
  const B = VIS.basket, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.45, 0.62, 14), mat(B.wicker)); body.position.y = 0.31; g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 18), mat(B.rim)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.62; g.add(rim);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 6, 16, Math.PI), mat(B.rim)); handle.position.y = 0.62; g.add(handle);
  return cartoon(g);
}
// Today's jobs' sign by the house door (phase 7): a post and a board with three coloured pictures and a tick. The action opens
// the board on screen (todayui.js); the sign itself never changes.
function buildJobSign() {
  const S = VIS.jobSign, g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.5, 8), mat(S.post)); post.position.y = 0.75; g.add(post);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 0.12), mat(S.frame)); frame.position.set(0, 1.75, 0); g.add(frame);
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.14), mat(S.board)); board.position.set(0, 1.75, 0.01); g.add(board);
  S.pics.forEach((c, i) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.06), mat(c)); p.position.set(-0.45 + i * 0.45, 1.75, 0.1); g.add(p); });
  for (const [w, x, y, a] of [[0.16, -0.36, 1.66, -0.8], [0.3, -0.23, 1.7, 0.85]]) {                // a tick on the first picture
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.04), mat(S.tick)); t.position.set(x, y, 0.15); t.rotation.z = a; g.add(t);
  }
  return cartoon(g);
}
// ------------------------------------------------------------------- crops --
// Every crop at every stage, drawn in code: bright primitives, toon-shaded, one template per kind and
// stage (clones share it). Stage 0 = a seed mound, 1 = a sprout (two leaves), 2 = a bud (a leafy plant
// with a hint of the crop), 3 = grown. Built at the square's soil top, centred on the square.
const cropTemplates = {};
function cropTemplate(kind, stage) {
  const key = kind + stage;
  if (cropTemplates[key]) return cropTemplates[key];
  const C = VIS.crops.colours[kind], g = new THREE.Group();
  const add = (geo, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => add(new THREE.SphereGeometry(r, 12, 8), c, x, y, z, sx, sy, sz);
  const stem = (h, r, c, x = 0, z = 0, y0 = 0) => add(new THREE.CylinderGeometry(r * 0.75, r, h, 7), c, x, y0 + h / 2, z);
  // a leaf: a flat ellipsoid reaching out from (x, y, z) along `yaw`, lifted by `lift` radians
  const leaf = (len, c, x, y, z, yaw, lift, wid = 0.5) => {
    const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = yaw;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(c));
    m.scale.set(len / 2, 0.08, len * wid / 2); m.position.set(Math.cos(lift) * len / 2, Math.sin(lift) * len / 2, 0); m.rotation.z = lift;
    p.add(m); g.add(p); return p;
  };
  const ring = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * Math.PI * 2 + 0.4, i); };
  const mound = (r) => ball(r, VIS.crops.mound, 0, 0, 0, 1, 0.42, 1);
  if (stage === 0) {
    mound(0.42);
    ball(0.1, C.seed, -0.1, 0.16, 0.05, 1, 0.8, 1.3); ball(0.1, C.seed, 0.12, 0.15, -0.06, 1, 0.8, 1.3);
  } else if (stage === 1) {
    mound(0.3);
    stem(0.3, 0.05, C.stem || C.leaf);
    leaf(0.5, C.leaf, 0, 0.3, 0, 0, 0.55, 0.55); leaf(0.5, C.leaf, 0, 0.3, 0, Math.PI, 0.55, 0.55);
  } else if (kind === 'carrot') {
    mound(0.3);
    if (stage === 2) { ring(5, (a) => leaf(0.7, C.leaf, 0, 0.12, 0, a, 1.0, 0.22)); ball(0.14, C.body, 0, 0.04, 0, 1, 0.7, 1); }
    else {
      ring(7, (a, i) => leaf(0.95, i % 2 ? C.leaf : VIS.crops.colours.lettuce.leaf, 0, 0.22, 0, a, 1.05, 0.2));
      ball(0.3, C.body, 0, 0.06, 0, 1, 0.6, 1); ball(0.17, C.dark, 0, 0.16, 0, 1, 0.5, 1);   // the orange shoulder showing
    }
  } else if (kind === 'pumpkin') {
    mound(0.3);
    ring(3, (a) => leaf(stage === 2 ? 0.7 : 0.85, C.leaf, 0, 0.14, 0, a + 0.5, 0.3, 0.8));
    if (stage === 2) ball(0.17, C.stem, 0.1, 0.18, 0.05);
    else {
      ball(0.5, C.body, 0, 0.36, 0, 1, 0.78, 1);
      ring(7, (a) => ball(1, C.dark, Math.cos(a) * 0.5, 0.36, Math.sin(a) * 0.5, 0.1, 0.36, 0.1));
      stem(0.22, 0.07, C.stem, 0, 0, 0.66);
    }
  } else if (kind === 'tomato') {
    mound(0.3);
    if (stage === 2) {
      stem(0.7, 0.05, C.stem);
      ring(4, (a) => leaf(0.5, C.leaf, 0, 0.35, 0, a, 0.7, 0.5));
      ball(0.12, C.young, 0.16, 0.45, 0.05); ball(0.12, C.young, -0.14, 0.32, -0.08);
    } else {
      stem(1.05, 0.06, C.stem);
      ring(6, (a, i) => leaf(0.6, C.leaf, 0, 0.35 + (i % 3) * 0.28, 0, a, 0.65, 0.5));
      ring(5, (a, i) => { const r = 0.3 + (i % 2) * 0.05, y = 0.5 + i * 0.14; ball(0.17, C.body, Math.cos(a) * r, y, Math.sin(a) * r); ball(0.06, C.leaf, Math.cos(a) * r, y + 0.16, Math.sin(a) * r, 1.4, 0.5, 1.4); });
    }
  } else if (kind === 'lettuce') {
    mound(0.3);
    if (stage === 2) { ring(5, (a) => leaf(0.5, C.leaf, 0, 0.1, 0, a, 0.85, 0.7)); ball(0.17, C.light, 0, 0.2, 0, 1, 0.9, 1); }
    else {
      ring(7, (a, i) => leaf(0.72, i % 2 ? C.leaf : C.body, 0, 0.1, 0, a, 0.7, 0.85));
      ball(0.42, C.body, 0, 0.4, 0, 1, 0.82, 1); ball(0.28, C.light, 0, 0.58, 0, 1, 0.75, 1);
    }
  } else if (kind === 'sunflower') {
    mound(0.3);
    if (stage === 2) {
      stem(0.9, 0.06, C.stem); leaf(0.55, C.leaf, 0, 0.4, 0, 0.3, 0.5, 0.55); leaf(0.55, C.leaf, 0, 0.55, 0, Math.PI + 0.3, 0.5, 0.55);
      ball(0.2, C.leaf, 0, 1.0, 0.04, 1, 0.9, 1);
    } else {
      stem(1.7, 0.075, C.stem); leaf(0.7, C.leaf, 0, 0.5, 0, 0.3, 0.45, 0.6); leaf(0.7, C.leaf, 0, 0.85, 0, Math.PI + 0.3, 0.45, 0.6);
      const head = new THREE.Group(); head.position.set(0, 1.78, 0.12); head.rotation.x = Math.PI / 2 - 0.3; g.add(head);
      const hm = (geo, c, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry; head.add(m); return m; };
      hm(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 16), C.disc, 0, 0, 0);
      hm(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 14), C.centre, 0, 0.02, 0);
      ring(12, (a) => hm(new THREE.SphereGeometry(1, 8, 6), C.petal, Math.cos(a) * 0.52, -0.02, Math.sin(a) * 0.52, 0.22, 0.05, 0.11, -a));
    }
  } else if (kind === 'tulip') {
    mound(0.26);
    if (stage === 2) {
      stem(0.55, 0.045, C.leaf); leaf(0.7, C.leaf, 0, 0.1, 0, 0.5, 0.85, 0.3); leaf(0.7, C.leaf, 0, 0.1, 0, Math.PI + 0.5, 0.85, 0.3);
      ball(0.13, C.body, 0, 0.7, 0, 1, 1.4, 1);
    } else {
      stem(0.8, 0.05, C.leaf); leaf(0.85, C.leaf, 0, 0.1, 0, 0.5, 0.9, 0.3); leaf(0.85, C.leaf, 0, 0.1, 0, Math.PI + 0.5, 0.9, 0.3);
      ring(3, (a) => ball(1, C.body, Math.cos(a) * 0.1, 1.02, Math.sin(a) * 0.1, 0.15, 0.28, 0.13));
      ball(0.12, C.inner, 0, 1.0, 0, 1, 1.2, 1);
    }
  }
  g.traverse((o) => { if (o.isMesh) o.userData.shared = true; });
  cropTemplates[key] = cartoon(g, { rim: true });
  return cropTemplates[key];
}
// A harvested crop as an item: the grown plant, smaller (heaped in the basket).
const cropItem = (kind) => cropTemplate(kind, VIS.crops.maxStage).clone();
// One droplet over a dry planted square.
let dropletTemplate = null;
function dropletMesh() {
  if (!dropletTemplate) {
    const g = new THREE.Group(), col = VIS.crops.droplet;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat(col.body)); body.position.y = 0.3;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.265, 0.55, 14), mat(col.body)); tip.position.y = 0.76;
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); shine.position.set(-0.12, 0.38, 0.24);
    g.add(body, tip, shine);
    g.traverse((o) => { if (o.isMesh) o.userData.shared = true; });
    dropletTemplate = cartoon(g, { rim: true });
  }
  return dropletTemplate.clone();
}
// The sparkle on a grown crop: three little stars circling it (unlit, so they glow).
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0 }), sparkGeo = new THREE.OctahedronGeometry(0.11);
function sparkleGroup(n = VIS.crops.sparkle.count) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, sparkMat); m.userData.noOutline = true; g.add(m); }
  return g;
}

// ------------------------------------------------------------------ garden --
// What every soil square shows: its crop at its stage, a droplet while it is dry and planted, a sparkle
// once it is grown, and darker soil when it has been watered. Reads state.garden; never changes it.
const SOIL_TOP = VIS.garden.frame.h * 0.2 + VIS.garden.soil.h;
const cropTop = (kind, stage) => SOIL_TOP + VIS.crops.tops[kind][stage];
const DRY_SOIL = new THREE.Color(VIS.garden.soil.dry), WET_SOIL = new THREE.Color(VIS.garden.soil.wet);
const paintSoil = (q) => q.soil.material.color.copy(DRY_SOIL).lerp(WET_SOIL, q.wet);
function syncGarden(initial = false) {
  for (const q of props) {
    if (q.p.kind !== 'soil') continue;
    const s = state.garden[q.p.id] || 'empty', key = s === 'empty' ? '' : s.crop + s.stage;
    if (key !== q.cropKey) {
      if (q.crop) { q.pivot.remove(q.crop); q.crop = null; }
      q.cropKey = key;
      if (s !== 'empty') {
        q.crop = cropTemplate(s.crop, s.stage).clone();
        q.crop.position.y = SOIL_TOP;
        if (s.crop !== 'sunflower') q.crop.rotation.y = q.i * 1.3;     // the sunflower always faces the viewer; the rest differ a little
        q.pivot.add(q.crop);
        q.cropT = initial ? 1 : 0;
      }
      q.cropTop = s === 'empty' ? null : cropTop(s.crop, s.stage);
    }
    q.wetTo = s !== 'empty' && s.watered ? 1 : 0;
    if (initial || q.wet === undefined) { q.wet = q.wetTo; q.wetHold = 0; paintSoil(q); }
    const thirsty = s !== 'empty' && !s.watered && !isGrown(s), grown = isGrown(s);
    if (thirsty && !q.drop) { q.drop = dropletMesh(); q.drop.scale.setScalar(VIS.crops.drop.scale); q.pivot.add(q.drop); }
    if (q.drop) q.drop.visible = thirsty;
    if (grown && !q.spark) { q.spark = sparkleGroup(); q.pivot.add(q.spark); }
    if (q.spark) q.spark.visible = grown;
  }
}
function animateGarden(dtMs, t) {
  const D = VIS.crops.drop, K = VIS.crops.sparkle;
  for (const q of props) {
    if (q.p.kind !== 'soil') continue;
    if (q.nudge > 0) { q.nudge -= dtMs; if (q.crop) q.crop.rotation.z = q.nudge > 0 ? Math.sin(q.nudge * 0.05) * 0.18 * (q.nudge / VIS.harvest.nudgeMs) : 0; }   // a crop that would not come out wiggles
    if (q.wetHold > 0) q.wetHold -= dtMs;
    else if (q.wet !== q.wetTo) { q.wet += (q.wetTo - q.wet) * Math.min(1, dtMs / 1000 * VIS.water.soilSpeed); if (Math.abs(q.wet - q.wetTo) < 0.01) q.wet = q.wetTo; paintSoil(q); }
    if (q.crop && q.cropT < 1) { q.cropT = Math.min(1, q.cropT + dtMs / VIS.crops.popMs); q.crop.scale.setScalar(Math.max(0.001, popEase(q.cropT))); }
    if (q.drop && q.drop.visible) {
      q.drop.position.y = (q.cropTop || SOIL_TOP) + D.lift + Math.abs(Math.sin(t * D.speed + q.i)) * D.bob;
      q.drop.rotation.y = Math.sin(t * 1.7 + q.i) * 0.5;
    }
    if (q.spark && q.spark.visible) {
      const h = q.cropTop || SOIL_TOP;
      q.spark.children.forEach((m, i) => {
        const a = t * K.speed + (i / q.spark.children.length) * Math.PI * 2 + q.i;
        m.position.set(Math.cos(a) * K.radius, h * K.height + Math.sin(t * 2.3 + i * 2 + q.i) * K.bob, Math.sin(a) * K.radius);
        m.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 3.1 + i * 1.9 + q.i)));
        m.rotation.y = t * 2 + i;
      });
    }
  }
}

// A garden bed: a raised wooden frame round dark soil. Only drawn; the squares inside are props of their own.
// The nine boxes are merged into one vertex-coloured mesh: one draw call (plus its outline and shadow)
// instead of nine of each, which kept the 1440x900 frame rate check under its floor.
function buildBed(p) {
  const F = VIS.garden.frame, parts = [];
  const box = (w, h, d, c, x, y, z) => {
    const geo = new THREE.BoxGeometry(w, h, d).translate(x, y, z), col = new THREE.Color(c), n = geo.attributes.position.count;
    geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [col.r, col.g, col.b]).flat(), 3));
    parts.push(geo);
  };
  box(p.w, F.h * 0.4, p.d, F.base, 0, F.h * 0.2, 0);
  const ow = p.w + F.thick * 2, od = p.d + F.thick * 2;
  box(ow, F.h, F.thick, F.wood, 0, F.h / 2, -(p.d + F.thick) / 2);
  box(ow, F.h, F.thick, F.wood, 0, F.h / 2, (p.d + F.thick) / 2);
  box(F.thick, F.h, p.d, F.wood, -(p.w + F.thick) / 2, F.h / 2, 0);
  box(F.thick, F.h, p.d, F.wood, (p.w + F.thick) / 2, F.h / 2, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(F.thick * 1.25, F.h * 1.3, F.thick * 1.25, F.post, sx * (ow - F.thick * 1.25) / 2, F.h * 0.65, sz * (od - F.thick * 1.25) / 2);
  const merged = mergeGeometries(parts);
  parts.forEach((geo) => geo.dispose());
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })));
  return cartoon(g);
}
// One soil square: a dark block that gets darker when watered (its own material, so one square never colours another).
function buildSoil() {
  const S = VIS.garden.soil, g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(S.size, S.h, S.size), mat(S.dry));
  m.position.y = S.h / 2 + VIS.garden.frame.h * 0.2; g.add(m);
  g.userData.soil = m;
  return cartoon(g);
}
const CODE_KINDS = {
  house: buildHouse, basket: buildBasket, jobSign: buildJobSign, door: () => new THREE.Group(), bed: buildBed, soil: buildSoil, dock: buildDock,
  stable: buildStable, paddock: buildPaddock, fence: buildFence, fencePost: () => new THREE.Group(), trough: buildTrough, hayStore: buildHayStore,
  washTub: buildWashTub, muckPile: buildMuckPile, barrow: buildBarrow, strawBed: buildStrawBed, saddleStand: buildSaddleStand, trail: buildTrail, trailLog: buildTrailLog, oldLog: buildOldLog, stallBoard: buildStallBoard, bunting: () => new THREE.Group(),   // Stable Isle (stableprops.js); a fence post is only a solid, the fence draws them all
  chest: buildChest,                                                 // the furniture chest in the house (decorprops.js, phase 5)
  bookStand: buildBookStand,                                         // the picture book on its stand in the house (bookgame.js, phase 8)
  hut: buildHut, resident: buildPorch, pond: buildPond, cafe: buildCafe, cafeDoor: () => new THREE.Group(), swapStall: buildSwapStall,   // Critter Village (villageprops.js): a resident's critter is built into its group by villagegame.js once it has moved in
  plaza: buildPlaza, pairsTable: buildPairsTable, sortStand: buildSortStand, pebblePath: buildPebblePath, pier: buildPier,   // Games Isle (gamesprops.js, phase 6)
  whale: buildWhale, whaleBlock: () => new THREE.Group(), whaleDoor: () => new THREE.Group(), whalePump: buildPump, whaleCrate: buildCrate, whaleBox: buildBallBox,   // its indoor playground (whaleprops.js)
  pressHouse: buildPressHouse, pressDoor: () => new THREE.Group(),   // Stable Isle's press house (pressprops.js)
  queenBed: buildQueenBed,                                           // the Queen's gift on the reef's island (reefprops.js)
  arcade: buildArcade,                                               // and its arcade machine (arcadeprops.js)
};
function placeholder(p) {
  const g = new THREE.Group();
  if (p.kind.startsWith('tree')) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2, 6), plainMat(0x8a5a32)); trunk.position.y = 1;
    const top = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), plainMat(0x3fae4a)); top.position.y = 2.8;
    g.add(trunk, top);
  } else if (p.kind.startsWith('rock')) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r || 0.8), plainMat(0x9aa0a8)); r.position.y = (p.r || 0.8) * 0.6; g.add(r);
  } else if (p.kind.startsWith('bush')) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(p.r || 0.8, 10, 8), plainMat(0x2f9e44)); b.position.y = (p.r || 0.8) * 0.7; g.add(b);
  }
  return cartoon(g);
}
// Free what the props of the island in view own: the shapes drawn in code (house, basket, stand-ins),
// with their outline hulls. Pack models are shared through the asset cache and stay.
function clearProps() {
  if (!isl) return;
  for (const q of props) if (q.owned) disposeOwned(q.owned);
  isl.stand.clear();
  props = [];
}
// Each prop: a pivot on the ground (tilts for wobble and sway, scales for the pop) holding the model.
let props = [];
function placeProps(models, pop) {
  clearProps();
  props = isl.layout.map((p, i) => {
    const moulded = isl.look && isl.look.kinds[p.kind], model = !moulded && models && models[p.kind], built = moulded || CODE_KINDS[p.kind];
    const made = built || (isl.data.indoor && floor().codeKinds[p.kind]);   // the house's furniture is housegame.js's (upstairs: upstairsgame.js)
    const m = made ? made(p) : model ? model.clone() : placeholder(p);
    const ks = Object.entries(VIS.kindScale).find(([k]) => p.kind.startsWith(k));
    if (model) m.scale.setScalar((p.s || 1) * (ks ? ks[1] : 1));
    m.rotation.y = p.a || 0;
    m.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.castShadow = true; o.receiveShadow = true; } });
    const pivot = new THREE.Group();
    pivot.position.set(p.x, groundY(p.x, p.z), p.z);
    pivot.add(m);
    isl.stand.add(pivot);
    const box = new THREE.Box3().setFromObject(pivot);
    const top = p.top || (box.isEmpty() ? 1 : box.max.y - pivot.position.y);  // height of the prop, for the target arrow (a prop may name its own: a dock's mast is not where the arrow goes)
    const dist = Math.hypot(p.x - walker.x, p.z - walker.z);
    return {
      p, pivot, i, top, owned: made || !model ? m : null,
      popMs: pop ? -dist * VIS.pop.stagger : VIS.pop.ms,  // negative = still waiting its turn
      wob: 0, wobV: 0, wx: 0, wz: 0, touching: false,
      wobbly: p.solid && (p.kind.startsWith('tree') || p.kind.startsWith('bush') || p.kind === 'basket'),
      sways: p.kind.startsWith('flower') || p.kind === 'grass' || p.kind === 'mushroom',
    };
  });
  for (const q of props) if (q.p.act === 'basket') q.fill = new THREE.Group(), q.pivot.add(q.fill);
  for (const q of props) if (q.p.kind === 'soil') q.soil = q.owned.userData.soil;
  if (readsWords()) for (const q of props) if (q.p.kind === 'dock') addSignWord(q.owned, label('dock.' + q.p.to));   // a reader's word plank under each dock sign (phase 7, slice 3)
  for (const q of props) if (q.p.kind === 'trough') setTroughLevel(q.owned, careDone(state, 'water') ? 1 : 0);   // full once it has been filled today
  renderBasket();
  for (const q of props) if (q.p.fruit) hangFruit(q);   // measured at full size, before the pop scales the props down
  syncTrees();
  syncGarden(true);
  if (pop) for (const q of props) q.pivot.scale.setScalar(0.001);
  // also = more places a tap counts as a tap on the thing (a dock: its boat and its walkway)
  isl.things = props.filter((q) => q.p.act).map((q) => ({ id: q.p.id, act: q.p.act, x: q.p.ax ?? q.p.x, z: q.p.az ?? q.p.z, r: q.p.r, solid: q.p.solid, q, also: q.p.kind === 'dock' ? dockPoints(q.p) : [] }));
  if (horse) isl.things.push(horse.thing);
  if (isl.data.indoor) floor().placed();                 // the room shows what the save says (bed, lamp, toys, meal, dishes)
  if (typeof paws !== 'undefined') paws.placed();      // paw prints on this floor, the broom in the paw or on its hook (the first load runs before paws exists)
  if (typeof stall !== 'undefined') stall.placed();    // the muck-out: the piles still to shovel, the barrow's load (phase 4)
  if (typeof board !== 'undefined') board.placed();    // the stall board's rosettes, the yard's bunting (phase 4)
  if (typeof village !== 'undefined') village.placed(); // Critter Village: the residents at their huts, their request bubbles (phase 5)
  if (typeof visit !== 'undefined') visit.placed();     // a friend who sailed home with the cat: at its heels, or up to something in the house
  if (typeof swap !== 'undefined') swap.placed();       // Critter Village's swap stall: the buddy cat behind the counter (phase 5)
  if (typeof decor !== 'undefined') decor.placed();     // the furniture standing on the house's floor squares (phase 5, slice 4)
  if (typeof games !== 'undefined') games.placed();     // Games Isle: no board open on arrival (phase 6)
  if (typeof openings !== 'undefined') openings.placed();   // the boats' sails: up at the places open to this child
  if (typeof presents !== 'undefined') presents.placed();   // today's presents: the box by the door, the gifts, the swing and slide; the pointer's trail (phase 7)
  if (typeof press !== 'undefined') press.dressIsland();    // the child's own paper on the boats' sails and the stable's walls
  if (typeof reef !== 'undefined') reef.placed();           // the coral picked last, at the prow of every boat until the next crossing
  if (typeof reefIsle !== 'undefined') reefIsle.placed();   // the reef's island: its corals where the child planted them, those on the beach
  if (typeof whale !== 'undefined') whale.arrive();         // a pail, an apple or a ball for the whale: in the paw on Games Isle, left behind anywhere else
  if (typeof story !== 'undefined' && story) story.placed();   // the story: the letterbox, the Queen, the hats she gave; last, for the dish in the paw
  if (typeof arcade !== 'undefined') arcade.placed();       // the arcade machine: a jump through its screen stops here
  if (typeof bugs !== 'undefined') bugs.placed();           // the picture book's bugs on their perches (phase 8), on the props just built
}
let models = null;

// ------------------------------------------------------------------- horse ---
// One horse per child lives in the paddock of Stable Isle (islands/stable.js `paddock`). Its wander is
// horsesim.js, its look horse.js. It is a solid the cat walks round (a live entry in the walker's layout) and
// a thing for the action button (isl.things); both move with it. The save keeps its coat, not where it stands.
let horse = null;             // { sim, solid, thing, mesh, coat, moveBlend, nuzzleMs, eat, drink, brushing, patches } while the island in view has a paddock
soundFrom.horse = () => (horse ? { x: horse.sim.x, z: horse.sim.z } : null);   // its whinny, munch and hooves come from where it stands
function placeHorse() {
  const s = horse.sim;
  horse.mesh.position.set(s.x, groundY(s.x, s.z), s.z);
  horse.mesh.rotation.y = s.heading;
}
// Dress the horse in a coat (the picker tries each on it as the choice moves along the row).
function setHorseCoat(coat) {
  if (!horse || horse.coat === coat) return;
  if (horse.mesh) { isl.group.remove(horse.mesh); disposeOwned(horse.mesh); }
  horse.coat = coat; horse.patches = null; horse.soap = null;            // the dusty and soapy patches sat on the old mesh
  horse.mesh = cartoon(buildHorseRound(coat), { rim: true });
  horse.mesh.rotation.order = 'YXZ';                                      // a nose up or down on a jump is about its own side-to-side axis
  horse.thing.q.top = new THREE.Box3().setFromObject(horse.mesh).max.y;   // measured standing at the origin
  isl.group.add(horse.mesh);
  press.dressHorse(horse.mesh);                                           // a blanket of the child's own paper
  presents.dressHorse(horse.mesh);                                        // a bow from a present (phase 7)
  const worn = horse.saddleId; horse.saddleId = null; horse.saddle = null;
  setHorseSaddle(worn);                                                   // the saddle sat on the old mesh: put it on the new one
  placeHorse();
}
// Put a saddle on the horse (phase 4): a SADDLES id, or null for none. The saddle picker tries each colour on it.
function setHorseSaddle(id) {
  if (!horse || horse.saddleId === id) return;
  if (horse.saddle) { horse.saddle.parent.remove(horse.saddle); disposeOwned(horse.saddle); horse.saddle = null; }
  horse.saddleId = id;
  if (id) horse.saddle = saddleUp(horse.mesh, id);
}
function saddleUp(mesh, id) { const { body } = mesh.userData, s = cartoon(seatSaddle(buildSaddle(id), body)); body.add(s); return s; }
// The saddle stand shows its saddle until the cat takes it or the horse wears one of its own.
function syncStand() {
  for (const q of props) if (q.p.kind === 'saddleStand' && q.owned.userData.saddle) q.owned.userData.saddle.visible = !state.horse.saddle && holding !== 'saddle';
}
function addHorse() {
  horse = null;
  if (!isl.data.paddock) return;
  const sim = new Horse({ paddock: isl.data.paddock, tuning: isl.T });
  const solid = { id: 'horse', kind: 'horse', x: sim.x, z: sim.z, r: isl.T.HORSE.R, solid: true };
  horse = { sim, solid, mesh: null, coat: null, moveBlend: 0, nuzzleMs: 0, eat: 0, drink: 0, brushing: null, patches: null, washing: null, soap: null, saddle: null, saddleId: null, thing: { id: 'horse', act: 'horse', x: sim.x, z: sim.z, r: isl.T.HORSE.R, solid: true, live: true, also: [], q: { p: solid, top: 3 } } };
  setHorseCoat(state.horse.coat || COATS[0]);
  setHorseSaddle(state.horse.saddle);
}
function removeHorse() {
  if (!horse) return;
  isl.group.remove(horse.mesh); disposeOwned(horse.mesh);
  horse = null;
}
function animateHorse(dt, dtMs, t) {
  if (!horse) return;
  const s = horse.sim;
  s.aside = !!state.horse.stall.dirty;                                     // the stall being mucked out: it keeps to the far side of the yard, clear of the piles
  if (brushOn) { s.speed = 0; s.turn(brushHeading, dt); }                 // it stands for the brush, side on so its back shows
  else if (ride.on) ride.drive(dt);                                       // ridden: on the trail, never Horse.step (a dirty stall does not pull it off)
  else if (eating) s.speed = 0;                                           // and while it eats from the paw
  else s.step(dt, { x: walker.x, z: walker.z });
  horse.solid.x = horse.thing.x = s.x; horse.solid.z = horse.thing.z = s.z;
  horse.moveBlend += ((s.speed > 0 ? 1 : 0) - horse.moveBlend) * Math.min(1, dt * HORSE_VIS.blend);
  horse.drink += ((s.drinking ? 1 : 0) - horse.drink) * Math.min(1, dt * HORSE_VIS.blend);
  if (horse.nuzzleMs > 0) horse.nuzzleMs -= dtMs;
  const k = Math.max(0, horse.nuzzleMs) / HORSE_VIS.nuzzleMs;             // 1 down to 0 over a nuzzle
  if (horse.saddle) horse.saddle.visible = !brushOn;                      // the saddle comes off to be brushed or washed (it would cover the patches)
  syncStand();
  placeHorse();
  horse.mesh.position.y += ride.lift(); horse.mesh.rotation.x = ride.pitch();   // a jump, a step over a log, the trot's bounce
  animateHorseRound(horse.mesh, t, s.walked / HORSE_VIS.stride * Math.PI, horse.moveBlend, Math.max(horse.eat, horse.drink * CARE_VIS.drink), Math.sin(k * Math.PI));
}

// ---------------------------------------------------------- island loader ---
let walker = null;
const fruitHere = () => isl.id === 'home';           // the fruit on the ground in the save lies on Home Isle (its trees dropped it)
const needBubble = makeNeedBubble();                 // the hearts the boat still needs (see the boat section)
// A photograph of Home Isle from the air, taken as the cat goes indoors (under the white fade): the jigsaw's picture.
const PHOTO = { px: 600, up: 80, back: 60, margin: 0.92 };
let homePhoto = null;
function photographHome() {
  if (!props.length || crossing.active) return;                                          // nothing stands here yet, or a boat has the screen
  const w = renderer.domElement.width, h = renderer.domElement.height, s = Math.min(w, h), eye = new THREE.PerspectiveCamera(50, w / h, 1, 900);
  eye.position.set(0, PHOTO.up, PHOTO.back); eye.lookAt(0, 0, 0);
  eye.fov = THREE.MathUtils.radToDeg(2 * Math.atan(isl.T.ISLAND_R * PHOTO.margin / Math.hypot(PHOTO.up, PHOTO.back) * h / s)); eye.updateProjectionMatrix();
  const hidden = [marker, cat, ring].filter((o) => o.visible), { near, far } = scene.fog;
  for (const o of hidden) o.visible = false;
  scene.fog.near = 2000; scene.fog.far = 3000;                                           // the air is clear up here
  renderer.setRenderTarget(null); renderer.render(scene, eye);
  homePhoto = homePhoto || Object.assign(document.createElement('canvas'), { width: PHOTO.px, height: PHOTO.px });
  homePhoto.getContext('2d').drawImage(renderer.domElement, (w - s) / 2, (h - s) / 2, s, s, 0, 0, PHOTO.px, PHOTO.px);
  scene.fog.near = near; scene.fog.far = far;
  for (const o of hidden) o.visible = true;
}
function unloadIsland() {
  if (!isl) return;
  groundFruit.clear();
  picked.length = 0; burst = null; water = null;
  needBubble.hide();
  if (isl.data.indoor) floor().unload();
  resetCare();
  removeHorse();
  if (story) story.unload();
  village.unload(); visit.unload();
  swap.unload();
  decor.unload();
  games.unload();
  presents.unload(); reef.unload(); reefIsle.unload();
  bugs.unload();
  clearProps();
  scene.remove(isl.group);
  disposeOwned(isl.terrain);
  if (isl.isle) isl.isle.free(isl.planting);
  isl = null;
}
// What the cat walks round: the island's props, plus the horse wherever it has got to, upstairs the gates of the rooms
// still locked, and the village's residents (rebuilt when one moves in mid-visit: village resolid).
function walkLayout() {
  const extra = [...(horse ? [horse.solid] : []), ...(isl.data.indoor && floor().solids ? floor().solids() : []), ...village.solids(), ...decor.solids(), ...presents.solids(), ...visit.solids(), ...reefIsle.solids(), ...(story ? story.solids() : [])];
  return extra.length ? [...isl.layout, ...extra] : isl.layout;
}
// Build island `id` and put the cat on it (at `at`, else the island's start). Replaces the island in view.
const NEEDS = { reef: () => canSail(state, 'reef', TUNING, openEvery), queen: () => state.story.done.includes('queen') };   // a prop's `needs`: it is on the island only when this says so
const stands = (p) => !p.needs || NEEDS[p.needs]();
function loadIsland(id, at = null) {
  const data = ISLANDS[id];
  if (!data) throw new Error('unknown island ' + id);
  unloadIsland();
  const T = tuningFor(data), layout = data.layout.filter(stands);
  isl = { id, data, T, layout, group: new THREE.Group(), stand: new THREE.Group(), ground: new THREE.Group(), terrain: null, foam: null, dock: layout.find((p) => p.kind === 'dock') || null, docks: layout.filter((p) => p.kind === 'dock') };
  isl.look = look3 ? look3.enter(id, { scene, sun, hemi: hemiLight }) : null;
  isl.isle = isl.look ? look3.makeIsle(id, { data, edge, beach: T.BEACH }) : null;
  const t = buildTerrain();
  isl.terrain = t.group; isl.foam = t.foam;
  isl.group.add(isl.terrain, isl.stand, isl.ground);
  isl.planting = isl.isle ? isl.isle.planting(isl.group) : null;
  scene.add(isl.group);
  addHorse();
  village.arrive();                                   // Critter Village: the first resident moves in on the first visit; each gets its next request
  reefIsle.arrive();                                  // the reef's island: the corals that came with the boat are on its beach
  const walk = walkLayout();
  walker = new Walker({ layout: walk, tuning: T });
  groundFruit.clear();
  if (fruitHere()) for (const item of state.ground) addGroundFruit(item);
  if (at) { const p = settle(at.x, at.z, walk, T); walker.x = p.x; walker.z = p.z; }
  placeProps(models, !!models);
  wearDish();                                         // the pattern of what the cat ate today, over this island's own coat
  checkToday();                                       // today's jobs: each island load checks the board (a job that died elsewhere is swapped)
  if (findFriends(state, id).length) { persist(); bookFound('friends'); }   // the picture book's Friends page: the horse once met, each critter in the village (phase 8)
  return isl;
}

// --------------------------------------------------------------------- cat --
const pad = new Input({ home: $('home') });
const ltw = mountWorld({ game: 'village', pad, onMute: (m) => setMuted(m) });
prepareSound();                                       // the island's sound bank starts loading now; it plays from the first tap
// Words for readers (phase 7, slice 3): a year 1-2 child gets a short label under the pictures in four places (the job board,
// a critter's request, the need bubble, the plank under each dock sign); a younger child, or none, gets no label element.
const readsWords = () => reads(ltw.child && ltw.child.level);
const wordFor = (key, args) => (readsWords() ? label(key, args) : null);
const SLOTS = Math.max(slotsFor(ltw.child && ltw.child.level), state.pocket.length);   // pocket slots by the child's level (6 younger, 12 older); a saved pocket is never cut

const cat = new THREE.Group();
const catBody = cartoon(buildCatRound(THREE, catFor(ltw.child)), { rim: true });
catBody.scale.multiplyScalar(VIS.catScale);
cat.add(catBody);
scene.add(cat);
const catBase = catBody.scale.x;

const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
ring.rotation.x = -Math.PI / 2;
scene.add(ring);
let ringMs = 0;

// The target marker: a bouncing arrow over the thing the action button would work on, and a ring round its foot.
const marker = new THREE.Group();
const markerRing = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 36), new THREE.MeshBasicMaterial({ color: VIS.marker.ringColour, transparent: true, opacity: 0.9, depthWrite: false }));
markerRing.rotation.x = -Math.PI / 2; markerRing.position.y = 0.08;
const markerArrow = new THREE.Group();
{
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 4), new THREE.MeshBasicMaterial({ color: VIS.marker.colour }));
  cone.rotation.x = Math.PI;                         // point down
  markerArrow.add(cartoon(cone));
}
marker.add(markerRing, markerArrow);
marker.visible = false;
scene.add(marker);

// The house's chores and bedtime (housegame.js), and upstairs (upstairsgame.js): handed what they need from here, read lazily.
const floorCtx = {
  scene, sfx, voice, rng, sparkleGroup, icons: ITEM_ICONS, gap: VIS.crops.pickerGap, onInput: unlock,
  get state() { return state; }, get isl() { return isl; }, get props() { return props; }, get catHead() { return catBody.userData.head; }, get catBody() { return catBody; }, moving: () => moveBlend > 0.3, get homePhoto() { return homePhoto; },
  lights: { hemi: hemiLight, sun, hemiDay: VIS.hemi, sunDay: VIS.sun, night: look3 ? (dark) => look3.night(dark, { scene, sun, hemi: hemiLight }) : null },   // a look has a night of its own
  anchor: () => handBtn, toScreen: (x, y, z) => toScreen(x, y, z), flyHearts: (n, x, y) => flyHearts(n, x, y),
  setPaw: (m, s) => setPaw(m, s), faceThing: (t) => faceThing(t), persist: () => persist(), renderPocket: () => renderPocket(),
  levelDone: (o) => ltw.levelDone(o), level: () => ltw.child && ltw.child.level, sleep: () => startSleep(), pushAct: () => actions.push('act'),
  halt: () => { keys.clear(); pending = null; walker.target = null; },
  slideCat: (x, z, k) => { walker.x += (x - walker.x) * k; walker.z += (z - walker.z) * k; }, shakeHead: () => { headShakeMs = VIS.fullPocket.shakeMs; },
  itemMesh: (k) => (FRUITS.includes(k) ? { mesh: fruitMesh(k), size: 0.8 } : { mesh: cropItem(k), size: VIS.crops.itemScale }),
  get cat() { return cat; }, get walker() { return walker; }, refuseRoom: (t, need) => refuseRoom(t, need), stepAside: (at) => stepAside(at), showOff: () => showOff(),
};
const house = makeHouse(floorCtx);
// Upstairs (phase 3b): the same hooks as the house; `floor()` is whichever indoor floor is loaded.
const upstairs = makeUpstairs(floorCtx);
// The café on Critter Village (cafegame.js): a room of its own with the same hooks.
const cafe = makeCafe(Object.assign(Object.create(floorCtx), { icons: ITEM_ICONS, showWear: () => wearDish(), fading: () => fade.active }));
// The wooden whale on Games Isle (whalegame.js): a room with the same hooks, and what the cat carries into it from outside.
const whale = makeWhale(Object.assign(Object.create(floorCtx), { settle: (x, z) => settle(x, z, walker.layout, isl.T), groundY: (x, z) => groundY(x, z), playing: () => handMode() || crossing.active }));
// The press house on Stable Isle (pressgame.js): a room with the same hooks; what is printed there is worn on every island.
const press = makePress(Object.assign(Object.create(floorCtx), { settle: (x, z) => settle(x, z, walker.layout, isl.T), fading: () => fade.active }));
// The arcade machine on Games Isle (arcadegame.js): through its screen, and every island is drawn in squares till the cat comes back or sleeps.
const arcade = makeArcade({ renderer, sfx, get props() { return props; }, get cat() { return cat; }, get walker() { return walker; }, groundY: (x, z) => groundY(x, z), halt: () => floorCtx.halt(), catId: () => catFor(ltw.child) });
const wearDish = () => showWear(catBody, state, 'cat');
const floor = () => (isl && isl.id === 'upstairs' ? upstairs : isl && isl.id === 'cafe' ? cafe : isl && isl.id === 'whale' ? whale : isl && isl.id === 'press' ? press : house);
// Muddy paws and the broom (phase 3b) on either indoor floor; it also drops the broom when the cat goes outside.
// `meant`: the child tapped this very thing, so it is the one even with a paw print beside it.
const paws = makePaws(Object.assign(Object.create(floorCtx), { heldToy: () => house.heldToy, meant: (t) => tapping || pending === t }));
// Mucking out the stable (phase 4): the piles the hay makes, the wheelbarrow, fresh straw (stallgame.js).
const stall = makeStall({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), persist: () => persist(), cared: (k, r, at) => cared(k, r, at),
  toScreen: (x, y, z) => toScreen(x, y, z),
});
// The trail ride (phase 4): mount, the loop round Stable Isle, the rosette (ridegame.js; rules ridesim.js).
const ride = makeRide({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, voice, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), persist: () => persist(), toScreen: (x, y, z) => toScreen(x, y, z), flyHearts: (n, p) => flyHearts(n, p.x, p.y),
  levelDone: (o) => ltw.levelDone(o), level: () => ltw.child && ltw.child.level, horse: () => horse, get cat() { return cat; }, get walker() { return walker; },
  halt: () => { keys.clear(); pending = null; walker.target = null; }, emptyPaw: () => { holding = null; setPaw(null); },
  settle: (x, z) => settle(x, z, walker.layout, isl.T),
});
// The stall board and the yard's bunting (phase 4): the rosettes won, the bunting colours they open (boardgame.js).
const board = makeBoard({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), persist: () => persist(), holding: () => holding,
  anchor: () => handBtn, gap: VIS.crops.pickerGap, unlock: () => unlock(),
  halt: () => { keys.clear(); pending = null; walker.target = null; }, refuse: (t, have, need, icons, kind) => refuseAt(t, have, need, icons, kind),
});
// Critter Village (phase 5): the residents, their picture requests, handing things over (villagegame.js; rules critsim.js).
const village = makeVillage({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, voice, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), persist: () => persist(), renderPocket: () => renderPocket(),
  levelDone: (o) => ltw.levelDone(o), level: () => ltw.child && ltw.child.level, icons: ITEM_ICONS, shakeHead: () => { headShakeMs = VIS.fullPocket.shakeMs; },
  word: (key, args) => wordFor(key, args), reads: () => readsWords(),   // a reader's label (words.js), null for a child who does not read
  catBody: () => catBody, thing: (k) => (FRUITS.includes(k) ? { mesh: fruitMesh(k), size: 0.8 } : { mesh: cropItem(k), size: VIS.crops.itemScale }),   // villagefun.js
  toScreen: (x, y, z) => toScreen(x, y, z),
  flyHearts: (n, x, y) => flyHearts(n, x, y), canvasRect: () => canvasRect(),
  catScreen: () => toScreen(walker.x, groundY(walker.x, walker.z) + catTop * 0.7, walker.z),
  stepAside: (at) => stepAside(at), storyFirst: () => !!(story && story.first()), storyHolds: (t) => story.holds(t),
  resolid: () => { walker.layout = walkLayout(); },     // a critter moved in mid-visit: its porch is a solid from now on
  meet: () => { const m = findFriends(state, isl.id); if (m.length) bookFound('friends'); return m; },   // a hand-over moved a critter in: on the Friends page (phase 8)
});
// A friend sails home with the cat (visitgame.js; rules visitsim.js).
const visit = makeVisit({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, looks: !!look3, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), persist: () => persist(), toScreen: (x, y, z) => toScreen(x, y, z),
  flyHearts: (n, x, y) => flyHearts(n, x, y), levelDone: (o) => ltw.levelDone(o), halt: () => { keys.clear(); pending = null; walker.target = null; },
  get walker() { return walker; }, get cat() { return cat; }, settle: (x, z) => settle(x, z, walker.layout, isl.T), sailing: () => crossing.active,
  dressHorse: (mesh) => { press.dressHorse(mesh); presents.dressHorse(mesh); if (state.horse.saddle) saddleUp(mesh, state.horse.saddle); },   // it comes as it is on Stable Isle
  away: (id) => { if (id === 'horse') { if (horse) horse.mesh.visible = false; } else village.away(id); },   // it is on the boat, not at its door
  resolid: () => { walker.layout = walkLayout(); const p = settle(walker.x, walker.z, walker.layout, isl.T); walker.x = p.x; walker.z = p.z; },
});
// The story (storygame.js; rules storysim.js), null with ?story=0.
const story = storyOn ? makeStory({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, looks: !!look3, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), persist: () => persist(), toScreen: (x, y, z) => toScreen(x, y, z),
  halt: () => { keys.clear(); pending = null; walker.target = null; }, unlock: () => unlock(), anchor: () => handBtn, gap: VIS.crops.pickerGap,
  year: () => ltw.child && ltw.child.level, level: () => readAs, quiet: new URLSearchParams(location.search).has('test'),   // a test makes no voice
  get walker() { return walker; }, get catBody() { return catBody; }, settle: (x, z) => settle(x, z, walker.layout, isl.T), sailing: () => crossing.active,
  setPaw: (m, s) => setPaw(m, s), showOff: () => showOff(), stepAside: (at, turn, behind) => stepAside(at, turn, behind), dressCat: () => presents.dressCat(), critter: (id) => village.mesh(id), cheer: () => village.cheer(),
  resolid: () => { if (!walker) return; walker.layout = walkLayout(); const p = settle(walker.x, walker.z, walker.layout, isl.T); walker.x = p.x; walker.z = p.z; },
}) : null;
// Critter Village's swap stall (phase 5, slice 2): furniture for things, into the bag (swapgame.js; rules critsim.js).
const swap = makeSwap({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, voice, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), persist: () => persist(), renderPocket: () => { renderPocket(); renderBasket(); },
  level: () => ltw.child && ltw.child.level, icons: ITEM_ICONS, furniture: TUNING.VILLAGE.FURNITURE, catScale: VIS.catScale,
  buddyId: () => buddyOf(catFor(ltw.child)), anchor: () => handBtn, gap: VIS.crops.pickerGap, unlock: () => unlock(),
  halt: () => { keys.clear(); pending = null; walker.target = null; },
  catScreen: () => toScreen(walker.x, groundY(walker.x, walker.z) + catTop * 0.7, walker.z),
});
// Decorating the house (phase 5, slice 4): the furniture chests, the floor squares, the pieces standing in the rooms (decorgame.js).
const decor = makeDecor({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, voice, sparkleGroup: (n) => sparkleGroup(n),
  persist: () => persist(), flyHearts: (n, x, y) => flyHearts(n, x, y), levelDone: (o) => ltw.levelDone(o), toScreen: (x, y, z) => toScreen(x, y, z),
  setPaw: (m, s) => setPaw(m, s), faceThing: (t) => faceThing(t), shakeHead: () => { headShakeMs = VIS.fullPocket.shakeMs; },
  anchor: () => handBtn, gap: VIS.crops.pickerGap, unlock: () => unlock(),
  halt: () => { keys.clear(); pending = null; walker.target = null; },
  otherPaw: () => !!house.heldToy,                          // the broom is no bar: it goes back on its hook (paws.putBy)
  get walker() { return walker; }, settle: (x, z) => settle(x, z, walker.layout, isl.T),
  slideCat: (x, z, k) => { walker.x += (x - walker.x) * k; walker.z += (z - walker.z) * k; },
  resolid: () => { walker.layout = walkLayout(); const p = settle(walker.x, walker.z, walker.layout, isl.T); walker.x = p.x; walker.z = p.z; },   // a piece placed or lifted: the cat walks round it from now on
});
// Games Isle (phase 6): the mini-games' boards over the island, their rewards (gamesgame.js; rules gamessim.js).
const games = makeGames({
  get state() { return state; }, get isl() { return isl; }, scene, sfx, voice, rng, sparkleGroup: (n) => sparkleGroup(n), icons: ITEM_ICONS,
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), persist: () => persist(), toScreen: (x, y, z) => toScreen(x, y, z),
  flyHearts: (n, x, y) => flyHearts(n, x, y), levelDone: (o) => ltw.levelDone(o), level: () => ltw.child && ltw.child.level,
  halt: () => { keys.clear(); pending = null; walker.target = null; },
  get cat() { return cat; }, get walker() { return walker; },   // fishing (slice 4) puts the cat on the pier's end
  landed: (k) => bugs.fishLanded(k),                            // a fish landed: onto the picture book's Fish page (phase 8, slice 2)
});
// Today's jobs' presents (phase 7, slice 2): the box by the door, the gifts, the swing and slide, the pointer (presentgame.js).
const presents = makePresents({
  showOff: () => showOff(),
  get state() { return state; }, get isl() { return isl; }, T: () => isl.T, props: () => props, scene, sfx, voice, sparkleGroup: (n) => sparkleGroup(n),
  groundY: (x, z) => groundY(x, z), persist: () => persist(), unlock: () => unlock(),
  toScreen: (x, y, z) => toScreen(x, y, z),
  settle: (x, z) => settle(x, z, walker.layout, isl.T), halt: () => { keys.clear(); pending = null; walker.target = null; },
  get walker() { return walker; }, get cat() { return cat; }, get catBody() { return catBody; },
  pic: (k) => jobPic(k), board: () => renderToday(), story: () => story && story.goal(), hatOn: () => !!(story && story.hatOn),
  addStars: (n) => { if (n > 0 && ltw.child) profiles.addStars(n); },   // the present's star: the child's at the box's opening (saved with the gift), never the World's level end
  sayStars: (n) => { if (n > 0 && ltw.child) voice.say('stars.' + Math.min(3, n), { queue: true }); },   // and said after the card
  redressHorse: () => { if (horse) presents.dressHorse(horse.mesh); },
  resolid: () => { walker.layout = walkLayout(); const p = settle(walker.x, walker.z, walker.layout, isl.T); walker.x = p.x; walker.z = p.z; },   // the swing and slide just built: the cat walks round them
  busy: () => modalUp() || sleeping || crossing.active || fade.active,   // no pointer, no box opening while anything is up or the scene is changing
  nearBug: () => bugs.nearest(),                          // a bug job's pointer: the nearest bug out (phase 8)
});
// "Open every level" for this child (the grown-ups' panel): the boat sails to every island. Rooms and today's board keep their hearts.
const openEvery = (() => { try { return settingOf(profiles.current(), 'levels.openAll') === true; } catch (_) { return false; } })();
// A place opens (opengame.js): its boat raises its sail, or the room's door sparkles, once.
// The reef under the boat (reefgame.js; rules reefsim.js): once a present is opened, the child picks the coral that board becomes.
const reef = makeReef({
  get state() { return state; }, get isl() { return isl; }, props: () => props, scene, sfx, sparkleGroup: (n) => sparkleGroup(n), persist: () => persist(),
  child: () => (ltw.child && ltw.child.id) || '', anchor: () => handBtn, gap: VIS.crops.pickerGap, onInput: () => unlock(), showOff: () => showOff(),
  get walker() { return walker; }, catHead: () => groundY(walker.x, walker.z) + catTop,
  halt: () => { keys.clear(); pending = null; walker.target = null; },
  busy: () => modalUp() || sleeping || crossing.active || fade.active || presents.showing || !!walker.target || walker.speed > 0.05,   // it comes up only while the cat stands still and nothing else is on
});
// On the reef's island (reefisle.js): the corals lifted, planted and played; the Queen's bed.
const reefIsle = makeReefIsle({
  get state() { return state; }, get isl() { return isl; }, scene, sfx, sparkleGroup: (n) => sparkleGroup(n), persist: () => persist(),
  groundY: (x, z) => groundY(x, z), faceThing: (t) => faceThing(t), setPaw: (m, s) => setPaw(m, s), pawFull: () => !!pawItem,
  get walker() { return walker; }, get cat() { return cat; }, get catBody() { return catBody; }, settle: (x, z) => settle(x, z, walker.layout, isl.T),
  halt: () => { keys.clear(); pending = null; walker.target = null; },
  resolid: () => { walker.layout = walkLayout(); const p = settle(walker.x, walker.z, walker.layout, isl.T); walker.x = p.x; walker.z = p.z; },
});
const openings = makeOpenings({
  get state() { return state; }, get isl() { return isl; }, T: () => isl.T, props: () => props, scene, sfx, persist: () => persist(),
  sparkleGroup: (n) => sparkleGroup(n), groundY: (x, z) => groundY(x, z), toScreen: (x, y, z) => toScreen(x, y, z),
  halt: () => { keys.clear(); pending = null; walker.target = null; needBubble.hide(); }, get openEvery() { return openEvery; },   // busy, !models: the props are built again when the models are in, which would cut a show short
  busy: () => !models || modalUp() || sleeping || crossing.active || fade.active || flying > 0 || !!village.focus || village.busy || !!eating || !!pour || !!water || walker.speed > 0.5,
});
// The picture book's bugs and the net (phase 8, slice 1): bugs on their perches, Action swings the net (bookgame.js, booksim.js).
const bugs = makeBugs({
  showOff: () => showOff(), stepAside: (at) => stepAside(at),
  get state() { return state; }, get isl() { return isl; }, T: () => isl.T, props: () => props, sfx, voice, unlock: () => unlock(),
  groundY: (x, z) => groundY(x, z), toScreen: (x, y, z) => toScreen(x, y, z), persist: () => persist(), faceThing: (t) => faceThing(t),
  halt: () => { keys.clear(); pending = null; walker.target = null; }, level: () => ltw.child && ltw.child.level,
  get walker() { return walker; }, get cat() { return cat; }, catHead: () => catHead(), flyHearts: (n, x, y) => flyHearts(n, x, y),
  levelDone: () => ltw.levelDone({}), fishing: () => games.fishing.on,   // a new fish's pop waits until the fishing round is over
  giveSticker: (id) => giveSticker(id), payBook: (pages) => payBook(pages),   // the first bug's sticker; a whole page's star and sticker (slice 4)
  pagePic: (page) => BOOK_PAGES.find((p) => p.id === page).tab,
});
// A sticker straight to the child (never world.levelDone): its picture when it is new to them, else null.
function giveSticker(id) { const s = stickerById(id), p = ltw.child && profiles.current(); if (!s || !p || (p.stickers || []).includes(id)) return null; profiles.addSticker(id); return s.art; }
// A whole page of the picture book found (slice 4, booksim.js payPages): its star and sticker are the child's now (saved with
// bookPaid, so a reload mid-show loses nothing). Returns the pages paid, each with its sticker's picture (art) for the pop.
function givePages(paid) {
  if (!paid.length) return paid;
  persist();
  for (const p of paid) { p.art = giveSticker(p.sticker); if (ltw.child) profiles.addStars(p.stars); }
  return paid;
}
const payBook = (pages) => givePages(payPages(state, pages, TUNING));
// Something found on a Garden or Friends page: a page now whole pops at the top of the screen.
function bookFound(page) { const paid = payBook([page]); if (paid.length) bugs.showPages(paid); }
presents.dressCat();                                         // the hat and scarf from presents, on every island and indoors
const firstIsle = look3 && ISLANDS[new URLSearchParams(location.search).get('isle')] ? new URLSearchParams(location.search).get('isle') : state.island;
loadIsland(firstIsle, firstIsle === state.island ? state.cat : null);
savedAt = placeKey();                                        // standing still where we loaded is not a change to save
modelsReady.then((m) => {
  for (const k of Object.keys(m)) {               // once per model; every clone shares it
    greenLeaves(m[k]);
    if (VIS.noOutline.some((s) => k.startsWith(s))) toonify(m[k]); else cartoon(m[k]);
  }
  models = m; placeProps(m, true);
  voice.say('v.hello');
});

// ----------------------------------------------------------------- watering --
// The action on a dry planted square: a watering can pops into the cat's paw, tips, drops fall from the
// spout onto the square, its soil darkens and a few stars twinkle. No tool to pick: the action decides.
// The state changes the moment of the press (waterSquare); everything here is the show.
const can = new THREE.Group(), canTilt = new THREE.Group(), canSpout = new THREE.Object3D();
{
  const Wc = VIS.water.can, body = new THREE.Group();
  const part = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); body.add(m); return m; };
  part(new THREE.CylinderGeometry(0.24, 0.27, 0.34, 14), Wc.body, 0, 0.17, 0);
  part(new THREE.CylinderGeometry(0.245, 0.245, 0.05, 14), Wc.rim, 0, 0.35, 0);
  const spout = part(new THREE.CylinderGeometry(0.04, 0.075, 0.5, 8), Wc.body, 0, 0.3, 0.38); spout.rotation.x = Math.PI / 2 - 0.55;
  part(new THREE.CylinderGeometry(0.11, 0.07, 0.1, 10), Wc.rim, 0, 0.5, 0.58).rotation.x = Math.PI / 2 - 0.55;
  const handle = part(new THREE.TorusGeometry(0.17, 0.04, 6, 12), Wc.rim, 0, 0.26, -0.22); handle.rotation.y = Math.PI / 2;
  cartoon(body);
  canSpout.position.set(0, 0.5, 0.62);
  canTilt.add(body, canSpout);
  can.add(canTilt);
  can.visible = false;
  cat.add(can);
}
const dropMat = new THREE.MeshBasicMaterial({ color: VIS.water.dropColour }), dropGeo = new THREE.SphereGeometry(0.1, 8, 6);
const waterDrops = Array.from({ length: VIS.water.drops }, () => { const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; m.userData.noOutline = true; scene.add(m); return { m, k: -1, from: new THREE.Vector3(), to: new THREE.Vector3() }; });
const waterStars = sparkleGroup();
waterStars.visible = false;
scene.add(waterStars);
let water = null;           // the pour in progress: { q, t, spawned, over }
function startWater(t) {
  const q = t.q, W = VIS.water, d = Math.hypot(t.x - walker.x, t.z - walker.z);
  faceThing(t);                                                             // the cat turns to the square
  can.position.set(W.can.x, W.can.y, Math.max(W.can.minReach, Math.min(W.can.maxReach, d - 0.8)));
  canTilt.rotation.x = 0;
  can.visible = true; can.scale.setScalar(0.001);
  water = { q, t: 0, spawned: 0, over: false };
  q.wetHold = W.soilAt;                                                       // the soil darkens once the water lands
  sfx.water();
}
function animateWater(dtMs) {
  const W = VIS.water;
  if (water) {
    water.t += dtMs;
    const k = water.t, inK = Math.min(1, k / W.popMs), outK = Math.max(0, (k - (W.ms - W.popMs)) / W.popMs);
    can.scale.setScalar(Math.max(0.001, popEase(inK) * (1 - outK)) * W.can.size);
    canTilt.rotation.x = W.can.tilt * Math.min(1, Math.max(0, (k - W.popMs * 0.5) / W.tiltMs));
    while (water.spawned < W.drops && k >= W.dropFrom + water.spawned * W.dropEvery) {
      const d = waterDrops[water.spawned++], q = water.q;
      canSpout.getWorldPosition(d.from);
      d.from.x += (Math.random() - 0.5) * 0.12; d.from.z += (Math.random() - 0.5) * 0.12;
      d.to.set(q.p.x + (Math.random() - 0.5) * 0.9, groundY(q.p.x, q.p.z) + SOIL_TOP + 0.08, q.p.z + (Math.random() - 0.5) * 0.9);
      d.k = 0;
    }
    if (!water.over && k >= W.soilAt) { water.over = true; sfx.heart(); }
    if (k >= W.soilAt) {                                                      // a small sparkle where the water landed
      const sk = Math.min(1, (k - W.soilAt) / W.sparkMs), q = water.q;
      waterStars.visible = sk < 1;
      waterStars.position.set(q.p.x, groundY(q.p.x, q.p.z) + SOIL_TOP, q.p.z);
      waterStars.children.forEach((m, i) => {
        const a = (i / waterStars.children.length) * Math.PI * 2 + k * 0.004;
        m.position.set(Math.cos(a) * W.sparkR * (0.4 + sk), 0.25 + sk * W.sparkRise + (i % 2) * 0.18, Math.sin(a) * W.sparkR * (0.4 + sk));
        m.scale.setScalar(Math.max(0.001, 1.3 * Math.sin(Math.PI * sk)));
        m.rotation.y = k * 0.006;
      });
    }
    if (k >= W.ms) { water = null; can.visible = false; waterStars.visible = false; }
  }
  for (const d of waterDrops) {
    if (d.k < 0) continue;
    d.k += dtMs / W.fallMs;
    if (d.k >= 1) { d.k = -1; d.m.visible = false; continue; }
    d.m.visible = true;
    d.m.position.set(d.from.x + (d.to.x - d.from.x) * d.k, d.from.y + (d.to.y - d.from.y) * d.k * d.k, d.from.z + (d.to.z - d.from.z) * d.k);
  }
}

// ------------------------------------------------------------------ harvest --
// The action on a grown square: the crop pops up and away with a burst of stars, flies to the pocket bar
// and the square is empty soil again. A full pocket keeps the crop planted and the cat shakes its head.
const burstStars = sparkleGroup(VIS.harvest.stars);
burstStars.visible = false;
scene.add(burstStars);
const picked = [];            // crops being picked: { m, q, t, s }
let burst = null;             // the star burst: { q, t }
function startHarvest(q) {
  const m = q.crop;
  if (m) { q.crop = null; q.cropKey = ''; picked.push({ m, q, t: 0, s: m.scale.x }); }   // the mesh now belongs to the pop, not the square
  burst = { q, t: 0 };
}
function animateHarvest(dtMs) {
  const H = VIS.harvest;
  for (let i = picked.length - 1; i >= 0; i--) {
    const p = picked[i];
    p.t += dtMs;
    const k = Math.min(1, p.t / H.ms);
    p.m.scale.setScalar(Math.max(0.001, p.s * (k < 0.3 ? 1 + (k / 0.3) * 0.35 : 1.35 * (1 - (k - 0.3) / 0.7))));
    p.m.position.y = SOIL_TOP + k * H.rise;
    if (k >= 1) { p.q.pivot.remove(p.m); picked.splice(i, 1); }
  }
  if (burst) {
    burst.t += dtMs;
    const k = Math.min(1, burst.t / H.burstMs), q = burst.q;
    burstStars.visible = k < 1;
    burstStars.position.set(q.p.x, groundY(q.p.x, q.p.z) + SOIL_TOP + 0.3, q.p.z);
    burstStars.children.forEach((m, i) => {
      const a = (i / burstStars.children.length) * Math.PI * 2 + 0.5;
      m.position.set(Math.cos(a) * H.starR * k, 0.2 + k * H.starRise + (i % 2) * 0.2, Math.sin(a) * H.starR * k);
      m.scale.setScalar(Math.max(0.001, 1.4 * Math.sin(Math.PI * k)));
      m.rotation.y = burst.t * 0.008;
    });
    if (k >= 1) burst = null;
  }
}
// A picked crop's picture flies from its square to the pocket slot it landed in.
function flyItem(kind, fromX, fromY) {
  const idx = Math.max(0, state.pocket.findIndex((s) => s.k === kind)), to = slotEls[idx].el.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'flyitem'; el.textContent = ITEM_ICONS[kind];
  el.style.left = fromX + 'px'; el.style.top = fromY + 'px';
  document.body.appendChild(el);
  const tx = to.left + to.width / 2 - fromX, ty = to.top + to.height / 2 - fromY;
  const a = el.animate([
    { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0.4 },
    { transform: 'translate(-50%, calc(-50% - 70px)) scale(1.3)', opacity: 1, offset: 0.3 },
    { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.8)`, opacity: 1 },
  ], { duration: VIS.harvest.flyMs, easing: 'ease-in-out', fill: 'both' });
  a.onfinish = () => el.remove(); a.oncancel = () => el.remove();
}
function harvestAt(t) {
  const q = t.q, sq = state.garden[t.id], r = harvestSquare(state, t.id, SLOTS, isl.T);
  if (!r.ok) { sfx.no(); q.nudge = VIS.harvest.nudgeMs; pocketFull(); return; }      // full pocket: it stays planted, the cat shakes its head
  faceThing(t);
  gardenMud(state, isl.T);
  findGarden(state, sq.crop); bookFound('garden');                  // the picture book's Garden page (phase 8)
  startHarvest(q); syncGarden(); persist(); renderPocket();
  harvestLine = nextVariant(harvestLine, VIS.lineVariants);
  sfx.pop(); voice.say('v.harvest.' + harvestLine);
  const v = new THREE.Vector3(t.x, groundY(t.x, t.z) + cropTop(sq.crop, TUNING.GROW_STAGES - 1) * 0.6, t.z).project(camera), rc = canvas.getBoundingClientRect();
  flyItem(sq.crop, rc.left + (v.x + 1) / 2 * rc.width, rc.top + (1 - v.y) / 2 * rc.height);
}

// ------------------------------------------------------------------- input --
const keys = new Set();
const MOVE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
window.addEventListener('keydown', (e) => {
  if (!MOVE[e.code]) return;
  keys.add(MOVE[e.code]); e.preventDefault();
  if (brushOn && !e.repeat) brushMoves.push(MOVE[e.code] === 'l' || MOVE[e.code] === 'u' ? -1 : 1);   // while brushing, the arrows move the brush
});
window.addEventListener('keyup', (e) => { keys.delete(MOVE[e.code]); heldKeys.delete(e.code); });
window.addEventListener('blur', () => { keys.clear(); heldKeys.clear(); handHeld = false; dragId = null; });

// The action: Space or Enter, the pad's A button, or the big hand on screen.
const handBtn = $('hand');
let target = null, pending = null, tapping = false, handIcon = '';   // tapping: a tap is being read, so everything it could mean counts
const actions = [];                                  // presses waiting for the next frame
const heldKeys = new Set();                          // Space or Enter held down (brushing is a hold)
let handHeld = false;                                // the hand button held down
window.addEventListener('keydown', (e) => {
  unlock();
  if (e.code === 'Space' || e.code === 'Enter') { heldKeys.add(e.code); if (!e.repeat) actions.push('act'); e.preventDefault(); }
});
// Esc puts the brush down and stops there: caught on the way down, as the picker does, so the World does not also pause.
window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && brushOn) { stopBrush(); e.preventDefault(); e.stopPropagation(); } }, { capture: true });
handBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlock(); handHeld = true; actions.push('act'); });
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, (e) => { handHeld = false; if (dragId === e.pointerId) dragId = null; });
window.addEventListener('pointermove', (e) => { if (brushOn && dragId === e.pointerId) brushPointer(e, false); });
window.addEventListener('pointerdown', unlock, { capture: true });
// A bare tree has nothing to give until the next sleep; a garden square that is planted, watered and still growing has nothing to do until the next sleep too.
// The hay store has nothing more once the cat holds hay or the horse has had its hay today; the trough is full once it has been filled today.
const thingActive = (t) => (!isl.data.indoor || (floor().active(t) && paws.active(t))) && !(t.act === 'shake' && state.trees[t.id] !== 'full') && !(t.act === 'plant' && squareWaiting(state.garden[t.id]))
  && !(t.act === 'hay' && (holding || careDone(state, 'hay'))) && !(t.act === 'trough' && careDone(state, 'water'))
  && !(t.act === 'sponge' && (holding || careDone(state, 'wash') || !state.horse.coat)) && stall.active(t) && board.active(t) && village.active(t) && swap.active(t) && decor.active(t) && games.active(t) && presents.active(t) && bugs.active(t) && openings.active(t) && reefIsle.active(t) && (!story || story.active(t))
  && !(t.act === 'saddle' && (holding || state.horse.saddle || !state.horse.coat));   // the saddle stand: once the horse is met, until it wears a saddle   // the wash tub: one sponge, once a day, once the horse is met
const squareWaiting = (s) => s !== 'empty' && !!s && !isGrown(s) && s.watered;
const activeThings = () => [...(isl.things || []), ...bugs.things()].filter(thingActive);   // the bugs on their perches too (phase 8; pickTarget takes one only when nothing else is in reach)
const reachOf = (t) => Math.hypot(t.x - walker.x, t.z - walker.z) <= (t.reach ?? isl.T.REACH) + 0.05;

// ------------------------------------------------------------- seed picker ---
// Action on an empty square opens a row of seed packets above the hand button, one per crop, each showing
// the grown crop's picture (no words). Choose by tap or click, pad left/right + A, arrow keys + Space or
// Enter, or number keys 1 to 6. Esc, the pad's B or a tap anywhere else closes it. The cat stands still meanwhile.
let seedFor = null, lastSeed = 0;
const seeds = makePicker({
  className: 'seeds', itemClass: 'seed', dataKey: 'crop', label: 'Seeds', anchor: () => handBtn, gap: VIS.crops.pickerGap, onInput: unlock,
  items: CROPS.map((k) => ({ id: k, tint: VIS.crops.packet[k], pic: VIS.crops.icons[k], html: look3 && look3.photo(k) })),
  onMove: () => sfx.heart(), onChoose: chooseSeed, onClose: () => { seedFor = null; },
});
// The cat in front of the thing it is busy with hides it: the camera looks north over its back. So it trots a little way round,
// keeping its distance, until the thing shows beside it; a child who walks off is never held. `behind`: from behind the thing too.
let aside = null;             // { x0, z0, x1, z1, t, at }
function stepAside(at, turn = VIS.aside.turn, behind = false) {
  const dx = walker.x - at.x, dz = walker.z - at.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz);   // a = 0: straight in front, as the camera sees it
  if (d < 0.5 || (Math.abs(a) >= turn * 0.85 && !(behind && Math.abs(a) > turn * 1.15))) return;
  const go = (s) => { const x = at.x + Math.sin(s * turn) * d, z = at.z + Math.cos(turn) * d, p = settle(x, z, walker.layout, isl.T); return { x: p.x, z: p.z, off: Math.hypot(p.x - x, p.z - z) }; };
  const near = go(a < 0 ? -1 : 1), far = go(a < 0 ? 1 : -1), to = near.off <= far.off + 0.3 ? near : far;
  if (to.off > 1.2) return;
  walker.target = null;
  aside = { x0: walker.x, z0: walker.z, x1: to.x, z1: to.z, t: 0, at };
}
function stepAsideOn(dtMs, pushed) {
  if (!aside) return;
  if (pushed && !modalUp()) { aside = null; return; }
  const k = Math.min(1, (aside.t += dtMs) / VIS.aside.ms), e = k * k * (3 - 2 * k);
  walker.x = aside.x0 + (aside.x1 - aside.x0) * e; walker.z = aside.z0 + (aside.z1 - aside.z0) * e;
  faceThing(aside.at);
  if (k >= 1) aside = null;
}
// A new find or a new hat: the cat turns round to show it (its face to the viewer) until the child walks on.
let turning = null;          // { from, by, t }
function showOff() {
  if (ride.on) return;
  const by = Math.atan2(Math.sin(-walker.heading), Math.cos(-walker.heading));
  aside = null; walker.target = null; turning = { from: walker.heading, by, t: 0 };
}
function showOffOn(dtMs, pushed) {
  if (!turning) return;
  if (pushed || walker.target) { turning = null; return; }
  const k = Math.min(1, (turning.t += dtMs) / VIS.aside.ms), e = k * k * (3 - 2 * k);
  walker.heading = turning.from + turning.by * e;
  if (k >= 1) turning = null;
}
function faceThing(t) {
  const dx = t.x - walker.x, dz = t.z - walker.z;
  if (Math.hypot(dx, dz) > 0.3) walker.heading = Math.atan2(dx, dz);
}
function openSeeds(t) {
  seedFor = t;
  keys.clear(); pending = null; walker.target = null;
  faceThing(t);                                                          // the cat turns to the square it is planting
  voice.say('v.plant.' + dayVariant());                                  // once a visit
  seeds.open(lastSeed);
  sfx.pop();
}
function chooseSeed(i) {
  const t = seedFor;
  seedFor = null;
  if (!t) return;
  if (!plantSeed(state, t.id, CROPS[i])) { sfx.no(); return; }
  gardenMud(state, isl.T);
  lastSeed = i;
  syncGarden(); persist();
  sfx.pop();
}

// --------------------------------------------------------------- coat picker ---
// The first Action at the horse: a row of six coats, each a horse's face in that coat (no words), chosen the
// same ways as a seed. The horse in the paddock wears each coat as the choice moves along the row. Closed with
// nothing chosen it goes back as it was, and the picker comes again next time. Once chosen the coat stays.
const coats = makePicker({
  className: 'seeds coats', itemClass: 'seed coat', dataKey: 'coat', label: 'Horse coats', anchor: () => handBtn, gap: VIS.crops.pickerGap, onInput: unlock,
  items: COATS.map((k) => ({ id: k, tint: '#' + HORSE_VIS.coats[k].mane.toString(16).padStart(6, '0'), html: coatIcon(k) })),
  onMove: (i) => { sfx.heart(); setHorseCoat(COATS[i]); },
  onChoose: (i) => {
    if (!chooseCoat(state, COATS[i])) { sfx.no(); return; }
    setHorseCoat(COATS[i]); findFriends(state, isl.id); persist(); bookFound('friends');   // the horse is met: the Friends page (phase 8)
    greetHorse();
  },
  onClose: () => setHorseCoat(state.horse.coat || COATS[0]),
});
function openCoats() {
  keys.clear(); pending = null; walker.target = null;
  coats.open(Math.max(0, COATS.indexOf(horse.coat)));
  sfx.pop(); voice.say('v.horse.meet');                                   // once a visit
}
// The saddle (phase 4). The saddle stand opens at bond SADDLE_BOND: Action there puts its saddle in the paw (not
// saved: the stand keeps it until the horse wears one). Action at the horse with it brings up a row of four saddle
// colours, chosen the same ways as a coat; the horse wears each as the choice moves along. Closed with nothing chosen,
// the saddle stays in the paw and the row comes again at the next press. Before the bond: the bubble over the stand
// shows the bond hearts it opens at, filled for each the horse has, and the cat shakes its head.
const saddles = makePicker({
  className: 'seeds saddles', itemClass: 'seed saddle', dataKey: 'saddle', label: 'Saddles', anchor: () => handBtn, gap: VIS.crops.pickerGap, onInput: unlock,
  items: SADDLES.map((k) => ({ id: k, tint: '#' + HORSE_VIS.saddles[k].seat.toString(16).padStart(6, '0'), html: saddleIcon(k) })),
  onMove: (i) => { sfx.heart(); setHorseSaddle(SADDLES[i]); },
  onChoose: (i) => {
    if (!chooseSaddle(state, SADDLES[i], isl.T)) { sfx.no(); setHorseSaddle(state.horse.saddle); return; }
    setHorseSaddle(SADDLES[i]); holding = null; setPaw(null); persist();
    greetHorse(); sfx.heart();
  },
  onClose: () => setHorseSaddle(state.horse.saddle),
});
function openSaddles() {
  keys.clear(); pending = null; walker.target = null;
  saddles.open(0);
  setHorseSaddle(SADDLES[0]);
  sfx.pop();
}
// A target not open yet (the stall board, phase 4): the bubble over it shows what it opens at, and the cat shakes its head.
function refuseAt(t, have, need, icons, kind = 'hearts') {
  needAt = new THREE.Vector3(t.x, groundY(t.x, t.z) + t.q.top + 0.4, t.z);
  needBubble.show(have, need, icons, wordFor('need.' + kind, { n: need }));
  headShakeMs = VIS.fullPocket.shakeMs;
  sfx.no();
}
function refuseSaddle(t) {
  const per = isl.T.HORSE.BOND_PER_HEART, need = Math.ceil(isl.T.HORSE.SADDLE_BOND / per);
  needAt = new THREE.Vector3(t.x, groundY(t.x, t.z) + t.q.top + 0.4, t.z);
  needBubble.show(Math.min(bondHearts(state, isl.T), need), need, { full: CARE_VIS.bond.full, empty: CARE_VIS.bond.empty }, wordFor('need.bond', { n: need }));
  headShakeMs = VIS.fullPocket.shakeMs;
  sfx.no();
}
// Riding before RIDE_BOND (phase 4): the bubble over the horse shows the bond hearts riding opens at, filled for each
// the horse has, and the cat shakes its head; the horse is glad to see the child all the same.
function refuseRide() {
  const per = isl.T.HORSE.BOND_PER_HEART, need = Math.ceil(isl.T.HORSE.RIDE_BOND / per);
  needAt = new THREE.Vector3(horse.sim.x, horseTop() + 0.4, horse.sim.z);
  needBubble.show(Math.min(bondHearts(state, isl.T), need), need, { full: CARE_VIS.bond.full, empty: CARE_VIS.bond.empty }, wordFor('need.bond', { n: need }));
  headShakeMs = VIS.fullPocket.shakeMs;
  bond.hide();                                                            // one row of hearts at a time: the bubble, not the meter under it
}
// The horse is glad to see the child: it nuzzles, with a happy whinny. Always, however long they were away.
function greetHorse() { horse.nuzzleMs = HORSE_VIS.nuzzleMs; sfx.neigh(); }
const picking = () => (seeds.isOpen ? seeds : coats.isOpen ? coats : saddles.isOpen ? saddles : board.picker.isOpen ? board.picker : swap.picker.isOpen ? swap.picker : decor.picker ? decor.picker : house.picker.isOpen ? house.picker : cafe.picker.isOpen ? cafe.picker : press.picker.isOpen ? press.picker : reef.picker.isOpen ? reef.picker : story && story.picker.isOpen ? story.picker : null);
// What is up, in one place (a new mode or screen is added here only):
//   handMode: the hand button drives a mode of its own (the brush, the stove or sink, a ride, a Games Isle board, fishing,
//     the swing or slide); the arrow over a thing hides and the button shows that mode.
//   modalUp: the cat stands still: a hand mode, a picker, or today's board on screen.
const handMode = () => !!(brushOn || floor().busy || ride.on || games.busy || games.fishing.on || presents.busy || bugs.busy || visit.busy || arcade.busy || reefIsle.busy || (story && story.busy));   // bugs.busy: the net's swing, a caught bug held up (phase 8)
const modalUp = () => !!(openings.busy || handMode() || picking() || (todayUi && todayUi.isOpen) || (bookUi && bookUi.isOpen));

// -------------------------------------------------------------------- care ---
// Looking after the horse. The rules are horsesim.js (care, giveTreat, horseAction, Brushing), what is shown
// is careui.js, the things the cat holds are stableprops.js.
//   Hay: Action at the hay store puts hay in the paw; Action at the horse and it eats from the paw.
//   A treat: a carrot or an apple in the pocket is given the same way.
//   Water: Action at the trough tips a bucket in; the horse walks over and drinks.
//   Brush: Action at the horse brings up dusty patches on its back and the camera comes in. Hold Action (or
//   keep a finger on a patch) to brush it clean; the arrows, the stick or a finger move the brush, and a child
//   who only holds the button is taken from patch to patch. Esc, the pad's B or a tap away puts the brush down;
//   what was brushed stays brushed.
// Each care gives a heart and fills the bond meter over the horse, once a day. The save changes at the press;
// everything else here is the show.
const horseTop = (k = 1) => groundY(horse.sim.x, horse.sim.z) + horse.thing.q.top * k;
const bond = makeBondMeter();
let bondSeen = 0;             // the bond the meter shows (it waits for a care's show to pay)
function cared(kind, r, at) {
  persist();
  flyHearts(r.hearts, at.x, at.y);
  bond.show();
  if (kind === 'hay') stall.sync();                       // the hay eaten makes the piles at the stable door: they show now, not only after a reload
  voice.say(kind === 'water' ? 'v.horse.water' : kind === 'brush' ? 'v.horse.brush' : kind === 'wash' ? 'v.horse.wash' : kind === 'muck' ? 'v.horse.muck' : 'v.horse.feed');
  ltw.levelDone({ stars: kind === 'brush' ? 1 : 0 });     // every care is a small finished job for the World clock; a full brush is worth a star
}

// What the cat holds in its paw: hay from the store, or the treat it is giving. Never saved: there is always more hay.
let holding = null;
const paw = new THREE.Group(), pawHay = buildHayBundle(), pawSponge = buildSponge(), pawRinse = buildBucket(), pawSaddle = new THREE.Group();   // pawSaddle: the plain saddle from the stand (phase 4)
{ const sd = cartoon(buildSaddle('plain')); sd.position.y = -1.85; sd.rotation.y = Math.PI / 2; pawSaddle.add(sd); }   // the sponge from the wash tub, the rinse bucket after the soap (phase 4)
paw.visible = false;
cat.add(paw);
let pawItem = null, pawMs = 0;
function setPaw(mesh, size = 1) {
  if (pawItem) paw.remove(pawItem);
  pawItem = mesh; pawMs = 0;
  paw.visible = !!mesh;
  if (mesh) { mesh.scale.setScalar(size); paw.add(mesh); paw.scale.setScalar(0.001); }
}
let eating = null;            // the horse eating from the paw: { t, kind, r, paid }
function startEat(kind, r) {
  stepAside({ x: horse.sim.x, z: horse.sim.z });
  eating = { t: 0, kind, r, paid: false };
  persist();
  sfx.munch();
}

// The bucket: pops into the paw at the trough, tips, and the trough fills.
const bucket = new THREE.Group(), bucketTilt = new THREE.Group(), bucketLip = new THREE.Object3D();
bucketLip.position.set(0, 0.44, 0.3);
bucketTilt.add(buildBucket(), bucketLip);
bucket.add(bucketTilt); bucket.visible = false;
cat.add(bucket);
let pour = null;              // { q, r, t, spawned, paid }
function startPour(t, r) {
  const P = CARE_VIS.pour, d = Math.hypot(t.x - walker.x, t.z - walker.z);
  faceThing(t);
  bucket.position.set(P.x, P.y, Math.max(P.reach[0], Math.min(P.reach[1], d - 1.1)));
  bucketTilt.rotation.x = 0;
  bucket.visible = true; bucket.scale.setScalar(0.001);
  pour = { q: t.q, r, t: 0, spawned: 0, paid: false };
  persist();
  sfx.water();
}

// Brushing. horse.brushing (a Brushing) is kept while the island is in view, so a brush put down half way is picked up where it was.
let brushOn = false, brushPop = 0, dragId = null, scrubMs = 0, brushStar = null, brushHeading = 0;
// The wash (phase 4) is the brush's play with the sponge on soapy patches: brushMode says which is up.
let brushMode = 'brush';
const brushMoves = [];                                // arrow presses waiting for the next frame
const brushTool = buildBrush(), brushStars = sparkleGroup(5), patchAt = new THREE.Vector3();
brushTool.scale.setScalar(CARE_VIS.brush.size); brushTool.visible = false; brushStars.visible = false;
const spongeTool = buildSponge(); spongeTool.scale.setScalar(CARE_VIS.brush.size); spongeTool.visible = false;
scene.add(brushTool, brushStars, spongeTool);
const tool = () => (brushMode === 'wash' ? spongeTool : brushTool);
// dust that shows on every coat: pale on a dark horse, earth brown on a pale one
const dustFor = (coat) => { const c = new THREE.Color((HORSE_VIS.coats[coat] || {}).main ?? 0), l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1; return l > 0.3 ? { ...CARE_VIS.patch, dust: CARE_VIS.patch.earth } : CARE_VIS.patch; };
const curB = () => (brushMode === 'wash' ? horse.washing : horse.brushing);
const curPatches = () => (brushMode === 'wash' ? horse.soap : horse.patches);
function startBrush(mode = 'brush') {
  brushMode = mode;
  if (mode === 'wash') {
    if (!horse.washing || horse.washing.done) horse.washing = soaping(isl.T);
    if (!horse.soap) { horse.soap = buildPatches(CARE_VIS.soap); horse.mesh.userData.body.add(horse.soap.group); }
    setPaw(null);                                                          // the sponge leaves the paw for the horse's back
  } else {
    if (!horse.brushing || horse.brushing.done) horse.brushing = new Brushing(isl.T);
    if (!horse.patches) { horse.patches = buildPatches(dustFor(horse.coat)); horse.mesh.userData.body.add(horse.patches.group); }
  }
  const b = curB();
  curPatches().group.visible = true;
  if (b.clean[b.at] >= 1) b.move(1);
  brushOn = true; brushPop = 0; dragId = null; brushMoves.length = 0;
  brushHeading = Math.sin(horse.sim.heading) >= 0 ? Math.PI / 2 : -Math.PI / 2;   // side on to the camera, the shorter way round
  keys.clear(); pending = null; walker.target = null;
  stepAside({ x: horse.sim.x, z: horse.sim.z }, VIS.aside.horse);
  horse.mesh.updateMatrixWorld(true);
  curPatches().meshes[b.at].getWorldPosition(tool().position);
  tool().position.y += CARE_VIS.brush.lift;
  tool().visible = true;
  sfx.pop();
}
function stopBrush() {
  const was = brushOn;
  brushOn = false; dragId = null; brushTool.visible = false; spongeTool.visible = false;
  if (horse && horse.patches) horse.patches.group.visible = false;
  if (horse && horse.soap) horse.soap.group.visible = false;
  if (was && brushMode === 'wash' && holding === 'sponge') setPaw(pawSponge);   // put down half way: the sponge is back in the paw, the soap scrubbed stays scrubbed
}
// A finger (or the mouse) on the horse: the brush goes to the dusty patch under it and brushes while it stays down. A tap well away puts the brush down.
function brushPointer(e, down) {
  const b = curB(), V = CARE_VIS;
  let best = -1, bestD = V.dragPx;
  curPatches().meshes.forEach((m, i) => {
    if (b.clean[i] >= 1) return;
    m.getWorldPosition(patchAt);
    const p = toScreen(patchAt.x, patchAt.y, patchAt.z), d = Math.hypot(p.x - e.clientX, p.y - e.clientY);
    if (d < bestD) { best = i; bestD = d; }
  });
  if (down) {
    const c = toScreen(horse.sim.x, horseTop(0.6), horse.sim.z);
    if (best < 0 && Math.hypot(c.x - e.clientX, c.y - e.clientY) > V.leavePx) { stopBrush(); return; }
    dragId = e.pointerId;
  }
  if (best >= 0) b.moveTo(best);
}
function stepBrush(dt, dtMs, t) {
  const b = curB(), V = CARE_VIS.brush, pt = curPatches(), tl = tool();
  if (pad.pressed('b')) { stopBrush(); return; }
  if (pad.pressed('left') || pad.pressed('up')) brushMoves.push(-1);
  if (pad.pressed('right') || pad.pressed('down')) brushMoves.push(1);
  for (const d of brushMoves.splice(0)) b.move(d);
  const held = heldKeys.size > 0 || handHeld || dragId !== null || pad.held('a');
  const was = b.at, r = b.step(dt, held);
  if (held && b.clean[was] < 1 && (scrubMs -= dtMs) <= 0) { scrubMs = 170; sfx.brush(); }
  if (r.sparkled !== null) {
    pt.meshes[r.sparkled].getWorldPosition(patchAt);
    brushStar = { t: 0, at: patchAt.clone() };
    sfx.heart();
  }
  // the brush glides to its patch and scrubs along the horse while it is held on a dusty one
  pt.meshes[b.at].getWorldPosition(patchAt);
  const scrub = held && b.clean[b.at] < 1 ? Math.sin(t * V.scrubSpeed) * V.scrub : 0, h = horse.sim.heading;
  patchAt.x += Math.sin(h) * scrub; patchAt.z += Math.cos(h) * scrub; patchAt.y += V.lift;
  tl.position.lerp(patchAt, Math.min(1, dt * V.glide));
  tl.rotation.y = h;
  if (r.finished && brushMode === 'wash') {                              // all soaped: the rinse bucket is in the paw, one press tips it
    holding = 'rinse';
    stopBrush();
    setPaw(pawRinse);
    sfx.pop();
    return;
  }
  if (r.finished) {
    const c = care(state, 'brush', isl.T);
    stopBrush();
    if (c.ok) cared('brush', c, toScreen(horse.sim.x, horseTop(0.7), horse.sim.z));
    greetHorse();
  }
}
// The rinse (phase 4): the bucket from the paw tips over the horse's back, the water runs down, and the wash is done.
let rinse = null;             // { t, spawned, paid }
function startRinse() {
  const P = CARE_VIS.pour, d = Math.hypot(horse.sim.x - walker.x, horse.sim.z - walker.z);
  holding = null; setPaw(null);
  bucket.position.set(P.x, P.y + 0.6, Math.max(P.reach[0], Math.min(P.reach[1], d - 1.1)));
  bucketTilt.rotation.x = 0;
  bucket.visible = true; bucket.scale.setScalar(0.001);
  keys.clear(); pending = null; walker.target = null;
  rinse = { t: 0, spawned: 0, paid: false };
  sfx.water();
}
function animateCare(dt, dtMs, t) {
  const V = CARE_VIS;
  stall.step(dt, dtMs);
  board.step(dt, dtMs);
  if (rinse) {
    const P = V.pour, R = V.rinse, k = (rinse.t += dtMs);
    bucket.scale.setScalar(Math.max(0.001, popEase(Math.min(1, k / P.popMs)) * (1 - Math.max(0, (k - (P.ms - P.popMs)) / P.popMs))) * P.size);
    bucketTilt.rotation.x = P.tilt * Math.min(1, Math.max(0, (k - P.tiltAt) / P.tiltMs));
    while (horse && rinse.spawned < R.drops && k >= R.dropFrom + rinse.spawned * R.dropEvery) {
      const d = waterDrops[rinse.spawned++ % waterDrops.length];
      bucketLip.getWorldPosition(d.from);
      d.to.set(horse.sim.x + (Math.random() - 0.5) * R.spread, horseTop(0.62), horse.sim.z + (Math.random() - 0.5) * R.spread);
      d.k = 0;
    }
    if (!rinse.paid && k >= R.fillAt + R.fillMs && horse) {
      rinse.paid = true;
      const c = care(state, 'wash', isl.T);
      if (c.ok) cared('wash', c, toScreen(horse.sim.x, horseTop(0.7), horse.sim.z));
      greetHorse();
    }
    if (k >= P.ms) { rinse = null; bucket.visible = false; }
  }
  // the paw: what it holds pops in; while the horse eats, the paw lifts and reaches to it and the food goes
  if (pawItem) {
    pawMs += dtMs;
    let e = 0, left = 1;
    if (eating) {
      eating.t += dtMs;
      const k = Math.min(1, eating.t / V.eat.ms);
      e = Math.min(1, k / V.eat.in) * (k < V.eat.out ? 1 : Math.max(0, (1 - k) / (1 - V.eat.out)));
      left = 1 - Math.max(0, Math.min(1, (k - V.eat.in) / (V.eat.out - V.eat.in)));
      if (!eating.paid && k >= V.eat.out) { eating.paid = true; cared(eating.kind, eating.r, toScreen(horse.sim.x, horseTop(0.7), horse.sim.z)); }
      if (k >= 1) { eating = null; setPaw(null); }
    }
    if (horse) horse.eat = e;
    paw.position.set(V.paw.x * (1 - e), V.paw.y + V.eat.lift * e, V.paw.z + V.eat.reach * e);
    paw.scale.setScalar(Math.max(0.001, popEase(Math.min(1, pawMs / V.paw.popMs)) * V.paw.size * left));
  } else if (horse) horse.eat = 0;
  // the bucket at the trough
  if (pour) {
    const P = V.pour, k = (pour.t += dtMs);
    bucket.scale.setScalar(Math.max(0.001, popEase(Math.min(1, k / P.popMs)) * (1 - Math.max(0, (k - (P.ms - P.popMs)) / P.popMs))) * P.size);
    bucketTilt.rotation.x = P.tilt * Math.min(1, Math.max(0, (k - P.tiltAt) / P.tiltMs));
    while (pour.spawned < P.drops && k >= P.dropFrom + pour.spawned * P.dropEvery) {
      const d = waterDrops[pour.spawned++ % waterDrops.length], p = pour.q.p;
      bucketLip.getWorldPosition(d.from);
      d.to.set(p.x + (Math.random() - 0.5) * 0.7, groundY(p.x, p.z) + 0.75, p.z + (Math.random() - 0.5) * 0.4);
      d.k = 0;
    }
    setTroughLevel(pour.q.owned, Math.max(0, Math.min(1, (k - P.fillAt) / P.fillMs)));
    if (!pour.paid && k >= P.fillAt + P.fillMs) {
      pour.paid = true;
      const p = pour.q.p;
      cared('water', pour.r, toScreen(p.x, groundY(p.x, p.z) + 1, p.z));
      if (horse) horse.sim.callTo(p);                 // the horse comes over for a drink
    }
    if (k >= P.ms) { pour = null; bucket.visible = false; }
  }
  // the dusty patches, and the stars as one comes clean
  if (brushOn) { brushPop = Math.min(1, brushPop + dtMs / V.patch.popMs); animatePatches(curPatches(), curB().clean, t, popEase(brushPop)); }
  if (brushStar) {
    brushStar.t += dtMs;
    const k = Math.min(1, brushStar.t / V.brush.starMs);
    brushStars.visible = k < 1;
    brushStars.position.copy(brushStar.at);
    brushStars.children.forEach((m, i) => {
      const a = (i / brushStars.children.length) * Math.PI * 2 + 0.4;
      m.position.set(Math.cos(a) * V.brush.starR * k, 0.1 + k * V.brush.starRise + (i % 2) * 0.15, Math.sin(a) * V.brush.starR * k);
      m.scale.setScalar(Math.max(0.001, 1.6 * Math.sin(Math.PI * k)));
      m.rotation.y = brushStar.t * 0.008;
    });
    if (k >= 1) brushStar = null;
  }
  // the bond meter: over the horse while the cat is with it, and for a while after each care
  if (horse && state.horse.coat) {
    if (!(eating && !eating.paid) && !(pour && !pour.paid) && !(rinse && !rinse.paid)) bondSeen = state.horse.bond;   // the meter fills when the horse has eaten or the trough is full, with the heart
    bond.set(bondSeen, isl.T.HORSE.BOND_PER_HEART, isl.T.HORSE.BOND_HEARTS);
    if ((brushOn || (target && target.act === 'horse')) && !needBubble.showing) bond.show(400);   // not under the bubble of hearts riding opens at
    const p = toScreen(horse.sim.x, horseTop() + V.bond.lift, horse.sim.z);
    bond.step(dtMs, p.x, p.y);
  }
}
// Leaving the island: the paw is emptied and every show stops (the save already has what was done).
function resetCare() {
  holding = null; eating = null; pour = null; brushStar = null; rinse = null;
  setPaw(null); stopBrush(); stall.unload(); ride.unload(); board.unload();
  bucket.visible = false; brushStars.visible = false;
  bond.hide();
}
// The hand button's picture at the hay store, the trough and the horse (what the press will do).
function careIcon(t) {
  if (t.act === 'hay') return CARE_ICONS.hay;
  if (t.act === 'trough') return CARE_ICONS.bucket;
  if (t.act === 'sponge') return CARE_ICONS.sponge;
  if (t.act === 'muck' || t.act === 'barrow') return stall.icon(t);
  if (t.act === 'saddle') return saddleIcon('plain');
  if (t.act === 'board') return board.icon(t);
  if (t.act !== 'horse') return '';
  const a = horseAction(state, holding, isl.T);
  return a === 'hay' ? CARE_ICONS.hay : a === 'treat' ? ITEM_ICONS[treatIn(state, isl.T)] : a === 'brush' ? CARE_ICONS.brush : a === 'wash' ? CARE_ICONS.sponge : a === 'rinse' ? CARE_ICONS.bucket : a === 'saddle' ? saddleIcon('plain') : a === 'ride' || a === 'rideLocked' ? saddleIcon(state.horse.saddle) : '';
}

// Do what the thing asks (each stage adds an act: shake, pick, basket, door).
function act(t) {
  if (isl.data.indoor) paws.putBy(t);                      // the broom goes back on its hook when the paw is wanted for something else
  if (t.act === 'jobs') { openToday(); return; }
  if (t.act === 'book') { openBook(); return; }                // the picture book on its stand in the house (phase 8)
  if (story && story.act(t)) return;                      // the letterbox, the Queen, somebody with a woolly hat
  if (visit.act(t)) return;                               // a friend come to stay, or the furniture it is in
  if (reefIsle.act(t)) return;                            // the reef's island: a coral, a free spot, the Queen's bed
  if (arcade.act(t)) return;                              // Games Isle's arcade machine: into the screen, or out of it
  if (whale.act(t)) return;                               // Games Isle's whale: what stands by its door, and its rides
  if (presents.act(t)) return;                            // the swing or the slide (phase 7's first big present)           // today's jobs' sign by the house door (phase 7): the board on screen
  if (bugs.act(t)) return;                                // a bug on its perch: the net (phase 8)
  if (decor.act(t)) return;                               // the furniture chest, a free floor square, a piece in a room (phase 5)
  if (isl.data.indoor && (paws.act(t) || floor().act(t))) return;
  if (village.act(t)) return;                              // a Critter Village resident: hand over what it asked for
  if (games.act(t)) return;                                // a Games Isle station: its board (phase 6)
  if (swap.act(t)) return;                                 // the swap stall: the furniture row, prices as pictures
  if (t.act === 'stairs') { if (canClimb(state, isl.T)) goThrough('upstairs'); else refuseRoom(t, isl.T.HOUSE.ROOM_HEARTS.bath); return; }
  if (t.act === 'down') { goThrough('house', { ...VIS.stairsFoot }); return; }
  if (t.act === 'exit') { const to = isl.data.out ? isl.data.out.to : 'home', d = ISLANDS[to].layout.find((p) => p.act === 'door'); goThrough(to, { x: d.x, z: d.z + VIS.doorStep }); return; }
  if (t.act === 'shake') {
    const q = t.q, dx = q.p.x - walker.x, dz = q.p.z - walker.z, d = Math.hypot(dx, dz) || 1;
    q.wobV += VIS.shake.kick * 10; q.wx = dx / d; q.wz = dz / d;
    const drops = shakeTree(state, q.p, rng, isl.layout, isl.T);
    sfx.rustle();
    if (drops) {
      const from = crownPoint(q);
      for (const f of drops) addGroundFruit(f, from);
      syncTrees(); persist();
    }
  } else if (t.act === 'door') {
    goThrough(t.q.p.to || 'house');
  } else if (t.act === 'basket') {
    const q = t.q, r = emptyPocket(state, isl.T);
    q.wobV += VIS.shake.bareKick * 10; q.wx = 0; q.wz = 1;
    if (!r.items) { sfx.no(); return; }                    // an empty pocket: nothing to put in
    basketLine = nextVariant(basketLine, VIS.lineVariants);
    sfx.drop(); voice.say('v.basket.' + basketLine); persist(); renderPocket(); renderBasket();
    const v = new THREE.Vector3(t.x, groundY(t.x, t.z) + 0.9, t.z).project(camera), rc = canvas.getBoundingClientRect();
    flyHearts(r.hearts, rc.left + (v.x + 1) / 2 * rc.width, rc.top + (1 - v.y) / 2 * rc.height);
  } else if (t.act === 'plant') {
    if (state.garden[t.id] === 'empty') openSeeds(t);
    else if (isGrown(state.garden[t.id])) harvestAt(t);
    else if (waterSquare(state, t.id)) { gardenMud(state, isl.T); syncGarden(); persist(); startWater(t); }
    else sfx.no();
  } else if (t.act === 'boat') {
    if (canSail(state, t.q.p.to, isl.T, openEvery)) startSail(t.q.p.to); else refuseBoat(t);
  } else if (t.act === 'hay') {
    holding = 'hay'; setPaw(pawHay, VIS.hayInPaw);
    faceThing(t); sfx.rustle();
  } else if (t.act === 'trough') {
    const r = care(state, 'water', isl.T);
    if (r.ok) startPour(t, r); else sfx.no();
  } else if (t.act === 'sponge') {                         // the wash tub: a sponge into the paw (never saved: there is always another)
    holding = 'sponge'; setPaw(pawSponge);
    faceThing(t); sfx.pop();
  } else if (t.act === 'muck' || t.act === 'barrow') {
    stall.act(t);
  } else if (t.act === 'board') {                          // the stall board: the bunting colours, or (too few rosettes) the rosettes they open at
    board.act(t);
  } else if (t.act === 'saddle') {                         // the saddle stand: its saddle into the paw, or (bond short) the bond hearts it opens at
    faceThing(t);
    if (!saddleOpen(state, isl.T)) { refuseSaddle(t); return; }
    holding = 'saddle'; setPaw(pawSaddle, CARE_VIS.saddle); sfx.pop();
  } else if (t.act === 'horse') {
    if (eating || rinse) return;                           // it is busy with its mouthful, or the rinse is running down its back
    faceThing(t);
    const a = horseAction(state, holding, isl.T);
    if (a === 'coat') openCoats();
    else if (a === 'saddle') openSaddles();
    else if (a === 'hay') { const r = care(state, 'hay', isl.T); holding = null; startEat('hay', r); }
    else if (a === 'treat') {
      const r = giveTreat(state, isl.T), isFruit = FRUITS.includes(r.kind);
      setPaw(isFruit ? fruitMesh(r.kind) : cropItem(r.kind), isFruit ? 0.8 : VIS.crops.itemScale);
      renderPocket(); startEat('treat', r);
    } else if (a === 'brush') startBrush();
    else if (a === 'wash') startBrush('wash');
    else if (a === 'rinse') startRinse();
    else if (a === 'ride') ride.start();
    else if (a === 'rideLocked') { refuseRide(); greetHorse(); }
    else greetHorse();
  }
}

// Tap or click the ground: walk there.
// Through a door (Home Isle's house door in, the house's front door out): a quick white fade, the other scene loads under it.
const fade = makeFade();
function goThrough(to, at = null) {
  if (fade.active) return;
  pending = null; walker.target = null; keys.clear();
  sfx.pop();
  fade.start(() => {
    if (isl.id === 'home') photographHome();
    loadIsland(to, at);
    target = null; pending = null;
    aimCamera(0, true);
    persist();
    if (to === 'house') voice.say('v.house.hi');
  });
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -VIS.grassY), hit = new THREE.Vector3();
// Where the cat walks to for a thing: the side of it we are on (a tree's trunk is solid, so not its middle), never behind a solid one.
const besideIt = (at, far, solid) => { const p = stopBeside(walker, at, far, solid ? (isl.data.indoor ? 0 : turn) : null, (x, z) => settle(x, z, walker.layout, isl.T)); return [p.x, p.z]; };
function approach(t) {
  const { solid, r, stand } = t.q.p;                    // stand: a thing the cat stops further from (a Critter Village resident: the cat would hide it)
  return besideIt(t, stand ?? (solid ? r + isl.T.CAT_R + 0.15 : 0), solid || stand);
}
// Where the tap's ray meets the ground (into `hit`). An island's look may lift the ground, so the height is looked up again where the ray came
// down: on one flat plane a tap on a rise fell metres short of it.
function groundAt() {
  let y = groundY(0, 0);
  for (let i = 0; i < 6; i++) { plane.constant = -y; if (!ray.ray.intersectPlane(plane, hit)) return false; const at = groundY(hit.x, hit.z); if (Math.abs(at - y) < 0.01) break; y = at; }
  return true;
}
// What a tap means, in order: taps.js.
function tapAt(clientX, clientY) {
  if (onBox(topEls.hearts(), clientX, clientY)) return;                     // the hearts are a thing to look at: the island behind them is not tapped
  tapping = true;
  const r = canvas.getBoundingClientRect(), things = activeThings();
  tapping = false;
  const go = (x, z) => {
    walker.setTarget(x, z);
    ring.position.set(walker.target.x, groundY(walker.target.x, walker.target.z) + 0.05, walker.target.z); ringMs = VIS.tapRing.ms;
  };
  // walk to the side of it we are on (a tree's trunk is solid), then act on arrival
  const goTo = (t) => { pending = t; go(...approach(t)); };
  const told = presents.tapped(clientX, clientY), says = told ? things.find((t) => t.id === told.id) : (story && story.tapped(clientX, clientY)) || village.tapped(clientX, clientY);
  if (says && things.includes(says)) { goTo(says); return; }
  if (told) { pending = null; go(told.x, told.z); return; }
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  // a tap on a thing (by screen distance) walks to it and does its action on arrival
  // (a bug only when nothing else is that near: sim.js pickTap, as pickTarget for the button)
  const hits = [];
  for (const t of things) {
    const base = groundY(t.x, t.z);
    for (const p of [{ x: t.x, z: t.z, h: t.q.top * 0.55 }, ...t.also]) {
      const v = new THREE.Vector3(p.x, base + p.h, p.z).project(camera);
      hits.push({ t, d: Math.hypot((v.x + 1) / 2 * r.width + r.left - clientX, (1 - v.y) / 2 * r.height + r.top - clientY) });
    }
  }
  const best = touched(ray, { props, things, extra: story ? story.shapes(things) : [], near: pickTap(hits, VIS.pickPx), groundY });
  if (best && best.t) { goTo(best.t); return; }
  pending = null;
  const gift = presents.boxAt;                         // the box opens when the cat walks into it: a tap on it goes all the way
  if (gift) {
    const v = new THREE.Vector3(gift.x, gift.y, gift.z).project(camera);
    if (Math.hypot((v.x + 1) / 2 * r.width + r.left - clientX, (1 - v.y) / 2 * r.height + r.top - clientY) < VIS.pickPx) { go(gift.x, gift.z); return; }
  }
  if (best) { go(...besideIt(best.wall, best.wall.r + isl.T.CAT_R + 0.15, true)); return; }   // a hedge, a bare tree: up to it
  if (groundAt()) go(hit.x, hit.z);
}
canvas.addEventListener('pointerdown', (e) => { if (openings.busy) { openings.skip(); return; } if (story && story.busy) { unlock(); actions.push('act'); return; } if (reefIsle.busy) { reefIsle.wake(); return; } if (picking()) { picking().close(); return; } if (ride.on || games.fishing.on) { unlock(); actions.push('act'); return; } if (brushOn) { brushPointer(e, true); return; } if (floor().busy) { floor().pointer(e, true); return; } if (!ltw.paused && !ltw.locked && !sleeping && !crossing.active && !fade.active) tapAt(e.clientX, e.clientY); });   // a tap elsewhere closes the seeds

// ------------------------------------------------------------------- boat ---
// Action at a dock. Open (enough hearts, or reached before): the screen becomes the sea, the boat sails across,
// the next island loads under it and the cat steps off at its start point; any press skips ahead. Closed: a
// bubble over the boat shows the hearts it needs as icons, filled for each one the child has, and the cat
// shakes its head. Hearts are never spent. The rule is sim.js canSail / sailTo; the screens are boatui.js.
// On an island with a look the crossing is sailed in 3D (looks/voyage.js): the cat steps ashore at the dock its boat comes to.
const dockTo = (to) => props.find((q) => q.p.kind === 'dock' && q.p.to === to) || null;
const crossing = look3 ? look3.voyage({ scene, sun, hemi: hemiLight, canvas, camera, cat, dockTo, draw: () => drawView(), walker: () => walker, dressBoat: (boat) => { press.dressBoat(boat); reef.dressBoat(boat); }, reef: reef, rider: () => (story && story.rider()) || visit.rider(), onLand: (dock) => { if (dock) dock.popMs = VIS.pop.ms; } }) : makeCrossing(TUNING.SAIL_MS);
let needAt = null;                                   // the world point the bubble hangs over
function startSail(to) {
  if (crossing.active) return;
  pending = null; walker.target = null; keys.clear(); needBubble.hide(); reefIsle.leave();
  sfx.sail(); voice.say('v.sail');
  const from = isl.id;
  if (!(story && story.sailing(to))) visit.sailing(to);   // the Queen comes home with the cat, or somebody may hop aboard
  crossing.start(from, to, () => {
    if (storyOn) sailsAlong(state, to);                // a Maker who is to come home with the cat
    if (!sailTo(state, to, isl.T, openEvery)) return;
    if (!look3) reef.cross();                          // the flat sea has no window: the corals in the boat go down unseen
    const quay = look3 && ISLANDS[to].layout.find((p) => p.kind === 'dock' && p.to === from);
    loadIsland(to, quay ? { x: quay.x, z: quay.z - VIS.ashore } : null);
    target = null; pending = null;
    aimCamera(0, true);
    persist();
  });
}
function refuseBoat(t) {
  const need = isl.T.ISLAND_HEARTS[t.q.p.to], boat = t.also[0];
  needAt = new THREE.Vector3(boat.x, groundY(t.x, t.z) + boat.top + 0.4, boat.z);
  needBubble.show(Math.min(state.hearts, need), need, undefined, wordFor('need.hearts', { n: need }));
  headShakeMs = VIS.fullPocket.shakeMs;
  sfx.no(); voice.say('v.boat.hearts');
}
// Locked stairs (or, later, a locked upstairs room): the boat's bubble over it with the hearts it opens at.
function refuseRoom(t, need) {
  needAt = new THREE.Vector3(t.x, groundY(t.x, t.z) + t.q.top + 0.4, t.z);
  needBubble.show(Math.min(state.hearts, need), need, undefined, wordFor('need.hearts', { n: need }));
  headShakeMs = VIS.fullPocket.shakeMs;
  sfx.no(); voice.say('v.room.hearts');
}
function animateBoat(dtMs) {
  crossing.step(dtMs);
  if (!needBubble.showing) return;
  const v = needAt.clone().project(camera), r = canvas.getBoundingClientRect();
  const barBottom = Math.max(0, ...['home', 'hearts', 'today'].map((k) => topEls[k]()).filter(Boolean).map((e) => e.getBoundingClientRect().bottom), ...[...document.querySelectorAll('.ltw-bar')].map((e) => e.getBoundingClientRect().bottom));
  needBubble.step(dtMs, r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, catHead(), barBottom);   // never under the top bar
}
// The top of the cat's head on screen (the bubble keeps clear of it).
const catTop = new THREE.Box3().setFromObject(catBody).max.y;
const topEls = { home: () => $('home'), hearts: () => document.querySelector('.hearts'), today: () => document.querySelector('.today-btn') };   // the top bar a bubble keeps below
function catHead() {
  const v = new THREE.Vector3(walker.x, groundY(walker.x, walker.z) + catTop, walker.z).project(camera), r = canvas.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
}
window.addEventListener('pointerdown', () => crossing.skip(), { capture: true });
window.addEventListener('keydown', (e) => { if (!e.repeat) crossing.skip(); }, { capture: true });

// ------------------------------------------------------------------ sleep ---
// Action at the house door: the screen fades to a night sky and back to a morning, the day goes up
// by one and the bare fruit trees fill again. The cat cannot move meanwhile; any press skips ahead.
const nightEl = document.createElement('div');
nightEl.className = 'night'; nightEl.hidden = true;
for (let i = 0; i < VIS.sleep.stars; i++) {
  const st = document.createElement('i');
  st.style.left = (Math.random() * 100).toFixed(1) + '%'; st.style.top = (Math.random() * 78).toFixed(1) + '%';
  st.style.animationDelay = (Math.random() * 2).toFixed(2) + 's'; st.style.fontSize = (10 + Math.random() * 22).toFixed(0) + 'px';
  st.textContent = '✦';
  nightEl.appendChild(st);
}
const nightMoon = document.createElement('div'); nightMoon.className = 'moon'; nightMoon.textContent = '🌙';
const nightDay = document.createElement('div'); nightDay.className = 'day';
nightEl.append(nightMoon, nightDay);
document.body.appendChild(nightEl);
let sleeping = null, nightOpacity = 0;
function startSleep() {
  if (sleeping) return;
  sleeping = { t: 0, applied: false, sunUp: false, day: state.day };
  nightEl.hidden = false; nightOpacity = 0; nightEl.style.opacity = '0';
  nightMoon.hidden = false; nightDay.textContent = '';
  pending = null; walker.target = null;
  sleepLine = nextVariant(sleepLine, VIS.lineVariants);
  sfx.sleep(); voice.say('v.sleep.' + sleepLine);
  catBody.userData.sleep = 1;                        // its eyes close as the lights go down
}
function applySleep() {
  sleeping.applied = true;
  const stars = sleepStars(state);                   // 1, and 1 more for the whole bedtime routine (counted before the day moves on)
  const day = sleepState(state);
  arcade.wake();                                     // out of the pixels: the morning is smooth
  wearDish();                                        // a new day: the café's patterns are gone
  visit.placed();                                    // a friend who stayed the day has gone home
  if (story) story.slept();                          // the Queen too, and the cat's woolly hat with her
  house.afterSleep();                                // the bed unmade, pyjamas off, the lamp back on
  ltw.levelDone({ stars });                          // a sleep is one level for the World clock
  for (const q of props) if (q.crown) { const full = state.trees[q.p.id] === 'full'; if (full && !q.crown.visible) q.crownT = 0; }
  syncTrees();
  persist();
  sleeping.day = day;
}
function skipSleep() {
  if (!sleeping || sleeping.t < VIS.sleep.armMs) return;
  if (!sleeping.applied) applySleep();
  sleeping.sunUp = true; sleeping.t = TUNING.SLEEP_MS; syncGarden();   // a press wakes the cat now: the night fades out at its usual speed
}
function animateSleep(dtMs) {
  if (!sleeping) return;
  const ms = TUNING.SLEEP_MS, S = VIS.sleep;
  sleeping.t += dtMs;
  if (!sleeping.applied && sleeping.t >= ms * S.in) applySleep();
  const dark = sleeping.t < ms * (S.in + S.hold);
  if (sleeping.applied && !sleeping.sunUp && sleeping.t >= ms * (S.in + S.hold * 0.5)) {   // the moon gives way to the sun and the new day's number
    sleeping.sunUp = true; nightMoon.hidden = true; nightDay.textContent = '☀️ ' + sleeping.day; sfx.morning(); syncGarden(); catBody.userData.sleep = 0;   // morning: the garden shows what grew
  }
  nightOpacity += ((dark ? 1 : 0) - nightOpacity) * Math.min(1, dtMs / 1000 * S.fadeEase);
  nightEl.style.opacity = nightOpacity.toFixed(3);
  if (sleeping.t >= ms && nightOpacity < 0.02) { sleeping = null; nightEl.hidden = true; }
}
window.addEventListener('pointerdown', () => skipSleep(), { capture: true });
window.addEventListener('keydown', (e) => { if (!e.repeat) skipSleep(); }, { capture: true });

// --------------------------------------------------------------- hearts ---
// The one currency: a counter at the top left (clear of the World's clock bar), and hearts that
// fly from the basket to it when the pocket is emptied.
const heartsEl = document.createElement('div');
heartsEl.className = 'hearts'; heartsEl.setAttribute('aria-label', 'Hearts');
const heartsIcon = document.createElement('span'); heartsIcon.className = 'icon'; heartsIcon.textContent = VIS.hearts.icon;
const heartsNum = document.createElement('span'); heartsNum.className = 'num';
heartsEl.append(heartsIcon, heartsNum);
document.body.appendChild(heartsEl);
let heartsShown = state.hearts, flying = 0;
function renderHearts() { heartsNum.textContent = String(Math.round(heartsShown)); if (todayUi) todayUi.layout(); }   // the jobs button sits beside the hearts on a wide screen
function bumpHearts() { heartsEl.classList.remove('bump'); void heartsEl.offsetWidth; heartsEl.classList.add('bump'); }
function flyHearts(total, fromX, fromY) {
  const F = VIS.hearts.fly, n = Math.min(F.max, total), per = total / n, to = heartsIcon.getBoundingClientRect();
  const tx = to.left + to.width / 2, ty = to.top + to.height / 2;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'flyheart'; el.textContent = VIS.hearts.icon;
    el.style.left = fromX + 'px'; el.style.top = fromY + 'px';
    document.body.appendChild(el);
    flying++;
    const side = (i % 2 ? 1 : -1) * (20 + (i * 13) % 50);
    const a = el.animate([
      { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0.2 },
      { transform: `translate(calc(-50% + ${side}px), calc(-50% - ${F.arc}px)) scale(1.25)`, opacity: 1, offset: 0.35 },
      { transform: `translate(calc(-50% + ${tx - fromX}px), calc(-50% + ${ty - fromY}px)) scale(0.8)`, opacity: 1 },
    ], { duration: F.ms, delay: i * F.stagger, easing: 'ease-in-out', fill: 'both' });
    const done = () => { el.remove(); flying--; heartsShown = flying > 0 ? Math.min(state.hearts, heartsShown + per) : state.hearts; renderHearts(); bumpHearts(); sfx.heart(); };
    a.onfinish = done; a.oncancel = done;
  }
}
renderHearts();

// --------------------------------------------------------- today's jobs ---
// Phase 7 (rules todaysim.js, screen todayui.js): one picture board of jobs per real calendar day, drawn at the first load
// that day, checked on every island load and every save (each action saves). A job just done: a tick, a ding, a cheer.
// The button sits beside the hearts at every width; the sign by the house door opens the same board.
const realDay = () => todayOverride || dayOf();
const JOB_PICS = {
  plant: VIS.icons.plant, water: VIS.icons.water, crop: VIS.icons.harvest, fruit: VIS.fruitIcons.apple,
  bed: HOUSE_UI.icons.bed, toys: HOUSE_UI.icons.toy, cook: HOUSE_UI.icons.cook, dishes: HOUSE_UI.icons.wash, place: furnitureIcon('lamp', 40),
  bath: HOUSE_UI.icons.bath, laundry: HOUSE_UI.icons.washer,
  feed: CARE_ICONS.hay, drink: CARE_ICONS.bucket, brush: CARE_ICONS.brush, wash: CARE_ICONS.sponge, muck: CARE_ICONS.fork,
  help: '👋', swap: furnitureIcon('chair', 40), play: pairsIcon(40),
  'bug-home': bookPic('bugs', 'ladybird'), 'bug-stable': bookPic('bugs', 'grasshopper'),   // phase 8: catch a bug (a Home bug, a Stable bug)
};
const jobPic = (k) => (k === 'ride' ? saddleIcon(state.horse.saddle || 'plain') : JOB_PICS[k] || '?');
todayUi = makeTodayUI({
  pic: jobPic, heartsEl, word: (key) => wordFor(key),
  book: { icon: BOOK_ICON, open: () => openBook() },        // the picture book's button in the board's corner (phase 8)
  onOpen: () => {
    keys.clear(); pending = null; if (walker) walker.target = null;
    if (sayBoardFor !== state.today.day) { sayBoardFor = state.today.day; voice.say('v.today.board'); }   // once a day's board, the first look
  },
});
function checkToday() {
  if (!todayUi) return null;
  const r = refreshToday(state, ltw.child && ltw.child.level, realDay(), (ltw.child && ltw.child.id) || '', TUNING);
  if (r.ticked.length) { sfx.tick(); voice.say('v.today.job'); }
  if (r.finished) { voice.say('v.today.present', { queue: true }); presents.syncBox(); }   // the last job ticked: a box by the house door (slice 2)
  renderToday();
  return r;
}
// The button and the board: the jobs, and the presents' state (a box waiting, the five boxes toward the big present).
function renderToday() { if (todayUi) todayUi.render(state.today, { waiting: presentsWaiting(state), filled: boxesFilled(state, TUNING), every: TUNING.TODAY.BIG_EVERY }); }
function openToday() { if (picking()) picking().close(true); todayUi.open(); }

// ---------------------------------------------------------- picture book ---
// Phase 8, slice 3 (rules booksim.js, screen bookui.js): four pages, opened from the book stand in the house and from the
// button on today's board (the board closes; closing the book is back on the island). The World's clock rests while it is open.
const BOOK_PAGES = [
  { id: 'bugs', tab: bookPic('bugs', 'ladybird') }, { id: 'fish', tab: bookPic('fish', 'orange') },
  { id: 'garden', tab: ITEM_ICONS.carrot }, { id: 'friends', tab: friendIcon('quokka'), counts: false },   // a friend is met once: no count
].map((p) => ({ ...p, ids: bookIds(p.id, TUNING) }));
const bookEntryPic = (page, id) => (page === 'bugs' || page === 'fish' ? bookPic(page, id)
  : page === 'garden' ? `<span class="emoji">${ITEM_ICONS[id] || '?'}</span>` : id === 'horse' ? coatIcon(state.horse.coat || COATS[0]) : friendIcon(id));
bookUi = makeBookUI({
  pages: BOOK_PAGES, pic: bookEntryPic, count: (page, id) => (state.book[page] && state.book[page][id]) || 0, word: (key) => wordFor(key),
  onOpen: () => { keys.clear(); pending = null; if (walker) walker.target = null; },
});
function openBook() {
  if (picking()) picking().close(true);
  todayUi.close();
  bookUi.open();
  const o = openBookRule(state, TUNING);                    // the first open is saved; a page already full (the back-fill) pays now
  if (o.first) { persist(); voice.say('v.book'); }
  if (o.paid.length) bugs.showPages(givePages(o.paid));
}
if (checkToday()?.drew) persist();                        // a fresh board is saved at once
ltw.setPausePanel(() => pausePanel({ ...grownUpsList(state, TUNING), book: bookTotals(state, TUNING) }));   // for grown-ups (slice 4): today's jobs in plain words on the World's pause screen

// ------------------------------------------------------------- pocket bar ---
// Slots along the bottom: an icon each, a big number when a kind stacks. Same-kind fruit share a slot.
const pocketEl = document.createElement('div');
pocketEl.className = 'pocket'; pocketEl.setAttribute('aria-label', 'Pocket');
const slotEls = [];
for (let i = 0; i < SLOTS; i++) {
  const el = document.createElement('div'); el.className = 'slot';
  const icon = document.createElement('span'); icon.className = 'icon';
  const n = document.createElement('span'); n.className = 'n';
  el.append(icon, n); pocketEl.appendChild(el); slotEls.push({ el, icon, n, k: '', c: 0 });
}
document.body.appendChild(pocketEl);
function renderPocket() {
  slotEls.forEach((s, i) => {
    const it = state.pocket[i], k = it ? it.k : '', c = it ? it.n : 0;
    if (k === s.k && c === s.c) return;
    const grew = c > s.c || k !== s.k;
    s.k = k; s.c = c;
    s.icon.textContent = it ? ITEM_ICONS[it.k] || '?' : '';
    s.n.textContent = c > 1 ? String(c) : '';
    s.el.classList.toggle('filled', !!it);
    if (grew && it) { s.el.classList.remove('bump'); void s.el.offsetWidth; s.el.classList.add('bump'); }
  });
}
function layoutPocket() {
  const P = VIS.pocketUi, W = window.innerWidth, narrow = W < P.narrow;
  const avail = narrow ? W - 24 : W - 2 * P.handClear;
  const fit = (cols) => Math.floor((avail - 24 - (cols - 1) * P.gap) / cols);
  const cols = fit(SLOTS) >= P.minRow ? SLOTS : Math.ceil(SLOTS / 2);       // one row when the slots stay big enough, else two
  const slot = Math.max(P.minSlot, Math.min(P.slot, fit(cols)));
  pocketEl.style.setProperty('--cols', cols); pocketEl.style.setProperty('--slot', slot + 'px');
  pocketEl.style.setProperty('--gap', P.gap + 'px');
  // under the hand button on a narrow screen: lift the button above the bar
  handBtn.style.bottom = narrow ? `calc(${pocketEl.offsetHeight + 28}px + env(safe-area-inset-bottom))` : '';
}
let fullCoolMs = 0, headShakeMs = 0;
function pocketFull() {
  if (fullCoolMs > 0) return;
  fullCoolMs = VIS.fullPocket.coolMs; headShakeMs = VIS.fullPocket.shakeMs;
  sfx.no(); voice.say('v.full');
  pocketEl.classList.remove('shake'); void pocketEl.offsetWidth; pocketEl.classList.add('shake');
}

// ----------------------------------------------------------------- camera ---
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let portrait = false;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  canvasBox = null;                                   // the canvas's box is read again at the next toScreen
  renderer.setSize(w, h, false);
  setOutlineSize(w, h);
  if (lens) lens.size(w, h);
  arcade.size(renderer.domElement.width, renderer.domElement.height);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  portrait = h > w;
  layoutPocket();
}
window.addEventListener('pagehide', () => persist());
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
window.addEventListener('resize', resize);
resize();
renderPocket();
let overview = 0;             // test hook only: a camera this high over the island's middle, looking straight down (whole-island pictures)
const nearestDock = () => (isl.docks || []).reduce((a, d) => (!a || Math.hypot(d.x - walker.x, d.z - walker.z) < Math.hypot(a.x - walker.x, a.z - walker.z) ? d : a), null);   // Home Isle has two docks (phase 5): the camera leans out to the nearer
// The view turned round the cat with a pad's right stick (outdoors, on foot). `turn` = how far, in radians: 0 looks north, as every
// island is laid out. A click of the stick swings it back; so do riding, brushing, fishing and a place opening, which are staged from
// the south, and a new island starts at 0. The camera is carried round at once (never by the slow follow), so the cat stays put on screen.
let turn = 0, turnHome = false;
function turnView(dt) {
  if (isl.data.indoor || overview) { turn = 0; return; }
  const staged = ride.on || brushOn || games.fishing.on || openings.focus || village.focus || (story && story.focus), by = staged || modalUp() ? 0 : pad.lookX();
  if (pad.pressed('rs') || staged) turnHome = true; else if (by) turnHome = false;
  const was = turn;
  if (turnHome) { turn *= Math.exp(-VIS.cam.turnBack * dt); if (Math.abs(turn) < 0.004) { turn = 0; turnHome = false; } } else turn -= by * VIS.cam.turn * dt;
  if (turn > Math.PI) turn -= 2 * Math.PI; else if (turn < -Math.PI) turn += 2 * Math.PI;          // so the way back is never the long way round
  const d = turn - was; if (!d) return;
  const x = camera.position.x - walker.x, z = camera.position.z - walker.z, c = Math.cos(d), n = Math.sin(d);
  camera.position.x = walker.x + x * c + z * n; camera.position.z = walker.z + z * c - x * n;
}
// What the stick or the arrows ask for, as seen on screen -> on the island.
const asSeen = (x, z) => (turn ? [x * Math.cos(turn) + z * Math.sin(turn), z * Math.cos(turn) - x * Math.sin(turn)] : [x, z]);
function aimCamera(dt, snap = false) {
  if (snap) turn = 0; else turnView(dt);
  const sn = Math.sin(turn), cs = Math.cos(turn);
  if (overview) { camera.position.set(0, overview, 0.01); camera.lookAt(0, 0, 0); return; }
  if (isl.data.indoor) { aimHouse(dt, snap); return; }
  const up = portrait ? VIS.cam.portraitUp : VIS.cam.up, back = portrait ? VIS.cam.portraitBack : VIS.cam.back;
  const D = VIS.cam, dock = nearestDock(), lean = dock ? D.dockLean * Math.max(0, Math.min(1, (D.dockFar - Math.hypot(dock.x - walker.x, dock.z - walker.z)) / (D.dockFar - D.dockNear))) : 0;
  const pick = portrait && (coats.isOpen || saddles.isOpen) ? HORSE_VIS.pickerLean : 0;     // on a tall screen the coat row covers the middle: lean back so the horse shows above it
  if (ride.on && horse) {                                               // riding: the camera follows the horse round the trail
    const R = RIDE_VIS.cam, ru = portrait ? R.portraitUp : R.up, rb = portrait ? R.portraitBack : R.back, hx = horse.sim.x, hz = horse.sim.z, yaw = ride.camYaw() + turn, bx = Math.sin(yaw) * rb, bz = Math.cos(yaw) * rb;
    camPos.set(hx + bx, groundY(hx, hz) + ru, hz + bz);
    camera.position.lerp(camPos, snap ? 1 : Math.min(1, dt * VIS.cam.follow));
    look.set(camera.position.x - bx, camera.position.y - ru + VIS.cam.look, camera.position.z - bz);
    camera.lookAt(look);
    sun.position.set(hx + VIS.sunDir[0] * 60, VIS.sunDir[1] * 60, hz + VIS.sunDir[2] * 60);
    sun.target.position.set(hx, 0, hz);
    return;
  }
  if (brushOn) {                                                        // brushing: the camera comes in on the horse (same slope, so the view does not tip)
    const B = CARE_VIS.brushCam, bu = portrait ? B.portraitUp : B.up, bb = portrait ? B.portraitBack : B.back;
    camPos.set(horse.sim.x + bb * sn, groundY(horse.sim.x, horse.sim.z) + bu, horse.sim.z + bb * cs);
    camera.position.lerp(camPos, snap ? 1 : Math.min(1, dt * VIS.cam.follow));
    look.set(camera.position.x - bb * sn, camera.position.y - bu + VIS.cam.look, camera.position.z - bb * cs);
    camera.lookAt(look);
    return;
  }
  const fc = games.fishing.cam(portrait);                              // fishing (phase 6): on the pier's end and the water beyond
  if (fc) {
    camPos.set(fc.x + fc.back * sn, fc.y + fc.up, fc.z + fc.back * cs);
    camera.position.lerp(camPos, snap ? 1 : Math.min(1, dt * VIS.cam.follow));
    look.set(camera.position.x - fc.back * sn, camera.position.y - fc.up + fc.look, camera.position.z - fc.back * cs);
    camera.lookAt(look);
    sun.position.set(fc.x + VIS.sunDir[0] * 60, VIS.sunDir[1] * 60, fc.z + VIS.sunDir[2] * 60);
    sun.target.position.set(fc.x, 0, fc.z);
    return;
  }
  const fx = openings.focus || village.focus || (story && story.focus);                                             // a critter moving in (phase 5): the camera turns to its plot for a moment
  const nr = (fx && fx.near) || 1;                                      // the story may come nearer: every length alike, so the view does not tip
  if (fx) camPos.set(fx.x + back * nr * sn, groundY(fx.x, fx.z) + up * nr, fx.z + back * nr * cs);
  else { const far = back + lean * Math.max(0, cs) + pick; camPos.set(walker.x + far * sn, groundY(walker.x, walker.z) + up, walker.z + far * cs); }
  const k = snap ? 1 : Math.min(1, dt * VIS.cam.follow);
  camera.position.lerp(camPos, k);
  look.set(camera.position.x - back * nr * sn, camera.position.y - (up - VIS.cam.look) * nr, camera.position.z - back * nr * cs);
  camera.lookAt(look);
  // the sun's shadow box follows the cat
  sun.position.set(walker.x + VIS.sunDir[0] * 60, VIS.sunDir[1] * 60, walker.z + VIS.sunDir[2] * 60);
  sun.target.position.set(walker.x, 0, walker.z);
}
// The house: a fixed camera on the cut-away front (islands/house.js `cam`): one slope, as far back as it needs to fit
// the rooms across (and deep), never nearer than minD or further than maxD. A tall screen stops at maxD and pans
// along the rooms after the cat instead. The stove and the sink bring it in close (housegame.js focus).
const houseLook = new THREE.Vector3();
function aimHouse(dt, snap) {
  const C = isl.data.cam, f = openings.focusIn || visit.focus || floor().focus(), len = Math.hypot(C.up, C.back), Y = HOUSE_VIS.floorY;
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
  let d, lx = C.look.x, ly = Y + C.look.y, lz = C.look.z;
  if (f) { d = f.d; lx = f.x; ly = Y + f.y; lz = f.z; } else {
    d = Math.max(C.minD, Math.min(C.maxD, Math.max(C.fitW / 2 / Math.tan(hf), C.fitD / 2 / Math.tan(vf))));
    const room = C.fitW / 2 - d * Math.tan(hf);
    if (room > 0) lx = Math.max(-room, Math.min(room, walker.x));
  }
  const k = snap ? 1 : Math.min(1, dt * VIS.cam.follow);
  camPos.set(lx, ly + C.up / len * d, lz + C.back / len * d);
  camera.position.lerp(camPos, k);
  look.set(lx, ly, lz);
  if (snap) houseLook.copy(look); else houseLook.lerp(look, k);
  camera.lookAt(houseLook);
  sun.position.set(walker.x + VIS.sunDir[0] * 60, VIS.sunDir[1] * 60, walker.z + VIS.sunDir[2] * 60);
  sun.target.position.set(walker.x, 0, walker.z);
}
aimCamera(0, true);

// --------------------------------------------------------- quality guard ----
let slowMs = 0, quality = 0, calmMs = 0;
function guard(dtMs) {
  if (dtMs > 1000) return;             // a hidden tab, not a slow frame
  if (loading && models && props.length && props.every((q) => q.popMs >= VIS.pop.ms)) dropLoading();
  calmMs = props.length && props.every((q) => q.popMs >= VIS.pop.ms) && !(look3 && look3.busy()) ? calmMs + dtMs : 0;
  if (calmMs < 1500) { slowMs = 0; return; }   // an island still loading or popping up is slow for a moment on any machine
  if (1000 / Math.max(1, dtMs) < VIS.minFps) slowMs += dtMs; else slowMs = Math.max(0, slowMs - dtMs);
  if (slowMs < 2000 || quality >= 2) return;
  slowMs = 0; quality++;
  if (quality === 1) { pixelRatio = 1; renderer.setPixelRatio(1); resize(); }
  if (quality === 1 && lens) lens.off();
  if (quality === 2) { renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); }
}

// ----------------------------------------------------------------- motion ---
// Elastic ease for the pop: overshoots, then settles at 1.
const popEase = (k) => (k >= 1 ? 1 : 1 + (VIS.pop.overshoot + 1) * Math.pow(k - 1, 3) + VIS.pop.overshoot * Math.pow(k - 1, 2));
function animateProps(dtMs, dt, t) {
  const W = VIS.wobble;
  for (const q of props) {
    let s = 1;
    if (q.popMs < VIS.pop.ms) { if (!crossing.hold) q.popMs += dtMs; s = Math.max(0.001, popEase(Math.max(0, q.popMs) / VIS.pop.ms)); }
    q.pivot.scale.setScalar(s);
    if (q.crown && q.crownT !== undefined && q.crownT < 1) { q.crownT = Math.min(1, q.crownT + dtMs / VIS.sleep.fillMs); q.crown.scale.setScalar(Math.max(0.001, popEase(q.crownT))); } else if (q.crown && q.crown.scale.x !== 1) q.crown.scale.setScalar(1);
    if (q.wobbly) {
      // a nudge the moment the cat walks into the trunk; then a damped spring
      const dx = q.p.x - walker.x, dz = q.p.z - walker.z, d = Math.hypot(dx, dz);
      const touching = d < q.p.r + TUNING.CAT_R + W.reach && walker.speed > 1;
      if (touching && !q.touching) { q.wobV += W.kick * 10; q.wx = dx / (d || 1); q.wz = dz / (d || 1); }
      q.touching = touching;
      q.wobV += (-W.spring * q.wob - W.damp * q.wobV) * dt;
      q.wob += q.wobV * dt;
      q.pivot.rotation.x = q.wob * q.wz * 0.25;
      q.pivot.rotation.z = -q.wob * q.wx * 0.25;
    } else if (q.sways) {
      q.pivot.rotation.z = Math.sin(t * VIS.sway.speed + q.i * 1.7) * VIS.sway.flower;
    } else if (q.p.kind === 'dock') animateDock(q.owned, t);
  }
}

// A garden square's hand picture follows its state: empty = plant, dry = water, grown = harvest.
function squareIcon(t) {
  if (t.act !== 'plant') return '';
  const s = state.garden[t.id];
  return s === 'empty' ? VIS.icons.plant : isGrown(s) ? VIS.icons.harvest : VIS.icons.water;
}
function updateMarker(t) {
  const busy = handMode();
  marker.visible = !!target && !busy && !(floor() && floor().admiring);                  // the arrow would sit on the patches, the board or the dish
  const icon = story && story.busy ? story.icon() : ride.on ? ride.icon() || VIS.icons.idle : games.fishing.on ? games.fishing.icon() || VIS.icons.idle : brushOn ? (brushMode === 'wash' ? CARE_ICONS.sponge : CARE_ICONS.brush) : floor().busy ? (floor().tool() || {}).icon || VIS.icons.idle : target ? (story && story.icon(target)) || visit.icon(target) || (isl.data.indoor && (decor.icon(target) || paws.icon(target) || floor().icon(target))) || reefIsle.icon(target) || squareIcon(target) || careIcon(target) || village.icon(target) || swap.icon(target) || games.icon(target) || (target.act === 'carry' && whale.icon(target)) || presents.icon(target) || arcade.icon(target) || bugs.icon(target) || VIS.icons[target.act] || VIS.icons.idle : VIS.icons.idle;
  if (icon !== handIcon) { handIcon = icon; if (icon[0] === '<') handBtn.innerHTML = icon; else handBtn.textContent = icon; }   // a picture drawn in code (svg) or an emoji
  const work = brushOn && curB() ? { k: curB().clean.reduce((a, c) => a + Math.min(1, c), 0) / curB().clean.length } : floor().busy ? floor().tool() : null;   // a job done by holding: how much of it is done
  const hold = !!work && work.k !== undefined, down = heldKeys.size > 0 || handHeld || pad.held('a');
  handBtn.classList.toggle('hold', hold); handBtn.classList.toggle('down', hold && down);
  if (hold) handBtn.style.setProperty('--done', Math.round(work.k * 100) + '%');
  handBtn.classList.toggle('idle', !target && !busy);
  handBtn.classList.toggle('pulse', !!target || busy);
  if (!target || busy) return;
  const M = VIS.marker;
  marker.position.set(target.x, groundY(target.x, target.z), target.z);
  markerRing.position.y = target.act === 'plant' ? VIS.garden.ringLift : 0.08;   // above the soil, not buried in it
  markerArrow.position.y = (target.q.cropTop || target.q.top) + M.lift + Math.abs(Math.sin(t * M.speed)) * M.bounce;
  markerRing.scale.setScalar((target.q.p.ring || (target.q.p.r || 1) + M.ringPad) * (1 + 0.06 * Math.sin(t * M.speed * 0.8)));
}

// ------------------------------------------------------------------ sound ---
// Soundstage 2a: a footstep on each stride's landing (the cat hops once per VIS.hop.stride), by what it walks on; the
// place's beds (asleep: crickets); the ears on the cat, facing the way the camera looks (audio.js listen).
const ears = new THREE.Vector3();
let stepWalker = null, landed = 0, placesKey = '';
function soundStep(dtMs) {
  const night = !!(sleeping && !sleeping.sunUp), bedtime = isl.data.indoor && bedtimeBegun(state);
  const key = isl.id + (night ? ':night' : '') + (bedtime ? ':bedtime' : '');
  if (key !== placesKey) { placesKey = key; setPlaces(placesFor(isl, { asleep: night, bedtime }), isl); }
  const land = Math.floor(walker.walked / VIS.hop.stride);
  if (walker !== stepWalker) { stepWalker = walker; landed = land; }                 // a new island: its walker starts afresh
  else if (land !== landed) { landed = land; if (!ride.on && walker.speed > 0.5) footstep(surfaceAt(isl, walker.x, walker.z)); }
  camera.getWorldDirection(ears);
  listen(cat.position, ears, dtMs);
}

// ------------------------------------------------------------------ frame ---
let last = performance.now(), t = 0, moveBlend = 0, saveMs = 0;
const NO_INPUT = { pressed: false, held: false, back: false, padMove: 0 };
let houseIn = NO_INPUT;
function frame(now) {
  requestAnimationFrame(frame);
  const dtMs = now - last; last = now;
  guard(dtMs);
  const dt = Math.min(0.05, Math.max(0, dtMs / 1000));
  pad.poll();
  const stop = ltw.frame(!(bookUi && bookUi.isOpen));                         // the clock rests while the picture book is open (VILLAGE-PLAN: false in the book)
  if (!stop) {
    t += dt;
    let mx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
    let mz = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
    if (!mx && !mz) { mx = pad.axisX(); mz = pad.axisY(); }
    if (sleeping || crossing.active || fade.active) { mx = 0; mz = 0; actions.length = 0; }
    const fishing = games.fishing.on, wantMove = !!(mx || mz);
    if (modalUp()) { mx = 0; mz = 0; }                        // the cat stands still while a picker is up, and while it brushes (fishing: a walk key leaves the pier)
    animateHorse(dt, dtMs, t);                                            // before the cat: the horse is a solid it walks round
    if (pending && pending.live && walker.target) walker.target = settle(...approach(pending), walker.layout, isl.T);   // a tapped horse may amble on: keep walking to where it is now
    stepAsideOn(dtMs, mx || mz); showOffOn(dtMs, mx || mz);
    if (!ride.on && !aside) walker.step(dt, ...asSeen(mx, mz));                               // riding: the cat is on the horse (ridegame.js places it)
    if (mx || mz) pending = null;

    // the action button: what is in front of the cat, and what a press does
    const here = { x: walker.x, z: walker.z, heading: walker.heading };
    target = ride.on || fishing || presents.busy || arcade.busy || bugs.busy || openings.busy ? null : pending && activeThings().includes(pending) ? pending : pickTarget(here, activeThings(), isl.T);
    bugs.near(target);                                                   // once a page: the first bug in reach says try the net
    if (target && target.act === 'shake') voice.say('v.tree');           // once a visit: the first fruit tree the cat stands by
    if (target && target.act === 'horse' && state.horse.coat) voice.say('v.horse.hi');   // once a visit: the horse is glad to see the child
    if (target && target.act === 'plant' && squareIcon(target) === VIS.icons.water) voice.say('v.water.' + dayVariant());   // once a visit: the first planted square that needs water
    if (t > VIS.crops.grownAfter && Object.values(state.garden).some(isGrown)) voice.say('v.grown.' + dayVariant());         // once a visit: a crop is ready
    if (openings.busy) {                                                    // a place is opening: any press goes back to the cat
      if (actions.length || pad.pressed('a') || pad.pressed('b')) openings.skip();
      actions.length = 0;
    } else if (story && story.busy) {                                       // a moment of the story: any press goes on
      if (actions.length || pad.pressed('a') || pad.pressed('b')) story.skip();
      else if (story.words.isOpen) { if (pad.pressed('left')) story.words.move(-1); else if (pad.pressed('right')) story.words.move(1); else if (pad.pressed('up') || pad.pressed('down')) story.words.read(); }
      actions.length = 0;
    } else if (reefIsle.busy) {                                             // asleep in the Queen's bed: any press or step gets up
      if (actions.length || pad.pressed('a') || pad.pressed('b') || wantMove) reefIsle.wake();
      actions.length = 0;
    } else if (ride.on) {                                                   // riding: every press is the ride's (trot, walk, jump)
      if (actions.length || pad.pressed('a')) ride.press();
      actions.length = 0;
    } else if (fishing) {                                                   // fishing (phase 6): a press casts or pulls; B or a walk key goes back to the foot
      if (actions.length || pad.pressed('a')) games.fishing.press();
      if (pad.pressed('b')) games.fishing.leave();
      games.fishing.moving(wantMove);
      actions.length = 0;
    } else if (presents.busy || bugs.busy || arcade.busy) {                                // on the swing or the slide (phase 7), the net's swing (phase 8): it runs its course
      actions.length = 0;
    } else if (bookUi.isOpen) {                                             // the picture book is open (phase 8): the pad turns its pages
      bookUi.padStep(pad);
      actions.length = 0;
    } else if (todayUi.isOpen) {                                            // today's board is up (phase 7): A or B closes it
      if (pad.pressed('a') || pad.pressed('b')) todayUi.close();
      actions.length = 0;
    } else if (picking()) {                                                 // a picker is up (seeds, coats): the pad moves along the row, A chooses, B closes
      picking().padStep(pad, actions.length > 0);
      actions.length = 0;
    } else if (brushOn) {                                                   // brushing is a hold, not a press
      stepBrush(dt, dtMs, t);
      actions.length = 0;
    } else if (floor().busy) {                                                // the stove, the sink, the story: house.step takes the presses
      houseIn = { pressed: actions.length > 0 || pad.pressed('a'), held: heldKeys.size > 0 || handHeld || pad.held('a'), back: pad.pressed('b'), padMove: pad.pressed('left') || pad.pressed('up') ? -1 : pad.pressed('right') || pad.pressed('down') ? 1 : 0 };
      actions.length = 0;
    } else if (games.busy) {                                                // a Games Isle board is up: the pad moves its yellow box, A turns, B leaves
      games.input({ pressed: actions.length > 0 || pad.pressed('a'), back: pad.pressed('b'), dx: pad.pressed('left') ? -1 : pad.pressed('right') ? 1 : 0, dy: pad.pressed('up') ? -1 : pad.pressed('down') ? 1 : 0 });
      actions.length = 0;
    } else if (pad.pressed('a')) actions.push('act');
    if ((sleeping || crossing.active) && ['a', 'b', 'x', 'y', 'lb', 'rb', 'start'].some((n) => pad.pressed(n))) { skipSleep(); crossing.skip(); }
    if (actions.length && !picking()) {
      actions.length = 0;
      const t = pickTarget(here, activeThings(), isl.T);
      if (t) act(t); else sfx.no();
    }
    if (state.ground.length && fruitHere()) {
      const r = pickUp(state, walker.x, walker.z, SLOTS, isl.T, (f) => { const e = groundFruit.get(f); return !e || e.t >= 1; });
      for (const f of r.got) { const e = groundFruit.get(f); if (e) e.dying = 0; findGarden(state, f.k); }   // each fruit picked up: the Garden page (phase 8)
      if (r.got.length) bookFound('garden');
      if (r.got.length) { sfx.pop(); persist(); renderPocket(); }
      if (r.full) pocketFull();
    }
    if (fullCoolMs > 0) fullCoolMs -= dtMs;
    if (pending && !walker.target) { const t = pending, ready = reachOf(t) && activeThings().includes(t); pending = null; if (ready) act(t); }

    // cat: hop per stride with squash on landing, breathing when still
    const moving = Math.min(1, walker.speed / TUNING.WALK_SPEED);
    moveBlend += (moving - moveBlend) * Math.min(1, dt * 10);
    const phase = (walker.walked / VIS.hop.stride) * Math.PI;
    const hop = Math.abs(Math.sin(phase));                       // 0 = feet down, 1 = top of the hop
    const sy = 1 + moveBlend * VIS.hop.squash * (hop - 0.4) + (1 - moveBlend) * VIS.breathe * Math.sin(t * 3);
    catBody.scale.set(catBase / Math.sqrt(sy), catBase * sy, catBase / Math.sqrt(sy));
    cat.position.set(walker.x, groundY(walker.x, walker.z) + hop * VIS.hop.height * moveBlend, walker.z);
    cat.rotation.y = walker.heading;
    if (headShakeMs > 0) { headShakeMs -= dtMs; const k = Math.max(0, headShakeMs / VIS.fullPocket.shakeMs); catBody.rotation.y = Math.sin(k * 26) * VIS.fullPocket.shakeAngle * k; } else catBody.rotation.y = 0;
    animateCatRound(catBody, t, phase, moveBlend);
    ride.placeCat();                                                        // riding: on the saddle (or hopping up or down)
    games.fishing.placeCat();                                               // fishing: on the pier's end (or trotting out or back)
    presents.placeCat(dtMs);                                                // on the swing or the slide (phase 7)
    arcade.placeCat(dtMs);                                                  // into the arcade machine's screen, and out of it
    reefIsle.placeCat(dtMs);                                                // into the Queen's bed, and out of it
    visit.placeCat();                                                       // joining in with a friend: on the bed beside it
    if (look3) crossing.placeCat();                                         // in the boat, or hopping in or out of it
    soundStep(dtMs);                                                        // footsteps, the place's beds, the ears on the cat

    animateProps(dtMs, dt, t);
    animateGarden(dtMs, t);
    animateWater(dtMs);
    animateHarvest(dtMs);
    animateCare(dt, dtMs, t);
    ride.step(dt, dtMs, t);
    floor().step(dt, dtMs, t, houseIn); houseIn = NO_INPUT;
    visit.step(dt, dtMs, t);
    if (story) story.step(dt, dtMs, t);
    decor.step(dt, dtMs);                                                   // the furniture landing, turning; the chest's lid; the free squares' rings
    paws.step(dt, dtMs);
    fade.step(dtMs);
    isl.foam.scale.setScalar(1 + Math.sin(t * VIS.waves.speed) * VIS.waves.foam);
    if (isl.planting) isl.planting.userData.step(t, walker, portrait, turn);
    for (const c of clouds.children) { c.position.x += c.userData.drift * dt; if (c.position.x > 140) c.position.x = -140; }
    if (ringMs > 0) { ringMs -= dtMs; ring.material.opacity = Math.max(0, ringMs / VIS.tapRing.ms) * 0.8; ring.scale.setScalar(VIS.tapRing.size * (1.4 - ring.material.opacity * 0.5)); }
    saveMs += dtMs;
    if (saveMs >= TUNING.SAVE_MS) { saveMs = 0; if (savedAt !== placeKey()) saveOnly(); }
    animateFruit(dtMs, t);
    animateSleep(dtMs);
    updateMarker(t);
    if (look3 && crossing.active) marker.visible = false;
    aimCamera(dt, !!look3 && crossing.active);       // a look's crossing films it from there
    animateBoat(dtMs);                               // after the camera: the bubble follows the boat on screen
    openings.step(dtMs);                             // a place that has just opened: the camera on it, its boat's sail going up
    if (isl.id === 'village') cafe.outside(t);
    if (isl.id === 'games') { whale.outside(t); arcade.outside(t); }
    village.step(dt, dtMs, t, walker, target);       // after the camera too: the request bubbles follow the residents
    swap.step(dt, dtMs, t, walker);                  // the buddy cat at the swap stall, its hops and sparkles
    games.step(dt, dtMs);                            // a station's sparkle when a round ends (phase 6)
    reefIsle.step(dt, dtMs);                         // the corals that move as they sound, the rings
    reef.step(dtMs);                                 // the row of corals after a present, the piece on its way to the boat
    presents.step(dt, dtMs, t);                      // after the camera: the box, the gifts, the playground, the pointer over the way to the next job (phase 7)
    bugs.step(dt, dtMs, t);                          // after the camera too: the bugs, the net, a catch held up, the New! pop over the cat (phase 8)
  }
  if (look3) { if (!stop && !crossing.active) look3.near(isl.docks, walker.x, walker.z, (to) => canSail(state, to, isl.T, openEvery)); look3.tend(); }   // the next island is made while the cat walks to its boat
  drawView();
}
let squares = null;                // what the last frame cost, while the world is made of pixels
function drawView() {
  const sea = look3 && crossing.view;
  squares = sea ? arcade.draw(sea.scene, sea.camera, 0) : arcade.draw(scene, camera, camera.position.distanceTo(cat.position));
  if (squares) return;
  if (sea) lens.draw(sea.scene, sea.camera, sea.y);
  else if (lens) lens.draw(scene, camera, Math.max(0.3, Math.min(0.7, projV.set(walker.x, groundY(walker.x, walker.z) + 0.8, walker.z).project(camera).y * 0.5 + 0.5)));
  else renderer.render(scene, camera);
}
requestAnimationFrame(frame);

if (new URLSearchParams(location.search).has('test')) {
  window.__village = Object.defineProperties({}, {
    walker: { get: () => walker },
    target: { get: () => (target ? { id: target.id, act: target.act } : null) },
    things: { get: () => (isl.things || []).map((t) => ({ id: t.id, act: t.act, x: t.x, z: t.z, top: t.q && t.q.top })) },
    pressAct: { value: () => { actions.push('act'); } },
    state: { get: () => JSON.parse(JSON.stringify(state)) },
    sleeping: { get: () => !!sleeping },
    setGarden: { value: (g) => { Object.assign(state.garden, g); syncGarden(true); } },   // a test sets squares directly, to look at any stage
    watering: { get: () => !!water },
    seeds: { get: () => ({ open: seeds.isOpen, idx: seeds.idx, count: seeds.els.length }) },
    coats: { get: () => ({ open: coats.isOpen, idx: coats.idx, count: coats.els.length }) },
    saddles: { get: () => ({ open: saddles.isOpen, idx: saddles.idx, count: saddles.els.length, worn: horse ? horse.saddleId : null, shown: !!(horse && horse.saddle && horse.saddle.visible), onStand: props.some((q) => q.p.kind === 'saddleStand' && q.owned.userData.saddle && q.owned.userData.saddle.visible) }) },   // the saddle picker, the saddle the horse has on now (tried or chosen), the stand's saddle
    horse: { get: () => (horse ? { x: horse.sim.x, z: horse.sim.z, heading: horse.sim.heading, greeting: horse.sim.greeting, moving: horse.sim.speed > 0, coat: horse.coat, nuzzling: horse.nuzzleMs > 0, top: horse.thing.q.top } : null) },
    care: { get: () => ({ holding, action: horse ? horseAction(state, holding, isl.T) : null, eating: !!eating, pouring: !!pour, rinsing: !!rinse, stall: { ...state.horse.stall, ...stall.test }, drinking: !!horse && horse.sim.drinking, called: !!horse && !!horse.sim.called, bond: bond.value, bondShowing: bond.showing }) },   // looking after the horse: what the paw holds, what a press at the horse would do, the shows in progress, the bond meter
    ride: { get: () => ride.test },
    openings: { get: () => openings.test },                                               // a place opening: which, how far, each boat's sail (0 down, 1 up)
    village: { get: () => ({ residents: JSON.parse(JSON.stringify(state.village.residents)), bubbles: village.bubbles(), busy: village.busy, growing: village.growing, hand: handIcon, solids: walker.layout.filter((p) => p.kind === 'residentSolid').map((p) => p.id) }) },   // Critter Village: who lives here, their requests, each bubble (pictures, how many filled), a hand-over in flight, the hand's picture
    decor: { get: () => decor.test },                                                     // decorating (phase 5): the paw's piece, what stands where, the chest's row, the turn/lift row, the free squares
    swap: { get: () => swap.test },
    games: { get: () => games.test },                                                     // Games Isle (phase 6): the board open, its cards, what is up and matched, the cursor, the save's games                                                       // the swap stall: the row open, its dim and ticked pieces, each price's pictures, the bag, the buddy
    board: { get: () => board.test },                                                     // the stall board and the bunting: the row, its dim colours, the colours open, rosettes hung, bunting drawn                                                       // the trail ride: phase, gait, how far, the log window, each log jumped or stepped
    brush: { get: () => ({ on: brushOn, mode: brushMode, at: horse && curB() ? curB().at : -1, clean: horse && curB() ? [...curB().clean] : [], held: heldKeys.size > 0 || handHeld || dragId !== null || pad.held('a') }) },
    patchPoints: { get: () => (horse && horse.patches ? horse.patches.meshes.map((m) => { m.getWorldPosition(patchAt); return toScreen(patchAt.x, patchAt.y, patchAt.z); }) : []) },   // where each dusty patch is on screen (a finger brushes there)
    troughLevel: { get: () => { const q = props.find((x) => x.p.kind === 'trough'); return q ? +q.owned.userData.water.position.y.toFixed(3) : null; } },
    sleepT: { get: () => (sleeping ? Math.round(sleeping.t) : -1) },
    sailing: { get: () => crossing.active },
    atSea: { get: () => !!crossing.atSea },                                               // a look's crossing: out at sea, between the islands
    sailT: { get: () => crossing.t },                                                     // the crossing's own clock, -1 when not sailing
    need: { get: () => ({ showing: needBubble.showing, ...needBubble.hearts }) },         // the hearts-needed bubble over the boat
    // the word planks under the dock signs (phase 7, slice 3): each one's word, its face's box on screen and the word's em size there (px)
    dockWords: { get: () => props.filter((q) => q.p.kind === 'dock').map((q) => { const d = q.owned.userData.word; if (!d) return { id: q.p.id, to: q.p.to, text: null };
      const r = canvas.getBoundingClientRect(), pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => { const v = d.face.localToWorld(new THREE.Vector3(sx * d.w / 2, sy * d.h / 2, 0)).project(camera); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; });
      const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
      return { id: q.p.id, to: q.p.to, text: d.text, rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, px: (y1 - y0) * d.frac }; }) },
    words: { get: () => [...document.querySelectorAll('.word')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e) => { const b = e.getBoundingClientRect(); return { text: e.textContent, px: parseFloat(getComputedStyle(e).fontSize), x: b.left, y: b.top, w: b.width, h: b.height, in: e.parentElement.className }; }) },
    shaking: { get: () => headShakeMs > 0 },                                              // the cat is shaking its head (a full pocket, a closed boat)
    setHearts: { value: (n) => { state.hearts = n; heartsShown = n; renderHearts(); } },  // a test sets the hearts directly, to stand either side of the boat's threshold
    catHead: { get: () => catHead() },                                                    // the top of the cat's head on screen
    tapPoints: { value: (id) => { const t = isl.things.find((x) => x.id === id), r = canvas.getBoundingClientRect(), base = groundY(t.x, t.z); return t.also.map((p) => { const v = new THREE.Vector3(p.x, base + p.h, p.z).project(camera); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }); } },   // where on screen a tap counts as a tap on a thing's extra places (a dock: its boat, its walkway)
    heartsShown: { get: () => ({ shown: Math.round(heartsShown), flying }) },
    groundMeshes: { get: () => [...groundFruit.values()].filter((e) => e.dying < 0).length },
    pending: { get: () => (pending ? pending.id : '') },                                  // the thing a tap is walking the cat to (acted on when it arrives)
    island: { get: () => isl.id },
    start: { get: () => ({ x: isl.T.START.x, z: isl.T.START.z }) },                       // the island's start point, so no test hard-codes a layout
    ashore: { get: () => inside(walker.x, walker.z, isl.T) },                             // the cat is on walkable ground of the island in view
    overview: { value: (h) => { overview = h; } },                                        // look straight down from height h (0 = the usual camera)
    loadIsland: { value: (id) => { loadIsland(id); return isl.id; } },
    house: { get: () => house.test },
    setStory: { value: (v, dish = null) => { Object.assign(state.story, v); state.reached.village = true; state.island = isl.id; if (dish) state.cafe.dish = dish; } },   // a test stands the story at any beat, with a dish in the paw
    storyShow: { get: () => story && story.test },                                                               // the story on screen (storygame.js)
    visit: { get: () => visit.test }, setVisit: { value: (v) => { Object.assign(state.visit, v); } },   // the friend who came to stay
    arcade: { get: () => arcade.test },                                                   // the arcade machine: in the pixels or not, the jump, how big the squares are
    turn: { get: () => turn },                                                            // how far the right stick has turned the view
    whale: { get: () => whale.test },                                                     // the wooden whale: the paw, what is in it, the ride
    press: { get: () => press.test },                                                     // the press house: the bed, the jumps, the sheet, what wears it
    cafe: { get: () => cafe.test },                                                       // the café: the pot, the dish, who sits there, the bubbles
    paws: { get: () => paws.test },                                                       // muddy paws, the prints on this floor, the broom in the paw
    upstairs: { get: () => upstairs.test },                                               // upstairs: the gates, the bath and teeth in progress                                                     // the chores in progress: toy in the paw, toys out, cooking, washing, story page, recipes
    fading: { get: () => fade.active },                                                   // going through a door
    heldBy: { get: () => Object.entries({ opening: openings.busy, brush: brushOn, room: floor().busy, ride: ride.on, games: games.busy, fishing: games.fishing.on, present: presents.busy, bugs: bugs.busy, visit: visit.busy, arcade: arcade.busy, nap: reefIsle.busy, picker: !!picking(), board: !!(todayUi && todayUi.isOpen), book: !!(bookUi && bookUi.isOpen) }).filter(([, on]) => on).map(([k]) => k).join(' ') || 'nothing' },   // what keeps the cat where it is
    scene: { get: () => scene }, renderer: { get: () => renderer }, camera3: { get: () => camera },
    objects: { get: () => { let n = 0; const cull = []; scene.traverse((o) => { n++; if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } }); renderer.render(scene, camera); for (const o of cull) o.frustumCulled = true; return { objects: n, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; } },
    modelsReady: { get: () => !!models && Object.keys(models).length === Object.keys(MODELS).length },
    popped: { get: () => props.length > 0 && props.every((q) => q.popMs >= VIS.pop.ms) },
    wobbling: { get: () => props.filter((q) => Math.abs(q.wob) > 0.01).length },
    draw: { get: () => ({ ...(squares ? squares : lens && lens.seen ? lens.seen : { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), quality }) },
    today: { get: () => ({ ...JSON.parse(JSON.stringify(state.today)), tally: { ...(state.tally || {}) }, ui: todayUi.test, realDay: realDay() }) },   // today's jobs (phase 7): the board, the tally, the button and the board on screen
    setDay: { value: (d) => { todayOverride = d; const r = checkToday(); persist(); return r; } },   // a test moves the real day on (a new board)
    openToday: { value: () => openToday() },
    reefIsle: { get: () => reefIsle.test },
    reef: { get: () => reef.test },                                                       // the reef: the row of corals, what is in the boats
    presents: { get: () => presents.test },                                              // today's presents (phase 7, slice 2): the box, the card, what is worn, the playground, the pointer
    book: { get: () => ({ ...bugs.test, book: JSON.parse(JSON.stringify(state.book)), bookOpened: state.bookOpened, tally: { ...(state.tally || {}) }, ui: bookUi.test }) },   // the picture book (phase 8): the bugs out, the net, the pop, the save's book
    moveBug: { value: (k, x, z) => bugs.moveForTest(k, x, z) },                          // a test stands a bug by the trough, a stall or a hut (phase 8)
    openBook: { value: () => openBook() },                                               // the picture book (phase 8, slice 3), as the stand or the board's button opens it
    setBasket: { value: (b) => { state.basket = { ...b }; renderBasket(); persist(); } },   // a test empties or fills the basket (a job's things spent elsewhere)
    screenOf: { value: (x, z, h = 0) => { const v = new THREE.Vector3(x, groundY(x, z) + h, z).project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; } },
  });
}
