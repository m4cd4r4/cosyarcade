// The home Start screen's picture (storyboard B "burst, then greet", brief docs/release/R2F-HOME-BRIEF.md), drawn
// behind home-poster.js's Start, title and the child's strip. Built as R2f-1 (a grey box) to R2f-8:
// the sky, grass, page, tear and scraps with their sounds (home-intro-paper.js); the cats, live in 3D
// (home-intro-cats.js); the four torn panels and the horse (home-intro-panels.js). Times and places: home-intro.js.
//   index.html          the intro if it has not played today on this device, else the settled frame
//   ?intro              play it again        ?t=1.86   freeze at 1.86 s, with the beat named (frame checks)
import * as I from './home-intro.js';
import * as Paper from './home-intro-paper.js';
import { drawPanel } from './home-intro-panels.js';
import { startIntroCats } from './home-intro-cats.js';
import { play, isMuted, unlock } from './home-sounds.js';
import * as skyhopAudio from './games/platformer/audio.js';
import * as chessAudio from './games/chess/audio.js';
import * as villageAudio from './games/village/audio.js';
import { GameAudio } from './games/kart/audio.js';

// R2f-5, beat 11: each panel's moment plays its own game's sound, through that game's own module. Every module plays
// on the page's one sound engine, so mute and unlock are already the engine's (press() unlocks it on every press).
// Kart's audio is a class, made on its first moment.
let kartAudio = null;
const MOMENT_SOUND = {
  skyhop: () => skyhopAudio.sfx.ropeLetGo(),
  kart: () => { kartAudio = kartAudio || new GameAudio(); kartAudio.hop(); },
  isle: () => villageAudio.sfx.neigh(),
  chess: () => chessAudio.sfx.hop(),
};

const INK = '#333';

export function startHome({ canvas, covered = () => false, store = null, query = new URLSearchParams(location.search) }) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s0 = I.startState({ store, query, reducedMotion });
  let clock = s0.clock, frozen = s0.frozen, still = s0.still, plays = s0.plays, marked = !plays;
  let t = frozen ? clock : 0; // the calm loop's own time; frozen with the clock so a ?t= frame is the same every time
  let L = null, W = 0, H = 0, dpr = 1;
  const heard = []; // the sounds the intro asked for, for the bot (muted ones too: the engine drops those)
  const SOUND = { rumble: () => play('home.rumble'), thud: () => play('home.thud'), sparkle: () => play('home.sparkle') };
  let drawn = []; // the panels drawn last frame, for the bot
  const played = []; // the panels whose moment was played, in order, for the bot
  const hops = { batman: 0, roxy: 0 }, acts = Object.fromEntries(I.PANELS.map((id) => [id, -99]));

  // the cats' own transparent canvas, just over the 2D page
  const canvas3 = document.createElement('canvas');
  canvas3.id = 'intro-3d'; canvas3.setAttribute('aria-hidden', 'true');
  canvas3.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  canvas.after(canvas3);
  const cats = startIntroCats(canvas3);

  // R2f-6: on a tall screen the picture fits between the child's strip (it wraps to two or three rows on a phone) and
  // Start. Start breathes (a scale animation), so its box is read without the transform: offsetTop is its centre
  // (translate -50%), less half its size and its white and dark rings (.12 of it, home-poster.css).
  // A phone sideways also keeps the panels above the child's pills (.hub-bottom).
  const strip = document.querySelector('.hub-top'), start = document.getElementById('start'), pills = document.querySelector('.hub-bottom');
  function fit() {
    const o = {};
    if (strip) o.top = strip.getBoundingClientRect().bottom;
    if (strip) o.edge = Math.max(0, ...[...strip.children].filter((e) => e.id !== 'hub-right').map((e) => e.getBoundingClientRect().right));
    if (pills && pills.offsetHeight) o.low = pills.getBoundingClientRect().top;
    if (start) o.foot = start.offsetTop - start.offsetHeight * 0.62;
    return o;
  }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = canvas.width / Math.max(1, W);
    L = I.layout(W, H, fit());
    cats.layout(W, H);
  }
  document.body.classList.add('r2f'); // home-poster.css's tall rules for this screen
  if (strip) new ResizeObserver(resize).observe(strip);

  // ------------------------------------------------------------ input
  // Any press during the intro jumps to the settled frame and does nothing else, except Start (and the child's own
  // strip), whose press goes through: Start works from the first frame.
  const inIntro = () => !frozen && clock < I.T.settle;
  function press(e) {
    // any press is a gesture the browser lets start audio: unlock the page's sound engine for the intro's sounds (the
    // rumble, thud and sparkle), even one on a home.js screen such as "who's playing?", which comes before the intro
    unlock();
    if (covered()) return;
    if (inIntro()) { clock = I.skip(clock); return; }
    if (e.type !== 'pointerdown' || e.target.closest('button, a')) return;
    const x = e.clientX, y = e.clientY;
    const inBox = (b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
    for (const id of ['batman', 'roxy']) { const b = cats.box(id); if (b && inBox(b)) { hops[id] = 1; return; } }
    if (inBox(L.page)) { hops.batman = 1; hops.roxy = 1.15; return; }
    const p = L.panels.find(inBox);
    // one moment at a time. Reduced motion: the loop's clock stands still, so a moment would never end; only its sound plays
    if (p && !I.moment(acts, t)) { if (!still) acts[p.id] = t; played.push(p.id); MOMENT_SOUND[p.id](); }
  }
  addEventListener('pointerdown', press, true);
  addEventListener('keydown', press, true);
  // a finger going down is not yet a gesture the browser lets start audio; its lift is (touchend on iPhone and iPad)
  addEventListener('pointerup', unlock, true);
  addEventListener('touchend', unlock, true);
  // resizes: home-poster.js sizes the canvas, then calls resize(); the ResizeObserver above covers the strip

  // ------------------------------------------------------------ drawing
  // a frozen frame (?t=) names its beat, for frame checks; the child never sees it
  function drawBeat(c) {
    if (!frozen) return;
    const b = I.beatAt(clock);
    const text = `Beat ${b[0]}  ${clock.toFixed(2)} s  ${b[2]}  (frozen)${still ? '  (reduced motion)' : ''}`;
    // bottom right: the child's pills hold the bottom left
    c.font = '700 13px Arial, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'bottom';
    const w = c.measureText(text).width + 16;
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(W - 12 - w, H - 84, w, 26);
    c.fillStyle = INK; c.fillText(text, W - 20, H - 64);
  }

  function frame(dt) {
    if (!covered() && !frozen && !still) {
      if (!marked) { I.markPlayed(store); marked = true; } // played today, from the first frame the child can see
      const prev = clock; clock += dt; t += dt;
      for (const n of I.cues(prev, clock)) { heard.push(n); SOUND[n](); }
    }
    for (const id in hops) hops[id] = Math.max(0, hops[id] - dt * 1.4); // a hop lasts 0.7 s: room for the crouch and settle
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Paper.drawBackdrop(ctx, L);
    drawn = L.panels.filter((p, i) => drawPanel(ctx, L, p, i, clock, t, acts[p.id])).map((p) => p.id);
    Paper.drawPage(ctx, L, clock, t);
    Paper.drawScraps(ctx, L, clock);
    drawBeat(ctx);
    cats.frame(L, clock, t, hops, acts);
  }

  resize();
  const api = {
    frame, resize,
    hop: () => { hops.batman = 1; hops.roxy = 1.15; }, // Start's press: both cats spring
    state: () => ({ clock, frozen, still, plays, settled: I.settled(clock), tall: L.tall, layout: L, cats: { batman: cats.box('batman'), roxy: cats.box('roxy') }, horse: cats.box('horse'), horseOn: cats.horse(), panels: drawn.slice(), moment: I.moment(acts, t), played: played.slice(), hops: { ...hops }, gl: cats.info() }),
    // frame checks: put every panel part-way through its moment (beat 11), even on a frozen clock
    heard: () => heard.slice(), muted: () => isMuted(),
    moments: (u = 0.45) => { for (const id of I.PANELS) acts[id] = t - u * I.MOMENT; },
  };
  window.__home = api;
  return api;
}
