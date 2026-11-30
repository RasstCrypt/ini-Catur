import { createInitialBoard, PIECE_VALUES } from './constants';
import {
  detectAutomaticDraw,
  getPositionKey,
  hasSufficientMaterialForCheckmate,
} from './draw';
import {
  getAllLegalMoves,
  getLegalMovesForSquare,
  isKingInCheck,
  opponentOf,
  simulateMoveOnBoard,
  updateCastlingRights,
} from './moves';
import type {
  Color,
  GameResult,
  GameState,
  LegalMove,
  PieceType,
  PromotionPieceType,
} from './types';

export * from './types';
export * from './constants';
export * from './moves';
export * from './draw';
export * from './fen';

export function createInitialGameState(): GameState {
  const board = createInitialBoard();
  const castling = { wK: true, wQ: true, bK: true, bQ: true };
  const initialKey = getPositionKey(board, 'w', castling, null);

  return {
    board,
    turn: 'w',
    castling,
    enPassantTarget: null,
    halfmoveClock: 0,
    fullmoveNumber: 1,
    lastMove: null,
    inCheck: null,
    capturedByWhite: [],
    capturedByBlack: [],
    positionCounts: { [initialKey]: 1 },
    result: { status: 'playing' },
  };
}

function sortCaptured(pieces: PieceType[]): PieceType[] {
  return [...pieces].sort((a, b) => PIECE_VALUES[b] - PIECE_VALUES[a]);
}

export function applyMoveToState(
  state: GameState,
  move: LegalMove,
  promotionChoice: PromotionPieceType = 'q'
): GameState {
  if (state.result.status !== 'playing') return state;

  const movingPiece = state.board[move.from.row][move.from.col];
  if (!movingPiece || movingPiece.color !== state.turn) return state;

  const nextBoard = simulateMoveOnBoard(state.board, move, promotionChoice);
  const nextTurn: Color = opponentOf(state.turn);
  const nextCastling = updateCastlingRights(state.castling, move.from, move.to, movingPiece);

  let nextEnPassant = null;
  if (movingPiece.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    nextEnPassant = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  }

  const isResetMove = movingPiece.type === 'p' || Boolean(move.captured);
  const nextHalfmove = isResetMove ? 0 : state.halfmoveClock + 1;
  const nextFullmove = state.turn === 'b' ? state.fullmoveNumber + 1 : state.fullmoveNumber;

  const capturedByWhite = move.captured && state.turn === 'w'
    ? sortCaptured([...state.capturedByWhite, move.captured.type])
    : state.capturedByWhite;
  const capturedByBlack = move.captured && state.turn === 'b'
    ? sortCaptured([...state.capturedByBlack, move.captured.type])
    : state.capturedByBlack;

  const posKey = getPositionKey(nextBoard, nextTurn, nextCastling, nextEnPassant);
  const nextCount = (state.positionCounts[posKey] ?? 0) + 1;
  const nextPositionCounts = {
    ...state.positionCounts,
    [posKey]: nextCount,
  };

  const nextInCheck = isKingInCheck(nextBoard, nextTurn);
  const legalMoves = getAllLegalMoves(nextBoard, nextTurn, nextCastling, nextEnPassant);
  const hasLegalMoves = legalMoves.length > 0;

  let result: GameResult = state.result;
  if (!hasLegalMoves && nextInCheck) {
    result = { status: 'checkmate', winner: state.turn };
  } else {
    const drawReason = detectAutomaticDraw(
      nextBoard,
      hasLegalMoves,
      nextInCheck,
      nextHalfmove,
      nextCount
    );
    if (drawReason) {
      result = { status: 'draw', reason: drawReason };
    }
  }

  return {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassantTarget: nextEnPassant,
    halfmoveClock: nextHalfmove,
    fullmoveNumber: nextFullmove,
    lastMove: { from: move.from, to: move.to },
    inCheck: nextInCheck ? nextTurn : null,
    capturedByWhite,
    capturedByBlack,
    positionCounts: nextPositionCounts,
    result,
  };
}

export function resolveTimeoutResult(state: GameState, timedOutSide: Color): GameState {
  if (state.result.status !== 'playing') return state;
  const winner = opponentOf(timedOutSide);
  const opponentHasMaterial = hasSufficientMaterialForCheckmate(state.board, winner);

  return {
    ...state,
    result: opponentHasMaterial
      ? { status: 'timeout', winner }
      : { status: 'draw', reason: 'timeout_insufficient_material' },
  };
}

export function getLegalMovesFrom(state: GameState, row: number, col: number): LegalMove[] {
  if (state.result.status !== 'playing') return [];
  return getLegalMovesForSquare(
    state.board,
    { row, col },
    state.turn,
    state.castling,
    state.enPassantTarget
  );
}
