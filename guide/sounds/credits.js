// Who made each sound, read from THIRD-PARTY.md at the export's root (its "sound packs" table, which
// scripts/sound-ship.mjs writes), so the page follows that file instead of copying it. Pure, so node --test can run it.

// [{ name, author, licence, dir }] where dir is the pack's folder, e.g. 'assets/third_party/kenney-casino-audio/'.
export function parseCredits(md) {
  const block = String(md).split('<!-- sound packs')[1];
  if (!block) return [];
  const rows = [];
  for (const line of block.split('<!-- end sound packs')[0].split(/\r?\n/)) {
    const m = /\]\((assets\/third_party\/[^)]+\/)License\.txt\)/.exec(line);
    if (!m || !line.trim().startsWith('|')) continue;
    const cols = line.split('|').map((c) => c.trim());
    rows.push({ name: cols[1], author: cols[2], licence: cols[3], dir: m[1] });
  }
  return rows;
}

// The pack a file belongs to: the longest pack folder that its URL's path holds.
export function creditFor(credits, url) {
  let path = '';
  try { path = decodeURIComponent(new URL(url).pathname); } catch (_) { return null; }
  let best = null;
  for (const c of credits) if (path.includes('/' + c.dir) && (!best || c.dir.length > best.dir.length)) best = c;
  return best;
}
