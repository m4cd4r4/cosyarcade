// The computer cat: a small negamax search with alpha-beta, plus mistakes on purpose at the gentle levels.
// Pure logic, no DOM, no engine download (tests/chess-ai.test.mjs proves it always moves legally and finishes).
//
// A "game" adapter says what the moves are, how a move plays, when the game is over and how a position
// scores, so the pawn race (levels.js raceGame) and full chess (chessGame below, wave 3) share one search:
//   moves(pos) -> moves      play(pos, m) -> pos      outcome(pos) -> null | 'w' | 'b' | 'draw'
//   score(pos) -> number, from White's side (positive = good for White)

import { legalMoves, makeMove, status, typeOf, colourOf, rankOf, fileOf, other } from './rules.js';

export const TUNING = {
  // depth: how many moves ahead the cat looks; mistake: the share of its moves picked at random instead.
  // Level 0 is the gentlest, for a first game: half its moves are random, so it often lets a pawn through.
  LEVELS: [
    { depth: 1, mistake: 0.5 },
    { depth: 2, mistake: 0.3 },
    { depth: 3, mistake: 0.15 },
    { depth: 3, mistake: 0 },
  ],
  WIN: 100000,
  VALUE: { p: 100, n: 300, b: 310, r: 500, q: 900, k: 0 },
  JITTER: 6,          // random noise added to each root move, so two equal moves are picked in turn
  CENTRE: 4,          // full chess: a small bonus per piece near the middle
};

export const levelOf = (n) => TUNING.LEVELS[Math.max(0, Math.min(TUNING.LEVELS.length - 1, n | 0))];

// Captures and promotions first: alpha-beta cuts far more when the strong moves are tried early.
function ordered(moves) {
  return moves.slice().sort((a, b) => (b.captured ? 1 : 0) + (b.promo ? 2 : 0) - (a.captured ? 1 : 0) - (a.promo ? 2 : 0));
}

export function negamax(game, pos, depth, alpha, beta, ply) {
  const sign = pos.turn === 'w' ? 1 : -1;
  // quiet (optional): a cheap test that a position at the search's edge cannot be the end of the game, so the
  // costly outcome() is skipped there (full chess: a side that is not in check is not checkmated)
  if (depth === 0 && game.quiet && game.quiet(pos)) return sign * game.score(pos);
  const out = game.outcome(pos);
  if (out) return out === 'draw' ? 0 : (out === pos.turn ? 1 : -1) * (TUNING.WIN - ply);
  if (depth === 0) return sign * game.score(pos);
  const moves = game.moves(pos);
  if (!moves.length) return 0;
  let best = -Infinity;
  for (const m of ordered(moves)) {
    const v = -negamax(game, game.play(pos, m), depth - 1, -beta, -alpha, ply + 1);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

// The cat's move for `pos` (the side to move is the cat). rng: () => [0, 1), so tests can seed it.
// depth / mistake override the level's (the tests' "attentive child" looks deep and never slips).
// Returns a move from game.moves(pos), or null when there is none.
export function choose(pos, { game, level = 0, rng = Math.random, depth, mistake } = {}) {
  const moves = game.moves(pos);
  if (!moves.length) return null;
  const L = { ...levelOf(level), ...(depth ? { depth } : {}), ...(mistake !== undefined ? { mistake } : {}) };
  if (rng() < L.mistake) return moves[Math.floor(rng() * moves.length)];
  let best = null, bestV = -Infinity;
  for (const m of moves) {
    const v = -negamax(game, game.play(pos, m), L.depth - 1, -Infinity, Infinity, 1) + rng() * TUNING.JITTER;
    if (v > bestV) { bestV = v; best = m; }
  }
  return best;
}

// Full chess, for wave 3 (small battles, the full game). A side with no king and no moves has lost.
export const chessGame = {
  moves: (s) => legalMoves(s),
  play: makeMove,
  outcome(s) {
    const st = status(s);
    if (st === 'play') return null;
    if (st === 'checkmate' || st === 'stuck') return other(s.turn);
    return 'draw';
  },
  score(s) {
    let v = 0;
    s.board.forEach((p, sq) => {
      if (!p) return;
      const k = typeOf(p), w = colourOf(p) === 'w' ? 1 : -1;
      const centre = 3.5 - Math.max(Math.abs(fileOf(sq) - 3.5), Math.abs(rankOf(sq) - 3.5));
      const push = k === 'p' ? (w > 0 ? rankOf(sq) - 1 : 6 - rankOf(sq)) * 6 : 0;
      v += w * (TUNING.VALUE[k] + push + (k === 'k' ? 0 : centre * TUNING.CENTRE));
    });
    return v;
  },
};
