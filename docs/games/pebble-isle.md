# Pebble Isle

A small island to look after, played as a cartoon cat. The child picks fruit, grows a garden, sleeps to start a
new day, and earns hearts that open more islands: a stable with a horse to care for and ride, a village of
Australian animals, and an island of small games. There is a house with chores and a bedtime routine, a picture
book to fill, and a board of a few jobs each day. Nothing can be lost or failed, and nothing wilts while the child
is away.

Back to [the Cosy Arcade README](../../README.md).

## Contents

- [In this release](#in-this-release)
- [Storyboard](#storyboard)
- [Characters](#characters)
- [Places](#places)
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

- Four islands: Home Isle, Stable Isle, Critter Village and Games Isle, opened by hearts the child earns.
- A two-storey house: bedroom and kitchen downstairs; bathroom, laundry and living room upstairs, opened by hearts.
- Fruit trees, a 12-square garden with six crops, and a day that moves on only when the cat goes to bed.
- A horse with six coats and six kinds of care, a saddle and a trail ride with logs to jump.
- Three animal neighbours with picture requests, a swap stall with eight pieces of furniture, and decorating.
- Four games: pairs, sorting, a pebble pattern and fishing.
- A picture board of jobs each day, presents for finishing it, and a picture book of bugs, fish, crops and friends.
- Sizes and timings that change with the child's age (see [Gameplay settings](#gameplay-settings)).
- Keyboard, mouse, touch and game controller.

## Storyboard

### Fruit and the basket

The cat walks about Home Isle. A yellow arrow and ring mark what the big hand button will do next. Near a full tree,
a press shakes it: 1 to 3 fruit drop and the tree is bare until morning. Walking over a fruit picks it up into the
pocket, the row of slots along the bottom.

![The target ring on a pear tree, with a full row of fruit in the pocket](img/pebble-isle/fruit.jpg)

When the pocket is full, the cat shakes its head with a soft "no". At the basket by the house door, a press empties
the pocket: 1 heart for each thing, and the hearts fly up to the counter at the top of the screen.

![The basket: hearts fly up as the pocket empties](img/pebble-isle/basket.jpg)

### The garden

A press on an empty garden square opens six seed packets: carrot, pumpkin, tomato, lettuce, sunflower and tulip. A
press on a planted square waters it: a watering can pops into the cat's paw, drops fall and the soil darkens.

![Watering: the can over a row of seeds](img/pebble-isle/watering.jpg)

A crop has four stages: seed, sprout, bud and grown. Each night it was watered, it grows one stage. An unwatered
crop waits; it never dries out or dies. A grown crop comes up with a burst of stars and goes into the
pocket. If the pocket is full, it stays in the ground until there is room.

![A grown garden: sunflower, tulip, pumpkin and more, ready to pick](img/pebble-isle/grown.jpg)

### Bedtime and the next day

Time moves only when the cat sleeps. The bed in the house is made in three presses (blanket, pillow, teddy), and a
press on the made bed starts the night: a moon, then the sun and the new day's number. Any press skips it. In the
morning the trees are full again, watered crops have grown, and the washing on the airer is dry.

Sleeping earns a star, and a second star when the bedtime routine was done first: pyjamas, a story and the lamp
off, with a bath and teeth before them once the bathroom is open.

![Night: the moon over the island](img/pebble-isle/night.jpg)

### The boat

Three docks on Home Isle sail to the other islands. Each opens once the child has enough hearts: 5 for Stable Isle,
15 for Critter Village and 25 for Games Isle. Hearts are never spent, so an island once open stays open. Too early,
a bubble over the boat shows the hearts it needs and the cat shakes its head. The crossing takes about 3 seconds,
and any press skips it. When a grown-up has turned on Open every level for the child in the grown-ups' panel,
every boat sails, still spending no hearts; the rooms upstairs still open by hearts.

![The docks: with 3 hearts, the bubble says the boat needs 5](img/pebble-isle/boat.jpg)

### The horse

On the first visit to Stable Isle the child picks the horse's coat from six.

![The coat picker: six horse faces to choose from](img/pebble-isle/coat.jpg)

Then there are six kinds of care, each paying 1
heart and 1 bond point once a day: hay from the store, a treat (a carrot or an apple from the pocket), water in the
trough, brushing away four dusty patches, a wash with a sponge and a rinse, and mucking out the straw piles the hay
leaves. The horse is never hungry, dirty or sad, and the bond only goes up.

![Brushing the grey horse, with the bond meter above the stable](img/pebble-isle/care.jpg)

At 6 bond points the saddle stand opens, with four saddle colours. At 9, once the horse has been brushed that day,
the child can ride the trail. One press trots, another walks. A log glows as it comes near: a press in time jumps
it, and with no press the horse steps over. There is no fall and no way to fail. The first ride each day ends with a
rosette, a heart and a star, and every three rosettes open a new colour of bunting for the yard.

![The trail ride: the horse jumps a log](img/pebble-isle/ride.jpg)

### Critter Village

A quokka moves into the village on the first visit. A picture bubble over it shows what it would like: a fruit, or a
crop the child has or is growing. A press hands things over, from the basket first and then the pocket. A finished
errand pays a heart, a star and a friendship point. Five points fill its meter, earn its sticker, and the next
neighbour moves in: the kookaburra, then the emu. A half-done request waits as long as it takes.

![A neighbour's request: two apples, with the friendship meter below](img/pebble-isle/errand.jpg)

At the swap stall, the other cat trades furniture for fruit and crops, never for hearts: a chair, table, rug, lamp,
plant, shelf, beanbag and picture frame, each bought once. Bought pieces wait in a chest in the house, and the child
places them on the floor squares, then turns or moves them. Placing a piece for the first time pays a heart and a
star.

![The swap stall: eight pieces of furniture, each with its price in fruit or crops](img/pebble-isle/stall.jpg)

### Games Isle

Four small games, each played at a table on the island. Every round ends with a star and a fanfare; the first round
of the day pays a heart, and the first round ever of each game earns its sticker. No game can be lost, and leaving
costs nothing.

- **Pairs:** turn over two cards at a time to find matching pictures. Younger children get 6 cards, shown face up
  for a moment at the start; older children get 12.

![Pairs: two tomatoes found, four cards still face down](img/pebble-isle/pairs.jpg)

- **Sorting:** put each thing in the basket of its colour. Older children then sort by shape (round, long, star) and
  by count (baskets for one, two and three).

![Sorting: six fruit and vegetables over red, yellow and green baskets](img/pebble-isle/sorting.jpg)

- **Pebble pattern:** copy a row of coloured pebbles from a tray: 3 pebbles in 3 colours, or 5 in 4 colours. Each
  colour has its own white mark, so colours that look alike can still be told apart.

![Pebble pattern: the row to copy on top, two pebbles placed](img/pebble-isle/pattern.jpg)

- **Fishing:** cast from the pier, wait for a fish's shadow to reach the float, and pull when it dips. Three fish
  make a round. A missed fish swims off and another comes.

![Fishing: the float dips as a fish bites](img/pebble-isle/fishing.jpg)

### The house

The door on Home Isle leads inside. Downstairs:

- **Toys:** tip the toys out of their tubs, then carry each one back to the tub of its colour.
- **Cooking:** pick a picture recipe (fruit, soup or salad), take the three things from the basket or pocket,
  chop each one with three presses, then stir the pot. Eating at the table leaves a bowl and the pot in the sink,
  to scrub clean.
- **The bed** and the bedtime routine (see [Bedtime and the next day](#bedtime-and-the-next-day)), with a picture
  story from the bookshelf.

![The toys out of their tubs, ready to tidy](img/pebble-isle/toys.jpg)

![Cooking: chopping at the counter](img/pebble-isle/cooking.jpg)

Upstairs opens with the bathroom at 10 hearts; the laundry follows at 20 and the living room at 30. Until then, a
baby gate closes each room.

- **Bathroom:** a bath to scrub the bubbles off the cat, teeth to brush in the mirror, and a basin for muddy paws.
  Once the bathroom is open, gardening leaves muddy paw prints on the floors, which the broom sweeps away.
- **Laundry:** the pyjamas, nightcap, towel and tea towel go in the basket after use. Load the washer, wash, hang
  them on the airer, sleep, then fold them.
- **Living room:** a nap on the sofa (no day passes) and a jigsaw of the child's own island.

![The bath: scrubbing the bubbles off the cat](img/pebble-isle/bath.jpg)

![The jigsaw: half of the island in place](img/pebble-isle/jigsaw.jpg)

Each chore pays a heart.

### Today's jobs and presents

Each real calendar day brings a board of picture jobs: 2 for younger children, 3 for older ones, all things the
child already knows (plant a seed, pick fruit, make the bed). It opens from the sign by the house or the button at
the top. Jobs can be done in any order, and nothing counts down. The next day brings a new board, finished or not.

![Today's board: three picture jobs, with short words for an older child](img/pebble-isle/today.jpg)

A finished board leaves a wrapped present by the house door. Walking into it opens it: a star and a new thing for
the island or the cat (a hat, a garden windmill, a scarf, a paint job for the boat, a bow for the horse). Every fifth
present builds a swing and slide by the garden.

![A present waiting by the house door](img/pebble-isle/present.jpg)

### The picture book

The book has four pages: bugs, fish, garden and friends. Something not yet found is grey; found, it shows in colour
with how many times. Six bugs live on the islands. A press near one swings the net. A miss loses nothing, and the
bug hops to another perch. The first catch of each bug or fish pays a heart, the first bug ever earns a sticker, and
a full page earns a star and that page's sticker. The garden and friends pages fill from ordinary play. The play
clock rests while the book is open.

![The book's friends page: the horse found, the others still grey](img/pebble-isle/book.jpg)

## Characters

| Who | What they do |
|---|---|
| The child's cat | The child plays as this cat. It is the cat chosen for the child on the home page: Batman (a small black and white cat) or Roxy (a big tabby and white cat). With no child picked, it is Batman |
| The other cat | Runs the swap stall in Critter Village |
| The horse | Lives on Stable Isle. Ambles about its yard, comes to the trough for water, turns to the cat when it comes near, and nuzzles. Its coat is chosen by the child |
| The neighbours | A quokka, a kookaburra and an emu, who move into Critter Village one at a time |
| Bugs | A ladybird, butterfly and snail on Home Isle; a grasshopper and beetle on Stable Isle; a dragonfly in Critter Village |
| Fish | Blue, orange and pink, caught on Games Isle |

## Places

| Place | Opens at | What is there |
|---|---|---|
| Home Isle | Always | Four fruit trees (two apple, an orange and a pear), the basket, the jobs sign, two garden beds of six squares, three docks, the house door |
| The house, downstairs | Always | Bed, lamp, bookshelf, wardrobe, toy tubs, stove, table, sink, broom, the picture book's stand, the stairs, the furniture chest |
| The house, upstairs | 10 hearts | Bathroom (10), laundry (20) and living room (30), each behind a baby gate until it opens |
| Stable Isle | 5 hearts | The horse's yard, hay store, trough, wash tub, barrow, saddle stand, the stall board for rosettes, and a trail with three logs |
| Critter Village | 15 hearts | Three huts for the neighbours and the swap stall |
| Games Isle | 25 hearts | The pairs table, the sorting stand, the pebble path and the fishing pier |

## Items

The pocket holds fruit (apple, orange, pear) and crops (carrot, pumpkin, tomato, lettuce, sunflower, tulip). Each
slot stacks up to 10 of one kind. Younger children have 6 slots, older children 12. Fish and bugs go into the
picture book, not the pocket.

| Item | Used for |
|---|---|
| Any fruit or crop | The basket (1 heart each), neighbours' requests, the swap stall's prices |
| Apple, carrot | A treat for the horse |
| Apple, orange, pear | The fruit recipe |
| Carrot, pumpkin, tomato | The soup recipe |
| Lettuce, tomato, carrot | The salad recipe |

## Controls

| Action | Mouse or touch | Keyboard | Game controller |
|---|---|---|---|
| Walk | Tap the ground, or a thing to walk to it | Arrow keys or W, A, S, D | Left stick or D-pad |
| Do the thing marked | The big hand button, or tap the thing | Space or Enter | A |
| Pick from a row of pictures | Tap the picture | Arrow keys then Space, or the number keys | Left and right, then A |
| Close a picker, the book or a board | The cross | Escape | B |
| Turn the book's pages | Tap a page tab | 1 to 4 | |
| Skip the night or the crossing | Tap | Any key | Any button |
| Pause | The pause button | P or Escape | Start |
| Home | The house button | | Select, on a menu |
| Sound and music | The Sound button, top right: Mute, Sound Effects, Music | | |

Holding the action brushes, scrubs, stirs and washes; tapping it works as well. The hand button shows a picture of
what it will do next.

The top right holds one bar: the Sound button, the small clock and the pause button. The small clock shows only
while the play clock is on for that child, and a tap on it shows the time left under it for a few seconds. The pause
button and the clock show only when a child has been picked on the home page; the Sound button always shows. A tap on
the Sound button opens three round buttons under it: Mute, Sound Effects and Music. Sound Effects and Music each open
a volume slider. Mute silences everything, the music too; Music at 0 turns off only the music. Moving a slider while
that sound is off turns it back on. All three are remembered on the device, for every game and the home page.

## Gameplay settings

These values are read from the code, and a check fails the release if any of them stops matching it. "Younger"
means a child set up as Age 4 or Age 5; "older" means Age 6 or Age 7. The setting names in the first column are
code names: `kindy` is Age 4, `pre-primary` is Age 5, `year-1` is Age 6 and `year-2` is Age 7.

<details>
<summary>Show the gameplay settings</summary>

### Islands, hearts and the pocket

| Setting | Value | What it does | Source |
|---|---|---|---|
| `ISLAND_HEARTS.stable` | 5 | Hearts that open Stable Isle | `games/village/sim.js` `TUNING` |
| `ISLAND_HEARTS.village` | 15 | Hearts that open Critter Village | `games/village/sim.js` `TUNING` |
| `ISLAND_HEARTS.games` | 25 | Hearts that open Games Isle | `games/village/sim.js` `TUNING` |
| `HOUSE.ROOM_HEARTS.bath` | 10 | Hearts that open the bathroom (and the stairs) | `games/village/sim.js` `TUNING` |
| `HOUSE.ROOM_HEARTS.laundry` | 20 | Hearts that open the laundry | `games/village/sim.js` `TUNING` |
| `HOUSE.ROOM_HEARTS.living` | 30 | Hearts that open the living room | `games/village/sim.js` `TUNING` |
| `POCKET_SLOTS_BY_LEVEL.kindy` | 6 | Pocket slots, younger children | `games/village/sim.js` `TUNING` |
| `POCKET_SLOTS_BY_LEVEL.year-1` | 12 | Pocket slots, older children | `games/village/sim.js` `TUNING` |
| `POCKET_SLOTS_DEFAULT` | 6 | Pocket slots with no child picked | `games/village/sim.js` `TUNING` |
| `STACK` | 10 | How many of one kind fit in one slot | `games/village/sim.js` `TUNING` |
| `HEARTS_PER_ITEM` | 1 | Hearts for each thing put in the basket | `games/village/sim.js` `TUNING` |
| `FRUIT_MIN` | 1 | Fewest fruit a shaken tree drops | `games/village/sim.js` `TUNING` |
| `FRUIT_MAX` | 3 | Most fruit a shaken tree drops | `games/village/sim.js` `TUNING` |
| `GROW_STAGES` | 4 | A crop's stages: seed, sprout, bud, grown | `games/village/sim.js` `TUNING` |

### Walking and timing

| Setting | Value | What it does | Source |
|---|---|---|---|
| `WALK_SPEED` | 7 | The cat's top speed, in island units a second | `games/village/sim.js` `TUNING` |
| `REACH` | 3.4 | How far in front of the cat the hand button reaches | `games/village/sim.js` `TUNING` |
| `PICKUP_R` | 1.0 | Walking this close to a fruit picks it up | `games/village/sim.js` `TUNING` |
| `SLEEP_MS` | 2500 | The night, in milliseconds; any press skips it | `games/village/sim.js` `TUNING` |
| `SAIL_MS` | 3000 | The boat crossing, in milliseconds; any press skips it | `games/village/sim.js` `TUNING` |
| `SAVE_MS` | 4000 | While the cat walks, its place is saved this often (milliseconds) | `games/village/sim.js` `TUNING` |

### The horse

| Setting | Value | What it does | Source |
|---|---|---|---|
| `HORSE.HEART_PER_CARE` | 1 | Hearts for each kind of care, once a day | `games/village/sim.js` `TUNING` |
| `HORSE.BOND_PER_CARE` | 1 | Bond points for the same | `games/village/sim.js` `TUNING` |
| `HORSE.BOND_PER_HEART` | 3 | Bond points that fill one heart on the bond meter | `games/village/sim.js` `TUNING` |
| `HORSE.BOND_HEARTS` | 5 | Hearts on the bond meter | `games/village/sim.js` `TUNING` |
| `HORSE.TREATS` | `carrot`, `apple` | What the horse takes as a treat | `games/village/sim.js` `TUNING` |
| `HORSE.PATCHES` | 4 | Dusty patches to brush | `games/village/sim.js` `TUNING` |
| `HORSE.WASH_PATCHES` | 4 | Soapy patches to scrub | `games/village/sim.js` `TUNING` |
| `HORSE.MUCK_PILES` | 3 | Straw piles to muck out after the hay | `games/village/sim.js` `TUNING` |
| `HORSE.SADDLE_BOND` | 6 | Bond points that open the saddle | `games/village/sim.js` `TUNING` |
| `HORSE.RIDE_BOND` | 9 | Bond points that open riding | `games/village/sim.js` `TUNING` |
| `HORSE.TRAIL_LOGS` | 3 | Logs on the trail | `games/village/sim.js` `TUNING` |
| `HORSE.JUMP_WINDOW_BY_LEVEL.kindy` | 4.2 | How early a press still jumps a log, younger children (island units) | `games/village/sim.js` `TUNING` |
| `HORSE.JUMP_WINDOW_BY_LEVEL.year-1` | 2.6 | The same, older children | `games/village/sim.js` `TUNING` |
| `HORSE.RIDE_HEARTS` | 1 | Hearts for the first ride of a day | `games/village/sim.js` `TUNING` |
| `HORSE.ROSETTES_PER_BUNTING` | 3 | Rosettes that open the next bunting colour | `games/village/sim.js` `TUNING` |

### The house

| Setting | Value | What it does | Source |
|---|---|---|---|
| `HOUSE.HEARTS` | 1 | Hearts for each chore | `games/village/sim.js` `TUNING` |
| `HOUSE.BED_STEPS` | 3 | Presses to make the bed | `games/village/sim.js` `TUNING` |
| `HOUSE.TOYS_BY_LEVEL.kindy` | 4 | Toys to tidy (two colours), younger children | `games/village/sim.js` `TUNING` |
| `HOUSE.TOYS_BY_LEVEL.year-1` | 6 | Toys to tidy (three colours), older children | `games/village/sim.js` `TUNING` |
| `HOUSE.CHOPS` | 3 | Presses to chop one thing | `games/village/sim.js` `TUNING` |
| `HOUSE.STIR_S` | 2.0 | Seconds of holding the button to stir the pot | `games/village/sim.js` `TUNING` |
| `HOUSE.DISHES_PER_MEAL` | 2 | Dishes a meal leaves in the sink | `games/village/sim.js` `TUNING` |
| `HOUSE.SPOTS` | 3 | Dirty spots on each dish | `games/village/sim.js` `TUNING` |
| `HOUSE.BATH_SPOTS` | 4 | Bubble patches to scrub off the cat | `games/village/sim.js` `TUNING` |
| `HOUSE.TEETH_SPOTS` | 3 | Spots to brush off the smile | `games/village/sim.js` `TUNING` |
| `HOUSE.PRINTS_MAX` | 8 | Most muddy paw prints in the whole house | `games/village/sim.js` `TUNING` |
| `HOUSE.SWEEP_PASSES` | 3 | Broom strokes to sweep away one print | `games/village/sim.js` `TUNING` |
| `HOUSE.NAP_MS` | 4000 | The sofa nap, in milliseconds | `games/village/sim.js` `TUNING` |
| `HOUSE.JIGSAW_BY_LEVEL.kindy` | 4 | Jigsaw pieces (2 by 2), younger children | `games/village/sim.js` `TUNING` |
| `HOUSE.JIGSAW_BY_LEVEL.year-1` | 9 | Jigsaw pieces (3 by 3), older children | `games/village/sim.js` `TUNING` |

### Critter Village

| Setting | Value | What it does | Source |
|---|---|---|---|
| `VILLAGE.RESIDENTS` | `quokka`, `kookaburra`, `emu` | The neighbours, in the order they move in | `games/village/sim.js` `TUNING` |
| `VILLAGE.REQ_BY_LEVEL.kindy` | 1, 2 | Things a request asks for (fewest, most), younger children | `games/village/sim.js` `TUNING` |
| `VILLAGE.REQ_BY_LEVEL.year-1` | 2, 3 | The same, older children, who are sometimes asked for a second kind as well | `games/village/sim.js` `TUNING` |
| `VILLAGE.HEARTS` | 1 | Hearts for each errand | `games/village/sim.js` `TUNING` |
| `VILLAGE.FRIEND_MAX` | 5 | Errands that fill a neighbour's meter | `games/village/sim.js` `TUNING` |
| `VILLAGE.PLACE_HEARTS` | 1 | Hearts for placing a piece of furniture the first time | `games/village/sim.js` `TUNING` |

The swap stall's prices are one kind of thing, 2 or 3 of it, for younger children, and up to two kinds, 3 to 5 in
all, for older children (`VILLAGE.PRICES` in `games/village/sim.js`).

### Games Isle

| Setting | Value | What it does | Source |
|---|---|---|---|
| `GAMES.HEARTS` | 1 | Hearts for the first round of each game each day | `games/village/sim.js` `TUNING` |
| `GAMES.PAIRS.CARDS.young` | 6 | Pairs cards, younger children | `games/village/sim.js` `TUNING` |
| `GAMES.PAIRS.CARDS.old` | 12 | Pairs cards, older children | `games/village/sim.js` `TUNING` |
| `GAMES.PAIRS.PREVIEW_MS.young` | 2000 | Milliseconds every card shows face up at the start, younger children | `games/village/sim.js` `TUNING` |
| `GAMES.PAIRS.PREVIEW_MS.old` | 0 | The same, older children | `games/village/sim.js` `TUNING` |
| `GAMES.SORT.ROUNDS.young` | `colour` | Sorting rounds, younger children | `games/village/sim.js` `TUNING` |
| `GAMES.SORT.ROUNDS.old` | `colour`, `shape`, `count` | Sorting rounds, older children | `games/village/sim.js` `TUNING` |
| `GAMES.PATTERN.LEN.young` | 3 | Pebbles to copy, younger children | `games/village/sim.js` `TUNING` |
| `GAMES.PATTERN.LEN.old` | 5 | Pebbles to copy, older children | `games/village/sim.js` `TUNING` |
| `GAMES.PATTERN.COLOURS.young` | 3 | Pebble colours, younger children | `games/village/sim.js` `TUNING` |
| `GAMES.PATTERN.COLOURS.old` | 4 | Pebble colours, older children | `games/village/sim.js` `TUNING` |
| `GAMES.FISH.WINDOW_MS.young` | 1500 | Milliseconds after the float dips that a pull still lands the fish, younger children | `games/village/sim.js` `TUNING` |
| `GAMES.FISH.WINDOW_MS.old` | 1000 | The same, older children | `games/village/sim.js` `TUNING` |
| `GAMES.FISH.ROUND` | 3 | Fish to a round | `games/village/sim.js` `TUNING` |

### Today's jobs and the picture book

| Setting | Value | What it does | Source |
|---|---|---|---|
| `TODAY.JOBS_BY_LEVEL.kindy` | 2 | Jobs on the board, younger children | `games/village/sim.js` `TUNING` |
| `TODAY.JOBS_BY_LEVEL.year-1` | 3 | Jobs on the board, older children | `games/village/sim.js` `TUNING` |
| `TODAY.BIG_EVERY` | 5 | Presents opened for each big present | `games/village/sim.js` `TUNING` |
| `BOOK.PAGES` | `bugs`, `fish`, `garden`, `friends` | The book's pages | `games/village/sim.js` `TUNING` |
| `BOOK.OUT_MAX` | 3 | Most bugs out on one island at a time | `games/village/sim.js` `TUNING` |
| `BOOK.NET_REACH_BY_LEVEL.kindy` | 3.0 | How close a bug must be for the net to catch it, younger children (island units) | `games/village/sim.js` `TUNING` |
| `BOOK.NET_REACH_BY_LEVEL.year-1` | 2.0 | The same, older children | `games/village/sim.js` `TUNING` |
| `BOOK.WANDER_BY_LEVEL.year-1` | 0.45 | How far bugs wander round their perch for older children (younger children's sit still) | `games/village/sim.js` `TUNING` |
| `BOOK.RESPAWN_MS` | 8000 | Milliseconds before a caught bug comes back | `games/village/sim.js` `TUNING` |

### Shared with the other games

| Setting | Value | What it does | Source |
|---|---|---|---|
| `DEFAULT_DAILY_MIN` | 30 | A child's daily play minutes until a grown-up changes them | `shared/clock.js` `TUNING` |
| `MAX_DAILY_MIN` | 180 | The most daily minutes a grown-up can set | `shared/clock.js` `TUNING` |
| `STEP_MIN` | 5 | The step when a grown-up changes the daily minutes | `shared/clock.js` `TUNING` |
| `WARN_MS` | 120000 | A warning shows with this many milliseconds (2 minutes) left | `shared/clock.js` `TUNING` |
| `GRACE_MS` | 240000 | The most extra time (4 minutes) to finish after the clock runs out | `shared/clock.js` `TUNING` |
| `DEADZONE` | 0.35 | How far a controller stick moves before it counts | `shared/input.js` `TUNING` |
| `MENU_AXIS` | 0.6 | How far a stick moves to count as a menu move | `shared/input.js` `TUNING` |

</details>

## Look settings

<details>
<summary>Show the look settings</summary>

| Setting | Value | What it does | Source |
|---|---|---|---|
| `colours.skyTop` | `#3fb4ff` | The sky, at the top | `games/village/game.js` `VIS` |
| `colours.skyHorizon` | `#d8f4ff` | The sky, at the horizon | `games/village/game.js` `VIS` |
| `colours.sea` | `#1fb6ea` | The sea | `games/village/game.js` `VIS` |
| `colours.shallows` | `#6fe3f2` | Shallow water round the island | `games/village/game.js` `VIS` |
| `colours.sand` | `#ffe0a0` | The beach | `games/village/game.js` `VIS` |
| `colours.grass` | `#6fd64a` | The grass | `games/village/game.js` `VIS` |
| `marker.colour` | `#ffd400` | The arrow over what the hand button will do | `games/village/game.js` `VIS` |
| `fov` | 50 | The camera's field of view, in degrees | `games/village/game.js` `VIS` |
| `catScale` | 1.1 | The cat's size | `games/village/game.js` `VIS` |
| `scale` | 1.4 | The horse's size: its back is above the cat's ears | `games/village/horse.js` `HORSE_VIS` |
| `coats.chestnut.main` | `#c8703a` | Chestnut coat | `games/village/horse.js` `HORSE_VIS` |
| `coats.bay.main` | `#9a5a34` | Bay coat | `games/village/horse.js` `HORSE_VIS` |
| `coats.grey.main` | `#dfe3ea` | Grey coat | `games/village/horse.js` `HORSE_VIS` |
| `coats.black.main` | `#3a3a46` | Black coat | `games/village/horse.js` `HORSE_VIS` |
| `coats.palomino.main` | `#f2c260` | Palomino coat | `games/village/horse.js` `HORSE_VIS` |
| `coats.pinto.main` | `#ffffff` | Pinto coat, with `#b5682f` patches | `games/village/horse.js` `HORSE_VIS` |
| `saddles.red.seat` | `#e5533d` | Red saddle | `games/village/horse.js` `HORSE_VIS` |
| `saddles.blue.seat` | `#3d7be5` | Blue saddle | `games/village/horse.js` `HORSE_VIS` |
| `saddles.green.seat` | `#2fbf71` | Green saddle | `games/village/horse.js` `HORSE_VIS` |
| `saddles.purple.seat` | `#9b5de5` | Purple saddle | `games/village/horse.js` `HORSE_VIS` |

</details>

The game also watches its own frame rate and draws less on a slower computer.

## Voice lines

No voice plays in this release; the game uses sound effects only.

## Sounds

The sounds are recorded sound files, all CC0 (public domain), shipped with the game; each pack is credited in
[THIRD-PARTY.md](../../THIRD-PARTY.md#sounds). The horse's whinny and the play clock's chime are made by the browser
as they play (Web Audio).

Each sound has several calm takes, and the game picks a different one each time, never the same take twice in a
row. Takes vary a little in pitch and loudness. A sound that can repeat quickly (brushing, stirring, riding) waits
between plays, so holding a button never makes a rapid-fire noise. Sounds come from where they happen: the horse
is heard from the horse, and waves from the shore beside the cat.

| Sound | When | Sounds like |
|---|---|---|
| Footsteps | Each stride of the cat | Grass, sand on the beach, stone in the plaza and paddock, wood or rug inside, tiles in the bathroom |
| Rustle | A tree is shaken; hay is taken from the store | Dry leaves, cloth |
| Thud | A fruit lands on the grass | A soft heavy bump |
| Pop | Something is picked up or harvested; a picker opens | A soft pluck or plop |
| Drop | The pocket is emptied into the basket | Items set down |
| Heart | Hearts arrive at the counter | A light glass chime that steps up a scale |
| No | Something cannot be done yet: a full pocket, a boat that needs more hearts | A low wooden tock |
| Water | Watering the garden or filling the trough | Running water |
| Sleep, morning | The night starts; the new day begins | A short bell run, down for night and up for morning |
| Sail | The boat sets off | A short bell run |
| Neigh | The horse says hello | A soft made-up whinny (no calm recording exists yet) |
| Munch, brush | The horse eats, is brushed | Crunching; slow brush strokes |
| Clop, leap | The horse walks or trots on the trail, and jumps a log | Single hoof falls from a recorded trot; a whoosh |
| Chop, bubble | Cooking | Knife on wood; slow bubbles |
| Flip | A pairs card turns | A card placed down |
| Cast, splash | Fishing | A whoosh; a splash |
| Swish, hop | The net swings; a bug hops away | Cloth swish; a small spring |
| Tick | A job on today's board is done | A glass ting |
| Fanfare | A game round, a rosette, a big present | A gentle bell run |

Each place also has a quiet background that blends as the cat walks between them: birds in the meadow, a breeze
and scattered waves and gulls on the beach, the village outdoors, the meadow birds faintly inside the house, and crickets
at night.

### Music

Music is recorded tracks, all CC0 (public domain), shipped with the game and credited in
[THIRD-PARTY.md](../../THIRD-PARTY.md#sounds). It starts with the first tap. Each place has its own short list of
tracks: one plays, then a quiet gap of 30 to 90 seconds, then another, never the same one twice in a row. Walking
into a new place fades from one track to the next over 3 seconds.

| Place | Tracks |
|---|---|
| Home Isle, Games Isle, Stable Isle | Meadow Thoughts, Sunset Plains |
| Critter Village | Town Theme RPG, Bluebonnet, A Small Fire Will Do, Children's Game Music 1: Picnic |
| The house and upstairs | Calm Piano 1, Forget Me Not, Calming Piano Loop 60bpm |
| The house and upstairs, once a bedtime step is done that day | First Light Particles, Mio's Dream |

The bedtime tracks carry on through the night and change back to the indoor tracks in the morning.

## Save data

Everything is saved in the browser on this device. Nothing is sent anywhere.

- Pebble Isle keeps the whole island on the child's profile, under `ltw.profiles`: hearts, the day, trees, fruit on
  the ground, the pocket and basket, the garden, the islands reached, the horse, the house and its chores, the
  neighbours and furniture, the games played today, today's board and presents, and the picture book. Open every
  level is kept on the profile too, under `levels`, shared with Sky Hop and Chess.
- It saves after every action, every 4 seconds while the cat walks, and when the page is hidden or closed. A reload
  puts the cat back where it was.
- Stars and stickers go on the child's profile with those from the other games.
- With no child picked on the home page, the island starts fresh each time and nothing is saved.
- Sound is kept for the whole device: mute under `ltw.mute`, music on or off under `ltw.music`, and the two sliders
  under `ltw.effectsVolume` and `ltw.musicVolume`.
- The play clock (`ltw.clock`) is kept for each child. See
  [Saves and the play clock](../../README.md#saves-and-the-play-clock).

## How it is tested

In the development repository (the tests are not part of this download):

- Unit tests cover the rules of each part: the garden and the day, the horse and the ride, the house, the
  neighbours and the stall, the games, today's board and presents, the picture book, and the words shown to older
  children.
- A bot plays the game in a real browser at three screen sizes, one of them a phone held upright with touch. It
  plays as an attentive child, a sloppy one (late presses, wobbly walking) and a forgetful one (who never waters),
  and also leaves the game alone for two minutes to prove nothing changes. It uses keyboard, mouse, touch and game
  controller, reloads to prove the island is kept, checks that a second child gets a fresh island, and checks the
  frame rate and that there are no console errors.
- The screenshots on this page come from that bot, at 1024 by 768.

## Design rules

- **Nothing is ever lost.** Hearts are never spent, an open island stays open, and a missed bug or fish costs
  nothing.
- **Time moves only when the cat sleeps.** Nothing wilts, dries out, gets hungry or gets dirty while the child is
  away, and mess comes only from play.
- **No fail states.** No game can be lost, the horse never throws its rider, and a half-done request or present
  waits as long as it takes.
- **No countdowns.** Today's board has no timer, and a job can be done in any order.
- **Pictures first.** Younger children see no words at all; older children see short labels.
- **Sized for the child's age.** Older children get bigger games and tighter timings; younger children get
  fewer cards, longer windows and a bigger net.
- **Things before money.** The swap stall takes fruit and crops, never hearts, so what the child grows has a use.
