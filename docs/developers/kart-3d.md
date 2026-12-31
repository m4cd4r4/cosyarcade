# Kart 3D: how it is built

Kart 3D is a drifting kart race drawn with three.js (WebGL, the vendored `three.module.js`). The entry file is `games/kart3d/game.js` and the race rules live in `games/kart3d/sim.js`. The sim has no DOM and no three.js, so it runs in node for the unit tests. The HUD, start screen and results card are plain DOM. The speed lines, confetti and power-up icons are small 2D canvases.

It imports the shared cats (`shared/cats.js`), the shared cast of animals (`shared/cast/`), the sound engine (`shared/sound/`), and the input, profile, world, quality and mesh-baking modules (`shared/static.js`).

For settings values, controls and the storyboard, see [the Kart 3D reference doc](../games/kart-3d.md).
Back to [the developer docs](README.md).

## Contents

- [How it is built](#how-it-is-built)
- [Levels](#levels)
- [Characters](#characters)
- [Features](#features)

## How it is built

### Files

There are two pages. `levels.html` is the level chooser, which the arcade's Kart 3D card opens. `index.html` is the game, with `?track=` naming the level.

Every shipped file in `games/kart3d/`:

| File | Role |
|---|---|
| `levels.html`, `levels.js`, `levels.css` | The level chooser |
| `level-list.js` | `LEVELS`, the two levels on the chooser, and `levelHref` |
| `levels/meadow.jpg`, `levels/perth.jpg` | The chooser's two pictures |
| `index.html`, `main.js`, `style.css` | The game page, its entry and its styles |
| `ahead.js`, `files.js` | Early loading, and the list of files each level needs |
| `game.js` | Renderer, keys and pad, game flow, camera placing, kart drawing, the test hook |
| `sim.js` | The race: `TUNING`, `createRace`, driving, falls, leaps, Bonk, bumps, slipstream, places |
| `brain.js` | The computer drivers |
| `crowd.js` | The eleven rivals of a level and how quick they are |
| `drift.js`, `chain.js`, `fight.js` | Scored drifts, the chain of near misses, and rivals who take the player on |
| `power.js`, `sky-fill.js` | Coin, pad and power-up rules, and the code that places them on a road |
| `hazards.js`, `bird.js`, `folk.js` | Things to dodge, the giant magpie, and the characters beside the road |
| `graph.js`, `rng.js` | The road graph, and the seeded random source |
| `strips.js` | The road, kerbs, sides and bridge decks as plain arrays |
| `sky.js`, `wake.js`, `wake-ground.js` | Island road building, Meadow Isle's layout and lists, and its ground and wood |
| `perth.js`, `perth-ground.js`, `perth-map.js` | Perth's road and lists, the land under it, and the baked map |
| `wake-scene.js`, `wake-style.js`, `sky-road.js` | Meadow Isle's drawing, its felt, paper and wood looks, and the plain island drawing |
| `perth-scene.js`, `perth-town.js`, `perth-card.js`, `perth-signs.js` | Perth's drawing: scene, city, cardboard materials and road signs |
| `kart-model.js`, `rig.js`, `act.js` | Karts and drivers, mesh baking, and what a driver does with its body |
| `bonk.js`, `power-vis.js`, `hazard-vis.js`, `folk-vis.js`, `batch.js` | Drawing of balls, fill, hazards and roadside characters |
| `sparks.js`, `speed-lines.js`, `finish.js` | Drift sparks and boost flames, speed lines, and the finish camera and confetti |
| `hud.js`, `coin-score.js`, `chain-badge.js`, `ball-warn.js`, `arrow.js`, `power-icon.js` | What is on screen over the race |
| `start.js`, `first.js` | The start screen, and what a child meets the first time |
| `camera.js` | The three camera views |
| `look.js`, `look-apply.js`, `look-bloom.js`, `look-sky.js` | Picture rows and how they are drawn |
| `auto-look.js`, `race-quality.js`, `fps.js` | The automatic picture pick, the in-race step-down and the frame-rate readout |
| `audio.js`, `engine.js`, `engine-worklet.js`, `sounds.js` | Sound effects, the engine voice and which event makes which sound |
| `loader.js` | Model and texture loading |
| `track.js`, `block-loop.js`, `strip.js` | Practice roads that no page links to |

The kart, scenery and ball models, two photo textures and three music tracks come from `assets/third_party/` ([THIRD-PARTY.md](../../THIRD-PARTY.md)).

Some code ships that the chooser does not offer. `index.html` with no `?track=` opens Block Loop, an older practice track, and `?track=strip` opens a plain open road used to prove start and finish lines. `?track=sky` opens Sky Islands, which Meadow Isle is built from.

### Loading

`files.js` lists every script, model and texture the game page needs: a shared set, then one set for each level on the chooser. `fetchAhead` in `ahead.js` downloads all of them while the chooser is open. On the game page, `askFor` requests the shared set and the chosen level's set together, before `game.js` runs.

The game page starts with `#opening`: the chooser's picture of the level and three hopping dots. `load` in `game.js` builds the track, calls `warmFrame` (three.js `compileAsync`) so the graphics card prepares its programs side by side, draws one frame and then removes `#opening`.

### The game loop

`game.js` holds one `phase`: `auto` (the picture pick, first time only), `start` (the start screen), `count` (3, 2, 1, Go) or `race`. The results card shows during `race`, after the child's kart is over the line.

The sim runs at a fixed step of 1/60 s (`TUNING.dt`). Each frame:

1. Polls the pad. In `count`, it runs the countdown. The sim is not stepped before Go.
2. In `race`, adds the frame time to an accumulator and steps the sim up to `VIEW.maxSteps` (8) times. A slower frame drops time.
3. Each step reads one input record, `{ steer, go, brake, slide, item }`, and calls `race.step([input])`.
4. `handle()` turns the sim's events (`hop`, `boost`, `hit`, `fall`, `finish` and more) into sounds and drawing effects. The sim never touches the screen.
5. `place()` draws the karts between the last two steps, then moves the camera, HUD and scenery, and `render()` draws the frame.

### How a level loads

`game.js` picks a builder from `?track=`: `buildWake()` for `wake`, `buildPerth()` for `perth`. `perth.js` is imported only on its own page, so the big map is not loaded elsewhere. A builder returns a plain track object: the road graph, `heightAt`, coins, pads and bubbles (`fill`), hazards, roadside characters, rivals and switches such as `drift`, `chain` and `fights`. `sim.js` reads those switches, so a track without one skips that system.

The track object also names its drawing module in `draw`. `load()` imports it, loads the textures and models, calls `draw(look, scene, track, models)`, builds one kart per driver and opens the start screen.

The road graph (`graph.js`) is a main road plus branches that leave it and rejoin it, sampled every metre. A sample holds position, height, heading, half width and lap progress, and may be `open` (no wall), `gap` (no road) or `rail` (a wall only with Help on). The drawn road is made from the same samples the sim drives on.

### The test hook

With `?test=1` in the address, `game.js` sets `window.__kart3d`. Without it the object does not exist. The main groups:

- **Read the state:** `phase`, `card`, `kart`, `karts`, `track`, `hud`, `results`, `score`, `chain`, `fight`, `hazards`, `folk`, `wake`, `crowd`, `view`, `screen`, `look`, `quality`, `autoLook`, `audio`, `heard`, `seen`, `draw`.
- **Drive the game:** `run(secs)`, `toFinish()`, `showCard()`, `again()`, `bot(kind, route, slides)` with the `good`, `sloppy` and `zero` brains, `count(secs)`, `countTo(left)`, `live()`.
- **Set up a shot:** `grid()`, `put(d, lat, speed, turn, r)`, `putRival(n, ...)`, `clearAhead()`, `pack(d)`, `slide()`, `boost()`, `fly()`, `give(item)`, `use()`, `brawl(...)`, `rolled(...)`, `lap(n)`, `passTime(t)`.

With `?test=1` the race seed is fixed, the first-time switches stay off and the picture pick does not run. `?first=1` and `?autolook=1` turn those back on.

### Save keys

With a child picked, the profile holds `games.kart3d`:

| Field | Holds |
|---|---|
| `autoGo`, `help` | The two switches on the start screen |
| `speed` | `slow`, `fast` or `super` |
| `look`, `lookBy` | The picture row, and whether it was `chosen` or picked automatically (`auto`) |
| `coinBest` | The best coin total for each track |
| `level` | How quick the rivals are, for each track and speed |

Three device keys in `localStorage`:

| Key | Holds |
|---|---|
| `ltw.kart3d.lookTurn` | Which of felt, paper and wood Meadow Isle showed last |
| `ltw.kart3d.autoLook` | The automatic picture pick, when no child is picked |
| `ltw.kart3d.raceQuality` | The step-down level remembered for each course and picture row |

With no child picked, the start screen's choices, coin bests and rival level last for the visit only. The play clock and the other shared keys are in [the developer docs](README.md#save-keys).

## Levels

There are two levels, listed in `LEVELS` in `level-list.js`. Both are open from the start. The chooser shows two big pictures and no words.

![The level chooser: two big pictures, Meadow Isle and Perth](../games/img/kart-3d/levels.jpg)

A level is designed content in code. There is no level editor and no level file format. The road is a list of control points in `wake.js` or `perth.js`, and everything on it is a list of distances along that road: coin lines, pads, bubbles, hazards and roadside characters.

### Meadow Isle

![Racing on Meadow Isle: the road through the wood with rivals ahead](../games/img/kart-3d/meadow.jpg)

A three-lap island circuit (`?track=wake`, built by `buildWake`). One lap is about 1.9 km over four floating islands: Meadow Isle, Rocky Peaks, Block Works and Cloud Top.

**What it introduces.** Drifting for score, two jumps over open sky, three shortcuts, a day that turns to night and a giant magpie.

**The road.** `MAIN` in `wake.js` lists 40 points as `[x, z, height]`. `buildSky` in `sky.js` runs a smooth curve through them. Heights use a curve that never overshoots the control points. The road is 15 m wide and opens to between 26 and 32 m on four long bends (`wide`), which are made for drifting. It climbs from the wood to Rocky Peaks, comes down the Long Bridge to Block Works, spirals up round Cloud Top, crosses over its own approach and ends in the Big Drop, a leap back to Meadow Isle.

**Routes.** Each shortcut is a branch, 10 m wide, raised as a causeway with open edges.

| Route | About | What it is |
|---|---|---|
| Hedge Cut (`hedge`) | 210 m | Cuts inside the great tree |
| Gap Jump (`gapjump`) | 230 m | Off Rocky Peaks over open sky, with its own gap |
| Spinner Yard (`spinners`) | 120 m | Across Block Works |

A kart that goes over an open edge or falls short of a gap is caught in a cloud puff and set back on the road. With Help on for the player, short walls stand where Hedge Cut and Gap Jump begin (`HELP_RAILS`), and they hold every kart in that race.

**Moving pieces.** `HAZARDS` lists sixteen places with a rolling ball, a folding gate, a swinging block or a stand of skittles. Each entry names the slowest speed that has it: Slow races five of them, Fast thirteen and Super fast all sixteen. Where a hazard is depends only on the race clock. The giant magpie (`bird.js`) sits on a trunk bent over the road on lap 1, swoops and drops a trail of coins on lap 2, and on lap 3 snatches coins from whoever leads.

**Items.** Three rows of four Bonk pickups, five boost pads, twelve power-up bubbles, coin lines on the harder line through bends, and six big coins worth ten each.

**Scenery.** `wake-ground.js` shapes the island so the ground climbs with the road and rises into low hills beside it, then scatters trees and small plants clear of every road. `wake-scene.js` adds the great tree, trunks bent over the road, lanterns and clouds. The sky goes from morning to sunset to night as the leader starts laps 2 and 3. Small plants thin out as the player moves away from the island.

**Three materials.** Each time the level opens it takes the next of felt, paper and wood (`STYLES` in `wake-style.js`). A material sets the road, kerbs, ground, sea, trees, edge posts, clouds, coins and a grain over the karts, all drawn in code. `?style=felt`, `paper` or `wood` picks one for a load, and `?style=plain` shows the level with none.

### Perth

![Racing in Perth: the parcel-paper road among cardboard buildings](../games/img/kart-3d/perth.jpg)

One run from a start line to a finish line (`?track=perth`, built by `buildPerth`), about 5.1 km. There are no laps. It goes from Kings Park down into the towers, round the Quay, along the river, over a long bridge and into a stadium.

**What it introduces.** A road with two ends, seven gaps, a side way over water with leaps between floating sections, and a time of day that follows the player.

**The map.** `perth-map.js` is one generated data file: simplified ground heights, water, parks and buildings. Streets, water, parks and buildings come from OpenStreetMap (© OpenStreetMap contributors, Open Database License). Ground heights come from Geoscience Australia's 1 second SRTM DEM-S (© Commonwealth of Australia, CC BY 4.0), smoothed, and lowered under the towers. The chooser shows the OpenStreetMap credit. The tool that makes the file is not part of this repo.

**The road.** The road is not copied from the map. `MAIN` in `perth.js` lists corners as `[x, z, height, bend radius]`, following the order and turns of real streets but swinging between them so there is something to drift round. `corners()` turns that into points with rounded bends. The road is 20 m wide. Three of the gaps are on it, the first over a freeway.

**Routes.** `WAYS` in `perth.js` adds three branches, each with its own leaps.

| Route | About | What it is |
|---|---|---|
| Steps (`steps`) | 1,120 m | Down the hillside, then along its foot |
| Lanes (`lanes`) | 770 m | Straight on where the road turns, through the middle of town |
| River (`river`) | 760 m | Off the river drive on to the water, with open edges |

Where a side way shares ground with the road, `mouths()` gives both the same height. The side ways carry their own boost pads. With Help on, a short wall stands where the river way begins.

**Moving pieces.** `HAZARDS` has 35 places: 11 race at Slow, 29 at Fast and all 35 at Super fast. They are the same four kinds as on Meadow Isle, drawn in cardboard. Cars drive under the first leap, and a big wheel turns on a raft in the river.

**Items.** Six rows of Bonk pickups, 22 boost pads, 24 power-up bubbles and 18 big coins.

**Scenery.** `perth-ground.js` builds the land from the map heights, keeps it under the road, cuts the freeway trench and marks water. `perth-town.js` moves the map's buildings back off the road, fills gaps between them with boxes, and adds a bell tower, cranes, bridge piers and the stadium full of paper people. Box colours change by district. `perth-scene.js` adds trees, paper boats and cut-out clouds on strings. `perth-signs.js` hangs PERTH under the start arch and names four places over the road. Everything wears one cardboard texture atlas drawn in code (`perth-card.js`), so each square of city is one draw call. Morning, sunset and night follow the share of the road the player has covered, and the windows and lamps come on.

## Characters

![The child's cat in a blue kart, facing five of the animal rivals](../games/img/kart-3d/cast.jpg)

There are four groups: the two cats, the animal drivers, the characters beside the road and the giant magpie. All are built in code from primitives.

### The karts

Each kart is one of four CC0 car-kit models (`KART.files` in `kart-model.js`), scaled 3 times. `paintedMaterial` copies the model's colour texture and recolours its colour swatches, keeping greys, black and white. The pack's own driver is hidden and one of ours sits in its place.

### The rivals

`crowd.js` lists eleven rivals in `CAST`, and both levels race all of them against the child. Some animals appear more than once, each in a different colour. Every entry has its own weight in a bump, share of shortcuts taken, sharpness of bend before it drifts, and time between mistakes. They start strung out up the road, about 60 m apart on Meadow Isle and 64 m in Perth, so the child starts last with somebody to catch.

Each level and speed keeps its own rival level. It changes only between races: up after a win, more for a bigger lead, and down after second place or worse. A rival well ahead of the child eases off a little and one well behind speeds up a little (`BAND` in `wake.js`).

`brain.js` drives them. A rival steers for a point ahead on its own wandering line, slides long bends, dodges karts and hazards, chooses at each fork once a lap, fires what it holds and now and then makes a mistake.

### Batman (`batman`)

The small black and white cat, built by `buildCatRound` in `shared/cats.js`. The child's own cat drives (`catFor`), in a blue kart for Batman and a pink one for Roxy. The other cat is a rival, near the front of the field.

### Roxy (`roxy`)

The big tabby and white cat, built by the same function with its own coat.

Both cats and every rival act in the race (`act.js`): they lean into bends, look where they are going, blink, throw their front paws up when airborne, flatten a little as they touch down and give a head shake after a hit. Cats flatten their ears in a boost. With reduced motion set, the squash and the shake are left out.

### Quokka (`quokka`)

A round brown animal with a pale tummy, from `shared/cast/quokka.js`. A driver with two places in the field, and a frequent face beside the road.

### Cane toad (`cane-toad`)

A squat toad with warts, from `shared/cast/cane-toad.js`. The heaviest driver in a bump.

### Emu (`emu`)

The tall shaggy bird, from `shared/cast/emu.js`, drawn at a small seat scale so it fits a kart. It rarely takes a shortcut. It also runs beside the road.

### Bee (`bee`)

A striped bee with see-through wings, from `shared/cast/bee.js`. The lightest driver. Beside the road it flies along the bridges.

### Goanna (`goanna`)

A long spotted lizard, from `shared/cast/goanna.js`. In a kart it leans back to sit up. Beside the road it sprints on its back legs.

### Kookaburra (`kookaburra`)

A kookaburra with a cream chest and brown wings, from `shared/cast/kookaburra.js`. It drives, cheers, and rides a balloon beside a bridge.

### Magpie (`magpie`)

A black and white bird, from `shared/cast/magpie.js`. It drives with its wings held in over the kart, and flies beside the road.

### Kangaroo (`kangaroo`)

Never drives. From `shared/cast/kangaroo.js`, it hops along the road in Perth.

### Black swan (`swan`)

Never drives. From `shared/cast/swan.js`, swans drift in groups on the water in Perth, and the third of a group is a young one.

### The giant magpie

The magpie model at seven times the size, on Meadow Isle only. `bird.js` holds its rules (`perch`, `rise`, `swoop`, `hunt`, `home`) and `wake-scene.js` draws it with wider white wing bars. It calls before it moves, and its shadow lands on the leader before it strikes. It takes up to three coins, never a set of seven already paid for, and six coins spill on the road behind. A Shield keeps it off.

**How the roadside characters work.** Each level has a `FOLK` list of distance, behaviour, who, side and road: 66 characters on Meadow Isle and 359 in Perth. `run` waits, then runs ahead of the player. `fly` does the same in the air. `cheer` hops on the verge, the first of a group holding a flag. `float` rides a balloon and `swim` drifts on water. `folkAt` works out each position from where the player is, so there is nothing to step or reset. They are never on the road. `folk-vis.js` draws each kind of animal in one or two draw calls however many there are.

**How drivers are drawn.** Each kart is baked into one mesh per moving part (`rig.js`, `shared/static.js`). Up to five rivals within 30 m are drawn in full. The rest are one still, coarse piece each, and none is drawn past 260 m.

## Features

### The race simulation

`createRace` in `sim.js` steps every kart from an input record, with a seeded random source and every number in `TUNING`. Driving is kinematic, with no physics engine. A wall on these two levels is slid along and turns the nose to the road (`WALL`). Karts bump by weight and never spin from a bump. A kart stuck nose-in, or facing the wrong way for long enough, is set back where it last went the right way.

### Drift and chain

Holding slide hops the kart, and with steering held it starts a drift. A drift earns a score while it lasts (`drift.js`): more for a tight line, more near the edge, and more when it follows a drift the other way within 1.3 s. Sparks turn blue at 90, orange at 200 and purple at 360. Letting go pays a boost of 0.6 to 2.4 s that pulls to between 1.4 and 1.75 times top speed. The score stops at 600. Hitting a wall loses it.

The chain (`chain.js`) is the child's alone. A near miss, a slipstream, a long jump, a paid drift, a fight won or a hop over a Bonk is a link. From the second link each one pays a boost, stronger up to the eighth. A knock, a Bonk, a fall, a set-back or too long with no new link ends it.

### Boosts, coins and the start

- **Pads** give one second of boost.
- **Coins** are the child's only. Each lifts top speed for a moment and every seventh pays a boost. All are back at a new lap.
- **Slipstream:** two seconds in another kart's wake pays a short boost.
- **Rocket start:** a fresh press of go in a window that opens 0.3 s ahead of Go and closes 0.4 s after it.
- **Coin score:** the total ticks up on the results card, next to the track record.

### Power-ups and Bonk

A kart holds one item. A pickup gives a **Bonk**, a ball rolled up the road that steers for the next kart ahead. A hit costs a third of the speed and a one second wobble, then the kart is safe for 3 s. On tracks with fights, a well timed hop lets the ball pass underneath.

A bubble shows the power-up inside it, and that is what the child gets. `POWERUPS` in `power.js`:

| Power-up | What it does |
|---|---|
| `spring` | The hop becomes a high floaty jump |
| `shield` | Barely moved by bumps, and Bonk, hazards, puddles and the magpie do no harm |
| `zoom` | A much higher top speed for 3 s |
| `magnet` | Pulls in coins from further off, big ones too |
| `puddle` | Drops a puddle that slows whoever drives through it |

`puWeights` leans the pick by place, and rivals never get a Magnet.

### Fights

The rival nearest the child takes them on for a few seconds (`fight.js`): it races them for a pad or coins, blocks, drives alongside and leans in, with a warning first. Steering or running into it wins: it wobbles, spills the coins it took and the chain gets a link. There is no leaning at Slow, with Help on, near a gap or hazard, or when the rival is off the screen. A duel starts because two karts are close, not because of who is winning, and ground a rival gains in one it gives back.

### Auto go, Help and speed

The start screen has two picture switches, three speeds and Go. **Auto go** accelerates by itself. **Help** drifts long bends for the child, lines the kart up in the air, sets back a wrong way sooner, adds the short walls on shortcuts and stops rivals leaning. Both are on for a child who has not chosen (`switchOn` in `first.js`), and a saved off stays off. Speed scales every kart by 0.8, 1 or 1.2.

### Camera views

`camera.js` has `far` (the default), `near` and `onboard`, at the driver's eyes with the paws on a steering wheel. V or the pad's Y button changes view, and the choice lasts the visit. The chase views dip under bridge decks. After the line the camera swings round to the cat's face, confetti falls and the results card follows.

### Picture rows and materials

The start screen offers four picture rows (`GAME_LOOKS` in `look.js`): Normal, Sharp (bigger shadow map), Glow (bloom on pickups and flames) and Glow + sky (which adds a cloud dome, hidden by both levels' own skies). These are separate from the felt, paper and wood materials, which have no button.

With no row saved, the game times its own scene before the first start screen (`auto-look.js`). It takes the richest row that reaches 50 frames a second, or 95 per cent of what the screen can show, and otherwise Normal. A row picked by hand always wins.

### Race quality step-down

Frame times are sampled by `race-quality.js` from the countdown onwards. Too many frames slower than 50 a second steps down: first one pixel per point, then a 1024 shadow map. The picture row itself does not change mid-race. The level is remembered for that course and row.

### Sounds

Sound effects are synthesised in code (`audio.js`), so there are no effect files. `SOUND_FOR` in `sounds.js` maps each sim event to a sound or to silence. The engine is an AudioWorklet voice with five gears, plus the nearest rival, wind and tyres, mixed differently for each camera view. A browser with no AudioWorklet gets a simple hum. Music is three CC0 tracks through the shared music player, a little quicker on Meadow Isle's last lap. The button beside Home mutes the game. `loud()` in `audio.js` applies the device's Sound Effects volume, read as the page opens.

### Input

Keyboard and controller only. There are no touch controls, so the arcade's Games page leaves Kart 3D out on a device with no mouse, trackpad or pen. `KEYMAP` in `game.js` holds the keys, and Shift slides as well as Space because many keyboards drop Space while two arrows are held. The mouse works the chooser, the start screen and the mute button. See the reference doc for the [controls](../games/kart-3d.md).

### HUD and results

`hud.js` shows the place, the faces of the drivers round the child, lap flags, the item slot, the coin total, the chain badge, a warning for a Bonk coming from behind and a turn-round arrow. The results card gives the order, the times and the coins. It ignores Enter and pad A for one second. After that, either one returns to the start screen.

### Stars, stickers and the play clock

A finished race calls `world.levelDone()` with no stars and no sticker, so Kart 3D awards neither. The call lets the play clock end the session if time is up. The clock counts during the countdown and the race.
