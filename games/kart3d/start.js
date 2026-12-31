// kart3d: the start screen, every race (docs/kart3d/PROJECT-PLAN.md, "K3b: the start"). Per player, mounted into its own
// container (no fixed ids), as the HUD is: two picture switches (auto go, steering help), the speed picker (Slow, Fast,
// Super fast) and Go. A `section.overlay` with `data-pad-primary` on Go, so shared/input.js lets a pad work it (the
// stick moves between the buttons, A presses; the switches and speeds keep the pad's focus). The page decides what a
// choice does and what is saved (game.js); this only draws them and reports a change.

export const SPEEDS = ['slow', 'fast', 'super']; // the keys of sim.js TUNING.speedClass
const SPEED_TEXT = { slow: 'Slow', fast: 'Fast', super: 'Super fast' };
const SPEED_CHEVS = { slow: 1, fast: 2, super: 3 };

const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (k === 'text') e.textContent = v; else e.setAttribute(k, v); e.append(...kids); return e; };
const svg = (markup) => { const s = el('span', { class: 'pic', 'aria-hidden': 'true' }); s.innerHTML = markup; return s; };

// The pictures, drawn in code. Auto go: a kart with speed lines behind it, going by itself. Steering help: a steering
// wheel with a star on it.
const KART_PIC = '<svg viewBox="0 0 96 64"><g stroke="#1b2a49" stroke-width="4" stroke-linecap="round">'
  + '<line x1="4" y1="22" x2="20" y2="22"/><line x1="0" y1="34" x2="18" y2="34"/><line x1="6" y1="46" x2="20" y2="46"/></g>'
  + '<path d="M26 44 L32 26 Q34 20 42 20 L62 20 Q68 20 72 26 L84 34 Q90 37 90 44 Z" fill="#ff4a3d" stroke="#1b2a49" stroke-width="4" stroke-linejoin="round"/>'
  + '<path d="M46 20 Q48 10 56 10 Q62 10 62 20" fill="#ffd23f" stroke="#1b2a49" stroke-width="4"/>'
  + '<circle cx="38" cy="48" r="9" fill="#1b2a49"/><circle cx="38" cy="48" r="3.5" fill="#fff"/>'
  + '<circle cx="76" cy="48" r="9" fill="#1b2a49"/><circle cx="76" cy="48" r="3.5" fill="#fff"/></svg>';
const WHEEL_PIC = '<svg viewBox="0 0 96 64"><circle cx="48" cy="32" r="25" fill="none" stroke="#1b2a49" stroke-width="9"/>'
  + '<circle cx="48" cy="32" r="25" fill="none" stroke="#5ab0ff" stroke-width="4"/>'
  + '<g stroke="#1b2a49" stroke-width="7" stroke-linecap="round"><line x1="48" y1="32" x2="25" y2="32"/><line x1="48" y1="32" x2="71" y2="32"/><line x1="48" y1="32" x2="48" y2="55"/></g>'
  + '<path d="M48 18 l4 8.5 9.3 1.1 -6.9 6.4 1.8 9.2 -8.2 -4.6 -8.2 4.6 1.8 -9.2 -6.9 -6.4 9.3 -1.1z" fill="#ffd23f" stroke="#1b2a49" stroke-width="3" stroke-linejoin="round"/></svg>';

// P4a (plan, "P4a and P4b in detail"): a third row, the picture looks (look.js GAME_LOOKS: Normal, Sharp, Glow, Glow + sky),
// cheapest first, the names their only text; smaller than the speeds. The page decides whether a look can be drawn:
// it calls setLook(id) after the look is applied, and the old look stays pressed when it cannot.
//
// choices: { autoGo, help, speed, look }. onChange(name, value) after a switch, speed or look is picked; onGo() when Go
// is pressed. looks: [{ id, name }].
export function mountStart(root, { choices, looks = [], onChange, onGo }) {
  const sw = (name, pic, label) => {
    const b = el('button', { type: 'button', class: 'switch', 'data-switch': name, 'data-pad-keep': '', 'aria-pressed': 'false', 'aria-label': label },
      svg(pic), el('span', { class: 'switch-name', text: label }), el('span', { class: 'switch-knob', 'aria-hidden': 'true' }, el('i')));
    b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; set(name, on); onChange(name, on); });
    return b;
  };
  const autoGo = sw('autoGo', KART_PIC, 'Auto go'), help = sw('help', WHEEL_PIC, 'Help');
  const speeds = SPEEDS.map((s) => {
    const b = el('button', { type: 'button', class: 'speed', 'data-speed': s, 'data-pad-keep': '', 'aria-pressed': 'false' },
      el('span', { class: 'chev', 'aria-hidden': 'true', text: '❯'.repeat(SPEED_CHEVS[s]) }), el('b', { text: SPEED_TEXT[s] }));
    b.addEventListener('click', () => { set('speed', s); onChange('speed', s); });
    return b;
  });
  // A look press is reported, not shown: the page applies it and calls setLook(id) once it is drawn.
  const lookBtns = looks.map((l) => {
    const b = el('button', { type: 'button', class: 'look', 'data-look': l.id, 'data-pad-keep': '', 'aria-pressed': 'false', text: l.name });
    b.addEventListener('click', () => onChange('look', l.id));
    return b;
  });
  const go = el('button', { type: 'button', class: 'go-btn', 'data-pad-primary': '', 'aria-label': 'Go', text: 'Go!' });
  go.addEventListener('click', () => onGo());
  const screen = el('section', { class: 'overlay start-screen hidden' },
    el('div', { class: 'start-panel' },
      el('div', { class: 'switch-row' }, autoGo, help),
      el('div', { class: 'speed-row' }, ...speeds),
      ...(lookBtns.length ? [el('div', { class: 'look-row' }, ...lookBtns)] : []),
      go));
  root.append(screen);

  const now = { ...choices };
  function set(name, value) {
    now[name] = value;
    if (name === 'speed') speeds.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.speed === value)));
    else if (name === 'look') lookBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.look === value)));
    else (name === 'autoGo' ? autoGo : help).setAttribute('aria-pressed', String(!!value));
  }
  const showAll = (c) => { for (const n of ['autoGo', 'help', 'speed', 'look']) set(n, c[n]); };
  showAll(now);

  return {
    go,
    show(c) { showAll(c); screen.classList.remove('hidden'); },
    // The look drawn now (the page calls it after a look is applied, or with the old one when it could not be).
    setLook(id) { set('look', id); },
    hide() { screen.classList.add('hidden'); },
    get shown() { return !screen.classList.contains('hidden'); },
    // What the screen shows (tests/kart3d.mjs).
    get state() { return { shown: this.shown, ...now }; },
    // Where each button is drawn (the bot clicks them).
    // name: 'go', 'autoGo', 'help', a speed, or 'look:<row id>'. Also the button's edges, so the bot can check it is on
    // screen.
    rect(name) {
      const b = name === 'go' ? go : name === 'autoGo' ? autoGo : name === 'help' ? help
        : name.startsWith('look:') ? lookBtns.find((x) => x.dataset.look === name.slice(5)) : speeds[SPEEDS.indexOf(name)];
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    },
    // The look buttons as drawn: their ids and names in order, and which one reads pressed.
    get looks() { return lookBtns.map((b) => ({ id: b.dataset.look, name: b.textContent, pressed: b.getAttribute('aria-pressed') === 'true' })); },
  };
}
