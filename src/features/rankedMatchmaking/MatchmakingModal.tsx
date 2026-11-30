import { AlertCircle, Coins, Home, Loader2, Lock, Swords, Trophy } from 'lucide-react';
import type { PlayerEconomyState } from '../../engine/economyRating';
import type { RankedMatchSession } from './types';

interface MatchmakingModalProps {
  economy: PlayerEconomyState;
  session: RankedMatchSession;
  onCancelSearch: () => void;
  onContinueExpandedSearch: () => void;
  onBackToMenu: () => void;
}

export function MatchmakingModal({
  economy,
  session,
  onCancelSearch,
  onContinueExpandedSearch,
  onBackToMenu,
}: MatchmakingModalProps) {
  const isRanked = session.onlineMode === 'ranked';
  const stakeLabel = isRanked ? `${session.stake} 🪙` : '0 🪙 (Gratis)';
  const hasErrorNotice = session.phase === 'disconnected_aborted' && Boolean(session.abortNotice);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mencari Lawan Online"
    >
      <div className="w-full max-w-[375px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3.5 max-h-[90dvh] overflow-y-auto">
        {/* Header with Mode Badge & Home button */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold tracking-wide inline-flex items-center gap-1.5 shrink-0 ${
                isRanked
                  ? 'bg-amber-400/15 border-amber-400/45 text-amber-300'
                  : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
              }`}
            >
              {isRanked ? (
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Swords className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isRanked ? 'RANKED' : 'CASUAL'}</span>
            </span>

            <span className="text-xs font-clock text-[#CBD5E1] truncate">
              Rating {economy.rating} · {session.timeMode}
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToMenu}
            aria-label="Kembali ke menu utama"
            title="Menu Utama"
            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2E3640] text-[#D0D7E0] hover:text-amber-300 cursor-pointer shrink-0"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Notice after disconnect / offline error during matchmaking */}
        {session.abortNotice && (
          <div className="px-3 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 leading-snug flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{session.abortNotice}</span>
          </div>
        )}

        {/* Coin Stake Info Banner */}
        <div
          className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-clock ${
            isRanked
              ? 'bg-amber-500/12 border-amber-400/40 text-amber-200'
              : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
          }`}
        >
          <span className="flex items-center gap-1.5 font-semibold">
            {isRanked ? (
              <Lock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            ) : (
              <Coins className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            )}
            <span>Taruhan: {stakeLabel}</span>
          </span>
          <span className="text-[11px] text-[#CBD5E1]">
            {isRanked ? 'Terkunci' : 'Tanpa Potongan'}
          </span>
        </div>

        {/* Searching / Timeout / Error Body */}
        {hasErrorNotice ? (
          <div className="p-4 rounded-xl bg-[#13171C] border border-red-500/30 text-center space-y-2">
            <div className="text-sm font-bold text-white">
              Pencarian Tidak Dapat Dilanjutkan
            </div>
            <p className="text-xs text-[#9AA4B2]">
              Kamu tetap dapat memainkan mode Offline (Play vs AI atau Play PvP 1 Perangkat).
            </p>
          </div>
        ) : session.phase === 'timeout_options' ? (
          <div className="p-4 rounded-xl bg-[#13171C] border border-amber-400/35 text-center space-y-2.5">
            <div className="text-sm font-bold text-white">
              Belum Menemukan Lawan (30 Detik)
            </div>
            <p className="text-xs text-[#9AA4B2]">
              Belum ada pemain lain di antrean {isRanked ? 'Ranked' : 'Casual'} ({stakeLabel}).
              Lanjutkan menunggu pemain sungguhan?
            </p>
            <button
              type="button"
              onClick={onContinueExpandedSearch}
              className="w-full min-h-[40px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-xs font-bold cursor-pointer"
            >
              Lanjut Cari Pemain Online
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#13171C] border border-white/8 text-center space-y-2">
            <Loader2
              className={`w-7 h-7 animate-spin mx-auto ${
                isRanked ? 'text-amber-300' : 'text-emerald-300'
              }`}
              aria-hidden="true"
            />
            <div className="text-sm font-bold text-white">
              Mencari Pemain Lain ({isRanked ? 'Ranked' : 'Casual'})...
            </div>
            <p className="text-xs text-[#9AA4B2] font-clock">
              Antrean Real-Time · Waktu cari: {session.elapsedSec}d
            </p>
            <p className="text-[11px] text-[#7D8794]">
              Menunggu pemain sungguhan lain masuk (tanpa bot)
            </p>
          </div>
        )}

        {/* Cancel / Back Button */}
        <button
          type="button"
          onClick={onCancelSearch}
          className="w-full min-h-[42px] rounded-xl bg-[#252B33] hover:bg-red-950/50 border border-white/10 hover:border-red-500/40 text-xs font-bold text-[#E5E7EB] cursor-pointer transition-colors"
        >
          {hasErrorNotice
            ? 'Kembali'
            : isRanked && economy.lockedAmount > 0
            ? 'Batalkan & Lepas Saldo Terkunci'
            : 'Batalkan'}
        </button>
      </div>
    </div>
  );
}
