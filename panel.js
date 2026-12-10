// The grown-ups' panel on the home page (behind the key held for 3 seconds, home.js). One row per child: edit,
// the play clock, and that child's game settings (shared/settings.js), which no game screen shows. Then the
// laptop-wide Voice switch when the device has a voice.
import * as profiles from './shared/profiles.js';
import * as clock from './shared/clock.js';
import * as voice from './shared/voice.js';
import { GAME_SETTINGS, settingOf } from './shared/settings.js';

export const TUNING = {
  ADD_MIN: 10, // the "+ time today" button
};

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

// box: the element the rows go in; onEdit(id): opens the player form.
export function createPanel({ box, store, onEdit }) {
  function changeClock(id, fn) {
    clock.put(id, fn(clock.get(id, store)), store);
    draw();
  }
  function setGame(p, d, v) {
    profiles.setGameDataFor(p.id, d.game, { [d.key]: v }, store);
    draw();
  }
  // One setting as a row of choices: the label, then a button per option, the current one marked (filled, with a
  // tick: home.css .seg.on), then the setting's hint if it has one.
  function setting(p, d) {
    const now = settingOf(p, d.id);
    return el('div', { class: 'pset', role: 'group', 'aria-label': d.label },
      el('span', { class: 'pset-name', text: d.label }),
      ...d.options.map(([v, label]) => el('button', {
        type: 'button', class: 'seg' + (v === now ? ' on' : ''), 'data-set': d.id, 'data-val': String(v),
        'aria-pressed': String(v === now), text: label, onclick: () => setGame(p, d, v),
      })),
      ...(d.hint ? [el('span', { class: 'pset-hint', text: d.hint })] : []));
  }
  function draw() {
    box.textContent = '';
    for (const p of profiles.list(store)) {
      const c = clock.get(p.id, store);
      const state = c.phase === 'locked' || c.phase === 'finishing' ? 'Locked' : clock.minutesLeft(c) + ' min left';
      // The play clock is off until a parent turns it on: then only "Play clock: Off" and a Turn on button show.
      const clockCols = !c.on
        ? [el('div', { class: 'pcol' },
          el('span', { class: 'today', text: 'Play clock: Off' }),
          el('button', { type: 'button', class: 'mini wide', 'data-act': 'clock-on', text: 'Turn on', onclick: () => changeClock(p.id, (x) => clock.setOn(x, true)) }))]
        : [el('div', { class: 'pcol' },
          el('span', { text: 'Each day' }),
          el('button', { type: 'button', class: 'mini', 'data-act': 'daily-down', 'aria-label': 'Less each day', text: '−', onclick: () => changeClock(p.id, (x) => clock.setDaily(x, x.dailyMin - clock.TUNING.STEP_MIN)) }),
          el('b', { class: 'daily', text: c.dailyMin + ' min' }),
          el('button', { type: 'button', class: 'mini', 'data-act': 'daily-up', 'aria-label': 'More each day', text: '+', onclick: () => changeClock(p.id, (x) => clock.setDaily(x, x.dailyMin + clock.TUNING.STEP_MIN)) })),
        el('div', { class: 'pcol' },
          el('span', { class: 'today', text: 'Today: ' + state }),
          el('button', { type: 'button', class: 'mini wide', 'data-act': 'add', text: '+' + TUNING.ADD_MIN + ' min', onclick: () => changeClock(p.id, (x) => clock.addMinutes(x, TUNING.ADD_MIN)) }),
          el('button', { type: 'button', class: 'mini wide', 'data-act': 'lock', text: 'Lock now', onclick: () => changeClock(p.id, clock.lockNow) }),
          el('button', { type: 'button', class: 'mini wide', 'data-act': 'clock-off', text: 'Clock off', onclick: () => changeClock(p.id, (x) => clock.setOn(x, false)) }))];
      box.appendChild(el('div', { class: 'prow', 'data-child': p.id, style: `--c:${p.colour}` },
        el('div', { class: 'pcol' }, el('span', { class: 'dot' }), el('b', { class: 'name-in', 'data-child': p.id, text: p.name }), el('span', { class: 'muted', text: '⭐ ' + p.stars }),
          el('button', { type: 'button', class: 'mini wide', 'data-act': 'edit', text: 'Edit', onclick: () => onEdit(p.id) })),
        ...clockCols,
        el('div', { class: 'pgames' }, ...GAME_SETTINGS.map((d) => setting(p, d)))));
    }
    // Voice on/off: one setting for the whole laptop (not per child); effects keep playing. Hidden while this device
    // has no voice (no rendered clips, no private pack): there would be nothing to switch.
    if (voice.hasVoice()) box.appendChild(el('div', { class: 'prow voice-row', style: '--c:#fff' },
      el('div', { class: 'pcol' }, el('span', { text: 'Voice' }),
        el('button', { type: 'button', class: 'mini wide', 'data-act': 'voice', 'aria-pressed': String(voice.voiceOn()), text: voice.voiceOn() ? 'On' : 'Off',
          onclick: () => { voice.setVoiceOn(!voice.voiceOn()); draw(); } }))));
  }
  voice.onVoiceChange(() => { if (box.isConnected && box.closest('[hidden]') === null) draw(); });
  return { draw };
}
