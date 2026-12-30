# Sky Hop

A side-on platformer. The child picks one of two cats, then runs, jumps and collects gumnuts across 17 levels on
three islands: the Outback, Sky Island and Perth. Each island ends with a big friendly boss. A second cat tags
along as a buddy and points the way if the child stands still.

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

- 17 levels on three islands: the Outback (5), Sky Island (5) and Perth (7). The last level on each island is a
  boss. A fourth island, the Reef, is drawn on the map with a padlock and has no levels yet.
- Two cats to play: Batman can jump a second time in the air, and Roxy floats down slowly while the jump button is
  held.
- Levels open one at a time: finishing a level opens the next dot. A grown-up can open every level for a child with
  Open every level in the grown-ups' panel; the game still records how far that child has really got.
- Stars for gumnuts, three hidden gold coins in every level, a trophy for each island, and a sticker for each
  level.
- Two speeds, Slow and Fast, which a grown-up sets for each child in the grown-ups' panel.
- Keyboard, mouse, touch and game controller.

## Storyboard

### Picking a cat

A child picked on the home page goes straight to the map with the cat they chose in setup; the Change hero button on
the map opens "Pick your hero!". With nobody picked, the game opens on "Pick your hero!": Batman ("Double jump!") and
Roxy ("Hold jump: float!"), each in a painted wooden frame, showing their jump. Tapping a cat opens the map.

![Picking a cat: Batman and Roxy, each with what their jump does](img/sky-hop/start.jpg)

### The map

The map is a sea with islands and a dotted path joining 17 dots. Each dot shows a small picture of its level (a
kangaroo, a gum tree, a pirate ship) and its number on a white badge, so a child who cannot read yet can find "the
ship one". A locked dot shows a padlock instead. Tapping it, or walking toward it, wiggles the padlock with a soft
"not yet" sound, and nothing starts.

The cat stands on a dot, and a sign by it shows the level's number and name, for example "15 Pirate Ship". The sign
sits clear of the other dots. Left and right walk the cat along the path, one dot at a time; jump or Enter starts
that level. A tap on another dot walks the cat there and shows its name; a second tap on that dot starts it.

On a phone held upright the map is bigger than the screen, so the dots stay big enough to tap. It slides along with
the cat, and a finger can slide it to look around.

- A red rim means a dot is open, a gold rim means it is finished. A finished dot shows its best stars and the gold coins found.
- Boss dots are bigger and wear a crown.
- Each island's name sign shows the best trophy won there.
- The "Change hero" button sits at the bottom.
- The lives left show beside a cat's face near the top.

![The map: three islands, 17 dots with a picture on each, the cat on dot 1 with its name sign, and the Reef locked in the corner](img/sky-hop/map.jpg)

### The name sign

Each level opens with its name on a sign for 3 seconds, while the view slides ahead to the flag (or the boss) and
back. The cat cannot move and nothing can hurt it. Any key, tap or controller button skips the sign.

![The name sign for level 1, Red Dirt Run](img/sky-hop/sign.jpg)

### Running, jumping and gumnuts

The child runs right, jumps over pits and critters, and collects gumnuts. The rows of gumnuts are laid out to show
the way: an arc over a pit shows the jump, stairs show a climb. Landing on a critter from above squashes it and
bounces the cat up, higher if jump is held.

The bar at the top shows three hearts, the gumnuts collected out of the level's total, the lives left, and three
slots for gold coins. Checkpoint flags along the way save the spot the cat comes back to.

![Red Dirt Run: gumnuts over the ground, the buddy cat just behind](img/sky-hop/outback.jpg)

If the child stands still for 4 seconds, the buddy cat runs a little ahead and a yellow arrow points to the flag.

### Hearts and lives

A critter touched from the side, a swooping magpie, a shark or a boss costs one heart. The cat is knocked back a
little and cannot be hurt again for a moment. Falling off the bottom of the level also costs a heart and sends the
cat back to the last checkpoint.

When the hearts run out, the cat loses a life, the hearts fill up again and the cat starts from the last
checkpoint. With no lives left, "Oh no!" shows for a moment and the map comes back with the lives full again. Open
levels and gold coins already found are kept.

A 1-up in the level gives a life, and so does every 50th gumnut. A cat can hold up to 9 lives.

### New things, one at a time

Each new piece (a swinging log, a rope, a magpie, an opal) first appears on its own in a quiet stretch of a level.
Later levels mix the pieces together.

![Dusty Track: both cats in bike helmets, which stop magpie swoops, before a crumbly bridge](img/sky-hop/helmet.jpg)

![Cloud Hop on Sky Island: cloud steps above, the next checkpoint flag ahead](img/sky-hop/sky.jpg)

Glow-Worm Night is the one night level. The sky is deep blue with a moon and stars, and glow-worms light up under
the clouds as the cat comes near and stay lit.

![Glow-Worm Night: a light around the cats in the dark](img/sky-hop/night.jpg)

### Perth

The last island is set in and around Perth, with a new kind of piece in each level.

![Kings Park: the city behind, the Federation Walkway ahead](img/sky-hop/kings-park.jpg)

![Rottnest Island: the pink salt lake, where the cat floats](img/sky-hop/rottnest.jpg)

![Cottesloe Beach: swim rings bobbing on the sea](img/sky-hop/cottesloe.jpg)

![Cottesloe Terraces: limestone steps above the beach](img/sky-hop/terraces.jpg)

![Pirate Ship: the playground ship on the beach, its deck, cabin and yellow slide](img/sky-hop/pirate-ship.jpg)

![Fremantle: cranes, containers and boats in the harbour](img/sky-hop/fremantle.jpg)

### Bosses

A boss level has no flag at first. The boss walks about its arena and shows what it is about to do before it does
it. Three stomps on its back win: after each stomp it stands dazed and harmless for a moment, then moves a little
faster. After the third, confetti falls and the flag drops in.

- The emu bobs its head, then charges.
- The goanna waddles towards the cat and leaps.
- The black swan flaps a gust of wind that pushes the cat back (it never costs a heart), honks, then glides low
  across the water. The cat jumps the glide. After it the swan lands tired with its head down, and only then does a
  stomp count.

![Big Emu, the first boss](img/sky-hop/emu.jpg)

![Big Goanna on Sky Island](img/sky-hop/goanna.jpg)

![The black swan flaps a gust at the cat](img/sky-hop/swan.jpg)

### The flag and the end card

Touching the flag (anywhere up its pole) plays a jingle with confetti, and the cats hop. Then the end card shows
the gumnuts collected out of the total, up to three stars, and the gold coins found. "Next!" goes to the next
level, or back to the map after a boss. "Map" goes to the map.

![The flag: confetti, and the cats hop](img/sky-hop/flag.jpg)

![The end card: 27 of 66 gumnuts for one star, no gold coins yet, and a new sticker](img/sky-hop/card.jpg)

### Stars and trophies

| Gumnuts collected | Stars |
|---|---|
| 90% or more | 3 |
| 50% or more | 2 |
| Fewer | 1 |

Each level keeps its best stars; a worse run never lowers them. Stars add to the child's total on the home page.
Each level gives its own sticker the first time it is finished.

Once every level on an island has at least one star, the island gives a trophy: gold if every level there has 3
stars, silver if every level has 2 or more, bronze otherwise. A better trophy replaces a worse one. The trophy
shows on the end card and beside the island's name on the map.

## Characters

| Who | What they do |
|---|---|
| Batman | A small black and white cat. Can jump a second time in the air |
| Roxy | A big tabby and white cat. Holding jump while falling makes them float down slowly |
| The buddy | The other cat. It is always with the hero and does each move a moment later: the same jump, double jump or glide, onto the same rope, swinging log, moving platform or ladder, down the same slide or drain. Standing still, it waits just behind the hero on the same floor. If the hero falls into a pit or the water, the buddy falls in after them and pops back beside them at the checkpoint. It wears whatever the hero is wearing (a kangaroo suit, a dolphin suit or a helmet), and points the way after 4 seconds standing still. It never touches anything in the level: it collects nothing, hurts nothing and opens nothing |
| Cane toad, pinecone, bee | Critters. The toad walks and turns at walls and edges, the pinecone rolls, the bee drifts in a loop. A stomp from above knocks them out; a touch from the side costs a heart |
| Magpie | Sits on a post. When the cat comes near it flaps and calls, then swoops where the cat was. A cat that keeps moving is missed. It can never be knocked out. A bike helmet stops the swoop |
| Seagull | Like the magpie, at the Terraces and Fremantle. A thrown bag of chips brings every gull nearby down to peck at it instead. So does the popcorn at the Pirate Ship |
| Kookaburra | Friendly. Laughs and drops three gumnuts as the cat comes near |
| Quokka | Friendly, on Rottnest. Holds a gumnut and waves as the cat comes near. Stops for a selfie (a camera flash), and the gumnut flies over to the cat |
| Trampoline kangaroo | Friendly. Hops on its trampoline with a heart in its pouch. The heart flies over to the cat, one more even when the cat has all its hearts, then the kangaroo bounces away over the cliff. The trampoline stays |
| Mermaid | Friendly, in a rock pool at the Pirate Ship. Smiles, waves and gives a seaweed flower the first time the cat reaches her. Never blocks or hurts |
| Shark | Swims along the shark net at Cottesloe. Cannot be stomped; a touch costs a heart. Some sharks leap across a small gap every few seconds |
| Emu, goanna, black swan | The three bosses (see [Bosses](#bosses)) |

## Levels

| Level | Name | Island | What is new or special |
|---|---|---|---|
| 1 | Red Dirt Run | Outback | Toads, small pits, hills, a spring flower, the first kangaroo coin |
| 2 | Gum Tree Gully | Outback | A kookaburra, bees, a 1-up, a kangaroo trampoline up a cliff, pinecones |
| 3 | Spinifex Hills | Outback | A swinging log, a moving platform, a billabong to swim in |
| 4 | Dusty Track | Outback | Magpies and a bike helmet, a crumbly bridge, a rope swing over a wide pit, a 1-up |
| 5 | Big Emu | Outback | Boss |
| 6 | Cloud Hop | Sky Island | Opals, cloud steps, a lift, a zoom pad over a wide pit |
| 7 | Windy Heights | Sky Island | The boomerang, among bees, and a 1-up |
| 8 | Glow-Worm Night | Sky Island | The night level, with glow-worms |
| 9 | Top of the Sky | Sky Island | Everything so far mixed together, and a 1-up |
| 10 | Big Goanna | Sky Island | Boss |
| 11 | Kings Park | Perth | A giant boab hiding a 1-up, the Federation Walkway, the DNA Tower, a creek, and a hollow stump down into the Root Cave |
| 12 | Rottnest Island | Perth | Quokkas, a ferry between jetties, the pink salt lake |
| 13 | Cottesloe Beach | Perth | Swim rings, the shark net, a dolphin suit, sculptures on the sand |
| 14 | Cottesloe Terraces | Perth | Ladders, drains, sunbathers, picnic baskets, seagulls and chips, beach balls, beach umbrellas to bounce on |
| 15 | Pirate Ship | Perth | The playground ship on the beach: timber stumps, a ninja frame, a rope net up the stern, the deck, a wavy slide down to the sand, and a mermaid in a rock pool |
| 16 | Fremantle | Perth | A crane that carries the cat over the harbour, container stacks, seagulls |
| 17 | Black Swan | Perth | Boss |

The Root Cave is a small room under Kings Park, reached through a hollow stump. Glowing roots swing like ropes, a
grey root snaps a moment after the cat grabs it (and grows back), and a last root reels the cat up and out.

Every level has three gold coins hidden in it. The levels get harder through each island: critters move faster and
logs, ropes and platforms swing quicker (see [Gameplay settings](#gameplay-settings)).

## Items

| Item | What it does |
|---|---|
| Gumnut | The thing to collect. The share collected sets the stars |
| Gold coin | Three hidden in each level. Kept the moment it is found, even if every life is then lost. Found coins show faded on a replay |
| 1-up | One more life |
| Checkpoint flag | The cat comes back here after a fall or a lost life |
| Spring flower | A big bounce |
| Kangaroo coin | The cat dresses as a kangaroo and jumps much higher. A knock takes the suit instead of a heart |
| Dolphin suit | Swims fast and leaps out of the water with a backflip. A knock takes the suit instead of a heart |
| Opal | 10 seconds of shimmer: the cat runs faster, nothing hurts it, critters it touches are knocked out, and a fall into a pit throws it back up |
| Boomerang | Thrown ahead in a low arc. Knocks out critters, grabs gumnuts, and comes back to the cat. A knock loses it |
| Bike helmet | Stops magpie and seagull swoops until a knock or a fall |
| Bag of chips, popcorn | The cat holds it out in front. Near a seagull, dots show where it will land and the throw key or button shows itself. Thrown, it lures the seagulls away |
| Picnic basket | Landing on the lid pops out a sandwich, worth a gumnut |
| Seaweed flower | Grows by the mermaid's rock pool, and she gives one. Worth a gumnut |

Things in the levels:

| Piece | What it does |
|---|---|
| Moving platform, cloud | Stand on them; a cloud can be jumped up through from below |
| Swinging log | Ride on top, or time a run underneath. Walking into its side hurts |
| Rope swing | Grab it in the air, swing, jump to let go |
| Crumbly ledge | Shakes and drops a moment after the cat lands, and comes back 4 seconds later. A cat that keeps running is always across |
| Kangaroo trampoline, beach umbrella | Bounce the cat up high |
| Zoom pad | Shoots the cat forward over a gap too wide to jump |
| Billabong, sea | The cat swims: hold jump to swim up, let go to sink slowly. After 10 seconds with its head under, it loses a heart and pops up |
| Salt lake | The cat floats on top and can jump out |
| Ferry, crane | Carry the cat across the water |
| Ladder, rope net, drain, hollow stump | Climb with up and down; down at a drain or stump goes under and out the other end |
| Sunbather, beach ball | Nudge the cat back. Neither costs a heart |
| Swim ring | Bobs on the sea. Missing it means a swim, never a hurt |
| Slide | On the Pirate Ship. Walking into its top carries the cat down the wavy tube and out of the foot onto the sand. Never hurts |
| Ship's deck, timber stump, ninja frame | Stand on them; the frame's bars and the yardarms can be jumped up through from below |

## Controls

| Action | Mouse or touch | Keyboard | Game controller |
|---|---|---|---|
| Walk | The left and right buttons | Left and right arrows, or A and D | Left stick or D-pad |
| Jump | The jump button | Space, up arrow or W | A or B |
| Throw (boomerang or chips) | The throw button | X or E | X or Y |
| Climb, go into a drain or stump | The jump button (up) and the down button | Up and down arrows, or W and S | D-pad or stick up and down |
| Pick a level on the map | Tap its dot | Left and right, then Enter or jump | D-pad or stick, then A or B |
| Skip the name sign | Tap | Any key | Any button |
| Pause | The pause button | P or Escape | Start |
| Home | The house button | | Select, on a menu |
| Sound and music | The Sound button, top right: Mute, Sound Effects, Music | | |

The on-screen buttons show on a touch screen. The down button shows only in levels with ladders, drains or stumps,
and the throw button only while the cat holds a boomerang or chips.

The top right holds one bar: the Sound button, the small clock and the pause button. The small clock shows only
while the play clock is on for that child, and a tap on it shows the time left under it for a few seconds. The pause
button and the clock show only when a child has been picked on the home page; the Sound button always shows. A tap on
the Sound button opens three round buttons under it: Mute, Sound Effects and Music. Sound Effects and Music each open
a volume slider. Mute silences everything, the music too; Music at 0 turns off only the music. Moving a slider while
that sound is off turns it back on. All three are remembered on the device, for every game and the home page.

**Slow and Fast** are set by a grown-up, for each child, in the grown-ups' panel on the home page (hold the key
button there for 3 seconds). No game screen shows them. Fast is the game at full speed and the default. Slow runs the
whole game at 0.8 of that speed, so every jump and swing has the same timing, only slower.

## Gameplay settings

These values are read from the code, and a check fails the release if any of them stops matching it. Distances are
in game pixels: one block of ground is 32.

<details>
<summary>Show the gameplay settings</summary>

### The cat

| Setting | Value | What it does | Source |
|---|---|---|---|
| `tile` | 32 | The size of one block, in game pixels | `games/platformer/hero.js` `TUNING` |
| `run` | 215 | Running speed, pixels a second | `games/platformer/hero.js` `TUNING` |
| `jumpV` | -585 | Jump strength (upwards is negative) | `games/platformer/hero.js` `TUNING` |
| `airJumpV` | -530 | Batman's second jump in the air | `games/platformer/hero.js` `TUNING` |
| `glideFall` | 55 | Roxy's falling speed while they float | `games/platformer/hero.js` `TUNING` |
| `gravity` | 1500 | How fast the cat falls | `games/platformer/hero.js` `TUNING` |
| `coyote` | 0.1 | Seconds after running off an edge that a jump still works | `games/platformer/hero.js` `TUNING` |
| `buffer` | 0.12 | Seconds a jump press is remembered before landing | `games/platformer/hero.js` `TUNING` |
| `stompV` | -430 | The bounce off a stomped critter | `games/platformer/hero.js` `TUNING` |
| `stompHeldV` | -560 | The bounce with jump held | `games/platformer/hero.js` `TUNING` |
| `hearts` | 3 | Hearts in each life | `games/platformer/hero.js` `TUNING` |
| `lives` | 5 | Lives to start with, and after running out | `games/platformer/hero.js` `TUNING` |
| `airS` | 10 | Seconds under water before a heart is lost | `games/platformer/hero.js` `TUNING` |
| `introS` | 3 | Seconds the name sign shows | `games/platformer/hero.js` `TUNING` |
| `slowK` | 0.8 | Game speed on Slow | `games/platformer/hero.js` `TUNING` |
| `buddyLag` | 0.18 | Seconds the buddy is behind the hero: it does each move this much later | `games/platformer/hero.js` `TUNING` |
| `buddyBehind` | 40 | Pixels behind the hero the buddy stands, on the same floor | `games/platformer/hero.js` `TUNING` |
| `buddyRopeUp` | 38 | Pixels up the rope above the hero's paws the buddy holds on | `games/platformer/hero.js` `TUNING` |
| `buddyHintS` | 4 | Seconds standing still before the buddy points the way | `games/platformer/hero.js` `TUNING` |
| `maxFailS` | 30 | The most play, in seconds, a fall can send the cat back over | `games/platformer/hero.js` `TUNING` |

### Critters and pieces

| Setting | Value | What it does | Source |
|---|---|---|---|
| `blobSpeed` | 45 | The cane toad's walking speed | `games/platformer/hero.js` `TUNING` |
| `pineSpeed` | 75 | The pinecone's rolling speed | `games/platformer/hero.js` `TUNING` |
| `magRange` | 120 | How close the cat comes before a magpie warns | `games/platformer/hero.js` `TUNING` |
| `magWarnS` | 0.7 | Seconds a magpie warns before it swoops | `games/platformer/hero.js` `TUNING` |
| `magCool` | 1.6 | Seconds a magpie rests on its post after a swoop | `games/platformer/hero.js` `TUNING` |
| `kookaDrops` | 3 | Gumnuts a kookaburra drops | `games/platformer/hero.js` `TUNING` |
| `springV` | -800 | A spring flower's bounce | `games/platformer/hero.js` `TUNING` |
| `trampV` | -980 | A kangaroo trampoline's bounce | `games/platformer/hero.js` `TUNING` |
| `umbV` | -820 | A beach umbrella's bounce | `games/platformer/hero.js` `TUNING` |
| `rooJumpV` | -800 | A jump in the kangaroo suit | `games/platformer/hero.js` `TUNING` |
| `opalS` | 10 | Seconds an opal lasts | `games/platformer/hero.js` `TUNING` |
| `opalRun` | 1.5 | Running speed with an opal, times the usual | `games/platformer/hero.js` `TUNING` |
| `boomRange` | 230 | How far the boomerang flies | `games/platformer/hero.js` `TUNING` |
| `crumbleDelay` | 0.55 | Seconds before a crumbly ledge drops, on the easiest levels | `games/platformer/hero.js` `TUNING` |
| `crumbleBack` | 4 | Seconds before a dropped ledge comes back | `games/platformer/hero.js` `TUNING` |
| `zoomV` | 560 | A zoom pad's speed | `games/platformer/hero.js` `TUNING` |
| `zoomS` | 0.8 | Seconds a zoom pad pushes | `games/platformer/hero.js` `TUNING` |
| `climbV` | 150 | Climbing speed on a ladder | `games/platformer/hero.js` `TUNING` |
| `ferrySailS` | 4.2 | Seconds the Rottnest ferry takes to cross | `games/platformer/hero.js` `TUNING` |
| `craneCarryS` | 2.6 | Seconds the Fremantle crane takes to carry the cat over | `games/platformer/hero.js` `TUNING` |
| `chipsS` | 4 | Seconds the seagulls peck at thrown chips | `games/platformer/hero.js` `TUNING` |
| `ballEveryS` | 2.6 | Seconds between beach balls | `games/platformer/hero.js` `TUNING` |
| `slideS` | 1.1 | Seconds from the top of the Pirate Ship's slide to its foot | `games/platformer/hero.js` `TUNING` |
| `slideWaves` | 3 | Humps in the wavy slide | `games/platformer/hero.js` `TUNING` |
| `slideAmp` | 7 | Pixels each hump rises or dips | `games/platformer/hero.js` `TUNING` |
| `slideOutV` | 330 | How fast the cat shoots out of the slide's foot, forward | `games/platformer/hero.js` `TUNING` |
| `slideOutVy` | -170 | The little hop up as it leaves the slide | `games/platformer/hero.js` `TUNING` |
| `mermaidW` | 30 | Width of the mermaid above her rock pool (looks only) | `games/platformer/hero.js` `TUNING` |
| `mermaidH` | 30 | Height of the mermaid above her rock pool (looks only) | `games/platformer/hero.js` `TUNING` |
| `mermaidMeetR` | 40 | How close the cat comes before the mermaid waves and gives her seaweed flower | `games/platformer/hero.js` `TUNING` |
| `mermaidSmileS` | 1.6 | Seconds the mermaid smiles and waves | `games/platformer/hero.js` `TUNING` |

### Difficulty

Each level has a difficulty from 1 to 5. Each list below gives the value for difficulty 1, 2, 3, 4 and 5.

| Setting | Value | What it does | Source |
|---|---|---|---|
| `diffCritter` | 1, 1.1, 1.25, 1.4, 1.55 | Critter speed, times the usual | `games/platformer/hero.js` `TUNING` |
| `diffBee` | 1, 1.15, 1.3, 1.45, 1.6 | How far bees drift | `games/platformer/hero.js` `TUNING` |
| `diffPlat` | 1, 1.07, 1.14, 1.22, 1.3 | Moving platform speed | `games/platformer/hero.js` `TUNING` |
| `diffLog` | 1, 1.07, 1.14, 1.22, 1.3 | Swinging log speed | `games/platformer/hero.js` `TUNING` |
| `diffRope` | 1, 1.07, 1.14, 1.22, 1.3 | Rope swing speed | `games/platformer/hero.js` `TUNING` |
| `diffMag` | 1, 1.07, 1.14, 1.22, 1.3 | Magpie speed | `games/platformer/hero.js` `TUNING` |
| `diffCrumble` | 1, 0.95, 0.9, 0.85, 0.8 | Time before a crumbly ledge drops | `games/platformer/hero.js` `TUNING` |

### Lives and the map

| Setting | Value | What it does | Source |
|---|---|---|---|
| `nutsPerLife` | 50 | Every this many gumnuts (counted across levels) gives a life | `games/platformer/map.js` `MAP` |
| `livesMax` | 9 | The most lives a cat can hold | `games/platformer/map.js` `MAP` |
| `outPause` | 1.8 | Seconds "Oh no!" shows before the map | `games/platformer/map.js` `MAP` |
| `walkSpeed` | 420 | How fast the cat walks between dots on the map | `games/platformer/map.js` `MAP` |
| `lockShake` | 0.5 | Seconds a locked dot's padlock wiggles when it is tapped or walked toward | `games/platformer/map.js` `MAP` |

### Bosses

| Setting | Value | What it does | Source |
|---|---|---|---|
| `hp` | 3 | Stomps to win | `games/platformer/boss.js` `BOSS` |
| `dazed` | 1.4 | Seconds a boss stands dazed and harmless after a stomp | `games/platformer/boss.js` `BOSS` |
| `emu.tell` | 0.9 | Seconds the emu bobs its head before it charges | `games/platformer/boss.js` `BOSS` |
| `emu.charge` | 230 | The emu's charging speed | `games/platformer/boss.js` `BOSS` |
| `emu.chargeUp` | 35 | Extra charging speed after each stomp | `games/platformer/boss.js` `BOSS` |
| `goanna.leapEvery` | 2.6 | Seconds between the goanna's leaps | `games/platformer/boss.js` `BOSS` |
| `swan.gustV` | 170 | How hard the swan's gust pushes | `games/platformer/boss.js` `BOSS` |
| `swan.tiredS` | 2.6 | Seconds the swan rests tired after a glide (the time to stomp) | `games/platformer/boss.js` `BOSS` |
| `swan.tiredDown` | 0.2 | Seconds less rest after each stomp | `games/platformer/boss.js` `BOSS` |

### Shared with the other games

| Setting | Value | What it does | Source |
|---|---|---|---|
| `DEFAULT_DAILY_MIN` | 30 | A child's daily play minutes until a grown-up changes them | `shared/clock.js` `TUNING` |
| `MAX_DAILY_MIN` | 180 | The most daily minutes a grown-up can set | `shared/clock.js` `TUNING` |
| `STEP_MIN` | 5 | The step when a grown-up changes the daily minutes | `shared/clock.js` `TUNING` |
| `WARN_MS` | 120000 | A warning shows with this many milliseconds (2 minutes) left | `shared/clock.js` `TUNING` |
| `GRACE_MS` | 240000 | The most extra time (4 minutes) to finish a level after the clock runs out | `shared/clock.js` `TUNING` |
| `DEADZONE` | 0.35 | How far a controller stick moves before it counts | `shared/input.js` `TUNING` |
| `MENU_AXIS` | 0.6 | How far a stick moves to count as a menu move | `shared/input.js` `TUNING` |

</details>

## Look settings

Each place has its own colours. The sky runs from the top colour down to the bottom one.

<details>
<summary>Show the look settings</summary>

| Setting | Value | What it does | Source |
|---|---|---|---|
| `outback.skyTop` | `#5fb8f0` | Outback sky, top | `games/platformer/levels.js` `THEMES` |
| `outback.skyBot` | `#ffe2b0` | Outback sky, bottom | `games/platformer/levels.js` `THEMES` |
| `outback.ground` | `#c4562a` | Outback red dirt | `games/platformer/levels.js` `THEMES` |
| `sky.skyTop` | `#9fd8ff` | Sky Island sky, top | `games/platformer/levels.js` `THEMES` |
| `sky.skyBot` | `#fff0fb` | Sky Island sky, bottom | `games/platformer/levels.js` `THEMES` |
| `skyNight.skyTop` | `#1c2560` | Night sky, top: deep blue, never black | `games/platformer/levels.js` `THEMES` |
| `skyNight.skyBot` | `#55509a` | Night sky, bottom | `games/platformer/levels.js` `THEMES` |
| `perth.skyTop` | `#73b9ea` | Kings Park and the swan's river, sky top | `games/platformer/levels.js` `THEMES` |
| `perth.skyBot` | `#ffd396` | The warm afternoon light low in the Perth sky | `games/platformer/levels.js` `THEMES` |
| `perth.river` | `#4a98d2` | The Swan River | `games/platformer/levels.js` `THEMES` |
| `rottnest.lake` | `#f2a3bd` | Rottnest's pink salt lake | `games/platformer/levels.js` `THEMES` |
| `rottnest.sea` | `#2fb7c9` | The sea round Rottnest | `games/platformer/levels.js` `THEMES` |
| `cottesloe.sea` | `#22c3cf` | The sea at Cottesloe | `games/platformer/levels.js` `THEMES` |
| `cottesloe.sand` | `#f7efd8` | The sand at Cottesloe | `games/platformer/levels.js` `THEMES` |
| `fremantle.sea` | `#2f86b8` | Fremantle harbour | `games/platformer/levels.js` `THEMES` |
| `playground.sea` | `#25b9cc` | The sea behind the Pirate Ship | `games/platformer/levels.js` `THEMES` |
| `playground.sand` | `#f5e8c6` | The beach in the Pirate Ship's backdrop | `games/platformer/levels.js` `THEMES` |
| `nightDark` | 0.66 | How much the night level darkens the ground and clouds away from the light | `games/platformer/hero.js` `TUNING` |

</details>

## Voice lines

No voice plays in this release; the game uses sound effects only.

## Sounds

Most sounds are recorded sound files, CC0 (public domain). The springs, the ball, the landing, the stomp, the kookaburra
and two of the music tracks are AI-made, with Stable Audio 3. All ship with the game and are credited in
[THIRD-PARTY.md](../../THIRD-PARTY.md#sounds). The play clock's chime is made by the browser as it plays (Web Audio).

Each island has its own music: a guitar tune in the Outback, a lullaby with bells on Sky Island, and a bossa nova guitar in
Perth. It plays in the levels, fades out at the flag, and is off on the map. After the tune ends there is a quiet gap of
30 to 90 seconds before it plays again.

| Sound | When | Sounds like |
|---|---|---|
| Jump | The cat jumps; Batman's second jump has its own sound | A soft paw push-off on grass; a cloth flap for the second jump |
| Collect | A gumnut is picked up | A light clink of chips or a coin |
| Stomp | A critter or a boss is stomped, or hit by the boomerang | A short, soft squash |
| Hurt | A heart is lost | A gentle low "uh-oh" |
| Spring, trampoline, umbrella | A bounce | A low, soft thump; deeper for the trampoline and the umbrella |
| Checkpoint | A checkpoint flag, a gold coin found the first time, a boss beaten, a dot opening on the map | One gentle bell |
| One up | An extra life | A short run of plucked notes |
| Respawn | The cat comes back at a checkpoint | A soft shimmer |
| Land | The cat lands from a height | A very quiet pat; a soft thud for a big drop |
| Not yet | A locked dot on the map is tapped or walked toward | A soft tap |
| Suit sounds | Putting on or losing the kangaroo suit, the dolphin suit or the helmet, and jumping in them | Plucked notes going on (a splash for the dolphin, a wooden tock for the helmet), a pop coming off, a deep thump or a splash for each jump |
| Opal sounds | An opal picked up, running out, and throwing the cat out of a pit | Notes rising, notes falling, a whoosh and three notes |
| Boomerang | Thrown and caught | A whoosh, a soft clack |
| Magpie and seagull | A call, then a swoop; a bonk when a helmet stops it | A recorded magpie or gull call, a whoosh, a hollow wooden knock |
| Kookaburra | A laugh as it drops a gumnut | A short, warm chuckle |
| Swan | A gust of wind from its wings; a honk before it glides | A breath of wind, a recorded black swan honk |
| Splash | Into the water | A small splash |
| Glow-worms | A colony lights up | A tiny glass twinkle |
| Selfie | A quokka's camera flash | A camera click and three notes |
| Rope, zoom, ladder, drain | Grabbing and letting go of a rope, a zoom pad, each ladder rung, into and out of a drain | A rope creak, whooshes, a light wooden step, a gurgle and a plop |
| Terraces | A basket popping, chips thrown, a beach ball bump | A pop and notes, a paper rustle, a soft hollow bop |
| Pirate Ship | A whee down the slide, a soft harp run as the mermaid waves | A long whoosh, plucked notes and a twinkle |
| Click | A step on the map and every button | A small click |
| Jingle | Reaching the flag | A run of plucked notes ending on a bell |

Most sounds have two to six takes, and a different one plays each time. Every sound comes out a little higher or lower and
louder or softer each time. A sound asked for again too soon is skipped, so a run of gumnuts or ladder rungs never piles up. Critters,
birds and things the cat bumps are heard from their side of the screen. Mute silences everything.

## Save data

Everything is saved in the browser on this device. Nothing is sent anywhere.

- With a child picked on the home page, Sky Hop keeps their progress on the child's profile, under
  `ltw.profiles`: how many levels are open, the most gumnuts and the best stars in each level, the gold coins
  found, the island trophies, the speed, the running gumnut count and the lives. The cat chosen is kept on the
  profile too. Open every level is kept there as well, under `levels`, shared with Chess and Pebble Isle.
- `skyhop.v1` holds the last cat picked. With no child picked, it also holds all the progress above.
- Sound is kept for the whole device and is shared with the other games and the home page: mute under `ltw.mute`,
  music on or off under `ltw.music`, and the two sliders under `ltw.effectsVolume` and `ltw.musicVolume`. An older Sky Hop save that had its own sound setting hands it over once; the game no longer uses that setting.
- Progress is saved when a cat is picked, a gold coin is found, a life is won or lost, or a level is finished. The
  speed is set in the grown-ups' panel and kept for each child.
- The play clock (`ltw.clock`) is kept for each child. See
  [Saves and the play clock](../../README.md#saves-and-the-play-clock).

## How it is tested

In the development repository (the tests are not part of this download):

- Unit tests check each piece on its own: that the trampoline clears its cliff, the rope is needed for its pit,
  a running cat always crosses a crumbly bridge, magpies miss a moving cat, every gold coin can be reached, the
  night level is never black, each new piece appears alone before it is mixed with others, and no fall costs more
  than 30 seconds of play.
- A bot plays every level in a real browser with both cats, at four different timings of the moving pieces, and
  must reach the flag every time; it also beats each boss in exactly three stomps, and plays the levels on Slow.
  A sloppy bot with slow reactions must still finish level 1.
- It checks the map (open levels, lives running out, the trophy), the end card, the gold coins being kept, and
  that there are no console errors.
- The screenshots on this page come from the same bot, at 1024 by 768.

## Design rules

- **One new thing at a time.** Each piece appears alone in a quiet stretch before it is mixed with others, and the
  difficulty rises one step a level.
- **The gumnuts show the way.** An arc of gumnuts over a pit shows the jump.
- **Losing costs little.** A fall sends the cat back at most 30 seconds. Running out of lives keeps every open level
  and gold coin found.
- **Moving is safe.** Magpies miss a running cat, and a running cat always crosses a crumbly bridge.
- **Water is kind.** The cat swims, floats and never drowns; a missed swim ring means a swim.
- **Bosses are gentle.** Each one shows what it will do first, stands still after a stomp, and the swan's gust only
  pushes.
- **Night is never scary.** Deep blue with a moon and stars, and the cat, gumnuts and critters always show.
- **Big buttons.** Every button and map dot is at least 64 pixels across.
