import { getAllLegalMoves } from './moves';
import type { Board, CastlingRights, Color, DrawReason, Square } from './types';

interface PieceInventory {
  pawns: number;
  knights: number;
  bishops: { row: number; col: number }[];
  rooks: number;
  queens: number;
}

function getInventory(board: Board, color: Color): PieceInventory {
  const inv: PieceInventory = {
    pawns: 0,
    knights: 0,
    bishops: [],
    rooks: 0,
    queens: 0,
  };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color) continue;
      if (piece.type === 'p') inv.pawns++;
      else if (piece.type === 'n') inv.knights++;
      else if (piece.type === 'b') inv.bishops.push({ row: r, col: c });
      else if (piece.type === 'r') inv.rooks++;
      else if (piece.type === 'q') inv.queens++;
    }
  }
  return inv;
}

export function isInsufficientMaterial(board: Board): boolean {
  const w = getInventory(board, 'w');
  const b = getInventory(board, 'b');

  // Any pawns, rooks, or queens mean sufficient material
  if (
    w.pawns > 0 || b.pawns > 0 ||
    w.rooks > 0 || b.rooks > 0 ||
    w.queens > 0 || b.queens > 0
  ) {
    return false;
  }

  const wMinors = w.knights + w.bishops.length;
  const bMinors = b.knights + b.bishops.length;

  // King vs King
  if (wMinors === 0 && bMinors === 0) return true;

  // King + minor vs King
  if ((wMinors === 1 && bMinors === 0) || (wMinors === 0 && bMinors === 1)) {
    return true;
  }

  // King + Bishop vs King + Bishop with bishops on same square color
  if (
    w.knights === 0 &&
    b.knights === 0 &&
    w.bishops.length === 1 &&
    b.bishops.length === 1
  ) {
    const wColor = (w.bishops[0].row + w.bishops[0].col) % 2;
    const bColor = (b.bishops[0].row + b.bishops[0].col) % 2;
    if (wColor === bColor) return true;
  }

  return false;
}

/**
 * Checks whether `color` has enough material to possibly deliver checkmate
 * when the opponent runs out of time.
 */
export function hasSufficientMaterialForCheckmate(board: Board, color: Color): boolean {
  const inv = getInventory(board, color);
  if (inv.pawns > 0 || inv.rooks > 0 || inv.queens > 0) return true;
  if (inv.bishops.length >= 2) return true;
  if (inv.bishops.length >= 1 && inv.knights >= 1) return true;
  if (inv.knights >= 2) return true;
  return false;
}

/**
 * Builds a canonical position key for Threefold Repetition detection.
 * Includes board pieces, active turn, castling rights, and whether an actual
 * legal en passant capture exists on the board.
 */
export function getPositionKey(
  board: Board,
  turn: Color,
  castling: CastlingRights,
  enPassantTarget: Square | null
): string {
  let boardStr = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) {
        empty++;
      } else {
        if (empty > 0) {
          boardStr += String(empty);
          empty = 0;
        }
        const ch = piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
        boardStr += ch;
      }
    }
    if (empty > 0) boardStr += String(empty);
    if (r < 7) boardStr += '/';
  }

  const castlingStr =
    (castling.wK ? 'K' : '') +
    (castling.wQ ? 'Q' : '') +
    (castling.bK ? 'k' : '') +
    (castling.bQ ? 'q' : '') || '-';

  let epStr = '-';
  if (enPassantTarget) {
    const legalMoves = getAllLegalMoves(board, turn, castling, enPassantTarget);
    const hasLegalEp = legalMoves.some((m) => m.isEnPassant);
    if (hasLegalEp) {
      epStr = `${enPassantTarget.row},${enPassantTarget.col}`;
    }
  }

  return `${boardStr} ${turn} ${castlingStr} ${epStr}`;
}

export function detectAutomaticDraw(
  board: Board,
  hasLegalMoves: boolean,
  inCheck: boolean,
  halfmoveClock: number,
  repetitionCount: number
): DrawReason | null {
  if (!hasLegalMoves && !inCheck) {
    return 'stalemate';
  }
  if (isInsufficientMaterial(board)) {
    return 'insufficient_material';
  }
  if (halfmoveClock >= 100) {
    return 'fifty_move';
  }
  if (repetitionCount >= 3) {
    return 'threefold_repetition';
  }
  return null;
}
