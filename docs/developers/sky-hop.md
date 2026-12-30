# Sky Hop: how it is built

Sky Hop is a side-on platformer drawn entirely with the canvas 2D API: no three.js, no sprite sheets and no image
files. Every cat, critter, tile and map picture is a canvas path. The DOM holds only the menus, the name sign, the
end card and the touch buttons. The entry page is `games/platformer/index.html`; the game is plain ES modules under
`games/platformer/`, with the cats and critters drawn by the shared cast in `shared/`.

For settings values, controls and the storyboard, see [the Sky Hop reference doc](../games/sky-hop.md).
Back to [the developer docs](README.md).

## Contents

- [How it is built](#how-it-is-built)
- [Levels](#levels)
- [Characters](#characters)
- [Features](#features)

## How it is built

### Files

| File | Role |
|---|---|
| `index.html`, `style.css` | The page shell: the cat picker, map overlay, name sign, end card, banner and touch buttons |
| `game.js` | Everything with state: save, input, `parseLevel`, `step`, drawing, the map, the HUD and the main loop |
| `levels.js` | `SEG` (the segment tile strings), `LEVELS` (17), `CAVES` (1), `THEMES` and the `build()` assembler |
| `hero.js` | `HEROES`, `TUNING` (every gameplay number), the jump rules, and the drawing of the cats in play, the suits, the helmet, the buddy and the collectibles |
| `buddy.js` | The buddy's follow logic (pure functions) |
| `boss.js` | Boss tuning (`BOSS`), the three boss behaviours and their drawing |
| `map.js`, `map-art.js` | The map: islands, dots, signs, badges, lives rules; the small picture on each dot |
| `wood.js`, `wood-pick.js`, `wood-map.js`, `wood-parts.js` | The cat picker and the map drawn in 3D as painted wood: the entry point, each screen, and the parts they share (trees, stars, padlock, signs) |
| `reward.js` | Stars, trophies and an old-save migration |
| `speed.js` | Slow and Fast |
| `audio.js`, `sounds.js` | The sound facade (`sfx.<name>()`) and the cue bank |
| `log.js`, `crumble.js`, `rope.js`, `zoom.js` | Swinging log, crumbly ledges, rope swing (also the cave roots), zoom pad |
| `roo.js`, `opal.js`, `boomerang.js` | Kangaroo coin and suit, opal, boomerang |
| `kooka.js`, `magpie.js` | Kookaburra; magpie and helmet (the seagull reuses it) |
| `swim.js`, `glow.js` | Water, swimming and the breath clock; glow-worms |
| `park.js`, `cave.js`, `cave-draw.js` | Kings Park pieces; the cave rooms, stumps, dark circle and roots |
| `rottnest.js` | Ferry, quokka, salt-lake float |
| `cottesloe.js`, `sculpture.js`, `sculpture-draw.js` | Rings, sharks, dolphin coin and suit; the sculpture shapes |
| `terraces.js`, `terraces-draw.js` | Ladders, drains, sunbathers, baskets, gulls, chips, beach balls, umbrellas |
| `pirate.js`, `pirate-draw.js` | Slide, ship, masts, ninja frame, mermaid |
| `fremantle.js` | The crane container |

Shared modules: `shared/cats.js` and `shared/cast/` (the characters), `shared/world.js` (`mountWorld`: the top bar,
pause, play clock and `levelDone`), `shared/input.js` (gamepad), `shared/profiles.js`, `shared/settings.js`,
`shared/mute.js`, `shared/voice.js`, `shared/sound/` and `shared/stickers.js`.

### The loop

`game.mode` is one of `start`, `map`, `intro`, `play`, `celebrate`, `out` and `card`; `setMode` shows and hides the
DOM screens to match. A child already picked on the home page skips `start` and lands on the map.

In `play`, `frame()` runs a fixed step of 1/60 s up to 6 times per animation frame. Each step advances game time by
`simDt(STEP, save.speed)`, so Slow scales the whole simulation: the cat, the critters and every moving piece. `intro` shows the name sign while
the camera pans out to the goal (the flag, or the boss) and returns; any press ends it. `celebrate` plays confetti after the flag,
then `finishLevel()` saves and shows the end card.

### How a level loads

`startLevel(i)` calls `parseLevel(LEVELS[i])`. A level is 14 rows of characters; `parseLevel` walks every
character and builds a `Uint8Array` tile grid (solid, one-way cloud or crumbly), a list for each kind of thing
(gumnuts, critters, springs, checkpoints, ropes, logs and so on), and derived maps for water, ladders, drains,
ship parts and stumps. A level with a `cave` parses its `CAVES` room too, and the room's gumnuts and gold join the
level's totals. The tile legend is the header comment of `levels.js`.

### The test hook

`window.__skyhop` exists only with `?test=1`. It exposes `game`, `LEVELS`, `CAVES`, `TUNING`, `NODES`, `save`,
`startLevel`, `step`, `setMode` and the map helpers, so a test can start any level, place the cat and step the
simulation by hand. `?test=1&unlock` opens every level for that visit and saves nothing. The browser bot
(`tests/platformer.mjs`) and the unit tests (`tests/skyhop-*.test.mjs`) drive the game this way; the screenshots on
this page are made the same way by `release/capture-docs.mjs`.

## Levels

A level is a row of **segments**. `SEG` in `levels.js` maps a segment name to 9 rows of 24 characters each, and
`build(name, island, segmentKeys, extra)` joins them side by side and adds 5 empty rows on top. The ground is always
on the same segment row, so any segment joins any other. `extra` places the 3 gold coins, the 1-up and any extra
tiles (`toys`) by segment, row and column; `put()` throws if the spot is taken.

The segments show the design pattern: each new piece appears first on its own, in its own checkpoint section, and
later levels mix pieces already met. Each level has a fixed difficulty, `diff` 1 to 5, which scales critter, bee,
platform, log, rope, magpie and crumble speeds through the `TUNING.diff*` arrays. Long levels have a checkpoint every
4 to 6 segments, so a fall never costs much replay. Settings values are in the reference doc's
[gameplay settings](../games/sky-hop.md#gameplay-settings).

### 1. Red Dirt Run

![Red Dirt Run: gumnuts over the ground, the buddy just behind](../games/img/sky-hop/outback.jpg)

Outback, diff 1, 11 segments. The ground game: a cane toad (`flatBlob`), 3-tile pits (`gap3`) and hills, then after
the checkpoint the first kangaroo coin (`rooHop`, then a cloud 5 tiles up that only a kangaroo jump reaches) and a
spring flower (`spring`). Gumnut arcs trace the jump over each pit and critter; a staircase of gumnuts shows a climb.

### 2. Gum Tree Gully

![Gum Tree Gully: the roo trampoline below a cliff too high for a plain jump](../games/img/sky-hop/gum-tree-gully.jpg)

Outback, diff 2, 13 segments. Opens with the kookaburra (`kooka`, run by `kooka.js`), then drifting bees (`bees`).
After the checkpoint come rolling pinecones (`pine`) and the first roo trampoline (`rooCliff`: a 3-tile pad below a
6-tile cliff; the bounce is `trampV`, and the kangaroo on the pad gives the cat a heart). Stepping clouds (`stones`) and toads on a
block hill (`blobsHill`) close the level.

### 3. Spinifex Hills

![Spinifex Hills: the billabong between its raised banks, gumnuts along the bottom](../games/img/sky-hop/spinifex-hills.jpg)

Outback, diff 2, 12 segments. Introduces the swinging log (`swingLog`, `log.js`: two equal ropes, high at both
ends), the moving platform (`movingH`) and the billabong (`billabong`: a 12-tile pool 4 deep between raised banks).
Water is `swim.js`: hold jump to swim up, leap out at the surface, and a breath clock that costs a heart when it
runs out. The trampoline from level 2 returns after the new pieces.

### 4. Dusty Track

![Dusty Track: both cats in bike helmets before the crumbly bridge](../games/img/sky-hop/helmet.jpg)

Outback, diff 3, 14 segments, 2 checkpoints. Three firsts, each in its own checkpoint section: magpies on posts
with a bike helmet between them (`magpies`), a crumbly bridge over a pit too wide to jump (`crumbleBridge`,
`crumble.js`; a running cat always makes it across) and the rope swing (`ropePit`, `rope.js`). `movingV` is the first
lift.

### 5. Big Emu

![Big Emu, the first boss](../games/img/sky-hop/emu.jpg)

The Outback boss, 5 segments. A flat arena (`arena`, `arenaEmu`) with no pits; the boss spawns from an `E` tile and
`boss.js` runs it. Boss levels have no goal tile: the flag drops after the third stomp. The gold sits on two clouds
near the last checkpoint (`BOSS_LOFT`, shared by all three boss levels).

### 6. Cloud Hop

![Cloud Hop on Sky Island: cloud steps above, a checkpoint flag ahead](../games/img/sky-hop/sky.jpg)

Sky Island, diff 2, 10 segments. Introduces the opal (`opalDash`, `opal.js`: a pit to fall into and be thrown out
of while it shines), cloud steps over a 9-tile pit (`cloudSteps`) and, after the checkpoint, the zoom pad
(`zoomGap`, `zoom.js`) before a pit too wide for a plain running jump.

### 7. Windy Heights

![Windy Heights: the boomerang picked up, a bee drifting at the height of its arc](../games/img/sky-hop/windy-heights.jpg)

Sky Island, diff 3, 10 segments. Introduces the boomerang (`boomBees`, `boomerang.js`): the pickup, then two bees
drifting at the height of its arc with gumnuts between them for it to grab. No other power-up is placed in the
level, so the boomerang is learned on its own. `gap5` is the first 5-tile pit.

### 8. Glow-Worm Night

![Glow-Worm Night: a light around the cats in the dark](../games/img/sky-hop/night.jpg)

Sky Island, diff 4, theme `skyNight`. The night level: glow-worm colonies (`glowSteps`, `glow.js`) under three
small clouds over a 16-tile dark pit, each lighting as the cat comes near. `drawNight` darkens the scene but never
covers the cat, gumnuts or critters. First use of `pineGap` and `beeGap` (a pinecone beyond a pit, a bee over one).

### 9. Top of the Sky

![Top of the Sky: a magpie on its post, pieces met before, mixed](../games/img/sky-hop/top-of-the-sky.jpg)

Sky Island, diff 5, 13 segments. The mix level: magpies, bees, pinecones, the rope swing and the log, combined.
Nothing new except a kangaroo coin behind the start (go left) that leads to a cloud over the pinecones holding a
gold coin. Diff 5 gives the fastest critters and platforms on the island.

### 10. Big Goanna

![Big Goanna on Sky Island](../games/img/sky-hop/goanna.jpg)

The Sky Island boss: the same arena shape as Big Emu (`arenaGoanna`) and the same `BOSS_LOFT` gold.

### 11. Kings Park

![Kings Park: the city behind, the steps and the walkway ahead](../games/img/sky-hop/kings-park.jpg)

Perth, diff 3, 19 segments, 4 checkpoints, with a cave. Four new pieces, one per checkpoint section, run by
`park.js`: a giant boab whose hollow hides the 1-up and opens as the cat comes near (`boab`), a treetop walkway of
one-way deck tiles over a 16-tile gully (`walkway`), a DNA tower of treads zigzagging up to a lookout with the gold
(`dnaTower`), and creek stepping stones where a slip is a swim (`creekStones`). After the last checkpoint a hollow
stump leads down to the Root Cave (`stumpIn`) and a second stump brings the cat back up (`stumpOut`). Only two gold
coins are on the surface; the third is in the cave.

### Root Cave

![The Root Cave under Kings Park: the door ledge and a glowing root](../games/img/sky-hop/root-cave.jpg)

`CAVES.parkRoots`, a 60 by 14 tile room with the dark `rootCave` theme. Standing on the hollow stump and pressing
down closes a dark circle (`game.iris`), swaps in the room and opens again. The cat drops in through a door in the
roof; a fall puts it back there. The roots are ropes with a `kind`: glowing roots swing, grey roots snap a moment
after the grab and grow back after a fall, and the reeling root pulls the cat up and out to the exit stump.
`cave.js` pairs each way down with its way out; `cave-draw.js` draws the room, roots, stumps and the dark circle.

### 12. Rottnest Island

![Rottnest Island: the pink salt lake](../games/img/sky-hop/rottnest.jpg)

Perth, diff 4, theme `rottnest`, 16 segments, 3 checkpoints. Three new pieces, run by `rottnest.js`: hopping
quokkas that stand for a selfie and hand over the gumnut they hold (`quokkas`), a ferry that waits at each jetty and holds the cat on
deck while it sails (`ferry`), and a salt lake where the cat floats and a jump press jumps out (`saltLake`). The
rest mixes the ferry with magpies, the kookaburra and combined pits.

### 13. Cottesloe Beach

![Cottesloe Beach: swim rings bobbing on the sea](../games/img/sky-hop/cottesloe.jpg)

Perth, diff 4, theme `cottesloe`, 16 segments, 4 checkpoints. Played on the water (`cottesloe.js`): swim rings with
short hops (`rings`), rings over a shark cruising along the net (`sharkNet`), and a dolphin coin before wider hops
(`dolphinSea`). Two segments of sculptures (`sculpture.js`, `sculpture-draw.js`) are drawn as whole shapes: stacked
cubes, a half-buried ring, a mirror wave and a big crab. The last section mixes drifting rings and a leaping shark.

### 14. Cottesloe Terraces

![Cottesloe Terraces: limestone steps above the beach](../games/img/sky-hop/terraces.jpg)

Perth, diff 4, theme `terraces`, 17 segments, 7 checkpoints: the land twin of the beach. Seven new pieces, one per
section (`terraces.js`, `terraces-draw.js`): ladders and stone steps, a drain to drop into and pop out of, towel
sunbathers, picnic baskets, seagulls on light poles with chips to throw, beach balls rolling down the tiers, and an
umbrella trampoline over a wall. `terraceMix` combines them. Only the gull's swoop costs a heart.

### 15. Pirate Ship

![Pirate Ship: the playground ship, its deck, cabin and yellow slide](../games/img/sky-hop/pirate-ship.jpg)

Perth, diff 4, theme `playground`, 10 segments, 3 checkpoints. Terrain built by `pirate.js` and drawn by
`pirate-draw.js`: timber stumps with a plank, a ninja frame, the ship in two segments (stern with a rope-net ladder,
masts and yardarms; bow with the cabin and the slide). Walking into the top of the slide rides the cat down its
tube and out at the foot. The mermaid waits in the last section with seaweed flowers round her.

### 16. Fremantle

![Fremantle: cranes, containers and boats in the harbour](../games/img/sky-hop/fremantle.jpg)

Perth, diff 5, theme `fremantle`, 9 segments, 3 checkpoints. Introduces the crane (`craneQuay`, `fremantle.js`): a
container at the quay's edge carries the cat across the harbour, then swings back empty. Stacked shipping
containers are terrain. The last section puts one bag of chips between two gulls, too far apart for one throw to
lure both. A knock on a crane only flinches the cat; it never throws it into the water.

### 17. Black Swan

![The black swan flaps a gust at the cats](../games/img/sky-hop/swan.jpg)

The Perth boss. The arena floor is river shallows (looks only: the cat wades). A hint arrow shows over the swan
while it is tired, the only time a stomp counts.

## Characters

![The cast sheet: both cats, the shared critters, and the seagull, mermaid and sunbather drawn only in Sky Hop](../games/img/sky-hop/cast.jpg)

The cats and most critters come from the shared cast: one spec per character (`id`, `name`, `size`, `palette` and
flags such as `stompable`, `friendly` and `avoidOnly`) and a `draw2D(ctx, thing)` that draws it at the thing's
position. Sky Hop uses only `draw2D`; the 3D builders in the same files serve the other games. The behaviour lives
in Sky Hop's own modules. A few characters exist only in this game and are drawn in `games/platformer/`.

### Batman (`batman`)

Drawn by `drawCat2D` in `shared/cats.js`: canvas paths, feet at the origin, facing right, scaled by the cat's
`size` and by 1.25 in play. A black and white cat with a thin white-tipped tail and white socks. His ability is a
double jump (`HEROES.batman.maxJumps` 2, the second jump from `airJump`).

### Roxy (`roxy`)

The same `drawCat2D`, larger, as a grey tabby with a thick ringed tail and a tabby "M" on the forehead. Her ability
is a float: while jump is held her fall eases toward a slow glide speed (`HEROES.roxy.glide`, in `airControl`). On
Slow the glide is rescaled so it reaches as far.

### The buddy

Whichever cat the child did not pick runs along as the buddy (`buddy.js`; drawn by `drawBuddy` in `hero.js` at a
smaller scale). It replays the hero's pose from a moment ago, rides the same moving piece the hero rode, and settles
a little behind on the same floor. After a few seconds of standing still it runs ahead and shows an arrow. It wears
whatever the hero wears (suits, helmet) and never touches the level.

### Cane toad (`cane-toad`)

`shared/cast/cane-toad.js`: a squat side-view body from two curves, a folded back leg, warts and a heavy-lidded gold
eye, squashing as it walks. In play it walks and turns at walls and edges (`updateEnemies` in `game.js`). A stomp
from above knocks it out; a side touch costs a heart.

### Pinecone

Drawn in `game.js` (`drawEnemy`): a rolling brown circle with scale arcs, eyes and angry brows. It rolls faster than
the toad and is stomped the same way.

### Bee (`bee`)

`shared/cast/bee.js`: a striped oval body with beating wings and an angry brow. It drifts in a loop around its spot,
wider at higher difficulty. Stompable.

### Magpie (`magpie`)

`shared/cast/magpie.js` draws it; `magpie.js` in the game runs it as a state machine: `perch`, `warn` (it flaps and
calls when the cat comes close below), `swoop` (a curve through where the cat was when the warning ended), `back`,
then a rest. Only the swoop hurts, so a moving cat is missed. It is never knocked out; a bike helmet makes it bonk
off and fly home.

### Seagull

Drawn in `terraces-draw.js` (`drawGull`, with its light pole): a silver gull whose wings fold on the pole, flap on a
warning and spread on a swoop. It reuses the magpie's state machine and adds two states: thrown chips lure every gull
whose pole is in range down to peck (`terraces.js`). A gull placed over a crane perches on the jib.

### Kookaburra (`kookaburra`)

`shared/cast/kookaburra.js`: cream head with an eye stripe, brown wings with blue flecks, a barred tail. When the
cat comes near, `kooka.js` plays its laugh pose and it lets fall 3 gumnuts that bounce once. It never hurts.

### Quokka (`quokka`)

`shared/cast/quokka.js`: a round brown body with a pale tummy and pink cheeks. `rottnest.js` hops it around its spot;
it holds a gumnut and waves as the cat comes near. The first time the cat reaches it, it stands and smiles for a
camera flash, and the gumnut flies to the cat in an arc (`gift.js`) and counts when it arrives.

### Mermaid

Drawn in `pirate-draw.js` (`drawMermaid`): she sits in a rock pool beside the beach posts and flicks her tail. When
the cat comes near she smiles, waves and gives a seaweed flower worth a gumnut (`pirate.js`). She never blocks or
hurts.

### Sunbather

Drawn in `terraces-draw.js` (`drawBather`): lying on a striped towel. Walking into one sits them up for a moment
and pushes the cat away; landing on them bounces. Never a heart.

### Shark (`shark`)

`shared/cast/shark.js`: a grey body with a pale belly and a fin that cuts the water surface. `cottesloe.js` cruises
it to and fro below the surface (`sharkDepth`), so it never reaches a cat standing on a ring. A touch costs a heart (a dolphin
suit takes it instead). The leaping shark waits under a gap between rings and leaps on a timer, hitting only with its
middle.

### Kangaroo (`kangaroo`)

`shared/cast/kangaroo.js`. In Sky Hop it appears only on the trampoline, hopping on the pad with a heart in its
pouch. When the cat first comes near, the heart flies over (`gift.js`), adding one even to a full cat; then the
kangaroo bounces away over the cliff (`stepRooFriend`) and stays gone until the level is played again. It never blocks
or hurts. The kangaroo suit the cats wear after a kangaroo coin is a separate drawing (`drawRooSuit` in
`hero.js`).

### Dolphin (`dolphin`)

`shared/cast/dolphin.js` draws the dolphin coin: a turquoise disc with a dolphin arching over a wave, turning
slowly. Taking it puts the cat in the dolphin suit (drawn in `hero.js`): high backflip jumps and faster swimming
until a knock or a fall.

### Emu (`emu`)

`shared/cast/emu.js`, the Outback boss. It walks, stops and bobs its head facing the cat (the tell), then charges,
faster after each hit (`boss.js`).

### Goanna (`goanna`)

`shared/cast/goanna.js`, the Sky Island boss: a long spotted lizard that waddles toward the cat and leaps on a timer,
walking faster after each hit.

### Black swan (`swan`)

`shared/cast/swan.js`, the Perth boss. Its state machine walks, flaps (a gust that pushes the cat back but never
costs a heart), honks as a tell, glides low past the cat, then rests tired. A stomp only counts while it is tired;
any other stomp bounces off.

## Features

### Checkpoints, hearts and lives

A checkpoint flag sets the respawn point when touched. A fall costs a heart and puts the cat back at the last flag
(`respawn()`), dropping any suit, opal, boomerang and helmet. When the hearts run out a life goes; out of lives, the
game shows "Oh no!" and returns to the map with lives refilled. Values: [lives and the map](../games/sky-hop.md#lives-and-the-map).

### Gumnuts, stars and gold coins

Gumnuts are counted against the level's total (`L.total`, which includes the kookaburra's drops, quokka and mermaid
gifts and the cave). `starsFor` in `reward.js` turns the share collected into 1 to 3 stars; the best is kept. A
running count of gumnuts across levels gives an extra life every so often. Each level has 3 gold coins, saved as a
bitmask the moment one is taken, so a coin found stays found even if every life is lost.

### Islands, trophies and stickers

When every level on an island has at least one star, `awardTrophy` gives bronze, silver or gold by the island's
lowest star count; a better trophy replaces a worse one. Finishing a level reports its stars and sticker through
`ltw.levelDone` (from `shared/world.js`); the stickers are defined in `shared/stickers.js`.

### The map and level locks

`map.js` holds the islands and the 17 dots (`NODES`). Finishing a level opens the next. A locked dot wiggles with a
"not yet" sound. The grown-ups' "Open every level" setting (`levels.openAll`) opens every dot without touching the
saved progress. `map-art.js` draws the small picture on each dot.

`fitMap` fits the whole map to the screen. On an upright screen, where that would draw the dots under `MAP.dotCss` css
px wide, it draws the map bigger and shows part of it: the map slides to the cat, leaning towards the next dot
(`lookX`), and a finger can slide it. A tap acts when the finger lifts, so a slide never starts a level.

### The painted wood

The cat picker and the map are drawn on their own canvas (`#wood`) with three.js, from the home page's wood modules
(`home-wood-stuff.js`, `home-wood-cats.js`, `home-wood-letters.js`, `home-wood-parts.js`). The rules, taps
and saves all stay in `game.js`, which tells `wood.js` what to show each frame. The picker's two buttons are real
page buttons laid over the wooden frames, so focus and the gamepad work as before.

`game.js` loads `wood.js` after the page. The older 2D drawing (`drawMenuBackdrop`, `drawMap`) is used when there is no
WebGL, when a file does not load, and for the first screen when loading takes more than `WOOD_WAIT` (4 seconds).
`?wood=0` always uses it. With reduced motion, nothing on the two screens moves by itself. The page lowers its own
picture quality when frames are missed (`home-wood-quality.js`). The bot for both screens is `tests/skyhop-wood.mjs`.

### Bosses

`boss.js` gives every boss 3 hits, a dazed spell after each stomp (harmless), and an arena on the last 15 tiles of
the level. `touchBoss` decides whether a contact is a stomp, the final stomp, a bounce or a hurt. After the last
stomp the flag drops a few tiles away. Values: [bosses](../games/sky-hop.md#bosses).

### Power-ups

The kangaroo coin (`roo.js`: a higher jump; a knock takes the suit instead of a heart), the dolphin coin
(`cottesloe.js`), the opal (`opal.js`: a few seconds where nothing hurts, touched critters are knocked out, and a
rescue jump out of a pit), the boomerang (`boomerang.js`: thrown, grabs gumnuts on its arc and comes back), the bike
helmet (`magpie.js`: blocks swoops) and chips (`terraces.js`: lure gulls). A fall drops them all.

### Moving pieces

Each piece has its own module and reads its numbers from `TUNING`: swinging log, crumbly ledge (crumbles a moment
after the cat lands, comes back later), rope swing, trampoline, spring flower, zoom pad, moving platforms, water and
breath, salt-lake float, ferry, crane, rings, ladders, drains, slide, and the stumps to the cave.

### Camera

`updateCamera` aims a little ahead of the way the cat faces and follows vertically at half the view, easing
separately on each axis; it snaps on a teleport such as a respawn or the cave door.

### Input

Keyboard, touch buttons and gamepad (`shared/input.js`). Jump has a short grace time after leaving a ledge and a
short buffer before landing. The down button appears only in levels with ladders, drains or stumps; the throw button
only while the cat holds something. Keys: [controls](../games/sky-hop.md#controls).

### Speed

Slow and Fast (`speed.js`) are a per-child setting in the grown-ups' panel. Slow scales the whole simulation step,
so jumps keep their shape.

### Sounds and voice

`sounds.js` is the cue bank (CC0 recordings, and a few AI-made takes in `ai-sounds/`); `audio.js` plays a random take of each cue with small pitch and volume changes,
gap protection, and left/right panning from the thing's position on screen. The magpie and
swan are real recordings (`freesound-cc0/`); the sunbather is silent. Each island has one music track (`bank.music`): `islandMusic()` starts it with a level and
stops it at the flag and on the map. Voice-line calls (`voice.say`) are in place and play nothing
until clips exist. Detail: [sounds](../games/sky-hop.md#sounds).

### Save data

`skyhop.v1` in `localStorage` holds the cat and an old mute choice (now handed over once to `ltw.mute`). With a child picked, the progress (`unlocked`, `best`,
`gold`, `stars`, `trophies`, `speed`, gumnut count and lives) is kept per child under the shared profiles store
(`profiles.setGameData('platformer', ...)`). Mute, music and the two volume sliders (`ltw.mute`, `ltw.music`, `ltw.effectsVolume`, `ltw.musicVolume`) and the play clock are shared with the other games. Detail:
[save data](../games/sky-hop.md#save-data).
