import { PROMOTION_OPTIONS } from '../../engine/rules';
import type { Color, PromotionPieceType } from '../../engine/rules';
import type { PieceSkinPalette } from '../../features/shopInventory';
import { ChessPiece } from '../board/ChessPiece';

interface PromotionModalProps {
  color: Color;
  remainingSeconds: number;
  pieceSkin?: PieceSkinPalette;
  onSelect: (piece: PromotionPieceType) => void;
}

export function PromotionModal({
  color,
  remainingSeconds,
  pieceSkin,
  onSelect,
}: PromotionModalProps) {
  const progressPct = Math.max(0, Math.min(100, (remainingSeconds / 10) * 100));

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih Bidak Promosi"
    >
      <div className="w-full max-w-[324px] rounded-2xl bg-[#1D2228] border border-white/15 p-3.5 shadow-2xl">
        <div className="text-center mb-2.5">
          <h2 className="text-sm font-bold text-[#F1F3F5]">
            Promosi Pion {color === 'w' ? 'Putih' : 'Hitam'}
          </h2>
          <p className="text-xs text-[#A6B0BD] mt-0.5 font-clock">
            Auto Menteri dalam {remainingSeconds} detik
          </p>
        </div>

        {/* 10-second countdown progress */}
        <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden mb-3.5">
          <div
            className="h-full bg-amber-400 transition-[width] duration-300 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* 4 large buttons: min 60x60px, 12px gap (gap-[12px]), NO close/cancel button */}
        <div className="grid grid-cols-4 gap-[12px] justify-items-center">
          {PROMOTION_OPTIONS.map((option) => (
            <button
              key={option.type}
              type="button"
              onClick={() => onSelect(option.type)}
              className="min-w-[60px] min-h-[64px] w-full flex flex-col items-center justify-center gap-1 rounded-xl bg-[#2A313A] hover:bg-[#353E49] active:scale-95 border border-white/12 hover:border-amber-400/70 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 p-1.5"
              aria-label={`Promosi ke ${option.label}`}
            >
              <ChessPiece
                type={option.type}
                color={color}
                skin={pieceSkin}
                className="w-9 h-9"
              />
              <span className="text-[11px] font-semibold text-[#F1F3F5] leading-none whitespace-nowrap">
                {option.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
