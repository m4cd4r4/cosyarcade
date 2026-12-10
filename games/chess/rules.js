// Chess rules: pure logic, no DOM, so node --test can prove it (tests/chess-rules.test.mjs, perft counts).
// Full rules: castling, en passant, promotion, check, checkmate, stalemate, fifty-move and bare-kings draws.
// Positions without a king are allowed (the star-hunt levels have one piece alone): nobody is ever in check then.
//
// Squares are 0..63, sq = rank * 8 + file; rank 0 is White's back rank (a1 = 0, h1 = 7, a8 = 56, h8 = 63).
// Pieces are letters: upper case White (PNBRQK), lower case Black (pnbrqk), null for empty.

export const FILES = 'abcdefgh';
export const fileOf = (sq) => sq & 7;
export const rankOf = (sq) => sq >> 3;
export const sqOf = (file, rank) => rank * 8 + file;
export const nameOf = (sq) => FILES[fileOf(sq)] + (rankOf(sq) + 1);
export const sqNamed = (n) => sqOf(FILES.indexOf(n[0]), Number(n[1]) - 1);
export const colourOf = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
export const typeOf = (p) => (p ? p.toLowerCase() : null);
export const other = (c) => (c === 'w' ? 'b' : 'w');

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const SLIDES = { r: ROOK, b: BISHOP, q: [...ROOK, ...BISHOP] };

function step(sq, df, dr) {
  const f = fileOf(sq) + df, r = rankOf(sq) + dr;
  return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : sqOf(f, r);
}

export function fromFEN(fen) {
  const [placement, turn = 'w', castling = '-', ep = '-', half = '0', full = '1'] = fen.trim().split(/\s+/);
  const board = new Array(64).fill(null);
  placement.split('/').forEach((row, i) => {
    const r = 7 - i; let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else board[sqOf(f++, r)] = ch;
    }
  });
  return {
    board,
    turn,
    castle: { K: castling.includes('K'), Q: castling.includes('Q'), k: castling.includes('k'), q: castling.includes('q') },
    ep: ep === '-' ? -1 : sqNamed(ep),
    half: Number(half) || 0,
    full: Number(full) || 1,
  };
}

export function toFEN(s) {
  const rows = [];
  for (let r = 7; r >= 0; r--) {
    let row = '', gap = 0;
    for (let f = 0; f < 8; f++) {
      const p = s.board[sqOf(f, r)];
      if (!p) { gap++; continue; }
      if (gap) { row += gap; gap = 0; }
      row += p;
    }
    rows.push(row + (gap || ''));
  }
  const c = (s.castle.K ? 'K' : '') + (s.castle.Q ? 'Q' : '') + (s.castle.k ? 'k' : '') + (s.castle.q ? 'q' : '');
  return `${rows.join('/')} ${s.turn} ${c || '-'} ${s.ep < 0 ? '-' : nameOf(s.ep)} ${s.half} ${s.full}`;
}

// Is `sq` attacked by any piece of colour `by`?
export function attacked(board, sq, by) {
  const up = by === 'w' ? -1 : 1; // a White pawn attacks upwards, so it sits one rank below the square
  for (const df of [-1, 1]) {
    const t = step(sq, df, up);
    if (t >= 0 && board[t] === (by === 'w' ? 'P' : 'p')) return true;
  }
  const own = (t) => (by === 'w' ? t.toUpperCase() : t);
  for (const [df, dr] of KNIGHT) { const t = step(sq, df, dr); if (t >= 0 && board[t] === own('n')) return true; }
  for (const [df, dr] of KING) { const t = step(sq, df, dr); if (t >= 0 && board[t] === own('k')) return true; }
  for (const [dirs, kinds] of [[ROOK, 'rq'], [BISHOP, 'bq']]) {
    for (const [df, dr] of dirs) {
      let t = step(sq, df, dr);
      while (t >= 0) {
        const p = board[t];
        if (p) { if (colourOf(p) === by && kinds.includes(typeOf(p))) return true; break; }
        t = step(t, df, dr);
      }
    }
  }
  return false;
}

export const kingSq = (board, c) => board.indexOf(c === 'w' ? 'K' : 'k');

export function inCheck(s, c = s.turn) {
  const k = kingSq(s.board, c);
  return k >= 0 && attacked(s.board, k, other(c));
}

// Moves that follow each piece's pattern, before the "may not leave your own king in check" filter.
export function pseudoMoves(s, from = null) {
  const out = [];
  const { board, turn } = s;
  const add = (f, t, extra = {}) => out.push({ from: f, to: t, piece: board[f], captured: board[t] || null, ...extra });
  for (let sq = 0; sq < 64; sq++) {
    if (from !== null && sq !== from) continue;
    const p = board[sq];
    if (!p || colourOf(p) !== turn) continue;
    const k = typeOf(p);
    if (k === 'p') {
      const dir = turn === 'w' ? 1 : -1, startRank = turn === 'w' ? 1 : 6, lastRank = turn === 'w' ? 7 : 0;
      const push = (f, t, extra = {}) => {
        if (rankOf(t) === lastRank) for (const promo of 'qrbn') add(f, t, { ...extra, promo: turn === 'w' ? promo.toUpperCase() : promo });
        else add(f, t, extra);
      };
      const one = step(sq, 0, dir);
      if (one >= 0 && !board[one]) {
        push(sq, one);
        const two = step(sq, 0, 2 * dir);
        if (rankOf(sq) === startRank && !board[two]) add(sq, two, { flag: 'double' });
      }
      for (const df of [-1, 1]) {
        const t = step(sq, df, dir);
        if (t < 0) continue;
        if (board[t] && colourOf(board[t]) !== turn) push(sq, t);
        else if (t === s.ep) add(sq, t, { flag: 'ep', captured: turn === 'w' ? 'p' : 'P' });
      }
    } else if (k === 'n' || k === 'k') {
      for (const [df, dr] of k === 'n' ? KNIGHT : KING) {
        const t = step(sq, df, dr);
        if (t >= 0 && colourOf(board[t]) !== turn) add(sq, t);
      }
      if (k === 'k') castles(s, sq, add);
    } else {
      for (const [df, dr] of SLIDES[k]) {
        let t = step(sq, df, dr);
        while (t >= 0) {
          if (board[t]) { if (colourOf(board[t]) !== turn) add(sq, t); break; }
          add(sq, t);
          t = step(t, df, dr);
        }
      }
    }
  }
  return out;
}

function castles(s, sq, add) {
  const { board, turn } = s;
  const home = turn === 'w' ? 4 : 60;
  if (sq !== home) return;
  const them = other(turn);
  const [kSide, qSide] = turn === 'w' ? ['K', 'Q'] : ['k', 'q'];
  const rook = turn === 'w' ? 'R' : 'r';
  if (attacked(board, home, them)) return;
  if (s.castle[kSide] && board[home + 3] === rook && !board[home + 1] && !board[home + 2]
      && !attacked(board, home + 1, them) && !attacked(board, home + 2, them)) add(home, home + 2, { flag: 'castleK' });
  if (s.castle[qSide] && board[home - 4] === rook && !board[home - 1] && !board[home - 2] && !board[home - 3]
      && !attacked(board, home - 1, them) && !attacked(board, home - 2, them)) add(home, home - 2, { flag: 'castleQ' });
}

// Returns a new position; the old one is never changed.
export function makeMove(s, m) {
  const board = s.board.slice();
  const castle = { ...s.castle };
  const p = board[m.from];
  board[m.to] = m.promo || p;
  board[m.from] = null;
  if (m.flag === 'ep') board[m.to + (s.turn === 'w' ? -8 : 8)] = null;
  if (m.flag === 'castleK') { board[m.to - 1] = board[m.to + 1]; board[m.to + 1] = null; }
  if (m.flag === 'castleQ') { board[m.to + 1] = board[m.to - 2]; board[m.to - 2] = null; }
  if (p === 'K') castle.K = castle.Q = false;
  if (p === 'k') castle.k = castle.q = false;
  for (const [sq, key] of [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']]) if (m.from === sq || m.to === sq) castle[key] = false;
  return {
    board,
    turn: other(s.turn),
    castle,
    ep: m.flag === 'double' ? (m.from + m.to) / 2 : -1,
    half: typeOf(p) === 'p' || m.captured ? 0 : s.half + 1,
    full: s.full + (s.turn === 'b' ? 1 : 0),
  };
}

export function legalMoves(s, from = null) {
  return pseudoMoves(s, from).filter((m) => !inCheck(makeMove(s, m), s.turn));
}

// Nobody can ever give checkmate: the two kings alone, or with one bishop or one knight between them.
export function deadDraw(board) {
  const left = board.filter(Boolean);
  return left.length <= 3 && left.filter((p) => typeOf(p) === 'k').length === 2 && left.every((p) => 'kbn'.includes(typeOf(p)));
}

// 'play' | 'checkmate' | 'stalemate' | 'draw-fifty' | 'draw-material'. A side with no king and no moves is 'stuck'.
export function status(s) {
  const moves = legalMoves(s);
  if (!moves.length) {
    if (kingSq(s.board, s.turn) < 0) return 'stuck';
    return inCheck(s) ? 'checkmate' : 'stalemate';
  }
  if (s.half >= 100) return 'draw-fifty';
  if (deadDraw(s.board)) return 'draw-material';
  return 'play';
}

export function perft(s, depth) {
  if (depth === 0) return 1;
  const moves = legalMoves(s);
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) n += perft(makeMove(s, m), depth - 1);
  return n;
}

// Plain-text move name for logs and tests (e2e4, e7e8q).
export const moveName = (m) => nameOf(m.from) + nameOf(m.to) + (m.promo ? m.promo.toLowerCase() : '');
