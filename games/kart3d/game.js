// kart3d: the game, K1a to K3b (docs/kart3d/PROJECT-PLAN.md, "K1a and K1b in detail", "K3a and K3b in detail"). The player races
// Block Loop from the back of the grid against three rivals (the other cat, Quokka, Emu; brain.js field), every kart
// drawn live: the sim (sim.js) at a fixed 1/60 s, the chase camera (camera.js), the look picked by ?look=<row id>
// (look.js, look-apply.js); each kart's sparks and boost flames (sparks.js), Bonk, the wobble and the squash
// (bonk.js), the turn-round arrow (arrow.js).
// K3a: the place, the faces in race order, the lap and the held-item slot on screen (hud.js); sounds drawn in code
// (audio.js) for the events the listening kart hears (sounds.js), an engine hum, and a mute button beside Home; after
// lap 3 the results card (the rivals drive on and get their times), where a fresh Enter or pad A after 1 s races again.
// The play clock runs during a race. Enter or pad LB or X rolls a stored Bonk (the slot shows it; a click does not).
// K3b: every race opens on the start screen (start.js: auto go, steering help, the speed; kept in the child's profile,
// games.kart3d), where Go (Enter or pad A, a fresh press) starts the countdown: 3, 2, 1, Go, a beep each, held while
// the play clock pauses. The sim is not stepped until Go. A fresh go press from 0.3 s before Go to 0.4 s after it is a
// rocket start (sim.js race.rocket). The slipstream is all in the sim.
// K3c: every press of slide hops (the sim); two camera views, far (the default) and near, with the
// kart between the centre and the bottom of the screen in both (camera.js); a third, onboard, is at the driver's eyes, and
// each view has its own engine sound (engine.js). V or pad Y switches; the view lasts the
// visit and is not saved.
// P4a (plan, "P4a and P4b in detail"): the picture looks (look.js GAME_LOOKS: Normal, Sharp, Glow, Glow + sky) are a
// row on the start screen. A look changes only there, never in the countdown or a race (setLook); one that cannot be
// drawn (the composer throws) leaves the old look drawn and pressed and saves nothing. A press is saved in the child's
// profile (games.kart3d.look, lookBy 'chosen'); with nobody picked it lasts the visit. ?look=<row id> wins for the load
// and is never saved. A saved id that is not one of the four means "not chosen yet": Normal is drawn.
// P4b (plan, "P4b: the auto pick"): on a load with no ?look=, no look saved for this child (or, with nobody picked,
// none kept on this machine) and no ?test=1 unless ?autolook=1 is given, the game times its own scene behind the ⏳
// (phase 'auto', before the start screen: keys and the pad do nothing, Home still works) and picks the richest look
// that holds the frame rate (auto-look.js). Saved in the child's profile with lookBy 'auto', or with nobody picked on
// this machine (auto-look.js AUTO_KEY); not saved from a low ceiling or a pick that gave up. A press always wins.
// The record of every pick is on document.body.dataset.autoLook.
// The race itself is watched too (race-quality.js): a slow one is drawn at one pixel per point, then with a smaller shadow
// map, remembered on this machine for that course and look. Off with ?look=, and with ?test=1 unless ?autolook=1.
// The finish (finish.js): the card waits FINISH.hold after the line while the camera swings to the cat's face, the cat
// cheers and confetti falls.
// L1b (plan, "L1a and L1b in detail"): ?track=sky races Sky Islands' first island, Meadow Isle and Hedge Cut (sky.js, drawn
// by sky-road.js); no ?track, or ?track=loop, is Block Loop until L6. The page picks the scene's module by track.draw.
// The fill (plan, "The fill: one last try"): on a track with one, its coins, pads, bubbles and power-ups are drawn by
// power-vis.js, and a boost draws speed lines and widens the view (speed-lines.js), both off with reduced motion.
// URL: ?track=sky, ?look=<row id>, ?autogo=1 and ?help=1 (turn that switch on for this load, never saved), ?cat=batman|roxy, ?fps=1,
// ?test=1 (window.__kart3d), and with it ?failbloom=1 (P4a's fault seam: the bloom looks cannot be drawn) and
// ?autolook=1 (run the auto pick), with ?autofake=<ceiling>,<sky>,<bloom>,<shadow>[,<long frames>] (the frame times
// it is fed) and ?autohold=1 (it waits for __kart3d.releaseAuto()).
import * as THREE from '../../vendor/three.module.js';
import { buildBlockLoop } from './track.js';
import { buildSky } from './sky.js';
import { buildStrip } from './strip.js';
import { roofOver } from './graph.js';
import { createRace, resetKart, rollBall, lapsOf, TUNING, NONE } from './sim.js';
import { makeBrain, field, aim, RIVALS, BRAIN } from './brain.js';
import { mountStart, SPEEDS } from './start.js';
import { switchOn, nextTurn, TURN_KEY } from './first.js';
import { ChaseCam, CAM, DEFAULT_VIEW, onboardEye } from './camera.js';
import { gameLook, GAME_LOOKS, GAME_LOOK, isGameLook } from './look.js';
import { AUTO, AUTO_KEY, autoNext, keptLook, CeilingTimer, LookTimer, parseFake } from './auto-look.js';
import { recall, keep, TUNING as QUALITY } from '../../shared/quality.js';
import { watchRace, refreshOf } from './race-quality.js';
import { createLook, loadLookTextures, drawFrame, warmFrame } from './look-apply.js';
import { loadModel } from './loader.js';
import { KART, castOf, buildKart, buildRival, buildFar, animateDriver, cheerDriver, onboardDriver } from './kart-model.js';
import { crowd, levelAt, nextLevel, CROWD } from './crowd.js';
import { showOf, SHOW } from './fight.js';
import { bakeKart } from './rig.js';
import { buildWake, MUSIC } from './wake.js';
import { createActor, rimLight } from './act.js';
import * as sound from '../../shared/sound/index.js';
import { volumeGain } from '../../shared/sound/mix.js';
import { KEYS as VOLUME, level as volumeOf } from '../../shared/volume.js';
import { FINISH, finishCam, aside, mountConfetti } from './finish.js';
import { createSlideFx } from './sparks.js';
import { DRIFT } from './drift.js';
import { createPowerVis } from './power-vis.js';
import { keepBest } from './coin-score.js';
import { CHAIN } from './chain.js';
import { SPEED, strengthOf, mountSpeedLines } from './speed-lines.js';
import { mountArrow } from './arrow.js';
import { BONK, createBalls, dressKart, headTurn } from './bonk.js';
import { HUD, mountHud } from './hud.js';
import { GameAudio } from './audio.js';
import { rivalHeard } from './engine.js';
import { SOUND_FOR, hears } from './sounds.js';
import { Input } from '../../shared/input.js';
import { mountWorld } from '../../shared/world.js';
import * as profiles from '../../shared/profiles.js';
import { catFor, normalise } from '../../shared/cats.js';

const Q = new URLSearchParams(location.search);
const TEST = Q.has('test'), AUTOGO = Q.has('autogo'), HELP = Q.has('help');
const FIRST = !TEST || Q.has('first'); // first.js: a new child's switches on and Meadow Isle's looks in turn (a bot asks with ?first=1)

// Every view number lives here (driving numbers are in sim.js TUNING).
export const VIEW = {
  near: 0.3, far: 2400,
  ride: 0.06,                         // the kart sits this far over the road (the painted ramp lies 0.05 over it)
  wheelRadius: 0.63, wheelTurn: 0.45, // metres (Kenney wheel 0.21 at KART.scale 3); front wheels turn this far (rad)
  pitchEase: 10, airPitch: 0.04,      // how fast the kart tips to the road's slope (1/s); nose tilt per m/s climbing
  maxSteps: 8,                        // sim steps a frame at most (a slow frame drops time, never spirals)
  count: 3, goShown: 0.8,             // the countdown: 3, 2, 1 a second each, then Go, shown this long (s)
  // a crowd (crowd.js): the nearest rivals, this many at most and this close to the player (m; one drawn in full stays so for
  // `keep` more), are drawn in full; the rest as one still piece each, and not at all past `gone`
  detail: { most: 5, near: 30, keep: 4, gone: 260 },
};

const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (k === 'text') e.textContent = v; else e.setAttribute(k, v); e.append(...kids); return e; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ------------------------------------------------------------------ the page
const canvas = document.getElementById('scene');
const msg = el('div', { class: 'msg', id: 'msg', 'aria-live': 'polite', text: '⏳' });
const home = el('a', { class: 'big-btn home-btn', id: 'home', href: '../../index.html', 'aria-label': 'Home', text: '🏠' });
const opened = () => { const o = document.getElementById('opening'); if (o) o.remove(); }; // the picture shown while it loads (main.js)
const countEl = el('div', { class: 'count hidden', id: 'count', 'aria-live': 'polite' });
const muteBtn = el('button', { type: 'button', class: 'big-btn mute-btn', id: 'mute', 'aria-label': 'Sound on or off', text: '🔊' });
// one of each per kart on screen (two players later): the HUD and results card, and the start screen's switches
const hudRoot = el('div', { class: 'hud hidden', 'data-kart': 'player' });
const startRoot = el('div', { class: 'start-root hidden', 'data-kart': 'player' });
document.body.append(msg, home, muteBtn, countEl, hudRoot, startRoot);
const arrow = mountArrow();
const confetti = mountConfetti();
const still = matchMedia('(prefers-reduced-motion: reduce)');
const audio = new GameAudio();

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CAM.fov, 1, VIEW.near, VIEW.far);
const track = Q.get('track') === 'wake' ? buildWake() : Q.get('track') === 'sky' ? buildSky() : Q.get('track') === 'strip' ? buildStrip() : Q.get('track') === 'perth' ? (await import('./perth.js')).buildPerth() : buildBlockLoop(); // the city brings a big map, so only its own page loads it
// L2: on Sky Islands the camera stays under a road deck overhead (graph.js roofOver); Block Loop passes none
const roof = track.graph && track.deck ? (x, z, y) => roofOver(track.graph, x, z, y, track.deck) : null;
const child = (() => { try { return profiles.current(window.localStorage); } catch (_) { return null; } })();
const cat = normalise(Q.get('cat')) || catFor(child);
// who drives each kart, in the race's order: the rivals, then the player
const cast = castOf(track.rivals || RIVALS, cat);
const hud = mountHud(hudRoot, { drivers: cast, me: cast.length - 1, laps: lapsOf(track) });

// The start screen's choices: the child's own (profile games.kart3d), or for the visit with nobody picked. ?autogo=1
// and ?help=1 turn that switch on for this load; a choice is saved only when it is picked, one field at a time, so an
// override is never written.
const choices = (() => {
  const saved = (() => { try { return child ? profiles.gameData('kart3d', window.localStorage) : null; } catch (_) { return null; } })() || {};
  return { autoGo: AUTOGO || switchOn(saved.autoGo, FIRST), help: HELP || switchOn(saved.help, FIRST), speed: SPEEDS.includes(saved.speed) ? saved.speed : 'fast',
    look: isGameLook(saved.look) ? saved.look : null };
})();
// P4b: whether the auto pick runs. ?test=1 without ?autolook=1 reads no kept device pick either, so every earlier bot
// fact is measured on the same look as before P4b. A kept pick from another AUTO version, or not one of the four, is
// timed again.
const AUTOLOOK = !TEST || Q.has('autolook');
const store = (() => { try { return window.localStorage; } catch (_) { return null; } })();
const kept = !child && AUTOLOOK && store ? keptLook(recall(store, AUTO_KEY)) : null;
if (kept && !choices.look) choices.look = kept;
const autoRun = AUTOLOOK && !Q.has('look') && !choices.look;
const FAKE = TEST && autoRun ? parseFake(Q.get('autofake')) : null;
// The look drawn: ?look= for this load (never saved), else the child's saved look, else GAME_LOOK (Normal). A row that
// is not one of the start screen's four (?look=cut1) is drawn with no look button pressed.
let row = Q.has('look') ? gameLook(Q.get('look')) : gameLook(choices.look || GAME_LOOK);
choices.look = isGameLook(row.id) ? row.id : null;
// race-quality.js: this race's watch (null outside one), and the screen's refresh, timed while the game loads
const WATCH = AUTOLOOK && !Q.has('look'), loadFrames = [];
let watch = null, refresh = 1 / 60;
let lookError = null; // the last look that could not be drawn: why (read back under ?test=1)
const start = mountStart(startRoot, {
  choices,
  looks: GAME_LOOKS,
  onChange(name, value) {
    if (name === 'look') { setLook(value); return; }
    choices[name] = value;
    if (child) { try { profiles.setGameData('kart3d', { [name]: value }, window.localStorage); } catch (_) { /* nothing saved */ } }
    if (phase === 'start') newRace(); // the grid behind the screen races with the new choices
  },
  onGo: () => goPressed(),
});

// The music (only on a level that is alive): the arcade's one sound engine plays it, from the first press on, and stops at
// the player's finish. The mute button beside Home silences both; the pause screen turns it down (shared/world.js).
const music = {
  on() {
    if (!track.alive) return;
    sound.music.setRate(1);
    sound.music.play('kart3d', MUSIC.files, { base: new URL(MUSIC.base, import.meta.url).href, formats: MUSIC.formats, mode: 'race' });
  },
  off() { if (track.alive) sound.music.stop(); },
  lap(n) { if (track.alive && n > 1 && n === lapsOf(track)) sound.music.setRate(MUSIC.lastLap); },
};
try { audio.level = volumeGain(volumeOf(window.localStorage, VOLUME.effects)); } catch (_) { /* no storage: the usual level */ } // the Sound Effects slider
const unlock = () => { audio.unlock(); if (track.alive) sound.unlock(); };
if (track.alive && sound.isMuted()) { audio.setMuted(true); muteBtn.textContent = '🔇'; } // the device's own sound switch is off

const pad = new Input({ home });
const ltw = mountWorld({ game: 'kart3d', pad });
const keys = new Set();
// Shift slides as well as Space: many keyboards drop Space while Up and Left are held, so a
// child could not jump while turning left. Shift sits outside the key grid on most keyboards, so it is never dropped that way.
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'go', KeyW: 'go', ArrowDown: 'brake', KeyS: 'brake', Space: 'slide', ShiftLeft: 'slide', ShiftRight: 'slide', Enter: 'item', NumpadEnter: 'item' };
// K3c: V switches the camera view (far, near, onboard), as pad Y does (no other key or button of the game uses either).
const VIEW_KEY = 'KeyV', VIEW_PAD = 'y';
addEventListener('keydown', (e) => {
  unlock(); // sound starts on the first key press
  // P4b: nothing during the auto pick (Enter would start a countdown with no frame loop); Home is a link and still works
  if (phase === 'auto') { if (KEYMAP[e.code] || e.code === VIEW_KEY) e.preventDefault(); return; }
  if (e.code === VIEW_KEY) { e.preventDefault(); if (!e.repeat) cam.setView(); return; }
  const k = KEYMAP[e.code];
  if (!k) return;
  e.preventDefault();
  if (document.getElementById('opening')) return; // nothing drawn yet: Enter would start a race nobody can see
  const fresh = !e.repeat && !keys.has(k);
  // on the results card and the start screen only a fresh Enter counts: not a key repeat, nor an Enter held down over
  // the line or from the results card (held, it is kept in `keys` until let go)
  if (k === 'item' && kart && phase === 'race' && kart.finished) { if (fresh) again(); keys.add(k); return; }
  if (k === 'item' && phase === 'start') { if (fresh) goPressed(); keys.add(k); return; }
  if (k === 'go' && fresh) rocketPress(); // a rocket start takes a fresh press (Block Kart's !e.repeat && !keys.has)
  keys.add(k);
});
addEventListener('pointerdown', unlock);
muteBtn.addEventListener('click', () => {
  unlock(); audio.setMuted(!audio.muted); sound.setMuted(audio.muted);
  muteBtn.textContent = audio.muted ? '🔇' : '🔊';
  muteBtn.blur(); // so Space or Enter in the race never toggles it
});
addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys.delete(k); });
addEventListener('blur', () => keys.clear());
// One input record for the sim (steer -1 to 1, + is right).
function readInput() {
  return {
    steer: clamp((keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + pad.axisX(), -1, 1),
    go: keys.has('go') || pad.held('a') || pad.held('rt'),
    brake: keys.has('brake') || pad.held('b') || pad.held('lt'),
    slide: keys.has('slide') || pad.held('rb'),
    item: keys.has('item') || pad.held('lb') || pad.held('x'),
  };
}

// ------------------------------------------------------------------ the race
let race = null, kart = null, look = null, drawn = null, views = [], balls = null, fpsTick = null;
let powers = null, lines = null; // the fill and the speed lines: only on a track with a fill
let dodge = null; // the things to dodge (hazard-vis.js): only on a track with some
let folk = null; // the characters beside the road (folk-vis.js): the same
let phase = 'start'; // auto (P4b's pick, before the start screen) | start (the start screen) | count (the countdown) | race (racing, then the results card)
let manual = false, pilot = null, input = NONE, seen = {}, heard = {}, placeLog = [], countLog = [];
let finT = 0, finSide = 1, carded = false; // seconds since the player's last line, the camera's way round, the results card up
let acc = 0, last = 0, clock = 0, resultsAt = 0, countT = 0, lastCount = -1, goAt = -Infinity;
const cam = new ChaseCam(CAM, DEFAULT_VIEW); // one camera for the visit, so the view picked lasts every race
// Is the camera at the driver's eyes now? Only while driving: the start screen and the finish show the cat from outside.
const onboard = () => cam.view === 'onboard' && (phase === 'count' || phase === 'race') && !kart.finished;
// The coin score's best on this track (coin-score.js): the child's own (profile games.kart3d.coinBest), or for the visit with
// nobody picked. `scoreKept` is this race's result, worked out at the line.
const TRACK = Q.get('track') || 'block';
let bests = (() => { try { return (child && profiles.gameData('kart3d', window.localStorage).coinBest) || {}; } catch (_) { return {}; } })(), scoreKept = null;
function keepScore() {
  scoreKept = keepBest(bests, TRACK, kart.coins); bests = scoreKept.bests;
  if (child && scoreKept.beaten) { try { profiles.setGameData('kart3d', { coinBest: bests }, window.localStorage); } catch (_) { /* nothing saved */ } }
}
// How quick the crowd is (crowd.js): a level per track and speed, the child's own (profile games.kart3d.level), or for the
// visit with nobody picked. It moves only between races, by how the last one went. lead: what the last save counted, seconds.
let levels = (() => { try { return (child && profiles.gameData('kart3d', window.localStorage).level) || {}; } catch (_) { return {}; } })(), raceLevel = null, lead = null;
function keepLevel(by) {
  lead = by;
  levels = { ...levels, [TRACK]: { ...levels[TRACK], [race.speed]: nextLevel(raceLevel, kart.place, by) } };
  if (child) { try { profiles.setGameData('kart3d', { level: levels }, window.localStorage); } catch (_) { /* nothing saved */ } }
}

if (Q.has('fps')) import('./fps.js').then((m) => { fpsTick = m.mountFps(); });

// A new race on the grid, with the start screen's choices.
function newRace() {
  if (track.crowd) { raceLevel = levelAt((levels[TRACK] || {})[choices.speed], choices.speed, { ...CROWD, ...track.crowd }); lead = null; }
  race = createRace({ track, speed: choices.speed, drivers: field([{ kind: 'human', autoGo: choices.autoGo, help: choices.help }], { seed: TEST ? 1 : 1 + Math.floor(Math.random() * 1e6), rivals: track.crowd ? crowd(raceLevel, { ...CROWD, ...track.crowd }) : track.rivals }) });
  kart = race.karts[race.karts.length - 1];
  for (const m of (drawn && drawn.rails) || []) m.visible = race.railed; // the shortcuts' edges, walled only with Help on (wake.js helpRails)
  input = NONE; seen = {}; placeLog = [{ t: 0, place: kart.place }];
  for (const v of views) { v.prev = null; if (v.actor) v.actor.clear(); }
  music.on();
  cam.update(0, kart, true, roof);
  hud.results(race, false); hud.score.clear(); hud.chain.clear(); hud.warn.clear(); scoreKept = null;
  finT = 0; carded = false; confetti.clear(); camera.clearViewOffset();
  if (powers) { powers.clear(); lines.clear(); }
}
// The start screen, before every race: the grid behind it, the last choices on it, nothing running.
function showStart() {
  phase = 'start'; newRace();
  countEl.classList.add('hidden'); hudRoot.classList.add('hidden');
  startRoot.classList.remove('hidden'); start.show(choices);
}
// Go, on the start screen (Enter, pad A or a click): the countdown starts. The pad A that pressed Go was swallowed by
// shared/input.js until let go; it is cleared here, so A held from Go drives at Go (no rocket: it is not a fresh press).
function goPressed() {
  if (phase !== 'start') return;
  start.hide(); startRoot.classList.add('hidden'); hudRoot.classList.remove('hidden');
  pad.swallow.delete('a');
  phase = 'count'; countT = VIEW.count; lastCount = -1; countLog = []; goAt = -Infinity; acc = 0;
  countStep(0);
}
// The countdown by dt seconds: 3, 2, 1 a second each with a beep, then Go (a higher beep) and the race starts.
function countStep(dt) {
  countT -= dt;
  const n = Math.ceil(countT - 1e-9);
  if (n === lastCount) return;
  lastCount = n;
  const go = n < 1, text = go ? 'Go!' : String(n);
  countEl.textContent = text; countEl.classList.remove('hidden', 'pop'); void countEl.offsetWidth; countEl.classList.add('pop');
  countLog.push({ text, at: clock, left: countT });
  const beep = go ? 'beepGo' : 'beep';
  if (audio.play(beep)) heard[beep] = (heard[beep] || 0) + 1;
  if (go) { phase = 'race'; goAt = clock; acc = 0; }
}
// Race again, from the results card once it has shown for HUD.lock (so a Bonk rolled at the line never skips it).
function again() { if (kart && carded && clock - resultsAt >= HUD.lock - 1e-9) showStart(); }
hud.again.addEventListener('click', again);

// A fresh go press: in the countdown it is rel = -(time to Go), after Go the race's own time; the sim decides.
function rocketPress() {
  if (!race || pilot) return;
  const rel = phase === 'count' ? -countT : phase === 'race' ? race.time : Infinity;
  if (rel > TUNING.rocketLate) return;
  const e = race.rocket(kart, rel);
  if (e) handle([e]);
}

// What the page does with sim events: count them (seen), play what the player's kart hears (heard), snap a set-back
// kart's drawing. Returns true when the player's kart was set back (its camera snaps).
function handle(events) {
  let snap = false;
  for (const e of events) {
    seen[e.type] = (seen[e.type] || 0) + 1;
    if (powers) powers.event(e);
    if (e.type === 'reset') { views[e.kart].prev = null; snap ||= e.kart === kart.i; }
    if (hears(e, kart, race) && SOUND_FOR[e.type] && audio.play(SOUND_FOR[e.type])) heard[e.type] = (heard[e.type] || 0) + 1;
  }
  return snap;
}

// Nothing left to step: every kart is home and the player's has rolled to a stop (one that comes last rolls on too).
const over = () => race.done && kart.speed <= 0;
// One sim step. Returns true when the player's kart was set back (the camera snaps); a rival set back snaps its own.
function simStep() {
  race.karts.forEach((k, i) => { views[i].prev = { x: k.x, y: k.y, z: k.z }; });
  input = pilot ? pilot.input(race, kart) : readInput();
  if (phase !== 'race' || over()) return false;
  const was = kart.finished;
  race.step([input]);
  const snap = handle(race.events);
  if (kart.place !== placeLog[placeLog.length - 1].place) placeLog.push({ t: race.time, place: kart.place });
  if (race.events.some((e) => e.type === 'lap' && e.kart === kart.i)) music.lap(kart.lap);
  if (!was && kart.finished) {
    music.off(); if (track.scored) keepScore();
    finT = 0; finSide = kart.lat > 0 ? 1 : -1; // round by the side with more road
    if (track.crowd) keepLevel(0);
    if (!still.matches) confetti.burst(FINISH.confetti[Math.min(kart.place, FINISH.confetti.length) - 1]);
  }
  // a win counts for more once the next kart is home and the lead is known; a child who leaves before then keeps the small step
  if (lead === 0 && kart.place === 1) { const next = race.karts.find((q) => q !== kart && q.finished); if (next) keepLevel(next.time - kart.time); }
  return snap;
}

// Which rivals of a crowd are drawn in full this frame (VIEW.detail).
function pickDetail() {
  const D = VIEW.detail, far = race.karts.map((k) => Math.hypot(k.x - kart.x, k.y - kart.y, k.z - kart.z));
  const close = race.karts.map((k) => k.i).filter((i) => views[i].far).map((i) => [far[i] - (views[i].near ? D.keep : 0), i])
    .filter(([m]) => m < D.near).sort((a, b) => a[0] - b[0]).slice(0, D.most).map(([, i]) => i);
  views.forEach((v, i) => {
    if (!v.far) return;
    v.near = close.includes(i);
    v.model.root.visible = v.near; v.far.visible = !v.near && far[i] < D.gone;
  });
}

// A kart where it is drawn (between two sim steps), tipped to the road, wheels turning, its nose turned in and its hop
// in a slide, rocking in a wobble, squashed by a bump; its sparks, flames and Bonk. Returns where it is drawn.
function drawKart(v, k, alpha, dt) {
  const a = v.prev || k, lerp = (p, q) => p + (q - p) * alpha;
  const p = { x: lerp(a.x, k.x), y: lerp(a.y, k.y), z: lerp(a.z, k.z), heading: k.heading, speed: k.speed };
  const slope = (track.heightAt(k.d + 1, k.r) - track.heightAt(k.d - 1, k.r)) / 2;
  const want = k.air ? clamp(-k.vy * VIEW.airPitch, -0.5, 0.5) : -Math.atan(slope) * Math.cos(k.heading - track.ribbons[k.r].samples[k.hint].h);
  v.pitch = v.prev ? v.pitch + (want - v.pitch) * (1 - Math.exp(-VIEW.pitchEase * dt)) : want;
  if (!v.near) { // one still piece: where it is and which way it points
    v.far.position.set(p.x, p.y + VIEW.ride + k.hop, p.z); v.far.rotation.set(v.pitch, k.heading + k.slip, 0, 'YXZ');
    v.fx.points.visible = false;
    return Object.assign(p, { pitch: v.pitch, slip: k.slip });
  }
  const m = v.model, sq = (k.squash / TUNING.squashTime) * BONK.squash;
  m.root.position.set(p.x, p.y + VIEW.ride + k.hop, p.z);
  const inside = k === kart && onboard();
  const spin = k.spinT > 0 && !still.matches && !inside ? 1 - k.spinT / DRIFT.spin : 0; // the best drift's spin, once round (not under a camera that rides the kart)
  m.root.rotation.set(v.pitch, k.heading + k.slip - k.spinDir * Math.PI * 2 * spin * spin * (3 - 2 * spin), v.dress.update(k, clock), 'YXZ');
  m.root.scale.set(1 + sq, 1 - sq, 1 + sq);
  const as = race.fight ? showOf(race, k) : null; // a rival taking the player on: where it looks, and the lean before it swings in
  v.tip = (v.tip || 0) + ((as ? as.tip : 0) - (v.tip || 0)) * Math.min(1, dt * SHOW.ease); m.root.rotation.z += v.tip;
  v.steer += (k.steer - v.steer) * Math.min(1, dt * 12);
  for (const w of m.wheels) {
    w.rotation.x += (k.speed * dt) / VIEW.wheelRadius;
    if (w.name.includes('front')) w.rotation.y = -v.steer * VIEW.wheelTurn;
  }
  animateDriver(m, clock);
  if (k === kart) cheerDriver(m, clock, k.finished, finSide * FINISH.front.off * Math.min(1, finT / FINISH.swing), still.matches);
  else { const turn = as ? as.turn : headTurn(k, race.karts); m.driver.rotation.y += (turn - m.driver.rotation.y) * Math.min(1, dt * BONK.look.ease); }
  if (v.actor) v.actor.update(k, clock, dt, still.matches, k === kart && k.finished);
  if (k === kart) onboardDriver(m, inside, v.steer);
  v.fx.update(dt, k, p); v.fx.points.visible = v.fx.state.sparks > 0; // with none alive it would still cost a draw call
  return Object.assign(p, { pitch: v.pitch, slip: k.slip });
}

// After the player's last line, by dt seconds: the confetti; the results card once FINISH.hold is up, then kept up to date
// (a rival still racing gets its time when it finishes). The play clock hears of the finish with the card, so a time-up
// lock never covers the cheer.
function finishStep(dt) {
  finT += dt; confetti.update(dt);
  if (finT < FINISH.hold) return;
  hud.results(race, true);
  if (!carded) { carded = true; resultsAt = clock; ltw.levelDone(); }
  if (scoreKept) { // the coins count up; a new best rings and throws more confetti
    const now = hud.score.card(kart.coins, scoreKept, finT - FINISH.hold, still.matches);
    if (now) audio.play(now === 'best' ? 'jackpot' : 'gate');
    if (now === 'best' && !still.matches) confetti.burst(FINISH.confetti[1]);
  }
  const s = aside(finT, innerWidth, innerHeight, still.matches);
  camera.setViewOffset(innerWidth, innerHeight, s.x, s.y, innerWidth, innerHeight);
}

// Every kart, the balls, the turn-round arrow; the camera after the player's kart.
function place(alpha, dt, snap) {
  if (track.crowd) pickDetail();
  const at = race.karts.map((k, i) => drawKart(views[i], k, alpha, dt)), me = at[kart.i];
  balls.update(race.balls);
  arrow.show(!kart.finished && kart.wrongT >= TUNING.wrongShow);
  hud.update(race, dt);
  if (kart.finished) finishStep(dt);
  if (race.fight) race.fight.unseen = camera.aspect < 1 || onboard(); // a rival beside the player is off the screen: no leaning on what is not seen coming
  cam.update(dt, me, snap, roof);
  const inside = onboard();
  const eye = kart.finished ? finishCam(cam, me, finT, finSide, still.matches, camera.aspect < 1) : inside ? onboardEye({ ...me, y: me.y + VIEW.ride + kart.hop }) : cam;
  camera.position.set(eye.pos.x, eye.pos.y, eye.pos.z);
  camera.lookAt(eye.look.x, eye.look.y, eye.look.z);
  if (powers) {
    lines.update(still.matches || phase !== 'race' ? 0 : strengthOf(kart), dt);
    const fov = CAM.fov + SPEED.wider * lines.strength;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (fov !== CAM.fov && !inside) { // a wider view draws the kart nearer the middle: tilt up by as much, so it stays where CAM.band has it
      camera.updateMatrixWorld();
      const q = new THREE.Vector3(me.x, me.y + CAM.mid, me.z).applyMatrix4(camera.matrixWorldInverse), t = q.y / q.z, half = Math.PI / 360;
      camera.rotateX(Math.atan((t * Math.tan(fov * half)) / Math.tan(CAM.fov * half)) - Math.atan(t));
    }
    powers.update(race, camera, clock, dt, at, canvas.height);
  }
  if (dodge) dodge.update(race, camera, race.time - (1 - alpha) * TUNING.dt, still.matches);
  if (folk) folk.update({ ...me, r: kart.r, d: kart.d }, camera, clock, still.matches);
  look.placeSun(new THREE.Vector3(Math.round(me.x / 2) * 2, 0, Math.round(me.z / 2) * 2));
}

function render() { drawn.tick(clock, race.pickups, race.karts, race); drawFrame(renderer, scene, camera); }
// A look pressed on the start screen: drawn at once behind it, then saved (with a child picked). Only on the start
// screen, so no race frame pays for a shader compile or a new composer. If it cannot be drawn (the composer throws),
// the old look is applied again and stays pressed, nothing is saved, and the error is kept.
function setLook(id) {
  if (phase !== 'start' || !look || !isGameLook(id)) return;
  const prev = row, next = gameLook(id);
  try { look.apply(next); row = next; resize(); } catch (err) {
    lookError = (err && err.message) || String(err);
    try { look.apply(prev); } catch (_) { /* prev was drawn before; nothing else to fall back to */ }
    row = prev; resize();
    start.setLook(choices.look);
    return;
  }
  lookError = null;
  choices.look = id; start.setLook(id);
  if (child) { try { profiles.setGameData('kart3d', { look: id, lookBy: 'chosen' }, window.localStorage); } catch (_) { /* nothing saved */ } }
}
// ------------------------------------------------------------------ P4b: the auto pick (auto-look.js)
// The ceiling first, with nothing drawn; then each look, richest first, applied, settled and timed with the grid drawn.
// A pause or a play-clock lock holds the loop: the frame after it is a long frame for the timers, never a slow one.
const auto = autoRun ? { hold: TEST && Q.has('autohold'), t0: 0, ceilingT: new CeilingTimer(), ceiling: null, tried: [],
  restarts: 0, id: null, timer: null, fedLong: 0, longPending: false, record: null } : null;
const autoAsk = () => autoNext({ ceiling: auto.ceiling, tried: auto.tried, restarts: auto.restarts });
function autoFrame(real) {
  if (ltw.frame(false)) { auto.longPending = true; if (auto.id) render(); return; }
  if (auto.hold) return;
  if (!auto.t0) auto.t0 = performance.now();
  let dt = real;
  if (auto.longPending) { auto.longPending = false; dt = Math.max(dt, QUALITY.pauseS + 1); }
  // ?autofake=: the frame times fed in place of the real ones (the looks are still applied and drawn)
  if (FAKE && dt > 0) {
    if (!auto.id) dt = 1 / FAKE.ceiling;
    else if (auto.id === AUTO.order[0] && auto.timer.timing && auto.fedLong < FAKE.long) { auto.fedLong++; dt = 2; }
    else dt = 1 / FAKE.fps[auto.id];
  }
  if (auto.ceiling === null) {
    const r = auto.ceilingT.frame(dt);
    if (!r) return;
    if (r.restart) { auto.restarts++; const n = autoAsk(); if (auto.restarts > AUTO.restarts) autoDone(n); return; }
    auto.ceiling = r.ceiling;
    autoStep(autoAsk());
    return;
  }
  render();
  const r = auto.timer.frame(dt);
  if (!r) return;
  if (r.restart) { auto.restarts++; const n = autoAsk(); if (n.pick) autoDone(n); return; }
  auto.tried.push({ id: auto.id, fps: r.fps, frames: r.frames, error: null });
  autoStep(autoAsk());
}
// Apply the next look to time; a look whose apply throws is passed over (its error kept in the record).
function autoStep(n) {
  while (n.next) {
    const next = gameLook(n.next);
    try { look.apply(next); row = next; resize(); auto.id = next.id; auto.timer = new LookTimer(); return; } catch (err) {
      auto.tried.push({ id: n.next, fps: null, frames: 0, error: (err && err.message) || String(err) });
      try { look.apply(row); } catch (_) { /* row was drawn before */ }
      resize();
      n = autoAsk();
    }
  }
  autoDone(n);
}
// The pick: applied, saved when autoNext says so, recorded, and the start screen opens with it pressed.
function autoDone(n) {
  let pick = gameLook(n.pick), saved = n.saved;
  if (row.id !== pick.id) {
    try { look.apply(pick); } catch (err) {
      lookError = (err && err.message) || String(err); saved = false;
      pick = gameLook(GAME_LOOK); look.apply(pick);
    }
  }
  row = pick; resize();
  choices.look = pick.id;
  if (saved) {
    if (child) { try { profiles.setGameData('kart3d', { look: pick.id, lookBy: 'auto' }, window.localStorage); } catch (_) { /* nothing saved */ } }
    else if (store) keep(store, AUTO_KEY, { look: pick.id, v: AUTO.version });
  }
  auto.record = { v: AUTO.version, ceiling: auto.ceiling, tried: n.tried.map(({ id, fps, frames, held, error }) => ({ id, fps, frames, held, error })),
    restarts: auto.restarts, pick: pick.id, saved, reason: n.reason, ms: Math.round(performance.now() - (auto.t0 || performance.now())) };
  document.body.dataset.autoLook = JSON.stringify(auto.record);
  msg.textContent = '';
  showStart(); place(1, 0, true);
}
function resize() {
  renderer.setPixelRatio(Math.min(look.pixelRatio(row), watch ? watch.level.dpr : Infinity)); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}

// The race's watch, once a frame. A new race (the countdown, or a bot's race run live) starts one at the level kept for this
// course and look; the start screen has none and is drawn in full. The finish still draws at the race's level.
function watchFrame(real, held) {
  const on = phase === 'count' || phase === 'race';
  if (!on) { if (watch) { watch = null; look.setShadows(row.shadows); resize(); } return; }
  if (manual) return;
  if (!watch) {
    watch = watchRace({ store, course: track.style ? `${TRACK}-${track.style.name}` : TRACK, row, screenDpr: look.pixelRatio(row), refresh });
    look.setShadows(watch.level.shadows); resize();
  } else if (watch.frame(real, !held && !kart.finished)) { look.setShadows(watch.level.shadows); resize(); }
}

function frame(now) {
  requestAnimationFrame(frame);
  pad.poll();
  if (Object.values(pad.now).some((v) => v === true)) unlock(); // or on the first pad press
  if (pad.pressed(VIEW_PAD) && phase !== 'auto') cam.setView();
  const real = last ? (now - last) / 1000 : 0; // unclamped: the auto pick needs a long frame as it was
  const dt = Math.min(0.1, real);
  last = now; clock += dt;
  if (fpsTick) fpsTick(dt, row.id);
  if (phase === 'auto') { autoFrame(real); return; }
  const held = ltw.frame(phase === 'count' || (phase === 'race' && !kart.finished)); // paused or locked by the play clock
  audio.engine(!held && phase === 'race' && !kart.finished, { // silent until Go
    speed: Math.abs(kart.speed), boost: kart.boost > 0, load: !input.brake && (input.go || kart.autoGo || kart.boost > 0) ? 1 : 0,
    bend: kart.slide.on ? 1 : Math.abs(kart.steer), air: kart.air, rival: rivalHeard(kart, race.karts), view: onboard() ? 'onboard' : cam.view === 'far' ? 'far' : 'near' });
  if (WATCH) watchFrame(real, held);
  if (held) { render(); return; }
  // a rocket start from the pad: a fresh A or RT (the A that pressed Go comes 3 s early: a normal start; held on, it is
  // never fresh again)
  if ((phase === 'count' || phase === 'race') && (pad.pressed('a') || pad.pressed('rt'))) rocketPress();
  if (phase === 'race' && clock - goAt >= VIEW.goShown) countEl.classList.add('hidden');
  let snap = false, alpha = 1;
  if (!manual) {
    if (phase === 'count') countStep(dt);
    acc += phase === 'race' ? dt : 0; let n = 0;
    while (acc >= TUNING.dt && n < VIEW.maxSteps) { snap = simStep() || snap; acc -= TUNING.dt; n++; }
    if (n === VIEW.maxSteps) acc = 0;
    alpha = acc / TUNING.dt;
  }
  if (snap) views[kart.i].prev = null;
  place(alpha, dt, snap);
  render();
}

async function load() {
  let timing = WATCH, was = 0;
  if (WATCH) requestAnimationFrame(function tick(now) { if (!timing) return; if (was) loadFrames.push((now - was) / 1000); was = now; requestAnimationFrame(tick); });
  try {
    const scene3d = await import('./' + track.draw); // block-loop.js or sky-road.js: both export loadModels and draw
    const [tex, models, ballSrc, ...bodies] = await Promise.all([loadLookTextures(), scene3d.loadModels(), loadModel(BONK.file), ...KART.files.map((f) => loadModel(f))]);
    look = createLook(renderer, scene, tex);
    // the level in one stuff (felt, paper or wood): ?style= for this load, else Meadow Isle's next in turn (?style=plain for none)
    const turns = FIRST && Q.get('track') === 'wake' && !Q.has('style');
    const style = track.alive && (turns || Q.has('style')) ? await import('./wake-style.js') : null;
    if (style) {
      const id = turns ? nextTurn(style.STYLES, ((store && recall(store, TURN_KEY)) || {}).id) : Q.get('style');
      track.style = style.styleOf(id);
      if (turns && store) keep(store, TURN_KEY, { id });
    }
    if (track.style) { const [fill, line] = track.style.num, on = document.documentElement.style; on.setProperty('--num', fill); on.setProperty('--num-line', line); }
    drawn = scene3d.draw(look, scene, track, models);
    views = cast.map((d, n) => {
      const body = bodies[KART.files.indexOf(d.file)], extra = !!track.crowd && n < cast.length - 1;
      const loose = (extra ? buildRival : buildKart)(body, d), far = extra ? buildFar(body, d) : null, model = TEST && Q.has('loose') ? loose : bakeKart(loose), dress = dressKart(model, ballSrc);
      scene.add(look.swap(model.root));
      const actor = track.alive ? createActor(model, n) : null;
      if (actor) rimLight(model);
      if (far) scene.add(look.swap(far));
      if (track.style) for (const root of far ? [model.root, far] : [model.root]) style.dressRoot(track.style, root);
      return { model, far, near: true, dress, actor, fx: look.glowFx(createSlideFx(scene, model)), prev: null, pitch: 0, steer: 0 };
    });
    balls = createBalls(scene, look, ballSrc, track);
    if (track.fill) { powers = createPowerVis(scene, track, cast.length); lines = mountSpeedLines(); }
    if (track.hazards) dodge = (await import('./hazard-vis.js')).createHazardVis(look, scene, track);
    if (track.folk) folk = (await import('./folk-vis.js')).createFolkVis(look, scene, track);
  } catch (err) {
    timing = false; opened();
    msg.textContent = err && err.file ? `Could not load ${err.file}` : 'Needs 3D graphics';
    throw err;
  }
  timing = false; refresh = refreshOf(loadFrames);
  if (TEST && Q.has('failbloom')) look.failBloom(true);
  // Sized first, so a bloom look's composer is made and checked at the full size (the canvas is 300x150 until then).
  // A look that cannot be drawn falls back to Normal for this load and never writes: the saved look stays as it was.
  addEventListener('resize', resize);
  resize();
  try { look.apply(row); } catch (err) {
    lookError = (err && err.message) || String(err);
    row = gameLook(GAME_LOOK); look.apply(row);
    choices.look = row.id;
  }
  resize();
  if (auto) { phase = 'auto'; newRace(); } else showStart(); // the auto pick keeps the ⏳ until the start screen opens
  place(1, 0, true);
  await warmFrame(renderer, scene, camera);
  try { render(); } finally { opened(); }
  if (!auto) msg.textContent = '';
  requestAnimationFrame(frame);
}
load();

// ------------------------------------------------------------------ test hooks: only with ?test=1 (tests/kart3d.mjs)
if (TEST) {
  const putAt = (d, lat = 0, speed = 0, turn = 0, k = kart, r = 0) => { resetKart(race, k, d, lat, speed, turn, r); views[k.i].prev = null; place(1, 0, true); };
  const rivals = () => race.karts.filter((k) => k !== kart);
  // the rivals in a row 100 m and more behind the player, out of its way (and out of the view)
  const clearAhead = () => rivals().forEach((k, n) => putAt(kart.d - 100 - 12 * n, 0, 0, 0, k));
  const stepN = (n) => { for (let i = 0; i < n && !over(); i++) { if (simStep()) views[kart.i].prev = null; place(1, TUNING.dt, false); } };
  // the race running at once, the start screen and countdown skipped
  const begin = () => {
    manual = true;
    if (phase === 'race') return;
    phase = 'race'; start.hide(); startRoot.classList.add('hidden'); hudRoot.classList.remove('hidden'); countEl.classList.add('hidden');
  };
  // The sliding bot from 30 m before the hairpin, stopped on the first step `until` holds (at most 20 s).
  const slideUntil = (until) => {
    begin(); pilot = makeBrain('good', { slides: true });
    putAt(track.pieces.hairpin[0] - 30, 0, race.top); clearAhead();
    for (let i = 0; i < 1200 && !until(); i++) stepN(1);
    pilot = null; render();
  };
  const summary = (k) => {
    const { i, x, y, z, heading, speed, lap, progress, air, resets, finished, time: t, d, lat, boost, hop, slip, wrongT, place: at, item, wobble, safe, squash, top, wake, inWake, rocket, r, caught, pu, coins } = k;
    return { i, who: cast[i].who, human: k === kart, x, y, z, heading, speed, lap, progress, air, resets, finished, time: t, d, lat, boost, hop, slip, wrongT, place: at, item, wobble, safe, squash, top, wake, inWake, rocket, slide: { ...k.slide },
      pu: pu || null, coins, r, caught, falling: !!k.fall, routeLog: k.routeLog.map((l) => [...l]) }; // L1b: its ribbon, the cloud catch, its route record
  };
  window.__kart3d = {
    get ready() { return !!kart && !document.getElementById('opening'); }, // the track is drawn, so keys count
    get look() { return { id: row.id, ...look.applied() }; },
    // P4a: why the last look could not be drawn (null when it was); the start screen's look buttons as drawn.
    get lookError() { return lookError; },
    // P4b: the auto pick's record once it is done (null before, or on a load where it did not run); release a pick held
    // by ?autohold=1.
    get autoLook() { return auto && auto.record ? JSON.parse(JSON.stringify(auto.record)) : null; },
    releaseAuto() { if (auto) auto.hold = false; },
    // race-quality.js: the levels this race has been drawn at, the last one now; null with no race watched
    get quality() { return watch ? { level: watch.level.id, log: watch.log.slice(), refresh } : null; },
    get looks() { return start.looks; },
    // P4a's bright-pass check on Block Loop: hide or show the bloom set; the brightest value in the bloom pass's bright
    // target after the last frame (null on a look with no bloom).
    showGlow(on) { look.showGlow(on); render(); },
    brightMax() { return look.brightMax(); },
    get settings() { return { autoGo: kart.autoGo, help: kart.help, cat, speed: race.cls }; },
    get rails() { return { race: race.railed, drawn: (drawn.rails || []).map((m) => m.visible) }; }, // Help's walls along the open edges: in the sim, and shown
    get started() { return phase === 'race'; },
    get card() { return hud.card.shown ? 'results' : start.shown ? 'start' : null; },
    // K3b: start | count | race; the start screen as shown; the countdown (seconds to Go, and each number as shown with
    // the page's clock); where a start screen button is drawn
    get phase() { return phase; },
    get start() { return start.state; },
    get countLeft() { return countT; },
    get countLog() { return countLog.slice(); },
    startAt(name) { return start.rect(name); },
    // The countdown, at once, for this many seconds of its own time (the page's clock stops driving it); past Go the
    // race runs on for the rest. live() hands both back to the page's clock.
    count(secs) {
      manual = true;
      for (let n = Math.round(secs / TUNING.dt); n > 0; n--) { if (phase === 'count') countStep(TUNING.dt); else if (phase === 'race') stepN(1); }
      place(1, 0, false); render();
      return { phase, left: countT, kart: this.kart };
    },
    // The countdown, at once, until `left` seconds are left (or Go, for any left under 0); the race is not stepped.
    countTo(left) {
      manual = true;
      while (phase === 'count' && countT > left + 1e-9) countStep(TUNING.dt);
      place(1, 0, false); render();
      return { phase, left: countT, kart: this.kart };
    },
    // The slipstream: the player follows rival 0 down the start straight, 8 m behind it and steering for its line, the
    // other two rivals out of the way; stopped at the player's first slip boost (at most 6 s). Returns that event.
    slipstream() {
      begin(); const r = rivals()[0];
      putAt(track.length - 90, 0, 21); putAt(track.length - 82, 0, 21, 0, r);
      rivals().slice(1).forEach((k, n) => putAt(kart.d - 100 - 12 * n, 0, 0, 0, k));
      pilot = { input: (rc, k) => ({ ...NONE, go: ((r.d - k.d) % track.length + track.length) % track.length > 6.5, steer: clamp(-aim(rc, k, r.lat) * BRAIN.gain, -1, 1) }) };
      let slip = null;
      for (let i = 0; i < 360 && !slip; i++) { stepN(1); slip = race.events.find((e) => e.type === 'slip' && e.kart === kart.i); }
      pilot = null; render(); return slip;
    },
    // what is on screen: the place, lap, faces (kart indices, left to right) and slot; the results card's rows
    get hud() { return hud.state; },
    get results() { return hud.card; },
    get slotAt() { return hud.slotRect; },
    // the coin score as drawn: the total by the slot, what pops over it, the results card's row (each null when not shown)
    get score() { return hud.score.state; },
    // the chain as drawn: its links, the ring (0 to 100), its colour, and whether it has just ended; null when not shown
    get chain() { return hud.chain.state; },
    chainTo(n) { kart.chain = n; kart.chainT = kart.chainOf = CHAIN.wait / race.cls; place(1, 0, false); render(); return this.chain; }, // to see a long one without driving it
    // The fights: each rival in a duel, how it is drawn, the coins each carries, and the ball warning on screen. brawl() stands rival 0
    // by the player at d, makes it do one move ('block', 'lean' or 'race') with n coins on its back, and runs for `secs`.
    get fight() { return race.fight ? { duels: race.karts.filter((k) => k.duel).map((k) => ({ i: k.i, move: k.duel.move, tell: k.duel.tell, tip: views[k.i].tip || 0, head: views[k.i].model.driver.rotation.y })), carried: race.karts.map((k) => k.purse.length), warn: hud.warn.state } : null; },
    brawl(d, what, secs, n = 0) {
      begin(); pilot = makeBrain('good'); const r = rivals()[0], from = { block: [12, 3], lean: [1, 4], race: [4, -3] }[what];
      putAt(d, 0, race.top * 0.9); clearAhead(); rivals().slice(1).forEach((k, j) => putAt(d - 150 - 12 * j, 0, 0, 0, k)); putAt(d + from[0], from[1], race.top * 0.9, 0, r);
      for (const k of race.karts) k.lap = Math.max(1, k.lap);
      r.duel = null; r.owed = 0; r.wobble = 0; r.item = null; r.purse = race.fill.coins.filter((c) => !c.got && !c.home.big).slice(-n || Infinity).map((c) => { c.got = true; return c; });
      race.fight.foes[0].rest = 0;
      for (let i = Math.round(secs / TUNING.dt); i > 0; i--) { stepN(1); place(1, TUNING.dt, false); }
      pilot = null; render(); return this.fight;
    },
    // Rival 0 rolls a Bonk from `back` metres behind the player, `side` metres across from it, until the warning is `near` (0 to 1) or 8 s pass.
    rolled(d, back, side, near) {
      begin(); pilot = makeBrain('good'); const r = rivals()[0];
      putAt(d, 0, race.top * 0.9); clearAhead(); putAt(d - back, side, race.top * 0.9, 0, r); rivals().slice(1).forEach((k, j) => putAt(d - 150 - 12 * j, 0, 0, 0, k));
      for (const k of race.karts) { k.lap = Math.max(1, k.lap); k.safe = 0; } race.balls = []; r.item = null; rollBall(race, r); hud.warn.clear(); if (race.fight) race.fight.foes[0].rest = 99;
      for (let i = Math.round(8 / TUNING.dt); i > 0 && !(hud.warn.state && hud.warn.state.near >= near); i--) { stepN(1); hud.update(race, TUNING.dt); }
      pilot = null; place(1, TUNING.dt, false); render(); return { warn: hud.warn.state, balls: race.balls.length };
    },
    // sounds: how many played of each event type; the engine's last pitch, gain, gear, view and voice; muted; started (after a press)
    get heard() { return { ...heard }; },
    get audio() { return { ...audio.hum, muted: audio.muted, started: !!audio.ctx }; },
    get input() { return { ...input }; },
    get kart() { return summary(kart); },
    get karts() { return race.karts.map(summary); },
    // what each kart wears and how it is drawn: the held Bonk, the stars, the wobble's roll, its squash, the head turn
    get drawn() { return views.map((v) => ({ ...v.dress.state, scaleY: v.model.root.scale.y, head: v.model.driver.rotation.y, driver: v.model.driver.userData.driver })); },
    // a crowd: the level this race is run at and the ones kept; how many karts are drawn in full, and how many as one piece
    get crowd() { return track.crowd ? { level: raceLevel, kept: levels[TRACK] || null, full: views.filter((v) => v.near).length, far: views.filter((v) => v.far && v.far.visible).length, karts: views.length } : null; },
    get fx() { return { ...views[kart.i].fx.state, arrow: arrow.shown && !document.getElementById('wrong-way').classList.contains('hidden'), balls: balls.shown, pickups: drawn.shown(race.pickups) }; },
    get seen() { return { ...seen }; },
    // The fill: what the last frame drew of it (power-vis.js), the sim's own count of coins and bubbles still out, the speed
    // lines on screen and the view's width in degrees; null on a track with none. give() puts an item in the player's slot
    // (or rival n's), use() presses the item button for one step.
    get fill() { if (!powers) return null; return { ...powers.state, coinsOut: race.fill.coins.filter((c) => !c.got).length, bubblesOut: race.fill.bubbles.filter((b) => !(b.away > 0)).length, lines: lines.drawn, strength: lines.strength, fov: camera.fov }; },
    // The things to dodge: what the last frame drew of them, and each one in this race. passTime(t) sets the race's clock.
    get hazards() { return dodge ? { ...dodge.state, list: race.hazards.map((h) => ({ kind: h.kind, d: h.d, down: h.pins ? h.pins.filter((q) => q.down).length : 0 })) } : null; },
    // The characters beside the road: what the last frame drew of them.
    get folk() { return folk ? folk.state : null; },
    passTime(t) { begin(); race.time = t; place(1, 0, false); render(); return this.hazards; },
    give(item, n = null) { (n === null ? kart : rivals()[n]).item = item; place(1, 0, false); render(); return this.hud; },
    use() { begin(); const was = pilot; pilot = { input: () => ({ ...NONE, go: true, item: true }) }; stepN(1); pilot = was; render(); return this.kart; },
    get raceTime() { return race.time; },
    get placeLog() { return placeLog.slice(); },
    get blocks() { return drawn.blocks; },
    // Islands wake up: the time of day (0 morning, 1 sunset, 2 night), what grows on Meadow Isle, and the magpie's state
    get wake() { return track.alive ? { day: drawn.day, grown: drawn.grown, lamps: drawn.lamps, bird: { ...race.bird } } : null; },
    lap(n, d = 20) { begin(); putAt(d, 0, 20); for (const k of race.karts) { k.lap = n; k.lastLap = n; } if (race.fill) race.fill.lap = n; if (drawn.day !== undefined) drawn.day = Math.min(2, n - 1); place(1, 0, true); render(); return this.wake; },
    get places() { return track.places; },
    // L1b: which track is drawn, its length and its ribbons' lengths; how many cloud puffs are on screen (Block Loop has none)
    get track() { return { name: track.name, draw: track.draw, length: track.length, ribbons: track.ribbons.map((R) => R.length) }; },
    get puffs() { render(); return drawn.puffs || 0; }, // drawn first: the puffs are placed when a frame is drawn
    get pickupAt() { return track.pickups.map((row) => row[0].d); },
    get draw() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
    // K3c: the camera's view (far, near or onboard, and how far a switch has eased: 0 far, 1 near; inside: the picture is
    // from the driver's eyes now, with how high over the kart's road point), and where the player's kart
    // is drawn on screen: its middle (CAM.mid over the drawn kart) projected by the real camera, as a share of the
    // height from the top and of the width from the left
    get view() { return { name: cam.view, t: cam.t, inside: onboard(), up: camera.position.y - kart.y, head: views[kart.i].model.driver.userData.head.visible }; },
    // L2: the camera's clearance under the lowest road deck over it (metres), or null with no deck overhead
    get camRoof() { if (!roof) return null; const c = roof(cam.pos.x, cam.pos.z, kart.y); return c === null ? null : c - cam.pos.y; },
    get screen() {
      const r = views[kart.i].model.root.position, v = new THREE.Vector3(r.x, r.y + CAM.mid, r.z).project(camera);
      return { y: (1 - v.y) / 2, x: (1 + v.x) / 2 };
    },
    // the finish: seconds since the line, the camera's way round (0 behind, 1 in front), the confetti in the air, the
    // cat's bounce (m); showCard() runs on until the card is up
    get finish() { return { t: finT, u: kart.finished ? finishCam(cam, kart, finT, finSide, still.matches).u : 0, confetti: confetti.count, bounce: views[kart.i].model.driver.position.y - KART.catSeat.y }; },
    showCard() { for (let i = 0; i < 600 && kart.finished && !carded; i++) { simStep(); place(1, TUNING.dt, false); } render(); return this.card; },
    // Does anything but a kart stand between the camera and the player's cat (its feet, middle and ears)? Its size on
    // the way as a name, or null.
    get blocked() {
      const cat = new THREE.Box3().setFromObject(views[kart.i].model.driver), c = cat.getCenter(new THREE.Vector3()), karts = new Set(), things = [];
      for (const v of views) v.model.root.traverse((o) => karts.add(o));
      scene.traverse((o) => { if (o.isMesh && o.visible && !karts.has(o)) things.push(o); });
      for (const y of [cat.min.y + 0.4, c.y, cat.max.y]) {
        const to = new THREE.Vector3(c.x, y, c.z).sub(camera.position), ray = new THREE.Raycaster(camera.position, to.clone().normalize(), VIEW.near, to.length() - 0.5);
        const hit = ray.intersectObjects(things, false)[0];
        if (hit) return `${hit.object.name || hit.object.type} ${hit.distance.toFixed(1)} m from the camera`;
      }
      return null;
    },
    // drive with a bot brain ('good', 'sloppy', 'zero') or null for the keys and pad again
    bot(kind, route, slides) { pilot = kind ? makeBrain(kind, { ...(route ? { route } : {}), slides: !!slides }) : null; },
    // Run the race for this many seconds of its own time, at once (the page's clock stops driving the sim).
    // From the start screen or the countdown, the race starts at once (the countdown skipped).
    run(secs) { begin(); stepN(Math.round(secs / TUNING.dt)); return this.kart; },
    // Run on until the player's kart crosses the line for the last time (at most `secs`), and stop there.
    toFinish(secs = 300) { begin(); for (let n = Math.round(secs / TUNING.dt); n > 0 && !kart.finished; n--) stepN(1); return this.kart; },
    // The grid, racing but not yet stepped (the start screen and countdown skipped): for the grid screenshot.
    grid() { begin(); place(1, 0, true); render(); return this.kart; },
    // Stand the kart at d along the lap, lat across, at a speed, turned `turn` from the road line, the race started and
    // the camera settled behind (for screenshots, and live() hands it back to the page's clock).
    put(d, lat, speed, turn = 0, r = 0) { begin(); putAt(d, lat, speed, turn, kart, r); render(); return this.kart; },
    // Stand rival n (0 to 2) the same way.
    putRival(n, d, lat, speed, turn = 0, r = 0) { begin(); putAt(d, lat, speed, turn, rivals()[n], r); render(); return summary(rivals()[n]); },
    clearAhead() { begin(); clearAhead(); render(); },
    live() { manual = false; acc = 0; },
    // The sliding bot round the hairpin, stopped mid-slide once the sparks are orange; or just after its first boost.
    slide() { slideUntil(() => kart.slide.on && kart.slide.tier === 2); return this.kart; },
    driftScore(n) { if (kart.slide.on) kart.slide.score = n; }, // to see purple without driving a perfect bend
    boost() { let after = -1; slideUntil(() => { if (after < 0 && race.events.some((e) => e.type === 'boost')) after = 0; return after >= 0 && after++ >= 12; }); return this.kart; },
    // The ramp jump, stopped where the kart is highest over the road. Returns the kart and that height.
    fly() {
      begin(); pilot = makeBrain('good');
      putAt(track.rampMid - 50, 0, race.top); clearAhead();
      const over = () => kart.y - track.heightAt(kart.d);
      let best = 0;
      for (let i = 0; i < 600; i++) { stepN(1); if (kart.air && over() >= best) best = over(); else if (best > 0) break; }
      pilot = null; render(); return { ...this.kart, over: over() };
    },
    // The pack at d: the player behind the three rivals, closing on them; stopped at the first bump (at most 4 s).
    pack(d) {
      begin(); pilot = makeBrain('good');
      putAt(d, 0, race.top); [[10, -2.6], [10, 2.6], [17, 0]].forEach(([ahead, lat], n) => putAt(d + ahead, lat, 15, 0, rivals()[n]));
      let bump = null;
      for (let i = 0; i < 240 && !bump; i++) { stepN(1); bump = race.events.find((e) => e.type === 'bump'); }
      pilot = null; render(); return bump;
    },
    // P4a's race shots: the kart at d at top speed with an orange slide's boost running (its flames lit), the rivals out
    // of the way, held there (the page's clock no longer steps the sim). Returns the kart.
    boostAt(d) { begin(); putAt(d, 0, race.top); clearAhead(); kart.boost = TUNING.orangeBoost; stepN(3); render(); return this.kart; },
    // Draw calls and triangles with the kart at d and the three rivals just ahead of it, in view (shadows included).
    drawAt(d, r = 0) { begin(); putAt(d, 0, 0, 0, kart, r); [[7, -3], [7, 3], [13, 0]].forEach(([ahead, lat], n) => putAt(d + ahead, lat, 0, 0, rivals()[n], r)); render(); return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
    again() { again(); manual = false; },
  };
}
