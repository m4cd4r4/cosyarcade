// The one Home picture every game uses (UX audit 2026-12-06, finding 3: four games had four different Home
// buttons, and Block Kart's was only the word, which a child who cannot read does not know). A yellow house with a
// brown outline. The games' index.html files draw the same path inline; shared/world.js builds it from here.
export const HOUSE_PATH = 'M3 12 12 4l9 8v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z';

export function houseSvg(size = 30) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${HOUSE_PATH}" fill="#ffd23f" stroke="#5a2d0c" stroke-width="2" stroke-linejoin="round"/></svg>`;
}
