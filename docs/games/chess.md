# Chess

Chess, a piece at a time. The child meets each piece alone in short puzzles, then plays small battles and whole
games against a cartoon cat. The pieces are classic shapes in toy colours, with small friendly faces, so a real
board looks familiar later. There are no words on screen: pictures, stars and sounds carry everything.

Back to [the Cosy Arcade README](../../README.md).

## Contents

- [In this release](#in-this-release)
- [Storyboard](#storyboard)
- [Characters](#characters)
- [Levels](#levels)
- [Stars and stickers](#stars-and-stickers)
- [Controls](#controls)
- [Gameplay settings](#gameplay-settings)
- [Look settings](#look-settings)
- [Voice lines](#voice-lines)
- [Sounds](#sounds)
- [Save data](#save-data)
- [How it is tested](#how-it-is-tested)
- [Design rules](#design-rules)

## In this release

- 45 levels in 12 worlds: Star hunt for each of the six pieces, Snack time, Pawn race, Small battles, Catch the
  king, Special moves (castling and en passant) and the Full game.
- Two players: a grown-up plays the dark pieces against the child on the same screen. A grown-up switches it on for
  each child in the grown-ups' panel.
- The full rules of chess: castling, en passant, promotion, check, checkmate and stalemate.
- A computer cat with four strengths, two of them used by the levels.
- 13 stickers, one per world and one for a two-player win.
- Keyboard, mouse, touch and game controller.

## Storyboard

### Picking a level

The game opens on the level picker: one card per world, each with a picture and a row of numbered buttons. A won
level turns gold and shows its stars. A level opens once the level before it has a star; a locked level shows a
padlock, and tapping it wiggles the padlock with the soft "no" sound (nothing starts). A grown-up can open every
level for a child with Open every level in the grown-ups' panel. When a grown-up has switched on
Two players for that child, a last card, with two figures and a play button, starts a two-player game. Otherwise
the picker ends with the Full game.

![The level picker, with every world open and each level's stars](img/chess/levels.jpg)

The child taps a number. A level opens once the level before it has at least one star, so the worlds open in
order, one after another.

### Star hunt

One piece is alone on the board with some gold stars. The piece that can move glows and bobs gently. The child
taps it, then taps one of the green dots that show where it can go. The piece slides and hops there; the knight
jumps higher. Landing on a star collects it with a sparkle and a chime, and the child's cat beside the board hops
and cheers. A star only counts where the piece lands, never when it passes over.

In some levels, light pawns stand in the way as walls. They never move, and the piece cannot pass through them,
just as on a real board.

![Star hunt with the rook: green dots show where it can go, two pawns stand in the way](img/chess/hunt.jpg)

Tapping a square the piece cannot reach makes it wobble with a soft "no" sound. Nothing else happens.

### Snack time

The child's piece eats dark pieces, which never move. Sleeping pieces (eyes shut, a "z" floating above) never
fight back. An awake piece is a guard: a dot on a square it watches is red. If the child lands there anyway, the
guard pounces with an "uh-oh" sound and the level starts again a moment later.

A pawn that reaches the far side in Snack time opens a small picker: queen, rook, bishop or knight.

![Snack time: a red dot marks a square the awake bishop watches](img/chess/snack.jpg)

### Pawn race

Pawns only, against the cat. After the child moves, the cat "thinks" for a moment, with three dots over its head,
so the child can watch it move. The first pawn to reach the far side becomes a queen and wins. A side also wins
when the other has no pawns left, or cannot move. The take-back button undoes the child's last move and the cat's
reply.

![Pawn race: three pawns each, the child's cat on the left and the computer cat on the right](img/chess/race.jpg)

### Small battles

A few pieces each, no kings. The cat's pieces take back, so a piece left where the cat can take it gets taken.
Dots on squares where the cat could take the moved piece are red, but nothing stops the move. The child wins by
taking every piece the cat has, or leaving it no move. The cat can win the same way.

![Small battle: a rook against three pawns, with a red dot where a pawn could take it](img/chess/battle.jpg)

### Catch the king

Short puzzles, two rounds a level. In the first three levels the child's king is in check (it glows red) and
there is one way out: move the king, block the line, or take the attacker. In the last two the child gives
checkmate in one move. Any other move is a miss: the cat's king steps away and the round starts again.

![Catch the king: the child's king glows red, in check from the rook](img/chess/check.jpg)

### Special moves

Castling and en passant, each alone on a nearly empty board. A see-through "ghost" piece shows the move first,
and again after a miss. A gold star marks where the special move lands. For en passant, the cat's pawn runs two
squares first, because the take is only allowed straight after that.

![Castling: the ghost king and rook show the move, a gold star marks where the king lands](img/chess/special.jpg)

### Full game

Real chess against the cat, with every rule on. In the first game the cat has only its king and pawns. It gets
one piece back for each win, until the eighth game is a fair one. The pieces each side has taken sit, asleep,
above its cat.

![A full game in the middle: taken pieces rest above each cat](img/chess/full-game.jpg)

The light bulb button asks the child's own cat for a good move: a yellow ring shows where to go. If the child's
move would leave the cat's king stuck but not in check (stalemate), the move comes back with an "uh-oh", so a won
game never ends in a draw by accident. A game in progress is saved, so it survives a break or the end of the
play clock.

![The hint: a yellow ring shows the move the child's cat suggests](img/chess/hint.jpg)

### Two players

Two players is off for a new player. A grown-up turns it on, for that child only, in the grown-ups' panel on the
home page (hold the key button there for 3 seconds). A player saved before this release keeps it on. With it on,
the two-player card opens eight set-ups: the grown-up picks how many pieces the dark side starts with, from king
and pawns only up to the full army. Then it is a full game with no computer cat. A warm light glows behind the
cat of whoever is to move. Both players see the move dots; only the child gets the hint. A take-back undoes the
child's last move and the grown-up's reply. A stalemating move by either player comes back. A two-player game is
kept apart from the game against the cat, so neither replaces the other.

![Two players: the light behind the child's cat shows it is the child's turn](img/chess/two-players.jpg)

### The results card

When a level is won, the board dims and up to three stars pop in one by one, with a fanfare. Three buttons
follow: the level picker, start again, and the next level (green). After a lost race, battle or game the card
shows no stars and no next button, only the level picker and start again.

![The results card: three stars, then the level picker, start again and next level](img/chess/results.jpg)

## Characters

| Who | What they do |
|---|---|
| The child's cat | Sits left of the board, cheers each star, and gives hints in the Full game. It is the cat chosen for the child on the home page: Batman (a small black and white cat) or Roxy (a big tabby and white cat) |
| The computer cat | The other of the two cats. It plays the dark pieces, sits right of the board and "thinks" before each move |
| The pieces | Light pieces are cream, dark pieces are purple. Each has a face that blinks, smiles when happy and shuts its eyes when asleep. The king stands tallest |

On a screen taller than it is wide, the cats and the taken pieces are left out so the board can be as big as
possible.

## Levels

Each level is listed by its number in its world. Squares use the usual chess names (a1 is the child's bottom
left).

| World | Levels | What happens |
|---|---|---|
| Rook | 3 | Star hunts with the rook: 1, 2 and 3 stars; the third has two pawn walls |
| Bishop | 3 | Star hunts with the bishop: 1, 2 and 3 stars; the third has a pawn wall |
| Queen | 2 | Star hunts with the queen: 2 and 3 stars; the second has two pawn walls |
| King | 2 | Star hunts with the king: 1 and 3 stars |
| Knight | 3 | Star hunts with the knight: 1, 2 and 3 stars; the third has two pawn walls |
| Pawn | 3 | Star hunts with a pawn: 1, 1 and 2 stars; a pawn reaching the far side becomes a queen |
| Snack time | 6 | Rook, bishop, knight, rook, queen, then a pawn eat 2 or 3 sleeping pieces; levels 4 and 5 add an awake guard |
| Pawn race | 3 | One, two, then three pawns each against the cat |
| Small battles | 3 | A rook against three pawns; a rook and bishop against two pawns and a knight; a rook, knight and two pawns against a rook, knight and two pawns |
| Catch the king | 5 | Escape check by moving the king, by blocking, by taking; then two levels of checkmate in one |
| Special moves | 4 | Castling on both sides; castling when only one side is allowed; en passant; en passant with a second pawn alongside, where the child picks the pawn that can take |
| Full game | 8 | Real chess. The cat starts with king and pawns and gets back a knight, a knight, a bishop, a bishop, a rook, a rook, then the queen, one per level |

The cat plays at its gentlest strength in the races, the battles and the first four full games, and one step up
in the last four (see [Gameplay settings](#gameplay-settings)).

## Stars and stickers

| Levels | 3 stars | 2 stars | 1 star |
|---|---|---|---|
| Star hunt, Snack time | In the fewest moves possible | Up to 2 moves more | Any finish |
| Pawn race, Small battles | No take-backs | Up to 2 take-backs | More take-backs |
| Catch the king, Special moves | No misses | Up to 2 misses | More misses |
| Full game | Up to 3 hints and take-backs in all | Up to 10 | More |
| Two players | Any win by the child | | |

A loss or a draw gives no stars. Stars add to the child's total on the home page. Finishing the last level of a
world earns that world's sticker: the castle (rook), the top hat (bishop), the jewel (queen), the lion (king), the
horse (knight), the sprout (pawn), the cookie (Snack time), the medal (Pawn race), the shield (Small battles), the
bell (Catch the king), the key (Special moves) and the fireworks (Full game). A two-player win earns the
handshake.

## Controls

| Action | Mouse or touch | Keyboard | Game controller |
|---|---|---|---|
| Pick a piece, then a square | Tap the piece, then a dot | Arrow keys move a yellow box, Enter or Space picks | D-pad or left stick, then A |
| Take back a move | The curved arrow button | Backspace or U | X |
| Ask for a hint (Full game) | The light bulb button | H | B |
| Start the level again | The circular arrow button | | Y |
| Pause | The pause button | P or Escape | Start |
| Home | The house button | | Select, on a menu |
| Sound and music | The Sound button, top right: Mute, Sound Effects, Music | | |

The take-back button shows only in races, battles and full games, and the hint only in the Full game. Both are
greyed out when there is nothing to do.

The top right holds one bar: the Sound button, the small clock and the pause button. The small clock shows only
while the play clock is on for that child, and a tap on it shows the time left under it for a few seconds. The pause
button and the clock show only when a child has been picked on the home page; the Sound button always shows. A tap on
the Sound button opens three round buttons under it: Mute, Sound Effects and Music. Sound Effects and Music each open
a volume slider. Mute silences everything, the music too; Music at 0 turns off only the music. Moving a slider while
that sound is off turns it back on. All three are remembered on the device, for every game and the home page. Chess
has no music, so the Music slider has nothing to play here.

## Gameplay settings

These values are read from the code, and a check fails the release if any of them stops matching it.

<details>
<summary>Show the gameplay settings</summary>

### The computer cat

The cat looks a few moves ahead and, at the gentle strengths, picks some moves at random on purpose.

| Setting | Value | What it does | Source |
|---|---|---|---|
| `LEVELS[0].depth` | 1 | Gentlest strength: moves it looks ahead | `games/chess/ai.js` `TUNING` |
| `LEVELS[0].mistake` | 0.5 | Gentlest strength: share of its moves picked at random | `games/chess/ai.js` `TUNING` |
| `LEVELS[1].depth` | 2 | Second strength: moves it looks ahead | `games/chess/ai.js` `TUNING` |
| `LEVELS[1].mistake` | 0.3 | Second strength: share of random moves | `games/chess/ai.js` `TUNING` |
| `LEVELS[2].depth` | 3 | Third strength (not used by a level in this release) | `games/chess/ai.js` `TUNING` |
| `LEVELS[2].mistake` | 0.15 | Third strength: share of random moves | `games/chess/ai.js` `TUNING` |
| `LEVELS[3].depth` | 3 | Strongest (not used by a level in this release) | `games/chess/ai.js` `TUNING` |
| `LEVELS[3].mistake` | 0 | Strongest: no random moves | `games/chess/ai.js` `TUNING` |
| `VALUE.p` | 100 | What the cat thinks a pawn is worth | `games/chess/ai.js` `TUNING` |
| `VALUE.n` | 300 | A knight | `games/chess/ai.js` `TUNING` |
| `VALUE.b` | 310 | A bishop | `games/chess/ai.js` `TUNING` |
| `VALUE.r` | 500 | A rook | `games/chess/ai.js` `TUNING` |
| `VALUE.q` | 900 | A queen | `games/chess/ai.js` `TUNING` |
| `JITTER` | 6 | A little noise on each move's score, so two equal moves are picked in turn | `games/chess/ai.js` `TUNING` |
| `CENTRE` | 4 | Full game: a small bonus for each piece near the middle | `games/chess/ai.js` `TUNING` |

### Stars and the Full game

| Setting | Value | What it does | Source |
|---|---|---|---|
| `TWO_OVER` | 2 | Star hunt and Snack time: moves over the fewest that still earn 2 stars | `games/chess/levels.js` `STARS` |
| `RACE_UNDO_TWO` | 2 | Races and battles: take-backs that still earn 2 stars | `games/chess/levels.js` `STARS` |
| `CHECK_MISS_TWO` | 2 | Catch the king and Special moves: misses that still earn 2 stars | `games/chess/levels.js` `STARS` |
| `GAME_HELP_THREE` | 3 | Full game: hints and take-backs that still earn 3 stars | `games/chess/levels.js` `STARS` |
| `GAME_HELP_TWO` | 10 | Full game: hints and take-backs that still earn 2 stars | `games/chess/levels.js` `STARS` |
| `BACK` | `n@b8`, `n@g8`, `b@c8`, `b@f8`, `r@a8`, `r@h8`, `q@d8` | The order the cat gets its pieces back, one per Full game level | `games/chess/levels.js` `GAME` |
| `HINT_DEPTH` | 2 | How far ahead the child's cat looks for a hint (3 would take up to a second) | `games/chess/levels.js` `GAME` |
| `NEAR` | 3 | Each piece likes being nearer the other king a little, so games head for a finish | `games/chess/levels.js` `GAME` |
| `MOP_LEAD` | 400 | The lead a side needs before it hunts down a nearly bare king | `games/chess/levels.js` `GAME` |

### Timing

| Setting | Value | What it does | Source |
|---|---|---|---|
| `MOVE_MS` | 320 | One move's slide, in milliseconds | `games/chess/game.js` `TUNING` |
| `CAT_THINK_MS` | 650 | How long the cat "thinks" before it moves, so the child can watch it | `games/chess/game.js` `TUNING` |
| `POUNCE_MS` | 1300 | After a guard pounces, the wait before the level starts again | `games/chess/game.js` `TUNING` |
| `ROUND_MS` | 1100 | Catch the king: how long a cleared round stays before the next | `games/chess/game.js` `TUNING` |
| `LEAD_MS` | 700 | En passant: time to look at the board before the cat's pawn runs | `games/chess/game.js` `TUNING` |
| `DEMO_MS` | 2600 | Special moves: one loop of the ghost piece | `games/chess/game.js` `TUNING` |
| `STALE_MS` | 1500 | A stalemating move wobbles this long, then comes back | `games/chess/game.js` `TUNING` |
| `DONE_DELAY_MS` | 700 | A pause after the last star before the results card | `games/chess/game.js` `TUNING` |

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

<details>
<summary>Show the look settings</summary>

| Setting | Value | What it does | Source |
|---|---|---|---|
| `COL.light` | `#fdf1d2` | Light squares | `games/chess/game.js` `TUNING` |
| `COL.dark` | `#93cf7f` | Dark squares | `games/chess/game.js` `TUNING` |
| `COL.frame` | `#c4844f` | The wooden frame | `games/chess/game.js` `TUNING` |
| `COL.frameDark` | `#7a4a24` | The frame's shading | `games/chess/game.js` `TUNING` |
| `COL.star` | `#ffd23f` | Stars to collect | `games/chess/game.js` `TUNING` |
| `COL.special` | `#ffc21a` | The star where a special move lands, and the ring round a hint | `games/chess/game.js` `TUNING` |
| `COL.cursor` | `#ffd400` | The yellow box moved by the arrow keys or a controller | `games/chess/game.js` `TUNING` |
| `COL.grownUp` | `#7b80d6` | The grown-up on the two-player card | `games/chess/game.js` `TUNING` |
| `COL.small` | `#ffb347` | The child on the two-player card | `games/chess/game.js` `TUNING` |
| `COL.sky` | `#9fdcff`, `#d9f3ff` | The sky, top to bottom | `games/chess/game.js` `TUNING` |
| `COL.hill` | `#a9e08f`, `#86cf6e` | The two hills | `games/chess/game.js` `TUNING` |
| `PIECE` | 1.08 | Piece height, in squares: tall pieces reach a little into the row above, like toys | `games/chess/game.js` `TUNING` |
| `DOT_R` | 0.17 | Move dot size, in squares | `games/chess/game.js` `TUNING` |
| `light.top` | `#fffaf0` | Light pieces, top colour | `games/chess/pieces.js` `LOOK` |
| `light.bottom` | `#f3d9a4` | Light pieces, bottom colour | `games/chess/pieces.js` `LOOK` |
| `dark.top` | `#7b80d6` | Dark pieces, top colour | `games/chess/pieces.js` `LOOK` |
| `dark.bottom` | `#3a3d8f` | Dark pieces, bottom colour | `games/chess/pieces.js` `LOOK` |
| `HEIGHT.p` | 0.8 | A pawn's height next to the king | `games/chess/pieces.js` `LOOK` |
| `HEIGHT.k` | 1.04 | The king's height: the tallest piece | `games/chess/pieces.js` `LOOK` |

</details>

## Voice lines

No voice plays in this release; the game uses sound effects only.

## Sounds

The sounds are recorded sound files, all CC0 (public domain), shipped with the game; each pack is credited in
[THIRD-PARTY.md](../../THIRD-PARTY.md#sounds). The play clock's chime is made by the browser as it plays (Web Audio).

Each sound has two to six recorded takes. A sound never plays the same take twice in a row, and each play
varies a little in pitch and volume. A sound tapped again very quickly is skipped rather than stacked up.

| Sound | When | Sounds like |
|---|---|---|
| Pick | A piece is picked up, a level starts, a move is taken back | a soft chip or click |
| Move | A piece lands | a light wooden tap |
| Hop | A knight jumps | a soft spring |
| Star | A star or a snack is collected, or a puzzle round is cleared | a gentle bell |
| No | A tap on a square the piece cannot reach or on a locked level; a lost results card | a quiet low blip |
| Uh-oh | A guard pounces, a missed puzzle round, a stalemating move coming back | a soft blip or swish |
| Hint | The child's cat shows a move | a light pluck or a toy xylophone note |
| Check | A king is put in check in a full game | a small glass tick |
| Promote | A pawn becomes another piece | a sparkle |
| Win | The results card after a win | a soft chime or two kalimba notes |

## Save data

Everything is saved in the browser on this device. Nothing is sent anywhere.

- Chess keeps its progress on the child's profile, under `ltw.profiles`: the best stars for each level, a full
  game in progress, the last two-player set-up picked, a two-player game in progress, and whether Two players is
  on (set in the grown-ups' panel). Open every level is kept on the profile too, under `levels`, shared with Sky Hop
  and Pebble Isle.
- A game against the cat is saved when it is the child's turn; a two-player game after every move. Opening that
  level again picks the game up where it stopped.
- With no child picked on the home page, progress lasts only until the page is closed.
- Sound is kept for the whole device: mute under `ltw.mute`, music on or off under `ltw.music`, and the two sliders
  under `ltw.effectsVolume` and `ltw.musicVolume`.
- The play clock (`ltw.clock`) is kept for each child. See
  [Saves and the play clock](../../README.md#saves-and-the-play-clock).

## How it is tested

In the development repository (the tests are not part of this download):

- Unit tests prove the rules (castling, en passant, promotion, check, checkmate, stalemate and the draws), that
  every level can be finished in its stated fewest moves, and that the computer cat always plays a legal move and
  finishes a game.
- A bot plays every level in a real browser through mouse clicks: a careful player that must earn 3 stars
  everywhere, a sloppy one that taps wrong squares and must still finish, a keyboard-only run, and two-player
  games. It also checks that saved games survive a reload, that a new child sees only the first level open, and
  that there are no console errors.
- The screenshots on this page come from that bot, at 1024 by 768.

## Design rules

- **No dead ends.** A mistake restarts the level or takes the move back. It never leaves the child stuck.
- **One idea at a time.** The pieces come in the usual teaching order: straight lines (rook), diagonals (bishop),
  both (queen), one step (king), the jump (knight), then the pawn, the piece with the most special rules.
- **Show what a piece attacks before it matters.** Red dots mark squares a piece could be taken on.
- **Real chess, toy look.** Classic piece shapes and real rules, so a real board looks familiar later.
- **No words.** Pictures, colours, stars and sounds only, so a child who cannot read yet can play.
- **Help is part of playing.** A few hints or take-backs still earn every star in a full game, and a child's win
  against a grown-up is always worth 3 stars.
- **No fifty-move draw.** A child chasing the last piece can take as long as it needs.
