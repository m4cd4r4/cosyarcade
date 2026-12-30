// Pebble Isle - Games Isle on screen (phase 6). The rules are gamessim.js; the island is islands/games.js and its props
// gamesprops.js; the boards are pairsui.js, sortui.js and patternui.js, and fishing from the pier is fishgame.js. game.js hands this module what it needs (makeGames(ctx)) and calls
// placed / unload / act / active / icon / input / step, as it does the village's and the swap stall's.
//   Action at a station (the pairs table, the sorting stand, the pebble path) opens its board; leaving it (the cross, Esc, the pad's B) costs nothing. A finished round
//   is the World's level end with a star; the first round of the day a heart (flying from the table), the first round
//   ever its sticker; the table sparkles. The save changes when the round ends; everything else is the show.
import { roundDone, sizeOf, pairsPreview, Pairs, SortGame, patternColours, Pattern } from './gamessim.js';
import { makePairsUI } from './pairsui.js';
import { makeSortUI } from './sortui.js';
import { makePatternUI } from './patternui.js';
import { pairsIcon, sortIcon, patternIcon } from './gamesprops.js';
import { makeFishing, FISH_ICONS } from './fishgame.js';

export const GAMES_PLAY = {
  burstMs: 900, burstR: 1.6, burstRise: 1.4, burstY: 1.4,   // sparkles over a station when a round ends
};
const P = GAMES_PLAY;

export function makeGames(ctx) {
  const S = () => ctx.state, T = () => ctx.isl.T, { sfx, voice } = ctx;
  let station = null, burstT = -1;
  const size = (game) => sizeOf(S(), game, ctx.level(), T());                // how far this game has grown with this child
  const burst = ctx.sparkleGroup(8); burst.visible = false; ctx.scene.add(burst);
  const here = () => ctx.isl?.id === 'games';

  const pairs = makePairsUI({
    turned: (r) => { sfx.flip(); if (r.match) setTimeout(() => sfx.heart(), 180); else if (r.miss) setTimeout(() => sfx.drop(), 160); },
    refused: () => sfx.no(),
    done: () => finish('pairs'),
    leave: () => pairs.close(),
  }, ctx.icons);
  const sorting = makeSortUI({
    took: () => sfx.pop(),
    dropped: (r) => { if (r.wrong) sfx.no(); else { sfx.drop(); if (r.full) setTimeout(() => sfx.heart(), 160); } },
    refused: () => sfx.no(),
    roundDone: () => sfx.flip(),
    done: () => finish('sort'),
    leave: () => sorting.close(),
  }, ctx.icons);
  const pattern = makePatternUI({
    placed: (r) => { if (r.wrong) sfx.no(); else sfx.drop(); },
    refused: () => sfx.no(),
    done: () => finish('pattern'),
    leave: () => pattern.close(),
  });
  const boards = [pairs, sorting, pattern];
  // fishing (slice 4): in 3D on the pier, not a board; game.js asks it for the cat's place, the camera and the hand
  const fishing = makeFishing({
    scene: ctx.scene, sfx, voice, rng: ctx.rng, groundY: ctx.groundY, toScreen: ctx.toScreen, halt: ctx.halt, size: () => size('fish'), T: () => T(),
    get cat() { return ctx.cat; }, get walker() { return ctx.walker; },
    landed: (k) => ctx.landed && ctx.landed(k),   // a fish landed: into the picture book (phase 8)
  }, (game, at) => finish(game, at));
  const board = () => boards.find((b) => b.isOpen) || null;

  function placed() { unload(); }
  function unload() { for (const b of boards) b.close(); fishing.unload(); burstT = -1; burst.visible = false; station = null; }

  function openPairs(t) {
    ctx.halt(); ctx.faceThing(t);
    station = t;
    const lv = ctx.level();
    pairs.open(new Pairs(size('pairs'), ctx.rng, T()), pairsPreview(lv, T()), T().GAMES.PAIRS.MISS_MS);
    sfx.pop();
    voice.say('v.games.pairs');
  }
  function openSort(t) {
    ctx.halt(); ctx.faceThing(t);
    station = t;
    sorting.open(new SortGame(size('sort'), ctx.rng, T()));
    sfx.pop();
    voice.say('v.games.sort');
  }
  function openPattern(t) {
    ctx.halt(); ctx.faceThing(t);
    station = t;
    const z = size('pattern');
    pattern.open(new Pattern(z.len, patternColours(z, T()), ctx.rng));
    sfx.pop();
    voice.say('v.games.pattern');
  }
  // A round finished: the save first, then the show (hearts flying from the station, or from `at` (fishing: over the cat
  // on the pier), its sparkle, the fanfare, the star).
  function finish(game, at = null) {
    const r = roundDone(S(), game, T(), ctx.level());
    ctx.persist();
    const p = at || (station && station.q ? { x: station.q.p.x, y: ctx.groundY(station.q.p.x, station.q.p.z) + P.burstY, z: station.q.p.z } : null);
    if (p) {
      const s = ctx.toScreen(p.x, p.y, p.z);
      if (r.hearts) ctx.flyHearts(r.hearts, s.x, s.y);
      burst.position.set(p.x, p.y, p.z); burstT = 0;
    }
    sfx.fanfare();
    ctx.levelDone(r.sticker ? { stars: r.stars, sticker: r.sticker } : { stars: r.stars });
  }

  function act(t) {
    if (!here()) return false;
    if (t.act === 'pairs') { openPairs(t); return true; }
    if (t.act === 'sort') { openSort(t); return true; }
    if (t.act === 'pattern') { openPattern(t); return true; }
    if (t.act === 'fish') { fishing.start(t); return true; }
    return false;
  }
  const active = () => true;
  function icon(t) { return t.act === 'pairs' ? pairsIcon(56) : t.act === 'sort' ? sortIcon(56) : t.act === 'pattern' ? patternIcon(56) : t.act === 'fish' ? FISH_ICONS.cast : ''; }

  // The pad (game.js passes its presses while a board is open): left/right along the row, up/down a row, A turns or
  // takes or drops, B leaves.
  function input(inp) {
    const b = board();
    if (!b) return;
    if (inp.back) { b.close(); return; }
    if (inp.dx) b.move(inp.dx);
    if (inp.dy) b.move(inp.dy, true);
    if (inp.pressed) b.pickHere();
  }
  // The keys while a board is open: caught on the way down, so the cat does not walk and the World does not pause.
  window.addEventListener('keydown', (e) => {
    if (fishing.on && e.code === 'Escape') { fishing.leave(); e.preventDefault(); e.stopPropagation(); return; }
    const b = board();
    if (!b) return;
    const k = e.code, m = { ArrowLeft: [-1, false], KeyA: [-1, false], ArrowRight: [1, false], KeyD: [1, false], ArrowUp: [-1, true], KeyW: [-1, true], ArrowDown: [1, true], KeyS: [1, true] }[k];
    if (k === 'Escape') b.close();
    else if (m) { if (!e.repeat) b.move(...m); }
    else if (k === 'Space' || k === 'Enter') { if (!e.repeat) b.pickHere(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  }, { capture: true });

  function step(dt, dtMs) {
    fishing.step(dt, dtMs);
    if (burstT < 0) return;
    const k = Math.min(1, (burstT += dtMs) / P.burstMs);
    burst.visible = k < 1;
    burst.children.forEach((m, i) => { const a = (i / burst.children.length) * Math.PI * 2; m.position.set(Math.cos(a) * P.burstR * k, k * P.burstRise, Math.sin(a) * P.burstR * k * 0.5); m.scale.setScalar(Math.max(0.001, 1.6 * Math.sin(Math.PI * k))); });
    if (k >= 1) burstT = -1;
  }

  return {
    placed, unload, act, active, icon, input, step, fishing,
    get busy() { return !!board(); },
    get test() {
      const s = pairs.sim, g = sorting.game, so = g && g.sort, pt = pattern.sim;
      return {
        open: !!board(), board: pairs.isOpen ? 'pairs' : sorting.isOpen ? 'sort' : pattern.isOpen ? 'pattern' : null, previewing: pairs.previewing, finishing: pairs.finishing, cols: pairs.cols, sparkling: burstT >= 0,
        pairs: s ? { n: s.n, cards: s.cards.slice(), matched: s.matched.slice(), open: s.open.slice(), cursor: s.cursor, turns: s.turns, done: s.done } : null,
        shown: [...document.querySelectorAll('.pairs .card')].map((c) => c.classList.contains('up')),
        sort: so ? { kinds: g.kinds.slice(), round: g.round, kind: so.kind, things: so.things.map((t) => ({ ...t })), where: so.where.slice(), held: so.held, wrong: so.wrong,
          baskets: so.baskets.map((k) => ({ ...k })), cursor: sorting.cursor, finishing: sorting.finishing, cols: sorting.cols, done: so.done, finished: g.finished } : null,
        pattern: pt ? { len: pt.len, colours: pt.colours.slice(), model: pt.model.slice(), filled: pt.filled, next: pt.next, cursor: pt.cursor, wrong: pt.wrong, done: pt.done, finishing: pattern.finishing } : null,
        fish: fishing.test,
        games: JSON.parse(JSON.stringify(S().games)),
      };
    },
  };
}
