# Developer docs

How Cosy Arcade is built, for developers reading the code. This page covers what the five games share: how a page
loads, the home page, players, the grown-ups' controls, stars and stickers, sound, the play clock, input and the cast.
Each game then has its own doc, level by level and character by character.

The player's and parent's view of each game (storyboard, settings tables, controls) is in the
[game reference docs](../games/). Back to [the README](../../README.md).

## Contents

- [The games](#the-games)
- [How the arcade is built](#how-the-arcade-is-built)
- [Shared features](#shared-features)
- [Shared modules per game](#shared-modules-per-game)
- [Keeping these docs current](#keeping-these-docs-current)

## The games

| Game | Folder | Built with | Developer doc |
|---|---|---|---|
| Sky Hop | `games/platformer/` | Canvas 2D, every picture drawn in code | [sky-hop.md](sky-hop.md) |
| Block Kart | `games/kart/` | three.js, CC0 kart and scenery models | [block-kart.md](block-kart.md) |
| Kart 3D | `games/kart3d/` | three.js, CC0 kart and scenery models, more scenery drawn in code, plus a map of Perth | [kart-3d.md](kart-3d.md) |
| Pebble Isle | `games/village/` | three.js, built from primitives plus CC0 nature models | [pebble-isle.md](pebble-isle.md) |
| Chess | `games/chess/` | Canvas 2D, every piece drawn in code | [chess.md](chess.md) |

Each game doc has the same four parts: how it is built (files, loop, test hook, save keys), its levels, its
characters and its features.

## How the arcade is built

### No build step

The arcade is plain ES modules served as static files. There is no bundler, no import map and no compile step: every
`import` is a relative path, so the files in the repo are the files the browser runs, and nothing is installed to
play.

three.js is vendored at release 170: `vendor/three.module.js`, with `vendor/GLTFLoader.js` and
`vendor/BufferGeometryUtils.js` from the same release, their `three` import pointed at the vendored file
([THIRD-PARTY.md](../../THIRD-PARTY.md) lists every outside file and its licence).

### How a page loads

Every page carries a content security policy that allows only its own files (`default-src 'self'`, no outside
scripts, no frames). The home page `index.html` loads `home-wood-first.js`, `home.js` and `home-wood.js` as modules.
Start goes to `home-wood-games.html`, the Games page, which has one card per game. Each game page loads one module,
`games/<folder>/game.js`, and its `style.css`. Kart 3D differs: its card opens a level chooser
(`games/kart3d/levels.html`), and its game page loads `main.js`, which loads `game.js`.

Every game then does the same three things:

1. `mountWorld({ game, pad, onMute })` from `shared/world.js` adds the top bar (Sound, play clock, pause) and
   returns the `frame()` call the game's loop runs each frame. Kart 3D does not pass `onMute`, so its bar has no
   Sound button and the game has its own mute button.
2. `new Input({ home })` from `shared/input.js` adds the game controller.
3. `profiles.current()` from `shared/profiles.js` reads the child who is playing. A game page opened directly, with
   nobody picked, plays normally and saves nothing.

The shared top bar has no Home button; each game has its own house button. The pause overlay's Home button is built from `import.meta.url` in `shared/world.js`, so it finds `index.html` from any folder.

### Running it locally

Any static file server at the repo root works, because nothing is built. The repo ships three ways to start one:

| Launcher | What it does |
|---|---|
| `launch/start.cmd` (Windows) | Starts `launch/serve.ps1`, a small static server on `http://localhost:4180/`, then opens Brave, Edge or Chrome (the first it finds) full screen on the home page. Closing the browser stops the server. `start.cmd --dry` prints the commands only |
| `launch/start.command` (Mac, Linux) | Starts Python's built-in file server (`python3 -m http.server`) on port 4180, listening on this computer only, then opens the default browser |
| Your own server | For example `npx http-server -p 4180 -c-1`, then open `http://localhost:4180/` |

`serve.ps1` serves only files inside the repo root, sends `Cache-Control: no-cache`, and returns 404 for any path
that resolves outside it. Each address the arcade is served from is its own browser origin, so each keeps its own
saves.

### Test hooks

A page opened with `?test` in its address exposes a read-mostly object on `window` for scripts and browser bots.
Without the parameter none of these exist.

| Object | Where | What it gives |
|---|---|---|
| `window.__world` | `shared/world.js` | The play clock: `clock`, `open`, `advance(ms, active)` |
| `window.__voice` | `shared/voice.js` | `log`, `dropped`, `clear()`: every line the game asked to play |
| `window.__sound` | `shared/sound/index.js` | `log`, `dropped`, `active()`, `muted`, `paused` and the audio context |
| `window.__home` | `home.js` | The home page's overlays |
| `window.__wood` | `home-wood.js` | The home page's picture: `state()`, the opening's clock, `frame(dt)` |
| `window.__games` | `home-wood-games.js` | The Games page: `state()`, `pick(id)`, `frame(dt)` |
| `__skyhop`, `__kart`, `__kart3d`, `__village`, `__chess` | each game's `game.js` | Described in each game's doc |

The home page also takes `?intro` (play the opening again) and `?t=1.4` (freeze it at 1.4 seconds). It and the Games
page take `?quality=full`, `dpr1`, `small-shadows` or `no-shadows` (draw at that level and never change it).

## Shared features

### Home page

![The home page after the opening: two wooden cats leaning through a torn school page, with wooden pictures for four of the games around it](../games/img/home/cover.jpg)

The home page is one three.js picture in painted wood (`home-wood-scene.js`), with the DOM on top for Start, the title
and the child's strip. Start works before the picture is up. If the browser has no WebGL, a plain Start and title show
instead. Everything is built in code from the shapes and wood grain in `home-wood-stuff.js`, with no model or image
files: the cats (`home-wood-cats.js`), the school page (`home-wood-page.js`), the four pictures
(`home-wood-scenes.js`) and the carved letters (`home-wood-letters.js`).

The opening is a timeline in `home-wood-plan.js`, a pure module with no DOM: the page wobbles, cracks and tears open on
a sunburst, Batman jumps through, Roxy follows, the four pictures slide in and Batman waves, settling at 4.6 seconds.
It plays once per day per device (`ltw.homeIntro` holds the date), any press skips to the settled frame, and reduced
motion shows the settled frame still. Sound cues are timed on the same clock, and a skip plays none of them. The first
version was a paper picture; the [design notes](../design/README.md) show its storyboard frame by frame.

After the opening, a tap on a cat hops it. A tap on a picture plays that game's moment with the game's own sound, then
opens the game. When nobody touches the page for 9 seconds, the cats start doing small things by themselves
(`home-wood-acts.js`).

The home page has no picture for Kart 3D. The Games page (`home-wood-games.html`) is a ring of five cards in the
same wood, or four on a device with no mouse, trackpad or pen, where Kart 3D is left out. The arrow keys, WASD, the two
arrows, a swipe or the controller turn it. Pressing the front card opens that game; pressing any other card turns the
ring to it. Its places are in `home-wood-games-plan.js`, and the picked game's scenery behind the
ring is in `home-wood-games-sets.js`.

Both pages pick how finely they draw. `home-wood-quality.js` lists the levels and `shared/quality.js` chooses one: when
frames are missed the page steps down to one pixel per point, then a smaller shadow map, then no shadows. The device
remembers its level, and a later visit tries one step higher.

The paper home page and its Games page are still here as `home-old.html` and `home-montage.html`. Nothing links to
them.

### Players and picking a child

All per-child data is one store in `localStorage` under `ltw.profiles`, owned by `shared/profiles.js`:
`{ version: 4, current, profiles: { id: { ... } } }`. A profile holds a name, age band, colour, cat, stars, stickers
and a `games` object with one entry per game. Up to four players; eight colours; four age bands (`kindy`,
`pre-primary`, `year-1`, `year-2`, shown as ages 4 to 7), which the games read to size their puzzles.

`load()` never throws: it keeps only valid colours, numbers and sticker ids, and migrates older stores forward once.
`update(fn)` is a read-modify-write, so two callers cannot overwrite each other. Every function takes an optional
`storage` argument, so the unit tests run in node.

The home page comes first for everyone (`home-wood-first.js`). With no players, Start makes Player 1 and opens the
games. "Grown-ups' settings" opens the welcome card, whose "Set up players" opens the setup wizard (`setup.js`). With more than one player, Start or a picture asks
"who's playing" once per browser window (`ltw.picked` in `sessionStorage`). The cats' room sets the child's cat for every
game, and the colours picker sets their colour.

### Grown-ups' gate and panel

The grown-ups' key on the home page opens only on a held press: `createHold` in `shared/gate.js` needs 3 seconds,
shows nothing for the first 0.6 seconds (so a tap does nothing visible), then draws a filling ring. Pointer, Enter or
Space, and the controller's A all count, and the hold runs while any of them is down.

The panel (`panel.js`) has one row per child: edit, stars, the play clock and that child's game settings, plus Add
player and Done.

### Per-child settings

`GAME_SETTINGS` in `shared/settings.js` lists every setting a grown-up can change, and the panel draws one button
group per entry. Each is stored on the child's profile at `games[game][key]`. A game reads one with
`settingOf(profile, id)`, which returns the stored value only when it is one of the listed options, else the default.

| Setting | Used by |
|---|---|
| `skyhop.speed` | Sky Hop |
| `kart.speed`, `kart.autoGo` | Block Kart |
| `chess.two` | Chess (the Two players card) |
| `levels.openAll` | Sky Hop, Chess, Pebble Isle |

Kart 3D has no row in the panel: its speed, Auto go and Help are picked on its own start screen.

The options and defaults are in each game's reference doc.

### Level locks and Open every level

Each game keeps its own progress and its own lock rule, and each reads `levels.openAll` to open everything:

- **Sky Hop:** the map opens dots up to `save.unlocked`, or all of them with the setting on.
- **Chess:** a level opens when the one before it has a star.
- **Pebble Isle:** the boat sails to an island once the child has enough hearts, or to any island with the setting on.
  Rooms in the house keep their heart rule.
- **Block Kart:** every track is open from the start.
- **Kart 3D:** both levels are open from the start.

Progress is kept apart from the setting, so turning it off again takes nothing away.

### Stars and stickers

A game ends a level or race with `world.levelDone({ stars, sticker })` from `shared/world.js`. Stars (1 to 3) are
added to the child's total; a new sticker is added to the profile with a small "New!" toast. The play clock is then
asked whether time is up. Kart 3D calls it with neither, so it awards no stars or stickers.

`STICKERS` in `shared/stickers.js` lists every sticker with its game and its art, which is an emoji, so there are no
sticker image files. The home page's shelf shows the earned ones in colour and the rest as "Not yet". Each game's doc
lists which of its levels give one.

### Voice lines

`shared/voice.js` is a one-channel voice layer: a game calls `voice.say(id)` and the layer decides by priority and
repeat rules whether the line plays. Every line is a clip id in `audio/voice/lines.json`. This release ships the
manifest with `"rendered": false`, so the layer plays nothing and requests no audio files; it still records each
line it would have spoken in `window.__voice.log`, so the tests check the hooks with no sound.

The voice never speaks a name typed by a parent. Lines that would name a child use a generic clip, and lines that
name a cat are dropped when the cat has been renamed.

### Sounds and mute

One sound engine per page (`shared/sound/`). A game describes a bank of cues (`sounds.js` in each game folder), each
with its recorded takes, a gain, a random pitch and volume spread, and a minimum gap, then calls `play(id)`. Nothing
else makes audio nodes, except in Kart 3D, which synthesises its effects and engine in its own audio context. The
engine picks a take in a shuffled round so the same take never plays twice in a row,
caps the page at 12 voices, and runs five buses (`game`, `ambience`, `music`, `ui`, `voice`) through a limiter. Files are
fetched only after the first tap or key (`unlock()`), so a page nobody touches downloads no sound. Every take ships
as `.ogg` with an `.m4a` twin for Safari.

Music is streamed from an `<audio>` element into the `music` bus (`shared/sound/music.js`). The home page and
Pebble Isle play it, with the tracks listed in their banks, and Kart 3D plays the tracks listed in `wake.js`.

The Sound button in the top bar (`muteButton` in `shared/mute.js`, mounted by `mountWorld` and by `home.js`) opens a
menu of three round buttons built by `attachSoundMenu` in `shared/volume.js`: Mute, Sound Effects and Music. Mute
is the device-wide key `ltw.mute` and silences everything. Sound Effects and Music each open a slider from 0 to 1,
kept per device; 1 is the usual level, so a slider can only make things quieter. Music at 0 turns the music off
(`ltw.music`, `shared/music-toggle.js`); dragging a slider unmutes the device, or turns the music on, when needed.

### Play clock

A grown-up can give each child a daily play time (off by default). `shared/clock.js` keeps it under `ltw.clock`, one
entry per child, reset each calendar day. Time counts down only while a level or race is in play, never in menus or
while paused. Two minutes before the end a banner shows; at zero the child finishes the level or race they are in,
with at most four minutes of grace, and then the lock screen says "All done!". The top bar shows a small clock face
that opens the time left and the pause button on a tap.

### Input

Keyboard, mouse and touch are handled inside each game (Kart 3D has no touch controls). `shared/input.js` adds the game controller through the
Gamepad API (standard mapping), polled once a frame: buttons by name, the stick with a dead zone, and edge-triggered
menu moves. On a menu the controller moves a focus ring between buttons by direction and A clicks the focused one.
`use(name)` holds a button down as used until it is released, so a menu press does not also make the cat jump.

### The shared cast

The characters that appear in more than one game are drawn from one spec each, in 2D and in 3D:

- **The cats** (`shared/cats.js`): `CATS` holds Batman and Roxy, each with a size, a coat palette and its Sky Hop
  jump. `drawCat2D` draws a cat on a canvas (Sky Hop, Chess, the home page's menus). `buildCatRound` builds the
  round walking 3D cat (Block Kart, Kart 3D, Pebble Isle, the home page) and `animateCatRound` runs its walk. `catFor(child)`
  picks the child's cat and `buddyOf` the other one.
- **The critters** (`shared/cast/`): one file per animal, keyed in `MODULES` in `shared/cast/index.js`. Each exports
  a `spec` (id, name, size, palette and flags such as `friendly` or `stompable`) and `draw2D`; nine also export
  `build3D`, made with the helpers in `shared/cast/kit3d.js`. A 3D build can use only colours named in its
  `spec.palette`, and the cast tests fail if a model uses a colour its spec does not name, so the 2D and 3D versions
  of an animal stay the same colours.
- **Places** (`shared/places/cottesloe.js`): Cottesloe's landmarks (Norfolk pines, the teahouse, the seawall, the
  groyne, the shark net) built from primitives and merged into one mesh by `shared/places/merge.js`.

Which game uses which animal, and how, is in each game's Characters section.

### Toon look and models

`shared/toon.js` gives Block Kart and Pebble Isle the same cartoon look: `toonify` swaps lit materials for three-band toon
shading with an optional rim light, and `addOutlines` adds an inverted-hull outline whose width stays the same in
screen pixels. `cartoon(root, opts)` does both. `shared/models.js` loads the CC0 GLB models with `GLTFLoader`, never
rejects (a missing file gives `null`, and the game draws a stand-in), and sets each model's base on the origin.
`shared/static.js` freezes and merges still scenery into a few meshes to save draw calls. Kart 3D keeps its own
loader and materials, and uses `static.js` to bake its karts and some scenery.

### Save keys

| Key | Owner | Holds |
|---|---|---|
| `ltw.profiles` | `shared/profiles.js` | Everything per child: stars, stickers, cat, colour, settings and each game's data under `games.<game>` |
| `ltw.clock` | `shared/clock.js` | The play clock, per child |
| `ltw.mute` | `shared/mute.js` | Sound on or off for the device |
| `ltw.music` | `shared/music-toggle.js` | Music on or off for the device |
| `ltw.effectsVolume`, `ltw.musicVolume` | `shared/volume.js` | The Sound Effects and Music sliders, 0 to 1, for the device |
| `ltw.voice`, `ltw.voice.days`, `ltw.voice.pack` | `shared/voice.js` | The voice switch, the per-day repeat caps and an optional family voice pack |
| `ltw.homeIntro` | `home-intro.js` | The date the opening last played |
| `ltw.homeWood.quality` | `home-wood-quality.js` | How finely the home page and the Games page draw on this device |
| `ltw.kart3d.lookTurn`, `ltw.kart3d.autoLook`, `ltw.kart3d.raceQuality` | `games/kart3d/` | Which material Meadow Isle showed last, and the picture choices made for this device |
| `ltw.picked` (`sessionStorage`) | `home.js` | Who's playing was shown in this window |
| `skyhop.v1` | `games/platformer/game.js` | Sky Hop's save from before profiles; with nobody picked, the whole save |

## Shared modules per game

Every game also gets `profiles`, `clock`, `stickers`, `voice`, `mute`, `sound` and the Home icon through
`mountWorld`. The table lists what each game imports itself from `shared/`:

| Module | Sky Hop | Block Kart | Kart 3D | Pebble Isle | Chess |
|---|---|---|---|---|---|
| `world.js` | yes | yes | yes | yes | yes |
| `profiles.js` | yes | yes | yes | yes | yes |
| `settings.js` | yes | yes |  | yes | yes |
| `input.js` | yes | yes | yes | yes | yes |
| `sound/` | yes | yes | yes | yes | yes |
| `cats.js` | yes (2D) | yes (3D) | yes (2D and 3D) | yes (3D) | yes (2D) |
| `voice.js` | yes | yes |  | yes |  |
| `mute.js` | yes |  |  |  |  |
| `cast/` | yes (2D, eleven animals) | yes (3D, seven drivers) | yes (2D and 3D, nine animals) | yes (3D, three neighbours) |  |
| `toon.js` |  | yes |  | yes |  |
| `models.js` |  | yes |  | yes |  |
| `static.js` |  | yes | yes |  |  |
| `quality.js` |  |  | yes |  |  |
| `places/` |  | yes |  |  |  |
| `stickers.js`, `clock.js`, `openmoji.js`, `home-icon.js` |  |  |  | yes |  |

## Keeping these docs current

These docs are written from the shipped code. Each release checks them: the export fails if a shipped game has no
doc here, or if a level or character in a game's code has no section in its doc, and every image they show must
exist. A change that adds a level or a character updates the doc in the same change.
