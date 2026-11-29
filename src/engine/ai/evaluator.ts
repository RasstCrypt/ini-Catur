import { findKing, opponentOf } from '../rules';
import type { Board, Color, PieceType } from '../rules';
import type { BotLevel } from './types';

const PIECE_CP: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 27, 27, 10,  5,  5],
  [0,  0,  0, 24, 24,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-22,-22, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0],
];

const KNIGHT_PST = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 12, 16, 16, 12,  0,-30],
  [-30,  5, 16, 22, 22, 16,  5,-30],
  [-30,  0, 16, 22, 22, 16,  0,-30],
  [-30,  5, 12, 16, 16, 12,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50],
];

const BISHOP_PST = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  8, 12, 12,  8,  0,-10],
  [-10,  5,  8, 12, 12,  8,  5,-10],
  [-10,  0, 12, 12, 12, 12,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20],
];

const ROOK_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [6, 12, 12, 12, 12, 12, 12,  6],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [-5, 0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  6,  6,  0,  0,  0],
];

const QUEEN_PST = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,   0,  5,  5,  5,  5,  0, -5],
  [0,    0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20],
];

const KING_MID_PST = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20,  20,  0,  0,  0,  0, 20, 20],
  [20,  30, 10,  0,  0, 10, 30, 20],
];

const KING_END_PST = [
  [-50,-40,-30,-20,-20,-30,-40,-50],
  [-30,-20,-10,  0,  0,-10,-20,-30],
  [-30,-10, 20, 30, 30, 20,-10,-30],
  [-30,-10, 30, 40, 40, 30,-10,-30],
  [-30,-10, 30, 40, 40, 30,-10,-30],
  [-30,-10, 20, 30, 30, 20,-10,-30],
  [-30,-30,  0,  0,  0,  0,-30,-30],
  [-50,-30,-30,-30,-30,-30,-30,-50],
];

function getPstBonus(type: PieceType, row: number, col: number, color: Color, isEndgame: boolean): number {
  const r = color === 'w' ? row : 7 - row;
  switch (type) {
    case 'p': return PAWN_PST[r][col];
    case 'n': return KNIGHT_PST[r][col];
    case 'b': return BISHOP_PST[r][col];
    case 'r': return ROOK_PST[r][col];
    case 'q': return QUEEN_PST[r][col];
    case 'k': return isEndgame ? KING_END_PST[r][col] : KING_MID_PST[r][col];
  }
}

export function getPieceValue(type: PieceType): number {
  return PIECE_CP[type];
}

/**
 * Evaluates board strictly from `perspective` color in centipawns.
 * WNI mode adds king-attack pressure, open-file rooks, wing storms, and anti-passive penalties.
 */
export function evaluateBoard(
  board: Board,
  perspective: Color,
  level: BotLevel
): number {
  let nonKingMaterial = 0;
  let wBishops = 0;
  let bBishops = 0;
  const pawnColsW = [0, 0, 0, 0, 0, 0, 0, 0];
  const pawnColsB = [0, 0, 0, 0, 0, 0, 0, 0];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.type === 'k') continue;
      nonKingMaterial += PIECE_CP[piece.type];
      if (piece.type === 'b') {
        if (piece.color === 'w') wBishops++;
        else bBishops++;
      } else if (piece.type === 'p') {
        if (piece.color === 'w') pawnColsW[c]++;
        else pawnColsB[c]++;
      }
    }
  }

  const isEndgame = nonKingMaterial <= 2600;
  const enemy = opponentOf(perspective);
  const enemyKing = level === 'wni' ? findKing(board, enemy) : null;
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const sign = piece.color === perspective ? 1 : -1;
      let val = PIECE_CP[piece.type];

      if (level !== 'easy') {
        val += getPstBonus(piece.type, r, c, piece.color, isEndgame);
      } else if (piece.type === 'p') {
        const advance = piece.color === 'w' ? 7 - r : r;
        val += advance * 12;
      }

      // WNI aggressive & tactical pressure heuristics
      if (level === 'wni' && piece.color === perspective) {
        const advance = piece.color === 'w' ? 7 - r : r;
        const backRank = piece.color === 'w' ? 7 : 0;

        if (piece.type !== 'k') {
          // Reward pieces pressing into enemy territory
          if (advance >= 4) {
            val += 14;
          }
          // Reward pressure near enemy king's zone
          if (enemyKing) {
            const dist = Math.abs(r - enemyKing.row) + Math.abs(c - enemyKing.col);
            if (dist <= 3) {
              val += piece.type === 'q' ? 26 : piece.type === 'p' ? 14 : 20;
            } else if (dist <= 4 && (piece.type === 'r' || piece.type === 'b')) {
              val += 10;
            }
          }
        }

        // Open / half-open file bonus for Rooks
        if (piece.type === 'r') {
          const ownPawns = piece.color === 'w' ? pawnColsW[c] : pawnColsB[c];
          const oppPawns = piece.color === 'w' ? pawnColsB[c] : pawnColsW[c];
          if (ownPawns === 0 && oppPawns === 0) val += 24;
          else if (ownPawns === 0) val += 14;
        }

        // Anti-passive penalty in middlegame for minor pieces left sleeping on back rank
        if (!isEndgame && r === backRank && (piece.type === 'n' || piece.type === 'b')) {
          val -= 14;
        }
      }

      score += sign * val;
    }
  }

  // Bishop pair bonus for Hard & WNI
  if (level === 'hard' || level === 'wni') {
    if ((perspective === 'w' ? wBishops : bBishops) >= 2) score += 34;
    if ((enemy === 'w' ? wBishops : bBishops) >= 2) score -= 34;
  }

  return score;
}
