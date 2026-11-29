import { Flag, Handshake, MessageCircle } from 'lucide-react';

interface MatchActionBarProps {
  canOfferDraw: boolean;
  drawCooldownMoves: number;
  hasPendingOffer: boolean;
  chatRemainingQuota: number;
  chatCooldownSec: number;
  isChatOpen: boolean;
  onOfferDraw: () => void;
  onOpenResign: () => void;
  onToggleChat: () => void;
}

export function MatchActionBar({
  canOfferDraw,
  drawCooldownMoves,
  hasPendingOffer,
  chatRemainingQuota,
  chatCooldownSec,
  isChatOpen,
  onOfferDraw,
  onOpenResign,
  onToggleChat,
}: MatchActionBarProps) {
  const drawLabel = hasPendingOffer
    ? 'Menunggu...'
    : drawCooldownMoves > 0
    ? `Remis (${drawCooldownMoves})`
    : 'Tawar Remis';

  return (
    <div className="w-full px-3 grid grid-cols-3 gap-2">
      {/* Quick Chat */}
      <button
        type="button"
        onClick={onToggleChat}
        className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
          isChatOpen
            ? 'bg-amber-400 border-amber-400 text-[#14171A]'
            : 'bg-[#1D2229] hover:bg-[#272E37] border-white/10 text-[#E5E7EB]'
        }`}
      >
        <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">
          Chat{chatCooldownSec > 0 ? ` (${chatCooldownSec}d)` : chatRemainingQuota === 0 ? ' (0)' : ''}
        </span>
      </button>

      {/* Tawar Remis */}
      <button
        type="button"
        disabled={!canOfferDraw}
        onClick={onOfferDraw}
        className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
          canOfferDraw
            ? 'bg-[#1D2229] hover:bg-[#272E37] border-white/10 text-[#E5E7EB] cursor-pointer'
            : 'bg-[#171B20] border-white/5 text-[#6D7785] cursor-not-allowed'
        }`}
      >
        <Handshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{drawLabel}</span>
      </button>

      {/* Menyerah */}
      <button
        type="button"
        onClick={onOpenResign}
        className="min-h-[44px] px-2 py-2 rounded-xl bg-[#1D2229] hover:bg-red-950/50 border border-white/10 hover:border-red-500/35 text-xs font-semibold text-[#E5E7EB] hover:text-red-200 flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
      >
        <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">Menyerah</span>
      </button>
    </div>
  );
}
