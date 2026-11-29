import type { Color } from '../../engine/rules';

interface ResignModalProps {
  side: Color;
  onCancel: () => void;
  onConfirmResign: () => void;
}

export function ResignModal({ side, onCancel, onConfirmResign }: ResignModalProps) {
  const sideLabel = side === 'w' ? 'Putih' : 'Hitam';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Konfirmasi Menyerah"
    >
      <div className="w-full max-w-[320px] rounded-2xl bg-[#1D2228] border border-white/12 p-5 shadow-2xl text-center">
        <h2 className="text-base font-bold text-white">
          Menyerah sebagai {sideLabel}?
        </h2>
        <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
          Jam pertandingan tetap berjalan selama konfirmasi terbuka.
        </p>

        {/* Prominent centered BATAL button */}
        <div className="mt-5 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A] text-base font-bold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            BATAL
          </button>

          {/* Smaller separated resign confirmation button */}
          <button
            type="button"
            onClick={onConfirmResign}
            className="min-h-[36px] px-4 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-300 text-xs font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            Ya, Menyerah
          </button>
        </div>
      </div>
    </div>
  );
}
