// kart3d: the level choice, the page the arcade's Kart 3D card opens (levels.html). Two big pictures and no words: a
// child presses the place to race in. The mouse, a finger, Tab and Enter, and a pad (shared/input.js) all work.
// index.html stays the game itself, with ?track= for the level, so every bot and laptop check loads what it did.
import { Input } from '../../shared/input.js';
import { LEVELS, levelHref } from './level-list.js';
import { fetchAhead } from './ahead.js';

const root = document.getElementById('levels');
LEVELS.forEach((l, n) => {
  const a = document.createElement('a'), img = document.createElement('img');
  a.className = 'level'; a.href = levelHref(l, location.search); a.dataset.level = l.track; a.setAttribute('aria-label', l.name);
  if (!n) a.setAttribute('data-pad-primary', '');
  img.src = l.picture; img.alt = ''; img.draggable = false;
  a.append(img); root.append(a);
});
// once the pictures are up, the game's files, so a press opens it sooner
addEventListener('load', () => fetchAhead(LEVELS.map((l) => l.track)));
const pad = new Input({ home: document.getElementById('home') });
const tick = () => { pad.poll(); requestAnimationFrame(tick); };
requestAnimationFrame(tick);
