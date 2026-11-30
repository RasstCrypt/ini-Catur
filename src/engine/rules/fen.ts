import { FILES, PIECE_VALUES, RANKS } from './constants';
import { detectAutomaticDraw, getPositionKey } from './draw';
import { getAllLegalMoves, isKingInCheck } from './moves';
import type {
  Board,
  CastlingRights,
  Color,
  GameResult,
  GameState,
  PieceType,
  Square,
} from './types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const STARTING_COUNTS: Record<Exclude<PieceType, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const CAPTURE_ORDER: Exclude<PieceType, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];

function squareToAlgebraic(sq: Square): string {
  return `${FILES[sq.col]}${RANKS[sq.row]}`;
}

function algebraicToSquare(alg: string): Square | null {
  if (alg.length !== 2) return null;
  const col = FILES.indexOf(alg[0] as (typeof FILES)[number]);
  const row = RANKS.indexOf(alg[1] as (typeof RANKS)[number]);
  if (col === -1 || row === -1) return null;
  return { row, col };
}

export function gameStateToFen(state: GameState): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r += 1) {
    let rowStr = '';
    let empty = 0;
    for (let c = 0; c < 8; c += 1) {
      const piece = state.board[r][c];
      if (!piece) {
        empty += 1;
      } else {
        if (empty > 0) {
          rowStr += String(empty);
          empty = 0;
        }
        rowStr += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
      }
    }
    if (empty > 0) rowStr += String(empty);
    rows.push(rowStr);
  }

  const castlingStr =
    (state.castling.wK ? 'K' : '') +
      (state.castling.wQ ? 'Q' : '') +
      (state.castling.bK ? 'k' : '') +
      (state.castling.bQ ? 'q' : '') || '-';

  const epStr = state.enPassantTarget ? squareToAlgebraic(state.enPassantTarget) : '-';

  return `${rows.join('/')} ${state.turn} ${castlingStr} ${epStr} ${state.halfmoveClock} ${state.fullmoveNumber}`;
}

function computeCapturedPiecesFromBoard(board: Board): {
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
} {
  const presentWhite: Record<Exclude<PieceType, 'k'>, number> = {
    q: 0,
    r: 0,
    b: 0,
    n: 0,
    p: 0,
  };
  const presentBlack: Record<Exclude<PieceType, 'k'>, number> = {
    q: 0,
    r: 0,
    b: 0,
    n: 0,
    p: 0,
  };

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = board[r][c];
      if (!piece || piece.type === 'k') continue;
      if (piece.color === 'w') {
        presentWhite[piece.type] += 1;
      } else {
        presentBlack[piece.type] += 1;
      }
    }
  }

  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];

  for (const type of CAPTURE_ORDER) {
    const missingBlack = Math.max(0, STARTING_COUNTS[type] - presentBlack[type]);
    for (let i = 0; i < missingBlack; i += 1) {
      capturedByWhite.push(type);
    }
    const missingWhite = Math.max(0, STARTING_COUNTS[type] - presentWhite[type]);
    for (let i = 0; i < missingWhite; i += 1) {
      capturedByBlack.push(type);
    }
  }

  capturedByWhite.sort((a, b) => PIECE_VALUES[b] - PIECE_VALUES[a]);
  capturedByBlack.sort((a, b) => PIECE_VALUES[b] - PIECE_VALUES[a]);

  return { capturedByWhite, capturedByBlack };
}

export function fenToGameState(
  fen: string,
  lastMove: { from: Square; to: Square } | null = null,
  prevPositionCounts: Record<string, number> = {}
): GameState {
  const parts = fen.trim().split(/\s+/);
  const boardPart = parts[0] ?? START_FEN.split(' ')[0];
  const turnPart: Color = parts[1] === 'b' ? 'b' : 'w';
  const castlingPart = parts[2] ?? '-';
  const epPart = parts[3] ?? '-';
  const halfmoveClock = Math.max(0, Number.parseInt(parts[4] ?? '0', 10) || 0);
  const fullmoveNumber = Math.max(1, Number.parseInt(parts[5] ?? '1', 10) || 1);

  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const rankRows = boardPart.split('/');

  for (let r = 0; r < 8 && r < rankRows.length; r += 1) {
    let col = 0;
    for (const ch of rankRows[r]) {
      if (col >= 8) break;
      if (ch >= '1' && ch <= '8') {
        col += Number(ch);
      } else {
        const lower = ch.toLowerCase();
        if (
          lower === 'p' ||
          lower === 'n' ||
          lower === 'b' ||
          lower === 'r' ||
          lower === 'q' ||
          lower === 'k'
        ) {
          board[r][col] = {
            color: ch === ch.toUpperCase() ? 'w' : 'b',
            type: lower,
          };
          col += 1;
        }
      }
    }
  }

  const castling: CastlingRights = {
    wK: castlingPart.includes('K'),
    wQ: castlingPart.includes('Q'),
    bK: castlingPart.includes('k'),
    bQ: castlingPart.includes('q'),
  };

  const enPassantTarget = epPart !== '-' ? algebraicToSquare(epPart) : null;
  const posKey = getPositionKey(board, turnPart, castling, enPassantTarget);
  const repetitionCount = (prevPositionCounts[posKey] ?? 0) + 1;
  const positionCounts: Record<string, number> = {
    ...prevPositionCounts,
    [posKey]: repetitionCount,
  };

  const inCheckBool = isKingInCheck(board, turnPart);
  const legalMoves = getAllLegalMoves(board, turnPart, castling, enPassantTarget);
  const hasLegalMoves = legalMoves.length > 0;

  let result: GameResult = { status: 'playing' };
  if (!hasLegalMoves && inCheckBool) {
    result = {
      status: 'checkmate',
      winner: turnPart === 'w' ? 'b' : 'w',
    };
  } else {
    const drawReason = detectAutomaticDraw(
      board,
      hasLegalMoves,
      inCheckBool,
      halfmoveClock,
      repetitionCount
    );
    if (drawReason) {
      result = { status: 'draw', reason: drawReason };
    }
  }

  const { capturedByWhite, capturedByBlack } = computeCapturedPiecesFromBoard(board);

  return {
    board,
    turn: turnPart,
    castling,
    enPassantTarget,
    halfmoveClock,
    fullmoveNumber,
    lastMove,
    inCheck: inCheckBool ? turnPart : null,
    capturedByWhite,
    capturedByBlack,
    positionCounts,
    result,
  };
}
