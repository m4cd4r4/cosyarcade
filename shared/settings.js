// Per-child game settings a grown-up sets in the grown-ups' panel (behind the held key), never on a game
// screen: Sky Hop Slow / Fast, Block Kart's speed and Auto go, Chess "Two players", "Open every level". Pure, no DOM.
// Each value lives in that child's own game data in the profiles store (profiles.games[game][key]), where the
// games already kept their speed, so an existing family keeps every setting with nothing moved.

export const GAME_SETTINGS = [
  { id: 'skyhop.speed', game: 'platformer', key: 'speed', label: 'Sky Hop', def: 'fast',
    options: [['slow', 'Slow'], ['fast', 'Fast']] },
  { id: 'kart.speed', game: 'kart', key: 'speed', label: 'Block Kart', def: 'fast',
    options: [['slow', 'Slow'], ['fast', 'Fast'], ['super', 'Super fast']] },
  { id: 'kart.autoGo', game: 'kart', key: 'autoGo', label: 'Auto go', hint: 'Accelerates itself', def: true, // hint: the owner's words, 2026-12-06 (UX audit finding 7)
    options: [[true, 'On'], [false, 'Off']] },
  { id: 'chess.two', game: 'chess', key: 'two', label: 'Chess: Two players', def: false,
    options: [[true, 'On'], [false, 'Off']] },
  // One switch for three games: Sky Hop's levels, Chess's levels and Pebble Isle's islands. Off, a child earns each
  // one; On, all are open. Turning it Off again takes nothing away: each game keeps the progress the child earned.
  { id: 'levels.openAll', game: 'levels', key: 'openAll', label: 'Open every level', def: false,
    options: [[true, 'On'], [false, 'Off']] },
];
export const settingDef = (id) => GAME_SETTINGS.find((s) => s.id === id) || null;

// The value for this child: what is stored when it is one of the options, else the default.
export function settingOf(profile, id) {
  const d = settingDef(id);
  if (!d) return undefined;
  const v = profile && profile.games && profile.games[d.game] ? profile.games[d.game][d.key] : undefined;
  return d.options.some(([o]) => o === v) ? v : d.def;
}
