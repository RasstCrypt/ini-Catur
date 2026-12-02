import {
  getAllLegalMoves,
  isKingInCheck,
  opponentOf,
  simulateMoveOnBoard,
  updateCastlingRights,
} from '../rules';
import type {
  Board,
  CastlingRights,
  Color,
  GameState,
  LegalMove,
  Piece,
  PromotionPieceType,
  Square,
} from '../rules';
import { evaluateBoard, getPieceValue } from './evaluator';
import type { AiMoveChoice, AiSearchOptions } from './types';
import { moveToUci, pickWniBookCandidates } from './wniBook';

const INF = 1_000_000;
const MATE_SCORE = 900_000;
const PROMO_QUEEN_W: Piece = { color: 'w', type: 'q' };
const PROMO_QUEEN_B: Piece = { color: 'b', type: 'q' };

class SearchTimeoutError extends Error {}

function doesMoveGiveCheck(
  board: Board,
  move: LegalMove,
  enemyColor: Color
): boolean {
  const fromRow = move.from.row;
  const fromCol = move.from.col;
  const piece = board[fromRow][fromCol];
  if (!piece) return isKingInCheck(board, enemyColor);

  const toRow = move.to.row;
  const toCol = move.to.col;
  const prevTarget = board[toRow][toCol];

  let epCaptured: Piece | null = null;
  let castledRook: Piece | null = null;
  let prevRookTarget: Piece | null = null;
  let rookFromCol = -1;
  let rookToCol = -1;

  board[fromRow][fromCol] = null;

  if (move.isEnPassant) {
    epCaptured = board[fromRow][toCol];
    board[fromRow][toCol] = null;
  }

  if (move.isCastling) {
    if (move.isCastling === 'k') {
      rookFromCol = 7;
      rookToCol = 5;
    } else {
      rookFromCol = 0;
      rookToCol = 3;
    }
    castledRook = board[fromRow][rookFromCol];
    prevRookTarget = board[fromRow][rookToCol];
    board[fromRow][rookFromCol] = null;
    board[fromRow][rookToCol] = castledRook;
  }

  board[toRow][toCol] = move.isPromotion
    ? piece.color === 'w'
      ? PROMO_QUEEN_W
      : PROMO_QUEEN_B
    : piece;

  try {
    return isKingInCheck(board, enemyColor);
  } finally {
    board[fromRow][fromCol] = piece;
    board[toRow][toCol] = prevTarget;
    if (move.isEnPassant) {
      board[fromRow][toCol] = epCaptured;
    }
    if (move.isCastling) {
      board[fromRow][rookFromCol] = castledRook;
      board[fromRow][rookToCol] = prevRookTarget;
    }
  }
}

function getPromotionChoice(level: AiSearchOptions['level']): PromotionPieceType {
  if (level === 'easy' && Math.random() < 0.25) {
    const alt: PromotionPieceType[] = ['r', 'b', 'n'];
    return alt[Math.floor(Math.random() * alt.length)];
  }
  return 'q';
}

function orderMoves(moves: LegalMove[], preferredUci?: string): LegalMove[] {
  return [...moves].sort((a, b) => {
    if (preferredUci) {
      const au = moveToUci(a);
      const bu = moveToUci(b);
      if (au === preferredUci) return -1;
      if (bu === preferredUci) return 1;
    }

    let scoreA = 0;
    let scoreB = 0;

    if (a.captured) scoreA += 1000 + getPieceValue(a.captured.type);
    if (b.captured) scoreB += 1000 + getPieceValue(b.captured.type);
    if (a.isPromotion) scoreA += 900;
    if (b.isPromotion) scoreB += 900;
    if (a.isCastling) scoreA += 80;
    if (b.isCastling) scoreB += 80;

    return scoreB - scoreA;
  });
}

function nextEpTarget(board: Board, move: LegalMove): Square | null {
  const piece = board[move.from.row][move.from.col];
  if (piece && piece.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    return {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  }
  return null;
}

interface SearchContext {
  rootColor: Color;
  level: AiSearchOptions['level'];
  deadline: number;
  nodes: number;
}

function quiescence(
  board: Board,
  turn: Color,
  castling: CastlingRights,
  enPassantTarget: Square | null,
  alpha: number,
  beta: number,
  qDepth: number,
  ctx: SearchContext,
  precomputedMoves?: LegalMove[]
): number {
  ctx.nodes++;
  if ((ctx.nodes & 255) === 0 && performance.now() >= ctx.deadline) {
    throw new SearchTimeoutError();
  }

  const isMax = turn === ctx.rootColor;
  const standPat = evaluateBoard(board, ctx.rootColor, ctx.level);

  if (qDepth <= 0) return standPat;

  if (isMax) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const allMoves =
    precomputedMoves ?? getAllLegalMoves(board, turn, castling, enPassantTarget);
  const nextTurn = opponentOf(turn);

  // Include captures, promotions, and (for WNI at qDepth >= 2) direct checking moves
  const checkWniChecks = ctx.level === 'wni' && qDepth >= 2;
  const tacticalCandidates: LegalMove[] = [];
  for (let i = 0; i < allMoves.length; i++) {
    const m = allMoves[i];
    if (m.captured || m.isPromotion || (checkWniChecks && doesMoveGiveCheck(board, m, nextTurn))) {
      tacticalCandidates.push(m);
    }
  }

  if (tacticalCandidates.length === 0) return standPat;
  const tacticalMoves = orderMoves(tacticalCandidates);

  if (isMax) {
    let best = standPat;
    for (const move of tacticalMoves) {
      const piece = board[move.from.row][move.from.col]!;
      const nextBoard = simulateMoveOnBoard(board, move, 'q');
      const nextCastling = updateCastlingRights(castling, move.from, move.to, piece);
      const nextEp = nextEpTarget(board, move);

      const score = quiescence(
        nextBoard,
        nextTurn,
        nextCastling,
        nextEp,
        alpha,
        beta,
        qDepth - 1,
        ctx
      );
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = standPat;
    for (const move of tacticalMoves) {
      const piece = board[move.from.row][move.from.col]!;
      const nextBoard = simulateMoveOnBoard(board, move, 'q');
      const nextCastling = updateCastlingRights(castling, move.from, move.to, piece);
      const nextEp = nextEpTarget(board, move);

      const score = quiescence(
        nextBoard,
        nextTurn,
        nextCastling,
        nextEp,
        alpha,
        beta,
        qDepth - 1,
        ctx
      );
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

function alphaBeta(
  board: Board,
  turn: Color,
  castling: CastlingRights,
  enPassantTarget: Square | null,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
  quiescenceDepth: number,
  ctx: SearchContext
): number {
  ctx.nodes++;
  if ((ctx.nodes & 255) === 0 && performance.now() >= ctx.deadline) {
    throw new SearchTimeoutError();
  }

  const legalMoves = getAllLegalMoves(board, turn, castling, enPassantTarget);
  if (legalMoves.length === 0) {
    if (isKingInCheck(board, turn)) {
      return turn === ctx.rootColor ? -MATE_SCORE + ply : MATE_SCORE - ply;
    }
    return 0;
  }

  if (depth <= 0) {
    if (quiescenceDepth > 0) {
      return quiescence(
        board,
        turn,
        castling,
        enPassantTarget,
        alpha,
        beta,
        quiescenceDepth,
        ctx,
        legalMoves
      );
    }
    return evaluateBoard(board, ctx.rootColor, ctx.level);
  }

  const ordered = orderMoves(legalMoves);
  const nextTurn = opponentOf(turn);
  const isMax = turn === ctx.rootColor;

  if (isMax) {
    let best = -INF;
    for (const move of ordered) {
      const piece = board[move.from.row][move.from.col]!;
      const nextBoard = simulateMoveOnBoard(board, move, 'q');
      const nextCastling = updateCastlingRights(castling, move.from, move.to, piece);
      const nextEp = nextEpTarget(board, move);

      const score = alphaBeta(
        nextBoard,
        nextTurn,
        nextCastling,
        nextEp,
        depth - 1,
        ply + 1,
        alpha,
        beta,
        quiescenceDepth,
        ctx
      );
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = INF;
    for (const move of ordered) {
      const piece = board[move.from.row][move.from.col]!;
      const nextBoard = simulateMoveOnBoard(board, move, 'q');
      const nextCastling = updateCastlingRights(castling, move.from, move.to, piece);
      const nextEp = nextEpTarget(board, move);

      const score = alphaBeta(
        nextBoard,
        nextTurn,
        nextCastling,
        nextEp,
        depth - 1,
        ply + 1,
        alpha,
        beta,
        quiescenceDepth,
        ctx
      );
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

interface ScoredMove {
  move: LegalMove;
  score: number;
}

function getWniTempoBonus(board: Board, move: LegalMove, rootColor: Color): number {
  const enemy = opponentOf(rootColor);
  let bonus = 0;

  if (doesMoveGiveCheck(board, move, enemy)) bonus += 16;
  if (move.captured) bonus += 10;

  // Forward aggressive direction vs passive retreat
  const forwardDelta = rootColor === 'w' ? move.from.row - move.to.row : move.to.row - move.from.row;
  if (forwardDelta > 0) bonus += 8;
  else if (forwardDelta < 0 && !move.captured) bonus -= 8;

  return bonus;
}

function searchRoot(
  state: GameState,
  depth: number,
  quiescenceDepth: number,
  deadline: number,
  level: AiSearchOptions['level'],
  preferredUci?: string
): ScoredMove[] {
  const ctx: SearchContext = {
    rootColor: state.turn,
    level,
    deadline,
    nodes: 0,
  };

  const legalMoves = getAllLegalMoves(
    state.board,
    state.turn,
    state.castling,
    state.enPassantTarget
  );
  const ordered = orderMoves(legalMoves, preferredUci);
  const nextTurn = opponentOf(state.turn);

  const scored: ScoredMove[] = [];
  for (const move of ordered) {
    const piece = state.board[move.from.row][move.from.col]!;
    const nextBoard = simulateMoveOnBoard(state.board, move, 'q');
    const nextCastling = updateCastlingRights(state.castling, move.from, move.to, piece);
    const nextEp = nextEpTarget(state.board, move);

    let score = alphaBeta(
      nextBoard,
      nextTurn,
      nextCastling,
      nextEp,
      depth - 1,
      1,
      -INF,
      INF,
      quiescenceDepth,
      ctx
    );

    if (level === 'wni') {
      score += getWniTempoBonus(state.board, move, state.turn);
    }

    scored.push({ move, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function chooseBotMove(
  state: GameState,
  options: AiSearchOptions
): AiMoveChoice | null {
  if (state.result.status !== 'playing') return null;

  const legalMoves = getAllLegalMoves(
    state.board,
    state.turn,
    state.castling,
    state.enPassantTarget
  );
  if (legalMoves.length === 0) return null;

  const { level, moveHistoryUci } = options;

  // 1. MUDAH ("Si Bocil"): ~30% random/blunder, shallow 1-ply evaluation
  if (level === 'easy') {
    if (Math.random() < 0.3) {
      const randomMove = legalMoves[Math.floor(Math.random() * legalMoves.length)];
      return {
        move: randomMove,
        promotion: getPromotionChoice('easy'),
      };
    }

    const scored = searchRoot(state, 1, 0, performance.now() + 300, 'easy');
    const pool = scored.slice(0, Math.min(3, scored.length));
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return {
      move: chosen.move,
      promotion: getPromotionChoice('easy'),
    };
  }

  // 2. SEDANG ("Si Tetangga"): Depth 2, basic safety/tactics
  if (level === 'medium') {
    const scored = searchRoot(state, 2, 0, performance.now() + 500, 'medium');
    const bestScore = scored[0].score;
    const nearBest = scored.filter((s) => bestScore - s.score <= 25);
    const chosen = nearBest[Math.floor(Math.random() * nearBest.length)];
    return {
      move: chosen.move,
      promotion: 'q',
    };
  }

  // 3. SUSAH ("Si Master"): Depth 3 + light quiescence
  if (level === 'hard') {
    const deadline = performance.now() + (options.maxThinkMs ?? 750);
    let bestScored = searchRoot(state, 2, 1, deadline + 200, 'hard');
    try {
      bestScored = searchRoot(
        state,
        3,
        1,
        deadline,
        'hard',
        moveToUci(bestScored[0].move)
      );
    } catch (err) {
      if (!(err instanceof SearchTimeoutError)) throw err;
    }

    return {
      move: bestScored[0].move,
      promotion: 'q',
    };
  }

  // 4. WNI ("Si Paling WNI"):
  //    a) Iterative deepening 3-4 ply + quiescence (captures & checks) within 0.5-1s
  const budgetMs = options.maxThinkMs ?? 850;
  const deadline = performance.now() + budgetMs;

  let bestScored = searchRoot(state, 2, 2, deadline + 250, 'wni');
  for (const targetDepth of [3, 4]) {
    if (performance.now() >= deadline - 60) break;
    try {
      bestScored = searchRoot(
        state,
        targetDepth,
        2,
        deadline,
        'wni',
        moveToUci(bestScored[0].move)
      );
    } catch (err) {
      if (err instanceof SearchTimeoutError) break;
      throw err;
    }
  }

  //    b) Check WNI Opening Book (first 10 moves): pick book/spicy move as long as
  //       it doesn't lose a full piece/queen outright (> 280cp worse than best)
  const bookCandidates = pickWniBookCandidates(
    moveHistoryUci,
    legalMoves,
    state.turn,
    state.fullmoveNumber
  );
  if (bookCandidates.length > 0) {
    const bestScore = bestScored[0].score;
    const safeBookMoves = bookCandidates.filter((cand) => {
      const entry = bestScored.find((s) => moveToUci(s.move) === moveToUci(cand));
      return entry && bestScore - entry.score <= 220;
    });
    if (safeBookMoves.length > 0) {
      const chosenBook =
        safeBookMoves[Math.floor(Math.random() * safeBookMoves.length)];
      return {
        move: chosenBook,
        promotion: 'q',
        fromBook: true,
      };
    }
  }

  //    c) 20% chance to choose second-best move with controlled noise
  if (bestScored.length >= 2 && Math.random() < 0.2) {
    const gap = bestScored[0].score - bestScored[1].score;
    if (gap <= 85 && bestScored[1].score > -MATE_SCORE + 1000) {
      return {
        move: bestScored[1].move,
        promotion: 'q',
      };
    }
  }

  return {
    move: bestScored[0].move,
    promotion: 'q',
  };
}
