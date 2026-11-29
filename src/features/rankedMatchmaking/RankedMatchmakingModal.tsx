import { Coins, Home, Loader2, Lock, Search, Trophy, X } from 'lucide-react';
import { RANKED_STAKES, calculateRankedPayout } from '../../engine/economyRating';
import type {
  PlayerEconomyState,
  RankedStake,
  RankedTimeControlId,
} from '../../engine/economyRating';
import type { RankedMatchSession } from './types';

interface RankedMatchmakingModalProps {
  economy: PlayerEconomyState;
  session: RankedMatchSession;
  onSelectStake: (stake: RankedStake) => void;
  onSelectTime: (time: RankedTimeControlId) => void;
  onStartSearch: () => void;
  onCancelSearch: () => void;
  onContinueExpandedSearch: () => void;
  onBackToMenu: () => void;
  onClose: () => void;
}

const RANKED_TIMES: RankedTimeControlId[] = ['10+2', '5+2', '3+2'];

export function RankedMatchmakingModal({
  economy,
  session,
  onSelectStake,
  onSelectTime,
  onStartSearch,
  onCancelSearch,
  onContinueExpandedSearch,
  onBackToMenu,
  onClose,
}: RankedMatchmakingModalProps) {
  const isSearching = session.phase === 'searching' || session.phase === 'timeout_options';
  const canAfford = economy.lockedAmount === 0 && economy.balance >= session.stake;
  const previewWin = calculateRankedPayout(session.stake, 'win');
  const previewDraw = calculateRankedPayout(session.stake, 'draw');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Play Ranked Matchmaking"
    >
      <div className="w-full max-w-[380px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3.5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>Play Ranked</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2]">
              Rating {economy.rating} · Saldo {economy.balance} 🪙
              {economy.lockedAmount > 0 && ` · 🔒 ${economy.lockedAmount} Terkunci`}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!isSearching && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal ranked"
                className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2E3640] text-[#D0D7E0] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onBackToMenu}
              aria-label="Kembali ke menu utama"
              title="Menu Utama"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2E3640] text-[#D0D7E0] hover:text-amber-300 cursor-pointer"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Notice after disconnect during matchmaking */}
        {session.abortNotice && (
          <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 leading-snug">
            {session.abortNotice}
          </div>
        )}

        {isSearching ? (
          <div className="space-y-3 py-1">
            {/* Locked Balance Banner */}
            <div className="px-3 py-2 rounded-xl bg-amber-500/12 border border-amber-400/40 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                🔒 {economy.lockedAmount} Koin Terkunci
              </span>
              <span className="font-clock text-[#CBD5E1]">{session.timeMode}</span>
            </div>

            {session.phase === 'searching' ? (
              <div className="p-4 rounded-xl bg-[#13171C] border border-white/8 text-center space-y-2">
                <Loader2 className="w-7 h-7 text-amber-300 animate-spin mx-auto" aria-hidden="true" />
                <div className="text-sm font-bold text-white">
                  Mencari Lawan Ranked...
                </div>
                <p className="text-xs text-[#9AA4B2] font-clock">
                  Rentang Rating: ±{session.ratingRange} · Waktu cari: {session.elapsedSec}d
                </p>
                <p className="text-[11px] text-[#7D8794]">
                  {session.elapsedSec < 10
                    ? 'Rentang ±100 (melebar ke ±200 pada 10 detik)'
                    : 'Rentang melebar ke ±200 (opsi lanjutan pada 30 detik)'}
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#13171C] border border-amber-400/35 text-center space-y-2.5">
                <div className="text-sm font-bold text-white">
                  Belum Menemukan Lawan (30 Detik)
                </div>
                <p className="text-xs text-[#9AA4B2]">
                  Belum ada lawan di rentang ±200 dengan taruhan {session.stake} 🪙 ({session.timeMode}).
                </p>
                <button
                  type="button"
                  onClick={onContinueExpandedSearch}
                  className="w-full min-h-[40px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-xs font-bold cursor-pointer"
                >
                  Perluas Rentang (±300) & Lanjut Cari
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onCancelSearch}
              className="w-full min-h-[42px] rounded-xl bg-[#252B33] hover:bg-red-950/50 border border-white/10 hover:border-red-500/40 text-xs font-semibold text-[#E5E7EB] cursor-pointer"
            >
              Batalkan & Lepas Saldo Terkunci
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Taruhan Ranked */}
            <div>
              <p className="text-xs font-semibold text-[#D0D7E0] mb-1.5">
                Pilih Taruhan Koin
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {RANKED_STAKES.map((stake) => {
                  const active = session.stake === stake;
                  const enough = economy.balance >= stake;
                  return (
                    <button
                      key={stake}
                      type="button"
                      onClick={() => onSelectStake(stake)}
                      className={`min-h-[42px] px-1 rounded-xl text-xs font-clock font-bold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        active
                          ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                          : enough
                          ? 'bg-[#13171C] border-white/8 text-white hover:bg-[#1E242C]'
                          : 'bg-[#13171C] border-white/5 text-[#6D7785]'
                      }`}
                    >
                      <Coins className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{stake}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Waktu Ranked (hanya 10+2, 5+2, 3+2) */}
            <div>
              <p className="text-xs font-semibold text-[#D0D7E0] mb-1.5">
                Kontrol Waktu Ranked
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {RANKED_TIMES.map((id) => {
                  const active = session.timeMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectTime(id)}
                      className={`min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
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

            {/* Ringkasan Pool, Fee 5% & Rating */}
            <div className="p-2.5 rounded-xl bg-[#13171C] border border-white/8 text-[11px] text-[#A6B0BD] space-y-1 font-clock">
              <div className="flex justify-between">
                <span>Pool 2x (Fee 5%: {previewWin.fee} 🪙)</span>
                <span className="text-white font-semibold">{previewWin.pool} 🪙</span>
              </div>
              <div className="flex justify-between">
                <span>Menang / Kalah / Remis</span>
                <span className="text-emerald-300">
                  +{previewWin.netCoins} / -{session.stake} / {previewDraw.payout} balik
                </span>
              </div>
              <div className="flex justify-between">
                <span>Perubahan Rating</span>
                <span className="text-amber-300">+10 / -10 / +0 (Floor 100)</span>
              </div>
            </div>

            {!canAfford && (
              <p className="text-xs text-red-300">
                {economy.lockedAmount > 0
                  ? 'Saldo sedang terkunci untuk pertandingan aktif.'
                  : `Saldo tidak cukup untuk taruhan ${session.stake} koin.`}
              </p>
            )}

            <button
              type="button"
              disabled={!canAfford}
              onClick={onStartSearch}
              className={`w-full min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                canAfford
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#14171A] cursor-pointer'
                  : 'bg-[#1D2229] text-[#6D7785] border border-white/8 cursor-not-allowed'
              }`}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Cari Lawan (Kunci {session.stake} 🪙)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
