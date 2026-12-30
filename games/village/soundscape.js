// Pebble Isle - where its sounds come from (soundstage 2a, docs/sound/PROJECT-PLAN.md): what the cat walks on (its
// footsteps), which ambience beds each place has and where along the shore a wave breaks. Pure logic over the island
// data (islands/*.js), no DOM, so node --test proves it (tests/village-sound.test.mjs). audio.js plays what this decides.
import { edgeR } from './sim.js';

const RUG_R = 3.0;                                   // the house's round rugs (houseprops.js rug.r, upstairsprops.js rug.r)
const RUGS = { rug: true, coffeeTable: true };       // the upstairs coffee table stands on its rug
const PAVED = { plaza: true, paddock: true };        // Games Isle's plaza, Stable Isle's yard: a gravel crunch
const TILED = { bath: true };                        // upstairs rooms with a tiled floor

// The surface under (x, z): 'grass' | 'sand' | 'stone' | 'wood' | 'inside' (a rug). isl: { data, T, layout }.
export function surfaceAt(isl, x, z) {
  const { data, T, layout } = isl;
  if (data.indoor) {
    if (layout.some((p) => RUGS[p.kind] && Math.hypot(x - p.x, z - p.z) < RUG_R)) return 'inside';
    if ((data.rooms || []).some((r) => TILED[r.id] && x >= r.x0 && x <= r.x1)) return 'stone';
    return 'wood';
  }
  if (layout.some((p) => PAVED[p.kind] && Math.hypot(x - p.x, z - p.z) < p.r)) return 'stone';
  return data.sand || Math.hypot(x, z) > edgeR(Math.atan2(z, x), T) - T.BEACH ? 'sand' : 'grass';
}

const INLAND = { village: 'isle.amb.village' };      // an island's inland bed (default: meadow birds)
const SHORE_POINTS = 12, SHORE_REACH = 12;           // the breeze bed: a place every 30 degrees round the edge, heard this far in

// The music playlist for the island in view (sounds.js bank.music.places; docs/music/PROJECT-PLAN.md). Indoors (the
// house and upstairs) plays the night tracks once the bedtime routine has begun today (housesim.js bedtimeBegun), so
// they carry through the sleep into the morning, when the new day turns them back to the indoor tracks. The sleep
// itself (2.5 s) changes nothing. Outside: the village has its own tracks, every other island the day tracks.
export function musicFor(isl, { bedtime = false } = {}) {
  if (isl.data.indoor) return bedtime ? 'isle.night' : 'isle.indoors';
  return isl.id === 'village' ? 'isle.village' : 'isle.day';
}

// The ambience for the island in view, for sound.ambience: { beds: [{ bed, at?, radius? }], shore: waves break here,
// music: the playlist (musicFor) }. Indoors: the room tone everywhere. Asleep (the night overlay): only the crickets.
export function placesFor(isl, { asleep = false, bedtime = false } = {}) {
  const music = musicFor(isl, { bedtime });
  if (asleep) return { beds: [{ bed: 'isle.amb.night' }], shore: false, music };
  if (isl.data.indoor) return { beds: [{ bed: 'isle.amb.indoor' }], shore: false, music };
  const { T } = isl, beds = [{ bed: INLAND[isl.id] || 'isle.amb.meadow', at: { x: 0, z: 0 }, radius: T.ISLAND_R }];
  for (let i = 0; i < SHORE_POINTS; i++) {
    const a = (i / SHORE_POINTS) * Math.PI * 2, r = edgeR(a, T);
    beds.push({ bed: 'isle.amb.breeze', at: { x: Math.cos(a) * r, z: Math.sin(a) * r }, radius: SHORE_REACH });
  }
  return { beds, shore: true, music };
}

const WAVE_SPREAD = 0.7, WAVE_OUT = 2;               // a wave breaks within this many radians of the cat's bearing, this far out

// Where the next wave breaks: on the water just off the edge, on the cat's side of the island (sound.play `at`).
export function shorePoint(isl, x, z, rnd = Math.random) {
  const a = Math.atan2(z, x) + (rnd() * 2 - 1) * WAVE_SPREAD, r = edgeR(a, isl.T) + WAVE_OUT;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r };
}
