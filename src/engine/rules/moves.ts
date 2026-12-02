import type {
  Board,
  CastlingRights,
  Color,
  LegalMove,
  Piece,
  PromotionPieceType,
  Square,
} from './types';

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function isInsideBoard(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function opponentOf(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

export function findKing(board: Board, color: Color): Square | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === color && piece.type === 'k') {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: Board,
  targetRow: number,
  targetCol: number,
  attackerColor: Color
): boolean {
  // Pawn attacks
  const pawnDir = attackerColor === 'w' ? 1 : -1;
  const pawnRow = targetRow + pawnDir;
  if (isInsideBoard(pawnRow, targetCol - 1)) {
    const p = board[pawnRow][targetCol - 1];
    if (p && p.color === attackerColor && p.type === 'p') return true;
  }
  if (isInsideBoard(pawnRow, targetCol + 1)) {
    const p = board[pawnRow][targetCol + 1];
    if (p && p.color === attackerColor && p.type === 'p') return true;
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const r = targetRow + dr;
    const c = targetCol + dc;
    if (isInsideBoard(r, c)) {
      const p = board[r][c];
      if (p && p.color === attackerColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = targetRow + dr;
      const c = targetCol + dc;
      if (isInsideBoard(r, c)) {
        const p = board[r][c];
        if (p && p.color === attackerColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal rays (Rook / Queen)
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (isInsideBoard(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === attackerColor && (p.type === 'r' || p.type === 'q')) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal rays (Bishop / Queen)
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let r = targetRow + dr;
    let c = targetCol + dc;
    while (isInsideBoard(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === attackerColor && (p.type === 'b' || p.type === 'q')) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isKingInCheck(board: Board, color: Color): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.row, king.col, opponentOf(color));
}

function simulateMoveOnBoard(
  board: Board,
  move: LegalMove,
  promotionType: PromotionPieceType = 'q'
): Board {
  const next = cloneBoard(board);
  const piece = next[move.from.row][move.from.col];
  if (!piece) return next;

  next[move.from.row][move.from.col] = null;

  if (move.isEnPassant) {
    next[move.from.row][move.to.col] = null;
  }

  if (move.isCastling) {
    const row = move.from.row;
    if (move.isCastling === 'k') {
      const rook = next[row][7];
      next[row][7] = null;
      next[row][5] = rook;
    } else {
      const rook = next[row][0];
      next[row][0] = null;
      next[row][3] = rook;
    }
  }

  next[move.to.row][move.to.col] = move.isPromotion
    ? { color: piece.color, type: promotionType }
    : piece;

  return next;
}

function getPseudoLegalMovesForPiece(
  board: Board,
  row: number,
  col: number,
  piece: Piece,
  castling: CastlingRights,
  enPassantTarget: Square | null
): LegalMove[] {
  const moves: LegalMove[] = [];
  const { color, type } = piece;
  const enemy = opponentOf(color);
  const from: Square = { row, col };

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;

    // Single push
    const oneStepRow = row + dir;
    if (isInsideBoard(oneStepRow, col) && !board[oneStepRow][col]) {
      moves.push({
        from,
        to: { row: oneStepRow, col },
        isPromotion: oneStepRow === promoRow,
      });

      // Double push
      const twoStepRow = row + dir * 2;
      if (row === startRow && isInsideBoard(twoStepRow, col) && !board[twoStepRow][col]) {
        moves.push({
          from,
          to: { row: twoStepRow, col },
          isPromotion: false,
        });
      }
    }

    // Diagonal captures + en passant
    for (const dc of [-1, 1]) {
      const nr = row + dir;
      const nc = col + dc;
      if (!isInsideBoard(nr, nc)) continue;

      const target = board[nr][nc];
      if (target && target.color === enemy) {
        moves.push({
          from,
          to: { row: nr, col: nc },
          isPromotion: nr === promoRow,
          captured: target,
        });
      } else if (
        enPassantTarget &&
        enPassantTarget.row === nr &&
        enPassantTarget.col === nc
      ) {
        const epPawn = board[row][nc];
        if (epPawn && epPawn.color === enemy && epPawn.type === 'p') {
          moves.push({
            from,
            to: { row: nr, col: nc },
            isPromotion: false,
            isEnPassant: true,
            captured: epPawn,
          });
        }
      }
    }
    return moves;
  }

  if (type === 'n') {
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of offsets) {
      const nr = row + dr;
      const nc = col + dc;
      if (!isInsideBoard(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.color === enemy) {
        moves.push({
          from,
          to: { row: nr, col: nc },
          isPromotion: false,
          captured: target ?? undefined,
        });
      }
    }
    return moves;
  }

  if (type === 'b' || type === 'r' || type === 'q') {
    const dirs: number[][] = [];
    if (type === 'b' || type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (type === 'r' || type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      let nr = row + dr;
      let nc = col + dc;
      while (isInsideBoard(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ from, to: { row: nr, col: nc }, isPromotion: false });
        } else {
          if (target.color === enemy) {
            moves.push({
              from,
              to: { row: nr, col: nc },
              isPromotion: false,
              captured: target,
            });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return moves;
  }

  if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = row + dr;
        const nc = col + dc;
        if (!isInsideBoard(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({
            from,
            to: { row: nr, col: nc },
            isPromotion: false,
            captured: target ?? undefined,
          });
        }
      }
    }

    // Castling
    const homeRow = color === 'w' ? 7 : 0;
    if (row === homeRow && col === 4 && !isSquareAttacked(board, homeRow, 4, enemy)) {
      const canKingside = color === 'w' ? castling.wK : castling.bK;
      if (
        canKingside &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.color === color &&
        board[homeRow][7]?.type === 'r' &&
        !isSquareAttacked(board, homeRow, 5, enemy) &&
        !isSquareAttacked(board, homeRow, 6, enemy)
      ) {
        moves.push({
          from,
          to: { row: homeRow, col: 6 },
          isPromotion: false,
          isCastling: 'k',
        });
      }

      const canQueenside = color === 'w' ? castling.wQ : castling.bQ;
      if (
        canQueenside &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.color === color &&
        board[homeRow][0]?.type === 'r' &&
        !isSquareAttacked(board, homeRow, 3, enemy) &&
        !isSquareAttacked(board, homeRow, 2, enemy)
      ) {
        moves.push({
          from,
          to: { row: homeRow, col: 2 },
          isPromotion: false,
          isCastling: 'q',
        });
      }
    }
  }

  return moves;
}

export function getLegalMovesForSquare(
  board: Board,
  square: Square,
  turn: Color,
  castling: CastlingRights,
  enPassantTarget: Square | null
): LegalMove[] {
  const piece = board[square.row][square.col];
  if (!piece || piece.color !== turn) return [];

  const pseudo = getPseudoLegalMovesForPiece(
    board,
    square.row,
    square.col,
    piece,
    castling,
    enPassantTarget
  );

  return pseudo.filter((move) => {
    const nextBoard = simulateMoveOnBoard(board, move);
    return !isKingInCheck(nextBoard, turn);
  });
}

export function getAllLegalMoves(
  board: Board,
  turn: Color,
  castling: CastlingRights,
  enPassantTarget: Square | null
): LegalMove[] {
  const all: LegalMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === turn) {
        all.push(
          ...getLegalMovesForSquare(board, { row: r, col: c }, turn, castling, enPassantTarget)
        );
      }
    }
  }
  return all;
}

export function hasLegalEnPassantCapture(
  board: Board,
  turn: Color,
  enPassantTarget: Square
): boolean {
  if (!isInsideBoard(enPassantTarget.row, enPassantTarget.col)) return false;

  const dir = turn === 'w' ? -1 : 1;
  const pawnRow = enPassantTarget.row - dir;
  if (!isInsideBoard(pawnRow, enPassantTarget.col)) return false;

  const enemy = opponentOf(turn);
  const target = board[enPassantTarget.row][enPassantTarget.col];
  if (target && target.color === enemy) return false;

  const epPawn = board[pawnRow][enPassantTarget.col];
  if (!epPawn || epPawn.color !== enemy || epPawn.type !== 'p') {
    return false;
  }

  for (const dc of [-1, 1]) {
    const pawnCol = enPassantTarget.col + dc;
    if (!isInsideBoard(pawnRow, pawnCol)) continue;

    const pawn = board[pawnRow][pawnCol];
    if (!pawn || pawn.color !== turn || pawn.type !== 'p') continue;

    // Shallow-copy only the two affected rows so caller's board is never mutated
    const testBoard = board.slice();
    const nextPawnRow = board[pawnRow].slice();
    const nextEpRow = board[enPassantTarget.row].slice();

    nextPawnRow[pawnCol] = null;
    nextPawnRow[enPassantTarget.col] = null;
    nextEpRow[enPassantTarget.col] = pawn;

    testBoard[pawnRow] = nextPawnRow;
    testBoard[enPassantTarget.row] = nextEpRow;

    if (!isKingInCheck(testBoard, turn)) {
      return true;
    }
  }

  return false;
}

export function updateCastlingRights(
  castling: CastlingRights,
  from: Square,
  to: Square,
  movedPiece: Piece
): CastlingRights {
  const next = { ...castling };

  if (movedPiece.type === 'k') {
    if (movedPiece.color === 'w') {
      next.wK = false;
      next.wQ = false;
    } else {
      next.bK = false;
      next.bQ = false;
    }
  }

  if (movedPiece.type === 'r') {
    if (movedPiece.color === 'w') {
      if (from.row === 7 && from.col === 7) next.wK = false;
      if (from.row === 7 && from.col === 0) next.wQ = false;
    } else {
      if (from.row === 0 && from.col === 7) next.bK = false;
      if (from.row === 0 && from.col === 0) next.bQ = false;
    }
  }

  // If a rook on its home square is captured
  if (to.row === 7 && to.col === 7) next.wK = false;
  if (to.row === 7 && to.col === 0) next.wQ = false;
  if (to.row === 0 && to.col === 7) next.bK = false;
  if (to.row === 0 && to.col === 0) next.bQ = false;

  return next;
}

export { simulateMoveOnBoard };
