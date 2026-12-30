# Pebble Isle: how it is built

Pebble Isle is a three.js scene on one WebGL canvas, with DOM overlays for the hand button, hearts counter, pickers, boards and the picture book. The entry file is `games/village/game.js`, loaded by `games/village/index.html`. All rules live in plain modules with no DOM and no three.js (`sim.js` and the other `*sim.js` files), so node tests can run them. Everything on screen is built in code. Each island has a handmade look of its own (`looks/`): clay, pressed paper, felt or painted wood. With `?look=old` the game falls back to plain primitives in the shared toon look, with a handful of CC0 nature models for trees, rocks, bushes, flowers, mushrooms and grass. The game imports the shared cats, cast, world (top bar and play clock), input, profiles, settings, stickers, voice, toon and sound modules from `shared/`.

For settings values, controls and the storyboard, see [the Pebble Isle reference doc](../games/pebble-isle.md).
Back to [the developer docs](README.md).

## Contents

- [How it is built](#how-it-is-built)
- [Levels](#levels)
- [Characters](#characters)
- [Features](#features)

## How it is built

### Files

All files are in `games/village/`. The game is split by job: rules, island data, wiring and drawing.

| File | Role |
|---|---|
| `index.html` | The page: one canvas, the loading picture, the home link and the hand button. |
| `loading.css`, `loading/` | The loading picture: both cats in the clay boat, moved by CSS alone, shown until the island stands. |
| `style.css` | The HUD, pickers, boards, bubbles and the book. |
| `game.js` | The renderer, the main loop, island loading, input, camera, save and the test hook. It calls a `makeX(ctx)` module for each system. |
| `sim.js` | `TUNING`, `ISLANDS`, the `Walker`, target picking, the pocket, garden, sleep, the boat, the save blob and `migrate`. |
| `islands/home.js` | Home Isle: outline, props, garden beds, docks, present spots, bug perches. |
| `islands/stable.js` | Stable Isle: the paddock, the trail and its logs. |
| `islands/village.js` | Critter Village: seven huts, the swap stall, the pond and the café's teapot. |
| `islands/games.js` | Games Isle: the plaza, four stations and the wooden whale. |
| `islands/house.js` | The house downstairs, an indoor scene. |
| `islands/upstairs.js` | The house upstairs, an indoor scene. |
| `islands/cafe.js` | The café on Critter Village, an indoor scene. |
| `islands/whale.js` | The wooden whale on Games Isle, an indoor scene. |
| `islands/press.js` | The press house on Stable Isle, an indoor scene. |
| `islands/reef.js` | The reef: its outline, dock and planting spots. |
| `horsesim.js` | The horse's wander, care actions, brushing and saddle. |
| `ridesim.js` | The trail ride, rosettes and bunting. |
| `housesim.js` | Chores, bedtime, laundry, cooking and the jigsaw rules. |
| `critsim.js` | Residents, requests, the swap stall and decorating rules. |
| `cafesim.js` | The café: the pot, the dish, who eats, the patterns and the bubbles. |
| `whalesim.js` | The whale: what is carried in, the drum and the rides. |
| `presssim.js` | The press house: the bed, the jumps, the sheet and where it hangs. |
| `reefsim.js` | The reef: a coral for each finished board, planting and the tune. |
| `visitsim.js` | A friend sails home with the cat: who comes, when, and what it gets up to. |
| `gamessim.js` | The four games' rules and `roundDone`. |
| `storysim.js` | The story: the letter, the beats and their jobs, the reading level, where the Queen is. |
| `story/index.js`, `story/ch3.js` | The chapters as data: beats, jobs and the lines at four reading levels. |
| `todaysim.js` | The daily board and presents. |
| `booksim.js` | Bug drawing, the net and the book's pages. |
| `soundscape.js` | The surface under the cat and the ambience beds for a place. |
| `words.js` | Short labels for readers (year 1 and 2). |
| `horse.js` | Draws the horse, its saddles and the coat icons. |
| `stableprops.js` | Draws the barn, trough, fence, trail and other Stable Isle props. |
| `villageprops.js` | Draws the huts, stall and furniture icons. |
| `gamesprops.js` | Draws the plaza, tables, stand, pebble path and pier. |
| `houseprops.js` | Draws the downstairs house props. |
| `upstairsprops.js` | Draws the upstairs props. |
| `decorprops.js` | Draws the furniture pieces a child places. |
| `dock.js` | Draws the docks and boats. |
| `housegame.js` | Wires the downstairs chores. |
| `upstairsgame.js` | Wires the bath, teeth, laundry, nap and gates. |
| `pawsgame.js` | Wires muddy paws, prints and the broom. |
| `villagegame.js` | Wires the residents, their requests and moving in. |
| `whalegame.js`, `whaleprops.js` | Wire and draw the wooden whale. |
| `pressgame.js`, `pressprops.js` | Wire and draw the press house. |
| `reefgame.js`, `reefisle.js`, `reefprops.js` | Wire the coral picker and the reef island, and draw the corals. |
| `cafegame.js`, `cafeprops.js` | Wire and draw the café. |
| `visitgame.js` | Wires the friend who comes to stay. |
| `storygame.js` | Shows the story: the letterbox, the Queen, the hats and the gift. |
| `speechui.js` | The story's words on screen, and the device's voice reading them. |
| `makers.js` | Draws the Queen of Feltland and her hats. |
| `arcadegame.js`, `arcadeprops.js` | Wire and draw the arcade machine. |
| `opengame.js` | The short show when an island or a room opens. |
| `villagefun.js` | What each neighbour does with odd gifts, and the pond. |
| `taps.js` | Works out what a tap on the island means. |
| `swapgame.js` | Wires the swap stall and its cat. |
| `decorgame.js` | Wires placing, turning and lifting furniture. |
| `gamesgame.js` | Wires the Games Isle stations and rewards. |
| `fishgame.js` | The fishing scene on the pier. |
| `ridegame.js` | Wires the trail ride. |
| `stallgame.js` | Wires the stall board and bunting. |
| `boardgame.js` | Wires the day's job board. |
| `presentgame.js` | Presents, what the cat wears, the playground. |
| `bookgame.js` | The bugs, the net and the book's stand. |
| `houseui.js` | Recipe and routine screens. |
| `todayui.js` | The job board screen. |
| `bookui.js` | The picture book screen. |
| `careui.js` | Dusty and soapy patches and the bond meter. |
| `boatui.js` | The hearts-needed bubble over the boat. |
| `pairsui.js` | The pairs board. |
| `sortui.js` | The sorting board. |
| `patternui.js` | The pebble pattern board. |
| `jigsawui.js` | The jigsaw board and its picture. |
| `picker.js` | The shared row of pictures a child chooses from. |
| `looks/` | The handmade look of each island. See [The handmade looks](#the-handmade-looks). |
| `audio.js` | `sfx.*` calls and the sound bank setup. |
| `sounds.js` | The sound bank: ids, takes and repeat gaps. |

### State and the main loop

All per-child state is one plain object: `state = migrate(profiles.gameData('village'))`. `migrate` in `sim.js` is the only way in. It never throws and gives every damaged or missing field its default. The save version is `SAVE_VERSION` (11), and each later version added fields (garden, islands reached, horse, house, village, games, today, book, then the basket's daily hearts and the openings shown) so older blobs load as a fresh start for the new part. The café, whale, press house, visit, reef and story were added without a new version: a blob without them starts them empty, except the reef, which gets a coral for each present already opened.

`frame(now)` in `game.js` runs once per animation frame:

1. Poll the controller.
2. `ltw.frame()` from `shared/world.js` ticks the play clock, which rests while the book is open.
3. Turn keys or stick into a walk. The horse is animated before the cat, because it is a solid.
4. `Walker.step` moves the cat. The one action button runs `pickTarget(cat, activeThings(), T)` and then `act(t)`, which hands the target to each system's `act()` in turn.
5. Pick up fruit, apply the cat's hop and squash, step each system, then aim the camera.

### Loading a level

`loadIsland(id, at)` in `game.js` builds a scene from the island's data file:

1. `unloadIsland()` disposes the old scene.
2. `tuningFor(data)` merges the island's `shape` (`ISLAND_R`, `WOBBLE`, `BEACH`, `START`) over `TUNING`.
3. `buildTerrain()` makes the sea, shallows, foam, a sand slab and a grass slab. The outline is `edgeR(angle) = ISLAND_R * (1 + sum of a * sin(n * angle + p))`, one term for each entry in `WOBBLE`.
4. `addHorse()` runs if the island has a `paddock`.
5. `village.arrive()` moves the first resident in on the first visit.
6. A `Walker` is made on `walkLayout()`: the island layout plus the horse, residents, furniture and locked gates as solids.
7. `placeProps` builds each layout entry. A prop `kind` is built by the `CODE_KINDS` table first, then the indoor floor's code kinds, then a nature model, then a placeholder.
8. Props pop in, `checkToday()` runs and the Friends page of the book is updated.

The five indoor scenes (`house`, `upstairs`, `cafe`, `whale`, `press`) load the same way. An indoor scene's `out.to` names the island its front door leads to (Home Isle when it has none). Their `ROOM` makes the floor a rectangle (`settle` and `inside` in `sim.js`), and the camera is fixed to fit it.

### The test hook

When the page URL has a `test` parameter (`?test=1`), `game.js` sets `window.__village`. It is mostly read-only getters: `state` (a copy of the save), `island`, `things`, `target`, `walker`, `horse`, `care`, `ride`, `village`, `games`, `book`, `today`, `house`, `upstairs`, `cafe`, `visit`, `need`, `sailing`, `popped`, `modelsReady`. A few calls change things so a script can reach a state: `loadIsland(id)`, `setHearts(n)`, `setDay('YYYY-MM-DD')`, `setGarden(g)`, `setBasket(b)`, `pressAct()`, `openToday()`, `openBook()`, `moveBug(kind, x, z)`, `setStory(story, dish)`. `?test=1&day=YYYY-MM-DD` overrides the real day for today's board. The unit tests are `tests/village*.test.mjs`, and `tests/village.mjs` is the browser bot. `?look=old` turns the handmade looks off, `?story=0` leaves the story out, and `?read=listen`, `sound`, `read` or `story` fixes the reading level.

### Save keys

- The island is one blob on the child's profile under `ltw.profiles`, game id `village`, saved by `persist()`, which calls `saveOnly()` and then `profiles.setGameData`.
- `TUNING.SAVE_MS` saves the cat's place while it walks, and a save also runs when the page is hidden. It writes nothing if the profile changed since the page opened.
- Sound on or off is `ltw.mute`, music on or off is `ltw.music`, the two volume sliders are `ltw.effectsVolume` and `ltw.musicVolume`, the play clock is `ltw.clock` (per child), and the "Open every level" setting is `levels.openAll` on the profile.
- With no child picked, nothing is saved.

## Levels

Pebble Isle has no level list in the Sky Hop sense. Its places are islands, and each is one data file in `games/village/islands/`: `{ id, shape, layout, perches, ... }`. `ISLANDS` in `sim.js` maps ten ids to those files. The `layout` is a list of props, each with a `kind` (which builder draws it), a position `x` and `z`, a radius `r`, a yaw `a`, a scale `s`, and for things the cat can use an `act` (what the button does), a `group`, and sometimes `fruit`, `to` or `solid`. The four mini-games are a separate list, `GAMES` in `sim.js`, played at stations on Games Isle.

The design pattern is one new idea for each place: Home Isle teaches walking, fruit, the garden, sleep and the boat; Stable Isle one horse and its care; Critter Village counting and errands; Games Isle four small games; the reef a place the child plants; the house chores and a bedtime routine. Stable Isle, Critter Village and Games Isle open by hearts (`TUNING.ISLAND_HEARTS`, never spent), the reef by finished job boards, and the shared layout rule `spaciousFaults()` in `sim.js` keeps activity spots `SPOT_GAP` apart, solid scenery `SPOT_CLEAR` away from them, and every spot within `WALK_MAX_S` seconds of the start. For the hearts needed to open each place see [the reference doc's settings](../games/pebble-isle.md#gameplay-settings).

### Home Isle (`home`)

![The target ring on a pear tree, with a full row of fruit in the pocket](../games/img/pebble-isle/fruit.jpg)

The first place, always open. It introduces walking, shaking fruit trees, the pocket, the basket, the garden, sleep, the boat and the house door. `islands/home.js` has the largest island (`ISLAND_R` 42, start at the front of the house).

- **Trees:** four fruit trees (`act: 'shake'` with a `fruit` field: two apple, one orange, one pear) among plain trees, rocks, bushes, flowers, mushrooms and grass.
- **House group:** the `house` (drawn by `buildHouse` in `game.js`), the `door` (`act: 'door'`), the `basket` (`act: 'basket'`) and the `jobSign` (`act: 'jobs'`).
- **Garden:** `bedProps()` makes two beds of six `soil` squares (`act: 'plant'`), ids `a1` to `a6` and `b1` to `b6`. The cat walks over them.
- **Docks:** three `kind: 'dock'` props, drawn by `dock.js`, with `to` set to `stable`, `village` and `games`.
- **Later props:** the `PRESENTS` spots for the present box, the windmill and the swing and slide are built only when the save says so.
- **Bug perches:** five flowers and two small rocks (`PERCHES`).

### Stable Isle (`stable`)

![Brushing the grey horse, with the bond meter above the stable](../games/img/pebble-isle/care.jpg)

One horse to care for, with care steeper step by step (hay, treat, water, brush, wash, muck), then a saddle and a ride unlocked by bond. `islands/stable.js` has a bean-shaped outline and a `PADDOCK`, a round yard of radius 6.5.

- **The yard:** `paddockProps()` makes two fence arcs of solid posts that leave the barn doorway open. The `stable` barn, `trough` (`act: 'trough'`), `washTub` (`act: 'sponge'`), `strawBed` with three `muckPile` props (`act: 'muck'`), a `barrow`, the `saddleStand` (`act: 'saddle'`) and the `stallBoard` (`act: 'board'`) are all in the `paddock` group. The `hayStore` (`act: 'hay'`) stands apart.
- **The horse is not in `layout`.** `addHorse()` in `game.js` spawns it from `data.paddock` as a live solid and a target for the button. `paddock.aside` is where it stands while the stall is dirty.
- **The trail:** `TRAIL` has a looped Catmull-Rom `points` path round the island that starts and ends in the yard, a `width` and three `logs`. `stableprops.js` draws the `trail` and `trailLog` kinds.
- **Perches:** two flowers, a grass tuft and two old logs (`OLD_LOGS`).

### Critter Village (`village`)

![A neighbour's request: two apples, with the friendship meter below](../games/img/pebble-isle/errand.jpg)

Counting and friendship. Each neighbour asks for a few pictured things, errands fill a meter, and a full meter moves the next neighbour in. The swap stall turns fruit into furniture. `islands/village.js` has seven `HUTS`; `homes()` makes a solid `hut` and a `resident` (`act: 'critter'`) for each. A hut shows a fenced plot and a heart sign until its neighbour moves in. The `swapStall` (`act: 'swap'`), the pond, the café's teapot and a return `dock` complete the island, and three flowers are bug perches.

### Games Isle (`games`)

![Games Isle: the pairs table, the pebble pattern stone and the sorting stand around the plaza (the fishing pier is off to the east)](../games/img/pebble-isle/games-isle.jpg)

Four small games, one station each, with open grass between them (the spacious rule applies). `islands/games.js` has a round `plaza` and four stations in their own groups: `pairsTable` (`act: 'pairs'`), `sortStand` (`act: 'sort'`), `pebblePath` (`act: 'pattern'`) and the `pier` (`act: 'fish'`, off the east beach). The island is a little wider east to west for the pier. The [wooden whale](#the-wooden-whale-whale) and the [arcade machine](#the-arcade-machine) stand at its edges. It has no `perches`, so no bugs live here. The next four sections are the games.

Each game has a ladder of `SIZES` in `TUNING.GAMES`. `RUNGS` says where a child's age band (`young`, `old`) starts on it and the furthest it goes. `roundDone` moves the child up a rung every `GROW_EVERY` finished rounds and keeps it in the save (`games.size`); `sizeOf(state, game, level)` gives the size to deal.

### Pairs (`pairs`)

![Pairs: two tomatoes found, four cards still face down](../games/img/pebble-isle/pairs.jpg)

Turn over two cards to find matching pictures. The rules are the `Pairs` class in `gamessim.js`; the board is DOM cards with a paw on the back, built in `pairsui.js`. Pictures are drawn from nine kinds (`KINDS`). `TUNING.GAMES.BAND` maps the child's level to a `young` or `old` band: a child starts at 6 or 12 cards, with a face-up preview for the young band only, and a wrong pair that turns back after a pause. Wrong moves cost nothing.

### Sorting (`sort`)

![Sorting: six fruit and vegetables over red, yellow and green baskets](../games/img/pebble-isle/sorting.jpg)

Put each thing in the right basket. `Sort` in `gamessim.js` is one round of three or four baskets, two things for each, and `SortGame` plays a size's list of rounds: `colour` only at first, then `shape`, then `count`. A colour round has three pictures of each colour. A shape round uses round, long, star and triangle shapes, each a different tint so colour does not help. A count round uses baskets of one to four dots. The board is `sortui.js`. The whole list is one board and one reward.

### Pattern (`pattern`)

![Pebble pattern: the row to copy on top, two pebbles placed](../games/img/pebble-isle/pattern.jpg)

Copy a row of coloured pebbles from a tray. `Pattern` in `gamessim.js` builds a row of 3 to 7 pebbles in 3 or 4 colours, by size, from the kinds red, blue, yellow and green. No two neighbours match, and the tray holds one of each colour. `PATTERN_UI.pebbles` in `patternui.js` gives each colour its own white mark (dot, stripe, ring, triangle), so colours that look alike can be told apart. A wrong pebble bounces back.

### Fishing (`fish`)

![Fishing: the float dips as a fish bites](../games/img/pebble-isle/fishing.jpg)

The only mini-game shown in 3D. `Fishing` in `gamessim.js` is a state machine: idle, wait, bite, then landed or gone. The wait is a random time between `WAIT_MS` bounds, the bite window is the size's `win`, and a missed fish swims off and the next sets out after `AGAIN_MS`. A round is the size's `round` fish. `fishgame.js` draws the scene on the pier: the cat trots out, a rod, a float and fish shadows. A landed fish goes on the book's Fish page even if the child leaves the round.

### The house, downstairs (`house`)

![The toys out of their tubs, ready to tidy](../games/img/pebble-isle/toys.jpg)

Chores and the bedtime routine, as a cut-away dollhouse reached through Home Isle's door. `islands/house.js` is an indoor scene (`indoor: true`): `ROOM` is a fixed rectangle, the bedroom is on the left and the kitchen on the right, and a part wall of solid posts runs from the back and is open at the front. All props are drawn by `houseprops.js`: the exit door, the cat's bed, lamp, bookshelf, wardrobe, chest, three toy tubs (`bin-red`, `bin-blue`, `bin-yellow`), the stove, counter, sink, rack, table, stairs, broom and the book's stand. `TOY_SPOTS` has eight places where tipped-out toys land, and `DECOR` has six floor squares for furniture. The camera `cam` is fixed to fit the whole floor. The rules are in `housesim.js` and the wiring in `housegame.js`.

![Cooking: chopping at the counter](../games/img/pebble-isle/cooking.jpg)

### The house, upstairs (`upstairs`)

![The bath: scrubbing the bubbles off the cat](../games/img/pebble-isle/bath.jpg)

Three rooms in a row: living (left), laundry (middle) and bathroom (right, above the kitchen). `islands/upstairs.js` lists them in `ROOMS` (`living`, `laundry`, `bath`). The cat arrives beside the stairwell (`WELL`) and the stairs open with the first room. Each locked room has a low baby gate (`GATES`): its posts are solid only while it is locked (`gateSolids` in `housesim.js`), and a press on it shows the hearts needed. The bathroom has a `bath` (`act: 'bath'`) and a `basin` (`act: 'teeth'`); the laundry has a `washer`, `hamper` (both `act: 'washer'`) and `airer`; the living room has a `sofa` (`act: 'nap'`) and a `coffeeTable` (`act: 'jigsaw'`). The scene is wired by `upstairsgame.js`, and its two floor squares for furniture are merged with the downstairs ones in `DECOR_SQUARES`.

### The café (`cafe`)

![The café: a neighbour in stripes, and the bubbles under the ceiling](../games/img/pebble-isle/cafe.jpg)

Cooking with no wrong answer, inside a giant teapot on Critter Village. `islands/cafe.js` is an indoor scene with a `cafePot` (`act: 'pot'`), a shelf, and four `cafeTable`s (`act: 'feed'`): three for the neighbours (`seat` 0 to 2) and one for the cat. The rules are in `cafesim.js`. `larder` lists what can go in: the shelf's fruit, which is free and never runs out, and the crops the child holds, which are used up. `drop` puts one in, `serve` makes the dish after the stirring, and `eatDish` gives it to someone. `dishLook` reads the dish: the first thing is its colour, the second its pattern, a third its second colour. `shared/wear.js` paints that pattern over the eater's own coat, whatever the coat is made of, until the next sleep. Each dish leaves a bubble in one of the `slots` under the ceiling; `TUNING.CAFE.BURPS` is how many stay. The wiring is `cafegame.js` and the drawing `cafeprops.js`.

### The wooden whale (`whale`)

![Inside the whale: the tongue slide with water on it, the drum and the ladder up the rib](../games/img/pebble-isle/whale.jpg)

An indoor playground in a pull-along wooden whale on Games Isle. `islands/whale.js` is an indoor scene with three rides: `tongue` (`act: 'slide'`), `drum` (`act: 'drum'`) and `ladder` (`act: 'climb'`, up the rib and out of the blowhole). Outside stand a pump, a crate of apples and a ball box (`act: 'carry'`, in `islands/games.js`), and what the cat carries in changes the room until the next sleep: with water the tongue is a flume, with an apple the whale giggles, and with a ball the marble run starts. The rules are in `whalesim.js`: `pick` and `bring` move the thing, `Bounce` is the drum (each press in the air throws the cat one step higher in `TUNING.WHALE.BOUNCE`), and `Track` runs a ride along a list of points. `rode` pays the first ride of each day. The wiring is `whalegame.js` and the drawing `whaleprops.js`.

### The press house (`press`)

![The press house: the flower press in the middle, with the boat, the horse and the stable to dress](../games/img/pebble-isle/press.jpg)

Paper-making with no wrong answer, on Stable Isle. `islands/press.js` is an indoor scene with the `press` (`act: 'press'`) and three models (`act: 'hang'`): the boat, the horse and the stable. The rules are in `presssim.js`. `lay` puts a thing from the shelf on the bed, `squash` counts the cat's jumps (`TUNING.PRESS.JUMPS`), and the sheet that comes out takes its large print from the first thing and its small print and paper colour from the second (`paperLook`). `hang` puts it on a model, and the real sail, blanket and stable walls wear it on every island until another sheet takes its place. One heart a day comes from hanging a sheet. The wiring is `pressgame.js` and the drawing `pressprops.js`.

### The reef (`reef`)

![The reef island: corals planted on the sand, with the dock at the front](../games/img/pebble-isle/reef.jpg)

A small sandy island that the child's finished job boards build. The rules are in `reefsim.js`. Each finished board becomes one coral: `choices` offers one for each job on that board, with its shape set by the kind of job (`TUNING.REEF.SHAPE`) and its material by the island (`TUNING.REEF.MATERIAL`), and `choose` puts the picked one in the boat. `dropAll` lays it on the sea floor at the next crossing. With `TUNING.REEF.RISE` pieces down, `risen` is true and the dock to the island comes up on Home Isle.

`islands/reef.js` holds the planting `spots`, ordered so that any number of corals is spread over the whole island. On the island, `plant` and `lift` move a coral, and on a full island the one that makes way stands in the shallows (`at: 'sea'`). `tune` plays a coral and then its nearest neighbours, one note for each of the six colours. The count of pieces is never shown, nothing fades or is taken away, and the reef pays no hearts. The wiring is `reefgame.js` (the picker and the boat) and `reefisle.js` (the island); the drawing is `reefprops.js`.

### Visiting friends

![A kookaburra come to stay, bouncing on the sofa with the cat](../games/img/pebble-isle/visit.jpg)

The rules are in `visitsim.js`, the show in `visitgame.js`. `startSail` in `game.js` calls `invite`, which picks the next friend and the next of `SCENES` in turn. The friend rides in the crossing (`looks/voyage.js`, `rider`), follows the cat's path on Home Isle, and in the house runs its scene from `SHOWS`. A scene with a `host` (`bed`, `bath`, `sofa`) borrows that furniture: the first press there joins in, and then the furniture works as usual. `joinIn` pays the heart. `state.visit` keeps the visit, and `sleep` and `sailTo` end it. To add a scene, add its id to `TUNING.VISIT.SCENES`, its place to `SCENES` and its show to `SHOWS`; `tests/village-visit.test.mjs` checks that it stands on open floor.

## Characters

![Three of the neighbours at their huts in Critter Village](../games/img/pebble-isle/cast.jpg)

Characters come from three places: the two cats in `shared/cats.js`, the seven neighbours in `shared/cast/`, and the horse, bugs and fish drawn in this folder. Everything is built from primitives and passed through `cartoon()` in `shared/toon.js`, which adds soft banded shading, an outline of constant width in pixels and (for the cat and the fruit) a rim light.

### Batman (`batman`)

A small black cat with white socks, belly and muzzle. `buildCatRound(THREE, id)` in `shared/cats.js` builds it from squashed spheres: a big head with cone ears (pink inner ear), layered shiny eyes, white paws, a thin black tail as a tube, and a thin white blaze. `animateCatRound` runs its walk. In Pebble Isle the cat is wrapped in `cartoon(..., { rim: true })` and scaled by `VIS.catScale`. `catFor(child)` picks the child's cat and defaults to `batman` when no child is picked. The `Walker` class in `sim.js` moves it: stick or tap target, acceleration and braking, a turn rate and a top speed. It hops with each stride, breathes when idle, and shakes its head for a full pocket or a closed boat. Presents add a bobble hat and scarf (`presentgame.js`). It is in every scene.

### Roxy (`roxy`)

A larger tabby cat with white belly, chin and legs, built by the same `buildCatRound`. The differences are a brown-grey coat, three dark stripe arcs on the back (torus segments), a forehead "M" of dark marks, and a thick ringed tail with a dark tip. It walks and acts the same way as Batman, and appears in the same places. The cat behind the swap stall counter is the other one: `swapgame.js` builds `buddyOf(catFor(child))`, so a child who plays Roxy meets Batman there, and the reverse.

### Quokka (`quokka`)

The first neighbour to move in. `shared/cast/quokka.js` exports a `spec` (id, name and a `palette`) and `build3D(THREE)`. It is a low, hunched, sitting animal in brown, with haunch and shoulder spheres, a pale tummy, forepaws held in front, a two-capsule tail, a short muzzle, big round ears, blush cheeks and a torus smile. It idles with a body bob, head tilt, tail flick and blink. Its hut roof is red-orange and its sticker is `village-quokka`.

### Kookaburra (`kookaburra`)

The second neighbour, who moves in after the quokka's second errand (`TUNING.VILLAGE.MOVE_IN`). `shared/cast/kookaburra.js` builds a cream body and head, a brown back, wings with blue flecks, a fanned barred tail of three feathers, a speckled crown, an eye stripe and a two-cone bill. It idles with a tail flick, head tilt and blink. Its hut roof is blue and its sticker is `village-kooka`.

### Emu (`emu`)

The third neighbour. `shared/cast/emu.js` builds a big shaggy body of cone tufts, long knobbly three-toed legs, stubby wings, a blue tube neck, a round head, a yellow beak and one raised brow. It idles with a sway, head turns, wing flaps and a foot tap. Its hut roof is green and its sticker is `village-emu`.

### Kangaroo (`kangaroo`)

The fourth neighbour. `shared/cast/kangaroo.js` builds it up on its big feet with a joey in its pouch. Its hut is ochre and its sticker is `village-roo`. It juggles the things it is given for an odd wish.

### Magpie (`magpie`)

The fifth neighbour. `shared/cast/magpie.js` builds it in mid swoop for other games; `perch()` in `villagefun.js` folds the wings and stands it on two legs. Its hut is dark grey and cream and its sticker is `village-magpie`. It sorts what it is given by colour.

### Goanna (`goanna`)

The sixth neighbour. `shared/cast/goanna.js` builds a long low lizard with a flicking tongue. Its hut is teal and its sticker is `village-goanna`. It balances what it is given on its back.

### Swan (`swan`)

The seventh neighbour. `shared/cast/swan.js` builds a black swan with a red bill. Its hut is lilac, its sticker is `village-swan`, and it floats what it is given on its pond.

All seven residents are listed in `TUNING.VILLAGE.RESIDENTS` in move-in order, and `villagegame.js` builds each with `MODULES[id].build3D(THREE)` from `shared/cast/index.js`. Each is scaled to a height in `VILLAGE_VIS.heights`, stands on a round porch at its hut door, turns to the cat when it is within `faceNear`, runs its own `userData.tick(t)` for the idle, hops twice on a thank-you and wears a request bubble. The rules are in `critsim.js`: `nextRequest` picks the next wish (from that neighbour's `WISHES` list) that the child can make, and `REQ_BY_LEVEL` sets how many things to ask for (more for older children, who also get a second kind on every other errand). `handOver` takes from the basket and then the pocket. A finished errand gives a heart, a star and a friendship point; a full meter gives the sticker. The next neighbour moves in after `MOVE_IN` errands for the one before it. A half-filled request waits as long as it takes.

### The Queen of Feltland

![The Queen of Feltland, a small sheep in a crown, beside the cat](../games/img/pebble-isle/queen.jpg)

A sheep whose wool is the felt, and the Maker in the first story. `buildQueen()` in `makers.js` sculpts her fleece from many small curls melted together (`shared/sculpt.js`), with a dark face, sideways ears, heavy eyelids and a gold crown. `puffQueen(g, k)` sets how much wool she has, from 0 to 1. Her crown never shrinks with her: on a small Queen it slips over one eye. Below half, she shivers. `wearHat` puts on the felt hat, the bucket or the cake, and the crown waits on her back meanwhile. `puff(state)` and `makerAt(state, 'queen')` in `storysim.js` say how puffy she is and which island she is on.

### Horse

![The coat picker: six horse faces to choose from](../games/img/pebble-isle/coat.jpg)

The horse is drawn in `horse.js`, not in a shared registry. `buildHorseRound(coat)` makes a round toon horse in the same style as the cats: squashed spheres for barrel, neck, head and muzzle with a white blaze, four capsule legs pivoting at the hips with a sock and a hoof, a tube tail, a mane of four spheres, ears and big dark eyes. The six coats are `COATS` in `sim.js` (chestnut, bay, grey, black, palomino, pinto) and their colours are in `HORSE_VIS.coats`: grey and pinto add patches. `coatIcon(coat)` draws each coat as an SVG face for the picker. `buildSaddle(id)` builds a cloth, a seat with raised front and back, and stirrups in one of four `SADDLES` (red, blue, green, purple). `animateHorseRound` swings the legs in diagonal pairs and adds breathing, eating, nuzzling and rubbing poses, a tail swish and an ear flick.

Behaviour is `Horse` in `horsesim.js`. It ambles to random points in the paddock, rests between walks, and turns on the spot before it sets off. Within `NEAR` of the cat it stops and turns to it. When called to the trough it walks there and drinks. While the stall is dirty it stays at `paddock.aside`. It is a solid the cat walks round and a target for the button. Only the coat is saved, not its position. `horseAction()` in `sim.js` chooses the one right action for a press, in order: coat picker, hay, wash or rinse, treat, brush, then ride or nuzzle. It appears on Stable Isle only, and a bow from a present is added by `presents.dressHorse`.

### Bugs

Six bugs live on the islands, listed in `TUNING.BOOK.BUGS` in `sim.js` with the island and the kind of prop each sits on. They are built in `bookgame.js` by one `buildX` function each, and drawn larger than life (a `BOOK_VIS.size` of 1.6 to 2.1) so one on a flower reads from the usual camera.

| Bug | Where it lives | How it is drawn |
|---|---|---|
| Ladybird (`ladybird`) | Home Isle, on a flower | A red dome shell with dark spots and head. |
| Butterfly (`butterfly`) | Home Isle, on a flower | Blue and purple wings with yellow dots, hovering and flapping. |
| Snail (`snail`) | Home Isle, on a rock | An orange swirled shell on a green body with eye stalks. |
| Grasshopper (`grasshopper`) | Stable Isle, on a flower or grass | A green body and legs, hopping at intervals. |
| Beetle (`beetle`) | Stable Isle, on a log | A blue shell with a sheen, gold dots and a small horn. It wanders along its log. |
| Dragonfly (`dragonfly`) | Critter Village, on a flower | A teal tail, blue eyes and four pale flickering wings. |

The rules are in `booksim.js`. `drawBugs` picks up to `OUT_MAX` bugs for an island and day: the draw is seeded from the day and the island, shows kinds not yet found first, and always leaves a free perch. `swing()` is the net: a bug within `netReach` of the cat is caught, otherwise it hops to the nearest free perch. A caught bug returns after `RESPAWN_MS`. Older children's bugs wander a little round their perch, younger children's sit still. Bugs are never saved.

### Fish (`blue`, `orange`, `pink`)

Three fish kinds are listed in `GAMES.FISH.KINDS` in `sim.js`, and the kind of each catch is picked at random. `buildFish` in `fishgame.js` builds one from a sphere body, a cone tail and fin, eyes and a head toward the left. `FISH_VIS.fish.kinds` gives body and fin colours: blue with yellow fins, orange with white fins and stripes, pink with violet fins and spots. A fish appears as a shadow under the water, then in the cat's paw when it is landed, and on the book's Fish page.

## Features

### Walking and the one button

`Walker` in `sim.js` steers the cat with arrow keys, WASD, the stick, or a tap on the ground. `pickTarget` finds what the button will do: the nearest thing in a cone ahead of the cat within `REACH`, or failing that the nearest in a near circle (leaning on a solid counts). A `low` thing such as a bug is taken only when nothing else is in reach, and `pickTap` gives the same priority to a tap. A bouncing arrow and ring mark the target, and the hand button shows a picture of what it will do. Controls are in [the reference doc](../games/pebble-isle.md#controls).

### Fruit, the pocket and the basket

`shakeTree` in `sim.js` drops a few fruit on `dropSpots` (a ring round the trunk, clear of props and the shore). `pickUp` collects fruit the cat walks over. `pocketAdd` stacks up to `STACK` of one kind in each slot, and `slotsFor(level)` sets the slot count. `emptyPocket` pays `HEARTS_PER_KIND` for the first of each kind put in the basket that day, kept in `paid`; `sleep` clears it. The pocket is saved whole.

### The garden

`plantSeed`, `waterSquare`, `harvestSquare` and `isGrown` in `sim.js` work on a `garden` map of square id to `'empty'` or `{ crop, stage, watered }`. `CROPS` are carrot, pumpkin, tomato, lettuce, sunflower and tulip, each with `GROW_STAGES` stages. Only a watered crop grows, and only when the cat sleeps. Nothing wilts. `setGarden` in the test hook sets squares directly to look at any stage.

### Day and night

`sleep(state)` in `sim.js` raises the day, refills trees, grows watered crops and unmakes the bed. Time never advances by the clock. The night is an overlay fade of `SLEEP_MS`, and any press skips it. Sleep earns a star, and a second one if the bedtime routine (`ROUTINE`, plus `BATH_ROUTINE` once the bathroom is open) was done. `placesFor` in `soundscape.js` switches the ambience to crickets while the child sleeps.

### Hearts and the boat

Hearts are a threshold and are never spent. `canSail(state, to, T, open)` refuses indoor ids and allows `home`, an island already reached, one the hearts cover, or any island when "Open every level" is on. `sailTo` marks the island reached and moves the cat to its start. Too few hearts shows a heart row bubble (`makeNeedBubble` in `boatui.js`) and the cat shakes its head. The crossing takes `SAIL_MS` and any press skips it. Rooms upstairs open by `ROOM_HEARTS` and ignore the setting. `roomOpen` also opens any room in `state.rooms`: `migrate` fills that list from a save of version 10 or older, whose rooms opened at lower numbers, so no child loses a room.

### Camera

Outdoors the camera follows the cat from a fixed height and distance (wider on a portrait screen), never turns, and leans out to sea near a dock. Riding, brushing, fishing and a neighbour moving in have their own cameras. Indoors the camera is fixed and fitted to the floor with `aimHouse`. Because the camera never turns, every station and prop faces the viewer.

### Horse care and the trail ride

`CARES` in `sim.js` lists hay, treat, water, brush, wash and muck. Each pays a heart and a bond point once a day, and bond only goes up to a cap set by `BOND_HEARTS` and `BOND_PER_HEART`. Brushing and washing are held actions (`Brushing` in `housesim.js`, which is reused for the sink, bath and teeth), and `careui.js` draws the dusty patches and the bond meter. The saddle opens at `SADDLE_BOND` and riding at `RIDE_BOND`. `Ride` in `ridesim.js` follows the trail path on its own: a press trots or walks, a log glows as it nears, and a press inside `jumpWindow(level)` jumps it, while no press steps over slowly. The first ride each day gives a rosette, a heart and a star, and every `ROSETTES_PER_BUNTING` rosettes open the next colour in `BUNTING` (red, yellow, blue, rainbow) for the yard. `ridegame.js` and `stallgame.js` wire these to the scene.

![The trail ride: the horse jumps a log](../games/img/pebble-isle/ride.jpg)

### House chores, cooking and the jigsaw

`housesim.js` holds the rules. The bed is made in `BED_STEPS` presses. Toys tip out of three tubs and go back by colour (4 or 6 toys by level). Cooking uses `RECIPES` (fruit, soup and salad, three things each): take the things from the basket or pocket, chop each `CHOPS` times, stir for `STIR_S`, then wash the dishes. Muddy paws print every so often while the cat walks indoors, up to `PRINTS_MAX`, and the broom sweeps them (`pawsgame.js`). Laundry goes basket, washer, airer, and dries on the next sleep. `Jigsaw` has 4 or 9 pieces by level, a piece within `SNAP` of its slot snaps in, and `jigsawui.js` draws the picture in code: a view of the child's Home Isle. Each chore pays a heart once a day, tracked in `house.done`.

![The jigsaw: half of the island in place](../games/img/pebble-isle/jigsaw.jpg)

### The story

![The Queen in a dish's pattern with a bucket on her head, and the cat in a woolly hat](../games/img/pebble-isle/queen-hat.jpg)

A chapter is data. `story/ch3.js` lists its `beats`, each with `jobs` (`on` is the island, `needs: 'dish'` asks for a dish, `pick` offers a choice, and `any: true` lets the jobs go in any order), and its `lines` for each moment at four reading levels. `story/index.js` lists the chapters. The rules are in `storysim.js`:

- `letterDue` says when a letter waits: the chapter's island has been reached and its neighbour lives there. `openLetter` starts the chapter.
- `doJob(state, id, pick)` does one job and moves the beat on. A press at the wrong time or place changes nothing and says why.
- `homeLook` gives the material Home Isle has turned to (`felt` for this chapter), until the next sleep.
- `readingLevel` picks `listen`, `sound`, `read` or `story` from the child's level, and `linesFor` returns the lines.

`storygame.js` shows it. A press changes the save first, then a short show plays; another press jumps to its next words and never past them. `speechui.js` draws the words as buttons, so a tap can say one. `pickVoice` takes only a voice with `localService`, so no text leaves the device, and prefers Australian English. `SPEECH.help` is how long it waits before it reads a line by itself. The story pays no hearts, stars or stickers.

To add a chapter, write its data file, add it to `CHAPTERS`, and draw its Maker in `makers.js`. `storygame.js` is written for the Queen, so a second Maker needs its own scenes there. `tests/village-story.test.mjs` tests the rules and `tests/village-chapter.mjs` plays the chapter in a browser.

### The arcade machine

`arcadegame.js` sends the cat into the screen of the machine on Games Isle (`act: 'arcade'`). The picture breaks into larger and larger squares, and at the middle of that the world changes: from then on `shared/looks/pixels.js` draws every frame as pixels, on every island. It ends when the cat goes through again, on a sleep, or on a reload, because it is never saved. `arcadeprops.js` holds the machine's measures and draws the picture on its screen, and `looks/woodarcade.js` makes the same machine in painted wood.

### Today's jobs and presents

![Today's board: three picture jobs, with short words for an older child](../games/img/pebble-isle/today.jpg)

`todaysim.js` makes one board for each real calendar day. `pickJobs` draws `JOBS_BY_LEVEL` jobs from `TODAY_JOBS` in `sim.js`, with at most `AWAY_MAX` away from Home and `SPEND_MAX` that spend basket items. A job is done when its count in `TALLY` passes the value it had when the board was drawn, so jobs can be done in any order and nothing counts down. A finished board leaves a present box by the house door. `openPresent` hands out `GIFTS` in order (hat, windmill, scarf, boat paint, horse bow), then new tints, and every `BIG_EVERY` presents builds the swing and slide. `boardgame.js` and `todayui.js` show the board, and `presentgame.js` draws the box, the gifts and the playground.

### The picture book

`booksim.js` and `bookui.js` keep four pages, `PAGES` in `sim.js` (bugs, fish, garden, friends). `bookIds(page)` lists what each page holds: the six bugs, the three fish, the six crops and three fruit, and the seven residents and the horse. `record` pays a heart for the first of each bug or fish. The first bug ever gives the sticker `book-first-bug`, and a full page gives a star and its sticker (`PAGE_STICKERS`). The Garden and Friends pages fill from normal play, and a save with no `book` is back-filled once. `bookgame.js` draws the stand and the net, and the play clock rests while the book is open.

![The book's friends page: the horse found, the others still grey](../games/img/pebble-isle/book.jpg)

### Swap stall and decorating

`critsim.js` lists eight `FURNITURE` pieces. Prices are things to count, never hearts: one kind for younger children and up to two for older ones (`PRICES`). `buy` adds a piece to `village.bag` once. `place`, `turnPiece` and `liftPiece` put pieces on the `DECOR_SQUARES` of either floor, each piece with a footprint in `PIECES[id].r`, and the first placement pays a heart and a star. `swapgame.js` runs the stall and `decorgame.js` the placing.

![The swap stall: eight pieces of furniture, each with its price in fruit or crops](../games/img/pebble-isle/stall.jpg)

### The handmade looks

`game.js` talks only to `looks/index.js`, which gives each island its look:

| Island | Look | Files in `looks/` |
|---|---|---|
| Home Isle and the house | Clay | `clay.js`, `clayhouse.js`, `clayup.js`, `clayvoyage.js` |
| Home Isle on the Queen's day | Felt | `felthome.js` |
| Stable Isle and the press house | Pressed flowers, paper and card | `pressed.js`, `presshouse.js`, `pressedvoyage.js` |
| Critter Village and the café | Felt and knitting | `felt.js`, `feltcafe.js`, `feltvoyage.js` |
| Games Isle, the whale and the arcade machine | Painted wood | `wood.js`, `woodwhale.js`, `woodarcade.js`, `woodvoyage.js` |
| The reef | Clay sand, with corals in all four materials | `reef.js`, `coral.js` |

A look exports `SKIN` and `LIGHT` (what small things wear, and the island's light), `kinds` (a builder for each big thing) and `makeIsle`. Its builders keep the same `userData` parts as the plain ones, so the wiring does not know which look is on. The other files are shared:

- `ahead.js` and `maker.js` make the next island in a worker while the child plays, so the boat does not wait for it. `kit.js` packs what the worker sends.
- `dress.js` puts the island's material on the cat, the fruit and the furniture.
- `voyage.js` draws the crossing in 3D, and `seawindow.js` the reef seen through the water beside the boat.
- `photo.js` and `things.js` take pictures of clay models for the cards and bubbles, and `cards.js` paints the card they lie on.
- `plant.js` places the flowers and grass that open and lean as the cat passes.

### Toon look

This is what `?look=old` shows, and what things without a handmade version use.

`shared/toon.js` gives the console-cartoon look: `toonify` swaps materials for soft three-band toon shading with an optional rim light, and `addOutlines` draws an inverted hull round each mesh so the line stays about the same width on screen. `cartoon(obj, opts)` does both, and `setOutlineSize` is called on resize. Colours for the sky, sea, sand and grass are in `VIS` in `game.js`. Models and primitives all pass through it, so loaded trees and code-built horses look alike.

### Words for readers

`words.js` has `reads(level)`, which is true only for the two older levels (`READERS`), and `LABELS` of one to four words. A reader sees a label in five places: the job board, request bubbles, the hearts-needed bubble, the word plank under each dock sign and book entry names. A younger child gets no label element at all.

### Sounds

`audio.js` exposes `sfx.*`, which plays ids such as `isle.pop` through `shared/sound`. `sounds.js` is the bank: recorded CC0 takes, with no take repeated straight after itself, and a minimum gap on sounds that can fire quickly. `surfaceAt` in `soundscape.js` chooses the footstep sound from the ground under the cat (grass, sand, stone, wood or an indoor rug), and `placesFor` chooses the ambience beds for the island in view (meadow, village, shore breeze at points round the edge, indoor, night). The neigh is synthesised with Web Audio when it plays. The horse's sounds come from the horse. The sound list is in [the reference doc](../games/pebble-isle.md#sounds).

### Stars and stickers

`ltw.levelDone({ stars })` from `shared/world.js` gives the world's end-of-level star for care and sleep. Presents, book pages and game rounds add stars straight to the profile with `profiles.addStars`. Stickers come from `shared/stickers.js`: `village-*` for friendships, `games-*` for the first round of each game, `book-*` for the book. `roundDone` in `gamessim.js` pays a star each round, a heart for a game's first round of the day, and the sticker for the first round ever.

### Voice

`voice.say(...)` is called throughout, but `shared/voice.js` plays nothing until its clips are rendered, so this release has no recorded voice. Only [the story](#the-story) is spoken, by the device's own voice.

### Save data

The blob is described in [State and the main loop](#state-and-the-main-loop) and [Save keys](#save-keys). Fields: `day`, `hearts`, `trees`, `ground`, `pocket`, `basket`, `paid`, `opened`, `rooms`, `island`, `cat`, `garden`, `reached`, `horse`, `house`, `village`, `cafe`, `whale`, `press`, `visit`, `reef`, `story`, `games`, `today`, `tally`, `book`, `bookOpened` and `bookPaid`. See [the reference doc](../games/pebble-isle.md#save-data) for what a player sees.

### Quality guard

`guard(dtMs)` in `game.js` watches the frame rate. Below `VIS.minFps` for two seconds it drops the pixel ratio to 1, and after another slow two seconds it turns shadows off. `window.__village.draw` reports the draw calls and the quality step.
