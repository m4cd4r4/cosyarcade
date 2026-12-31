// kart3d: asks for the game's files before they are needed. The code is about a hundred small files, each naming the next,
// so without this the browser finds them in turns and starts on the karts and scenery only after the last one.
// Nothing here can stop the game: a file that fails is asked for again, and reported, by the code that uses it.
import { FILES } from './files.js';

const at = (f) => new URL(f, import.meta.url).href;
const take = (f) => fetch(at(f), { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => {});

// The game page: the level's code now, side by side, and its art at a lower priority.
export function askFor(level) {
  const sets = [FILES.shared, FILES[level]].filter(Boolean);
  for (const f of sets.flatMap((s) => s.code)) {
    const link = document.createElement('link');
    link.rel = 'modulepreload'; link.href = at(f);
    document.head.append(link);
  }
  for (const f of sets.flatMap((s) => s.art)) take(f);
}

// The level choice: the files go into the browser's own store while the child looks at the pictures. First what every
// level needs, then each level's own. Not on a connection that asks to save data.
export async function fetchAhead(levels) {
  if (navigator.connection && navigator.connection.saveData) return;
  for (const s of [FILES.shared, ...levels.map((l) => FILES[l])]) if (s) await Promise.all([...s.code, ...s.art].map(take));
}
