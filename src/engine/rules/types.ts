export type Color = 'w' | 'b';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type PromotionPieceType = 'q' | 'r' | 'b' | 'n';

export interface Piece {
  color: Color;
  type: PieceType;
}

export type Board = (Piece | null)[][];

export interface Square {
  row: number;
  col: number;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface LegalMove {
  from: Square;
  to: Square;
  isPromotion: boolean;
  isCastling?: 'k' | 'q';
  isEnPassant?: boolean;
  captured?: Piece;
}

export type TimeControlId = '10+2' | '5+2' | '3+2' | 'unlimited';

export interface TimeControlConfig {
  id: TimeControlId;
  label: string;
  initialMs: number | null;
  incrementMs: number;
}

export type DrawReason =
  | 'stalemate'
  | 'insufficient_material'
  | 'fifty_move'
  | 'threefold_repetition'
  | 'timeout_insufficient_material';

export type GameResult =
  | { status: 'playing' }
  | { status: 'checkmate'; winner: Color }
  | { status: 'timeout'; winner: Color }
  | { status: 'draw'; reason: DrawReason };

export interface PendingPromotion {
  move: LegalMove;
  color: Color;
  phase: 'delay' | 'selecting';
  remainingSelectSec: number;
}

export interface GameState {
  board: Board;
  turn: Color;
  castling: CastlingRights;
  enPassantTarget: Square | null;
  halfmoveClock: number;
  fullmoveNumber: number;
  lastMove: { from: Square; to: Square } | null;
  inCheck: Color | null;
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  positionCounts: Record<string, number>;
  result: GameResult;
}
