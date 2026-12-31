# Cosy Arcade

Five small games for young children, played in a web browser. It is free, with no adverts or sign-up, and it
runs offline. It was first made for a six-year-old.

**[Play now](https://m4cd4r4.github.io/cosyarcade/)** in your browser, or
**[download it](https://github.com/m4cd4r4/cosyarcade/releases/latest)** to play offline.

Grown-ups: **[the guide](https://m4cd4r4.github.io/cosyarcade/guide/)** shows how each game plays and what the
settings do, with pictures.

## Contents

- [The games](#the-games)
- [Play now](#play-now)
- [Play offline](#play-offline)
- [Saves and the play clock](#saves-and-the-play-clock)
- [How it was designed](#how-it-was-designed)
- [Licence](#licence)

## The games

### Sky Hop

A side-on platformer. Run, jump and collect across the levels, set in and around Perth.

![Sky Hop: a cat reaches the flag at the end of a level](docs/img/sky-hop.jpg)

How it plays, its settings and what it saves: [the Sky Hop guide](docs/games/sky-hop.md).

### Block Kart

A 3D kart race against other drivers, with boost pads and power-ups.

![Block Kart: a kart on the first lap, in first place](docs/img/block-kart.jpg)

How it plays, its settings and what it saves: [the Block Kart guide](docs/games/block-kart.md).

### Pebble Isle

A small island to look after. Shake the trees, gather fruit and fill the basket.

![Pebble Isle: the cat by its garden, with the house and the sea behind](docs/img/pebble-isle.jpg)

How it plays, its settings and what it saves: [the Pebble Isle guide](docs/games/pebble-isle.md).

### Chess

Chess, a piece at a time. Each piece gets its own short puzzles first, then small battles and whole games against
the cat.

![Chess: a rook puzzle, with the squares it can move to marked](docs/img/chess.jpg)

How it plays, its settings and what it saves: [the Chess guide](docs/games/chess.md).

### Kart 3D

A faster 3D kart race against eleven computer drivers, on Meadow Isle or through a cardboard Perth, with drifting and
things to dodge. It needs a keyboard or a game controller, so its card does not show on tablets and phones.

![Kart 3D: a cat racing through the felt wood on Meadow Isle, with rivals ahead](docs/img/kart-3d.jpg)

How it plays, its settings and what it saves: [the Kart 3D guide](docs/games/kart-3d.md).

## Play now

Open **[m4cd4r4.github.io/cosyarcade](https://m4cd4r4.github.io/cosyarcade/)**. It works in any up-to-date
browser on a computer or tablet. A keyboard, a mouse, a touch screen or a game controller will do; Kart 3D needs a keyboard or a game controller.

The first time, tap the big green play button to go straight to the games as Player 1, an Age 6 player a grown-up can
change later. Or tap "Grown-ups' settings", then "Set up players", to pick how many players there are and set each one
up. Each player gets an age band
(Age 4, Age 5, Age 6 or Age 7), which sets how hard the lessons and games are.

On the home page, the "Players" button, top left, switches player. The top right has the sound button, the time
left (only while the play clock is on) and the key button for the grown-ups' settings.

## Play offline

Download the latest release, open the zip file and extract it to a folder. Then:

### Windows

Double-click `start.cmd` in the `launch` folder. The games open full screen in Brave, Edge or Chrome (whichever is
installed), with no tabs or address bar. Press **Alt+F4** to close them.

Windows may ask before running it the first time, because it came from the internet. Choose **Run** (or
**More info**, then **Run anyway**).

### Mac

Double-click `start.command` in the `launch` folder. The games open in your usual browser. Close the Terminal
window when you have finished playing.

The first time, macOS blocks it because it is not signed by a registered developer. Right-click (or Control-click) the file,
choose **Open**, then **Open** again. On newer versions of macOS, open **System Settings**, then
**Privacy & Security**, and choose **Open Anyway**.

The Mac launcher needs Python 3. If your Mac offers to install "command line developer tools" instead, you can
cancel and use [Play now](#play-now).

### Linux

From the extracted folder, run `sh launch/start.command`. It needs Python 3, which most Linux systems already
have. Press **Ctrl+C** in the terminal to stop it.

## Saves and the play clock

- Players, progress, stickers and settings are saved in the browser, on that device. Nothing is sent anywhere.
- Mute and the Sound Effects and Music volumes are kept for the whole device, for every game and the home page, not
  for each child.
- Each child's game settings (Sky Hop speed, Block Kart speed and Auto go, and Chess Two players) are kept for that
  child. So are the choices on Kart 3D's own start screen.
- Each place you play keeps its own saves: Play now, the Windows launcher and the Mac or Linux launcher each start
  fresh. Clearing the browser's site data clears the saves.
- Each child has a play clock, which is off until a grown-up turns it on for that child. While it is off, there is
  no clock in the games or on the home page, and play never locks. Once it is on, it gives 30 minutes a day until
  you change it, and counts down only while they play. When it runs out, they finish the level they are on, then the
  games wait for a grown-up. A clock saved before the switch existed keeps running.
- The grown-ups' settings are behind the key button on the home page. Hold the key button for 3 seconds: with a
  finger, or with Enter or Space held down, or with the A button on a game pad held down. A ring fills while you
  hold. A short tap does nothing, so a child tapping the key does not open it.
- The panel has a row for each child. Turn the play clock on or off, and when it is on, change the minutes each
  day (in steps of 5), see the minutes left today, add 10 minutes, or lock play now. The row also holds that
  child's game settings: Sky Hop Slow or Fast, Block Kart speed (Slow, Fast or Super fast) and Auto go, Chess
  Two players, and Open every level. No game screen shows these. The Voice switch, for the whole device, shows only
  when the device has a voice to switch.
- A new child earns their way: Sky Hop and Chess open one level at a time, and Pebble Isle's islands open by
  hearts. **Open every level** opens all three games fully for that child only, for a younger sibling, a child who
  has played before, or a grown-up trying it out. Turning it off again takes nothing away: each game keeps what the
  child earned. A child set up before this switch existed has it on, so nothing they had reached locks.

## How it was designed

[![The home screen storyboard: twelve frames, from a blank paper page to the cats and the game panels](docs/design/img/home-storyboard.jpg)](docs/design/README.md)

The first home screen was drawn as a storyboard, frame by frame, before it was built. It has since been remade in
painted wood, with the same story.
[See every frame, and the two ideas it beat](docs/design/README.md).

How each game is built, level by level: [the developer docs](docs/developers/README.md).

## Licence

Cosy Arcade is free to use, copy and change under the [MIT licence](LICENSE). The 3D models, the map of Perth and the
three.js library it uses keep their own licences: see [THIRD-PARTY.md](THIRD-PARTY.md). What changed in each release:
[CHANGELOG.md](CHANGELOG.md).
