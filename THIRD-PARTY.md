# Third-party files

Cosy Arcade uses five 3D model packs, two photo textures, a map of Perth, five OpenMoji icons, the three.js library, sounds from CC0 packs and a few AI-made ones (see [Sounds](#sounds)) and, in the guide, two fonts. Each keeps its own licence, shipped next to it.

| What | Version | Made by | Licence | Source | Licence file here | Used in |
|---|---|---|---|---|---|---|
| Car Kit | 3.1 | Kenney (kenney.nl) | CC0 1.0 | [opengameart.org/content/car-kit](https://opengameart.org/content/car-kit) | [License.txt](assets/third_party/kenney-car-kit/License.txt) | Block Kart: karts, cones; Kart 3D: karts |
| Racing Kit | 1.2 | Kenney (kenney.nl) | CC0 1.0 | [opengameart.org/content/racing-kit](https://opengameart.org/content/racing-kit) | [License.txt](assets/third_party/kenney-racing-kit/License.txt) | Block Kart: grandstands, flags, barriers, tents |
| KayKit Forest Nature Pack | 1.0 | Kay Lousberg (kaylousberg.com) | CC0 1.0 | [kaylousberg.com](https://www.kaylousberg.com) | [License.txt](assets/third_party/kaykit-forest/License.txt) | Kart 3D: trees, bushes |
| KayKit Platformer Pack | 1.0 | Kay Lousberg (kaylousberg.com) | CC0 1.0 | [kaylousberg.com](https://www.kaylousberg.com) | [License.txt](assets/third_party/kaykit-platformer/License.txt) | Kart 3D: balls, blocks, arches, flags |
| Road007 | 1K JPG, saved smaller | ambientCG (ambientcg.com) | CC0 1.0 | [ambientcg.com/view?id=Road007](https://ambientcg.com/view?id=Road007) | [License.txt](assets/third_party/ambientcg/License.txt) | Kart 3D: a road surface |
| Kloofendal 48d Partly Cloudy (Pure Sky) | 2K JPG | Greg Zaal, Jarod Guest (Poly Haven) | CC0 1.0 | [polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | [LICENSE.txt](assets/third_party/polyhaven/LICENSE.txt) | Kart 3D: the sky |
| OpenStreetMap | December 2026 | OpenStreetMap contributors | ODbL 1.0 | [openstreetmap.org/copyright](https://www.openstreetmap.org/copyright) | [first line of perth-map.js](games/kart3d/perth-map.js) | Kart 3D: the streets, water, parks and buildings of Perth |
| 1 second SRTM DEM-S | 1.0 | Commonwealth of Australia (Geoscience Australia) | CC BY 4.0 | [ga.gov.au](https://www.ga.gov.au) | [first line of perth-map.js](games/kart3d/perth-map.js) | Kart 3D: the ground heights of Perth |
| Nature Kit | 2.1 | Kenney (kenney.nl) | CC0 1.0 | [opengameart.org/content/nature-kit](https://opengameart.org/content/nature-kit) | [License.txt](assets/third_party/kenney-nature-kit/License.txt) | Block Kart, Kart 3D and Pebble Isle: trees, rocks, bushes, flowers |
| OpenMoji | 17.0.0 | OpenMoji (openmoji.org) | CC BY-SA 4.0 | [openmoji.org](https://openmoji.org) | [License.txt](assets/third_party/openmoji/License.txt) | Buttons: grown-ups key, stickers, colours, the "All done" moon, Pebble Isle's hand |
| three.js | r170 | three.js authors | MIT | [threejs.org](https://threejs.org) | [three.LICENSE](vendor/three.LICENSE) | The 3D drawing in Block Kart, Kart 3D, Pebble Isle and the home page |
| Lilita One | 1.002 | Juan Montoreano | SIL OFL 1.1 | [fonts.google.com/specimen/Lilita+One](https://fonts.google.com/specimen/Lilita+One) | [OFL-LilitaOne.txt](guide/fonts/OFL-LilitaOne.txt) | The guide's headings |
| Atkinson Hyperlegible | 1.006 | Braille Institute of America | SIL OFL 1.1 | [fonts.google.com/specimen/Atkinson+Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) | [OFL-AtkinsonHyperlegible.txt](guide/fonts/OFL-AtkinsonHyperlegible.txt) | The guide's body text |

- `vendor/three.module.js` is the three.js library. `vendor/GLTFLoader.js` and `vendor/BufferGeometryUtils.js` come
  from the same three.js release, with their `three` imports pointed at `vendor/three.module.js`. So do the files in
  `vendor/postprocessing/` and `vendor/shaders/`, which draw the glow in Kart 3D.
- `games/kart3d/perth-map.js` is a database made from OpenStreetMap data, © OpenStreetMap contributors, and is available
  under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Its ground heights are © Commonwealth
  of Australia (Geoscience Australia), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), changed: smoothed, and
  lowered under the towers. The MIT licence does not cover that file.
- The KayKit, ambientCG and Poly Haven files are CC0 too: no credit is required, and they are credited here anyway.
- The Kenney packs are CC0: free to use for any purpose, with no credit required. Cosy Arcade credits Kenney here
  anyway.
- The OpenMoji icons are the released files, unchanged (`1F511` key, `1F4D2` notebook, `1F3A8` palette, `1F319`
  moon, `1F590` hand), drawn larger on the page. They stay under CC BY-SA 4.0; that licence covers only those five
  files, not the rest of Cosy Arcade.
- The two fonts are Latin subsets of the released fonts, stored in `guide/fonts/` so the guide makes no outside
  requests.
- Everything else in this folder is Cosy Arcade's own work, under the [MIT licence](LICENSE).

## Sounds

Every recorded sound file is CC0 1.0, from Kenney's audio packs, OpenGameArt or Freesound. Five sound effects and two
music tracks in Sky Hop are AI-made, with Stable Audio 3, under the Stability AI Community License. Only the files the games play are
shipped, each with its pack's licence file. Most are copied unchanged; the `.m4a` files (for Safari), and any `.ogg`
made from a WAV or FLAC recording, were converted from those originals with their tags removed. CC0 asks for no
credit; Cosy Arcade credits each pack here anyway.

<!-- sound packs: written by scripts/sound-ship.mjs -->
| Pack | Made by | Licence | Source | Licence file here | Used in |
|---|---|---|---|---|---|
| Soft bounces, thuds and a kookaburra laugh | Stable Audio 3 (AI-made) | Stability AI Community License | [fal.ai/models/fal-ai/stable-audio-3/small/sfx/text-to-audio](https://fal.ai/models/fal-ai/stable-audio-3/small/sfx/text-to-audio) | [License.txt](assets/third_party/ai-sounds/License.txt) | Sky Hop, the home page |
| A black swan honk | TheKingOfGeeks360 | CC0 1.0 | [freesound.org/people/TheKingOfGeeks360/sounds/861149/](https://freesound.org/people/TheKingOfGeeks360/sounds/861149/) | [License.txt](assets/third_party/freesound-cc0/black-swan/License.txt) | Sky Hop |
| An Australian magpie in Kings Park, Perth | dbache | CC0 1.0 | [freesound.org/people/dbache/sounds/353060/](https://freesound.org/people/dbache/sounds/353060/) | [License.txt](assets/third_party/freesound-cc0/magpie/License.txt) | Sky Hop |
| Casino Audio (1.1) | Kenney (kenney.nl) | CC0 1.0 | [kenney.nl/assets/casino-audio](https://kenney.nl/assets/casino-audio) | [License.txt](assets/third_party/kenney-casino-audio/License.txt) | Block Kart, Chess, Pebble Isle, Sky Hop |
| Digital Audio | Kenney (kenney.nl) | CC0 1.0 | [kenney.nl/assets/digital-audio](https://kenney.nl/assets/digital-audio) | [License.txt](assets/third_party/kenney-digital-audio/License.txt) | Block Kart, Chess |
| Impact Sounds (1.0) | Kenney (kenney.nl) | CC0 1.0 | [kenney.nl/assets/impact-sounds](https://kenney.nl/assets/impact-sounds) | [License.txt](assets/third_party/kenney-impact-sounds/License.txt) | Block Kart, Chess, Pebble Isle, Sky Hop, the home page |
| Interface Sounds (1.0) | Kenney (kenney.nl) | CC0 1.0 | [kenney.nl/assets/interface-sounds](https://kenney.nl/assets/interface-sounds) | [License.txt](assets/third_party/kenney-interface-sounds/License.txt) | Block Kart, Chess, Pebble Isle, Sky Hop |
| Music Jingles | Kenney (kenney.nl) | CC0 1.0 | [kenney.nl/assets/music-jingles](https://kenney.nl/assets/music-jingles) | [License.txt](assets/third_party/kenney-music-jingles/License.txt) | Block Kart |
| RPG Audio | Kenney (kenney.nl) | CC0 1.0 | [kenney.nl/assets/rpg-audio](https://kenney.nl/assets/rpg-audio) | [License.txt](assets/third_party/kenney-rpg-audio/License.txt) | Block Kart, Pebble Isle, Sky Hop |
| UI SFX Set | Kenney (kenney.nl) | CC0 1.0 | [kenney.nl/assets/ui-audio](https://kenney.nl/assets/ui-audio) | [License.txt](assets/third_party/kenney-ui-audio/License.txt) | Chess, Sky Hop, the home page |
| Sky Hop: Outback | Stable Audio 3 (AI-made) | Stability AI Community License | [fal.ai/models/fal-ai/stable-audio-3/medium/text-to-audio](https://fal.ai/models/fal-ai/stable-audio-3/medium/text-to-audio) | [License.txt](assets/third_party/music-ai/sky-outback/License.txt) | Sky Hop |
| Sky Hop: Perth | Stable Audio 3 (AI-made) | Stability AI Community License | [fal.ai/models/fal-ai/stable-audio-3/medium/text-to-audio](https://fal.ai/models/fal-ai/stable-audio-3/medium/text-to-audio) | [License.txt](assets/third_party/music-ai/sky-perth/License.txt) | Sky Hop |
| Bluebonnet (looped) | Kistol | CC0 1.0 | [opengameart.org/content/bluebonnet](https://opengameart.org/content/bluebonnet) | [License.txt](assets/third_party/music-cc0/bluebonnet/License.txt) | Pebble Isle |
| Calm Piano 1 (Vaporware) | cynicmusic | CC0 1.0 | [opengameart.org/content/calm-piano-1-vaporware](https://opengameart.org/content/calm-piano-1-vaporware) | [License.txt](assets/third_party/music-cc0/calm-piano-1/License.txt) | Pebble Isle |
| Calming Piano Loop 60bpm | Seth_Makes_Sounds | CC0 1.0 | [freesound.org/people/Seth_Makes_Sounds/sounds/679738/](https://freesound.org/people/Seth_Makes_Sounds/sounds/679738/) | [License.txt](assets/third_party/music-cc0/calming-piano-loop/License.txt) | Pebble Isle |
| First Light Particles | Yoiyami | CC0 1.0 | [opengameart.org/content/first-light-particles-%E2%80%93-cc0-atmospheric-pianoambient-track](https://opengameart.org/content/first-light-particles-%E2%80%93-cc0-atmospheric-pianoambient-track) | [License.txt](assets/third_party/music-cc0/first-light/License.txt) | Pebble Isle |
| Forget Me Not (looped) | Kistol | CC0 1.0 | [opengameart.org/content/forget-me-not](https://opengameart.org/content/forget-me-not) | [License.txt](assets/third_party/music-cc0/forget-me-not/License.txt) | Pebble Isle |
| Happy Lullaby (song17) | cynicmusic | CC0 1.0 | [opengameart.org/content/happy-lullaby-song17](https://opengameart.org/content/happy-lullaby-song17) | [License.txt](assets/third_party/music-cc0/happy-lullaby/License.txt) | Sky Hop |
| Joyful Jungle | MintoDog | CC0 1.0 | [opengameart.org/content/joyful-jungle](https://opengameart.org/content/joyful-jungle) | [License.txt](assets/third_party/music-cc0/joyful-jungle/License.txt) | Block Kart, Kart 3D |
| Meadow Thoughts | Écrivain | CC0 1.0 | [opengameart.org/content/meadow-thoughts](https://opengameart.org/content/meadow-thoughts) | [License.txt](assets/third_party/music-cc0/meadow-thoughts/License.txt) | Pebble Isle |
| Mio's Dream | code_box | CC0 1.0 | [freesound.org/people/code_box/sounds/554441/](https://freesound.org/people/code_box/sounds/554441/) | [License.txt](assets/third_party/music-cc0/mios-dream/License.txt) | Pebble Isle |
| Children's Game Music 1: Picnic | heartade | CC0 1.0 | [opengameart.org/content/childrens-game-music-1-picnic](https://opengameart.org/content/childrens-game-music-1-picnic) | [License.txt](assets/third_party/music-cc0/picnic/License.txt) | Pebble Isle |
| A Place I Call Home | Tsorthan Grove | CC0 1.0 | [opengameart.org/content/a-place-i-call-home](https://opengameart.org/content/a-place-i-call-home) | [License.txt](assets/third_party/music-cc0/place-i-call-home/License.txt) | the home page |
| Pure Raceway | MintoDog | CC0 1.0 | [opengameart.org/content/pure-raceway](https://opengameart.org/content/pure-raceway) | [License.txt](assets/third_party/music-cc0/pure-raceway/License.txt) | Block Kart, Kart 3D |
| A Small Fire Will Do (calming loop) | Trex0n | CC0 1.0 | [opengameart.org/content/a-small-fire-will-do-calming-loop](https://opengameart.org/content/a-small-fire-will-do-calming-loop) | [License.txt](assets/third_party/music-cc0/small-fire/License.txt) | Pebble Isle |
| Sunny City | MintoDog | CC0 1.0 | [opengameart.org/content/sunny-city](https://opengameart.org/content/sunny-city) | [License.txt](assets/third_party/music-cc0/sunny-city/License.txt) | Block Kart, Kart 3D |
| Sunset Plains | Yoiyami | CC0 1.0 | [opengameart.org/content/sunset-plains](https://opengameart.org/content/sunset-plains) | [License.txt](assets/third_party/music-cc0/sunset-plains/License.txt) | Pebble Isle |
| Town Theme RPG | cynicmusic | CC0 1.0 | [opengameart.org/content/town-theme-rpg](https://opengameart.org/content/town-theme-rpg) | [License.txt](assets/third_party/music-cc0/town-theme/License.txt) | Pebble Isle |
| 10 Book Page Flips | StarNinjas | CC0 1.0 | [opengameart.org/content/10-book-page-flips](https://opengameart.org/content/10-book-page-flips) | [License.txt](assets/third_party/oga-cc0-sounds/10-book-page-flips/License.txt) | the home page |
| 100 CC0 SFX | rubberduck | CC0 1.0 | [opengameart.org/content/100-cc0-sfx](https://opengameart.org/content/100-cc0-sfx) | [License.txt](assets/third_party/oga-cc0-sounds/100-cc0-sfx/License.txt) | Block Kart, Chess, Pebble Isle, Sky Hop, the home page |
| 100 CC0 SFX #2 | rubberduck | CC0 1.0 | [opengameart.org/content/100-cc0-sfx-2](https://opengameart.org/content/100-cc0-sfx-2) | [License.txt](assets/third_party/oga-cc0-sounds/100-cc0-sfx-2/License.txt) | Block Kart, Chess, Pebble Isle, Sky Hop |
| 12 Coin Sound Effects | StarNinjas | CC0 1.0 | [opengameart.org/content/12-coin-sound-effects](https://opengameart.org/content/12-coin-sound-effects) | [License.txt](assets/third_party/oga-cc0-sounds/12-coin-sound-effects/License.txt) | Block Kart, Sky Hop, the home page |
| 20 Rustles of dry leaves | qubodup | CC0 1.0 | [opengameart.org/content/20-rustles-dry-leaves](https://opengameart.org/content/20-rustles-dry-leaves) | [License.txt](assets/third_party/oga-cc0-sounds/20-rustles-dry-leaves/License.txt) | Pebble Isle, Sky Hop |
| 3 Pop Sounds | wubitog | CC0 1.0 | [opengameart.org/content/3-pop-sounds](https://opengameart.org/content/3-pop-sounds) | [License.txt](assets/third_party/oga-cc0-sounds/3-pop-sounds/License.txt) | Sky Hop |
| 30 CC0 SFX loops | rubberduck | CC0 1.0 | [opengameart.org/content/30-cc0-sfx-loops](https://opengameart.org/content/30-cc0-sfx-loops) | [License.txt](assets/third_party/oga-cc0-sounds/30-cc0-sfx-loops/License.txt) | Pebble Isle |
| 40 CC0 water / splash / slime SFX | rubberduck | CC0 1.0 | [opengameart.org/content/40-cc0-water-splash-slime-sfx](https://opengameart.org/content/40-cc0-water-splash-slime-sfx) | [License.txt](assets/third_party/oga-cc0-sounds/40-cc0-water-splash-slime-sfx/License.txt) | Block Kart, Pebble Isle, Sky Hop, the home page |
| 6 Short water splashes | ezwa | CC0 1.0 | [opengameart.org/content/6-short-water-splashes](https://opengameart.org/content/6-short-water-splashes) | [License.txt](assets/third_party/oga-cc0-sounds/6-short-water-splashes/License.txt) | Block Kart |
| 7 Eating Crunches | StarNinjas | CC0 1.0 | [opengameart.org/content/7-eating-crunches](https://opengameart.org/content/7-eating-crunches) | [License.txt](assets/third_party/oga-cc0-sounds/7-eating-crunches/License.txt) | Pebble Isle |
| 80 CC0 RPG SFX | rubberduck | CC0 1.0 | [opengameart.org/content/80-cc0-rpg-sfx](https://opengameart.org/content/80-cc0-rpg-sfx) | [License.txt](assets/third_party/oga-cc0-sounds/80-cc0-rpg-sfx/License.txt) | Block Kart, Chess, Pebble Isle, Sky Hop, the home page |
| 87 Clickety Clips | OwlishMedia | CC0 1.0 | [opengameart.org/content/87-clickety-clips](https://opengameart.org/content/87-clickety-clips) | [License.txt](assets/third_party/oga-cc0-sounds/87-clickety-clips/License.txt) | Sky Hop, the home page |
| A Slide Pop Sound | EZduzziteh | CC0 1.0 | [opengameart.org/content/a-slide-pop-sound](https://opengameart.org/content/a-slide-pop-sound) | [License.txt](assets/third_party/oga-cc0-sounds/a-slide-pop-sound/License.txt) | Chess, Pebble Isle |
| AMB Outside 1 | Kresiek The Furry | CC0 1.0 | [opengameart.org/content/amb-outside-1](https://opengameart.org/content/amb-outside-1) | [License.txt](assets/third_party/oga-cc0-sounds/amb-outside-1/License.txt) | Pebble Isle |
| Ambient Bird Sounds | isaiah658 | CC0 1.0 | [opengameart.org/content/ambient-bird-sounds](https://opengameart.org/content/ambient-bird-sounds) | [License.txt](assets/third_party/oga-cc0-sounds/ambient-bird-sounds/License.txt) | Pebble Isle |
| Beach Ocean Waves | jasinski | CC0 1.0 | [opengameart.org/content/beach-ocean-waves](https://opengameart.org/content/beach-ocean-waves) | [License.txt](assets/third_party/oga-cc0-sounds/beach-ocean-waves/License.txt) | Pebble Isle |
| Bell dings/chimes | PWL | CC0 1.0 | [opengameart.org/content/bell-dingschimes](https://opengameart.org/content/bell-dingschimes) | [License.txt](assets/third_party/oga-cc0-sounds/bell-dingschimes/License.txt) | Chess, Sky Hop, the home page |
| Bubble Sound Effects | BMacZero | CC0 1.0 | [opengameart.org/content/bubble-sound-effects](https://opengameart.org/content/bubble-sound-effects) | [License.txt](assets/third_party/oga-cc0-sounds/bubble-sound-effects/License.txt) | Block Kart, Pebble Isle |
| bubbles 'pop' | farfadet46 | CC0 1.0 | [opengameart.org/content/bubbles-pop](https://opengameart.org/content/bubbles-pop) | [License.txt](assets/third_party/oga-cc0-sounds/bubbles-pop/License.txt) | Pebble Isle |
| Children's Xylophone | AntumDeluge | CC0 1.0 | [opengameart.org/content/childrens-xylophone](https://opengameart.org/content/childrens-xylophone) | [License.txt](assets/third_party/oga-cc0-sounds/childrens-xylophone/License.txt) | Chess, the home page |
| Correct Bell | Fupi | CC0 1.0 | [opengameart.org/content/correct-bell](https://opengameart.org/content/correct-bell) | [License.txt](assets/third_party/oga-cc0-sounds/correct-bell/License.txt) | Chess, Sky Hop, the home page |
| Crickets Ambient Noise - loopable | Wolfgang_ | CC0 1.0 | [opengameart.org/content/crickets-ambient-noise-loopable](https://opengameart.org/content/crickets-ambient-noise-loopable) | [License.txt](assets/third_party/oga-cc0-sounds/crickets-ambient-noise-loopable/License.txt) | Pebble Isle |
| Fantozzi's Footsteps (Grass/Sand & Stone) | Fantozzi | CC0 1.0 | [opengameart.org/content/fantozzis-footsteps-grasssand-stone](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone) | [License.txt](assets/third_party/oga-cc0-sounds/fantozzis-footsteps-grasssand-stone/License.txt) | Pebble Isle |
| Gem collect SFX | Bobjt | CC0 1.0 | [opengameart.org/content/gem-collect-sfx](https://opengameart.org/content/gem-collect-sfx) | [License.txt](assets/third_party/oga-cc0-sounds/gem-collect-sfx/License.txt) | Block Kart, Chess, Sky Hop |
| Horse Trotting | EZduzziteh | CC0 1.0 | [opengameart.org/content/horse-trotting](https://opengameart.org/content/horse-trotting) | [License.txt](assets/third_party/oga-cc0-sounds/horse-trotting/License.txt) | Pebble Isle |
| Kalimba Two-Notes | railkill | CC0 1.0 | [opengameart.org/content/kalimba-two-notes](https://opengameart.org/content/kalimba-two-notes) | [License.txt](assets/third_party/oga-cc0-sounds/kalimba-two-notes/License.txt) | Chess |
| Ping pong sounds | Aj_ | CC0 1.0 | [opengameart.org/content/ping-pong-sounds](https://opengameart.org/content/ping-pong-sounds) | [License.txt](assets/third_party/oga-cc0-sounds/ping-pong-sounds/License.txt) | Block Kart |
| Pop effect sounds | trezegames | CC0 1.0 | [opengameart.org/content/pop-effect-sounds](https://opengameart.org/content/pop-effect-sounds) | [License.txt](assets/third_party/oga-cc0-sounds/pop-effect-sounds/License.txt) | Sky Hop |
| Short wind sound | remaxim | CC0 1.0 | [opengameart.org/content/short-wind-sound](https://opengameart.org/content/short-wind-sound) | [License.txt](assets/third_party/oga-cc0-sounds/short-wind-sound/License.txt) | Sky Hop |
| Solo Seagull Sound Effects | Rango Mango | CC0 1.0 | [opengameart.org/content/solo-seagull-sound-effects](https://opengameart.org/content/solo-seagull-sound-effects) | [License.txt](assets/third_party/oga-cc0-sounds/solo-seagull-sound-effects/License.txt) | Pebble Isle, Sky Hop |
| Swishes Sound Pack | artisticdude | CC0 1.0 | [opengameart.org/content/swishes-sound-pack](https://opengameart.org/content/swishes-sound-pack) | [License.txt](assets/third_party/oga-cc0-sounds/swishes-sound-pack/License.txt) | Chess, Sky Hop |
| Water Waves | transitking | CC0 1.0 | [opengameart.org/content/water-waves](https://opengameart.org/content/water-waves) | [License.txt](assets/third_party/oga-cc0-sounds/water-waves/License.txt) | Pebble Isle |
| Wind | IgnasD | CC0 1.0 | [opengameart.org/content/wind](https://opengameart.org/content/wind) | [License.txt](assets/third_party/oga-cc0-sounds/wind/License.txt) | Pebble Isle, Sky Hop |
<!-- end sound packs -->

- Beach Ocean Waves and Water Waves are OpenGameArt posts of Freesound recordings:
  [freesound.org/s/18363](https://freesound.org/s/18363/) (jasinski) and
  [freesound.org/s/11505](https://freesound.org/s/11505/) (transitking). Both Freesound pages list Creative
  Commons 0 (checked 2026-12-07).
