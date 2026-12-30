// Sky Hop's hero picker and world map in the homepage's painted wood (docs/SKYHOP-PLAN.md, 30 Dec 2026). This is only a
// drawing: game.js keeps every rule, tap and save, and hands over what to show each frame. It loads after the page, and
// without WebGL game.js draws both screens in 2D as before.
import { stage, QUIET } from '../../home-wood-parts.js';
import { watch } from '../../home-wood-quality.js';
import { pickScene } from './wood-pick.js';
import { mapScene } from './wood-map.js';

// first: the screen wanted now, 'start' (the picker) or 'map'. still: reduced motion, so nothing moves by itself
export function makeWood(canvas, { first, still = false }) {
  const store = (() => { try { return window.localStorage; } catch (_) { return null; } })(); // blocked storage: nothing remembered
  const view = stage(canvas), level = watch({ store, query: new URLSearchParams(location.search), screenDpr: devicePixelRatio || 1, moves: !still });
  view.quality(level.now());
  const ptr = { ...QUIET };
  const pickers = {}; // one for upright screens, one for wide: made once each, so turning the screen leaves nothing behind
  let pick = null, map = null, at = '', W = 0, H = 0, t = 0, since = 0, shown = 0, skip = 0; // skip: frames that do not count
  addEventListener('pointermove', (e) => Object.assign(ptr, { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2, on: true, moved: t }));

  const upright = () => innerHeight > innerWidth;
  const picker = () => { const k = upright() ? 'tall' : 'wide'; if (pick) pick.root.visible = false; return (pick = pickers[k] || (pickers[k] = pickScene(view, upright()))); };
  const chart = () => map || (map = mapScene(view));
  if (first === 'start') picker(); // the map is made with it, so the walk from one to the other does not stop
  chart();

  function show(mode) {
    at = mode; since = t; shown = skip = 0; W = 0;
    if (mode === 'start') picker().show(); else chart().refit(); // the two share one camera
    if (pick) pick.root.visible = mode === 'start';
    if (map) map.root.visible = mode === 'map';
  }
  // the picker is looked at straight on for a moment, for the buttons' places
  function place(onPlace) {
    if (pick.tall !== upright()) show('start');
    pick.layout(innerWidth, innerHeight); view.step(1, 0, { on: true, x: 0, y: 0, moved: 0 }); onPlace(pick.boxes());
  }
  return {
    map: { signSize: (...a) => chart().signSize(...a), boardW: (id) => chart().boardW(id) },
    pick(id) { if (pick) pick.pick(id); },
    cheer() { if (pick && !still) pick.cheer(); },
    // One frame. took: seconds since the last. s: { hero, onPlace } for the picker, what wood-map.js wants for the map
    frame(mode, took, s) {
      if (!level.ready()) { level.wait(took); return false; }
      if (mode !== at) show(mode);
      const next = skip > 0 ? null : level.frame(took, shown > 2), dt = Math.min(0.05, took), p = still ? QUIET : ptr;
      if (skip > 0) skip--;
      if (next) view.quality(next);
      t = still ? 1.25 : t + dt; // reduced motion: time stands, only things that settle still move
      if (mode === 'start') {
        if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; place(s.onPlace); level.rest(); }
        pick.pick(s.hero); pick.step(dt, still ? t : t - since, still ? QUIET : { ...p, moved: p.moved - since });
      } else {
        map.step(dt, t, p, s);
        // making new pieces is slow once, and says nothing about how fast the picture draws. It shows in the next frame's time
        const built = map.built(); if (built === 'all') level.rest(); else if (built) skip = 2;
      }
      view.draw(); shown++;
      return true;
    },
    state: () => ({ mode: at, shown, t, level: level.now().id, calls: view.renderer.info.render.calls, triangles: view.renderer.info.render.triangles }),
  };
}
