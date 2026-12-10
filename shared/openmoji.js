// Button pictures from OpenMoji 17.0.0 (CC BY-SA 4.0; credited in THIRD-PARTY.md, licence beside the files). The
// owner picked them 2026-12-06 over the device's own emoji, which every tablet draws differently. The files ship unchanged
// and are only drawn larger. The path is built from this module's own address, so it works from any page.
const DIR = new URL('../assets/third_party/openmoji/', import.meta.url);

export const OM = { key: '1F511', stickers: '1F4D2', colours: '1F3A8', moon: '1F319', hand: '1F590' };

// size: any CSS length, e.g. '1.3em' or '78px'.
export function omImg(code, size = '1.75em') {
  return `<img class="om" src="${new URL(`${code}.svg`, DIR).href}" alt="" draggable="false" style="width:${size};height:${size};vertical-align:middle;pointer-events:none;user-select:none;-webkit-user-drag:none;-webkit-touch-callout:none">`;
}
