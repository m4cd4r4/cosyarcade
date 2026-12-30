// The Sound button's menu: one Sound button opens a short column of round buttons for Mute, Sound Effects and Music,
// and the last two each open a volume slider. The Sound button (shared/mute.js) sits in the top bar of Home and every
// game; a tap drops a column of three circles under it:
//   Mute           all sound off or back on (the device's ltw.mute, as the old speaker button was);
//   Sound Effects  a tap opens its slider: every sound but the music (effects, the beds, ui sounds, the voice);
//   Music          a tap opens its slider: the music only. At 0 the music is off (the device's ltw.music).
// A slider position p runs 0..1, is kept per device, and p = 1 is the level the arcade always had, so a slider can only
// make things quieter. Moving a slider while that sound is off (muted, or music off) turns it on: a child dragging it
// expects to hear it.
// The pure part (KEYS, level, setLevel, shown, slide) has no DOM, so node --test can prove it. attachSoundMenu is DOM.

export const KEYS = { effects: 'ltw.effectsVolume', music: 'ltw.musicVolume' };

const clamp = (p) => (Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 1);

// The stored slider position: 1 when nothing is stored or the value cannot be read, else clamped to 0..1.
export function level(storage, key) {
  try {
    const raw = storage ? storage.getItem(key) : null;
    if (raw === null || raw === undefined) return 1;
    return clamp(Number.parseFloat(raw));
  } catch (_) { return 1; }
}
export function setLevel(p, storage, key) {
  try { storage.setItem(key, String(clamp(Number(p)))); return true; } catch (_) { return false; }
}

// Where a slider shows: the stored level, except Music while the music is off, which shows 0.
export function shown(kind, { level: p, musicOn = true }) {
  return kind === 'music' && !musicOn ? 0 : clamp(p);
}

// What a slider moved to q does, as a list of changes for the caller to apply:
//   level: the new stored level (left out when Music goes to 0, so turning it back on finds the old level);
//   musicOn: true or false when the music switches; unmute: true when a muted device should sound again.
export function slide(kind, q, { muted = false, musicOn = true } = {}) {
  q = clamp(q);
  const out = {};
  if (kind === 'music') {
    if (q > 0) { out.level = q; if (!musicOn) out.musicOn = true; } else if (musicOn) out.musicOn = false;
  } else out.level = q;
  if (muted && q > 0) out.unmute = true;
  return out;
}

// ---------------------------------------------------------------- icons (24 x 24, the top bar's navy and yellow)
const SLASH = (cls) => `<path class="${cls}" d="M3 3l18 18" stroke="#e0364b" stroke-width="3" stroke-linecap="round"/>`;
export const ICONS = {
  speaker: '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="#ffd23f" stroke="#1b2a49" stroke-width="2" stroke-linejoin="round"/><path class="ltw-waves" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#1b2a49" stroke-width="2" stroke-linecap="round"/>' + SLASH('ltw-slash') + '</svg>',
  bell: '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M12 3.2a1.4 1.4 0 0 1 1.4 1.4v.6A6 6 0 0 1 18 11v4l2 2.4H4L6 15v-4a6 6 0 0 1 4.6-5.8v-.6A1.4 1.4 0 0 1 12 3.2z" fill="#ffd23f" stroke="#1b2a49" stroke-width="2" stroke-linejoin="round"/><path d="M9.8 19.6a2.3 2.3 0 0 0 4.4 0" fill="none" stroke="#1b2a49" stroke-width="2" stroke-linecap="round"/>' + SLASH('ltw-slash') + '</svg>',
  note: '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="#1b2a49" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="6.5" cy="18" rx="3" ry="2.4" fill="#ffd23f" stroke="#1b2a49" stroke-width="2"/><ellipse cx="16.5" cy="16" rx="3" ry="2.4" fill="#ffd23f" stroke="#1b2a49" stroke-width="2"/>' + SLASH('ltw-slash') + '</svg>',
};

// ---------------------------------------------------------------- the menu
const TRACK = 'height:14px;border-radius:7px;border:2px solid #1b2a49;box-sizing:border-box';
const THUMB = 'width:36px;height:36px;border-radius:50%;background:#fff;border:3px solid #1b2a49;box-sizing:border-box;box-shadow:0 2px 0 rgba(0,0,0,.3)';
const FILL = 'calc(18px + (100% - 36px) * var(--p,1))';
const CSS = [
  '.ltw-snd-menu{position:fixed;z-index:2000;display:flex;flex-direction:column;gap:12px;touch-action:none;font-family:"Trebuchet MS",Arial,sans-serif}',
  '.ltw-snd-row{display:flex;align-items:center;gap:10px;flex-direction:row-reverse}',
  '.ltw-snd-menu.to-right .ltw-snd-row{flex-direction:row}',
  '.ltw-snd-btn{flex:none;display:flex;align-items:center;justify-content:center;width:64px;height:64px;padding:0;border-radius:50%;border:0;background:#fff;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.3)}',
  '.ltw-snd-btn svg{width:36px;height:36px}',
  '.ltw-snd-btn[aria-expanded="true"]{outline:3px solid #1b2a49;outline-offset:-3px}',
  '.ltw-snd-btn:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}',
  '.ltw-snd-btn:not(.off) .ltw-slash{display:none}',
  '.ltw-snd-btn.off svg>*:not(.ltw-slash){opacity:.35}',
  // Mute always shows the crossed speaker; pressed (muted), its circle turns yellow.
  '.ltw-snd-btn.ltw-snd-mute .ltw-slash{display:block}.ltw-snd-btn.ltw-snd-mute .ltw-waves{display:none}',
  '.ltw-snd-btn.ltw-snd-mute.off{background:#ffd23f}.ltw-snd-btn.ltw-snd-mute.off svg>*{opacity:1}',
  // A phone on its side: smaller circles closer together, so the column clears a game's action button at the bottom.
  '@media (max-height:500px){.ltw-snd-menu{gap:8px}.ltw-snd-btn{width:54px;height:54px}.ltw-snd-btn svg{width:30px;height:30px}}',
  '.ltw-snd-pop{display:flex;align-items:center;box-sizing:border-box;padding:12px 16px;border-radius:32px;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.3)}',
  '.ltw-vol-range{display:block;width:min(220px,calc(100vw - 130px));height:36px;margin:0;padding:0;background:transparent;cursor:pointer;-webkit-appearance:none;appearance:none}',
  '.ltw-vol-range:focus{outline:none}',
  `.ltw-vol-range::-webkit-slider-runnable-track{${TRACK};background:linear-gradient(to right,#ffd23f 0,#ffd23f ${FILL},#fff ${FILL},#fff 100%)}`,
  `.ltw-vol-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;margin-top:-11px;${THUMB}}`,
  `.ltw-vol-range::-moz-range-track{${TRACK};background:#fff}`,
  '.ltw-vol-range::-moz-range-progress{height:10px;border-radius:5px;background:#ffd23f}',
  `.ltw-vol-range::-moz-range-thumb{${THUMB}}`,
  '.ltw-vol-range:focus-visible::-webkit-slider-thumb{outline:3px solid #ffd23f}',
  '.ltw-vol-range:focus-visible::-moz-range-thumb{outline:3px solid #ffd23f}',
].join('');

let openOne = null;      // the menu that is open (only one at a time): { close }
let swallowOff = null;   // stops the swallowing of a tap that closed a menu

// Events of a tap that closed the menu (or a drag that ended outside it) are caught before the page sees them, so the
// tap does not also move the cat or press a tile. `keep` is the menu itself: its own events pass.
function armSwallow(types, keep, ms = 1500) {
  if (swallowOff) swallowOff();
  const fn = (e) => {
    if (keep && keep.contains(e.target)) { if (e.type === 'click') off(); return; }
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    if (e.type === 'click') off();
  };
  const timer = setTimeout(() => off(), ms);
  function off() {
    clearTimeout(timer);
    for (const t of types) window.removeEventListener(t, fn, true);
    if (swallowOff === off) swallowOff = null;
  }
  // passive: false, or the browser ignores preventDefault() on a finger's touchstart and logs an error
  for (const t of types) window.addEventListener(t, fn, { capture: true, passive: false });
  swallowOff = off;
}

const OUTSIDE_TAP = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'];
const STOP_INSIDE = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown', 'keyup'];

// Gives the Sound `button` its menu. The device state lives in storage; the caller says what each change means:
//   isMuted() / setMuted(m), isMusicOn() / setMusicOn(on): read and persist, telling the game;
//   onEffects(p), onMusic(p): a slider moved (p 0..1, stored already); repaint(): the Sound button's own icon.
// Returns { close() }.
export function attachSoundMenu({ button, storage, isMuted, setMuted, isMusicOn, setMusicOn, onEffects = () => {}, onMusic = () => {}, repaint = () => {} }) {
  if (!document.getElementById('ltw-snd-css')) {
    const st = document.createElement('style');
    st.id = 'ltw-snd-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('data-ltw-vol', '');
  let root = null, rows = null, slider = null;   // slider: { kind, pop, range } while one is open

  const KINDS = {
    effects: { key: KEYS.effects, cls: 'ltw-snd-fx', icon: ICONS.bell, label: 'Sound effects', set: onEffects },
    music: { key: KEYS.music, cls: 'ltw-snd-music', icon: ICONS.note, label: 'Music', set: onMusic },
  };
  const stateNow = () => ({ muted: isMuted(), musicOn: isMusicOn() });
  const paint = () => {
    repaint();
    if (!rows) return;
    const { muted, musicOn } = stateNow();
    rows.mute.classList.toggle('off', muted);
    rows.mute.setAttribute('aria-pressed', String(muted));
    rows.effects.classList.toggle('off', level(storage, KEYS.effects) === 0);
    rows.music.classList.toggle('off', shown('music', { level: level(storage, KEYS.music), musicOn }) === 0);
  };
  const place = () => {
    if (!root) return;
    const r = button.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const cx = r.left + r.width / 2, right = cx > vw / 2;
    root.classList.toggle('to-right', !right);
    const half = ((root.querySelector('.ltw-snd-btn') || {}).offsetWidth || 64) / 2, short = window.innerHeight <= 500;
    root.style.top = Math.round(r.bottom + (short ? 8 : 12)) + 'px';
    if (right) { root.style.right = Math.max(8, Math.round(vw - cx - half)) + 'px'; root.style.left = ''; }
    else { root.style.left = Math.max(8, Math.round(cx - half)) + 'px'; root.style.right = ''; }
  };

  function closeSlider() {
    if (!slider) return;
    slider.pop.remove();
    rows[slider.kind].setAttribute('aria-expanded', 'false');
    slider = null;
  }
  function openSlider(kind) {
    const k = KINDS[kind];
    closeSlider();
    const pop = document.createElement('div');
    pop.className = 'ltw-snd-pop';
    const range = document.createElement('input');
    range.type = 'range'; range.min = '0'; range.max = '100'; range.step = '5';
    range.className = 'ltw-vol-range';
    range.dataset.kind = kind;
    range.setAttribute('aria-label', k.label + ' volume');
    const p = shown(kind, { level: level(storage, k.key), musicOn: isMusicOn() });
    range.value = String(Math.round(p * 20) * 5);
    range.style.setProperty('--p', String(p));
    range.addEventListener('input', () => {
      const q = Number(range.value) / 100;
      range.style.setProperty('--p', String(q));
      const ch = slide(kind, q, stateNow());
      if (ch.level !== undefined) { setLevel(ch.level, storage, k.key); k.set(ch.level); }
      if (ch.musicOn !== undefined) setMusicOn(ch.musicOn);
      if (ch.unmute) setMuted(false);
      paint();
    });
    pop.appendChild(range);
    rows[kind].parentElement.appendChild(pop);
    rows[kind].setAttribute('aria-expanded', 'true');
    slider = { kind, pop, range };
    try { range.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
  }

  const onOutside = (e) => {
    const t = e.target;
    if (root.contains(t) || (t && t.closest && t.closest('[data-ltw-vol]'))) return;   // the Sound button toggles itself
    close(false);
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    armSwallow(OUTSIDE_TAP, null);
  };
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    if (slider) { const kind = slider.kind; closeSlider(); try { rows[kind].focus({ preventScroll: true }); } catch (_) { /* ignore */ } }
    else close(true);
  };

  const circle = (cls, icon, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ltw-snd-btn ' + cls;
    b.innerHTML = icon;
    b.setAttribute('aria-label', label);
    const row = document.createElement('div');
    row.className = 'ltw-snd-row';
    row.appendChild(b);
    root.appendChild(row);
    return b;
  };

  function open() {
    if (openOne) openOne.close(false);
    root = document.createElement('div');
    root.className = 'ltw-snd-menu';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Sound');
    rows = {
      mute: circle('ltw-snd-mute', ICONS.speaker, 'Mute'),
      effects: circle(KINDS.effects.cls, KINDS.effects.icon, KINDS.effects.label),
      music: circle(KINDS.music.cls, KINDS.music.icon, KINDS.music.label),
    };
    rows.mute.addEventListener('click', () => { closeSlider(); setMuted(!isMuted()); paint(); });
    for (const kind of ['effects', 'music']) {
      rows[kind].setAttribute('aria-expanded', 'false');
      rows[kind].addEventListener('click', () => { if (slider && slider.kind === kind) closeSlider(); else openSlider(kind); });
    }
    for (const t of STOP_INSIDE) root.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'pointerdown') armSwallow(['click'], root, 500); });
    paint();
    document.body.appendChild(root);
    place();
    window.addEventListener('pointerdown', onOutside, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    button.setAttribute('aria-expanded', 'true');
    openOne = api;
    try { rows.mute.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
  }
  function close(refocus) {
    if (!root) return;
    window.removeEventListener('pointerdown', onOutside, true);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', place);
    root.remove();
    root = rows = slider = null;
    button.setAttribute('aria-expanded', 'false');
    if (openOne === api) openOne = null;
    if (refocus) { try { button.focus({ preventScroll: true }); } catch (_) { /* ignore */ } }
  }
  const api = { close };
  button.addEventListener('click', () => { if (root) close(false); else open(); });
  return api;
}
