import { opponentOf } from '../../engine/rules';
import type { DrawOfferState } from '../../engine/matchState';

interface DrawOfferModalProps {
  offer: DrawOfferState;
  onAccept: () => void;
  onReject: () => void;
}

export function DrawOfferModal({ offer, onAccept, onReject }: DrawOfferModalProps) {
  const proposerLabel = offer.from === 'w' ? 'Putih' : 'Hitam';
  const targetLabel = opponentOf(offer.from) === 'w' ? 'Putih' : 'Hitam';
  const progressPct = Math.max(0, Math.min(100, (offer.remainingSec / 15) * 100));

  return (
    <div
      className="fixed inset-x-0 top-14 z-30 flex justify-center px-3 pointer-events-none"
      role="dialog"
      aria-label="Tawaran Remis"
    >
      <div className="w-full max-w-[380px] pointer-events-auto rounded-2xl bg-[#1D2228]/95 backdrop-blur-md border border-amber-400/40 p-3.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-white">
            {proposerLabel} menawarkan remis ke {targetLabel}
          </p>
          <span className="text-xs font-clock font-bold text-amber-300 whitespace-nowrap">
            {offer.remainingSec}d
          </span>
        </div>

        <p className="text-[11px] text-[#9AA4B2] mt-0.5">
          Jam {targetLabel} tetap berjalan · Auto-tolak jika tidak direspons dalam 15 detik
        </p>

        <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden my-2.5">
          <div
            className="h-full bg-amber-400 transition-[width] duration-300 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onReject}
            className="min-h-[42px] rounded-xl bg-[#2A313A] hover:bg-[#343D48] border border-white/10 text-xs font-bold text-[#E5E7EB] cursor-pointer transition-colors"
          >
            TOLAK
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F1714] text-xs font-bold cursor-pointer transition-colors"
          >
            TERIMA
          </button>
        </div>
      </div>
    </div>
  );
}
