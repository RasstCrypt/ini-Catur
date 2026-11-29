import { Coins, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SimulatedAdPurpose } from './types';

interface AdWatchModalProps {
  purpose: SimulatedAdPurpose;
  rewardCoins: number;
  onCompleteClaim: () => void;
}

const AD_DURATION_MS = 2000;

export function AdWatchModal({
  purpose,
  rewardCoins,
  onCompleteClaim,
}: AdWatchModalProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    setElapsedMs(0);
    const start = performance.now();
    const timer = window.setInterval(() => {
      const next = Math.min(AD_DURATION_MS, performance.now() - start);
      setElapsedMs(next);
      if (next >= AD_DURATION_MS) {
        window.clearInterval(timer);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [purpose, rewardCoins]);

  const progressPct = Math.min(100, Math.round((elapsedMs / AD_DURATION_MS) * 100));
  const finished = elapsedMs >= AD_DURATION_MS;
  const remainingSec = Math.max(0, Math.ceil((AD_DURATION_MS - elapsedMs) / 1000));

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Simulasi Menonton Iklan Penuh"
    >
      <div className="w-full max-w-[335px] rounded-2xl bg-[#1A1F25] border border-amber-400/35 p-5 shadow-2xl text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center mx-auto">
          <Tv className="w-6 h-6 text-amber-300" aria-hidden="true" />
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            {purpose === 'safety_net' ? 'Iklan Safety Net' : 'Iklan Shop'}
          </p>
          <h2 className="text-base font-bold text-white mt-1">
            {finished
              ? `Iklan Selesai! +${rewardCoins} Koin Siap Diklaim`
              : 'Menonton 1 Iklan Penuh...'}
          </h2>
          <p className="text-xs text-[#9AA4B2] mt-1 font-clock">
            {finished
              ? 'Terima kasih sudah menonton sampai selesai.'
              : `Hadiah +${rewardCoins} 🪙 terbuka dalam ${remainingSec} detik`}
          </p>
        </div>

        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-[width] duration-75 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <button
          type="button"
          disabled={!finished}
          onClick={onCompleteClaim}
          className={`w-full min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
            finished
              ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0F1714] cursor-pointer'
              : 'bg-[#222830] text-[#6D7785] border border-white/8 cursor-not-allowed'
          }`}
        >
          <Coins className="w-4 h-4" aria-hidden="true" />
          <span>
            {finished ? `Klaim +${rewardCoins} Koin` : `Menunggu (${progressPct}%)`}
          </span>
        </button>
      </div>
    </div>
  );
}
