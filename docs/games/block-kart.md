# Block Kart

A 3D kart race. The child picks a kart colour, a track and a speed, then races three laps against seven computer
karts driven by Australian animals. Coins, boost pads and power-up bubbles line the road. The Trophy race runs all
three tracks in a row for a gold, silver or bronze trophy.

Back to [the Cosy Arcade README](../../README.md).

## Contents

- [In this release](#in-this-release)
- [Storyboard](#storyboard)
- [Characters](#characters)
- [Tracks](#tracks)
- [Items](#items)
- [Controls](#controls)
- [Gameplay settings](#gameplay-settings)
- [Look settings](#look-settings)
- [Voice lines](#voice-lines)
- [Sounds](#sounds)
- [Save data](#save-data)
- [How it is tested](#how-it-is-tested)
- [Design rules](#design-rules)

## In this release

- Three tracks: Sunny Loop, Sky Zigzag and Cottesloe. Each race is three laps against seven computer karts.
- A single race, or the Trophy race: all three tracks in a row, with points after each race.
- Six kart colours and three speeds: Slow, Fast and Super fast. A grown-up sets the speed for each child in the
  grown-ups' panel.
- Five power-ups: Spring, Shield, Zoom, Magnet and Puddle.
- Nothing is locked. Every colour and track can be picked from the start, and a grown-up can pick any speed.
- Keyboard, mouse, touch and game controller.

## Storyboard

### The menu

The menu card asks the child to pick a colour and a track. "Let's go!" starts a single race. "Trophy race" starts
the three-track cup; its trophy icon shows the best trophy the child has won so far, and stays white until the first
one. Behind the card, the camera circles the child's kart.

A short line under the buttons names the controls for whatever the child used last: the keyboard, the touch screen or
the game pad. It shows on touch screens too, and it follows Auto go. For example, with Auto go on it reads "Arrows
steer, Space hops, Up boosts" on the keyboard and "Arrow buttons steer, JUMP hops, SLOW brakes" on a touch screen.

The speed (Slow, Fast or Super fast) and "Auto go" are not on the menu. A grown-up sets them for each child in the
grown-ups' panel on the home page (hold the key button there for 3 seconds). Auto go is on to start with: the kart
then drives forward by itself and the child only steers.

![The menu: six colours and three tracks, with the controls line under the buttons](img/block-kart/menu.jpg)

### The flyover

Before the race the camera flies over the track while its name shows on a sign: a low pass beside the road, a high
circle above it, then a swoop down behind the start line. It takes 4.7 seconds (3.1 seconds in the Trophy race,
which leaves out the high circle). Any key, tap or controller button skips it.

![The flyover on Sunny Loop: the name sign, a ramp and coins ahead](img/block-kart/flyover.jpg)

### The countdown

A big 3, 2, 1, then "Go!", with a soft glass tick on each number and a xylophone note for Go. The karts cannot move until Go. A go press from 0.3 seconds before Go
to 0.4 seconds after it gives a rocket start: one second of boost. An earlier press is an ordinary start, never a
stall.

The child starts in the middle of the second row, so there are karts ahead to chase from the start.

![The countdown at 2, under the finish arch, with the other karts round the child's](img/block-kart/countdown.jpg)

### Racing

The bar at the top left shows the lap ("Lap 1/3"), the place (1st to 8th), the coins collected and the boost bar. A
small map at the top right shows a dot for each kart. The big round button at the bottom right holds the power-up
(a dashed empty ring when there is none).

- **Coins** spin above the road. Each one adds to the count, gives a short burst of speed and tops up the boost bar.
  Coins close by slide towards the kart, so a wobbly line still gets them. Only the child collects coins.
- **Boost pads** (yellow chevrons on the road) give a burst of speed with sparks.
- **The boost bar** is full at the start of every lap. Holding Up (with Auto go on), Shift or the boost button
  spends it.
- **Slipstream:** staying close behind another kart for 2 seconds gives a short boost. White specks show while it
  charges.
- **Laps:** each new lap shows "Lap 2!" or "Last lap!", with a sparkle, and the boost bar fills up again.

![Racing on Sunny Loop: coins on the road, a checkpoint gate ahead, a boost trail behind](img/block-kart/race.jpg)

### Power-up bubbles

Soap bubbles float over the road, each showing the picture of the power-up inside. Driving through one pops it with
a rainbow burst, shows the power-up's name ("Shield!") and stores it in the big button. The child fires it when
they choose. One power-up is held at a time; another bubble is passed through while one is held. A popped bubble
comes back after 7 seconds. See [Items](#items) for what each one does.

![A Shield picked up: "Shield!" on screen and the shield in the big button](img/block-kart/shield.jpg)

![Magnet on Sky Zigzag: the badge over the kart and the red ring showing its reach](img/block-kart/zigzag.jpg)

### Falls and bumps

Driving off the edge shows "Whoosh!" and puts the kart back on the road 0.85 seconds later: at the last checkpoint
gate on Sunny Loop and Sky Zigzag, or at the spot the kart last drove on at Cottesloe. Sky Zigzag has spinning bars
on the road; a hit shows "Boing!", spins the kart and slows it for a moment. There are no lives, no health and no
way to be knocked out of a race.

### Cottesloe

Cottesloe is an open beach track. The main road runs along Marine Parade on the seawall, down a ramp to the sand,
along the beach and back up. Five side routes branch off it: a lawn among the Norfolk pines, a jump off the seawall
down to the sand, a run through the shallows, a tunnel under the terrace and a ride out along the groyne with a gap
to jump. The sand is open to drive on, and a packed-sand strip, flags and arrows on the ground show the way.
Computer karts take a side route about half the time.

![Cottesloe: the Norfolk pines, the beach and the sea, in a pack of karts](img/block-kart/cottesloe.jpg)

### The finish

Crossing the line after the third lap plays a gentle bell with confetti and shows "You won!" for first place, otherwise
"Finished!". The computer then drives the child's kart while the others finish, and the results card shows 1.6
seconds later.

The results card says the place ("You came 1st"), lists all eight karts in order with their colours, and shows the
race time and the coins collected. "Again!" races the same track again without the flyover; "Change" goes back to
the menu; "Home" goes to the home page.

![The results card: first place, the time and 21 coins](img/block-kart/results.jpg)

### Stars and stickers

| Place | Stars |
|---|---|
| 1st | 3 |
| 2nd | 2 |
| Any other | 1 |

Stars add to the child's total on the home page each time a race is finished. Finishing Sunny Loop gives the
sunshine sticker, finishing Sky Zigzag gives the swirl sticker, and first place on any track gives the gold cup
sticker, each the first time. Cottesloe gives stars but no sticker in this release.

### The Trophy race

The Trophy race is three races in a row: Sunny Loop, Sky Zigzag and Cottesloe, with the colour and speed the child
picked. Each place earns points:

| Place | 1st | 2nd | 3rd | 4th | 5th | 6th | 7th | 8th |
|---|---|---|---|---|---|---|---|---|
| Points | 10 | 8 | 6 | 5 | 4 | 3 | 2 | 1 |

After the first and second races, a card shows every kart's total and the points just won; the green arrow starts
the next race. After the third, the top three overall win Gold, Silver and Bronze trophies. A child placed 4th or
lower sees a smiling star and "Well done!", and their own row is always on the card. Equal totals are split by the
better place in the last race. A better trophy replaces the child's best one; a worse one never lowers it.

![After race 1: the totals, with the points just won](img/block-kart/standings.jpg)

![The end of the Trophy race: a gold trophy and the top three](img/block-kart/trophy.jpg)

## Characters

| Who | What they do |
|---|---|
| The child's kart | Driven by the child's own cat, the one picked for their profile on the home page (Batman with no child picked). The other cat rides on the back. Called "You" in the race lists |
| Batman | A small black and white cat |
| Roxy | A big tabby and white cat |
| Quokka, Toad, Kooka, Emu, Goanna, Magpie, Bee | The seven computer drivers: a quokka, a cane toad, a kookaburra, an emu, a goanna, a magpie and a bee. Their karts take the five colours the child did not pick, plus pink and light blue |
| Sharks and dolphins | Swim off the beach at Cottesloe, behind the shark net. They never touch the karts |

The computer karts follow the road with a little wobble, slow for corners and now and then make a small mistake.
Each has its own skill, so the pack has a front, a middle and a back. They hop over spinning bars more often than
not, spend their boost bar on straights and fire their power-ups by simple rules (Zoom on a straight, a Puddle with
a kart close behind). They never collect coins and never get a Magnet.

They are also kept close to the child: a kart far ahead eases off, and one far behind speeds up. Once the child has
finished, they stop easing off.

## Tracks

| | Sunny Loop | Sky Zigzag | Cottesloe |
|---|---|---|---|
| On the menu | "Wide and easy" | "Jumps and bridges" | "Sand and waves" |
| The road | A wide loop in the sky | A narrower loop with hills | The Parade on the seawall, and open sand |
| Jumps over a gap | 1 | 3 | 1, at the end of the groyne |
| Boost pads | 3 | 3 | 9, spread over the side routes |
| Spinning bars | None | 3 | None |
| Bridges | None | 2 | None |
| Side routes | None | None | 5 |
| Coming back after a fall | The last checkpoint gate | The last checkpoint gate | The spot last driven on |

Every track has walls along the edges of its raised roads. A kart running into a wall slides along it. Ramps up to
each jump steer the kart gently onto the line, so a kart that never steers still lands the jump.

## Items

| Item | What it does |
|---|---|
| Coin | Collected by driving through. A short burst of speed and a top-up for the boost bar. The count shows on the results card |
| Boost pad | A burst of speed, 1.55 times as fast for 1.5 seconds |
| Boost bar | A full bar is 3 seconds of boost. Full at the start of each lap, topped up by coins |
| Power-up bubble | Holds one of the five power-ups below, and shows which. Driving through stores it in the big button |

The five power-ups each have their own colour and picture, the same on the bubble and on the big button:

| Power-up | Picture and colour | What it does |
|---|---|---|
| Spring | A green coil | 5 seconds of floaty hops: higher, with softer landings, and a little boost after a real jump |
| Shield | A purple shield | 6 seconds of a glowing shell. The kart is a little faster, drives straight through spinning bars and puddles, and gently pushes nearby karts aside without crashing into them |
| Zoom | An orange double arrow | 3 seconds at 1.8 times the speed: stronger than a boost pad |
| Magnet | A red horseshoe | 5 seconds of pulling in every coin within 15 metres. Rings show how far it reaches |
| Puddle | A blue drop | Drops a puddle behind the kart. A kart that drives through slows down for one second, then carries on |

Which power-up a bubble holds is random, but it leans on the place: karts at the back get more Zooms, and the
leader gets more Magnets and Puddles. A bubble near the child keeps its power-up; one far away changes every 4
seconds.

## Controls

| Action | Mouse or touch | Keyboard | Game controller |
|---|---|---|---|
| Steer | The left and right buttons | Left and right arrows, or A and D | Left stick or D-pad |
| Drive forward (Auto go off) | The GO button | Up arrow or W | A or RT |
| Slow down | The SLOW button (Auto go on) | Down arrow or S | B or LT |
| Spend the boost bar | The BOOST button | Shift, or Up with Auto go on | RB |
| Hop | The JUMP button | Space | X or Y |
| Fire the power-up | The big round button, or JUMP twice quickly | Enter, or Space twice quickly | LB, or X or Y twice quickly |
| Skip the flyover | Tap | Any key | Any button |
| Choose on the menus | Click or tap | Tab and Enter | D-pad or stick, then A |
| Pause | The pause button | P or Escape | Start |
| Home | The Home button | | Select, on a menu |
| Sound and music | The Sound button, top right: Mute, Sound Effects, Music | | |

"Twice quickly" means a second press within 0.35 seconds. The first press still hops.

The on-screen driving buttons show on a touch screen; the big power-up button shows on every screen while racing.
With Auto go on, the touch button reads SLOW and brakes; with Auto go off it reads GO and drives.

The top right holds one bar: the Sound button, the small clock and the pause button. The small clock shows only
while the play clock is on for that child, and a tap on it shows the time left under it for a few seconds. The pause
button and the clock show only when a child has been picked on the home page; the Sound button always shows. A tap on
the Sound button opens three round buttons under it: Mute, Sound Effects and Music. Sound Effects and Music each open
a volume slider. Mute silences everything, the music too; Music at 0 turns off only the music. Moving a slider while
that sound is off turns it back on. All three are remembered on the device, for every game and the home page. Block
Kart has no music, so the Music slider has nothing to play here.

**Speeds** are Slow, Fast and Super fast. Fast is the default. A grown-up sets the speed, and Auto go, for each
child in the grown-ups' panel on the home page; no game screen shows them. The speed changes every kart's top speed
and acceleration together, the child's and the computer karts', so the race stays as close at every speed.

## Gameplay settings

These values are read from the code, and a check fails the release if any of them stops matching it. Distances are
in metres and speeds in metres a second, in the game's world.

<details>
<summary>Show the gameplay settings</summary>

### The race

| Setting | Value | What it does | Source |
|---|---|---|---|
| `laps` | 3 | Laps in a race | `games/kart/sim.js` `TUNING` |
| `topSpeed` | 25 | Top speed on Fast | `games/kart/sim.js` `TUNING` |
| `speedClass.slow` | 0.8 | Every kart's speed on Slow, times Fast | `games/kart/sim.js` `TUNING` |
| `speedClass.fast` | 1 | Every kart's speed on Fast | `games/kart/sim.js` `TUNING` |
| `speedClass.super` | 1.2 | Every kart's speed on Super fast, times Fast | `games/kart/sim.js` `TUNING` |
| `boostMul` | 1.55 | Speed on a boost pad, times the usual | `games/kart/sim.js` `TUNING` |
| `coinMul` | 1.18 | Speed for a moment after a coin, times the usual | `games/kart/sim.js` `TUNING` |
| `coinRadius` | 3.6 | How close the kart must pass to collect a coin | `games/kart/sim.js` `TUNING` |
| `coinPullRadius` | 8 | Coins this close slide towards the kart | `games/kart/sim.js` `TUNING` |
| `barSeconds` | 3 | Seconds of boost in a full boost bar | `games/kart/sim.js` `TUNING` |
| `barCoin` | 0.15 | Share of a full bar each coin adds | `games/kart/sim.js` `TUNING` |
| `barMul` | 1.55 | Speed while spending the bar, times the usual | `games/kart/sim.js` `TUNING` |
| `hopCooldown` | 0.35 | Seconds between hops | `games/kart/sim.js` `TUNING` |
| `doubleTap` | 0.35 | Seconds within which a second jump press fires the power-up | `games/kart/sim.js` `TUNING` |
| `fallSeconds` | 0.85 | Seconds after a fall before the kart is back on the road | `games/kart/sim.js` `TUNING` |
| `slipRange` | 12 | How close behind another kart counts as its slipstream | `games/kart/sim.js` `TUNING` |
| `slipCharge` | 2 | Seconds in a slipstream before its boost | `games/kart/sim.js` `TUNING` |
| `slipBoost` | 1.2 | Seconds of slipstream boost | `games/kart/sim.js` `TUNING` |
| `rocketEarly` | 0.3 | Seconds before Go that a go press gives a rocket start | `games/kart/sim.js` `TUNING` |
| `rocketLate` | 0.4 | Seconds after Go that a go press still gives a rocket start | `games/kart/sim.js` `TUNING` |
| `rocketBoost` | 1.0 | Seconds of rocket start boost | `games/kart/sim.js` `TUNING` |
| `cupPoints` | 10, 8, 6, 5, 4, 3, 2, 1 | Trophy race points for 1st to 8th | `games/kart/sim.js` `TUNING` |

### Power-ups

| Setting | Value | What it does | Source |
|---|---|---|---|
| `puTime.spring` | 5 | Seconds a Spring lasts | `games/kart/sim.js` `TUNING` |
| `puTime.shield` | 6 | Seconds a Shield lasts | `games/kart/sim.js` `TUNING` |
| `puTime.zoom` | 3 | Seconds a Zoom lasts | `games/kart/sim.js` `TUNING` |
| `puTime.magnet` | 5 | Seconds a Magnet lasts | `games/kart/sim.js` `TUNING` |
| `puTime.puddle` | 1.4 | Seconds the Puddle picture shows after it is dropped | `games/kart/sim.js` `TUNING` |
| `springHopMul` | 1.45 | Hop height with a Spring, times the usual | `games/kart/sim.js` `TUNING` |
| `springGravMul` | 0.7 | Gravity in the air with a Spring, times the usual | `games/kart/sim.js` `TUNING` |
| `shieldSpeedMul` | 1.08 | Top speed with a Shield, times the usual | `games/kart/sim.js` `TUNING` |
| `shieldNudgeSpeed` | 5 | How hard a Shield pushes a nearby kart aside | `games/kart/sim.js` `TUNING` |
| `zoomMul` | 1.8 | Top speed with a Zoom, times the usual | `games/kart/sim.js` `TUNING` |
| `magnetRadius` | 15 | How far a Magnet reaches for coins | `games/kart/sim.js` `TUNING` |
| `puddleLife` | 14 | Seconds a puddle stays on the road | `games/kart/sim.js` `TUNING` |
| `puddleMax` | 8 | The most puddles on the road at once | `games/kart/sim.js` `TUNING` |
| `puddleSlowT` | 1.0 | Seconds a kart is slowed by a puddle | `games/kart/sim.js` `TUNING` |
| `puddleSlowMul` | 0.5 | Top speed while slowed by a puddle, times the usual | `games/kart/sim.js` `TUNING` |
| `bubbleRespawn` | 7 | Seconds before a popped bubble comes back | `games/kart/sim.js` `TUNING` |
| `bubbleReroll` | 4 | Seconds between power-up changes in a far bubble | `games/kart/sim.js` `TUNING` |
| `bubbleLock` | 50 | A bubble this close to the child keeps its power-up | `games/kart/sim.js` `TUNING` |
| `puWeight.zoomBack` | 2.4 | How much more often karts at the back get a Zoom | `games/kart/sim.js` `TUNING` |
| `puWeight.magnetFront` | 1.8 | How much more often the leader gets a Magnet | `games/kart/sim.js` `TUNING` |

### Computer karts

| Setting | Value | What it does | Source |
|---|---|---|---|
| `aiSkill` | 0.89, 0.92, 0.85, 0.94, 0.81, 0.87, 0.83 | Skill of Quokka, Toad, Kooka, Emu, Goanna, Magpie and Bee | `games/kart/sim.js` `TUNING` |
| `aiMistakeCap` | 0.55 | Speed during a small mistake, times the usual | `games/kart/sim.js` `TUNING` |
| `aiMistakeSeconds` | 0.7 | Seconds a small mistake lasts | `games/kart/sim.js` `TUNING` |
| `aiHopChance` | 0.6 | How often a computer kart hops a spinning bar | `games/kart/sim.js` `TUNING` |
| `aiHoldMin` | 0.9 | Shortest wait, in seconds, before a computer kart may fire a power-up | `games/kart/sim.js` `TUNING` |
| `aiHoldCap` | 7 | Longest a computer kart holds a power-up, in seconds | `games/kart/sim.js` `TUNING` |
| `rubberStart` | 20 | The gap to the child before a computer kart eases off or speeds up | `games/kart/sim.js` `TUNING` |
| `rubberSlowMax` | 0.22 | The most a kart far ahead eases off | `games/kart/sim.js` `TUNING` |
| `rubberFastMax` | 0.2 | The most a kart far behind speeds up | `games/kart/sim.js` `TUNING` |
| `rubberAfterFinish` | 0.95 | The least speed a computer kart keeps after the child finishes, times the usual | `games/kart/sim.js` `TUNING` |
| `aiSideShare` | 0.5 | How often a computer kart takes a side route at Cottesloe | `games/kart/graph-race.js` `OPEN_TUNING` |
| `breadcrumb` | 1.0 | Seconds between the spots a kart comes back to at Cottesloe | `games/kart/graph-race.js` `OPEN_TUNING` |

### The flyover

| Setting | Value | What it does | Source |
|---|---|---|---|
| `pass.secs` | 1.6 | Seconds of the low pass beside the road | `games/kart/flyover.js` `FLY` |
| `orbit.secs` | 1.6 | Seconds of the high circle (left out in the Trophy race) | `games/kart/flyover.js` `FLY` |
| `land.secs` | 1.5 | Seconds of the swoop down behind the start line | `games/kart/flyover.js` `FLY` |

### Shared with the other games

| Setting | Value | What it does | Source |
|---|---|---|---|
| `DEFAULT_DAILY_MIN` | 30 | A child's daily play minutes until a grown-up changes them | `shared/clock.js` `TUNING` |
| `MAX_DAILY_MIN` | 180 | The most daily minutes a grown-up can set | `shared/clock.js` `TUNING` |
| `STEP_MIN` | 5 | The step when a grown-up changes the daily minutes | `shared/clock.js` `TUNING` |
| `WARN_MS` | 120000 | A warning shows with this many milliseconds (2 minutes) left | `shared/clock.js` `TUNING` |
| `GRACE_MS` | 240000 | The most extra time (4 minutes) to finish a race after the clock runs out | `shared/clock.js` `TUNING` |
| `DEADZONE` | 0.35 | How far a controller stick moves before it counts | `shared/input.js` `TUNING` |
| `MENU_AXIS` | 0.6 | How far a stick moves to count as a menu move | `shared/input.js` `TUNING` |

</details>

## Look settings

The art is drawn by the game's code: there are no picture files for the coins, bubbles, pads, power-up pictures or
track tiles. Each track's sky runs from the top colour down to the bottom one. A setting that starts with a number
is an item in a list, counted from 0.

<details>
<summary>Show the look settings</summary>

| Setting | Value | What it does | Source |
|---|---|---|---|
| `0.hex` | `#ff3b3b` | Red kart | `games/kart/sim.js` `KART_COLORS` |
| `1.hex` | `#2f7bff` | Blue kart | `games/kart/sim.js` `KART_COLORS` |
| `2.hex` | `#2ecc40` | Green kart | `games/kart/sim.js` `KART_COLORS` |
| `3.hex` | `#ffd21f` | Yellow kart | `games/kart/sim.js` `KART_COLORS` |
| `4.hex` | `#a35bff` | Purple kart | `games/kart/sim.js` `KART_COLORS` |
| `5.hex` | `#ff8a1f` | Orange kart | `games/kart/sim.js` `KART_COLORS` |
| `0` | `#ff6ec7` | Pink, for a computer kart only | `games/kart/sim.js` `RIVAL_EXTRA_COLORS` |
| `1` | `#14c7ff` | Light blue, for a computer kart only | `games/kart/sim.js` `RIVAL_EXTRA_COLORS` |
| `0.sky` | `#4aa8ff`, `#cdeeff` | Sunny Loop sky, top and bottom | `games/kart/track.js` `TRACKS` |
| `0.colors.roadA` | `#6b7a99` | Sunny Loop road | `games/kart/track.js` `TRACKS` |
| `0.colors.curbA` | `#ff4d4d` | Sunny Loop kerb, red with white | `games/kart/track.js` `TRACKS` |
| `1.sky` | `#7b6dff`, `#ffc9e6` | Sky Zigzag sky, purple to pink | `games/kart/track.js` `TRACKS` |
| `1.colors.roadA` | `#4fa3a5` | Sky Zigzag road | `games/kart/track.js` `TRACKS` |
| `1.colors.curbA` | `#ffd23f` | Sky Zigzag kerb, yellow with dark grey | `games/kart/track.js` `TRACKS` |
| `2.sky` | `#4fb2f0`, `#d6f4ff` | Cottesloe sky | `games/kart/track.js` `TRACKS` |
| `2.colors.curbB` | `#2f6fb8` | Cottesloe kerb, blue with white | `games/kart/track.js` `TRACKS` |
| `colour.spring` | `#1fb54a` | Spring bubble and picture | `games/kart/bubbles.js` `BUB` |
| `colour.shield` | `#5b4bff` | Shield bubble and picture | `games/kart/bubbles.js` `BUB` |
| `colour.zoom` | `#ff7a00` | Zoom bubble and picture | `games/kart/bubbles.js` `BUB` |
| `colour.magnet` | `#e5232f` | Magnet bubble and picture | `games/kart/bubbles.js` `BUB` |
| `colour.puddle` | `#12a4e8` | Puddle bubble and picture | `games/kart/bubbles.js` `BUB` |
| `gold` | `#ffc400` | Coin | `games/kart/coins.js` `COIN_VIS` |
| `glowColour` | `#ffd21f` | The soft glow on the road under each coin | `games/kart/coins.js` `COIN_VIS` |
| `chevron` | `#ffd21f` | The arrows on a boost pad | `games/kart/pads.js` `PAD_VIS` |
| `inlay` | `#16213d` | The dark navy of a boost pad | `games/kart/pads.js` `PAD_VIS` |
| `minFps` | 40 | Below this many frames a second for 2 seconds, the game draws less detail so it keeps running smoothly | `games/kart/visuals.js` `VIS` |

</details>

## Voice lines

No voice plays in this release; the game uses sound effects only.

## Sounds

The sounds are recorded sound files, all CC0 (public domain), shipped with the game; each pack is credited in
[THIRD-PARTY.md](../../THIRD-PARTY.md#sounds). The engine hum and the play clock's chime are made by the browser as
they play (Web Audio). There is no music. The sound starts after the first key press or tap.

| Sound | When |
|---|---|
| Engine | A low hum all through the race, higher with speed and with a boost; quiet while paused |
| Count | A soft glass tick for each number of the countdown, and a xylophone note for Go |
| Coin | Your own coin; a row of coins climbs a gentle scale. A computer kart's coin sounds from where it is, fainter with distance |
| Boost | A soft swish for a boost pad, a slipstream boost or a rocket start |
| Hop and land | A spring for a hop or a jump, and a soft thud on landing |
| Bonk | A wooden tock when you hit a spinning bar |
| Gate | A small bell for a checkpoint gate |
| Pop | A bubble pop when you drive through a power-up bubble |
| Power-up | Each of the five has its own short sound when fired |
| Splash | Driving through a puddle |
| Whoosh | Falling off the edge |
| Finish | A gentle bell for finishing the race |
| Chime | The play clock's 2 minute warning and the end of the day's time |

Each sound except the engine and the chime has two to five recorded takes. A take never plays twice in a row, and
each play shifts its pitch and volume a little. A sound that can repeat fast (coins, boosts, bumps) has a short gap
before it can play again, so a run of them never stacks up.

The Sound button, top right, opens Mute, Sound Effects and Music. Mute turns every sound off or on; Sound Effects has
a volume slider. Block Kart has no music. The choices are remembered on the device, for every game and the home page.

## Save data

Everything is saved in the browser on this device. Nothing is sent anywhere.

- With a child picked on the home page, Block Kart keeps three things on the child's profile, under `ltw.profiles`:
  the speed, Auto go (both set in the grown-ups' panel), and the best Trophy race trophy. Stars and stickers from
  each race go on the same profile.
- With no child picked, nothing is saved, and the speed starts on Fast with Auto go on each time.
- Sound is kept for the whole device: mute under `ltw.mute`, music on or off under `ltw.music`, and the two sliders
  under `ltw.effectsVolume` and `ltw.musicVolume`.
- Not saved: the kart colour, the track, race times and coin counts.
- The play clock (`ltw.clock`) is kept for each child. See
  [Saves and the play clock](../../README.md#saves-and-the-play-clock).

## How it is tested

In the development repository (the tests are not part of this download):

- Unit tests check the race rules on their own: each power-up's effect and timing, that a bubble stores one
  power-up and the button fires it once, that computer karts never get a Magnet, the boost bar, the double tap, the
  speeds, the slipstream, the rocket start window (and that an early press never stalls), and the Trophy race
  points, tie-break and trophies.
- A bot plays in a real browser. Careful, sloppy and hands-off drivers all finish Sunny Loop and Sky Zigzag; a
  wobbly driver still collects at least 70% of the coins on the first lap. At Cottesloe, drivers on every side
  route, a corner cutter and coin chasers all finish three laps with no falls and no driving the wrong way.
- It checks the page: the eight karts and their drivers, each power-up's name and button, the Enter key, a click,
  the double tap, the boost bar, the flyover and its skip, the rocket start, a full Trophy race to the trophy card,
  and that the speed and best trophy are kept for each child.
- On a 360 pixel wide phone, all six touch buttons fit on screen, at least 64 pixels across, without overlapping.
- The screenshots on this page come from the same bot's routines, at 1024 by 768.

## Design rules

- **A kart that never steers still finishes.** Walls slide the kart along, and the road steers it onto each jump.
- **Losing costs little.** A fall costs under a second. There are no lives, no health and nobody is knocked out.
- **Bumps are gentle.** A Shield pushes karts aside but never crashes them; a puddle slows a kart for one second
  and never stops or spins it.
- **The race stays close.** Computer karts ease off when far ahead and speed up when far behind, and the back of
  the pack gets more Zooms.
- **Coins are easy to get.** They sit near the middle of the road, the pickup is wide, and close coins slide in.
- **Made for children who cannot read yet.** Each power-up has its own colour and picture, the same on the bubble and the button. The
  Trophy race button wears the best trophy won.
- **The way is clear.** At Cottesloe a packed-sand strip, flags and arrows on the ground show the route across the
  open sand, and cutting across the sand never skips part of a lap.
- **Big buttons.** Every on-screen driving button is at least 64 pixels across.
