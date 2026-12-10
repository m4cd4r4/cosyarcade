// Cat moods (wave 6, docs/CHESS-PLAN.md): how good a move was, as one of five faces on the mover's cat.
// Pure logic, no DOM (tests/chess-moods.test.mjs).
//
//   -2 Eeek!  the move threw away about a knight or more, against the best move there was
//   -1 Hmm    it threw away a little, or missed a checkmate
//    0        neither (also: every move lost something, and this one lost no more than the best)
//    1 Oh!    it won a little against the position before it (a pawn, a fair swap that came out ahead)
//    2 Yay!   it won about a knight or more, or gave checkmate
//
// Each move is searched MOOD.DEPTH moves ahead with the game's own score, from the mover's side.

import { negamax, TUNING } from './ai.js';

export const MOOD = {
  DEPTH: 2,    // the hint's depth: sees a piece left where it can be taken, and fast enough after every move
  BIG: 250,    // score points: about a knight (300) or more
  SMALL: 80,   // about a pawn (100)
  MATE: TUNING.WIN - 50, // a value above this is a forced mate
};

const same = (a, b) => a.from === b.from && a.to === b.to && (a.promo || null) === (b.promo || null);

// The mood for playing `move` in `pos` (the side to move is the mover). game: an ai.js adapter (fullGame).
export function moodOf(pos, move, game) {
  const moves = game.moves(pos);
  if (!moves.length || !moves.some((m) => same(m, move))) return 0;
  const sign = pos.turn === 'w' ? 1 : -1;
  let best = -Infinity, got = -Infinity;
  for (const m of moves) {
    const v = -negamax(game, game.play(pos, m), MOOD.DEPTH - 1, -Infinity, Infinity, 1);
    if (v > best) best = v;
    if (same(m, move)) got = v;
  }
  const gain = got - sign * game.score(pos);
  if (got > MOOD.MATE) return 2;
  if (best > MOOD.MATE) return gain <= -MOOD.BIG ? -2 : -1; // a missed mate is a bit bad, unless it also dropped a piece
  const loss = best - got;
  if (loss >= MOOD.BIG) return -2;
  if (loss >= MOOD.SMALL) return -1;
  if (gain >= MOOD.BIG) return 2;
  if (gain >= MOOD.SMALL) return 1;
  return 0;
}
