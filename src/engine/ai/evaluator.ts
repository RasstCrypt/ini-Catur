import { opponentOf } from '../rules';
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

const PAWN_COLS_W = new Uint8Array(8);
const PAWN_COLS_B = new Uint8Array(8);
// Pre-allocated scratch buffers for synchronous WNI deferred heuristics (zero per-call heap allocation)
const WNI_PIECE_ROWS = new Uint8Array(64);
const WNI_PIECE_COLS = new Uint8Array(64);
// 0 = pawn (14), 1 = queen (26), 2 = rook/bishop (20/10), 3 = knight (20)
const WNI_PIECE_KIND = new Uint8Array(64);
const WNI_ROOK_COLS = new Uint8Array(64);

/**
 * Evaluates board strictly from `perspective` color in centipawns.
 * WNI mode adds king-attack pressure, open-file rooks, wing storms, and anti-passive penalties.
 */
export function evaluateBoard(
  board: Board,
  perspective: Color,
  level: BotLevel
): number {
  const enemy = opponentOf(perspective);
  const isEasy = level === 'easy';
  const isWni = level === 'wni';

  let nonKingMaterial = 0;
  let wBishops = 0;
  let bBishops = 0;
  let wKingRow = -1;
  let wKingCol = -1;
  let bKingRow = -1;
  let bKingCol = -1;
  let sleepingMinors = 0;
  let wniCount = 0;
  let wniRookCount = 0;
  let score = 0;

  if (isWni) {
    PAWN_COLS_W.fill(0);
    PAWN_COLS_B.fill(0);
  }

  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const piece = row[c];
      if (!piece) continue;

      const { type, color } = piece;
      const sign = color === perspective ? 1 : -1;

      if (type === 'k') {
        if (color === 'w') {
          if (wKingRow === -1) {
            wKingRow = r;
            wKingCol = c;
          }
        } else if (bKingRow === -1) {
          bKingRow = r;
          bKingCol = c;
        }
        score += sign * PIECE_CP.k;
        continue;
      }

      const baseVal = PIECE_CP[type];
      nonKingMaterial += baseVal;

      if (type === 'b') {
        if (color === 'w') wBishops++;
        else bBishops++;
      } else if (isWni && type === 'p') {
        if (color === 'w') PAWN_COLS_W[c]++;
        else PAWN_COLS_B[c]++;
      }

      let val = baseVal;

      if (!isEasy) {
        val += getPstBonus(type, r, c, color, false);
      } else if (type === 'p') {
        const advance = color === 'w' ? 7 - r : r;
        val += advance * 12;
      }

      // WNI aggressive & tactical pressure heuristics (non-king-zone / non-pawn-column parts)
      if (isWni && color === perspective) {
        const advance = color === 'w' ? 7 - r : r;
        const backRank = color === 'w' ? 7 : 0;

        if (advance >= 4) {
          val += 14;
        }

        WNI_PIECE_ROWS[wniCount] = r;
        WNI_PIECE_COLS[wniCount] = c;
        WNI_PIECE_KIND[wniCount] =
          type === 'q' ? 1 : type === 'p' ? 0 : type === 'n' ? 3 : 2;
        wniCount++;

        if (type === 'r') {
          WNI_ROOK_COLS[wniRookCount++] = c;
        } else if (r === backRank && (type === 'n' || type === 'b')) {
          sleepingMinors++;
        }
      }

      score += sign * val;
    }
  }

  const isEndgame = nonKingMaterial <= 2600;

  if (!isEasy) {
    if (wKingRow !== -1) {
      const kPst = isEndgame
        ? KING_END_PST[wKingRow][wKingCol]
        : KING_MID_PST[wKingRow][wKingCol];
      score += perspective === 'w' ? kPst : -kPst;
    }
    if (bKingRow !== -1) {
      const kPst = isEndgame
        ? KING_END_PST[7 - bKingRow][bKingCol]
        : KING_MID_PST[7 - bKingRow][bKingCol];
      score += perspective === 'b' ? kPst : -kPst;
    }
  }

  if (isWni) {
    const enemyKingRow = enemy === 'w' ? wKingRow : bKingRow;
    const enemyKingCol = enemy === 'w' ? wKingCol : bKingCol;

    if (enemyKingRow !== -1) {
      for (let i = 0; i < wniCount; i++) {
        const dist =
          Math.abs(WNI_PIECE_ROWS[i] - enemyKingRow) +
          Math.abs(WNI_PIECE_COLS[i] - enemyKingCol);
        const kind = WNI_PIECE_KIND[i];
        if (dist <= 3) {
          score += kind === 1 ? 26 : kind === 0 ? 14 : 20;
        } else if (dist <= 4 && kind === 2) {
          score += 10;
        }
      }
    }

    const ownPawns = perspective === 'w' ? PAWN_COLS_W : PAWN_COLS_B;
    const oppPawns = perspective === 'w' ? PAWN_COLS_B : PAWN_COLS_W;
    for (let i = 0; i < wniRookCount; i++) {
      const col = WNI_ROOK_COLS[i];
      const own = ownPawns[col];
      const opp = oppPawns[col];
      if (own === 0 && opp === 0) score += 24;
      else if (own === 0) score += 14;
    }

    if (!isEndgame && sleepingMinors > 0) {
      score -= sleepingMinors * 14;
    }
  }

  // Bishop pair bonus for Hard & WNI
  if (level === 'hard' || isWni) {
    if ((perspective === 'w' ? wBishops : bBishops) >= 2) score += 34;
    if ((enemy === 'w' ? wBishops : bBishops) >= 2) score -= 34;
  }

  return score;
}
