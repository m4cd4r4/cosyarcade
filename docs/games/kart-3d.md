# Kart 3D

A 3D kart race against eleven computer drivers. The child picks one of two places by its picture: Meadow Isle, three
laps round floating islands, or Perth, one long road through the city to the stadium. It is faster and busier than
Block Kart, with drifting, things to dodge and rivals who race the child for the coins.

Kart 3D needs a keyboard or a game controller. It has no touch buttons, so its card does not show on tablets and
phones.

Back to [the Cosy Arcade README](../../README.md).

## Contents

- [In this release](#in-this-release)
- [Storyboard](#storyboard)
- [Characters](#characters)
- [Levels](#levels)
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

- Two levels: Meadow Isle (three laps) and Perth (one long road with a start and a finish).
- Eleven computer karts, strung out ahead of the child at the start.
- Auto go and Help, both on for a child's first race. Three speeds: Slow, Fast and Super fast.
- Five power-ups, and the Bonk, a ball that rolls up the road.
- Meadow Isle is made of felt, paper or wood, a different one each time it opens. Perth is made of cardboard.
- Nothing is locked.

## Storyboard

### Choosing a level

Two big pictures and no words. A press on a picture opens that level.

![Choosing a level: a picture of Meadow Isle and a picture of Perth](img/kart-3d/levels.jpg)

### The start screen

It shows before every race, with the karts waiting on the road behind it.

- **Auto go:** the kart drives forward by itself.
- **Help:** bumping a wall costs less speed, the kart lines itself up for jumps, and a long bend starts a drift by
  itself. Short walls stand at the places where a kart is most likely to drive off.
- **Slow, Fast, Super fast:** how fast every kart goes. Faster races also have more things to dodge.
- **Normal, Sharp, Glow, Glow + sky:** how rich the picture is. The first time, the game measures the computer and
  picks one.

The child's choices are kept for the next race. "Go!" starts the countdown.

![The start screen: Auto go, Help, three speeds, four looks and Go](img/kart-3d/start.jpg)

### The countdown

3, 2, 1, then "Go!". A fresh press of drive from 0.3 seconds before Go to 0.4 seconds after it gives a rocket start.
An earlier press is an ordinary start, never a stall.

### Racing

The place shows at the top right ("1st" to "12th"), with the faces of the five drivers nearest the child's place under
it. On Meadow Isle, three flags show the lap. The item the child holds is at the bottom in the middle, with seven coin
dots over it and the coin total beside it.

- **Coins** give a little speed. Every seventh one gives a boost. A big coin counts as ten.
- **Boost pads** on the road give a burst of speed.
- **Drifting:** hold the slide button in a bend. The longer and tighter the drift, the better the sparks: blue, then
  orange, then purple. Letting go gives a boost, longer and stronger for better sparks.
- **Chains:** a near miss, a slipstream, a long jump, a good drift or a won duel each add a link. From the second link
  on, each one gives a boost. A knock, a fall, or ten seconds with no new link on Fast, ends the chain.
- **Slipstream:** two seconds close behind another kart gives a short boost.
- **Duels:** the nearest rival takes the child on for a few seconds. It races for the same coins, blocks the way, and on
  Fast and Super fast leans on the child's kart. Steering into it, or running into it, wins the duel and it drops the
  coins it took. Rivals do not lean on a child who has Help on.

![Racing on Meadow Isle: the road through the wood, with rivals ahead](img/kart-3d/meadow.jpg)

### Falls and bumps

Most of the road has walls, and a kart slides along them. The short cuts on Meadow Isle and the boats on the river in
Perth have open edges. A kart that goes over is caught by a cloud and set back on the road 1.6 seconds after it left.
A knock makes the kart wobble for a moment and lose speed. There are no lives, and nobody is knocked out of a race.

### The finish

Confetti falls and the child's driver cheers. The results card shows the child's place, all twelve drivers in order with
their times, and the coins counted up beside the child's best on that level. The round arrow goes back to the start
screen. The house goes to the home page.
Kart 3D gives no stars or stickers.

![The results card: the place, all twelve drivers and the coin total](img/kart-3d/results.jpg)

## Characters

| Who | What they do |
|---|---|
| The child's kart | Driven by the cat picked for the child on the home page |
| The other cat | The rival who starts furthest up the road |
| Two quokkas, two emus, two kookaburras, a cane toad, a bee, a goanna and a magpie | The other ten rivals. Each has its own habits: how sharp a bend it drifts round, and how often it takes a short cut |
| The giant magpie | Sits on a bent tree over the start of Meadow Isle. On lap 2 it flies down the road dropping coins. On lap 3 it takes three coins from the leader and spills coins for the karts behind. A Shield keeps it off |
| Friends beside the road | Cheer, run along, fly beside a bridge or ride a balloon. Kangaroos run in the park in Perth, and black swans swim on the river. They are never on the road |

The rivals get quicker or slower between races, by how the last one went, for each level and speed. So a child who comes
last meets slower rivals next time, and one who wins easily meets quicker ones.

## Levels

| | Meadow Isle | Perth |
|---|---|---|
| The race | Three laps | One road, start to finish |
| How long | About 1.9 km a lap | About 5.1 km |
| Made of | Felt, paper or wood, in turn | Cardboard |
| Side roads | 3 | 3 |
| Things to dodge on Slow, Fast, Super fast | 5, 13, 16 | 11, 29, 35 |
| Big coins | 6 | 18 |

**Meadow Isle** winds through a wood round one great tree, crosses a bridge to rocky peaks, passes through a yard of toy
blocks, climbs round a cloud and jumps back down to the start. Its three side roads are short cuts with open edges.

**Perth** starts in Kings Park and leaps the freeway into the city. It passes the towers and Elizabeth Quay, follows the
river, crosses the footbridge and ends in the stadium. The light goes from morning through sunset to night on the way. The
side roads go down the stairs by the park, through the lanes, and from boat to boat on the river. The streets come from
OpenStreetMap, widened and bent for karts: it is a toy city, not a map to find your way with. The credit is in
[THIRD-PARTY.md](../../THIRD-PARTY.md).

![Racing through Perth, made of cardboard](img/kart-3d/perth.jpg)

## Items

| Item | What it does |
|---|---|
| Coin | A little speed for a moment. Every seventh one gives a boost |
| Big coin | Counts as ten coins |
| Boost pad | A one second burst of speed |
| Bubble | Holds a power-up, and shows which. It is back after 7 seconds |
| Bonk | A ball that rolls up the road after the kart ahead. A kart it reaches wobbles for one second, then is safe for three |

| Power-up | What it does |
|---|---|
| Spring | 5 seconds of big jumps |
| Shield | 6 seconds safe from Bonks, puddles, the things to dodge and the giant magpie, and a little faster |
| Zoom | 3 seconds at 1.8 times the speed |
| Magnet | 5 seconds of pulling in every coin within 15 metres |
| Puddle | Drops a puddle behind the kart. A kart that drives through it slows for one second |

A kart holds one item at a time.

Things to dodge are a ball that rolls from side to side, a gate that shuts one half of the road and then the other, a
block swinging on ropes, and skittles to weave round or knock down. There is always a way past.

## Controls

| Action | Keyboard | Game controller |
|---|---|---|
| Steer | Left and right arrows, or A and D | Left stick or D-pad |
| Drive forward (Auto go off) | Up arrow or W | A or RT |
| Slow down | Down arrow or S | B or LT |
| Hop, and hold in a bend to drift | Space or Shift | RB |
| Use the item | Enter | LB or X |
| Change the view: far, near, or from the driver's seat | V | Y |
| Start the race from the start screen | Enter | A |

The mouse works on the level pictures, the start screen and the results card. The speaker button beside Home turns all
the sound off and on.

## Gameplay settings

These values are read from the code, and a check fails the release if any of them stops matching it. Distances are
in metres and speeds in metres a second, in the game's world.

<details>
<summary>Show the gameplay settings</summary>

### The race

| Setting | Value | What it does | Source |
|---|---|---|---|
| `laps` | 3 | Laps in a race, on a level with laps | `games/kart3d/sim.js` `TUNING` |
| `topSpeed` | 30 | Top speed on Fast | `games/kart3d/sim.js` `TUNING` |
| `speedClass.slow` | 0.8 | Every kart's speed on Slow, times Fast | `games/kart3d/sim.js` `TUNING` |
| `speedClass.super` | 1.2 | Every kart's speed on Super fast, times Fast | `games/kart3d/sim.js` `TUNING` |
| `rocketEarly` | 0.3 | Seconds before Go that a press still gives a rocket start | `games/kart3d/sim.js` `TUNING` |
| `rocketLate` | 0.4 | Seconds after Go that a press still gives a rocket start | `games/kart3d/sim.js` `TUNING` |
| `slipCharge` | 2 | Seconds behind another kart for a slipstream boost | `games/kart3d/sim.js` `TUNING` |
| `catchTime` | 1.6 | Seconds from going over an open edge to being back on the road | `games/kart3d/sim.js` `TUNING` |
| `wobbleTime` | 1 | Seconds of wobble after a Bonk | `games/kart3d/sim.js` `TUNING` |
| `safeTime` | 3 | Seconds a kart is safe after a Bonk | `games/kart3d/sim.js` `TUNING` |

### Drifts and chains

| Setting | Value | What it does | Source |
|---|---|---|---|
| `rate` | 100 | Points a second for a tight drift at top speed | `games/kart3d/drift.js` `DRIFT` |
| `best` | 600 | The score that gives the longest boost | `games/kart3d/drift.js` `DRIFT` |
| `near` | 1.3 | How close a near miss is | `games/kart3d/chain.js` `CHAIN` |
| `wait` | 10 | Seconds a chain lasts with no new link, on Fast | `games/kart3d/chain.js` `CHAIN` |
| `best` | 8 | The link that gives the longest boost | `games/kart3d/chain.js` `CHAIN` |

### Coins and power-ups

| Setting | Value | What it does | Source |
|---|---|---|---|
| `bonusEvery` | 7 | Coins for a boost | `games/kart3d/power.js` `POWER` |
| `big` | 10 | Coins a big coin counts as | `games/kart3d/power.js` `POWER` |
| `padBoost` | 1 | Seconds of boost from a pad | `games/kart3d/power.js` `POWER` |
| `bubbleBack` | 7 | Seconds before a popped bubble comes back | `games/kart3d/power.js` `POWER` |
| `time.spring` | 5 | Seconds a Spring lasts | `games/kart3d/power.js` `POWER` |
| `time.shield` | 6 | Seconds a Shield lasts | `games/kart3d/power.js` `POWER` |
| `time.zoom` | 3 | Seconds a Zoom lasts | `games/kart3d/power.js` `POWER` |
| `zoomMul` | 1.8 | Speed with a Zoom, times the usual | `games/kart3d/power.js` `POWER` |
| `time.magnet` | 5 | Seconds a Magnet lasts | `games/kart3d/power.js` `POWER` |
| `magnetRadius` | 15 | How far a Magnet reaches | `games/kart3d/power.js` `POWER` |
| `slowTime` | 1 | Seconds a puddle slows a kart | `games/kart3d/power.js` `POWER` |

</details>

## Look settings

<details>
<summary>Show the look settings</summary>

| Setting | Value | What it does | Source |
|---|---|---|---|
| `fov` | 60 | How wide the camera sees, in degrees | `games/kart3d/camera.js` `CAM` |
| `far.dist` | 14 | Camera distance behind the kart, far view | `games/kart3d/camera.js` `VIEWS` |
| `near.dist` | 9 | Camera distance behind the kart, near view | `games/kart3d/camera.js` `VIEWS` |

</details>

On a slower computer the race is drawn with fewer pixels, and then with softer shadows, to keep it smooth. The game
remembers what each level needed on that computer.

## Voice lines

No voice plays in this game.

## Sounds

The engine and the sound effects are made by the browser as they play (Web Audio). Three music tracks, all CC0, play in
turn during a race and stop at the finish; on the last lap of Meadow Isle the music plays a little faster. They are
credited in [THIRD-PARTY.md](../../THIRD-PARTY.md#sounds). Sound starts after the first press. The Sound Effects and Music volumes set in another
game are used here too.

## Save data

Everything is saved in the browser on this device. Nothing is sent anywhere.

- With a child picked on the home page, their profile (`ltw.profiles`) keeps Auto go, Help, the speed, the look, the
  best coin total on each level and how quick the rivals are.
- With no child picked, those are forgotten when the page closes, except the look the game picked for this computer.
- Kept for the whole device: which look Meadow Isle had last (`ltw.kart3d.lookTurn`), and how each level is drawn to stay
  smooth (`ltw.kart3d.raceQuality`).
- The play clock (`ltw.clock`) is kept for each child. See
  [Saves and the play clock](../../README.md#saves-and-the-play-clock).

## How it is tested

In the development repository (the tests are not part of this download):

- Unit tests check the race rules on their own: drifts, chains, power-ups, the things to dodge, duels, falls and the
  rivals' speed between races.
- A bot drives both levels to the results card in a real browser.
- Both levels were timed on an ordinary laptop, and stayed at 50 frames a second or more once the race was three seconds
  old.

## Design rules

- **Losing costs little.** A fall costs a few seconds. There are no lives.
- **A first race needs no skill.** Auto go and Help are on until the child turns them off.
- **There is always a way past** each thing to dodge, and it can be seen in time.
- **Fair rivals.** They get quicker or slower between races, so the next race suits the child better.
- **Choosing a level needs no reading.** The two levels are pictures.
