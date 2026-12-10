// Chess ladder levels: pure data and logic, no DOM (tests/chess-levels.test.mjs proves every level).
//
// World 1, Star hunt (kind 'hunt'): one piece alone collects stars. A star is collected only where the piece
// LANDS, never by passing over it, so each move is one clear hop. Light pawns, where a level has them, are
// walls: the child cannot move them, and the piece cannot pass through or land on them, exactly as on a real
// board. Order follows the usual teaching order: straight lines (rook), diagonals (bishop), both (queen), one
// step (king), the jump (knight), then the pawn, the piece with the most special rules.
//
// World 2, Snack time (kind 'snack'): one piece eats the dark pieces, which never move. Sleeping pieces
// (eyes shut) never fight back. An awake piece is a guard: land on a square it could take and it pounces,
// and the level starts again. Move dots on a square a guard watches are red, so the child learns to see
// what a piece attacks before it has to. A pawn that reaches the far side picks what to become.
//
// World 3, Pawn race (kind 'race'): pawns only, against the computer cat (ai.js). The first pawn to the far
// side wins (it becomes a queen). A side also wins when the other has no pawns left, or cannot move.
//
// World 4, Small battles (kind 'battle'): a few light pieces against a few of the cat's, no kings. The cat's
// pieces take back, so a piece left where the cat can take it gets taken: guard your own. Win by taking every
// piece the cat has (or leaving it no move); the cat wins the same way. Same turn flow, undo and stars as a race.
// Move dots where a cat piece could take the moved piece are red, as in Snack time, but nothing stops the move.
//
// World 5, Catch the king (kind 'check'): short puzzles, a few rounds each. In the escape levels the child's
// king is in check (red glow) and only moves that save it exist; each level has one way out (move the king,
// block the line, take the attacker), so the lesson is finding which piece can help. Tapping a piece that has
// no move is a miss. In the mate levels the child gives checkmate in one; any other move is a miss, the cat's
// king steps away, and the round starts again. Stars: 3 with no miss, 2 with up to STARS.CHECK_MISS_TWO, else 1.
//
// World 6, Special moves (world 'special', kind 'check', ideas 'castle' and 'ep'): the two moves that break the
// usual pattern, each alone on a near-empty board. A round is cleared only by the special move itself (the
// king's two-square step to its rook; the pawn's diagonal take of a pawn that has just run two squares past
// it). In an en passant round the cat's pawn runs first (the round's `lead`), because the take is only allowed
// straight after. Anything else is a miss and the round starts again, as in the mate levels.
//
// World 7, Full game (kind 'game'): real chess against the cat, every rule on. The cat starts with only its
// king and pawns and gets one piece back per win (GAME.BACK), until the last game is a fair one. Same turn
// flow, undo and red dots as a battle. A hint (the child's own cat shows a good move) and a take-back both
// count as "help" for the stars. A move that leaves the cat's king stuck but not in check (stalemate) is
// taken back with an "uh-oh", so a won game never ends in a draw by accident. No fifty-move draw.
//
// Two players (pairLevel; not a rung of the ladder, open from the start): a grown-up plays the dark pieces
// against the child on one laptop. It is a Full game with no cat: the grown-up picks one of the eight Full game
// set-ups (GAME.BACK) to start from. Both players get the move dots; the hint is the child's only; a take-back
// undoes the child's last move (and the grown-up's reply, when there was one). A move by either player that
// leaves the other king stuck but not in check comes back. The child's win is 3 stars, whatever help it had.
//
// par = the fewest moves that finish a hunt or snack level (the solver below proves it). 3 stars at par,
// 2 stars within par + STARS.TWO_OVER, 1 star for finishing at all. A race won without undo is 3 stars.

import {
  fromFEN, toFEN, START, legalMoves, makeMove, pseudoMoves, sqNamed, typeOf, colourOf, rankOf, fileOf, other, attacked,
  inCheck, status, kingSq, deadDraw, moveName,
} from './rules.js';
import { choose, chessGame, TUNING as CAT } from './ai.js';

// GAME_HELP_*: a full game is long, so a few take-backs or hints still earn every star.
export const STARS = { TWO_OVER: 2, RACE_UNDO_TWO: 2, CHECK_MISS_TWO: 2, GAME_HELP_THREE: 3, GAME_HELP_TWO: 10 };

export const GAME = {
  BACK: ['n@b8', 'n@g8', 'b@c8', 'b@f8', 'r@a8', 'r@h8', 'q@d8'], // the order the cat gets its pieces back, one per win
  HINT_DEPTH: 2,     // how far the child's own cat looks when asked for a move (3 takes up to a second: too slow for a tap)
  NEAR: 3,           // score: each piece is a little happier nearer the other king, so games head for a finish
  MOP_BARE: 350,     // score: a side with this little left (pawns and pieces) and far behind has its king hunted:
  MOP_LEAD: 400,     //   the lead needed,
  MOP_EDGE: 12,      //   a bonus per step its king is pushed towards the edge,
  MOP_KINGS: 6,      //   and per step the winning king comes closer
};

// hunt:  piece (a light letter), at, stars, walls (light pawns that never move).
// snack: piece, at, sleep ('p@d5': a dark piece asleep), guards (awake), walls.
// race:  light, dark (pawn squares), cat (ai.js level).
// battle: light, dark ('R@a1': piece letter @ square), cat.
// check: idea ('move' | 'block' | 'take' | 'mate'), rounds (FENs, White to move; in check unless idea is mate).
//        idea 'castle' | 'ep' (world 'special'): a round may be { fen, lead }: Black to move, and the cat plays
//        `lead` ('d7d5') before the child's turn.
// game:  back (how many of GAME.BACK the cat has), cat.
export const LEVELS = [
  { id: 'rook-1', world: 'rook', piece: 'R', at: 'd1', stars: ['d6'], par: 1 },
  { id: 'rook-2', world: 'rook', piece: 'R', at: 'a1', stars: ['a5', 'f5'], par: 2 },
  { id: 'rook-3', world: 'rook', piece: 'R', at: 'b2', stars: ['b7', 'g7', 'g2'], walls: ['d2', 'e7'], par: 5 },
  { id: 'bishop-1', world: 'bishop', piece: 'B', at: 'c1', stars: ['f4'], par: 1 },
  { id: 'bishop-2', world: 'bishop', piece: 'B', at: 'c1', stars: ['h6', 'e3'], par: 2 },
  { id: 'bishop-3', world: 'bishop', piece: 'B', at: 'f1', stars: ['b5', 'e8', 'h5'], walls: ['d3'], par: 4 },
  { id: 'queen-1', world: 'queen', piece: 'Q', at: 'd1', stars: ['d7', 'h3'], par: 2 },
  { id: 'queen-2', world: 'queen', piece: 'Q', at: 'd1', stars: ['a4', 'a8', 'h1'], walls: ['d2', 'e2'], par: 3 },
  { id: 'king-1', world: 'king', piece: 'K', at: 'e1', stars: ['e3'], par: 2 },
  { id: 'king-2', world: 'king', piece: 'K', at: 'd4', stars: ['c5', 'e6', 'f5'], par: 4 },
  { id: 'knight-1', world: 'knight', piece: 'N', at: 'b1', stars: ['c3'], par: 1 },
  { id: 'knight-2', world: 'knight', piece: 'N', at: 'g1', stars: ['f3', 'e5'], par: 2 },
  { id: 'knight-3', world: 'knight', piece: 'N', at: 'b1', stars: ['d2', 'b3', 'c5'], walls: ['a3', 'c3'], par: 3 },
  { id: 'pawn-1', world: 'pawn', piece: 'P', at: 'e2', stars: ['e4'], par: 1 },
  { id: 'pawn-2', world: 'pawn', piece: 'P', at: 'a2', stars: ['a6'], par: 3 },
  { id: 'pawn-3', world: 'pawn', piece: 'P', at: 'd5', stars: ['d8', 'h4'], par: 4 },

  { id: 'snack-1', world: 'snack', kind: 'snack', piece: 'R', at: 'a1', sleep: ['p@a6', 'p@e6'], par: 2 },
  { id: 'snack-2', world: 'snack', kind: 'snack', piece: 'B', at: 'c1', sleep: ['p@f4', 'n@d6'], par: 2 },
  { id: 'snack-3', world: 'snack', kind: 'snack', piece: 'N', at: 'b1', sleep: ['p@c3', 'p@e4', 'b@d6'], par: 3 },
  { id: 'snack-4', world: 'snack', kind: 'snack', piece: 'R', at: 'a1', sleep: ['p@a5', 'p@h5'], guards: ['b@e8'], par: 5 },
  { id: 'snack-5', world: 'snack', kind: 'snack', piece: 'Q', at: 'd1', sleep: ['p@b3', 'n@g4'], guards: ['r@h6'], par: 5 },
  { id: 'snack-6', world: 'snack', kind: 'snack', piece: 'P', at: 'c5', sleep: ['p@d6', 'n@c8', 'p@h3'], par: 4 },

  { id: 'race-1', world: 'race', kind: 'race', light: ['e4'], dark: ['a7'], cat: 0 },
  { id: 'race-2', world: 'race', kind: 'race', light: ['d2', 'e2'], dark: ['a7', 'h7'], cat: 0 },
  { id: 'race-3', world: 'race', kind: 'race', light: ['b2', 'd2', 'f2'], dark: ['c7', 'e7', 'g7'], cat: 0 },

  { id: 'battle-1', world: 'battle', kind: 'battle', light: ['R@a1'], dark: ['p@b6', 'p@c7', 'p@g6'], cat: 0 },
  { id: 'battle-2', world: 'battle', kind: 'battle', light: ['R@a1', 'B@f1'], dark: ['p@b7', 'p@g7', 'n@e6'], cat: 0 },
  { id: 'battle-3', world: 'battle', kind: 'battle', light: ['R@a1', 'N@g1', 'P@d2', 'P@e2'], dark: ['r@h8', 'n@b8', 'p@d7', 'p@e7'], cat: 0 },

  { id: 'check-1', world: 'check', kind: 'check', idea: 'move', rounds: ['k3r3/8/8/8/8/8/8/4K3 w - - 0 1', '4k3/b7/8/8/3K4/8/8/7N w - - 0 1'] },
  { id: 'check-2', world: 'check', kind: 'check', idea: 'block', rounds: ['7k/2R5/8/8/8/8/5PPP/r5K1 w - - 0 1', '4k3/8/8/8/5B2/8/PPP5/1K5r w - - 0 1'] },
  { id: 'check-3', world: 'check', kind: 'check', idea: 'take', rounds: ['7k/8/8/8/8/3N4/5PPP/4r1K1 w - - 0 1', '4k3/8/8/8/8/8/R3q3/4K3 w - - 0 1'] },
  { id: 'check-4', world: 'check', kind: 'check', idea: 'mate', rounds: ['6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', '1k6/ppp5/8/8/8/8/6PP/5R1K w - - 0 1'] },
  { id: 'check-5', world: 'check', kind: 'check', idea: 'mate', rounds: ['7k/Q7/5K2/1p6/8/8/8/8 w - - 0 1', '6k1/8/6K1/8/8/8/8/1Q6 w - - 0 1'] },

  // castle-1: the short side, then the long side. castle-2: only one side is allowed (a bishop in the way on the
  // short side; then a rook watching the square the king would cross on the long side).
  { id: 'castle-1', world: 'special', kind: 'check', idea: 'castle', rounds: ['4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1'] },
  { id: 'castle-2', world: 'special', kind: 'check', idea: 'castle', rounds: ['4k3/8/8/8/8/8/PPP2PPP/R3KB1R w KQ - 0 1', '3r2k1/8/8/8/8/8/PPP2PPP/R3K2R w KQ - 0 1'] },
  // ep-1: the cat's pawn runs two squares past yours: take it as if it had gone one. ep-2: only the pawn that
  // has just run can be taken that way (another pawn already stands beside yours); then pick the pawn that can.
  { id: 'ep-1', world: 'special', kind: 'check', idea: 'ep', rounds: [{ fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', lead: 'd7d5' }, { fen: '4k3/p7/8/1P6/8/8/8/4K3 b - - 0 1', lead: 'a7a5' }] },
  { id: 'ep-2', world: 'special', kind: 'check', idea: 'ep', rounds: [{ fen: '4k3/3p4/8/4Pp2/8/8/8/4K3 b - - 0 1', lead: 'd7d5' }, { fen: '4k3/7p/8/2P3P1/8/8/8/4K3 b - - 0 1', lead: 'h7h5' }] },

  { id: 'game-1', world: 'game', kind: 'game', back: 0, cat: 0 },
  { id: 'game-2', world: 'game', kind: 'game', back: 1, cat: 0 },
  { id: 'game-3', world: 'game', kind: 'game', back: 2, cat: 0 },
  { id: 'game-4', world: 'game', kind: 'game', back: 3, cat: 0 },
  { id: 'game-5', world: 'game', kind: 'game', back: 4, cat: 1 },
  { id: 'game-6', world: 'game', kind: 'game', back: 5, cat: 1 },
  { id: 'game-7', world: 'game', kind: 'game', back: 6, cat: 1 },
  { id: 'game-8', world: 'game', kind: 'game', back: 7, cat: 1 },
];

export const WORLDS = ['rook', 'bishop', 'queen', 'king', 'knight', 'pawn', 'snack', 'race', 'battle', 'check', 'special', 'game'];
export const kindOf = (level) => level.kind || 'hunt';
// race, battle and the full game: the child against the cat, turn by turn, with undo
export const isDuel = (level) => ['race', 'battle', 'game'].includes(kindOf(level));
// the special-move levels (world 6) run on the Catch the king rounds
export const isSpecial = (level) => ['castle', 'ep'].includes(level.idea);
export const levelsOf = (world) => LEVELS.filter((l) => l.world === world);
export const stickerOf = (world) => 'chess-' + world;
// Two players: the level a grown-up and a child play, the grown-up starting with `back` of GAME.BACK (0 = king
// and pawns only, GAME.BACK.length = every piece). Made on demand, never part of LEVELS.
export const PAIR_SETUPS = 8; // GAME.BACK.length + 1 (a test holds the two together)
export const pairLevel = (back = 0) => { const n = Math.max(0, Math.min(PAIR_SETUPS - 1, back | 0)); return { id: `pair-${n + 1}`, world: 'pair', kind: 'game', pair: true, back: n }; };
export const isPair = (level) => !!level.pair;
// Level i of LEVELS is open when it is the first, when the level before has a star (best: { levelId: stars }), or when
// a grown-up turned on "Open every level" for this child (all). Turning it off keeps what the stars opened.
export const levelOpen = (best, i, all = false) => all || i === 0 || ((best || {})[LEVELS[i - 1]?.id] || 0) > 0;
const parse = (list = []) => list.map((x) => { const [p, at] = x.split('@'); return { p, sq: sqNamed(at) }; });

const empty = () => fromFEN('8/8/8/8/8/8/8/8 w - - 0 1');

// --- hunt and snack: one hero piece -------------------------------------------------------------------

// The board for a hunt or snack level, White to move. No kings, so nothing is ever in check.
// left: what is still to collect (star squares, or the squares of the dark pieces still on the board).
// sleep: the squares of the sleeping pieces still on the board.
export function startLevel(level) {
  if (isDuel(level)) return startRace(level);
  if (kindOf(level) === 'check') return startCheck(level);
  const board = new Array(64).fill(null);
  board[sqNamed(level.at)] = level.piece;
  for (const w of level.walls || []) board[sqNamed(w)] = 'P';
  const sleep = parse(level.sleep), guards = parse(level.guards);
  for (const { p, sq } of [...sleep, ...guards]) board[sq] = p;
  const left = kindOf(level) === 'snack' ? [...sleep, ...guards].map((x) => x.sq) : level.stars.map(sqNamed);
  return { level, pos: { ...empty(), board }, hero: sqNamed(level.at), left, sleep: sleep.map((x) => x.sq), moves: 0, done: false, failed: false };
}

// Where the hero may go. In a hunt a pawn reaching the far side always becomes a queen (so only the queen
// promotion is offered); in Snack time the child picks, so all four promotions come back (same `to`).
export function heroMoves(g) {
  if (g.done || g.failed) return [];
  const all = legalMoves(g.pos, g.hero);
  return kindOf(g.level) === 'snack' ? all : all.filter((m) => !m.promo || typeOf(m.promo) === 'q');
}

// The awake dark piece that could take a piece standing on `sq`, or -1. Sleeping pieces still block lines.
export function guardOf(pos, sq, sleep) {
  const s = { ...pos, turn: 'b', ep: -1 };
  for (let g = 0; g < 64; g++) {
    if (colourOf(pos.board[g]) !== 'b' || sleep.includes(g)) continue;
    if (pseudoMoves(s, g).some((m) => m.to === sq)) return g;
  }
  return -1;
}

// Plays one hero move; returns the new game state plus what happened, for the sound and sparkle.
// promo: the piece letter a promoting pawn becomes (snack only; default queen). pounce: the guard's square
// when the hero landed where a guard watches (the level has failed), else -1.
// check: also test whether the level can still be finished (off inside searches and for the red dots).
export function play(g, to, promo = 'q', check = true) {
  const m = heroMoves(g).find((x) => x.to === to && (!x.promo || typeOf(x.promo) === typeOf(promo)));
  if (!m) return { g, ok: false };
  const pos = { ...makeMove(g.pos, m), turn: 'w', ep: -1 }; // the hero always moves again
  const got = g.left.includes(to);
  const left = g.left.filter((s) => s !== to);
  const sleep = g.sleep.filter((s) => s !== to);
  const pounce = kindOf(g.level) === 'snack' ? guardOf(pos, to, sleep) : -1;
  const next = { ...g, pos, hero: to, left, sleep, moves: g.moves + 1, done: left.length === 0 && pounce < 0, failed: pounce >= 0 };
  // stuck: the level can no longer be finished (a pawn walked up under a piece, or became a bishop on the
  // wrong colour). It fails and starts again, like a pounce, so a child is never left wandering.
  const stuck = check && !next.done && !next.failed && !canFinish(next);
  if (stuck) next.failed = true;
  return { g: next, ok: true, got, promoted: !!m.promo, move: m, pounce, stuck };
}

// Would landing on `to` be pounced on? (for the red dots)
export const danger = (g, to) => kindOf(g.level) === 'snack' && play(g, to, 'q', false).pounce >= 0;

// Can the level still be finished from g? (a search like solve's, stopping at the first finish)
export function canFinish(g, limit = 40) {
  if (g.done) return true;
  const key = (x) => x.hero + ':' + x.left.join(',') + ':' + x.pos.board.map((p) => p || '.').join('');
  const seen = new Set([key(g)]);
  let frontier = [g];
  for (let d = 0; d < limit && frontier.length; d++) {
    const next = [];
    for (const s of frontier) for (const m of heroMoves(s)) {
      const r = play(s, m.to, m.promo || 'q', false);
      if (r.g.failed) continue;
      if (r.g.done) return true;
      const k = key(r.g);
      if (!seen.has(k)) { seen.add(k); next.push(r.g); }
    }
    frontier = next;
  }
  return false;
}

export function starsFor(level, moves) {
  if (moves <= level.par) return 3;
  if (moves <= level.par + STARS.TWO_OVER) return 2;
  return 1;
}

// Breadth-first search over positions: the fewest moves, plus one shortest route.
// Returns { moves, route: [squares], promos: [letter | null] } or null when the level cannot be finished.
export function solve(level, limit = 40) {
  let frontier = [{ g: startLevel(level), route: [], promos: [] }];
  const seen = new Set();
  const key = (g) => g.hero + ':' + g.left.join(',') + ':' + g.pos.board.map((p) => p || '.').join('');
  seen.add(key(frontier[0].g));
  for (let depth = 0; depth < limit && frontier.length; depth++) {
    const next = [];
    for (const { g, route, promos } of frontier) {
      for (const m of heroMoves(g)) {
        const r = play(g, m.to, m.promo || 'q', false);
        if (r.g.failed) continue;
        const step = { g: r.g, route: [...route, m.to], promos: [...promos, m.promo ? typeOf(m.promo) : null] };
        if (r.g.done) return { moves: depth + 1, route: step.route, promos: step.promos };
        const k = key(r.g);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push(step);
      }
    }
    frontier = next;
  }
  return null;
}

// --- race: pawns against the cat ------------------------------------------------------------------------

// Who has won the race in `pos`: 'w', 'b' or null. A pawn on the far side wins; so does taking every pawn
// the other side has; a side to move that cannot move has lost.
export function raceWinner(pos) {
  const b = pos.board;
  for (let f = 0; f < 8; f++) {
    if (colourOf(b[56 + f]) === 'w') return 'w';
    if (colourOf(b[f]) === 'b') return 'b';
  }
  const has = (c) => b.some((p) => colourOf(p) === c);
  if (!has('w')) return 'b';
  if (!has('b')) return 'w';
  if (!legalMoves(pos).length) return other(pos.turn);
  return null;
}

// The adapter ai.js searches with. Score: a pawn is worth 100, plus more the further it has run.
export const raceGame = {
  moves: (pos) => (raceWinner(pos) ? [] : legalMoves(pos).filter((m) => !m.promo || typeOf(m.promo) === 'q')),
  play: makeMove,
  outcome: raceWinner,
  score(pos) {
    let v = 0;
    pos.board.forEach((p, sq) => {
      if (!p) return;
      const run = colourOf(p) === 'w' ? rankOf(sq) - 1 : 6 - rankOf(sq); // 0 on the start rank
      v += (colourOf(p) === 'w' ? 1 : -1) * (100 + run * run * 8);
    });
    return v;
  },
};

// --- battle: a few pieces each, no kings, against the cat ------------------------------------------------

// Who has won a battle: the side with pieces left when the other has none; a side to move that cannot move
// has lost. No fifty-move rule: a child chasing the last piece may take as long as it needs.
export function battleWinner(pos) {
  const b = pos.board;
  const has = (c) => b.some((p) => colourOf(p) === c);
  if (!has('w')) return 'b';
  if (!has('b')) return 'w';
  if (!legalMoves(pos).length) return other(pos.turn);
  return null;
}

// A pawn on the far side always becomes a queen (both sides), as in the race.
export const battleGame = {
  moves: (pos) => (battleWinner(pos) ? [] : legalMoves(pos).filter((m) => !m.promo || typeOf(m.promo) === 'q')),
  play: makeMove,
  outcome: battleWinner,
  score: chessGame.score,
};

// Could one of the cat's pieces take the child's piece after it moves from -> to? (for the red dots; battles and
// the full game)
export function battleDanger(g, from, to) {
  if (!['battle', 'game'].includes(kindOf(g.level))) return false;
  const m = duelGame(g.level).moves(g.pos).find((x) => x.from === from && x.to === to);
  return !!m && attacked(makeMove(g.pos, m).board, to, other(g.pos.turn)); // the other side: the cat, or in a two-player game whoever is not moving
}

// --- the full game: real chess against the cat -----------------------------------------------------------

// A position's legal moves, worked out once (positions never change). A pawn on the far side becomes a queen.
const legalCache = new WeakMap();
function legalOf(pos) {
  let m = legalCache.get(pos);
  if (!m) { m = legalMoves(pos).filter((x) => !x.promo || typeOf(x.promo) === 'q'); legalCache.set(pos, m); }
  return m;
}

// 'w' | 'b' (checkmate), 'draw' (stalemate, or nobody can ever mate), or null. No fifty-move rule: a child
// chasing a king may take as long as it needs.
export function gameOutcome(pos) {
  if (!legalOf(pos).length) return inCheck(pos) ? other(pos.turn) : 'draw';
  return deadDraw(pos.board) ? 'draw' : null;
}

const apart = (a, b) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));

// The cat's score with two things added, so a search that only looks a few moves ahead still finishes a game:
// every piece likes to be near the other king, and a side that is far ahead of an almost bare king pushes it
// to the edge and walks its own king over (the way a king and rook mate is really played).
function gameScore(s) {
  let v = chessGame.score(s);
  const king = { w: kingSq(s.board, 'w'), b: kingSq(s.board, 'b') };
  if (king.w < 0 || king.b < 0) return v;
  const mat = { w: 0, b: 0 };
  s.board.forEach((p, sq) => {
    const k = typeOf(p);
    if (!p || k === 'k') return;
    const c = colourOf(p);
    mat[c] += CAT.VALUE[k];
    if (k !== 'p') v += (c === 'w' ? 1 : -1) * (7 - apart(sq, king[other(c)])) * GAME.NEAR;
  });
  for (const c of ['w', 'b']) {
    const o = other(c);
    if (mat[o] > GAME.MOP_BARE || mat[c] - mat[o] < GAME.MOP_LEAD) continue;
    const edge = Math.max(Math.abs(fileOf(king[o]) - 3.5), Math.abs(rankOf(king[o]) - 3.5));
    v += (c === 'w' ? 1 : -1) * (edge * GAME.MOP_EDGE + (7 - apart(king.w, king.b)) * GAME.MOP_KINGS);
  }
  return v;
}

export const fullGame = {
  moves: (pos) => (gameOutcome(pos) ? [] : legalOf(pos)),
  play: makeMove,
  outcome: gameOutcome,
  score: gameScore,
  quiet: (pos) => !inCheck(pos),
};

// The start of a full game: the usual first position, less the pieces the cat has not got back yet.
export function startGame(level) {
  const pos = fromFEN(START);
  for (const x of GAME.BACK.slice(level.back)) pos.board[sqNamed(x.split('@')[1])] = null;
  pos.castle.q = pos.board[sqNamed('a8')] === 'r';
  pos.castle.k = pos.board[sqNamed('h8')] === 'r';
  return { level, pos, moves: 0, undos: 0, hints: 0, history: [], winner: null, done: false };
}

// The move the child's own cat would play (a deeper search that never slips), or null.
export const hintMove = (g, rng = Math.random) => (g.winner || g.pos.turn !== 'w' ? null : choose(g.pos, { game: duelGame(g.level), depth: GAME.HINT_DEPTH, mistake: 0, rng }));
export const gameHint = (g) => ({ ...g, hints: (g.hints || 0) + 1 });

// The child's last move left the cat's king with no move but not in check: stalemate. The game takes it back.
export const staleByChild = (g) => kindOf(g.level) === 'game' && g.winner === 'draw' && g.pos.turn === 'b' && g.history.length > 0 && !inCheck(g.pos) && !legalOf(g.pos).length;
// Two players: the grown-up's last move did the same to the child's king. That move comes back too (the caller
// keeps the state from before it: history only holds the states before the child's moves).
export const staleByGrownUp = (g) => isPair(g.level) && g.winner === 'draw' && g.pos.turn === 'w' && !inCheck(g.pos) && !legalOf(g.pos).length;

// A game in progress, small enough to keep on the child's profile; null when there is nothing worth keeping.
export function gameSave(g) {
  if (kindOf(g.level) !== 'game' || g.winner || !g.moves || (g.pos.turn !== 'w' && !isPair(g.level))) return null; // against the cat only the child's turn is kept; two players: either turn
  return { id: g.level.id, fen: toFEN(g.pos), moves: g.moves, undos: g.undos, hints: g.hints };
}

// The saved game back on the board (take-backs start afresh), or null when it does not belong to this level
// or is not a position a game could be in.
export function gameResume(level, saved) {
  try {
    if (!saved || saved.id !== level.id || typeof saved.fen !== 'string') return null;
    const pos = fromFEN(saved.fen);
    const one = (k) => pos.board.filter((p) => p === k).length === 1;
    if (pos.board.length !== 64 || (pos.turn !== 'w' && !isPair(level)) || !one('K') || !one('k') || inCheck(pos, other(pos.turn)) || gameOutcome(pos)) return null;
    return { ...startGame(level), pos, moves: saved.moves | 0, undos: saved.undos | 0, hints: saved.hints | 0 };
  } catch (_) { return null; }
}

// What each side has lost since the game began: { w: light pieces the cat took, b: dark pieces the child took }.
// A pawn that became a queen was not taken.
export function takenIn(g) {
  const count = (board) => { const n = {}; for (const p of board) if (p) n[p] = (n[p] || 0) + 1; return n; };
  const start = count(startGame(g.level).pos.board), now = count(g.pos.board);
  const out = { w: [], b: [] };
  for (const p of 'QRBNPqrbnp') {
    const queen = p === 'P' ? 'Q' : p === 'p' ? 'q' : null;
    const made = queen ? Math.max(0, (now[queen] || 0) - (start[queen] || 0)) : 0;
    for (let i = (now[p] || 0) + made; i < (start[p] || 0); i++) out[colourOf(p)].push(p);
  }
  return out;
}

// --- race and battle share the turn flow -----------------------------------------------------------------

export const duelGame = (level) => ({ battle: battleGame, game: fullGame }[kindOf(level)] || raceGame);

// light / dark: plain squares are pawns (race); 'R@a1' names the piece (battle).
export function startRace(level) {
  if (kindOf(level) === 'game') return startGame(level);
  const board = new Array(64).fill(null);
  const put = (list, pawn) => { for (const x of list) { const [p, at] = x.includes('@') ? x.split('@') : [pawn, x]; board[sqNamed(at)] = p; } };
  put(level.light, 'P');
  put(level.dark, 'p');
  return { level, pos: { ...empty(), board }, moves: 0, undos: 0, history: [], winner: null, done: false };
}

// The child's legal moves in a race or battle (from one square, or all). Empty on the cat's turn or when over.
// Two players: the moves of whoever is to move.
export function raceMoves(g, from = null) {
  if (g.winner || (g.pos.turn !== 'w' && !isPair(g.level))) return [];
  return duelGame(g.level).moves(g.pos).filter((m) => from === null || m.from === from);
}

// One race or battle move by whoever is to move. Returns { g, ok, move, promoted }.
export function racePlay(g, m) {
  const game = duelGame(g.level);
  const legal = game.moves(g.pos).find((x) => x.from === m.from && x.to === m.to);
  if (!legal || g.winner) return { g, ok: false };
  const childMove = g.pos.turn === 'w';
  const pos = makeMove(g.pos, legal);
  const winner = game.outcome(pos);
  const next = {
    ...g, pos, winner, done: !!winner,
    moves: g.moves + (childMove ? 1 : 0),
    history: childMove ? [...g.history, g] : g.history,
  };
  return { g: next, ok: true, move: legal, promoted: !!legal.promo };
}

// The cat's reply, or null when it has none.
export const catMove = (g, rng = Math.random) => (g.winner || g.pos.turn !== 'b' ? null : choose(g.pos, { game: duelGame(g.level), level: g.level.cat, rng }));

// Undo the child's last move and the cat's reply. Returns the earlier state, or g when there is nothing to undo.
export function raceUndo(g) {
  if (!g.history.length) return g;
  const back = g.history[g.history.length - 1];
  return { ...back, undos: g.undos + 1, ...(g.hints === undefined ? {} : { hints: g.hints }) };
}

// The take-back the game makes by itself after a stalemate (staleByChild). The child did not ask for it, so it
// is not help: the undo count stays as it was.
export const staleBack = (g) => ({ ...raceUndo(g), undos: g.undos });

export function raceStars(g) {
  if (g.winner !== 'w') return 0;
  if (isPair(g.level)) return 3; // a win against a grown-up is a win: help is part of playing together
  if (kindOf(g.level) === 'game') {
    const help = g.undos + (g.hints || 0);
    return help <= STARS.GAME_HELP_THREE ? 3 : help <= STARS.GAME_HELP_TWO ? 2 : 1;
  }
  if (!g.undos) return 3;
  return g.undos <= STARS.RACE_UNDO_TWO ? 2 : 1;
}

// --- check: escape it, then give it ----------------------------------------------------------------------

export const checkStars = (g) => (!g.misses ? 3 : g.misses <= STARS.CHECK_MISS_TWO ? 2 : 1);

// tries: failed tries at this round (a special-move round shows its move again after one).
export function startCheck(level, round = 0, misses = 0, tries = 0) {
  const r = typeof level.rounds[round] === 'string' ? { fen: level.rounds[round] } : level.rounds[round];
  return { level, round, pos: fromFEN(r.fen), lead: r.lead || null, misses, tries, moves: 0, cleared: false, failed: false, done: false };
}

// The cat's opening move of a round (an en passant round: its pawn runs two squares). Returns { g, move }.
export function checkLead(g) {
  const move = g.lead ? legalMoves(g.pos).find((m) => moveName(m) === g.lead) : null;
  return move ? { g: { ...g, pos: makeMove(g.pos, move), lead: null }, move } : { g, move: null };
}

// Does this move clear the round? Escape rounds: any legal move does. Mate: only checkmate. Special: only the move itself.
export function checkClears(g, m) {
  const idea = g.level.idea;
  if (idea === 'mate') return status(makeMove(g.pos, m)) === 'checkmate';
  if (idea === 'castle') return m.flag === 'castleK' || m.flag === 'castleQ';
  if (idea === 'ep') return m.flag === 'ep';
  return true;
}
export const checkGoal = (g) => checkMoves(g).filter((m) => checkClears(g, m));

// The child's moves (from one square, or all). A pawn reaching the far side becomes a queen.
export function checkMoves(g, from = null) {
  if (g.done || g.cleared || g.failed || g.lead || g.pos.turn !== 'w') return [];
  return legalMoves(g.pos, from).filter((m) => !m.promo || typeOf(m.promo) === 'q');
}

// A tap on one of the child's pieces that has no move: a miss.
export const checkMiss = (g) => ({ ...g, misses: g.misses + 1, tries: g.tries + 1 });

// Plays the child's move. cleared: the round is won (any legal move escapes check; in a mate level only a
// checkmate does). failed: a mate level's move that does not mate (a miss; the cat replies, then retry).
export function checkPlay(g, m) {
  const legal = checkMoves(g).find((x) => x.from === m.from && x.to === m.to);
  if (!legal) return { g, ok: false };
  const pos = makeMove(g.pos, legal);
  const mate = status(pos) === 'checkmate';
  const cleared = checkClears(g, legal);
  const next = { ...g, pos, moves: g.moves + 1, cleared, failed: !cleared, misses: g.misses + (cleared ? 0 : 1) };
  return { g: next, ok: true, move: legal, cleared, mate };
}

// The cat's king steps away after a move that was not mate (null when it has no move: the round restarts anyway).
export const checkReply = (g, rng = Math.random) => (g.failed && g.pos.turn === 'b' ? choose(g.pos, { game: chessGame, depth: 2, mistake: 0, rng }) : null);

// After a cleared round: the next round, or done after the last.
export function checkNext(g) {
  if (g.round + 1 >= g.level.rounds.length) return { ...g, done: true };
  return { ...startCheck(g.level, g.round + 1, g.misses), moves: g.moves };
}

// After a failed round: the same round again, keeping the misses.
export const checkRetry = (g) => ({ ...startCheck(g.level, g.round, g.misses, g.tries + 1), moves: g.moves });

// The square of a king in check in pos, or -1 (for the red glow).
export function checkedKing(pos) {
  for (const c of ['w', 'b']) if (inCheck(pos, c)) return pos.board.indexOf(c === 'w' ? 'K' : 'k');
  return -1;
}
