// The wooden homepage comes first (2026-12-24), before "who's playing?".
// home.js, which the old page (home-old.html) shares, opens on the parents' setup when nobody is set up, and on "who's playing?" in every
// new window. This page (index.html) loads this file before it and holds both back until a press asks for them:
//   nobody set up     Start makes Player 1 and opens the games, as setup's own Start does. "Grown-ups' settings" opens the
//                     welcome card: what the arcade is, "Set up players" (the forms) and "Play now" (the same as Start)
//   one player        nobody to choose between: that player is picked
//   two or more       Start asks "who's playing?", then opens the games
// W5 moves this into home.js, when the old page goes.
import * as profiles from './shared/profiles.js';
import { stop as hush } from './shared/voice.js';

const PICKED = 'ltw.picked'; // home.js's: this window has its player
const $ = (id) => document.getElementById(id), who = $('who'), setup = $('setup'), hub = $('hub'), newcomer = $('newcomer');
const store = (() => { try { return window.localStorage; } catch (_) { return null; } })();
let asked = false; // a press asked for "who's playing?"

const all = profiles.list(store);
if (all.length === 1) { profiles.setCurrent(all[0].id, store); try { sessionStorage.setItem(PICKED, '1'); } catch (_) { /* then Start asks */ } }

// 'new': nobody set up. 'ask': somebody has to say who is playing. 'known': the player is picked.
export const state = () => (!profiles.list(store).length ? 'new' : hub.hidden ? 'ask' : 'known');
export const ask = () => $('switch').click(); // home.js draws the cards and says the line
export const begin = () => { const b = $('f-play'); if (b) b.click(); return !!b; }; // setup's own Start: Player 1, then the Games page

function hold() {
  if (!who.hidden && !asked) { who.hidden = true; hush(); }
  if (who.hidden) asked = false;
  if (!setup.hidden && setup.classList.contains('is-welcome')) setup.hidden = true; // its first screen: this page does that job
  newcomer.hidden = state() !== 'new';
}
// An observer runs before the browser paints, so neither screen is ever seen for a moment.
const watch = new MutationObserver(hold); for (const e of [who, setup, hub]) watch.observe(e, { attributes: true, attributeFilter: ['hidden', 'class'] });
document.addEventListener('click', (e) => { if (e.target.closest('#switch, #panel-switch')) { asked = true; setTimeout(hold); } }, true); // before home.js hears it

// The welcome card, for the grown-up. Closed by its cross, Escape or a press beside it; Tab stays on it.
const welcome = $('welcome'), more = $('newcomer-more');
const shut = () => { welcome.hidden = true; more.focus({ preventScroll: true }); };
more.addEventListener('click', () => { welcome.hidden = false; $('w-play').focus({ preventScroll: true }); });
$('w-close').addEventListener('click', shut);
welcome.addEventListener('click', (e) => { if (e.target === welcome) shut(); });
$('w-play').addEventListener('click', () => { welcome.hidden = true; $('start').click(); });
$('newcomer-setup').addEventListener('click', () => { const b = $('f-players'); if (b) { welcome.hidden = true; b.click(); setup.hidden = false; } });
addEventListener('keydown', (e) => {
  if (welcome.hidden) return;
  if (e.key === 'Escape') { shut(); return; }
  if (e.key !== 'Tab') return;
  const all = [...welcome.querySelectorAll('button')], i = all.indexOf(document.activeElement);
  e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
});
// Back out of the browser's memory, to a page left before anybody was picked: read the players again.
addEventListener('pageshow', (e) => { if (e.persisted && hub.hidden) location.reload(); });
hold();
