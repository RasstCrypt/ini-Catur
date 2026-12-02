import { memo, useMemo } from 'react';
import { FILES, RANKS, findKing } from '../../engine/rules';
import type { Board, Color, LegalMove, PendingPromotion, Square } from '../../engine/rules';
import { getBoardSquareStyle, resolvePieceSet } from '../../features/shopInventory';
import type { BoardSkinPalette, PieceSkinPalette } from '../../features/shopInventory';
import { ChessPiece } from './ChessPiece';

interface ChessBoardProps {
  board: Board;
  selectedSquare: Square | null;
  legalMoves: LegalMove[];
  lastMove: { from: Square; to: Square } | null;
  inCheck: Color | null;
  pendingPromotion: PendingPromotion | null;
  disabled: boolean;
  isFlipped?: boolean;
  boardSkin?: BoardSkinPalette;
  pieceSkin?: PieceSkinPalette;
  onSquareClick: (row: number, col: number) => void;
}

function sameSquare(a: Square | null | undefined, row: number, col: number): boolean {
  return Boolean(a && a.row === row && a.col === col);
}

const DISPLAY_INDICES = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export const ChessBoard = memo(function ChessBoard({
  board,
  selectedSquare,
  legalMoves,
  lastMove,
  inCheck,
  pendingPromotion,
  disabled,
  isFlipped = false,
  boardSkin,
  pieceSkin,
  onSquareClick,
}: ChessBoardProps) {
  const checkedKingSquare = useMemo(
    () => (inCheck ? findKing(board, inCheck) : null),
    [board, inCheck]
  );
  const legalMoveBySquare = useMemo(() => {
    const map = new Map<number, LegalMove>();
    for (let i = 0; i < legalMoves.length; i++) {
      const move = legalMoves[i];
      const key = move.to.row * 8 + move.to.col;
      if (!map.has(key)) {
        map.set(key, move);
      }
    }
    return map;
  }, [legalMoves]);

  const resolvedBoardSkin = useMemo<
    Pick<
      BoardSkinPalette,
      'lightHex' | 'darkHex' | 'lightBackgroundImage' | 'darkBackgroundImage' | 'frameHex'
    >
  >(
    () =>
      boardSkin ?? {
        lightHex: '#EAE4D7',
        darkHex: '#5B7A67',
        frameHex: '#2A332D',
      },
    [boardSkin]
  );
  const lightHex = resolvedBoardSkin.lightHex;
  const darkHex = resolvedBoardSkin.darkHex;
  const frameHex = resolvedBoardSkin.frameHex;
  const hasGradientSkin = Boolean(
    resolvedBoardSkin.lightBackgroundImage || resolvedBoardSkin.darkBackgroundImage
  );

  return (
    <div
      className="relative w-full aspect-square select-none overflow-hidden"
      style={{ backgroundColor: frameHex }}
      role="grid"
      aria-label="Papan Catur 8x8"
    >
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {DISPLAY_INDICES.map((displayRow) =>
          DISPLAY_INDICES.map((displayCol) => {
            const row = isFlipped ? 7 - displayRow : displayRow;
            const col = isFlipped ? 7 - displayCol : displayCol;
            const cellPiece = board[row][col];

            const isLight = (row + col) % 2 === 0;
            const isSelected = sameSquare(selectedSquare, row, col);
            const isLastFrom = sameSquare(lastMove?.from, row, col);
            const isLastTo = sameSquare(lastMove?.to, row, col);
            const isCheckedKing = sameSquare(checkedKingSquare, row, col);
            const legalMove = legalMoveBySquare.get(row * 8 + col);

            // During promotion delay/selection, preview the pawn on its destination square
            let displayPiece = cellPiece;
            if (pendingPromotion) {
              if (sameSquare(pendingPromotion.move.from, row, col)) {
                displayPiece = null;
              } else if (sameSquare(pendingPromotion.move.to, row, col)) {
                displayPiece = { color: pendingPromotion.color, type: 'p' };
              }
            }

            const squareStyle = getBoardSquareStyle(resolvedBoardSkin, isLight);
            const coordColorHex = isLight ? darkHex : lightHex;
            const coordTextShadow = hasGradientSkin
              ? '0 1px 2px rgba(0, 0, 0, 0.55)'
              : undefined;

            const showHighlight = isSelected || isLastFrom || isLastTo;

            return (
              <button
                key={`${row}-${col}`}
                type="button"
                disabled={disabled}
                onClick={() => onSquareClick(row, col)}
                aria-label={`${FILES[col]}${RANKS[row]}${
                  displayPiece ? ` (${displayPiece.color === 'w' ? 'Putih' : 'Hitam'})` : ''
                }`}
                style={squareStyle}
                className={`relative flex items-center justify-center p-0 border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-400 ${
                  disabled ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                {/* Thin last move or selection highlight */}
                {showHighlight && (
                  <span
                    className={`absolute inset-0 pointer-events-none ${
                      isSelected
                        ? 'bg-amber-400/50 ring-2 ring-inset ring-amber-300/90'
                        : 'bg-amber-300/35 ring-1 ring-inset ring-amber-300/65'
                    }`}
                  />
                )}

                {/* Subtle visual cue when king is in check */}
                {isCheckedKing && (
                  <span
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(220,38,38,0.68) 0%, rgba(220,38,38,0.28) 62%, transparent 82%)',
                      boxShadow: 'inset 0 0 0 2.5px rgba(239,68,68,0.9)',
                    }}
                  />
                )}

                {/* Thin rank coordinate (1-8 / 8-1) on left edge of screen */}
                {displayCol === 0 && (
                  <span
                    style={{ color: coordColorHex, textShadow: coordTextShadow }}
                    className="absolute top-[2px] left-[3px] text-[10px] leading-none font-semibold opacity-85 pointer-events-none"
                  >
                    {RANKS[row]}
                  </span>
                )}

                {/* Thin file coordinate (a-h / h-a) on bottom edge of screen */}
                {displayRow === 7 && (
                  <span
                    style={{ color: coordColorHex, textShadow: coordTextShadow }}
                    className="absolute bottom-[2px] right-[3px] text-[10px] leading-none font-semibold opacity-85 pointer-events-none"
                  >
                    {FILES[col]}
                  </span>
                )}

                {/* Piece (always upright regardless of board flip) */}
                {displayPiece && (
                  <ChessPiece
                    type={displayPiece.type}
                    color={displayPiece.color}
                    skin={pieceSkin}
                    pieceSet={resolvePieceSet(pieceSkin)}
                    className="relative z-10 w-[86%] h-[86%] transition-transform duration-100"
                  />
                )}

                {/* Legal move target indicator */}
                {legalMove && !disabled && (
                  displayPiece ? (
                    <span className="absolute inset-[6%] rounded-full border-[3px] border-black/35 ring-1 ring-white/45 pointer-events-none z-20" />
                  ) : (
                    <span className="w-[28%] h-[28%] rounded-full bg-black/30 ring-2 ring-white/50 pointer-events-none z-20" />
                  )
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
});
