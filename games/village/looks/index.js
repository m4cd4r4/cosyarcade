// Which look each island of Pebble Isle has, unless the address says ?look=old. game.js talks only to this file.
//   VIS, dress        what the game's own numbers and small things become, the same on every island
//   setUp(renderer)   once: tone, shadows and the lens
//   enter(id, ...)    each time an island is loaded: its skin and its light; gives back the look that moulds its big things, or
//                     null for an island that has none yet (it keeps its old shapes in soft clay)
//   night(dark, ...)  the lamp in the house is out (or back on): moonlight, and a dark sea outside
//   voyage(o)         the crossing between two islands (voyage.js)
//   photo, hearts     pictures of clay models in place of emoji (photo.js); the cards they lie on are laid by enter() (cards.js)
//   near, prepare, tend, prepared, busy, makeIsle   the next island, made ahead of time (ahead.js)
// A look (clay.js with clayhouse.js and clayup.js for its house, pressed.js with presshouse.js for its press house, felt.js, wood.js, reef.js) exports SKIN, LIGHT, kinds and makeIsle.
import * as THREE from '../../../vendor/three.module.js';
import { Lens } from '../../../shared/looks/lens.js';
import { room } from '../../../shared/looks/clay.js';
import { dress, setSkin, thinFur } from './dress.js';
import * as clay from './clay.js';
import * as house from './clayhouse.js';
import * as upstairs from './clayup.js';
import * as pressed from './pressed.js';
import * as press from './presshouse.js';
import * as felt from './felt.js';
import * as feltHome from './felthome.js';
import * as cafe from './feltcafe.js';
import * as wood from './wood.js';
import * as whale from './woodwhale.js';
import * as reef from './reef.js';
import * as coral from './coral.js';
import * as claySea from './clayvoyage.js';
import * as pressedSea from './pressedvoyage.js';
import * as feltSea from './feltvoyage.js';
import * as woodSea from './woodvoyage.js';
import { makeVoyage } from './voyage.js';
import * as ahead from './ahead.js';
import { setAhead, landed } from './ahead.js';
import { setUpPhotos, photo } from './photo.js';
import { things } from './things.js';
import { layCards } from './cards.js';
import { setCorals } from '../reefprops.js';

const TRIM = { 'home@felt': 'thread', stable: 'leaf', press: 'leaf', village: 'thread', cafe: 'thread', games: 'beads', whale: 'beads' };          // what runs round the cards; a clay coil everywhere else
const LOOKS = { home: clay, house, upstairs, stable: pressed, press, village: felt, cafe, games: wood, whale, reef, 'home@felt': feltHome }, SEAS = { 'home@felt': feltSea, stable: pressedSea, press: pressedSea, village: feltSea, cafe: feltSea, games: woodSea, whale: woodSea };   // an island with no sea of its own is sailed to in clay
export { dress, photo };
export const hearts = () => ({ full: photo('heart'), empty: photo('heartEmpty'), html: true });
export { near, tend, busy } from './ahead.js';
// A Maker who stays turns Home Isle to their own material for the day (storysim.js): it is then 'home@felt', a look of its own.
let stays = () => null;
export const whoStays = (f) => { stays = f; };               // f(): 'felt' or null; it answers for the boat about to leave too
const key = (id) => { const m = id === 'home' && stays(), k = id + '@' + m; return m && LOOKS[k] ? k : id; };
export const prepare = (id) => ahead.prepare(key(id)), prepared = (id) => ahead.prepared(key(id)), makeIsle = (id, o) => ahead.makeIsle(key(id), o);
export const VIS = {
  cam: { up: 10.2, back: 16.5, portraitUp: 15.5, portraitBack: 23, look: 2.1 },
  sunDir: [-0.55, 0.85, 0.6], hemi: 0.38, sun: 3.5, sunColour: 0xffdcaa, shadowRange: 30, clouds: [],
};
setSkin(clay.SKIN);                       // the cat and the tools are dressed before the first island is chosen

export function setUp({ renderer, scene, sun, animals }) { // animals: { cat(), horse() }, the cat on screen and a new horse in the child's coat
  room(renderer, scene); setUpPhotos(renderer, scene, things); setCorals(coral); setAhead({ looks: LOOKS, key, renderer, scene, sun, animals });
  renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
  sun.shadow.radius = 3; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
}
const styleOf = (isle) => { const id = key(isle), { SKIN, LIGHT } = LOOKS[id] || clay; return { key: id, SKIN, LIGHT, sea: SEAS[id] || claySea, own: id === 'home@felt' ? 'home' : !!LOOKS[id] }; };
export const voyage = (o) => makeVoyage({ ...o, styleOf, setSkin, prepare, prepared, sunDir: VIS.sunDir, power: { sun: VIS.sun, hemi: VIS.hemi } });
let light = clay.LIGHT;
export function enter(isle, { scene, sun, hemi }) {
  const id = key(isle), look = LOOKS[id] || null, { SKIN, LIGHT } = look || clay;
  setSkin(SKIN); light = LIGHT; landed(); layCards(TRIM[id] || 'clay');
  scene.fog = new THREE.Fog(LIGHT.air, ...LIGHT.fog); night(false, { scene, sun, hemi });
  return look;
}
// Clay is lit by the room it reflects as much as by the lamps, so the room goes down with them.
const MOON = { air: '#1c2350', sun: '#a9bcff', sky: '#8da2ff', ground: '#4a4a8c', hemi: 0.55, sunPower: 0.75, room: 0.3 };
export function night(dark, { scene, sun, hemi }) {
  const L = dark ? MOON : light;
  scene.background = new THREE.Color(L.air); scene.fog.color.set(L.air); scene.environmentIntensity = dark ? MOON.room : 1;
  sun.color.set(L.sun); hemi.color.set(L.sky); hemi.groundColor.set(L.ground);
  hemi.intensity = dark ? MOON.hemi : VIS.hemi; sun.intensity = dark ? MOON.sunPower : VIS.sun;
}
export function makeLens(renderer) {
  const lens = new Lens(renderer, { near: 0.3, far: 0.72, max: 0.75, vignette: 0.32, tint: '#a0506a' }); let on = true;
  return {
    seen: null,
    size(w, h) { const k = renderer.getPixelRatio(); lens.size(Math.round(w * k), Math.round(h * k)); },
    off() { on = false; thinFur(); },                          // a slow machine: no blur pass, and fewer skins of fur
    draw(scene, camera, focus) { if (on) this.seen = lens.draw(scene, camera, focus); else { renderer.setRenderTarget(null); renderer.render(scene, camera); this.seen = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; } },
  };
}
