// Shared input layer for every Cosy Arcade game.
//
// Keyboard and mouse/touch stay in each game (they already work and are bot-proven); this module
// adds the gamepad (Gamepad API, "standard" mapping, e.g. an 8BitDo pad in XInput mode) and lets a
// pad drive any menu screen. Each game calls `input.poll()` once per frame, then reads
// `held(name)`, `pressed(name)` and `axisX()`.
//
// Browsers only reveal a pad after one of its buttons is pressed: that is expected, not a fault.

export const TUNING = {
  DEADZONE: 0.35,      // stick travel ignored around the centre (a small hand rests on the stick)
  MENU_AXIS: 0.6,      // stick travel that counts as a menu move
};

// W3C "standard" gamepad button indices (XInput layout).
export const BUTTONS = {
  a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7,
  select: 8, start: 9, rs: 11, up: 12, down: 13, left: 14, right: 15,
};
export const NAMES = [...Object.keys(BUTTONS), 'menuLeft', 'menuRight', 'menuUp', 'menuDown'];

const isDown = (b) => !!b && (b.pressed || b.value > 0.5);

// Pure: one Gamepad-like object -> { name: bool, axisX, axisY, lookX }. Directions merge d-pad and stick.
export function readPad(gp, dz = TUNING.DEADZONE) {
  const out = { axisX: 0, axisY: 0, lookX: 0 };
  for (const [name, i] of Object.entries(BUTTONS)) out[name] = isDown(gp.buttons[i]);
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  const sx = Math.abs(ax) > dz ? ax : 0, sy = Math.abs(ay) > dz ? ay : 0;
  // The right stick, sideways: 0 at the dead zone's edge, so a slow turn is possible. Only on a pad the browser knows the layout of: on
  // another, axis 2 can be a trigger that rests at one end, and the view would never stop turning.
  const rx = gp.mapping === 'standard' ? gp.axes[2] || 0 : 0;
  out.lookX = Math.abs(rx) > dz ? Math.sign(rx) * Math.min(1, (Math.abs(rx) - dz) / (1 - dz)) : 0;
  // Menu moves: d-pad, or the stick pushed well past the dead zone.
  out.menuLeft = out.left || ax < -TUNING.MENU_AXIS; out.menuRight = out.right || ax > TUNING.MENU_AXIS;
  out.menuUp = out.up || ay < -TUNING.MENU_AXIS; out.menuDown = out.down || ay > TUNING.MENU_AXIS;
  const dx = (out.right ? 1 : 0) - (out.left ? 1 : 0);
  const dy = (out.down ? 1 : 0) - (out.up ? 1 : 0);
  out.axisX = dx || sx;
  out.axisY = dy || sy;
  out.left = out.left || sx < 0; out.right = out.right || sx > 0;
  out.up = out.up || sy < 0; out.down = out.down || sy > 0;
  return out;
}

// Pure: pick the next rect in a direction from `from`. Rects are { x, y, w, h }; returns an index or -1.
export function pickNeighbour(from, rects, dir) {
  const cx = from.x + from.w / 2, cy = from.y + from.h / 2;
  const found = []; // [index, score, how far it is along the move]
  const across = dir === 'left' || dir === 'right';
  rects.forEach((r, i) => {
    const rx = r.x + r.w / 2, ry = r.y + r.h / 2;
    const dx = rx - cx, dy = ry - cy;
    const main = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    if (main <= 4) return;
    // Score by the gap between edges, not centres: a big tile centred under two others (Cottesloe on the kart
    // menu) sits right below both, but its centre is far to the side, and centre scoring jumped past it.
    const gap = Math.max(0, dir === 'right' ? r.x - (from.x + from.w) : dir === 'left' ? from.x - (r.x + r.w)
      : dir === 'down' ? r.y - (from.y + from.h) : from.y - (r.y + r.h));
    const [a0, a1, b0, b1] = across ? [from.y, from.y + from.h, r.y, r.y + r.h] : [from.x, from.x + from.w, r.x, r.x + r.w];
    const sideGap = Math.max(0, b0 - a1, a0 - b1); // 0 when the two overlap across the move
    const side = across ? Math.abs(dy) : Math.abs(dx);
    const score = gap + sideGap * 2 + side * 0.25;
    found.push([i, score, main]);
  });
  if (!found.length) return -1;
  // level scores go to the nearer one: two small cards in a row over a big one (the Games page on a tall window) are both
  // no gap away from it, and the further one must not be picked over the nearer. Level means within half a pixel of the best.
  const top = Math.min(...found.map((f) => f[1])) + 0.5;
  return found.filter((f) => f[1] <= top).reduce((a, b) => (b[2] < a[2] ? b : a))[0];
}

const FOCUSABLE = 'button, a[href], input, select, [tabindex]:not([tabindex="-1"])';
const visible = (el) => {
  if (el.hidden || el.classList.contains('hidden') || el.disabled) return false;
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
// The open menu screen, if any: the first visible <section class="screen"> or <section class="overlay">.
export function openMenu() {
  return [...document.querySelectorAll('section.screen, section.overlay')].find(visible) || null;
}

let styled = false;
function addFocusStyle() {
  if (styled) return; styled = true;
  const s = document.createElement('style');
  s.textContent = '.pad-focus{outline:7px solid #ffd400!important;outline-offset:3px;box-shadow:0 0 0 13px #1b2a49!important}';
  document.head.appendChild(s);
}

export class Input {
  // getMenu: () => element or null (defaults to openMenu); home: element a pad's Select button opens.
  constructor({ getMenu = openMenu, home = null, source = () => (navigator.getGamepads ? navigator.getGamepads() : []) } = {}) {
    this.getMenu = getMenu;
    this.home = home;
    this.source = source;
    this.now = {}; this.prev = {}; this.swallow = new Set();
    this.ax = 0; this.ay = 0; this.lx = 0;
    this.connected = false;
    this.focused = null;
    window.addEventListener('pointerdown', () => this.clearFocus(), { capture: true });
  }

  poll() {
    this.prev = this.now;
    const merged = { axisX: 0, axisY: 0, lookX: 0 };
    let any = false;
    for (const gp of this.source() || []) {
      if (!gp || !gp.connected) continue;
      any = true;
      const s = readPad(gp);
      for (const n of NAMES) merged[n] = merged[n] || s[n];
      if (Math.abs(s.axisX) > Math.abs(merged.axisX)) merged.axisX = s.axisX;
      if (Math.abs(s.axisY) > Math.abs(merged.axisY)) merged.axisY = s.axisY;
      if (Math.abs(s.lookX) > Math.abs(merged.lookX)) merged.lookX = s.lookX;
    }
    this.connected = any;
    this.now = merged;
    for (const n of this.swallow) if (!merged[n]) this.swallow.delete(n);
    this.ax = merged.axisX; this.ay = merged.axisY; this.lx = merged.lookX;
    const menu = this.getMenu();
    if (menu) this.menuStep(menu); else this.clearFocus();
    return this;
  }

  held(name) { return !!this.now[name] && !this.swallow.has(name); }
  pressed(name) { return this.held(name) && !this.prev[name]; }
  axisX() { return this.swallow.has('axis') ? 0 : this.ax; }
  lookX() { return this.lx; }
  axisY() { return this.swallow.has('axis') ? 0 : this.ay; }

  // A button pressed in a menu stays "used" until released, so the press that starts a game is not
  // also read as a jump or a boost on its first frame.
  use(name) { this.swallow.add(name); }

  clearFocus() {
    if (this.focused) this.focused.classList.remove('pad-focus');
    this.focused = null;
  }
  focus(el) {
    addFocusStyle();
    this.clearFocus();
    this.focused = el;
    el.classList.add('pad-focus');
    try { el.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
  }

  menuStep(menu) {
    const items = [...menu.querySelectorAll(FOCUSABLE)].filter(visible);
    if (!items.length) return;
    if (this.focused && !items.includes(this.focused)) this.clearFocus();
    const primary = menu.querySelector('[data-pad-primary]');
    if (this.pressed('a')) {
      this.use('a');
      const target = this.focused || (primary && visible(primary) ? primary : null);
      if (target) { if (!target.hasAttribute('data-pad-keep')) this.clearFocus(); target.click(); } else this.focus(items[0]); // data-pad-keep: a choice in a form keeps its focus
      return;
    }
    if (this.pressed('select') && this.home) { this.use('select'); this.home.click(); return; }
    for (const dir of ['left', 'right', 'up', 'down']) {
      const m = 'menu' + dir[0].toUpperCase() + dir.slice(1);
      if (!(this.now[m] && !this.prev[m])) continue;
      if (!this.focused) { this.focus(primary && items.includes(primary) ? primary : items[0]); return; }
      const rect = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const others = items.filter((el) => el !== this.focused);
      const i = pickNeighbour(rect(this.focused), others.map(rect), dir);
      if (i >= 0) this.focus(others[i]);
      return;
    }
  }
}
