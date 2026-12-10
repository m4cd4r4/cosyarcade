// Chess for Cosy Arcade: the board, the pieces and the ladder (levels.js). Wave 1: Star hunt, one piece at a
// time. Wave 2: Snack time (eat the sleeping pieces, keep off the squares an awake one watches) and Pawn race
// against the computer cat (ai.js). Wave 3: Small battles (a few pieces each, the cat takes back; red dots
// where the cat could take) and Catch the king (escape check, then checkmate in one; red glow on a king in
// check). Wave 4: Special moves (castling and en passant, each shown first by a ghost piece; a gold star marks
// where a special move lands) and the Full game (real chess against the cat, which gets a piece back per win;
// the child's own cat gives a hint; what each side has taken sits beside its cat; a game in progress is kept).
// Wave 5: Two players (a grown-up plays the dark pieces against the child on one laptop: the board stays as it
// is, a warm light sits behind the cat of whoever is to move, the grown-up picks what it starts with).
// Rules live in rules.js; rules, ladder and cat are pure and unit-tested. This file draws and takes input.
// Input: tap or click a piece or a glowing dot; arrows + Enter or Space; gamepad d-pad or stick + A, X undo,
// Y start again, B hint (shared/input.js); keys U undo, H hint.

import { drawPiece, starPath } from './pieces.js';
import {
  LEVELS, WORLDS, kindOf, levelsOf, stickerOf, startLevel, heroMoves, play, starsFor, solve, danger,
  raceMoves, racePlay, catMove, raceUndo, raceStars, isDuel, isSpecial, duelGame, battleDanger,
  checkMoves, checkPlay, checkMiss, checkReply, checkNext, checkRetry, checkStars, checkedKing, checkLead, checkGoal, checkClears,
  hintMove, gameHint, staleByChild, staleBack, gameSave, gameResume, takenIn, fullGame,
  PAIR_SETUPS, pairLevel, isPair, staleByGrownUp, levelOpen,
} from './levels.js';
import { choose } from './ai.js';
import { moodOf } from './moods.js';
import { fileOf, rankOf, sqOf, sqNamed, typeOf, colourOf, makeMove, fromFEN } from './rules.js';
import { sfx, unlock, setMuted } from './audio.js';
import { Input } from '../../shared/input.js';
import { mountWorld } from '../../shared/world.js';
import { settingOf } from '../../shared/settings.js';
import * as profiles from '../../shared/profiles.js';
import { CATS, catFor, buddyOf, drawCat2D } from '../../shared/cats.js';

export const TUNING = {
  MOVE_MS: 320,          // one move's slide
  HOP: 0.25,             // arc height of a slide, in squares
  KNIGHT_HOP: 0.9,       // the knight jumps higher: it is the piece that leaps
  SQUASH_MS: 200,        // landing squish
  BOB: 0.035,            // the hero's idle bob, in squares: "I'm the one to move"
  TOP_GAP: 92,           // room for the buttons and time pill above the board
  BOTTOM_GAP: 18,
  SIDE_FRAC: 0.17,       // each side panel's share of the width
  SIDE_MIN: 150,
  FRAME: 0.045,          // wooden frame, as a share of the board
  DOT_R: 0.17,           // move dot radius, in squares
  STAR_R: 0.32,
  PIECE: 1.08,           // piece size, in squares (tall pieces reach a little into the row above, like toys)
  BURST_N: 18,
  BURST_MS: 850,
  WOBBLE_MS: 340,
  CHEER_MS: 1100,
  DONE_DELAY_MS: 700,    // a beat after the last star before the results card
  CAT_THINK_MS: 650,     // the cat "thinks" this long before its move, so the child can watch it
  POUNCE_MS: 1300,       // after a guard pounces, this long until the level starts again
  Z_MS: 2600,            // one floating "z" over a sleeping piece
  ROUND_MS: 1100,        // Catch the king: a cleared round stays on screen this long before the next
  LEAD_MS: 700,          // a round that opens with the cat's move: this long to look at the board first
  DEMO_MS: 2600,         // Special moves: one loop of the ghost piece showing the move
  DEMO_ALPHA: 0.45,
  STALE_MS: 1500,        // Full game: a move that leaves the cat's king stuck wobbles this long, then comes back
  TRAY_COLS: 3,          // Full game: taken pieces beside each cat, this many per row
  CAT_FRONT: 21.5,       // a cat beside the board, in shared/cats.js units from its feet: its whiskers reach this far ahead,
  CAT_BACK: 25,          //   its tail this far behind,
  CAT_GAP: 4,            //   and it keeps this many pixels clear of the squares
  TURN_GLOW_R: 37,      // Two players: the light behind the cat of whoever is to move, in shared/cats.js units,
  TURN_GLOW_UP: 24,      //   centred this far above the cat's feet
  TURN_BOB: 0.07,        //   and that cat bobs this much, in squares
  MOOD_POP: 0.4,         // Full game: a cat's new mood face pops in with one hop this long (seconds)
  MOOD_HOP: 0.22,        //   this high, in squares
  COL: {
    special: '#ffc21a',  // the gold star where a special move lands, and the ring round a hint
    turn: 'rgba(255,205,60,', // + alpha: the light behind the cat of whoever is to move (two players)
    grownUp: '#7b80d6', small: '#ffb347', // the two people on the two-player strip
    last: 'rgba(123,128,214,.3)', // the two squares of the cat's last move
    light: '#fdf1d2', dark: '#93cf7f', frame: '#c4844f', frameDark: '#7a4a24',
    dot: 'rgba(40,110,40,.55)', ring: 'rgba(40,110,40,.8)', cursor: '#ffd400', heroGlow: 'rgba(255,230,120,.75)',
    danger: 'rgba(226,48,70,.72)', z: '#3a3d8f', check: 'rgba(235,40,60,', // + alpha: the red glow round a king in check
    star: '#ffd23f', starLine: '#c27c00', sky: ['#9fdcff', '#d9f3ff'], hill: ['#a9e08f', '#86cf6e'],
  },
};

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
let OPEN_ALL = TEST && params.has('unlock'); // the bots' override; a child's own switch is "Open every level" (isOpen)
// The cat's dice: seeded in test runs (?seed=), so a bot run plays the same games every time.
let rng = Math.random;
if (TEST && params.has('seed')) { let s = Number(params.get('seed')) >>> 0; rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

const pad = new Input({ home: $('home') });
const world = mountWorld({ game: 'chess', pad, onMute: (m) => setMuted(m) });
// The shared bar (mute, the clock when on, pause) sits top right and changes width: the chips to its left (again,
// undo, hint) start just past it (style.css reads --bar).
const topBar = document.querySelector('.ltw-bar');
if (topBar && window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--bar', Math.ceil(topBar.getBoundingClientRect().width + 16) + 'px')).observe(topBar);
const child = (() => { try { return profiles.current(); } catch (_) { return null; } })();
const catId = catFor(child);
const rivalId = buddyOf(catId); // the other family cat plays the dark pieces in a race

// --- saved progress: best stars per level, kept on the child's profile (memory only with no child picked) ---
// game: a full game in progress (levels.js gameSave), so a long game survives a break or the play clock.
// pairBack: the set-up the grown-up picked last for a two-player game; pairGame: a two-player game in progress
// (kept apart from `game`, so playing a grown-up never drops a game against the cat).
const save = { best: {}, game: null, pairBack: 0, pairGame: null };
try { const kept = (child && profiles.gameData('chess')) || {}; Object.assign(save.best, kept.best || {}); save.game = kept.game || null; save.pairBack = pairLevel(kept.pairBack).back; save.pairGame = kept.pairGame || null; } catch (_) { /* no storage */ }
function store() { try { if (child) profiles.setGameData('chess', { best: save.best, game: save.game, pairBack: save.pairBack, pairGame: save.pairGame }); } catch (_) { /* ignore */ } }
// Called when the board settles on the child's turn or the game ends (never between a move and the cat's reply).
// Two players: after every move, whoever is to move.
function keepGame() {
  if (!full()) return;
  if (two()) { save.pairGame = gameSave(g); store(); return; }
  if (g.pos.turn !== 'w' && !g.winner) return;
  save.game = gameSave(g); store();
}
const isOpen = (i) => levelOpen(save.best, i, OPEN_ALL || settingOf(child, 'levels.openAll') === true);
// A locked level button: its padlock wiggles and the soft nope plays (never a dead tap); nothing starts.
function notYet(b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); sfx.nope(); }

// --- state ---
let mode = 'levels';          // 'levels' | 'play' | 'done'
let levelIx = 0, g = null;    // levelIx -1 = a two-player game (pairLevel(save.pairBack))
let staleFrom = null;         // Two players: the state to go back to after the grown-up's stalemate move
let anim = null;              // { from, to, t, piece, hop, captured, then }
let squashT = 0, wobbleT = 0, cheerT = 0, doneT = -1, catT = -1, pounceT = -1, roundT = -1, leadT = -1, staleT = -1;
let wobbleSq = -1;            // the piece that wobbles (-1 = the hero or the selected piece)
let hint = null;              // Full game: { from, to } the child's cat is pointing at
let lastMove = null;          // { from, to } of the cat's last move (a soft tint, so the child sees what it did)
let mood = null;              // Full game and two players: { side: 'w' | 'b', v: -2..2, at: t } the face on the last mover's cat
let picking = -1;             // Snack time: the square a promoting pawn waits on while the child picks
let sel = -1;                 // Pawn race: the child's selected pawn
let cursor = null;            // board square the keys/pad point at; null = hidden (pointer in use)
let parts = [];
let t = 0;
let W = 0, H = 0, B = 0, S = 0, ox = 0, oy = 0, side = 0;
const kind = () => (g ? kindOf(g.level) : 'hunt');
const duel = () => !!g && isDuel(g.level); // race or battle: turn by turn against the cat, with undo
const chk = () => kind() === 'check';       // Catch the king: puzzle rounds
const picks = () => duel() || chk();         // the child picks which piece to move
const full = () => kind() === 'game';       // the full game
const two = () => !!g && isPair(g.level);   // two players: a full game with a grown-up in the cat's seat
const special = () => chk() && isSpecial(g.level); // castling and en passant rounds

// --- layout ---
function layout() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tall = W < H;
  side = tall ? 0 : Math.max(TUNING.SIDE_MIN, W * TUNING.SIDE_FRAC);
  const avail = H - TUNING.TOP_GAP - TUNING.BOTTOM_GAP - (tall ? H * 0.18 : 0);
  B = Math.max(200, Math.min(avail, W - 2 * side - 24));
  const bx = (W - B) / 2, by = TUNING.TOP_GAP + Math.max(0, (avail - B) / 2);
  const frame = B * TUNING.FRAME;
  S = (B - 2 * frame) / 8; ox = bx + frame; oy = by + frame;
}
window.addEventListener('resize', layout);
const sqX = (sq) => ox + fileOf(sq) * S + S / 2;
const sqY = (sq) => oy + (7 - rankOf(sq)) * S + S / 2;
function sqAt(px, py) {
  const f = Math.floor((px - ox) / S), r = 7 - Math.floor((py - oy) / S);
  return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : sqOf(f, r);
}

// --- screens ---
function show(m) {
  mode = m;
  $('screen-levels').classList.toggle('hidden', m !== 'levels');
  $('play-ui').classList.toggle('hidden', m !== 'play');
  $('screen-done').classList.toggle('hidden', m !== 'done');
  $('screen-pair').classList.add('hidden');
  if (m !== 'play') setPicking(-1);
}

// A round head on rounded shoulders, with a small face (the two-player strip: a grown-up and a child).
function drawPerson(ic, x, base, k, col) {
  ic.lineWidth = 6; ic.strokeStyle = '#5a2d0c'; ic.fillStyle = col; ic.lineJoin = 'round';
  ic.beginPath(); ic.moveTo(x - 46 * k, base); ic.quadraticCurveTo(x - 46 * k, base - 92 * k, x, base - 92 * k); ic.quadraticCurveTo(x + 46 * k, base - 92 * k, x + 46 * k, base); ic.closePath(); ic.fill(); ic.stroke();
  ic.beginPath(); ic.arc(x, base - 122 * k, 34 * k, 0, Math.PI * 2); ic.fill(); ic.stroke();
  ic.fillStyle = '#5a2d0c';
  for (const dx of [-12, 12]) { ic.beginPath(); ic.arc(x + dx * k, base - 128 * k, 4.5 * k, 0, Math.PI * 2); ic.fill(); }
  ic.lineWidth = 4 * k + 1; ic.lineCap = 'round'; ic.beginPath(); ic.arc(x, base - 120 * k, 14 * k, Math.PI * 0.2, Math.PI * 0.8); ic.stroke();
}

// The level-picker icon for each world: the piece itself, a sleeping snack, or two pawns facing off.
function drawWorldIcon(ic, w) {
  if (w === 'pair') {
    drawPerson(ic, 78, 206, 1, TUNING.COL.grownUp);
    drawPerson(ic, 164, 206, 0.66, TUNING.COL.small);
  } else if (w === 'snack') {
    drawPiece(ic, 'n', 110, 204, 168, { t: 1, sleep: true });
    ic.fillStyle = TUNING.COL.z; ic.font = '800 46px "Trebuchet MS", sans-serif'; ic.fillText('z', 160, 60); ic.font = '800 32px "Trebuchet MS", sans-serif'; ic.fillText('z', 186, 30);
  } else if (w === 'race') {
    drawPiece(ic, 'P', 70, 204, 150, { t: 1 });
    drawPiece(ic, 'p', 150, 204, 150, { t: 2 });
  } else if (w === 'battle') {
    drawPiece(ic, 'R', 72, 204, 160, { t: 1 });
    drawPiece(ic, 'n', 150, 204, 160, { t: 2 });
  } else if (w === 'check') {
    const glow = ic.createRadialGradient(110, 130, 10, 110, 130, 100);
    glow.addColorStop(0, TUNING.COL.check + '.85)'); glow.addColorStop(1, TUNING.COL.check + '0)');
    ic.fillStyle = glow; ic.fillRect(0, 0, 220, 220);
    drawPiece(ic, 'K', 110, 204, 176, { t: 1 });
  } else if (w === 'special') {
    // the king and its rook, and the gold star of a special move
    drawPiece(ic, 'R', 152, 204, 150, { t: 1 });
    drawPiece(ic, 'K', 76, 204, 160, { t: 2 });
    ic.shadowColor = 'rgba(255,200,0,.7)'; ic.shadowBlur = 12;
    starPath(ic, 168, 40, 30); ic.fillStyle = TUNING.COL.special; ic.fill();
    ic.shadowBlur = 0; ic.lineWidth = 4; ic.strokeStyle = TUNING.COL.starLine; ic.lineJoin = 'round'; ic.stroke();
  } else if (w === 'game') {
    drawPiece(ic, 'K', 68, 204, 160, { t: 1 });
    drawPiece(ic, 'k', 152, 204, 160, { t: 2 });
  } else {
    drawPiece(ic, w === 'knight' ? 'N' : w[0].toUpperCase(), 110, 204, 168, { t: 1 });
  }
}

function buildLevels() {
  const box = $('worlds');
  box.textContent = '';
  let primary = null;
  for (const w of WORLDS) {
    const card = document.createElement('div');
    card.className = 'world';
    card.dataset.world = w;
    const icon = document.createElement('canvas');
    icon.width = icon.height = 220;
    drawWorldIcon(icon.getContext('2d'), w);
    card.appendChild(icon);
    const row = document.createElement('div');
    row.className = 'lv';
    let anyOpen = false;
    levelsOf(w).forEach((l, n) => {
      const i = LEVELS.indexOf(l);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lv-btn'; b.dataset.level = l.id;
      b.setAttribute('aria-label', `${w} ${n + 1}`);
      const best = save.best[l.id] || 0;
      if (best) b.classList.add('won');
      b.append(String(n + 1));
      if (best) {
        const got = document.createElement('span');
        got.className = 'got';
        for (let k = 1; k <= 3; k++) { const s = document.createElement('span'); s.textContent = '⭐'; if (k > best) s.className = 'off'; got.appendChild(s); }
        b.appendChild(got);
      }
      if (!isOpen(i)) { b.classList.add('locked'); b.setAttribute('aria-disabled', 'true'); b.textContent = '🔒'; } else anyOpen = true;
      if (isOpen(i) && save.game && save.game.id === l.id) b.classList.add('going');
      if (isOpen(i) && !best && !primary) primary = b;
      b.addEventListener('click', () => { unlock(); if (isOpen(i)) begin(i); else notYet(b); });
      row.appendChild(b);
    });
    if (!anyOpen) card.classList.add('locked');
    card.appendChild(row);
    box.appendChild(card);
  }
  // Two players: its own strip, open from the start (a grown-up is there to teach). A green dot = a game kept.
  // Shown only when a grown-up switched it on for this child in the grown-ups' panel (shared/settings.js).
  if (!settingOf(child, 'chess.two')) { (primary || box.querySelector('.lv-btn:not(.locked)'))?.setAttribute('data-pad-primary', ''); return; }
  const card = document.createElement('div');
  card.className = 'world';
  card.dataset.world = 'pair';
  const icon = document.createElement('canvas');
  icon.width = icon.height = 220;
  drawWorldIcon(icon.getContext('2d'), 'pair');
  card.appendChild(icon);
  const row = document.createElement('div');
  row.className = 'lv';
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'lv-btn'; b.id = 'pair-open'; b.dataset.level = 'pair';
  b.setAttribute('aria-label', 'Two players');
  b.innerHTML = '<svg viewBox="0 0 100 100" width="34" height="34" aria-hidden="true"><path d="M34 22 L80 50 L34 78 Z" fill="#4cc95a" stroke="#5a2d0c" stroke-width="8" stroke-linejoin="round"/></svg>';
  if (save.pairGame) b.classList.add('going');
  b.addEventListener('click', () => { unlock(); openPair(); });
  row.appendChild(b);
  card.appendChild(row);
  box.appendChild(card);
  (primary || box.querySelector('.lv-btn:not(.locked)'))?.setAttribute('data-pad-primary', '');
}

// --- two players: the grown-up picks what it starts with (the eight Full game set-ups, drawn as its two rows) ---
function drawSetup(ic, l) {
  const q = 60, top = ic.canvas.height - 2 * q, pos = startLevel(l).pos; // room above for the tall pieces
  for (let r = 0; r < 2; r++) for (let f = 0; f < 8; f++) {
    ic.fillStyle = (7 - r + f) % 2 ? TUNING.COL.light : TUNING.COL.dark;
    ic.fillRect(f * q, top + r * q, q, q);
  }
  for (let r = 0; r < 2; r++) for (let f = 0; f < 8; f++) {
    const p = pos.board[sqOf(f, 7 - r)];
    if (p) drawPiece(ic, p, f * q + q / 2, top + r * q + q / 2 + q * 0.38, q * TUNING.PIECE, { t: 1, shadow: false });
  }
}
function openPair() {
  const box = $('setups');
  box.textContent = '';
  for (let n = 0; n < PAIR_SETUPS; n++) {
    const l = pairLevel(n);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'big-btn setup-btn'; b.dataset.setup = String(n + 1);
    b.setAttribute('aria-label', `Set-up ${n + 1}`);
    const c = document.createElement('canvas');
    c.width = 480; c.height = 136;
    drawSetup(c.getContext('2d'), l);
    b.appendChild(c);
    if (n === save.pairBack) { b.classList.add('picked'); b.setAttribute('data-pad-primary', ''); } // the last pick
    if (save.best[l.id]) b.classList.add('won');
    if (save.pairGame && save.pairGame.id === l.id) b.classList.add('going');
    b.addEventListener('click', () => { unlock(); save.pairBack = n; store(); begin(-1); });
    box.appendChild(b);
  }
  $('screen-pair').classList.remove('hidden');
  sfx.pick();
}
$('pair-back').addEventListener('click', () => $('screen-pair').classList.add('hidden'));

// fresh: start the level over (the "again" buttons); otherwise a full game left half-way carries on.
function begin(i, fresh = false) {
  levelIx = i;
  const l = i < 0 ? pairLevel(save.pairBack) : LEVELS[i];
  const slot = isPair(l) ? 'pairGame' : 'game';
  const kept = kindOf(l) === 'game' && save[slot] && save[slot].id === l.id;
  g = (kept && !fresh && gameResume(l, save[slot])) || startLevel(l);
  if (kept && !g.moves) { save[slot] = null; store(); }
  staleFrom = null;
  anim = null; parts = []; squashT = wobbleT = cheerT = 0; doneT = catT = pounceT = roundT = staleT = -1; sel = wobbleSq = -1;
  hint = lastMove = mood = null;
  leadT = g.lead ? TUNING.LEAD_MS : -1;
  setPicking(-1);
  if (duel()) autoSelect();
  if (cursor !== null) startCursor();
  $('undo').classList.toggle('hidden', !duel());
  $('hint').classList.toggle('hidden', !full());
  syncUndo();
  show('play');
  sfx.pick();
}

function finish() {
  const l = g.level;
  const stars = duel() ? raceStars(g) : chk() ? checkStars(g) : starsFor(l, g.moves);
  const first = !(save.best[l.id] > 0) && stars > 0;
  save.best[l.id] = Math.max(save.best[l.id] || 0, stars);
  const slot = isPair(l) ? 'pairGame' : 'game';
  if (save[slot] && save[slot].id === l.id) save[slot] = null;
  store();
  const spans = $('done-stars').children;
  for (let k = 0; k < 3; k++) {
    spans[k].className = k < stars ? '' : 'off';
    spans[k].style.animation = 'none'; void spans[k].offsetWidth; spans[k].style.animation = '';
  }
  const worldLevels = levelsOf(l.world);
  const lastOfWorld = isPair(l) || worldLevels[worldLevels.length - 1].id === l.id; // any two-player win earns its sticker
  world.levelDone({ stars, sticker: lastOfWorld && stars > 0 ? stickerOf(l.world) : null });
  const lost = stars === 0;
  const noNext = levelIx < 0 || levelIx >= LEVELS.length - 1; // a two-player game, or the last rung
  $('screen-done').classList.toggle('lost', lost);
  $('done-next').classList.toggle('hidden', lost || noNext);
  // the pad's A goes to "next" after a win, and to "again" after a lost race
  $('done-next').toggleAttribute('data-pad-primary', !lost);
  $('done-again').toggleAttribute('data-pad-primary', lost || noNext);
  show('done');
  if (lost) sfx.nope(); else sfx.win();
  if (first) buildLevels();
}

$('done-next').addEventListener('click', () => begin(Math.min(levelIx + 1, LEVELS.length - 1)));
$('done-again').addEventListener('click', () => begin(levelIx, true));
$('done-levels').addEventListener('click', () => { buildLevels(); show('levels'); });
$('to-levels').addEventListener('click', () => { buildLevels(); show('levels'); });
$('again').addEventListener('click', () => begin(levelIx, true));
$('undo').addEventListener('click', () => undo());
$('hint').addEventListener('click', () => { unlock(); askHint(); });

// --- promotion picker (Snack time) ---
for (const b of document.querySelectorAll('.piece-btn')) {
  drawPiece(b.querySelector('canvas').getContext('2d'), b.dataset.promo.toUpperCase(), 100, 186, 150, { t: 1 });
  b.addEventListener('click', () => { unlock(); pickPromo(b.dataset.promo); });
}
function setPicking(sq) { picking = sq; $('screen-promo').classList.toggle('hidden', sq < 0); }
function pickPromo(letter) {
  if (picking < 0) return;
  const sq = picking;
  setPicking(-1);
  heroGo(sq, letter);
}

// --- moving ---
const busy = () => !!anim || doneT >= 0 || catT >= 0 || pounceT >= 0 || roundT >= 0 || leadT >= 0 || staleT >= 0 || picking >= 0;

// What the board offers right now, worked out once per position and selection (a full game has thirty-odd
// moves, and the frame loop asks sixty times a second):
//   dots: where the selected piece may go ({ to, red: the cat could take it there, gold: a special move })
//   from: the child's pieces that can move (duels)
let offerKey = null, offerVal = { dots: [], from: [] };
function offer() {
  if (!g || busy()) return { dots: [], from: [] };
  if (offerKey && offerKey.g === g && offerKey.sel === sel) return offerVal;
  const k = kind();
  const all = duel() ? raceMoves(g) : chk() ? checkMoves(g) : heroMoves(g);
  const mine = picks() ? all.filter((m) => m.from === sel) : all;
  const seen = new Set();
  const dots = [];
  for (const m of mine) {
    if (seen.has(m.to)) continue; // a promoting pawn: one dot, whatever it becomes
    seen.add(m.to);
    const red = (k === 'snack' && danger(g, m.to)) || ((k === 'battle' || k === 'game') && battleDanger(g, m.from, m.to));
    dots.push({ to: m.to, red, gold: m.flag === 'ep' || m.flag === 'castleK' || m.flag === 'castleQ' });
  }
  offerKey = { g, sel };
  offerVal = { dots, from: duel() ? [...new Set(all.map((m) => m.from))] : [] };
  return offerVal;
}
// Where the selected piece may go.
const targets = () => offer().dots.map((d) => d.to);
const movable = () => offer().from;
const firstMovable = () => movable()[0] ?? sqNamed('e2');
function autoSelect() { const m = movable(); sel = m.length === 1 ? m[0] : -1; }
function syncUndo() {
  $('undo').disabled = !(duel() && g && g.history.length && !busy() && !g.winner);
  $('hint').disabled = !(full() && g && !busy() && !g.winner && g.pos.turn === 'w' && !hint);
}

function tryMove(sq) {
  if (mode !== 'play' || !g || busy() || g.done) return false;
  if (duel()) return raceTap(sq);
  if (chk()) return checkTap(sq);
  if (sq === g.hero) { squashT = TUNING.SQUASH_MS; sfx.pick(); return false; }
  if (!targets().includes(sq)) { wobbleT = TUNING.WOBBLE_MS; sfx.nope(); return false; }
  if (heroMoves(g).some((m) => m.to === sq && m.promo) && kind() === 'snack') { setPicking(sq); sfx.pick(); return true; }
  return heroGo(sq, 'q');
}

function heroGo(sq, promo) {
  const from = g.hero, piece = g.pos.board[from], captured = g.pos.board[sq], capturedSleep = g.sleep.includes(sq);
  const r = play(g, sq, promo);
  if (!r.ok) return false;
  g = r.g;
  anim = { from, to: sq, t: 0, piece, captured, capturedSleep, got: r.got && kind() === 'hunt', hop: typeOf(piece) === 'n' ? TUNING.KNIGHT_HOP : TUNING.HOP, then: () => heroLanded(r) };
  if (typeOf(piece) === 'n') sfx.hop();
  return true;
}

function heroLanded(r) {
  squashT = TUNING.SQUASH_MS;
  sfx.move();
  const col = kind() === 'snack' ? '#ff9f43' : TUNING.COL.star;
  if (r.got) { burst(sqX(r.move.to), sqY(r.move.to), col); sfx.star(); cheerT = TUNING.CHEER_MS; }
  if (r.promoted) { burst(sqX(r.move.to), sqY(r.move.to), '#ff6fa8'); sfx.promote(); }
  if (r.pounce >= 0) {
    // the guard leaps onto the hero; then the level starts again
    const to = r.move.to, guard = g.pos.board[r.pounce];
    const board = g.pos.board.slice(); board[to] = guard; board[r.pounce] = null;
    const hero = g.pos.board[to];
    g = { ...g, pos: { ...g.pos, board } };
    anim = { from: r.pounce, to, t: 0, piece: guard, captured: hero, hop: typeOf(guard) === 'n' ? TUNING.KNIGHT_HOP : TUNING.HOP * 1.6, then: () => { sfx.oops(); pounceT = TUNING.POUNCE_MS; } };
    return;
  }
  if (r.stuck) { wobbleT = TUNING.WOBBLE_MS; sfx.oops(); pounceT = TUNING.POUNCE_MS; return; } // no move left: start again
  if (g.done) doneT = TUNING.DONE_DELAY_MS;
}

function raceTap(sq) {
  const mover = two() ? g.pos.turn : 'w'; // two players: whoever is to move picks one of its own pieces
  if (colourOf(g.pos.board[sq]) === mover && movable().includes(sq)) { sel = sq; squashT = TUNING.SQUASH_MS; sfx.pick(); return false; }
  if (sel < 0 || !targets().includes(sq)) { wobbleT = TUNING.WOBBLE_MS; sfx.nope(); return false; }
  return raceGo({ from: sel, to: sq });
}

// What a move's slide needs beyond the piece itself: castling brings the rook over (`also`), and en passant
// takes a pawn that is not on the landing square (`capturedAt`).
function slideOf(m, piece, captured) {
  const a = { from: m.from, to: m.to, t: 0, piece, captured, hop: typeOf(piece) === 'n' ? TUNING.KNIGHT_HOP : TUNING.HOP };
  const rook = colourOf(piece) === 'w' ? 'R' : 'r';
  if (m.flag === 'castleK') a.also = { piece: rook, from: m.to + 1, to: m.to - 1 };
  if (m.flag === 'castleQ') a.also = { piece: rook, from: m.to - 2, to: m.to + 1 };
  if (m.flag === 'ep') { a.captured = m.captured; a.capturedAt = m.to + (colourOf(piece) === 'w' ? -8 : 8); }
  return a;
}

function raceGo(m) {
  const piece = g.pos.board[m.from], captured = g.pos.board[m.to];
  const r = racePlay(g, m);
  if (!r.ok) return false;
  const childMove = colourOf(piece) === 'w', before = g;
  g = r.g;
  sel = childMove ? m.to : sel;
  if (childMove) hint = null;
  mood = null;
  anim = { ...slideOf(r.move, piece, captured), then: () => raceLanded(r, childMove, before) };
  if (typeOf(piece) === 'n' && full()) sfx.hop();
  syncUndo();
  return true;
}

function raceLanded(r, childMove, before) {
  squashT = TUNING.SQUASH_MS;
  sfx.move();
  if (r.move.captured) burst(sqX(r.move.to), sqY(r.move.to), childMove ? TUNING.COL.star : '#7b80d6');
  if (r.promoted) { burst(sqX(r.move.to), sqY(r.move.to), '#ff6fa8'); sfx.promote(); }
  if (childMove && r.move.captured && !full()) cheerT = TUNING.CHEER_MS; // a full game: the mood says how good the take was
  if (!childMove) lastMove = { from: r.move.from, to: r.move.to };
  if (staleByChild(g)) {
    // the cat's king has no move but is not in danger: nobody wins that way, so the move comes back
    sel = -1; wobbleSq = g.pos.board.indexOf('k'); wobbleT = TUNING.STALE_MS; sfx.oops(); staleT = TUNING.STALE_MS;
    if (two()) lastMove = null;
    return;
  }
  if (staleByGrownUp(g)) {
    // two players: the grown-up did the same to the child's king, and that move comes back too
    sel = -1; lastMove = null; wobbleSq = g.pos.board.indexOf('K'); wobbleT = TUNING.STALE_MS; sfx.oops(); staleFrom = before; staleT = TUNING.STALE_MS;
    return;
  }
  if (two()) lastMove = { from: r.move.from, to: r.move.to }; // each player sees what the other just did
  // the mover's cat pulls a face: how good that move was (graded once the piece has landed, so the slide never waits)
  if (full()) mood = { side: before.pos.turn, v: moodOf(before.pos, r.move, fullGame), at: t };
  if (g.winner) { if (g.winner === 'w') cheerT = TUNING.CHEER_MS * 1.5; sel = -1; keepGame(); doneT = TUNING.DONE_DELAY_MS * (g.winner === 'w' ? 1 : 1.6); return; }
  if (full() && checkedKing(g.pos) >= 0) sfx.check();
  if (two()) { sel = -1; autoSelect(); if (cursor !== null) startCursor(); keepGame(); } // no cat: the other player moves
  else if (childMove) catT = TUNING.CAT_THINK_MS;
  else { autoSelect(); if (cursor !== null && sel >= 0) cursor = sel; keepGame(); }
  syncUndo();
}

// Full game: the child's own cat points at a good move (it counts as help for the stars, like a take-back).
function askHint() {
  if (mode !== 'play' || !full() || busy() || g.winner || g.pos.turn !== 'w' || hint) return;
  const m = hintMove(g, rng);
  if (!m) return;
  g = gameHint(g);
  hint = { from: m.from, to: m.to };
  sel = m.from;
  if (cursor !== null) cursor = m.from;
  cheerT = TUNING.CHEER_MS * 0.6;
  sfx.hint();
  syncUndo();
}

// --- Catch the king: pick the piece that can save the king (or give mate); a piece with no move is a miss ---
function checkTap(sq) {
  if (colourOf(g.pos.board[sq]) === 'w') {
    if (checkMoves(g, sq).length) { sel = sq; wobbleSq = -1; squashT = TUNING.SQUASH_MS; sfx.pick(); return false; }
    g = checkMiss(g); sel = -1; wobbleSq = sq; wobbleT = TUNING.WOBBLE_MS; sfx.nope(); return false;
  }
  if (sel < 0 || !targets().includes(sq)) { wobbleSq = -1; wobbleT = TUNING.WOBBLE_MS; sfx.nope(); return false; }
  const m = { from: sel, to: sq }, piece = g.pos.board[sel], captured = g.pos.board[sq];
  const r = checkPlay(g, m);
  if (!r.ok) return false;
  g = r.g;
  sel = -1;
  anim = { ...slideOf(r.move, piece, captured), then: () => checkLanded(r) };
  if (typeOf(piece) === 'n') sfx.hop();
  return true;
}

function checkLanded(r) {
  squashT = TUNING.SQUASH_MS;
  sfx.move();
  if (r.promoted || r.move.promo) { burst(sqX(r.move.to), sqY(r.move.to), '#ff6fa8'); sfx.promote(); }
  if (r.cleared) {
    // saved the king (or caught the cat's): sparkle on the king that was in danger; a special move sparkles where it landed
    const k = special() ? r.move.to : r.mate ? g.pos.board.indexOf('k') : g.pos.board.indexOf('K');
    burst(sqX(k), sqY(k), TUNING.COL.star); sfx.star(); cheerT = TUNING.CHEER_MS;
    roundT = TUNING.ROUND_MS;
    return;
  }
  catT = TUNING.CAT_THINK_MS; // not mate: the cat's king steps away, then the round starts again
}

function checkCatTurn() {
  const m = checkReply(g, rng);
  if (!m) { sfx.oops(); pounceT = TUNING.POUNCE_MS; return; }
  const piece = g.pos.board[m.from], captured = g.pos.board[m.to];
  g = { ...g, pos: makeMove(g.pos, m) };
  anim = { from: m.from, to: m.to, t: 0, piece, captured, hop: TUNING.HOP, then: () => { sfx.oops(); pounceT = TUNING.POUNCE_MS; } };
}

function nextRound() {
  g = checkNext(g);
  sel = -1; lastMove = null;
  if (g.done) { doneT = 1; return; }
  leadT = g.lead ? TUNING.LEAD_MS : -1;
  sfx.pick();
  if (cursor !== null) startCursor();
}

// A round that opens with the cat's move (en passant: its pawn runs two squares, right past the child's).
function playLead() {
  const r = checkLead(g);
  if (!r.move) return;
  const piece = g.pos.board[r.move.from];
  g = r.g;
  anim = { ...slideOf(r.move, piece, null), then: () => { sfx.move(); lastMove = { from: r.move.from, to: r.move.to }; if (cursor !== null) startCursor(); } };
}

function catTurn() {
  if (chk()) return checkCatTurn();
  const m = catMove(g, rng);
  if (!m) return;
  raceGo(m);
}

function undo() {
  if (mode !== 'play' || !duel() || busy() || !g.history.length || g.winner) return;
  g = raceUndo(g);
  hint = lastMove = staleFrom = mood = null;
  sel = -1; autoSelect();
  sfx.pick();
  keepGame();
  syncUndo();
}

function burst(x, y, col) {
  for (let i = 0; i < TUNING.BURST_N; i++) {
    const a = (i / TUNING.BURST_N) * Math.PI * 2, v = (0.6 + Math.random() * 0.8) * S * 2.4;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - S, life: TUNING.BURST_MS, col, r: S * (0.06 + Math.random() * 0.05) });
  }
}

canvas.addEventListener('pointerdown', (e) => {
  unlock();
  cursor = null;
  const sq = sqAt(e.clientX, e.clientY);
  if (sq >= 0) tryMove(sq);
});

function startCursor() { cursor = duel() ? (sel >= 0 ? sel : firstMovable()) : chk() ? (sel >= 0 ? sel : g.pos.board.indexOf('K')) : g.hero; }
function nudge(df, dr) {
  if (mode !== 'play' || !g || picking >= 0) return;
  if (cursor === null) { startCursor(); return; }
  const f = Math.max(0, Math.min(7, fileOf(cursor) + df)), r = Math.max(0, Math.min(7, rankOf(cursor) + dr));
  cursor = sqOf(f, r);
}
window.addEventListener('keydown', (e) => {
  if (mode !== 'play' || picking >= 0) return;
  const k = e.key;
  const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  if (dirs[k]) { e.preventDefault(); unlock(); nudge(...dirs[k]); }
  else if (k === 'Enter' || k === ' ') { e.preventDefault(); unlock(); if (cursor === null) startCursor(); else tryMove(cursor); }
  else if (k === 'Backspace' || k === 'u') { e.preventDefault(); undo(); }
  else if (k === 'h') { e.preventDefault(); unlock(); askHint(); }
});

function padPlay() {
  if (mode !== 'play' || picking >= 0) return;
  if (pad.pressed('menuLeft')) nudge(-1, 0);
  if (pad.pressed('menuRight')) nudge(1, 0);
  if (pad.pressed('menuUp')) nudge(0, 1);
  if (pad.pressed('menuDown')) nudge(0, -1);
  if (pad.pressed('a')) { pad.use('a'); if (cursor === null) startCursor(); else tryMove(cursor); }
  if (pad.pressed('x')) { pad.use('x'); undo(); }
  if (pad.pressed('y')) { pad.use('y'); begin(levelIx, true); }
  if (pad.pressed('b')) { pad.use('b'); askHint(); }
}

// --- drawing ---
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, TUNING.COL.sky[0]); sky.addColorStop(1, TUNING.COL.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const [i, col] of TUNING.COL.hill.entries()) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * (0.78 + i * 0.07) + Math.sin(x / (180 + i * 70) + i * 2) * H * 0.03);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
}

function drawBoard() {
  const frame = B * TUNING.FRAME, bx = ox - frame, by = oy - frame;
  ctx.fillStyle = 'rgba(40,20,0,.25)'; rr(bx + 6, by + 10, B, B, frame * 1.4); ctx.fill();
  const wood = ctx.createLinearGradient(bx, by, bx + B, by + B);
  wood.addColorStop(0, TUNING.COL.frame); wood.addColorStop(1, TUNING.COL.frameDark);
  ctx.fillStyle = wood; rr(bx, by, B, B, frame * 1.4); ctx.fill();
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    ctx.fillStyle = (r + f) % 2 ? TUNING.COL.light : TUNING.COL.dark;
    ctx.fillRect(ox + f * S, oy + (7 - r) * S, S + 0.5, S + 0.5);
  }
}

function drawStar(x, y, r, spin) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
  ctx.shadowColor = 'rgba(255,200,0,.7)'; ctx.shadowBlur = r * 0.6;
  starPath(ctx, 0, 0, r); ctx.fillStyle = TUNING.COL.star; ctx.fill();
  ctx.shadowBlur = 0; ctx.lineWidth = r * 0.12; ctx.strokeStyle = TUNING.COL.starLine; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

function glowAt(sq, col) {
  const glow = ctx.createRadialGradient(sqX(sq), sqY(sq), S * 0.1, sqX(sq), sqY(sq), S * 0.55);
  glow.addColorStop(0, col); glow.addColorStop(1, 'rgba(255,230,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(sqX(sq) - S / 2, sqY(sq) - S / 2, S, S);
}

function drawZ(sq) {
  for (let k = 0; k < 2; k++) {
    const u = ((t * 1000 + sq * 397 + k * TUNING.Z_MS / 2) % TUNING.Z_MS) / TUNING.Z_MS;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
    ctx.fillStyle = TUNING.COL.z;
    ctx.font = `800 ${Math.round(S * (0.22 + u * 0.12))}px "Trebuchet MS", sans-serif`;
    ctx.fillText('z', sqX(sq) + S * (0.16 + u * 0.18), sqY(sq) - S * (0.45 + u * 0.45));
  }
  ctx.globalAlpha = 1;
}

function drawPlay(dt) {
  drawBoard();
  if (lastMove) for (const s of [lastMove.from, lastMove.to]) { ctx.fillStyle = TUNING.COL.last; ctx.fillRect(ox + fileOf(s) * S, oy + (7 - rankOf(s)) * S, S, S); }
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const k = kind();
  const hero = picks() ? sel : g.hero;
  // a king in check glows red (the cat's king too, once it is checkmated)
  const ck = anim ? -1 : checkedKing(g.pos);
  if (ck >= 0) {
    const glow = ctx.createRadialGradient(sqX(ck), sqY(ck), S * 0.08, sqX(ck), sqY(ck), S * 0.62);
    glow.addColorStop(0, TUNING.COL.check + (0.6 + pulse * 0.3) + ')'); glow.addColorStop(1, TUNING.COL.check + '0)');
    ctx.fillStyle = glow; ctx.fillRect(sqX(ck) - S / 2, sqY(ck) - S / 2, S, S);
  }
  // stars still to collect (a star stays until the piece lands on it)
  if (k === 'hunt') {
    const showStars = anim && anim.got ? [...g.left, anim.to] : g.left;
    for (const s of showStars) drawStar(sqX(s), sqY(s) + Math.sin(t * 2.4 + s) * S * 0.04, S * TUNING.STAR_R, Math.sin(t * 1.5 + s) * 0.15);
  }
  // where the piece may go: dots on empty squares, a ring on a star or a piece to take; red where a guard watches
  // a gold star where a special move lands (castling, en passant)
  for (const { to: s, red, gold } of offer().dots) {
    if (gold) { drawStar(sqX(s), sqY(s), S * 0.24 * (0.92 + pulse * 0.12), 0); continue; }
    ctx.beginPath();
    if ((k === 'hunt' && g.left.includes(s)) || g.pos.board[s]) {
      ctx.arc(sqX(s), sqY(s), S * 0.44, 0, Math.PI * 2); ctx.lineWidth = S * 0.07; ctx.strokeStyle = red ? TUNING.COL.danger : TUNING.COL.ring; ctx.stroke();
    } else {
      ctx.arc(sqX(s), sqY(s), S * TUNING.DOT_R * (0.92 + pulse * 0.12), 0, Math.PI * 2); ctx.fillStyle = red ? TUNING.COL.danger : TUNING.COL.dot; ctx.fill();
    }
  }
  // the move the child's cat is pointing at
  if (hint && !busy()) { ctx.beginPath(); ctx.arc(sqX(hint.to), sqY(hint.to), S * (0.4 + pulse * 0.05), 0, Math.PI * 2); ctx.lineWidth = S * 0.09; ctx.strokeStyle = TUNING.COL.special; ctx.stroke(); }
  // the child's pawns that can move, when none is picked yet (race)
  for (const s of movable()) if (s !== sel) glowAt(s, `rgba(255,230,120,${0.25 + pulse * 0.3})`);
  if (!anim && hero >= 0 && !g.done && pounceT < 0) glowAt(hero, TUNING.COL.heroGlow);
  // every piece still standing, except the one in the air
  for (let sq = 0; sq < 64; sq++) {
    const p = g.pos.board[sq];
    if (!p || (anim && (sq === anim.to || (anim.also && sq === anim.also.to)))) continue;
    const isHero = sq === hero;
    const asleep = k === 'snack' && g.sleep.includes(sq);
    let x = sqX(sq), y = sqY(sq);
    if (isHero && !anim && !g.done && pounceT < 0) y -= Math.abs(Math.sin(t * 3)) * S * TUNING.BOB * 2;
    if (wobbleT > 0 && !anim && sq === (wobbleSq >= 0 ? wobbleSq : hero)) x += Math.sin((wobbleT / TUNING.WOBBLE_MS) * Math.PI * 6) * S * 0.07 * (wobbleT / TUNING.WOBBLE_MS);
    const mine = colourOf(p) === 'w' && (picks() || isHero); // wall pawns keep a plain face
    const happy = (mine && (cheerT > 0 || (g.done && (!duel() || g.winner === 'w')))) || (colourOf(p) === 'b' && (pounceT >= 0 || g.winner === 'b')) ? 1 : 0;
    drawPiece(ctx, p, x, y + S * 0.38, S * TUNING.PIECE, { t: t + sq, happy, sleep: asleep, squash: isHero ? squashT / TUNING.SQUASH_MS : 0 });
    if (asleep) drawZ(sq);
  }
  // Special moves: a ghost piece shows the move (the first round of a level, and again after a miss)
  if (special() && !busy() && (g.round === 0 || g.tries > 0)) drawDemo();
  // the piece in the air, with what it is about to take still standing under it
  if (anim) {
    anim.t += dt / TUNING.MOVE_MS;
    const u = Math.min(1, anim.t), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const cap = anim.capturedAt ?? anim.to;
    if (anim.captured) drawPiece(ctx, anim.captured, sqX(cap), sqY(cap) + S * 0.38, S * TUNING.PIECE, { t, sleep: !!anim.capturedSleep });
    if (anim.also) { const a = anim.also; drawPiece(ctx, a.piece, sqX(a.from) + (sqX(a.to) - sqX(a.from)) * e, sqY(a.to) + S * 0.38 - Math.sin(u * Math.PI) * S * TUNING.KNIGHT_HOP, S * TUNING.PIECE, { t }); } // castling: the rook hops over
    const dist = Math.hypot(fileOf(anim.to) - fileOf(anim.from), rankOf(anim.to) - rankOf(anim.from));
    const hx = sqX(anim.from) + (sqX(anim.to) - sqX(anim.from)) * e;
    const hy = sqY(anim.from) + (sqY(anim.to) - sqY(anim.from)) * e - Math.sin(u * Math.PI) * S * anim.hop * Math.min(2, 0.6 + dist * 0.25);
    drawPiece(ctx, anim.piece, hx, hy + S * 0.38, S * TUNING.PIECE, { t });
    if (u >= 1) { const a = anim; anim = null; a.then(); }
  }
  // keys / pad cursor
  if (cursor !== null) {
    ctx.lineWidth = Math.max(4, S * 0.08); ctx.strokeStyle = TUNING.COL.cursor;
    rr(ox + fileOf(cursor) * S + 3, oy + (7 - rankOf(cursor)) * S + 3, S - 6, S - 6, S * 0.16); ctx.stroke();
  }
  // sparkles
  for (const p of parts) {
    p.life -= dt; p.x += (p.vx * dt) / 1000; p.y += (p.vy * dt) / 1000; p.vy += (S * 6 * dt) / 1000;
    ctx.globalAlpha = Math.max(0, p.life / TUNING.BURST_MS);
    starPath(ctx, p.x, p.y, p.r * 1.6); ctx.fillStyle = p.col; ctx.fill();
  }
  ctx.globalAlpha = 1;
  parts = parts.filter((p) => p.life > 0);
  drawSides();
}
const nameAt = (sq) => 'abcdefgh'[fileOf(sq)] + (rankOf(sq) + 1);

// The round's special move, played over and over by a see-through piece (castling: the rook hops too).
function drawDemo() {
  const m = checkGoal(g)[0];
  if (!m) return;
  const u = ((t * 1000) % TUNING.DEMO_MS) / TUNING.DEMO_MS;
  const v = Math.min(1, u / 0.5), e = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
  const a = slideOf(m, m.piece, null);
  const ghost = (piece, from, to, hop) => drawPiece(ctx, piece, sqX(from) + (sqX(to) - sqX(from)) * e, sqY(from) + (sqY(to) - sqY(from)) * e + S * 0.38 - Math.sin(v * Math.PI) * S * hop, S * TUNING.PIECE, { t, shadow: false });
  ctx.globalAlpha = TUNING.DEMO_ALPHA * Math.min(1, u / 0.08) * (u < 0.85 ? 1 : (1 - u) / 0.15);
  ghost(a.piece, a.from, a.to, TUNING.HOP);
  if (a.also) ghost(a.also.piece, a.also.from, a.also.to, TUNING.KNIGHT_HOP);
  ctx.globalAlpha = 1;
}

// Full game: what each side has taken, resting (eyes shut) above its cat.
let trayKey = null, trayVal = { w: [], b: [] };
function drawTrays(rx) {
  if (trayKey !== g.pos) { trayKey = g.pos; trayVal = takenIn(g); }
  const n = TUNING.TRAY_COLS, size = Math.min(side / (n + 0.6), S * 0.6);
  const put = (list, cx) => list.forEach((p, i) => drawPiece(ctx, p, cx + ((i % n) - (n - 1) / 2) * size * 0.95, oy + size * 0.9 + Math.floor(i / n) * size * 0.95, size, { t: 1, shadow: false, sleep: true }));
  put(trayVal.b, side / 2 + 6); // the child's catch, above its own cat
  put(trayVal.w, rx);           // the cat's
}

// Where a cat stands beside the board (its feet's x) and how big it is drawn: as big as before where there is
// room, smaller where the gap between the squares and the screen edge is narrow, so it never covers a piece on
// an edge file (a full game uses every square) and its tail stays on screen. dir: 1 = left of the board, facing
// right; -1 = right of it, facing left.
function catSpot(id, dir) {
  const size = (CATS[id] && CATS[id].size) || 1, F = TUNING.CAT_FRONT, K = TUNING.CAT_BACK, gap = TUNING.CAT_GAP;
  const room = (dir > 0 ? ox : W - ox - 8 * S) - gap;
  const scale = Math.min(Math.min(side, S * 2.2) / 34, room / ((F + K) * size));
  const k = scale * size, mid = dir > 0 ? side / 2 + 6 : W - side / 2 - 6;
  const x = dir > 0 ? Math.max(K * k, Math.min(mid, ox - gap - F * k)) : Math.min(W - K * k, Math.max(mid, ox + 8 * S + gap + F * k));
  return { x, scale };
}

function drawSides() {
  if (!side) return;
  // left: the child's cat cheering
  const cy = oy + 8 * S - 6;
  const me = catSpot(catId, 1);
  // Two players: a warm light behind the cat of whoever is to move, and that cat bobs
  const toMove = two() && !g.winner ? g.pos.turn : null;
  const turnBob = Math.abs(Math.sin(t * 4)) * S * TUNING.TURN_BOB;
  const turnGlow = (id, spot) => {
    const k = spot.scale * ((CATS[id] && CATS[id].size) || 1), r = TUNING.TURN_GLOW_R * k, y = cy - TUNING.TURN_GLOW_UP * k;
    const glow = ctx.createRadialGradient(spot.x, y, r * 0.15, spot.x, y, r);
    glow.addColorStop(0, TUNING.COL.turn + (0.8 + 0.15 * Math.sin(t * 4)) + ')'); glow.addColorStop(1, TUNING.COL.turn + '0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(spot.x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  if (toMove === 'w') turnGlow(catId, me);
  // a cat's mood (full game): the face of the last mover's cat, popping in with one small hop
  const moodOn = (c) => (mood && mood.side === c ? mood.v : 0);
  const moodHop = (c) => { const age = mood && mood.side === c && mood.v ? t - mood.at : 1; return age < TUNING.MOOD_POP ? Math.sin((age / TUNING.MOOD_POP) * Math.PI) * S * TUNING.MOOD_HOP : 0; };
  const hop = (cheerT > 0 ? Math.abs(Math.sin((cheerT / TUNING.CHEER_MS) * Math.PI * 3)) * S * 0.5 : toMove === 'w' ? turnBob : 0) + moodHop('w');
  ctx.save(); ctx.translate(me.x, cy - hop);
  drawCat2D(ctx, catId, { t, scale: me.scale, happy: cheerT > 0 || (g && g.done && (!duel() || g.winner === 'w')), mood: moodOn('w'), onGround: true, facing: 1 });
  ctx.restore();
  const rx = W - side / 2 - 6;
  const k = kind();
  if (picks()) {
    // right: the other cat plays the dark pieces; it bobs while it thinks, and is glad when it gets away
    const glad = g.winner === 'b' || (chk() && pounceT >= 0);
    const think = catT >= 0 ? Math.abs(Math.sin(t * 9)) * S * 0.12 : 0;
    const glee = glad ? Math.abs(Math.sin(t * 6)) * S * 0.4 : 0;
    const them = catSpot(rivalId, -1);
    if (toMove === 'b') turnGlow(rivalId, them);
    ctx.save(); ctx.translate(them.x, cy - think - glee - (toMove === 'b' ? turnBob : 0) - moodHop('b'));
    drawCat2D(ctx, rivalId, { t: t + 1.3, scale: them.scale, happy: glad, mood: moodOn('b'), onGround: true, facing: -1 });
    ctx.restore();
    if (catT >= 0) for (let i = 0; i < 3; i++) { // thinking dots
      ctx.globalAlpha = 0.4 + 0.6 * Math.max(0, Math.sin(t * 6 - i * 0.8));
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(rx - S * 0.5 + i * S * 0.5, cy - S * 3.4, S * 0.14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (full()) drawTrays(rx);
    return;
  }
  if (k === 'snack') {
    // right: every dark piece of the level; the eaten ones turn into stars
    const all = [...(g.level.sleep || []), ...(g.level.guards || [])].map((x) => { const [p, at] = x.split('@'); return { p, sq: sqNamed(at) }; });
    const r = Math.min(side * 0.3, S * 0.5), step = r * 2.3;
    const top = oy + 4 * S - ((all.length - 1) * step) / 2;
    all.forEach(({ p, sq }, i) => {
      const y = top + i * step;
      if (g.left.includes(sq)) drawPiece(ctx, p, rx, y + r * 0.85, r * 2, { t: t + i, sleep: g.level.sleep?.includes(`${p}@${nameAt(sq)}`) });
      else drawStar(rx, y, r * 0.8, 0);
    });
    return;
  }
  // right: the stars of this level, gold once collected
  const total = g.level.stars.length, got = total - g.left.length;
  const r = Math.min(side * 0.28, S * 0.42);
  const top = oy + 4 * S - ((total - 1) * r * 2.5) / 2;
  for (let i = 0; i < total; i++) {
    const y = top + i * r * 2.5;
    if (i < got) drawStar(rx, y, r, 0);
    else { ctx.save(); starPath(ctx, rx, y, r); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.setLineDash([r * 0.25, r * 0.2]); ctx.lineWidth = r * 0.1; ctx.strokeStyle = TUNING.COL.starLine; ctx.stroke(); ctx.restore(); }
  }
}

// --- frame loop ---
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  pad.poll();
  const halted = world.frame(mode === 'play');
  if (!halted) {
    t += dt / 1000;
    if (squashT > 0) squashT = Math.max(0, squashT - dt);
    if (wobbleT > 0) wobbleT = Math.max(0, wobbleT - dt);
    if (cheerT > 0) cheerT = Math.max(0, cheerT - dt);
    padPlay();
    if (mode === 'play' && g) {
      if (catT >= 0 && !anim) { catT -= dt; if (catT < 0) { catT = -1; catTurn(); } }
      if (leadT >= 0 && !anim) { leadT -= dt; if (leadT < 0) { leadT = -1; playLead(); } }
      if (staleT >= 0 && !anim) { staleT -= dt; if (staleT < 0) { staleT = -1; wobbleSq = -1; g = staleFrom || staleBack(g); staleFrom = null; autoSelect(); keepGame(); } }
      if (pounceT >= 0 && !anim) { pounceT -= dt; if (pounceT < 0) { pounceT = -1; if (chk()) { g = checkRetry(g); sel = -1; lastMove = null; leadT = g.lead ? TUNING.LEAD_MS : -1; } else begin(levelIx, true); } }
      syncUndo();
      if (roundT >= 0 && !anim) { roundT -= dt; if (roundT < 0) { roundT = -1; nextRound(); } }
      if (doneT >= 0 && !anim) { doneT -= dt; if (doneT < 0) { doneT = -1; finish(); } }
    }
  }
  drawBackground();
  if ((mode === 'play' || mode === 'done') && g) drawPlay(halted ? 0 : dt);
  requestAnimationFrame(frame);
}

layout();
buildLevels();
show('levels');
requestAnimationFrame(frame);

// Test hook: only with ?test=1 (bot runner tests/chess.mjs).
if (TEST) {
  window.__chess = {
    LEVELS, TUNING, solve, sqNamed, kindOf,
    get mode() { return mode; }, get g() { return g; }, get best() { return { ...save.best }; }, get busy() { return busy(); },
    get picking() { return picking; }, get sel() { return sel; },
    get openAll() { return OPEN_ALL; }, set openAll(v) { OPEN_ALL = !!v; buildLevels(); },
    begin, tryMove, undo, pickPromo, legalTargets: () => targets(), movable: () => movable(),
    danger: (sq) => danger(g, sq),
    // the attentive child's next race move (a deep search that never slips), for the bot
    bestRaceMove: (depth = { battle: 3, game: 2 }[kindOf(g.level)] || 7) => { const m = choose(g.pos, { game: duelGame(g.level), rng, depth, mistake: 0 }); return m && { from: m.from, to: m.to }; },
    // Catch the king and Special moves: the move that clears this round, and one that does not
    checkMove: (right = true) => { const m = checkMoves(g).find((x) => checkClears(g, x) === right); return m && { from: m.from, to: m.to }; },
    askHint, get hint() { return hint; }, get saved() { return save.game; }, get lastMove() { return lastMove; },
    battleDanger: (from, to) => battleDanger(g, from, to),
    // put a position on the board of the level in play (the bot's set pieces: a stalemate, a game half-way)
    place: (fen) => { g = { ...g, pos: fromFEN(fen), history: [], winner: null, done: false }; sel = -1; hint = lastMove = mood = null; autoSelect(); syncUndo(); },
    get mood() { return mood && { side: mood.side, v: mood.v }; }, get cheer() { return cheerT; },
    screenOf: (sq) => ({ x: sqX(sq), y: sqY(sq) }),
    // two players: start (or pick up) a game on one of the eight set-ups, and what is kept
    beginPair: (back, fresh = false) => { save.pairBack = pairLevel(back).back; begin(-1, fresh); },
    get pairBack() { return save.pairBack; }, get pairGame() { return save.pairGame; },
  };
}
