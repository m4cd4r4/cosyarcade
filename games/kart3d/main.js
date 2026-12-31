// kart3d entry. The plain page is the game (game.js). With ?check=1 it runs the look check instead (check.js, loaded
// only then, so the game carries no check script, stylesheet or check hooks).
// The level's picture from the level choice stands in until the game is ready (game.js takes it away), and the files it
// needs are asked for side by side (ahead.js).
import { askFor } from './ahead.js';
import { LEVELS } from './level-list.js';

const Q = new URLSearchParams(location.search);
if (Q.has('check')) { document.getElementById('opening').remove(); import('./check.js').then((m) => m.mount(document.getElementById('scene'), m.WEBGL), () => import('./game.js')); } // no check.js in this copy: the game
else {
  const level = LEVELS.find((l) => l.track === Q.get('track')), opening = document.getElementById('opening');
  if (level) opening.style.backgroundImage = `url("${level.picture}")`;
  askFor(Q.get('track'));
  // a script that did not arrive, or a computer that cannot draw 3D: the picture goes and there is a way home
  import('./game.js').catch((err) => {
    opening.remove();
    const msg = document.getElementById('msg');
    if (msg) msg.textContent = 'Needs 3D graphics'; // game.js ran, and stopped where it asks for the 3D canvas
    else {
      const home = document.createElement('a');
      home.className = 'big-btn home-btn'; home.id = 'home'; home.href = '../../index.html'; home.textContent = '🏠'; home.setAttribute('aria-label', 'Home');
      document.body.append(home);
    }
    throw err;
  });
}
