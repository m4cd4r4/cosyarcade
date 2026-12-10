# Chess: how it is built

Chess is a canvas 2D game with a small DOM layer for menus. The entry file is `games/chess/index.html`, which loads the module `games/chess/game.js`. The rules (`rules.js`), the computer cat (`ai.js`) and the ladder of levels (`levels.js`) are pure modules with no DOM, so node tests can run them. Everything on the board is drawn in code: the pieces (`pieces.js`), the cats (`shared/cats.js`) and the board. The game shares `shared/input.js` (keyboard, pointer and controller), `shared/world.js` (the top bar, play clock and level-done award), `shared/settings.js`, `shared/profiles.js`, `shared/cats.js` and the shared sound engine in `shared/sound/`.

For settings values, controls and the storyboard, see [the Chess reference doc](../games/chess.md).
Back to [the developer docs](README.md).

## Contents

- [How it is built](#how-it-is-built)
- [Levels](#levels)
- [Characters](#characters)
- [Features](#features)

## How it is built

### Files

| File | Role |
|---|---|
| `index.html` | The page shell: one `<canvas id="game">`, the round buttons (home, levels, again, undo, hint), the level picker (`#screen-levels`), the two-player set-up picker (`#screen-pair`), the promotion picker (`#screen-promo`) and the results card (`#screen-done`). A content security policy limits it to its own files. |
| `style.css` | The round chips, the overlays, the level cards and numbered buttons, the lock wiggle (`.nope`), the green "game kept" dot (`.going`) and the `--bar` offset that keeps the chips clear of the shared top bar. |
| `game.js` | Layout, drawing, input, the frame loop, the animation timers and the test hook. It draws and takes input; it holds no chess rules. |
| `levels.js` | The ladder as data (`LEVELS`, `WORLDS`, `GAME`, `STARS`) and the logic of each kind of level: hunt and snack, race, battle, check rounds, the full game, stars, saved games and the two-player levels. |
| `rules.js` | The chess rules on a 64-square array: move generation, castling, en passant, promotion, check, checkmate, stalemate. |
| `ai.js` | The computer cat: a negamax search with alpha-beta cuts, four strengths and the position score. |
| `pieces.js` | `drawPiece`: the six piece shapes, their two colour sets and their faces. |
| `audio.js` | Wraps the shared sound engine: `unlock`, `setMuted`, `isMuted` and one `sfx.<name>()` function per cue. |
| `sounds.js` | The sound bank: ten cues, each with several recorded takes. |

The game has no image files and no libraries. The other shared files it reads are listed in the opening paragraph.

### The loop and the state

`game.js` keeps three top-level pieces of state: `mode` (`'levels'`, `'play'` or `'done'`), `levelIx` (the index in `LEVELS`, or -1 for a two-player game) and `g`, the current game state. `g` comes from `levels.js` and is never changed in place: each move returns a new object, which is what makes undo, stalemate take-backs and saved games cheap.

Timing is a set of countdown variables, not a state machine: `anim` (a piece sliding), `catT` (the cat is thinking), `pounceT` (a guard has pounced), `roundT` (a check round is cleared), `leadT` (the cat's opening move is about to play), `staleT` (a stalemating move is wobbling), `doneT` (a beat before the results card), plus `cheerT`, `squashT` and `wobbleT` for animation. `busy()` is true while any of them runs or the promotion picker is open, and `tryMove` ignores input then.

`frame(now)` runs once per animation frame:

1. Poll the controller and call `world.frame`, which reports whether the game is halted (paused, or out of play time).
2. Count the timers down.
3. Fire what is due, in order: the cat's move (`catTurn`), the opening move of a round (`playLead`), the stalemate take-back, the level restart after a pounce, the next check round (`nextRound`), and `finish` when `doneT` runs out.
4. Draw the sky and two sine-wave hills, then `drawPlay`: the board, the tint on the cat's last move, the red glow when a king is attacked, the stars, the move dots, the hint ring, the pieces, the ghost demo, the moving piece, the keyboard cursor, the sparkles and the two side panels.

The move flow depends on the kind of level:

| Kind | Chain of functions |
|---|---|
| hunt, snack | `tryMove`, `heroGo`, `play` (in `levels.js`), the slide animation, `heroLanded` |
| race, battle, game | `raceTap`, `raceGo`, `racePlay`, `raceLanded`, then `catT` counts down, `catTurn` and `raceGo` for the cat's reply |
| check, special | `checkTap`, `checkPlay`, `checkLanded`, then `roundT` when cleared, or `catT` and `checkCatTurn` on a miss |

The slide itself is one `anim` record with an arc height (`HOP`, or the higher `KNIGHT_HOP`). It can carry a second piece (`also`, the castling rook) and the square of a captured pawn that is not on the landing square (`capturedAt`, en passant). `slideOf` builds it.

### Layout

`layout()` fits a square board to the window. On a screen taller than it is wide it drops the side panels, so the cats and the taken-piece trays are not drawn and the board is as big as it can be. Otherwise each side panel takes about 17 percent of the width. The picker cards each hold a 220 by 220 canvas icon drawn by `drawWorldIcon`, which reuses `drawPiece`.

### How a level loads

`begin(i, fresh)` picks `LEVELS[i]`, or `pairLevel(save.pairBack)` when `i` is negative. For a full game it first tries `gameResume` on the kept game, unless `fresh` is set. Otherwise it calls `startLevel(level)`, which sends race, battle and game levels to `startRace` (the game kind goes on to `startGame`), check levels to `startCheck`, and builds a hero board for hunt and snack levels. `begin` then resets every timer, shows or hides the undo and hint buttons for the kind of level, and plays the pick sound.

A level is open when `levelOpen(best, i, all)` is true: it is the first level, the level before it has at least one star, or Open every level is on (the `levels.openAll` setting, or `&unlock` in the test URL).

### Save keys

Progress lives on the child's profile in the browser, through `shared/profiles.js` under the key `ltw.profiles`. Chess keeps one object, `games.chess`:

| Field | Holds |
|---|---|
| `best` | Best stars per level id, for example `{ "rook-1": 3 }`. Two-player set-ups are stored here too, as `pair-1` to `pair-8`. |
| `game` | The full game in progress: `{ id, fen, moves, undos, hints }`, made by `gameSave`. |
| `pairBack` | The two-player set-up picked last, 0 to 7. |
| `pairGame` | A two-player game in progress, in the same shape as `game`, in its own slot. |
| `two` | The Two players switch, written by the grown-ups' panel, not by the game. |

Open every level is stored apart, under `games.levels.openAll`, because two other games read it. With no child picked, `child` is null and `store()` does nothing, so progress lasts until the page closes. Mute, music, the two volume sliders (`ltw.mute`, `ltw.music`, `ltw.effectsVolume`, `ltw.musicVolume`) and the play clock belong to the shared engine; the reference doc lists their keys.

### The test hook

With `?test=1` in the URL, `game.js` sets `window.__chess`. Two more options: `&unlock` opens every level, and `&seed=N` replaces `Math.random` for the cat's dice with a seeded generator, so a bot run plays the same games every time.

The hook exposes the data (`LEVELS`, `TUNING`, `solve`), live state (`mode`, `g`, `best`, `busy`, `picking`, `sel`, `hint`, `saved`, `lastMove`) and calls that drive the game the way a player would:

| Call | Does |
|---|---|
| `begin(i)`, `beginPair(back, fresh)` | Start a level by index, or a two-player set-up. |
| `tryMove(sq)`, `pickPromo(letter)`, `undo()`, `askHint()` | The same functions the pointer and buttons call. |
| `legalTargets()`, `movable()`, `danger(sq)`, `battleDanger(from, to)` | What the board offers now: dots, movable pieces and red dots. |
| `bestRaceMove(depth)`, `checkMove(right)` | The move an attentive player would make; the move that clears (or fails) a check round. |
| `place(fen)` | Put a position on the board of the level in play, for set pieces such as a stalemate or a game half-way. |
| `screenOf(sq)` | The pixel centre of a square, for mouse clicks. |

The browser bot and the screenshot script both use this hook.

## Levels

Levels are plain objects in the `LEVELS` array in `levels.js`, grouped into twelve worlds by the `world` field and the `WORLDS` list. The `kind` field (hunt by default, through `kindOf`) chooses the engine, and each kind has its own few data fields. There are 45 levels. The pattern is one new idea per world, in the usual teaching order: straight lines (rook), diagonals (bishop), both together (queen), one step (king), the jump (knight), then the pawn. After the six pieces come eating, racing, battling, escaping check, the two special moves and the full game. Inside a world each level adds one obstacle or one extra piece.

The hunt and snack engines share two numbers. `par` is the fewest moves that finish a level, and `solve` (a breadth-first search over positions) proves it, so a test can hold every `par` to the minimum. `starsFor` gives 3 stars at `par`, 2 stars within `STARS.TWO_OVER` more moves, and 1 star for any finish. See [Gameplay settings](../games/chess.md#gameplay-settings) for the values.

Squares in the data use ordinary chess names. A piece list entry such as `p@a6` means the piece letter, an at sign and the square. A capital letter is a light piece and a lower case letter is a dark piece.

### Rook world (`rook`)

![Star hunt with the rook: green dots show where it can go, two pawns stand in the way](../games/img/chess/hunt.jpg)

The first world is the Star hunt. A hunt level is `{ piece, at, stars, walls, par }`. `startLevel` makes an empty board with no kings, puts the piece on `at`, puts each wall square down as a light pawn and sets `left` to the star squares. `heroMoves` asks `rules.js` for the legal moves of that one piece. A star is collected only where the piece lands, because `play` removes a square from `left` only when it is the destination. The walls are real pawns that the child cannot move, so a piece cannot pass through or land on them. The frame shows `rook-3`.

| Level | What it sets up |
|---|---|
| `rook-1` | A rook on d1, a star on d6. One straight slide, par 1. |
| `rook-2` | A rook on a1, stars on a5 and f5. It needs a corner turn, par 2 (a5, then f5). |
| `rook-3` | A rook on b2, stars on b7, g7 and g2, walls on d2 and e7. The walls block the direct slides along the 2nd and 7th ranks, so the rook goes round: b7, b8, g8, g7, g2 is a shortest route, par 5. |

### Bishop world (`bishop`)

![Star hunt with the bishop: it can only reach squares of its own colour](../games/img/chess/bishop.jpg)

Same engine, a bishop. The data only changes `piece`. The idea is the diagonal, and that a bishop stays on one colour of square.

| Level | What it sets up |
|---|---|
| `bishop-1` | A bishop on c1, a star on f4. One slide, par 1. |
| `bishop-2` | A bishop on c1, stars on h6 and e3. It takes e3 first, then h6, par 2. |
| `bishop-3` | A bishop on f1, stars on b5, e8 and h5, a wall on d3. The wall blocks the f1 to b5 diagonal, so a shortest route goes e2, h5, e8, b5, par 4. |

### Queen world (`queen`)

![Star hunt with the queen, boxed in by two pawns on the second rank](../games/img/chess/queen.jpg)

The queen joins the straight and diagonal slides. `rules.js` builds it from the same two direction lists as the rook and the bishop.

| Level | What it sets up |
|---|---|
| `queen-1` | A queen on d1, stars on d7 and h3, par 2. |
| `queen-2` | A queen on d1, stars on a4, a8 and h1, walls on d2 and e2. The queen starts boxed in on the second rank. A shortest route is h1, a8, a4, par 3. |

### King world (`king`)

![Star hunt with the king: it moves one square at a time](../games/img/chess/king.jpg)

One step in any direction. The levels are longer in moves because each move is short.

| Level | What it sets up |
|---|---|
| `king-1` | A king on e1, a star on e3. Two steps (f2, then e3), par 2. |
| `king-2` | A king on d4, stars on c5, e6 and f5. A shortest route is c5, d5, e6, f5, par 4. |

### Knight world (`knight`)

![Star hunt with the knight: it jumps over pieces, and the two walls close off its first jumps](../games/img/chess/knight.jpg)

The jump. The knight is the only piece that is not blocked by what stands between its two squares, and `game.js` animates it with the higher `KNIGHT_HOP` arc and the spring sound (`sfx.hop`).

| Level | What it sets up |
|---|---|
| `knight-1` | A knight on b1, a star on c3. One jump, par 1. |
| `knight-2` | A knight on g1, stars on f3 and e5, par 2. |
| `knight-3` | A knight on b1, stars on d2, b3 and c5, walls on a3 and c3. The two natural first jumps from b1 are walled. A shortest route is d2, b3, c5, par 3. |

### Pawn world (`pawn`)

![Star hunt with a pawn: a pawn that reaches the far side becomes a queen](../games/img/chess/pawn.jpg)

The pawn has the most special rules: the two-square first step, the diagonal take and promotion. In a hunt `heroMoves` filters the move list so that a pawn reaching the far side offers only the queen. In Snack time the same function returns all four choices.

| Level | What it sets up |
|---|---|
| `pawn-1` | A pawn on e2, a star on e4. The two-square first step, par 1. |
| `pawn-2` | A pawn on a2, a star on a6. The two-square step to a4, then a5 and a6, par 3. |
| `pawn-3` | A pawn on d5, stars on d8 and h4. The pawn walks d6, d7, d8 and becomes a queen, then the queen reaches h4 along a diagonal, par 4. |

### Snack time (`snack`)

![Snack time: a red dot marks a square the awake bishop watches](../games/img/chess/snack.jpg)

A snack level is `{ kind: 'snack', piece, at, sleep, guards, par }`. The child's piece eats dark pieces that never move. `left` is the squares of every dark piece, sleeping or awake, so a guard has to be eaten too. Sleeping pieces are drawn with shut eyes and a floating "z" (`drawZ`). A guard is awake: after each move `play` calls `guardOf`, which looks for an awake dark piece that could take the square the hero landed on (the sleeping pieces still block lines). A hit gives a `pounce`: the guard leaps onto the hero in `heroLanded`, and after `POUNCE_MS` the level restarts. `danger` runs the same test ahead of time, so move dots on a guarded square are red.

`play` also checks `canFinish` (a search that stops at the first finish). If the level can no longer be finished, for example a pawn that walked up under a piece, the level fails and restarts like a pounce, so the child is never left stuck. A pawn that reaches the far side opens the four-piece picker, and `pickPromo` completes the move.

The right-hand panel draws the dark pieces of the level; an eaten one turns into a star.

| Level | What it sets up |
|---|---|
| `snack-1` | A rook on a1; sleeping pawns on a6 and e6, par 2. |
| `snack-2` | A bishop on c1; a sleeping pawn on f4 and knight on d6, par 2. |
| `snack-3` | A knight on b1; sleeping pawns on c3 and e4 and a bishop on d6, par 3. |
| `snack-4` | A rook on a1; sleeping pawns on a5 and h5, an awake bishop on e8. The first guard. The rook has to take the bishop first (e1, e8, h8, h5, a5) before the pawn on h5 is safe, par 5. |
| `snack-5` | A queen on d1; sleeping pawn on b3 and knight on g4, an awake rook on h6. A shortest route is g4, f4, h6 (taking the guard), e6, b3, par 5. |
| `snack-6` | A pawn on c5; sleeping pawns on d6 and h3, a sleeping knight on c8, par 4. The pawn takes d6, d7, then takes c8 and promotes (the only snack level that needs the promotion picker), then the new queen takes h3. |

### Pawn race (`race`)

![Pawn race: three pawns each, the child's cat on the left and the computer cat on the right](../games/img/chess/race.jpg)

From here the child plays against the computer cat, turn by turn. A race level is `{ kind: 'race', light, dark, cat }`: lists of pawn squares and the index of the cat's strength in `ai.js`. `startRace` puts the pawns on an otherwise empty board. `raceWinner` decides it: a pawn on the far side wins, a side with no pawns left loses, and a side with no move loses. `raceGame` is the adapter `ai.js` searches with. Its score is 100 for a pawn plus eight times the square of how far the pawn has run, so the cat wants to push. The frame shows `race-3`.

The turn flow is shared by races, battles and the full game. The child moves first as light. After `CAT_THINK_MS` the cat replies, with three thinking dots drawn above it. `raceUndo` takes back the child's move and the cat's reply, and counts an undo for the stars.

| Level | What it sets up |
|---|---|
| `race-1` | A light pawn on e4 against a dark pawn on a7, cat strength 0. The pawns are on different files and never meet; a test proves a child who only pushes forward always wins. |
| `race-2` | Light pawns on d2 and e2 against dark pawns on a7 and h7, cat strength 0. |
| `race-3` | Light pawns on b2, d2 and f2 against dark pawns on c7, e7 and g7, cat strength 0. The files are offset, so diagonal takes are possible. |

### Small battles (`battle`)

![Small battle: a rook against three pawns, with a red dot where a pawn could take it](../games/img/chess/battle.jpg)

A battle level is `{ kind: 'battle', light, dark, cat }` with piece entries such as `R@a1`. There are no kings. `battleWinner` ends the game when one side has no pieces or no move. `battleGame` filters promotions down to the queen for both sides and scores with `chessGame.score` from `ai.js`. The cat's pieces take back, and `battleDanger` marks a move dot red when the moved piece could be taken on its new square; nothing stops the move. The frame shows `battle-1` with its rook picked.

| Level | What it sets up |
|---|---|
| `battle-1` | A light rook on a1 against dark pawns on b6, c7 and g6, cat strength 0. |
| `battle-2` | A rook on a1 and a bishop on f1 against pawns on b7 and g7 and a knight on e6, cat strength 0. |
| `battle-3` | A rook on a1, a knight on g1 and pawns on d2 and e2 against a rook on h8, a knight on b8 and pawns on d7 and e7, cat strength 0. |

### Catch the king (`check`)

![Catch the king: the child's king glows red, in check from the rook](../games/img/chess/check.jpg)

A check level is `{ kind: 'check', idea, rounds }`. Each round is a position as a FEN string with White (the child) to move, and `startCheck` loads one round at a time (`round`, `misses`, `tries` are kept in the state). The `idea` field says what clears a round, through `checkClears`.

- **Escape levels** (`move`, `block`, `take`): the child's king is in check and `checkedKing` draws a red glow on it. `checkMoves` returns only legal moves, so any legal move leaves check and clears the round. The puzzle is which piece can help. Tapping a piece that has no legal move is a miss (`checkMiss`: the piece wobbles and the "no" sound plays).
- **Mate levels** (`mate`): only a checkmate clears the round. Any other legal move is a failed round: the cat's king steps away (`checkReply`, a depth 2 search with no random moves), then `checkRetry` loads the same round again and keeps the miss count.

`checkStars` gives 3 stars with no misses, 2 with up to `STARS.CHECK_MISS_TWO`, else 1. `checkGoal` lists the clearing moves of a round, and the table below gives them.

| Level | What it sets up |
|---|---|
| `check-1` | Idea `move`. Round 1: a dark rook on e8 checks the king on e1, and all four king moves clear. Round 2: a dark bishop checks the king on d4 while a light knight stands on h1; all six king moves clear and the knight cannot help. |
| `check-2` | Idea `block`. Round 1: a back-rank check from a1, and the only legal move is the rook c7 to c1. Round 2: a check from h1 along the first rank, and the only legal move is the bishop f4 to c1. |
| `check-3` | Idea `take`. Round 1: a dark rook checks from e1 and the only legal move is the knight d3 taking it. Round 2: a dark queen on e2 checks the king on e1; the king or the rook on a2 can take it, so two moves clear. |
| `check-4` | Idea `mate`. Round 1: the rook a1 to a8 mates behind dark pawns on f7, g7 and h7. Round 2: the rook f1 to f8 mates behind dark pawns on a7, b7 and c7. |
| `check-5` | Idea `mate`, with the queen and king together. Round 1: the queen a7 to g7, supported by the king on f6. Round 2: the queen b1 to b8, with the king on g6 covering the escape squares. |

### Special moves (`special`)

![Castling: the ghost king and rook show the move, a gold star marks where the king lands](../games/img/chess/special.jpg)

The two moves that break the usual pattern, castling and en passant, each on a near-empty board. These levels use the check-round engine, with `idea` set to `castle` or `ep`. `isSpecial` picks them out. A round clears only on the special move itself: `checkClears` tests the move flag (`castleK`, `castleQ` or `ep`) that `rules.js` sets. Any other move is a miss and the round restarts.

Two things show the move. A see-through ghost piece (`drawDemo`) plays the clearing move in a loop (`DEMO_MS`, drawn at `DEMO_ALPHA`). It shows while the level is on round one, and again after any miss; for castling the ghost rook hops too. And the move dot for a special move is a gold star (`gold` in the dot list), not a green dot.

An en passant round is `{ fen, lead }`, with Black to move. `checkLead` plays the cat's opening move (`lead`, a pawn running two squares) after `LEAD_MS`, because the take is only legal straight afterwards. `slideOf` handles the removal of the passed pawn through `capturedAt`. The frame shows `castle-1`, first round, with the king picked.

| Level | What it sets up |
|---|---|
| `castle-1` | Round 1 has only the short side available (`e1g1`). Round 2 has only the long side (`e1c1`). |
| `castle-2` | One side is allowed in each round, and the child has to see why. Round 1 has a light bishop on f1, so only the long side works. Round 2 has a dark rook on d8 watching d1, which the king would cross on the long side, so only the short side works. |
| `ep-1` | Round 1: pawns on e5 and d7, lead `d7d5`, clearing move `e5d6`. Round 2: pawns on b5 and a7, lead `a7a5`, clearing move `b5a6`. |
| `ep-2` | The take works on the pawn that has just run and on no other. Round 1: a dark pawn already stands on f5 beside the light pawn, then `d7d5` runs, and only `e5d6` clears. Round 2: light pawns on c5 and g5, lead `h7h5`, and the child has to pick g5 (`g5h6`); c5 cannot take. |

### Full game (`game`)

![A full game in the middle: taken pieces rest above each cat](../games/img/chess/full-game.jpg)

Real chess against the cat with every rule on. A game level is only `{ kind: 'game', back, cat }`. `startGame` builds the usual start position, then removes the dark pieces that come after the first `back` entries of `GAME.BACK` (the order is knight, knight, bishop, bishop, rook, rook, queen), and resets the castling rights to match the rooks that are left. So `game-1` gives the cat only its king and pawns, and `game-8` is the fair game. `fullGame` is the adapter for the search: `gameOutcome` ends the game on checkmate, stalemate or dead material, and there is no fifty-move rule.

`gameScore` adds two terms to `chessGame.score` so that a shallow search still finishes games. Every piece other than a pawn is a little happier nearer the other king (`GAME.NEAR`), and a side far ahead of a nearly bare king gets a bonus for pushing that king to the edge and bringing its own king closer (the `MOP_` values in `GAME`). The `GAME` values are in [Gameplay settings](../games/chess.md#gameplay-settings).

The pieces each side has lost sit asleep above its cat (`takenIn`, `drawTrays`, three per row). A pawn that became a queen is not counted as taken.

| Level | What it sets up |
|---|---|
| `game-1` | The cat starts with a king and pawns only (`back` 0). Cat strength 0. |
| `game-2` | Adds a knight (`back` 1). Strength 0. |
| `game-3` | Adds a second knight (`back` 2). Strength 0. |
| `game-4` | Adds a bishop (`back` 3). Strength 0. |
| `game-5` | Adds a second bishop (`back` 4). Strength 1. |
| `game-6` | Adds a rook (`back` 5). Strength 1. |
| `game-7` | Adds a second rook (`back` 6). Strength 1. |
| `game-8` | The full army, a fair game (`back` 7). Strength 1. |

### Two players (`pairLevel`)

![Two players: the light behind the child's cat shows it is the child's turn](../games/img/chess/two-players.jpg)

Two players is not in `LEVELS`. `pairLevel(back)` makes the level on demand: `{ id: 'pair-N', world: 'pair', kind: 'game', pair: true, back }`, for N from 1 to `PAIR_SETUPS` (8, held by a test to `GAME.BACK.length + 1`). The set-ups mirror the eight full game rungs: `back` is how many of the cat's pieces the grown-up starts with. The level picker shows the Two players card only when the `chess.two` setting is on for the child. The card opens `#screen-pair`, where `openPair` lists the eight set-ups and `drawSetup` draws each one's two dark rows with `drawPiece`.

It is the full game with no cat, so the same engine runs it, with these differences:

- `raceMoves` returns the moves of whoever is to move, and `raceTap` lets that player pick one of their own pieces.
- Whoever is to move gets a warm glow behind their cat and that cat bobs (`turnGlow`, `TURN_BOB`). The grown-up's cat is the second cat.
- The hint is for the child only (`hintMove` returns nothing on a dark turn). Undo takes back the child's move and the grown-up's reply.
- A stalemating move by either side comes back. The child's version uses `staleByChild`; the grown-up's uses `staleByGrownUp` and the state saved in `staleFrom`, because history holds only the states before the child's moves.
- `raceStars` gives 3 stars for any win by the child, whatever help it had.
- The game is kept after every move, in its own slot, `pairGame`.

## Characters

![The two cats and the six pieces on one board: the start of the fair full game](../games/img/chess/cast.jpg)

Chess has three kinds of character. Two cats stand beside the board. Six piece shapes are the board's cast. Two simple figures appear on the Two players card.

### Batman (`batman`)

`CATS.batman` in `shared/cats.js` is the small black and white cat (size 0.85). `drawCat2D(ctx, 'batman', { t, scale, happy, onGround, facing })` draws it from code, with its feet at the origin. It is built from a thin black tail with a white tip, two white-socked legs, an ellipse body with a white chest bib, two ears with pink insides, a head with a white blaze and muzzle, yellow eyes, a pink nose, a mouth and white whiskers. The tail sways on a sine of `t`, and the eyes blink now and then. With `happy` set the eyes become arcs.

In chess a cat appears left of the board. `catFor(child)` picks the child's own cat, and Batman is the default when no child is picked. `buddyOf` gives the other cat to play the dark pieces on the right. `catSpot` places it: it scales the cat so its whiskers and tail stay clear of the squares, using `CAT_FRONT`, `CAT_BACK` and `CAT_GAP`. The left cat hops while `cheerT` runs (a star taken, a capture, a win). The right cat bobs while thinking (`catT`), shows three thinking dots, and hops when it wins or when a check round is missed. Neither cat is drawn on a portrait screen.

### Roxy (`roxy`)

`CATS.roxy` is the big grey-brown tabby and white cat (size 1.1), drawn by the same `drawCat2D`. It differs from Batman in these shapes: a thick tabby tail with dashed dark rings (`setLineDash`) and a dark tip, dark stripes on the back, a white belly and lower sides clipped to the body ellipse (`within`), a white blaze and chin, a forehead "M" and cheek stripes, and amber eyes. Whisker colour is a dark brown.

It behaves the same as Batman: both use the same placement and animation code in `drawSides`. It is the child's cat when the child chose it, and the computer cat otherwise.

### The six pieces (`p`, `r`, `n`, `b`, `q`, `k`)

Each shape is an entry in the `SHAPES` table in `pieces.js`, keyed by the lower case piece letter. `drawPiece(ctx, piece, x, y, size, opts)` draws one in a unit box, x from -0.5 to 0.5 and y from 0 at the base up to about -1, then scales it by `LOOK.HEIGHT` for that piece (so the king is tallest) and by `size`. A shape is a shared rounded foot (`base`) plus a list of `parts`, paths filled and stroked in order. The fill is a top-to-bottom gradient and the outline is dark. Upper case letters use the light colour set (cream) and lower case letters the dark set (purple). A soft shine stripe and a drop shadow are drawn on every piece.

| Piece | Shape and where it appears |
|---|---|
| `p` | A bell-shaped body, a collar ellipse and a round head. The shortest piece. It is the wall in hunts, and the unit of the Pawn race. |
| `r` | A tapered tower with a battlement top: the three merlons are one polygon. |
| `n` | One bezier outline of a horse's head in profile. It is the only piece with `faceSide`, so it has one eye, a nostril dot and a smile on its side. |
| `b` | A body, a collar, an egg-shaped mitre, a ball on top and a diagonal slit (`slit: true`). |
| `q` | A body, a collar and a five-point crown polygon with three pearl ellipses. |
| `k` | A body, a collar, a dome head and a cross made of two rectangles. The tallest piece. |

The face is drawn by `face()`: two white eyes with dark pupils and a highlight, pink cheeks and a smile. Its position and size come from each shape's `face` entry. The `opts` argument sets the state:

- `t` makes the eyes blink every 4.2 seconds for 0.12 seconds, offset by the face position so pieces do not blink together.
- `happy` (0 to 1): above 0.5 the eyes become squinting arcs and the smile widens. `drawPlay` gives it to the hero while `cheerT` runs, and to dark pieces when a guard pounces or the cat wins. A wall pawn keeps a plain face.
- `sleep` draws shut-eye arcs. It is used for Snack time's sleeping pieces and for the taken-piece trays.
- `squash` squeezes the piece on landing (`SQUASH_MS`).

The same function draws the board pieces, the world icons in the picker, the promotion buttons (`drawPiece` at 150 px) and the Two players set-up rows.

### The two players' figures (`drawPerson`)

`drawPerson(ic, x, base, k, col)` in `game.js` is not in any registry. It draws a rounded-shoulder body path and a circle head with two dot eyes and a smile arc, with a brown outline, at scale `k`. `drawWorldIcon` calls it twice for the `pair` icon: a grown-up at scale 1 in the dark piece purple (`COL.grownUp`), and a child at scale 0.66 in orange (`COL.small`). They appear only on the Two players card in the level picker. They do not move.

## Features

### The rules engine and move generation

`rules.js` holds the whole rule set and nothing else. A board is a 64-element array with `sq = rank * 8 + file` (a1 is 0, h8 is 63). Upper case is light and lower case is dark. A position is `{ board, turn, castle, ep, half, full }`, read and written as FEN by `fromFEN` and `toFEN`.

- `pseudoMoves(s, from)` lists moves that follow each piece's pattern. A move is `{ from, to, piece, captured, flag?, promo? }`. Flags are `double` (a pawn's two-square step, which sets the en passant square), `ep`, `castleK` and `castleQ`. A pawn reaching the last rank yields one move per promotion piece.
- `legalMoves` removes moves that leave the mover's king in check. `attacked(board, sq, by)` tests whether a square is attacked and is used for check and for the squares a king crosses when castling.
- `makeMove` returns a new position and never changes the old one. It moves the rook when castling, removes the passed pawn for en passant and updates the castling rights.
- `status` returns `play`, `checkmate`, `stalemate`, `stuck` (no king and no move), `draw-fifty` or `draw-material`. `deadDraw` is the dead material test: the two kings alone, or with one bishop or one knight.
- Kings are optional. A hunt or a battle board has none, and `inCheck` is then false for both sides.

The full game's `gameOutcome` does not call `status`. It uses the legal move list, `inCheck` and `deadDraw`, so the fifty-move count never ends a game.

### The computer cat

`ai.js` exports `choose(pos, { game, level, rng, depth, mistake })`. It is a negamax search with alpha-beta cuts (`negamax`), trying captures and promotions first. A `game` adapter supplies `moves`, `play`, `outcome` and `score`, so one search serves the race (`raceGame`), the battle (`battleGame`), the full game (`fullGame`) and the check rounds (`chessGame`).

First `choose` rolls `rng() < mistake`: if it hits, the cat plays a random legal move. Otherwise it searches every move to `depth`, adds a small random noise (`TUNING.JITTER`) to each root move so equal moves are picked in turn, and plays the best. A win scores `WIN` minus the ply, so a faster win is better. `chessGame.score` adds piece values, a small bonus for central squares and, for pawns, a push bonus.

There are four strengths in `TUNING.LEVELS`, each a depth and a share of random moves. The levels use two: strength 0 (one move of lookahead, half its moves random) in the races, the battles and `game-1` to `game-4`, and strength 1 (two moves ahead, fewer random moves) in `game-5` to `game-8`. Strengths 2 and 3 exist but no level uses them. The numbers are in [Gameplay settings](../games/chess.md#gameplay-settings). The cat's replies in a failed mate round use depth 2 with no random moves.

The seed in the test hook makes the cat's dice repeatable, and the `ai` tests check that it always plays a legal move and finishes games.

### Hints

The light bulb button (also `H`, and the controller's B) calls `askHint` in the full game. `hintMove` runs `choose` for the child's side with depth `GAME.HINT_DEPTH` and no random moves, and `askHint` stores the result in `hint`. `drawPlay` draws a gold ring on the target square and picks the piece. A hint counts as help for the stars (`gameHint` adds one to `hints`). The button is disabled while the board is busy, after the game ends, on the cat's turn and while a hint is showing.

![The hint: a yellow ring shows the move the child's cat suggests](../games/img/chess/hint.jpg)

### Stars per level

`finish()` works out the stars by kind: `starsFor` for hunts and snacks, `raceStars` for races, battles and games, `checkStars` for check and special levels. It keeps the best in `save.best[id]`, clears a kept game for the level and hands the stars to `world.levelDone`, which adds them to the child's total on the home page.

`raceStars` returns 0 for a loss or a draw, so the next level stays shut. For a race or a battle, 3 stars need no undo and 2 stars up to `STARS.RACE_UNDO_TWO`. For a full game it counts undos plus hints: up to `STARS.GAME_HELP_THREE` gives 3 stars, up to `STARS.GAME_HELP_TWO` gives 2. A two-player win is always 3. The stalemate take-back (`staleBack`) keeps the undo count, because the child did not ask for it. The table of star rules is in [Stars and stickers](../games/chess.md#stars-and-stickers).

![The results card: three stars, then the level picker, start again and next level](../games/img/chess/results.jpg)

The results card is `#screen-done`. `finish` hides the next button after a loss or on the last rung, and moves the controller's primary focus to "again" after a loss. It plays the win sound after a win and the "no" sound after a loss.

### Stickers

`stickerOf(world)` returns `'chess-' + world`. `finish` passes it to `world.levelDone` on the last level of a world, if the child earned at least one star. Any two-player win also earns one, because a pair level counts as the last of its world. There are thirteen ids in `shared/stickers.js`, one per world (`chess-rook` to `chess-game`) and `chess-pair`. The art for each is listed in the reference doc.

### The level picker and locks

`buildLevels` makes one card per world: an icon canvas, then a row of numbered buttons. A won level has the `won` class and shows its stars. A level that is shut shows a padlock and has `aria-disabled`; tapping it calls `notYet`, which restarts the `.nope` wiggle and plays the "no" sound, and nothing starts. The first open level without stars gets `data-pad-primary`, so the controller lands there. A full game in progress puts a green dot (`.going`) on its button. The picker is rebuilt whenever it opens and after a first win.

![The level picker, with every world open and each level's stars](../games/img/chess/levels.jpg)

### Input

Pointer: `pointerdown` on the canvas maps the point to a square (`sqAt`) and calls `tryMove`. Keyboard: the arrow keys move a cursor (`nudge`), Enter or Space picks, Backspace or `U` undoes and `H` hints. Controller: through `shared/input.js`, the D-pad or stick moves the cursor, A picks, X undoes, Y restarts and B hints. The cursor is hidden until a key or pad press, and any pointer press hides it again. The controls table is in [Controls](../games/chess.md#controls).

`offer()` works out the move dots once per position and selection, because a full game has thirty-odd moves and the frame loop asks sixty times a second. A promoting pawn gets one dot, whatever it becomes.

### Sounds

`sounds.js` is a bank for the shared engine: ten cues named `chess.pick`, `chess.move`, `chess.hop`, `chess.star`, `chess.nope`, `chess.oops`, `chess.hint`, `chess.check`, `chess.promote` and `chess.win`. Each cue lists several recorded takes (ogg and m4a) with a gain, a pitch and volume spread, a minimum gap in milliseconds (`gapMs`) and a limit on overlaps (`max`). `audio.js` turns each name into `sfx.<name>()`, which calls `sound.play('chess.<name>')`. The base path is resolved against the module, because the home page imports `audio.js` from another folder. There are no voice lines. The reference doc lists when each cue plays; the code calls them from `heroLanded`, `raceLanded`, `checkLanded`, `askHint`, `finish` and the picker.

### Saved games

`keepGame` stores `gameSave(g)` once play comes back to the child's turn, and after every move in a two-player game. `gameSave` returns null when there is nothing worth keeping (not a game level, already won, no moves made, or the cat's turn). `begin` resumes unless `fresh` is set. `gameResume` is strict: it rejects a different level id, an invalid FEN, a position that lacks one king of each colour, a position where the side that just moved is in check, and a finished game. A bad save falls back to a new game.

### Stalemate rescue

In a full game, if the child's move leaves the cat's king with no move but not in check, `staleByChild` is true. `raceLanded` starts the `STALE_MS` wobble on the cat's king with the "uh-oh" sound, and `staleBack` then takes the move back. This keeps a won position from ending in a draw by accident. Two players adds the grown-up's version, described in the Two players section above.
