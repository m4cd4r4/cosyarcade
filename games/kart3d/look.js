// kart3d: the looks the K0 check measures, best picture first (docs/kart3d/PROJECT-PLAN.md, "Step one: the look").
// No three.js and no DOM, so node --test proves it (tests/kart3d-check.test.mjs). The page draws a row through these
// settings; K1's look switch and any later auto quality read the same list, in the shape of `levelsFor` in Sky Hop 3D.
//
// gloss: glossy blocks lit by a sky (true) or flat-shaded (false).
// road: 'photo' (the Road007 colour map, tinted), 'painted' (grey drawn in code with painted lines, in the glossy
//   scene), 'flat-grey' (the same grey road with painted lines, flat-shaded, for the control).
// sky: 'photo' (the Poly Haven daytime sky, which also lights the gloss) or 'gradient' (drawn in code).
// shadows: shadow map size, or 0 for none. dpr: 'screen' (the screen's own pixel ratio) or 1. split: two views side by side.

export const ROWS = [
  { id: 'flat', n: 1, label: 'flat control', gloss: false, road: 'flat-grey', sky: 'gradient', shadows: 0, dpr: 'screen', split: false },
  { id: 'full', n: 2, label: 'full look', gloss: true, road: 'photo', sky: 'photo', shadows: 1024, dpr: 'screen', split: false },
  { id: 'full-painted', n: 3, label: 'full, painted road', gloss: true, road: 'painted', sky: 'photo', shadows: 1024, dpr: 'screen', split: false },
  { id: 'cut1', n: 4, label: 'cut 1: pixel ratio 1', gloss: true, road: 'photo', sky: 'photo', shadows: 1024, dpr: 1, split: false },
  { id: 'cut2', n: 5, label: 'cut 2: no shadows', gloss: true, road: 'photo', sky: 'photo', shadows: 0, dpr: 1, split: false },
  { id: 'cut3', n: 6, label: 'cut 3: painted road', gloss: true, road: 'painted', sky: 'photo', shadows: 0, dpr: 1, split: false },
  { id: 'split', n: 7, label: 'full look, split in two', gloss: true, road: 'photo', sky: 'photo', shadows: 1024, dpr: 'screen', split: true },
  // K1a: cut 1 for the painted road, the game's look (the painted ladder in check-report.js).
  { id: 'cut1-painted', n: 8, label: 'cut 1, painted road', gloss: true, road: 'painted', sky: 'photo', shadows: 1024, dpr: 1, split: false },
  // The powerhouse look (plan, "The powerhouse look"): top- rows add effects over full-painted on today's three.js.
  // Tone mapping stays Neutral (ACES greyed the toy colours), so this row adds shadows at 2048 only.
  { id: 'top-shadow', n: 9, label: 'top: shadows at 2048', gloss: true, road: 'painted', sky: 'photo', shadows: 2048, dpr: 'screen', split: false },
  // P1b: top-shadow plus selective bloom on the pickups and the boost flames (plan, "P1b in detail").
  { id: 'top-bloom', n: 10, label: 'top: bloom on pickups and flames', gloss: true, road: 'painted', sky: 'photo', shadows: 2048, dpr: 'screen', split: false, bloom: true },
  // P1b: top-bloom plus a moving cloud layer and a sun haze drawn in a shader, a cheap stand-in for volumetric clouds.
  { id: 'top-sky', n: 11, label: 'top: moving clouds and sun haze', gloss: true, road: 'painted', sky: 'photo', shadows: 2048, dpr: 'screen', split: false, bloom: true, clouds: true },
];

// top-sky's cloud layer (plan, "P1b in detail"): one dome inside the photo sky, centred on the camera, drawn by a
// shader: soft cloud puffs drifting with the wind and a haze brightening towards the sun. Toy-like, light, never
// photoreal; every colour it adds stays at or under 1, so it never passes the bloom threshold (the bright pass reads it).
// radius: metres, inside the camera's far plane (2400). wind: cloud-plane units a second. haze: strength at the sun.
export const CLOUDS = { radius: 1800, wind: [0.010, 0.004], scale: 1.6, cover: 0.52, opacity: 0.55, haze: 0.32, hazePower: 6 };

// Selective bloom (plan, "P1b in detail"): the bloom set (pickups, boost flames) is drawn brighter than any lit surface
// in a half-float target, so a threshold above the brightest lit pixel blooms the set and nothing else. On the bloom
// rows the pickups' emissive is their own colour x gain and the flames' colour x gain; elsewhere gain is off (0 in the
// read-back) and the picture is as before. The threshold is set by the bright-pass read with the set hidden (8 places
// round the lap read 0 there), never lowered to make the check pass.
// Keep the colour, soften the glow: the finish gantry's top edge (the one glint, 3.89 at lap
// start) goes matt on the bloom rows (roughness `matt`), the lit scene then peaks at 1.6 over 32 places, so a
// threshold of 1.8 and a gain of 2 keep the gems blue and the flames orange (tests/kart3d.mjs reads both).
export const GLOW = { gain: 2.0, threshold: 1.8, smooth: 0.01, strength: 0.5, radius: 0.35, samples: 4, matt: 0.6 };
// P2a (plan, "P2 in detail", "Where the rows live"): the gpu- rows are drawn by three.js r187's WebGPURenderer on their
// own page, games/kart3d/check-gpu.html, so they live in their own list and ROWS (the kart page's rows, its order and
// its report) does not change. gpu-plain is full-painted's settings drawn by the other renderer: what the switch alone
// costs. Each runs on WebGPU and, on a second load of the page (?webgl=1), on r187's WebGL 2 fallback.
// P2b (plan, "P2 in detail", "P2b"): aa is the edge smoothing the row is drawn with, 'msaa' (the renderer's 4x MSAA)
// or 'traa' (MSAA off, TRAA in r187's RenderPipeline). A renderer's MSAA is fixed when it is made, so the page runs
// the 'msaa' rows on its plain loads and the 'traa' rows on its ?aa=traa loads (look-gpu.js gpuPage).
// gpu-traa (n 13) is gpu-plain with 4x MSAA swapped for TRAA, plus top-bloom's selective bloom (GLOW, the bloom set,
// the matt gantry) built from r187's BloomNode. gpu-sky (n 14) is gpu-traa plus three.js's own physical sky (SkyMesh,
// in place of the photo background) and VolumeNodeMaterial clouds above the track (look-gpu.js); its sky stays 'photo',
// so scene.environment, the light the gloss and the block reflections take, is still the photo sky's.
const FULL_PAINTED = ROWS.find((r) => r.id === 'full-painted');
export const GPU_ROWS = [
  { ...FULL_PAINTED, id: 'gpu-plain', n: 12, label: 'gpu: full-painted on r187', aa: 'msaa' },
  { ...FULL_PAINTED, id: 'gpu-traa', n: 13, label: 'gpu: TRAA + bloom, no MSAA', aa: 'traa', bloom: true },
  { ...FULL_PAINTED, id: 'gpu-sky', n: 14, label: 'gpu: sky + volume clouds', aa: 'traa', bloom: true, skyMesh: true, volume: true },
];
export const byId = (id) => ROWS.find((r) => r.id === id) || GPU_ROWS.find((r) => r.id === id);

// The load steps (plan, "How it is measured"): step N draws the static load N times, as separate meshes, so a row is
// measured with room to spare and not only at the screen's cap. full-painted (the control) and every powerhouse row
// run steps 1, 2 and 3; K0's older rows run step 1 only. The ladders read step 1 only (check-report.js).
export const STEPS = [1, 2, 3];
export const checkOnly = (id) => typeof id === 'string' && (id.startsWith('top-') || id.startsWith('gpu-'));
export const stepsFor = (row) => (row && (row.id === 'full-painted' || checkOnly(row.id)) ? STEPS : [1]);

// The bar a look must reach (P3's, moved here from check-report.js in P4b, which re-exports it): the aim, or 95% of
// the ceiling when the browser cannot reach the aim (the rule in tests/kart-look.mjs). ceiling: frames a second with
// nothing drawn. check-report.js reads it for the check page, auto-look.js for the game's auto pick.
export const AIM = 50;     // frames a second
// The valid ceiling: a load or a pick timed under this many frames a second with nothing drawn is rerun, never read
// (P3's "Valid loads only"; a laptop on battery reads under it). One value for the check, the auto pick and the runner.
export const MIN_CEILING = 50;
export const SHARE = 0.95; // a browser capped under the aim can still pass within this share of its own ceiling
export const needFor = (ceiling) => Math.min(AIM, Math.floor(SHARE * ceiling));

// The game draws one row. P4a (plan, "P4a and P4b in detail"): the four looks a player picks on the start screen,
// cheapest first (the start screen's order, left to right). A press saves the
// row id in the child's profile; ?look=<row id> picks a row for one load. GAME_LOOK (K0's pick by eye) is what a ?test=1
// load draws and what the game falls back to. The split row is the check's; the game draws one view. The gpu- rows stay
// check-only until P5 (they need r187 in the game), so any gpu- id draws GAME_LOOK. K0's older rows still load by
// ?look= (off the start screen). checkOnly above stays as it is: stepsFor reads it.
export const GAME_LOOKS = [
  { id: 'full-painted', name: 'Normal' },
  { id: 'top-shadow', name: 'Sharp' },
  { id: 'top-bloom', name: 'Glow' },
  { id: 'top-sky', name: 'Glow + sky' },
];
export const isGameLook = (id) => GAME_LOOKS.some((g) => g.id === id);
export const GAME_LOOK = 'full-painted';
export const gameLook = (id) => {
  const r = ROWS.find((x) => x.id === id);
  return r && !r.split && (!checkOnly(r.id) || isGameLook(r.id)) ? r : byId(GAME_LOOK);
};

// The guess at the slice's load, drawn on every row (the plan: 600 blocks, the cat and three rivals live, trees, pickups).
export const LOAD = { blocks: 600, drivers: 4, trees: 40, pickups: 30 };

// The three looks screenshotted for the pick by eye: flat control, glossy with the painted road, glossy with the photo road.
export const THEMES = ['flat', 'full-painted', 'full'];

const EPS = 0.05; // a pixel ratio this close to 1 is the same picture as 1

// The rows for this screen. On a screen already at pixel ratio 1, the two cut 1 rows draw the same pictures as the full
// looks, so they are marked `same` (the report says n/a and the ladders skip them).
const CUT1 = ['cut1', 'cut1-painted'];
// list: the page's rows (ROWS on the kart page, GPU_ROWS on check-gpu.html).
export function rowsFor(screenDpr, list = ROWS) {
  return list.map((r) => (CUT1.includes(r.id) && screenDpr <= 1 + EPS ? { ...r, same: true } : { ...r }));
}
