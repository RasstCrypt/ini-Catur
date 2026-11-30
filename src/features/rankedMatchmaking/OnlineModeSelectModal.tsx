import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Coins,
  Globe,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { RANKED_STAKES, calculateRankedPayout } from '../../engine/economyRating';
import type {
  PlayerEconomyState,
  RankedStake,
  RankedTimeControlId,
} from '../../engine/economyRating';

interface OnlineModeSelectModalProps {
  economy: PlayerEconomyState;
  selectedStake: RankedStake;
  selectedTimeMode: RankedTimeControlId;
  onSelectStake: (stake: RankedStake) => void;
  onSelectTime: (timeMode: RankedTimeControlId) => void;
  onChooseCasual: () => void;
  onChooseRanked: () => void;
  onClose: () => void;
}

const ONLINE_TIMES: RankedTimeControlId[] = ['10+2', '5+2', '3+2'];

export function OnlineModeSelectModal({
  economy,
  selectedStake,
  selectedTimeMode,
  onSelectStake,
  onSelectTime,
  onChooseCasual,
  onChooseRanked,
  onClose,
}: OnlineModeSelectModalProps) {
  const [insufficientCoinsWarning, setInsufficientCoinsWarning] = useState<string | null>(
    null
  );

  const canAffordSelectedStake =
    economy.lockedAmount === 0 && economy.balance >= selectedStake;
  const previewWin = calculateRankedPayout(selectedStake, 'win');

  const handleRankedSelect = () => {
    if (economy.lockedAmount > 0) {
      setInsufficientCoinsWarning(
        'Saldo sedang terkunci untuk pertandingan aktif. Pilih Casual (Gratis) untuk tetap bermain.'
      );
      return;
    }
    if (!canAffordSelectedStake) {
      setInsufficientCoinsWarning(
        `Saldo koin kamu (${economy.balance} 🪙) tidak cukup untuk taruhan ${selectedStake} 🪙. Pilih Casual (Gratis) atau klaim bonus harian di Event.`
      );
      return;
    }
    setInsufficientCoinsWarning(null);
    onChooseRanked();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih Mode Play Online"
    >
      <div className="w-full max-w-[395px] max-h-[90dvh] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3 overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-white flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Play Online</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2] mt-0.5 font-clock">
              Lawan Pemain Sungguhan · Rating {economy.rating} · Saldo{' '}
              {economy.balance.toLocaleString('id-ID')} 🪙
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan Play Online"
            className="w-8 h-8 rounded-lg bg-[#252B33] hover:bg-[#303843] text-[#CBD5E1] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Kontrol Waktu Online */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-[#CBD5E1]">
            Kontrol Waktu Pertandingan
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {ONLINE_TIMES.map((id) => {
              const active = selectedTimeMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTime(id)}
                  className={`min-h-[34px] rounded-xl text-xs font-clock font-bold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                      : 'bg-[#13171C] border-white/8 text-[#CBD5E1] hover:bg-[#1E242C]'
                  }`}
                >
                  {id}
                </button>
              );
            })}
          </div>
        </div>

        {/* Peringatan Saldo Tidak Cukup (jika pilih Ranked saat koin kurang) */}
        {insufficientCoinsWarning && (
          <div
            role="alert"
            className="p-2.5 rounded-xl bg-red-500/12 border border-red-400/40 flex items-start gap-2 text-xs text-red-200 leading-snug"
          >
            <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{insufficientCoinsWarning}</span>
          </div>
        )}

        {/* Kartu 1: Casual (Gratis) */}
        <div className="p-3 rounded-2xl bg-[#13171C] border border-emerald-400/35 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
                <Swords className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white leading-tight">
                  Casual (Gratis)
                </h3>
                <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300 font-clock">
                  GRATIS • 0 Koin
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#9AA4B2] leading-relaxed">
            Tanpa taruhan koin (0 Koin). Hasil pertandingan tetap mengubah rating Elo
            &amp; statistik umum, tanpa menghitung progres streak Ranked.
          </p>

          <button
            type="button"
            onClick={onChooseCasual}
            className="w-full min-h-[40px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-[#0F1714] text-xs font-extrabold cursor-pointer transition-all"
          >
            Main Casual (0 🪙)
          </button>
        </div>

        {/* Kartu 2: Ranked (Taruhan Koin) */}
        <div className="p-3 rounded-2xl bg-[#13171C] border border-amber-400/40 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white leading-tight">
                  Ranked (Taruhan Koin)
                </h3>
                <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-[10px] font-bold text-amber-300 font-clock">
                  TARUHAN KOIN • Rating &amp; LEGEND
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#9AA4B2] leading-relaxed">
            Taruhan koin (menang +{previewWin.netCoins} 🪙 bersih, fee 5%), ubah
            rating Elo, dan hitung progres <span className="text-amber-300 font-semibold">Win Streak Ranked</span> menuju gelar LEGEND (50x).
          </p>

          {/* Pilih Nominal Taruhan */}
          <div className="grid grid-cols-4 gap-1.5">
            {RANKED_STAKES.map((stake) => {
              const active = selectedStake === stake;
              const enough = economy.balance >= stake;
              return (
                <button
                  key={stake}
                  type="button"
                  onClick={() => {
                    onSelectStake(stake);
                    setInsufficientCoinsWarning(null);
                  }}
                  className={`min-h-[36px] px-1 rounded-xl text-xs font-clock font-bold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                      : enough
                      ? 'bg-[#1A1F25] border-white/10 text-white hover:bg-[#242B33]'
                      : 'bg-[#1A1F25] border-white/5 text-[#6D7785]'
                  }`}
                >
                  <Coins className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{stake}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleRankedSelect}
            className={`w-full min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              canAffordSelectedStake
                ? 'bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A]'
                : 'bg-[#252B33] hover:bg-[#2F3742] border border-red-400/35 text-[#E5E7EB]'
            }`}
          >
            Main Ranked ({selectedStake} 🪙)
          </button>
        </div>

        {/* Footer Back Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[38px] rounded-xl bg-[#222830] hover:bg-[#2B323C] border border-white/8 text-xs font-semibold text-[#CBD5E1] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali ke Menu Utama</span>
        </button>
      </div>
    </div>
  );
}
