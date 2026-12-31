// kart3d: the race on screen (docs/kart3d/PROJECT-PLAN.md, "K3a: on screen and heard"). Per kart, mounted into its own
// container (no fixed ids), so two players later is a second mount: the place top right ("1st" to "12th") with the
// drivers' faces in race order under it (in a crowd, the five round the player) and the lap as three flags (done, this one, to come) with a small
// "Lap 2/3"; the held-item slot bottom centre (shows only, a click does nothing), on a track with a fill with seven
// coin dots over it (the seventh coin pays a boost), and on one with big coins the coin total beside it (coin-score.js), and on its other side the chain (chain-badge.js); and the results card. The faces are
// the shared 2D drawings (drawCat2D, the quokka's and the emu's draw2D), drawn once each into a round badge.
import { drawCat2D, CATS } from '../../shared/cats.js';
import { draw2D as drawQuokka } from '../../shared/cast/quokka.js';
import { draw2D as drawEmu } from '../../shared/cast/emu.js';
import { draw2D as drawToad } from '../../shared/cast/cane-toad.js';
import { draw2D as drawBee } from '../../shared/cast/bee.js';
import { draw2D as drawGoanna } from '../../shared/cast/goanna.js';
import { draw2D as drawKooka } from '../../shared/cast/kookaburra.js';
import { draw2D as drawMagpie } from '../../shared/cast/magpie.js';
import { drawPowerIcon } from './power-icon.js';
import { POWER } from './power.js';
import { mountScore } from './coin-score.js';
import { mountBadge } from './chain-badge.js';
import { mountWarn } from './ball-warn.js';

export const HUD = {
  face: 44, resultFace: 52, // badge sizes (CSS px; drawn at twice that for sharp edges)
  crowd: 5, crowdFace: 34,  // in a bigger race: this many faces, the ones round the player's place; the card's smaller badge
  dotTurn: 25,              // degrees between two coin dots, on an arc over the slot
  lock: 1,                  // the results card takes no Enter or pad A for this long (s)
};

export const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const raceTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
// The lap shown: the sim's lap is 0 on the grid and drops if the line is crossed backwards.
export const shownLap = (k, laps) => Math.min(laps, Math.max(1, k.lap));

const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (k === 'text') e.textContent = v; else e.setAttribute(k, v); e.append(...kids); return e; };

// Each drawing's head, in its own units: the point to centre and how many units fill the badge.
const HEADS = {
  cat: { cx: 7, cy: -27, span: 30 },
  quokka: { cx: 7, cy: -25, span: 27 },
  emu: { cx: 27, cy: -75, span: 30 },
  'cane-toad': { cx: 5, cy: -13, span: 32 },
  bee: { cx: 4, cy: -2, span: 36 },
  goanna: { cx: 24, cy: -17, span: 34 },
  kookaburra: { cx: 6, cy: -26, span: 30 },
  magpie: { cx: 10, cy: -18, span: 30 },
};
// How each critter's own drawing is asked for, standing at (0, 0) and facing right.
const DRAW = {
  quokka: (c) => drawQuokka(c, { x: 0, y: 0, hop: 0, face: 1, smile: 1 }),
  emu: (c) => drawEmu(c, { x: 0, y: 0, w: 0, h: 0, dir: 1, t: 0, state: 'walk', flash: 0 }),
  'cane-toad': (c) => drawToad(c, { x: -16, y: -32, w: 32, h: 32, t: 0, dir: 1 }),
  bee: (c) => drawBee(c, { x: -18, y: -15, w: 36, h: 30, t: 0, dir: 1 }),
  goanna: (c) => drawGoanna(c, { x: -33, y: -30, w: 66, h: 30, dir: 1, t: 0, onGround: true, flash: 0 }),
  kookaburra: (c) => drawKooka(c, { x: 0, y: 0, t: 0 }, 1, false),
  magpie: (c) => drawMagpie(c, { x: 0, y: 0, facing: 1, state: 'perch', t: 0, swoopS: 1 }),
};
// The faces shown to a player at `place`, of a list in race order: all of them in a small race, else the ones round it.
export function shownFaces(order, place, most = HUD.crowd) {
  if (order.length <= 4) return order;
  const from = Math.max(0, Math.min(order.length - most, place - 1 - Math.ceil((most - 1) / 2)));
  return order.slice(from, from + most);
}
// A driver's face in a round badge of `px` CSS pixels, on a pale wash of its kart colour.
export function faceBadge(who, colour, px) {
  const c = el('canvas', { class: 'face', 'data-who': who, 'aria-hidden': 'true' });
  const S = px * 2; c.width = S; c.height = S; c.style.width = c.style.height = px + 'px';
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S);
  ctx.globalAlpha = 0.35; ctx.fillStyle = colour; ctx.fillRect(0, 0, S, S); ctx.globalAlpha = 1;
  const cat = !!CATS[who], h = HEADS[cat ? 'cat' : who], u = S / h.span;
  ctx.translate(S / 2 - h.cx * u, S / 2 - h.cy * u);
  if (cat) drawCat2D(ctx, who, { scale: u / CATS[who].size });
  else {
    ctx.scale(u, u);
    DRAW[who](ctx);
  }
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = colour;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2); ctx.stroke();
  return c;
}

// A small flag: on a pole, its cloth in the state's colours (CSS does the colours).
const FLAG = '<svg viewBox="0 0 30 34" aria-hidden="true"><rect x="3" y="2" width="4" height="31" rx="2" class="pole"/>'
  + '<path d="M7 3 H27 L22 10 L27 17 H7 Z" class="cloth"/></svg>';

// drivers: [{ who, colour }] in the race's kart order; me: the kart this HUD belongs to; laps: the race's laps.
export function mountHud(root, { drivers, me, laps }) {
  const place = el('div', { class: 'hud-place', text: ordinal(drivers.length) });
  const faces = drivers.map((d, i) => { const f = faceBadge(d.who, d.colour, HUD.face); f.dataset.kart = i; if (i === me) f.classList.add('me'); return f; });
  const faceRow = el('div', { class: 'hud-faces' }, ...shownFaces(faces, drivers.length));
  const many1 = laps > 1; // a road driven once has no lap to show: no flags, no words
  const flags = Array.from({ length: many1 ? laps : 0 }, () => { const f = el('span', { class: 'hud-flag todo' }); f.innerHTML = FLAG; return f; });
  const lapText = el('span', { class: 'hud-lap', text: many1 ? `Lap 1/${laps}` : '' });
  const box = el('div', { class: 'hud-box' }, place, faceRow, el('div', { class: 'hud-laps' + (many1 ? '' : ' hidden'), 'aria-label': 'Lap' }, ...flags, lapText));
  const ball = el('span', { class: 'hud-ball' });
  const icon = el('canvas', { class: 'hud-icon', width: 128, height: 128, 'aria-hidden': 'true' });
  const slot = el('div', { class: 'hud-slot', 'aria-label': 'Item' }, ball, icon);
  const dots = Array.from({ length: POWER.bonusEvery }, (_, n) => { const d = el('i'); d.style.setProperty('--at', `${(n - (POWER.bonusEvery - 1) / 2) * HUD.dotTurn}deg`); return d; });
  const coinBox = el('div', { class: 'hud-coins hidden', 'aria-hidden': 'true' }, ...dots);

  const score = mountScore(), chain = mountBadge(), warn = mountWarn();

  // The results card: the place big, the four in race order with faces and times; race again and home.
  const bigPlace = el('div', { class: 'results-place', text: '' });
  const many = drivers.length > 4, rows = el('ol', { class: 'results-rows' + (many ? ' many' : '') });
  if (many) rows.style.setProperty('--rows', Math.ceil(drivers.length / 2)); // two columns, the first half down the left
  const again = el('button', { type: 'button', class: 'big-btn', 'data-pad-primary': '', 'aria-label': 'Race again', text: '🔁' });
  const home = el('a', { class: 'big-btn', href: '../../index.html', 'aria-label': 'Home', text: '🏠' });
  const card = el('section', { class: 'overlay results hidden' },
    el('div', { class: 'results-card' }, bigPlace, rows, score.row, el('div', { class: 'results-buttons' }, again, home)));
  root.append(box, coinBox, chain.box, warn.box, slot, score.pill, score.pop, card);

  let order = '', placeN = 0, lapN = 0, item = null, rowKey = '', lit = 0;
  return {
    again, score, chain, warn,
    // Every frame: the place, the faces in race order, the lap, the slot.
    update(race, dt = 0) {
      const k = race.karts[me];
      if (k.place !== placeN) { placeN = k.place; place.textContent = ordinal(placeN); }
      const by = [...race.karts].sort((a, b) => a.place - b.place).map((q) => q.i), key = by.join();
      if (key !== order) { order = key; faceRow.replaceChildren(...shownFaces(by, k.place).map((i) => faces[i])); }
      const lap = shownLap(k, laps);
      if (many1 && lap !== lapN) {
        lapN = lap; lapText.textContent = `Lap ${lap}/${laps}`;
        flags.forEach((f, n) => { f.className = 'hud-flag ' + (n + 1 < lap ? 'done' : n + 1 === lap ? 'now' : 'todo'); });
      }
      slot.classList.toggle('hidden', k.finished); // nothing to roll after the line
      if (k.item !== item) { item = k.item; slot.classList.toggle('full', !!item); slot.dataset.item = item || ''; drawPowerIcon(icon.getContext('2d'), 128, item === 'bonk' ? null : item); }
      coinBox.classList.toggle('hidden', !race.fill || k.finished);
      const n = k.coins % POWER.bonusEvery || (k.coins && k.boost > 0 ? POWER.bonusEvery : 0); // all seven while the boost they paid runs
      if (n !== lit) { lit = n; dots.forEach((d, q) => d.classList.toggle('on', q < lit)); coinBox.classList.toggle('full', lit === POWER.bonusEvery); }
      score.update(k.coins, !!race.track.scored && !k.finished, dt);
      chain.update(k, !!race.track.chain && !k.finished, dt);
      warn.update(race, k, !k.finished);
    },
    // The results card, kept up to date while it shows (a rival still racing gets its time when it finishes).
    results(race, on) {
      card.classList.toggle('hidden', !on);
      box.classList.toggle('hidden', on);
      if (!on) { rowKey = ''; return; }
      const k = race.karts[me], by = [...race.karts].sort((a, b) => a.place - b.place);
      const key = by.map((q) => `${q.i}:${q.finished ? q.time : '-'}`).join() + '|' + k.place;
      if (key === rowKey) return;
      rowKey = key;
      bigPlace.textContent = ordinal(k.place);
      rows.replaceChildren(...by.map((q) => el('li', { class: 'results-row' + (q.i === me ? ' me' : ''), 'data-kart': q.i },
        el('span', { class: 'r-place', text: ordinal(q.place) }), faceBadge(drivers[q.i].who, drivers[q.i].colour, many ? HUD.crowdFace : HUD.resultFace),
        el('span', { class: 'r-time' + (q.finished ? '' : ' racing'), text: q.finished ? raceTime(q.time) : 'racing' }))));
    },
    // What is on screen, read from the page (tests/kart3d.mjs).
    get state() {
      return {
        place: place.textContent, lap: lapText.textContent, flags: flags.map((f) => f.className.replace('hud-flag ', '')),
        faces: [...faceRow.children].map((f) => +f.dataset.kart), slot: slot.classList.contains('full') ? slot.dataset.item : null,
        shown: !box.classList.contains('hidden'), coins: coinBox.classList.contains('hidden') ? null : dots.filter((d) => d.classList.contains('on')).length,
      };
    },
    get card() {
      return {
        shown: !card.classList.contains('hidden'), place: bigPlace.textContent,
        rows: [...rows.children].map((r) => ({ kart: +r.dataset.kart, place: r.querySelector('.r-place').textContent, time: r.querySelector('.r-time').textContent, who: r.querySelector('.face').dataset.who })),
      };
    },
    // Where the slot is drawn (the bot clicks it).
    get slotRect() { const r = slot.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
  };
}
