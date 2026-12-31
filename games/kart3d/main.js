// kart3d entry. The plain page is the game (game.js). With ?check=1 it runs the look check instead (check.js, loaded
// only then, so the game carries no check script, stylesheet or check hooks).
const Q = new URLSearchParams(location.search);
if (Q.has('check')) import('./check.js').then((m) => m.mount(document.getElementById('scene'), m.WEBGL), () => import('./game.js')); // no check.js in this copy: the game
else import('./game.js');
