import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  START_FEN,
  applyMoveToState,
  createInitialGameState,
  fenToGameState,
  gameStateToFen,
  getAllLegalMoves,
  getLegalMovesFrom,
  getPositionKey,
  isInsufficientMaterial,
  resolveTimeoutResult,
} from './index';
import type { Color, GameState, LegalMove } from './types';

function algebraicToSquare(sq: string): { row: number; col: number } {
  const files = 'abcdefgh';
  const ranks = '87654321';
  return {
    row: ranks.indexOf(sq[1]),
    col: files.indexOf(sq[0]),
  };
}

function findMove(state: GameState, fromAlg: string, toAlg: string): LegalMove {
  const from = algebraicToSquare(fromAlg);
  const to = algebraicToSquare(toAlg);
  const moves = getLegalMovesFrom(state, from.row, from.col);
  const found = moves.find((m) => m.to.row === to.row && m.to.col === to.col);
  assert.ok(found, `Expected legal move ${fromAlg}->${toAlg}`);
  return found;
}

function playMoves(state: GameState, pairs: [string, string][]): GameState {
  let cur = state;
  for (const [fromAlg, toAlg] of pairs) {
    const move = findMove(cur, fromAlg, toAlg);
    cur = applyMoveToState(cur, move);
  }
  return cur;
}

function perft(
  board: GameState['board'],
  turn: Color,
  castling: GameState['castling'],
  enPassantTarget: GameState['enPassantTarget'],
  depth: number
): number {
  if (depth === 0) return 1;
  const moves = getAllLegalMoves(board, turn, castling, enPassantTarget);
  if (depth === 1) return moves.length;

  let nodes = 0;
  const tempState: GameState = {
    board,
    turn,
    castling,
    enPassantTarget,
    halfmoveClock: 0,
    fullmoveNumber: 1,
    lastMove: null,
    inCheck: null,
    capturedByWhite: [],
    capturedByBlack: [],
    positionCounts: {},
    result: { status: 'playing' },
  };
  for (const move of moves) {
    const next = applyMoveToState(tempState, move);
    nodes += perft(next.board, next.turn, next.castling, next.enPassantTarget, depth - 1);
  }
  return nodes;
}

describe('chess rules engine', () => {
  it('matches standard perft counts from the starting position (depths 1-3) and Kiwipete (depth 1)', () => {
    const start = createInitialGameState();
    assert.equal(perft(start.board, start.turn, start.castling, start.enPassantTarget, 1), 20);
    assert.equal(perft(start.board, start.turn, start.castling, start.enPassantTarget, 2), 400);
    assert.equal(perft(start.board, start.turn, start.castling, start.enPassantTarget, 3), 8902);

    const kiwipete = fenToGameState(
      'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'
    );
    assert.equal(
      perft(kiwipete.board, kiwipete.turn, kiwipete.castling, kiwipete.enPassantTarget, 1),
      48
    );
  });

  it('round-trips FEN parsing and serialization and detects mate/stalemate on load', () => {
    const initial = createInitialGameState();
    assert.equal(gameStateToFen(initial), START_FEN);

    const customFen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 5';
    const parsed = fenToGameState(customFen);
    assert.equal(gameStateToFen(parsed), customFen);
    assert.equal(parsed.result.status, 'playing');

    // Fool's mate
    const foolsMate = playMoves(initial, [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ]);
    assert.deepEqual(foolsMate.result, { status: 'checkmate', winner: 'b' });

    // Stalemate FEN
    const stalemate = fenToGameState('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    assert.deepEqual(stalemate.result, { status: 'draw', reason: 'stalemate' });
  });

  it('handles castling legality: clear path, attacked transit square, in check, and right revocation', () => {
    const clearBoth = fenToGameState('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const e1Sq = algebraicToSquare('e1');
    const kingMoves = getLegalMovesFrom(clearBoth, e1Sq.row, e1Sq.col);
    assert.ok(kingMoves.some((m) => m.isCastling === 'k' && m.to.col === 6));
    assert.ok(kingMoves.some((m) => m.isCastling === 'q' && m.to.col === 2));

    const afterKingside = applyMoveToState(clearBoth, findMove(clearBoth, 'e1', 'g1'));
    assert.equal(afterKingside.board[7][6]?.type, 'k');
    assert.equal(afterKingside.board[7][5]?.type, 'r');
    assert.equal(afterKingside.castling.wK, false);
    assert.equal(afterKingside.castling.wQ, false);
    assert.equal(afterKingside.castling.bK, true);

    // Transit square f1 attacked by Black rook on f8 -> kingside castling blocked, queenside still allowed
    const f1Attacked = fenToGameState('4k2r/5r2/8/8/8/8/8/R3K2R w KQ - 0 1');
    const f1AttackedKingMoves = getLegalMovesFrom(f1Attacked, 7, 4);
    assert.equal(
      f1AttackedKingMoves.some((m) => m.isCastling === 'k'),
      false
    );
    assert.equal(
      f1AttackedKingMoves.some((m) => m.isCastling === 'q'),
      true
    );

    // King in check -> neither castling move is legal
    const inCheck = fenToGameState('4r3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    const inCheckMoves = getLegalMovesFrom(inCheck, 7, 4);
    assert.equal(inCheckMoves.some((m) => Boolean(m.isCastling)), false);
  });

  it('handles en passant legality including horizontal discovered-check pins and position keys', () => {
    // Legal en passant after double pawn push
    const base = fenToGameState('4k3/2p5/8/1P6/8/8/8/4K3 b - - 0 1');
    const afterPush = playMoves(base, [['c7', 'c5']]);
    assert.deepEqual(afterPush.enPassantTarget, algebraicToSquare('c6'));

    const epMove = findMove(afterPush, 'b5', 'c6');
    assert.equal(epMove.isEnPassant, true);
    const afterEp = applyMoveToState(afterPush, epMove);
    assert.equal(afterEp.board[3][2], null); // captured black pawn on c5 removed
    assert.equal(afterEp.board[2][2]?.type, 'p');
    assert.equal(afterEp.board[2][2]?.color, 'w');

    // Horizontal 5th-rank discovered-check pin: Ka5, Pb5 vs pc5, rh5 -> bxc6 exposes Ka5 to rh5
    const pinnedEp = fenToGameState('4k3/8/8/KPp4r/8/8/8/8 w - c6 0 1');
    const b5Sq = algebraicToSquare('b5');
    const b5Moves = getLegalMovesFrom(pinnedEp, b5Sq.row, b5Sq.col);
    assert.equal(b5Moves.some((m) => m.isEnPassant), false);

    // Position key must omit illegal en passant square and never mutate caller's board
    const boardSnapshot = JSON.stringify(pinnedEp.board);
    const keyWithPinnedEp = getPositionKey(
      pinnedEp.board,
      pinnedEp.turn,
      pinnedEp.castling,
      pinnedEp.enPassantTarget
    );
    const keyWithoutEp = getPositionKey(
      pinnedEp.board,
      pinnedEp.turn,
      pinnedEp.castling,
      null
    );
    assert.equal(keyWithPinnedEp, keyWithoutEp);
    assert.ok(keyWithPinnedEp.endsWith(' -'));
    assert.equal(JSON.stringify(pinnedEp.board), boardSnapshot);

    // Legal en passant IS reflected in the position key
    const keyWithLegalEp = getPositionKey(
      afterPush.board,
      afterPush.turn,
      afterPush.castling,
      afterPush.enPassantTarget
    );
    assert.ok(keyWithLegalEp.endsWith(' 2,2'));
  });

  it('detects threefold repetition, fifty-move rule, insufficient material, and timeout draws', () => {
    // Threefold repetition via knight shuttle
    let rep = createInitialGameState();
    const shuttle: [string, string][] = [
      ['g1', 'f3'],
      ['g8', 'f6'],
      ['f3', 'g1'],
      ['f6', 'g8'],
      ['g1', 'f3'],
      ['g8', 'f6'],
      ['f3', 'g1'],
      ['f6', 'g8'],
    ];
    rep = playMoves(rep, shuttle);
    assert.deepEqual(rep.result, { status: 'draw', reason: 'threefold_repetition' });

    // Fifty-move rule when halfmoveClock reaches 100
    const nearFifty = fenToGameState('4k3/8/8/8/8/8/4R3/4K2R w - - 99 60');
    const atFifty = playMoves(nearFifty, [['h1', 'h2']]);
    assert.equal(atFifty.halfmoveClock, 100);
    assert.deepEqual(atFifty.result, { status: 'draw', reason: 'fifty_move' });

    // Insufficient material: same-color bishops (c1+h8) vs opposite-color bishops (c1+g8)
    const sameColorBishops = fenToGameState('4k2b/8/8/8/8/8/8/2B1K3 w - - 0 1');
    assert.equal(isInsufficientMaterial(sameColorBishops.board), true);
    assert.deepEqual(sameColorBishops.result, {
      status: 'draw',
      reason: 'insufficient_material',
    });

    const oppositeColorBishops = fenToGameState('4k1b1/8/8/8/8/8/8/2B1K3 w - - 0 1');
    assert.equal(isInsufficientMaterial(oppositeColorBishops.board), false);
    assert.equal(oppositeColorBishops.result.status, 'playing');

    // Timeout: K+N vs K+N is playable, but White's single knight cannot force mate -> timeout draw
    const knVsKn = fenToGameState('4k1n1/8/8/8/8/8/8/4K1N1 b - - 0 1');
    assert.equal(knVsKn.result.status, 'playing');
    assert.deepEqual(resolveTimeoutResult(knVsKn, 'b').result, {
      status: 'draw',
      reason: 'timeout_insufficient_material',
    });

    const knnVsK = fenToGameState('4k3/8/8/8/8/8/8/3NK1N1 b - - 0 1');
    assert.deepEqual(resolveTimeoutResult(knnVsK, 'b').result, {
      status: 'timeout',
      winner: 'w',
    });
  });

  it('supports underpromotion and resets halfmove clock on promotion', () => {
    const promoPos = fenToGameState('7k/4P3/8/8/8/8/8/4K3 w - - 12 40');
    const move = findMove(promoPos, 'e7', 'e8');
    assert.equal(move.isPromotion, true);
    const promoted = applyMoveToState(promoPos, move, 'n');
    assert.deepEqual(promoted.board[0][4], { color: 'w', type: 'n' });
    assert.equal(promoted.halfmoveClock, 0);
  });
});
