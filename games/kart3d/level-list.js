// kart3d: the levels the children can choose, in the order shown. Sky Islands and Block Loop are left out on purpose:
// Meadow Isle is the finished Sky Islands, and Block Loop is being rebuilt. Both still open
// by address (index.html?track=sky, and index.html alone).
export const LEVELS = [
  { track: 'wake', name: 'Meadow Isle', picture: 'levels/meadow.jpg' },
  { track: 'perth', name: 'Perth', picture: 'levels/perth.jpg' },
];
// The game at that level, keeping whatever else was in the address (?cat=, ?fps=1).
export function levelHref(level, search = '') {
  const q = new URLSearchParams(search);
  q.set('track', level.track);
  return 'index.html?' + q;
}
