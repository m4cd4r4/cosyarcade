// Pebble Isle - a place opens. The rules are sim.js (openingsDue, noteOpened); this is the show, kept short and skippable.
//   When the hearts reach a place's number, and nothing else is going on, the camera turns to where that place is, a bell rings
//   and sparkles go up. An island: the boat at its dock raises its sail and its flag. An upstairs room: the house on Home Isle, or
//   the stairs or the gate when the cat is indoors. The place's picture floats over it. Then the camera comes back to the cat.
//   A closed island's boat lies with its sail down and no flag, so a closed dock and an open one never look the same.
//   The reef's dock (layout `needs`) is not there at all before: it comes up out of the sand, and then its sail goes up.
//   One at a time, each once ever (state.opened). Any press or tap ends it. No words and no voice line.
import { canSail, openingsDue, noteOpened } from './sim.js';

export const OPEN_PLAY = {
  quietMs: 450,                          // the island has been calm this long before a show starts (hearts landed, nothing up)
  turnMs: 650, showMs: 2500,             // the camera is on its way this long before the bell; the whole show
  frameMs: 100,                          // the most one frame counts for: an island just loaded has long ones, and one of them must not use up the show
  boatZ: 1.5,                            // the camera looks a little nearer than the boat, so it sits mid-screen
  raiseMs: 900,                          // the sail goes up over this long
  furled: 0.14,                          // a closed boat's sail: this much of its height
  rise: { ms: 1300, deep: 5 },           // a dock that comes up: how long it takes, from how far down
  burstMs: 1100, burstR: 1.7, burstRise: 2.4,
  room: { d: 13, up: 1.6 },              // indoors: how near the camera comes, how far up it looks
};
const P = OPEN_PLAY;
export const PICS = { stable: '🐴', village: '🐾', games: '🎲', bath: '🛁', laundry: '🧺', living: '🛋️', reef: '🐚' };

// ctx: { state, isl, T, props(), sfx, persist, sparkleGroup(n), scene, groundY, toScreen, busy(), openEvery, halt(), pics }
export function makeOpenings(ctx) {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;   // then the dock and the sail are simply there
  const pics = { ...PICS, ...(ctx.pics || {}) };
  const burst = ctx.sparkleGroup(12); burst.visible = false; ctx.scene.add(burst);
  const pop = document.createElement('div'); pop.className = 'open-pop'; pop.hidden = true; pop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pop);
  let show = null, quiet = 0, shows = 0;   // show: { id, t, at: {x, y, z}, dock, rang }

  const open = (to) => to === 'home' || canSail(ctx.state, to, ctx.T(), ctx.openEvery);
  const docks = () => ctx.props().filter((q) => q.p.kind === 'dock' && q.owned && q.owned.userData.boat);
  function setSail(boat, k) {
    const { sail, flag } = boat.userData; if (!sail) return;
    boat.userData.raised = k;
    sail.scale.y = P.furled + (1 - P.furled) * k;
    flag.visible = k > 0.85;
  }
  function raise(q, k) { // a dock that was not there: 0 out of sight, 1 where it stands
    if (q.standY === undefined) q.standY = q.pivot.position.y;
    q.pivot.visible = k > 0; q.pivot.position.y = q.standY - P.rise.deep * (1 - k);
  }
  // every boat as it should lie now: a place not shown yet keeps its sail down until its show
  function syncBoats() {
    for (const q of docks()) {
      const waits = q.p.to !== 'home' && !ctx.openEvery && !ctx.state.opened.includes(q.p.to) && !(q.p.needs && ctx.state.reached[q.p.to]), up = open(q.p.to) && !waits ? 1 : 0;
      setSail(q.owned.userData.boat, up); if (q.p.needs) raise(q, up);
    }
  }
  // Where this place can be shown from here: { x, z, y (over the ground), dock } or null.
  function spotOf(id) {
    const here = ctx.isl.id, dock = docks().find((q) => q.p.to === id);
    if (dock) { const b = dock.owned.userData.boat; b.updateWorldMatrix(true, false); const e = b.matrixWorld.elements; return { x: e[12], z: e[14] + P.boatZ, y: 5.2, dock }; }
    if (!(id in ctx.T().HOUSE.ROOM_HEARTS)) return null;
    const find = (f) => ctx.props().find((q) => f(q.p));
    const q = here === 'home' ? find((p) => p.act === 'door') : here === 'house' ? find((p) => p.act === 'stairs') : here === 'upstairs' ? find((p) => p.room === id) : null;
    return q ? { x: q.p.x, z: q.p.z, y: here === 'home' ? 4.2 : 2.6, dock: null } : null;
  }
  function start(id, at) {
    show = { id, t: 0, at, rang: false }; shows++;
    noteOpened(ctx.state, id); ctx.persist();
    ctx.halt();
  }
  function end() {
    if (!show) return;
    if (show.at.dock) { setSail(show.at.dock.owned.userData.boat, 1); if (show.at.dock.p.needs) raise(show.at.dock, 1); }
    show = null; pop.hidden = true; burst.visible = false; quiet = 0;
  }
  function ring() {
    show.rang = true; ctx.sfx.fanfare(); if (show.at.dock && show.at.dock.p.needs) ctx.sfx.splash();
    const a = show.at; burst.position.set(a.x, ctx.groundY(a.x, a.z) + a.y * 0.4, a.z); burst.visible = true;
    pop.textContent = pics[show.id]; pop.hidden = false; pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in');
  }
  function step(dtMs) {
    if (!show) {
      quiet = ctx.busy() ? 0 : quiet + dtMs;
      if (quiet < P.quietMs) return;
      quiet = 0;
      for (const id of openingsDue(ctx.state, ctx.T())) { const at = spotOf(id); if (at) { start(id, at); break; } }
      return;
    }
    const s = show, since = (s.t += Math.min(dtMs, P.frameMs)) - P.turnMs;
    if (since >= 0 && !s.rang) ring();
    const slow = s.at.dock && s.at.dock.p.needs ? (still ? 1 : P.rise.ms) : 0;
    if (since >= 0 && slow) { const k = Math.min(1, since / slow); raise(s.at.dock, Math.max(0.001, 1 - (1 - k) ** 3)); }
    if (since >= slow && s.at.dock) { const k = Math.min(1, (since - slow) / (still ? 1 : P.raiseMs)); setSail(s.at.dock.owned.userData.boat, k * k * (3 - 2 * k)); }
    if (since >= 0) {
      const k = Math.min(1, since / P.burstMs);
      burst.visible = !still && k < 1;
      burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burstR * k, k * P.burstRise, Math.sin(a) * P.burstR * k); m.scale.setScalar(Math.max(0.001, 1.5 * (1 - k))); });
      const p = ctx.toScreen(s.at.x, ctx.groundY(s.at.x, s.at.z) + s.at.y, s.at.z);
      pop.style.left = Math.round(Math.max(60, Math.min(window.innerWidth - 60, p.x))) + 'px'; pop.style.top = Math.round(Math.max(pop.offsetHeight + 100, p.y)) + 'px';
    }
    if (s.t >= P.showMs + P.turnMs) end();
  }
  return {
    step, syncBoats, skip: end,
    placed() { end(); syncBoats(); },
    active: (t) => !(t.q && t.q.p.needs && t.q.pivot && !t.q.pivot.visible),                                   // nothing to press where nothing stands yet
    get busy() { return !!show; },
    get focus() { return show ? { x: show.at.x, z: show.at.z } : null; },                                    // outdoors: game.js aims here
    get focusIn() { return show ? { x: show.at.x, y: P.room.up, z: show.at.z, d: P.room.d } : null; },         // indoors
    get test() { return { on: show ? show.id : null, t: show ? Math.round(show.t) : -1, shows, boats: Object.fromEntries(docks().map((q) => [q.p.to, q.owned.userData.boat.userData.raised ?? null])) }; },
  };
}
