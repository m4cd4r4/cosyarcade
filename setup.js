// Parent setup screen for Cosy Arcade: the first-run wizard (how many players, then one form per
// player) and the same form reused from the grown-ups' panel to add, edit or remove a player.
// Parent-facing, so it uses words; targets stay big and everything works with keyboard, mouse and
// gamepad (the pad cannot type, so a name has a default and the keyboard changes it).
// Rules (what a valid player is) live in shared/setup.js; this file only draws and wires.
import * as profiles from './shared/profiles.js';
import * as clock from './shared/clock.js';
import { CATS, PLAYABLE_IDS, drawCat2D } from './shared/cats.js';
import { COLOURS, LEVELS, MAX_PLAYERS, NAME_MAX, DAILY_STEP_MIN, blankDraft, cleanDraft, levelOf, quickStart } from './shared/setup.js';

export const COLOUR_LABELS = ['Pink', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Purple'];

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

// One cat on a small canvas, still (the parent only needs to recognise it).
function catFace(id) {
  const c = el('canvas', { width: '120', height: '120', 'aria-hidden': 'true' });
  const g = c.getContext('2d');
  g.save(); g.translate(58, 106); drawCat2D(g, id, { scale: 2.3, onGround: true }); g.restore();
  g.globalAlpha = 1;
  return c;
}

// root: the <section id="setup"> overlay. store: localStorage. hooks: { open(), done(), panelBack() }.
export function createSetup({ root, store, hooks }) {
  let mode = null;      // 'wizard' | 'edit'
  let step = 'welcome'; // wizard: 'welcome' | 'count' | 'player' | 'done'
  let count = 1, index = 0, drafts = [], dailies = [], ons = []; // ons: the play clock on or off, per draft
  let editId = null, confirmRemove = false;

  const body = () => { root.textContent = ''; return root; };
  const mins = (c) => (c === undefined ? clock.TUNING.DEFAULT_DAILY_MIN : c);

  // ------------------------------------------------------------ form
  function form(draft, daily, setDaily, clockOn, setClockOn) {
    const cat = () => CATS[draft.character];
    const nameIn = el('input', { type: 'text', class: 'f-in', id: 'f-name', maxlength: String(NAME_MAX), 'aria-label': 'Name', autocomplete: 'off', spellcheck: 'false' });
    nameIn.value = draft.name;
    nameIn.addEventListener('input', () => { draft.name = nameIn.value; });

    const levels = el('div', { class: 'f-row', role: 'group', 'aria-label': 'Age band' });
    LEVELS.forEach((l) => levels.appendChild(el('button', {
      type: 'button', 'data-pad-keep': '', class: 'f-btn' + (draft.level === l.id ? ' on' : ''), 'data-level': l.id, 'aria-pressed': String(draft.level === l.id), text: l.label,
      onclick: () => { draft.level = l.id; sync(); },
    })));

    const colours = el('div', { class: 'f-row f-colours', role: 'group', 'aria-label': 'Colour' });
    COLOURS.forEach((col, i) => colours.appendChild(el('button', {
      type: 'button', 'data-pad-keep': '', class: 'f-swatch' + (draft.colour === col ? ' on' : ''), style: `background:${col}`, 'data-colour': col,
      'aria-label': COLOUR_LABELS[i], 'aria-pressed': String(draft.colour === col),
      onclick: () => { draft.colour = col; sync(); },
    })));

    const chars = el('div', { class: 'f-row f-chars', role: 'group', 'aria-label': 'Character' });
    PLAYABLE_IDS.forEach((id) => chars.appendChild(el('button', {
      type: 'button', 'data-pad-keep': '', class: 'f-char' + (draft.character === id ? ' on' : ''), 'data-character': id, 'aria-pressed': String(draft.character === id),
      onclick: () => { draft.character = id; sync(); },
    }, catFace(id), el('span', { text: CATS[id].name }))));

    const rename = el('input', { type: 'text', class: 'f-in', id: 'f-charname', maxlength: String(NAME_MAX), 'aria-label': 'Character name', placeholder: cat().name, autocomplete: 'off', spellcheck: 'false' });
    rename.value = draft.characterName;
    rename.addEventListener('input', () => { draft.characterName = rename.value; });

    const dailyShow = el('b', { class: 'f-daily', id: 'f-daily', text: daily() + ' min' });
    const step = (d) => () => { setDaily(daily() + d); dailyShow.textContent = daily() + ' min'; };
    // The play clock is off until a parent turns it on here or in the grown-ups' panel; the minutes show only when on.
    const minutes = el('div', { class: 'f-row f-mins' },
      el('button', { type: 'button', class: 'f-btn sq', 'data-pad-keep': '', 'data-act': 'daily-down', 'aria-label': 'Less each day', text: '−', onclick: step(-DAILY_STEP_MIN) }),
      dailyShow,
      el('button', { type: 'button', class: 'f-btn sq', 'data-pad-keep': '', 'data-act': 'daily-up', 'aria-label': 'More each day', text: '+', onclick: step(DAILY_STEP_MIN) }));
    const clockRow = el('div', { class: 'f-row', role: 'group', 'aria-label': 'Play clock' },
      ...[[false, 'Off'], [true, 'On']].map(([v, label]) => el('button', {
        type: 'button', 'data-pad-keep': '', class: 'f-btn' + (v === clockOn() ? ' on' : ''), 'data-clock': String(v), 'aria-pressed': String(v === clockOn()), text: label,
        onclick: () => { setClockOn(v); sync(); },
      })));

    // A choice updates the buttons in place (no redraw), so keyboard and gamepad focus stay on the control.
    const mark = (sel, attr, val) => root.querySelectorAll(sel).forEach((b) => {
      const on = b.getAttribute(attr) === val;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    function sync() {
      mark('.f-btn[data-level]', 'data-level', draft.level);
      mark('.f-swatch', 'data-colour', draft.colour);
      mark('.f-char', 'data-character', draft.character);
      mark('.f-btn[data-clock]', 'data-clock', String(clockOn()));
      minutes.hidden = !clockOn();
      rename.placeholder = cat().name;
    }

    const field = (label, ...kids) => el('div', { class: 'f-field' }, el('div', { class: 'f-label', text: label }), ...kids);
    minutes.hidden = !clockOn();
    return el('div', { class: 'f-grid' },
      field('Name', nameIn),
      field('Age', levels),
      field('Colour', colours),
      field('Character', chars),
      field('Rename the character (optional)', rename, el('div', { class: 'f-hint', text: 'Shown on screen only. The voice never says a typed name.' })),
      field('Play clock each day', clockRow, minutes));
  }

  const button = (text, cls, onclick, extra = {}) => el('button', { type: 'button', class: 'f-go ' + cls, text, onclick, ...extra });
  const clampDaily = (m) => Math.max(0, Math.min(clock.TUNING.MAX_DAILY_MIN, m));

  // ------------------------------------------------------------ wizard
  function startWizard() {
    mode = 'wizard'; step = 'welcome'; count = 1; index = 0; drafts = []; dailies = []; ons = [];
    hooks.open(); draw();
  }

  // The first screen (home-polish, 2026-12-07: "a more clear Just Play option", labelled "Start"): one big Start that
  // makes Player 1 (age 6, play clock off) and opens the Games page (home-rulings, 2026-12-07, "Go straight to Games":
  // one Start, not a second one on the home poster), then a smaller "Set up players" for the count
  // screen and the forms. The privacy line and the "change it later" hint stay, as small text.
  function drawWelcome() {
    const r = body();
    const d = quickStart(mins()).drafts[0];
    const play = button('Start', 'ok f-play', () => { ({ drafts, dailies, ons } = quickStart(mins())); count = 1; finishWizard(true); }, { id: 'f-play', 'data-pad-primary': '' });
    play.prepend(el('span', { class: 'f-play-icon', 'aria-hidden': 'true' }));
    r.append(el('p', { class: 'title', text: 'Welcome to Cosy Arcade' }),
      el('div', { class: 'f-welcome' },
        play,
        el('p', { class: 'f-hint', id: 'f-play-hint', text: `Plays as ${d.name}, ${levelOf(d.level).label.toLowerCase()}. Change it later: hold the key on the home screen for 3 seconds.` }),
        button('Set up players', 'ghost f-players', () => { step = 'count'; draw(); }, { id: 'f-players' })),
      el('p', { class: 'f-hint f-privacy', text: 'Names and progress stay in this browser and never leave this device.' }));
    play.focus({ preventScroll: true }); // the keyboard's Enter is Start from the first frame
  }

  function drawCount() {
    const r = body();
    const row = el('div', { class: 'f-row big' });
    for (let n = 1; n <= MAX_PLAYERS; n++) {
      const b = el('button', { type: 'button', class: 'f-count' + (n === count ? ' on' : ''), 'data-count': String(n), text: String(n), 'aria-label': n + (n === 1 ? ' player' : ' players'),
        onclick: () => { count = n; step = 'player'; index = 0; ensureDrafts(); draw(); } });
      if (n === 1) b.setAttribute('data-pad-primary', '');
      row.appendChild(b);
    }
    r.append(el('p', { class: 'title', text: 'How many players?' }),
      el('p', { class: 'lede', text: 'A parent sets this up once.' }), row,
      el('div', { class: 'f-actions' }, button('‹ Back', 'ghost', () => { step = 'welcome'; draw(); }, { id: 'f-count-back' })));
  }
  function ensureDrafts() {
    while (drafts.length < count) { drafts.push(blankDraft(drafts.length + 1, drafts.map((d) => d.colour))); dailies.push(mins()); ons.push(false); }
    drafts.length = count; dailies.length = count; ons.length = count;
  }

  function drawPlayer() {
    const r = body();
    const last = index === count - 1;
    const d = drafts[index];
    const go = () => {
      if (!cleanDraft(d)) { r.querySelector('#f-name').focus(); r.querySelector('#f-name').classList.add('bad'); return; }
      if (last) { step = 'done'; draw(); } else { index++; draw(); }
    };
    r.append(el('p', { class: 'step', text: count > 1 ? `Player ${index + 1} of ${count}` : 'Set up your player' }),
      form(d, () => dailies[index], (m) => { dailies[index] = clampDaily(m); }, () => ons[index], (v) => { ons[index] = v; }),
      el('div', { class: 'f-actions' },
        button(index === 0 ? '‹ Back' : '‹ Previous', 'ghost', () => { if (index === 0) step = 'count'; else index--; draw(); }, { id: 'f-back' }),
        button(last ? 'Next ›' : 'Next player ›', 'ok', go, { id: 'f-next', 'data-pad-primary': '' })));
    r.querySelector('#f-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  }

  function drawDone() {
    const r = body();
    const list = el('div', { class: 'f-summary' });
    drafts.forEach((d, i) => {
      const c = cleanDraft(d);
      list.appendChild(el('div', { class: 'f-sum', style: `--c:${c.profile.colour}` },
        el('span', { class: 'dot' }), el('b', { text: c.profile.name }),
        el('span', { class: 'muted', text: `${LEVELS.find((l) => l.id === c.profile.level).label}, ${CATS[c.character.character].name}${c.character.characterName ? ' (' + c.character.characterName + ')' : ''}, ${ons[i] ? dailies[i] + ' min a day' : 'no play clock'}` })));
    });
    r.append(el('p', { class: 'title', text: 'All set' }),
      el('p', { class: 'lede', text: 'Players can be changed later: hold the key on the home screen for 3 seconds.' }), list,
      el('div', { class: 'f-actions' },
        button('‹ Back', 'ghost', () => { step = 'player'; index = count - 1; draw(); }),
        button('Start playing', 'ok', () => finishWizard(false), { id: 'f-start', 'data-pad-primary': '' })));
  }

  // quick: the welcome screen's Start, so home.js opens the Games page (shared/setup.js landing)
  function finishWizard(quick) {
    // Another tab may have finished setup meanwhile: never add a second set of players.
    const existing = profiles.list(store);
    if (existing.length) { mode = null; hooks.done(existing, quick); return; }
    const made = drafts.map((d, i) => {
      const p = profiles.addProfile(d, store);
      if (p) clock.put(p.id, clock.fresh(dailies[i], undefined, ons[i]), store);
      return p;
    }).filter(Boolean);
    mode = null;
    hooks.done(made, quick);
  }

  // ------------------------------------------------------------ edit / add one player
  function openEditor(id) {
    mode = 'edit'; editId = id; confirmRemove = false;
    const p = id ? profiles.list(store).find((x) => x.id === id) : null;
    const taken = profiles.list(store).map((x) => x.colour);
    drafts = [p ? profiles.draftOf(p) : blankDraft(profiles.list(store).length + 1, taken)];
    dailies = [p ? clock.get(p.id, store).dailyMin : mins()];
    ons = [p ? clock.get(p.id, store).on : false];
    hooks.open(); draw();
  }
  function drawEditor() {
    const r = body();
    const d = drafts[0];
    const save = () => {
      if (!cleanDraft(d)) { r.querySelector('#f-name').focus(); r.querySelector('#f-name').classList.add('bad'); return; }
      let pid = editId;
      if (editId) profiles.updateProfile(editId, d, store);
      else { const p = profiles.addProfile(d, store); pid = p && p.id; }
      if (pid) {
        let c = editId ? clock.setDaily(clock.get(pid, store), dailies[0]) : clock.fresh(dailies[0], undefined, ons[0]);
        if (c.on !== ons[0]) c = clock.setOn(c, ons[0]); // switched on here: today starts with the full minutes
        clock.put(pid, c, store);
      }
      mode = null; hooks.panelBack();
    };
    const remove = () => {
      if (!confirmRemove) { confirmRemove = true; draw(); return; }
      profiles.removeProfile(editId, store); clock.remove(editId, store);
      mode = null; hooks.panelBack();
    };
    const name = editId ? (profiles.list(store).find((x) => x.id === editId) || {}).name : '';
    r.append(el('p', { class: 'step', text: editId ? 'Edit ' + name : 'Add a player' }),
      form(d, () => dailies[0], (m) => { dailies[0] = clampDaily(m); }, () => ons[0], (v) => { ons[0] = v; }),
      el('div', { class: 'f-actions' },
        button('Cancel', 'ghost', () => { mode = null; hooks.panelBack(); }, { id: 'f-cancel' }),
        editId ? button(confirmRemove ? 'Tap again to remove ' + name : 'Remove player', 'danger', remove, { id: 'f-remove' }) : '',
        button('Save', 'ok', save, { id: 'f-save', 'data-pad-primary': '' })));
    if (confirmRemove) r.querySelector('#f-remove').scrollIntoView({ block: 'nearest' });
    r.querySelector('#f-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  }

  function draw() {
    root.classList.toggle('is-welcome', mode !== 'edit' && step === 'welcome'); // centred, home.css
    if (mode === 'edit') drawEditor();
    else if (step === 'welcome') drawWelcome();
    else if (step === 'count') drawCount();
    else if (step === 'player') drawPlayer();
    else drawDone();
    root.scrollTop = 0;
  }

  return { startWizard, openEditor, get mode() { return mode; } };
}
