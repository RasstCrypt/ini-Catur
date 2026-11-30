interface RankedExitModalProps {
  stake: number;
  isCasual?: boolean;
  onCancel: () => void;
  onConfirmExit: () => void;
}

export function RankedExitModal({
  stake,
  isCasual = false,
  onCancel,
  onConfirmExit,
}: RankedExitModalProps) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        isCasual
          ? 'Konfirmasi Keluar Pertandingan Casual'
          : 'Konfirmasi Keluar Pertandingan Ranked'
      }
    >
      <div className="w-full max-w-[325px] rounded-2xl bg-[#1D2228] border border-white/12 p-5 shadow-2xl text-center">
        <h2 className="text-base font-bold text-white">
          Keluar ke Menu Utama?
        </h2>
        <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
          {isCasual
            ? 'Pertandingan Casual (0 🪙) sedang aktif. Keluar sekarang dihitung menyerah (−10 rating, tanpa potongan koin), dan jam tetap berjalan.'
            : `Pertandingan Ranked (${stake} 🪙) sedang aktif. Keluar sekarang dihitung menyerah (−10 rating & taruhan hangus), dan jam tetap berjalan.`}
        </p>

        <div className="mt-5 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A] text-sm font-bold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            BATAL
          </button>

          <button
            type="button"
            onClick={onConfirmExit}
            className="min-h-[36px] px-4 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-300 text-xs font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            Ya, Menyerah &amp; Ke Menu
          </button>
        </div>
      </div>
    </div>
  );
}
