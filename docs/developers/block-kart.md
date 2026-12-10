# Block Kart: how it is built

Block Kart is a 3D kart race drawn with three.js (WebGL, the vendored `three.module.js`). The page is `games/kart/index.html`, the entry file is `games/kart/game.js`, and the race rules live in `games/kart/sim.js`, which has no DOM and runs in node for the unit tests. The HUD, menus and cards are plain DOM; the minimap, confetti, speed lines and power-up icons are small 2D canvases. It imports the shared cat builder (`shared/cats.js`), the shared cast of animals (`shared/cast/`), the Cottesloe landmarks (`shared/places/cottesloe.js`), the cartoon shader (`shared/toon.js`), the sound engine (`shared/sound/`), and the world, profile and settings modules every game uses.

For settings values, controls and the storyboard, see [the Block Kart reference doc](../games/block-kart.md).
Back to [the developer docs](README.md).

## Contents

- [How it is built](#how-it-is-built)
- [Levels](#levels)
- [Characters](#characters)
- [Features](#features)

## How it is built

### Files

Every shipped file in `games/kart/`:

| File | Role |
|---|---|
| `index.html` | Page shell: canvases, HUD, touch buttons, and the start, results, standings and trophy cards |
| `style.css` | Page styles |
| `game.js` | Renderer, input, HUD, game flow, camera, kart meshes, the world build for the ring tracks, the test hooks |
| `sim.js` | The race with no DOM: `TUNING`, `Race`, kart colours, the computer driver list, the starting grid, power-up rules, the computer driver |
| `track.js` | `TRACKS` (the three level definitions) and `buildTrack`, the sampler that turns a ring definition into road samples |
| `cottesloe-track.js` | Cottesloe data: control points, driving area, solid blocks, roofs, coast, bubbles, coins, pads, landmarks |
| `graph.js` | The road-graph engine: ribbons, a spatial hash, `query`, `progAt`, `next` and `walk` |
| `graph-race.js` | `buildGraphTrack`, `GraphRace` (open ground, walls, progress, respawn, the computer driver for Cottesloe), `OPEN_TUNING`, `makeRace` |
| `graph-world.js` | Draws the road-graph track as a few merged meshes |
| `cup.js` | Trophy race logic: points, standings, trophies |
| `visuals.js` | `VIS` constants, kart model loading and painting, island and start scenery, lighting, `Sky`, `Particles`, `Quality` |
| `bake.js` | Merges a computer driver's 3D animal into one body mesh and one outline mesh |
| `bubbles.js` | Power-up bubbles, badges, the Shield shell, Magnet rings and puddles |
| `useicon.js` | Draws the five power-up icons and the empty ring on a 2D canvas |
| `coins.js` | Coin and ground-glow meshes |
| `pads.js` | Boost pad shader meshes |
| `finish.js` | The start and finish arch with bunting |
| `flyover.js` | The camera fly-over before the race |
| `speedfx.js` | Speed lines, kart streaks and the speed strength value |
| `tiles.js` | The code-drawn track pictures on the menu |
| `help.js` | The controls line under the menu buttons |
| `audio.js`, `sounds.js` | The `GameAudio` wrapper and the sound bank |
| `laptop-check.js`, `check-report.js`, `check.css` | A hidden benchmark page (`?check=1`) for a grown-up. No screen links to it |

The 3D scenery and karts are CC0 models that load after the first frame (`loadAssets().then(refreshVisuals)` in `game.js`). Until they arrive, plain box karts and plain islands are drawn, and the game stays playable.

### The game loop

`game.js` holds one `phase`: `menu`, `intro`, `countdown`, `racing` or `done`. The flow is menu, then `startRace()`, then `beginIntro` (the fly-over), then `beginCountdown` (3, 2, 1, Go), then `racing`. When the child's kart crosses the line, `phase` becomes `done` and `showResults()` runs 1.6 seconds later.

Each `frame()`:

1. Reads the pad and the touch and key state into one input.
2. Calls `race.update(dt, input)`. `dt` is capped at 0.05 seconds, in `frame()` and again inside `Race.update`.
3. Calls `handleEvents()`. The sim pushes plain events (`coin`, `boost`, `hop`, `land`, `bonk`, `pickup`, `fire`, `splash`, `jump`, `cp`, `fall`, `respawn`, `finish`, `slip`, `rocket` and a few more). `handleEvents` turns them into sounds, particles and toasts. The sim never touches the screen.
4. Updates the HUD, the minimap, the kart meshes, the coins, the power-up visuals and the camera, then renders.

`updateCamera` has one mode per phase. The menu orbits the child's kart. The intro plays the fly-over. Racing uses a chase camera 9.5 m behind and 5.2 m above the kart, with a wider field of view in portrait and a speed widening of up to 9 degrees.

### How a level loads

`loadTrack(idx)` runs `buildTrack(TRACKS[idx])`, then `buildWorld`, `buildMini` and `setupRace`. `buildTrack` branches on the definition: a definition with a `graph` field goes to `buildGraphTrack`, and anything else is sampled as a ring. `setupRace()` calls `makeRace(track, colourHex, { speed })`, which returns a `GraphRace` for a graph track and a plain `Race` for a ring track. It then builds eight kart meshes and the bubble visuals.

### The test hook

With `?test=1` in the page address, `game.js` sets `window.__kart`. Without it the object does not exist. The screenshot and bot scripts use it. The members, grouped by use:

- **Read the state:** `race`, `phase`, `TRACKS`, `track`, `world`, `camera`, `scene`, `modelsReady`, `drivers` (each kart's name and animal), `cup` (round, track count, totals), `intro` (the fly-over's time and cuts), `speedName`, `fx`, `draw` (geometry, draw-call and triangle counts, and the quality level).
- **Drive the game:** `pickTrack(i)` clicks a track tile, `skipIntro()`, `auto(v)` lets a bot drive the player, `steps(n)` runs several sim steps per frame, `forceFx(v)` forces the speed lines.
- **Set up a shot:** `grant(name, who)` stores a power-up, `focus` makes the menu camera orbit another kart, `cam(pos, look, fov)` fixes the camera (pass nothing to free it), `pause(v)` freezes the race, and `place(k, r, i, lat, speed)` puts kart `k` on sample `i` of ribbon `r`.

`?check=1` is a second, separate flag. It mounts `laptop-check.js`, which benchmarks scenery baking and shadow sizes on Sunny Loop and Sky Zigzag. Results stay on screen and nothing is sent anywhere.

### Save keys

- `ltw.profiles`: per child, `games.kart = { trophy }`, the best of `gold`, `silver` and `bronze`, written with `profiles.setGameData('kart', ...)`. Stars and stickers go onto the same profile through the shared `levelDone` call.
- The per-child settings `kart.speed` (`slow`, `fast` or `super`, default `fast`) and `kart.autoGo` (default on) are defined in `shared/settings.js` and read with `settingOf`.
- `ltw.mute`, `ltw.music`, `ltw.effectsVolume`, `ltw.musicVolume` and `ltw.clock` belong to the shared shell.
- With no child picked, nothing is saved.

## Levels

A level is a record in the `TRACKS` array in `games/kart/track.js`: `id`, `name`, `blurb`, a two-colour `sky`, a `halfWidth`, a `colors` palette and `walls: true`. A ring track adds `points` (the road's control points as `[x, height, z]`), `features` and `cps` (checkpoint gates). Feature positions are fractions from 0 to 1 of the loop, so a feature moves with the road if a control point changes. The third track replaces `points` and `features` with a `graph` field, and `buildGraphTrack` builds it from `cottesloe-track.js`.

The tracks teach one new piece each. Sunny Loop has one jump and no hazards. Sky Zigzag adds more jumps, narrow bridges and spinning bars. Cottesloe drops the single ring and gives the child open sand and a choice of routes.

All three tracks are open from the start, in menu order. For the numbers that tune play, see the reference doc's [Gameplay settings](../games/block-kart.md#gameplay-settings).

### Sunny Loop

![Racing on Sunny Loop: coins on the road, a checkpoint gate ahead and a boost trail behind](../games/img/block-kart/race.jpg)

The starter track: a wide road (`halfWidth` 11), one jump and three boost pads. It has nine control points and measures about 558 m, which is 279 samples.

`buildTrack` walks a closed centripetal Catmull-Rom curve through the points and stores a sample about every 2 m. Each sample holds the centre line, the tangent, the sideways vector, the half width, the height and the flags `solid`, `ramp`, `bridge` and `landing`. The feature types it uses:

- `boost` adds a pad at a fraction of the loop (0.14, 0.68 and 0.9 here).
- `gap` at 0.42: it raises the `ramp` metres before it by `rise`, then removes `len` metres of road. The five samples after the gap are flagged as the landing. Past the gap the road returns to its original height, so a jump lands `rise` lower than the lip.
- `coins` lays `count` coins between `from` and `to` at a `lane` offset, with an optional sine `wave`. Coins stay 2.2 m inside the road edge.
- `gapCoins` adds a small arc of coins over every gap.
- `bubbles` adds one power-up bubble per entry in `lanes`, 1.9 m above the road.

The `cps` list and one automatic checkpoint 12 samples before every ramp become gates. `nudge` moves each gate forward off ramps, bridges, spinners and gaps. `Race.update` counts a gate when a grounded kart's lap progress is within 8 samples past it. A fall puts the kart back at the last gate it passed.

`buildWorld` in `game.js` draws the road as one instanced mesh each for the road, the underside and the kerbs, with stripes every two samples, orange and yellow ramp stripes, and gate posts at every gate but the start. About sixteen floating islands sit below the road. The trees, rocks and flowers come from the `sunny` theme in `visuals.js`, and `addStartScenery` adds barriers, flags, grandstands and tents beside the start line. The sky runs from blue to pale blue. The menu tile is drawn by `sunny()` in `tiles.js`.

### Sky Zigzag

![Sky Zigzag with a Magnet active: the badge over the kart and the red ring showing its reach](../games/img/block-kart/zigzag.jpg)

A harder ring: narrower road (`halfWidth` 9), twelve control points rising to 12 m, about 820 m long, with three jumps, two bridges, three spinning bars and three boost pads. The sky runs from purple to pink and the road is teal with yellow kerbs.

It reuses every Sunny Loop feature and adds two:

- `bridge` takes `from` and `to`. The sampler narrows the half width to `bridgeHalfWidth` (5.2 here), with a five-sample taper at each end, and flags the span. A bridge is drawn with planks, a thin dark underside and a low kerb, but the sim still walls it, so a kart cannot fall off by steering.
- `spinner` takes `at` and a signed `speed` in radians a second. The sampler stores the sample index and a phase of 1.7 times the spinner's order, so the bars never turn in step.

Spinners are run by `Race.update` in `sim.js`. Each bar has half its length at 95 per cent of the road's half width and an angle of `clock * speed + phase`. A kart is hit when it is within 1.5 m of the bar's line and less than 1.25 m above it, so a hop clears the bar. A hit starts a 1 second cool-down, spins the kart, caps its speed and throws it into a small bounce. A Shield passes through. Computer karts hop a bar with `aiHopChance` when one is a few samples ahead. The post and bar are drawn in `game.js` and stay separate meshes, because `shared/static.js` bakes everything else into a few frozen meshes. The scenery theme is `zigzag` in `visuals.js`: palms, pines, mushrooms and bushes.

### Cottesloe

![Cottesloe: Norfolk pines, the beach and the sea, in a pack of karts](../games/img/block-kart/cottesloe.jpg)

An open beach track with a choice of routes. This definition has no `points` or `features`. Its `graph` field carries `def` (`cottesloeDef`), `area`, `solids`, `roofs`, `coast`, `bubbles`, `coins` and `pads`, all from `cottesloe-track.js`.

**The road graph.** `graph.js` models a track as ribbons. Ribbon 0 is the closed main loop (25 control points, plan view with x east, z south and the sea to the west). Every other ribbon is a branch that leaves the main loop at one sample and rejoins it further on. Each ribbon is the same kind of sample ring `track.js` builds. A spatial hash finds every ribbon slice under a point, and the height of the kart's feet picks the one it stands on. Every sample carries `p`, its position in main-loop samples, and a branch's `p` runs linearly between where it leaves and where it rejoins. Lap progress, place and wrong-way detection therefore work the same on every route.

There are two levels: the Marine Parade on the seawall at height 9 (`UP`) and the beach at 0. The main route runs south along the Parade, down a ramp to the sand, north along the beach, east under the Parade deck and back up a ramp loop.

**The five side routes.** Each is a `branches` entry with an `id`, a `kind`, a `near` pair (the points it leaves and rejoins) and a half width:

| Route | Kind | What it is |
|---|---|---|
| `pines` | lawn | The upper level beside the Parade, among the Norfolk pines, walled |
| `seawall` | jump | Off the Parade edge. A control point marked `{ edge: true }` is a drop to the sand, and the samples before it are `launch` samples that kick the kart off the edge |
| `shore` | shore | Along the water's edge in the shallows, painted on open ground |
| `tunnel` | tunnel | Under the terrace through a roofed block (`ROOFS`) |
| `jetty` | jetty | Out over the water on the groyne at a low height, with a gap and a kicker, and back |

**The ground model** (the header of `graph-race.js`). The ground is the union of the driving `AREA` (a polygon of sand and shallows at height 0, with two rectangular holes for the terraces) and every raised ribbon. A ribbon at beach level is only paint: `graph.js` sets `phys` only where a ribbon is higher than 0.2 m. The area edge is a wall 1.3 m in, and raised roads are walled from 1.0 m.

Lap progress on open sand comes from a nearest-guide field with 4 m cells. It can grow at most 1.7 times as fast as the kart drives (`progSlack`), so cutting across the sand never skips lap distance. A wrong way is progress falling for 1.5 seconds. The respawn is a breadcrumb saved every second while the kart is grounded, and a fall is 7 m below the ground or off the jetty. `idleAssist` eases the nose of a player who is not steering towards the easy route. All of these are in `OPEN_TUNING`.

**Data lists.** `BUBBLES` has ten entries, `COINS` has nine trails, `PADS` has nine pads, and there are no spinners and no gates (`cps: [0]`, so the "Checkpoint!" toast never shows here).

**Drawing.** `buildGraphWorld` in `graph-world.js` merges everything into a few meshes. Paint on the sand is drawn from the ribbons: dashed edge lines, chevrons, a packed-sand strip, blue and yellow pennant flags every ten samples along the main line, and big ground arrows at bends and forks. Branch surfaces differ by kind (grass, timber, limestone). In the sea there is a float line of red and white spheres, a foam strip and a shallows overlay. `LANDMARKS` in `cottesloe-track.js` places the teahouse, 22 Norfolk pines, the groyne, a shark net, the sea life and beach towels and umbrellas. The pieces themselves are built in `shared/places/cottesloe.js`. `graphCamera` in `game.js` pulls the camera boom in so it never sits inside a seawall or terrace block, and keeps it under a tunnel roof.

The menu tile draws the sea, sand, seawall, teahouse, pines and a leaping dolphin. Cottesloe awards stars but no sticker, because `shared/stickers.js` has no entry for it.

## Characters

![The cast: the child's cat driver with its buddy, and the seven computer karts on the grid](../games/img/block-kart/cast.jpg)

There are three groups. The two cats come from `shared/cats.js`. The seven computer drivers are animals from `shared/cast/`. The sea life is Cottesloe scenery.

### The kart under every driver

Every kart is a CC0 car-kit model, one of five chosen by kart id modulo five and scaled 3.0 in `VIS` (`visuals.js`). `paintedMaterial` copies the model's colour texture onto a canvas and recolours its colour swatches to the kart's colour, keeping greys, blacks and whites. The pack's own driver is hidden. The wheels turn with speed and the front wheels yaw up to 0.45 radians with steering. A boost flame shows while a kart is boosting. If the models fail to load, a box kart with the same seat is drawn instead (`CAT_SEAT` in `game.js`).

The child's kart colour comes from `KART_COLORS` in `sim.js` (Red, Blue, Green, Yellow, Purple, Orange). The seven computer karts take the five colours the child did not pick, then the two in `RIVAL_EXTRA_COLORS` (pink and light blue). The child's kart has id 2, and the computer karts take ids 0, 1, 3, 4, 5, 6 and 7. The `GRID` array in `sim.js` lists `[id, sideways metres, metres behind the line]` for each kart. The child starts in the middle of the second row.

### Batman (`batman`)

A small black and white cat. `CATS` in `shared/cats.js` gives it a `size` of 0.85, the `double` jump style and a coat palette of near-black, white, a gold eye and a pink nose. `buildCatRound` builds a round three.js cat: a flattened sphere body, four capsule legs on pivot hips with white paws, a tube tail curving up, a big round head with a white muzzle and blaze, cone ears with pink inners and large eyes with a pupil and two sparkles. Batman's legs are black down to the white paws.

### Roxy (`roxy`)

A big tabby and white cat, `size` 1.1 with the `float` jump style, built by the same `buildCatRound` with a different coat: a grey-brown body with dark tabby stripe arcs over the back, white legs up to the hip, a white belly and sides, a thicker tail with three dark rings and a dark tip, a wider white chin and blaze, and a dark forehead "M".

**Where the cats appear.** The child's own cat (`catFor(profile)`, the first playable cat when none is set) drives. The other cat (`buddyOf`) rides on the back at a smaller scale. `VIS.seat` holds both scales and positions. Both are wrapped by `cartoon(..., { rim: true })` from `shared/toon.js` for toon shading, a rim light and an outline. There is no state machine: `animateCatRound` runs an idle head sway and a tail swish every frame. The kart tilts with steering, bobs while it moves and pitches in the air.

### Quokka (`quokka`)

A hunched round brown animal with a pale tummy, `shared/cast/quokka.js`. Skill 0.89, personal lane -4. It sits in the kart at seat scale 1.3. Idle animation: a breathing bob, a tail flick and a blink.

### Toad (`cane-toad`)

A squat wide body with warts, a sulky wide mouth and gold eyes, `shared/cast/cane-toad.js` (its spec name is "Cane toad"). Skill 0.92, lane 4, seat scale 1.5. Idle animation: breathing and a blink.

### Kooka (`kookaburra`)

A cream chest and speckled crown, a brown back and wings with blue flecks, a fanned three-feather tail and a cone bill, `shared/cast/kookaburra.js`. Skill 0.85, lane 0, seat scale 1.1. Idle animation: a tail flick, a head tilt and a blink.

### Emu (`emu`)

Tall: about 4.5 units at scale 1, so its seat scale is only 0.5. A shaggy round body with tufts, long legs, stubby wings, a blue tube neck, a big head with one raised brow and a yellow beak, `shared/cast/emu.js`. Skill 0.94, lane -2, the best of the seven. Idle animation: a sway, a head turn, a wing flap and a tapping foot.

### Goanna (`goanna`)

Low and long with yellow spots, a cone tail and a flicking pink tongue, `shared/cast/goanna.js`. Skill 0.81, lane 2, the weakest, seat scale 0.95. Idle animation: a tail swish, a head turn and tongue flicks.

### Magpie (`magpie`)

A black body with a white nape and shoulder patches, a black and white tail and a pale bill, `shared/cast/magpie.js`. Its model origin is mid-body (`air: true`), so the seat is raised to 1.25 and the scale is 0.85. Skill 0.87, lane -5. Idle animation: a wing beat and a body tilt.

### Bee (`bee`)

A yellow body with two dark stripes, a sting, antennae and see-through wings, `shared/cast/bee.js`. It also hovers (`air: true`), with its seat at 1.4 and scale 1.35. Skill 0.83, lane 5. The wings are transparent, so `bakeCritter` keeps them as separate meshes.

**How the seven are drawn and driven.** The roster is the `AI_NAMES` list in `sim.js`: `{ name, critter, skill, lane }` for each driver. `game.js` builds each animal with `MODULES[critter].build3D(THREE)`, seats it by `VIS.critterSeat` (`visuals.js`) and passes it to `bakeCritter` in `bake.js`. A raw animal is 24 to 80 small meshes, each with its own outline, and seven of them on the grid cost too many draw calls. Baking merges the parts into one body mesh with vertex colours and one outline mesh, so each animal costs two draw calls plus any see-through parts. The pose is frozen; the kart's own bob and lean still move it.

A computer kart's speed is `skill * rubber * curve * mistake`, applied as a cap:

- `lane` is a personal sideways offset plus a slow sine wobble, clamped to 55 per cent of the road's half width, and the centre line near ramps, gaps and bridges.
- Corners slow it by the turn over a look-ahead (`aiCurveSlow`, `aiCurveGain`).
- The rubber band starts at 20 m from the child. It slows a leader by at most 0.22 and speeds up a straggler by at most 0.2, and it stays at least 0.95 once the child has finished.
- A mistake starts every 7 to 16 seconds: speed times 0.55 for 0.7 seconds and a swerve.

On a ring track the computer karts steer along the samples ahead. On Cottesloe, `GraphRace.aiInput` in `graph-race.js` walks the graph, and at each fork a kart takes the side route with probability `aiSideShare` (0.5) once per fork per lap, spreading out across open ground.

### Sharks (`sharks`)

Scenery behind the shark net at Cottesloe. `sharkGeometry` in `shared/places/cottesloe.js` merges a sphere body, a belly, a dorsal fin, a tail, side fins and small eyes into one geometry about 6 m long, coloured from `shared/cast/shark.js`. `seaLife` shows three at scale 1.5, each patrolling north to south behind the net, 40 m each way, with its fin just above the water. `graph-world.js` calls it with the `sharks` positions in `LANDMARKS`.

### Dolphins (`dolphins`)

Scenery offshore at Cottesloe. `dolphinGeometry` merges a body, a belly ring, a beak, a dorsal fin and flukes into one geometry about 3.6 m long, in dark blue with a pale belly. `seaLife` shows three pods at scale 1.6. Each one leaps every 4.5 seconds in an arc, nose up on the way out and down on the way in, and is hidden between leaps. Neither sharks nor dolphins ever touch a kart.

## Features

### The race simulation and laps

`Race` in `sim.js` steps every kart from an input object, with no DOM and a seeded random source, so the unit tests run races in node. `TUNING` holds every number. A race is three laps (`laps`), and a new lap refills the boost bar, shows "Lap 2!" or "Last lap!" and is detected from the sample progress. On a ring track a grounded kart is clamped to the road edge (half width minus 1.0 m) and slides along it. A fall (`fallDepth` below the road) starts `falling` for `fallSeconds`, and the kart then respawns at its last gate at a fixed `respawnSpeed`.

### Steering assist

A kart that never steers must still finish. `sim.js` and `graph-race.js` add four assists, all in `TUNING` or `OPEN_TUNING`:

- Walls: a wall slides the kart along it and nudges its heading, with `wallDrag`, `wallTurn` and `wallTurnMax`.
- Approach: from 20 samples before a ramp until the gap, the nose eases towards the road line (`approachHeadingAssist`) and the kart is pulled towards the centre line (`approachPull`).
- Air: while a kart is airborne, its nose eases to the road line (`airHeadingAssist`) so a jump lands on the road.
- Idle (Cottesloe): with no steering input, `idleAssist` eases the player's nose towards the easy route.

### Boost, coins and the start

- **Boost pads** set `boostT` to 1.5 seconds at `boostMul` times the top speed. `pads.js` draws them with a shader.
- **Coins** have a pick-up radius of `coinRadius` and slide in from `coinPullRadius`. Only the player collects coins. `coins.js` draws them as one instanced mesh with a glow under each, and a coin adds `barCoin` of a full bar.
- **The boost bar** `k.bar` runs from 0 to 1, refilled by `barRefill` on every new lap, and spending it lasts `barSeconds` at `barMul`.
- **Slipstream** (`slipStep`): close behind a kart, roughly straight behind it, for `slipCharge` seconds gives `slipBoost` seconds of boost.
- **Rocket start** (`startPress`): a go press from `rocketEarly` seconds before Go to `rocketLate` after it gives `rocketBoost` seconds of boost. An earlier press is an ordinary start.

### Power-ups

![A Shield picked up: "Shield!" on screen and the shield in the big button](../games/img/block-kart/shield.jpg)

`POWERUPS` in `sim.js` is `spring`, `shield`, `zoom`, `magnet` and `puddle`; `POWERUP_NAMES` holds the display names. A bubble stores one power-up in the kart (`Race.store`), and a press of the big button, Enter, the pad's left bumper, or a double tap on Jump fires it. `makeDoubleTap` detects the second press within `doubleTap` seconds.

Each bubble displays the power-up inside it. `rollBubble` re-rolls a far bubble every `bubbleReroll` seconds and locks it once the child is within `bubbleLock` m, so what the child sees is what they get. `puWeights` leans the random pick by place: karts at the back get more Zoom, the leader gets more Magnet and Puddle, and the last place gets almost no Puddle. Computer karts never get a Magnet. They fire by simple rules in `aiUse` (Zoom on a straight, Spring before a ramp, Puddle with a kart close behind, Shield with a kart alongside or a spinner ahead) or after `aiHoldCap` seconds.

The effects are in `Race.update`: Spring raises the hop and lowers gravity, Shield raises top speed, passes spinners and puddles and nudges nearby karts aside, Zoom raises top speed, Magnet pulls coins in from `magnetRadius`, and Puddle drops a puddle behind the kart that slows another kart for a moment. Durations are `TUNING.puTime`.

`bubbles.js` draws them: a glossy soap-bubble shader (a rainbow rim, a sun highlight and a twinkle) as one instanced mesh, a billboarded icon inside it taken from a five-icon atlas that `useicon.js` draws, a badge over any kart holding a running power-up, the Shield shell, two pulsing Magnet rings out to `magnetRadius`, and up to `puddleMax` puddle meshes. Each power-up has one colour in `BUB.colour`, the same on the bubble and the button. The effect values are in the reference doc's [Power-ups table](../games/block-kart.md#power-ups).

### The fly-over and the countdown

![The fly-over on Sunny Loop: the name sign, a ramp and coins ahead](../games/img/block-kart/flyover.jpg)

`makeFlyover(track, player, short)` in `flyover.js` is pure camera maths over the track's main line, so it works for ring tracks and for Cottesloe's main ribbon. It returns a list of cuts, each with a duration and an `at(u, pos, look)` function:

1. A low pass 20 m to the side, from 30 per cent of the lap, for 1.6 seconds.
2. A high orbit of 0.62 times the track's size, for 1.6 seconds. The `short` form, used inside the Trophy race, leaves it out.
3. A swoop from 46 m behind and 34 m above the line down to the chase spot, for 1.5 seconds.

`FLY` holds the numbers, and an ease curve joins the cuts. A sign card shows the track name, and a key press, tap or pad button skips to `beginCountdown`.

![The countdown at 2, under the finish arch, with the other karts round the child's](../games/img/block-kart/countdown.jpg)

The countdown counts 3, 2, 1 and then "Go!" with a soft glass tick on each number and a xylophone note for Go. `race.go()` is called on Go, and `finish.js` draws the arch over the start line.

### The Trophy race and standings

![After race 1: the totals, with the points just won](../games/img/block-kart/standings.jpg)

`cup.js` is pure logic. `newCup` makes a record over all three track indexes. After each race `raceOrder` lists the karts over the line in order and then the rest by how far they got, `award` adds `TUNING.cupPoints` for each place and moves the round on, `standings` sorts by total with ties broken by the finishing place in the most recent race, and `cupDone` ends the cup after three rounds. `game.js` shows the standings card after rounds one and two and the trophy card after round three.

![The end of the Trophy race: a gold trophy and the top three](../games/img/block-kart/trophy.jpg)

`trophyFor(place)` gives `gold`, `silver` or `bronze` for the top three and `null` otherwise, and `betterTrophy` keeps the best of two. The trophy is one SVG shape in `index.html`, coloured through CSS variables for each metal. Fourth place and below see a smiling star instead. The best trophy is saved on the profile through `profiles.setGameData('kart', ...)`, and a worse one never replaces it. Each cup race uses the short fly-over.

### Results, stars and stickers

![The results card: first place, the time and the coins collected](../games/img/block-kart/results.jpg)

On the child's `finish` event, `handleEvents` plays the finish bell (the `kart.fanfare` cue), bursts confetti and calls `levelDone({ stars, sticker })` with 3 stars for first, 2 for second and 1 for any other place, and the sticker `kart-<track id>`. First place also awards `kart-win`. `shared/stickers.js` has `kart-sunny`, `kart-zigzag` and `kart-win`, so Cottesloe awards stars only. The child's kart then switches to `auto` while the others finish. After 1.6 seconds the results card shows the place, all eight karts in order, the race time and the coin count.

### The menu

![The menu: six colours and three tracks, with the controls line under the buttons](../games/img/block-kart/menu.jpg)

The colour swatches come from `KART_COLORS` and the track tiles are drawn by `drawTrackTile` in `tiles.js`, so the menu has no picture files. The controls line is built by `helpFor` in `help.js` from the last input device used and the Auto go setting. The speed and Auto go are not on the menu; they are per-child settings. See the reference doc's [Controls](../games/block-kart.md#controls) for the key map.

### Input

`game.js` holds a `KEYMAP` (arrows and WASD, Space to jump, Enter to fire, Shift to boost), five touch buttons plus the big power-up button, and the pad through `shared/input.js`. With Auto go on, throttle is always 1 and the touch GO button reads SLOW. Steering eases towards its target. A fall holds back any press until the kart respawns.

### Speed class

`TUNING.speedClass` holds `slow`, `fast` and `super` as multipliers on every kart's top speed and acceleration, the computer karts' too, so the race stays as close at each speed. `makeRace` takes the child's `kart.speed` setting.

### Speed effects and particles

`speedfx.js` turns how far a kart is over its top speed into a 0 to 1 strength (with a floor while boosting). That one value drives white speed lines from the screen edges, four streaks behind each kart, and the field-of-view widening. `Particles` in `visuals.js` is a pool of 600 sprites for coin sparkle, boost trails, sand puffs on Cottesloe's open sand, dust in hard turns, splashes in the shallows and lap and finish bursts. `Quality` in `visuals.js` steps the detail down (pixel ratio 1, then a smaller shadow map, then no shadows) when the frame rate stays under `VIS.minFps` for 2 seconds.

### Sounds

`sounds.js` is the sound bank: recorded CC0 takes for the count, Go, coins, far coins, boost, whoosh, hop, land, bonk, gate, pop, the five power-ups, splash and the finish bell. `audio.js` wraps it in `GameAudio` and plays them through the shared engine in `shared/sound/`. The engine hum is a live synth, a sawtooth and a square wave through a low-pass filter, whose pitch follows speed and boost. The listener sits at the camera, so a computer kart's coin comes from where that kart is. Mute, music and the two volume sliders are the shared `ltw.mute`, `ltw.music`, `ltw.effectsVolume` and `ltw.musicVolume` keys; Block Kart plays no music. The game calls the voice module at several points, but no voice lines are rendered, so nothing is spoken.

### Save data

The race itself keeps nothing. With a child picked, the profile keeps the best trophy, the speed and Auto go, plus stars and stickers. The kart colour, the track, race times and coin counts are not saved. With no child picked nothing is saved at all. See the reference doc's [Save data](../games/block-kart.md#save-data).
