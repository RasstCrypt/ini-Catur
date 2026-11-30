import { ArrowLeftRight, Home, Plus, RotateCcw } from 'lucide-react';
import type { GameMode } from '../../engine/ai';
import type { RankedPayoutBreakdown } from '../../engine/economyRating';
import type { MatchResult } from '../../engine/matchState';
import type { Color } from '../../engine/rules';

interface GameResultModalProps {
  result: MatchResult;
  gameMode: GameMode;
  nextFriendsColor?: Color;
  rankedSummary?: {
    breakdown: RankedPayoutBreakdown;
    newRating: number;
    newBalance: number;
  } | null;
  onRestart: () => void;
  onFriendsRematch?: () => void;
  onFriendsNewRoom?: () => void;
  onBackToMenu: () => void;
}

const DRAW_REASON_LABELS: Record<string, string> = {
  stalemate: 'Stalemate (tidak ada langkah legal dan Raja tidak dalam posisi skak).',
  insufficient_material: 'Materi tidak cukup untuk melakukan skakmat.',
  fifty_move: 'Aturan 50 langkah (100 ply tanpa langkah pion maupun tangkapan bidak).',
  threefold_repetition: 'Pengulangan posisi papan yang sama persis sebanyak 3 kali.',
  timeout_insufficient_material: 'Waktu habis, tetapi lawan tidak memiliki materi cukup untuk skakmat.',
  draw_agreement: 'Kedua pemain menyepakati tawaran remis.',
};

export function GameResultModal({
  result,
  gameMode,
  nextFriendsColor,
  rankedSummary,
  onRestart,
  onFriendsRematch,
  onFriendsNewRoom,
  onBackToMenu,
}: GameResultModalProps) {
  if (result.status === 'playing') return null;

  let kicker = 'Permainan Selesai';
  let title = '';
  let detail = '';
  let accentClass = 'text-emerald-400';

  if (result.status === 'checkmate') {
    const winnerLabel = result.winner === 'w' ? 'Putih' : 'Hitam';
    title = `${winnerLabel} Menang`;
    detail = 'Skakmat tercapai.';
  } else if (result.status === 'timeout') {
    const winnerLabel = result.winner === 'w' ? 'Putih' : 'Hitam';
    title = `${winnerLabel} Menang`;
    detail = 'Lawan kehabisan waktu pada jam permainan.';
  } else if (result.status === 'resign') {
    const winnerLabel = result.winner === 'w' ? 'Putih' : 'Hitam';
    const loserLabel = result.resignedBy === 'w' ? 'Putih' : 'Hitam';
    title = `${winnerLabel} Menang`;
    detail = `${loserLabel} menyatakan menyerah.`;
  } else if (result.status === 'disconnect_forfeit') {
    const winnerLabel = result.winner === 'w' ? 'Putih' : 'Hitam';
    const loserLabel = result.disconnectedSide === 'w' ? 'Putih' : 'Hitam';
    title = `${winnerLabel} Menang`;
    detail = `${loserLabel} terputus melewati batas 30 detik.`;
  } else if (result.status === 'draw') {
    kicker = result.reason === 'draw_agreement' ? 'Kesepakatan Bersama' : 'Hasil Seri Otomatis';
    title = 'Permainan Remis';
    detail = DRAW_REASON_LABELS[result.reason] ?? 'Permainan berakhir remis.';
    accentClass = 'text-amber-300';
  } else if (result.status === 'cancelled') {
    kicker = 'Hasil Netral';
    title = 'Pertandingan Dibatalkan';
    detail = 'Kedua pemain terputus lebih dari 30 detik.';
    accentClass = 'text-[#9AA4B2]';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="relative w-full max-w-[345px] max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#1D2228] border border-white/12 p-5 shadow-2xl text-center">
        <button
          type="button"
          onClick={onBackToMenu}
          aria-label="Kembali ke menu utama"
          title="Menu Utama"
          className="absolute top-3 right-3 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2E3640] text-[#D0D7E0] hover:text-amber-300 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <p className={`text-xs font-semibold uppercase tracking-wider px-8 ${accentClass}`}>
          {kicker}
        </p>
        <h2 className="text-xl font-bold text-white mt-1">{title}</h2>
        <p className="text-sm text-[#A6B0BD] mt-1.5 leading-relaxed">{detail}</p>

        {/* Casual Rating Summary (0 Coins, no Ranked Streak) */}
        {gameMode === 'casual' && rankedSummary && (
          <div className="mt-3.5 p-3 rounded-xl bg-[#13171C] border border-emerald-400/25 text-xs font-clock space-y-1.5 text-left">
            <div className="flex justify-between">
              <span className="text-[#9AA4B2]">Mode / Taruhan</span>
              <span className="text-emerald-300 font-bold">Casual · 0 🪙 (Gratis)</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-white/8">
              <span className="text-[#9AA4B2]">Perubahan Rating</span>
              <span
                className={
                  rankedSummary.breakdown.ratingDelta > 0
                    ? 'text-emerald-300 font-bold'
                    : rankedSummary.breakdown.ratingDelta < 0
                    ? 'text-red-300 font-bold'
                    : 'text-amber-300 font-bold'
                }
              >
                {rankedSummary.breakdown.ratingDelta >= 0
                  ? `+${rankedSummary.breakdown.ratingDelta}`
                  : rankedSummary.breakdown.ratingDelta}{' '}
                → {rankedSummary.newRating}
              </span>
            </div>
            <div className="text-[10.5px] text-[#8D96A3] pt-0.5">
              Statistik umum diperbarui · Streak Ranked tidak dihitung.
            </div>
          </div>
        )}

        {/* Ranked Coin & Rating Settlement Breakdown */}
        {gameMode === 'ranked' && rankedSummary && (
          <div className="mt-3.5 p-3 rounded-xl bg-[#13171C] border border-white/10 text-xs font-clock space-y-1.5 text-left">
            <div className="flex justify-between">
              <span className="text-[#9AA4B2]">Taruhan / Pool</span>
              <span className="text-white">
                {rankedSummary.breakdown.stake} 🪙 / {rankedSummary.breakdown.pool} 🪙
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9AA4B2]">Fee Platform (5%)</span>
              <span className="text-white">{rankedSummary.breakdown.fee} 🪙</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9AA4B2]">Koin Diterima</span>
              <span
                className={
                  rankedSummary.breakdown.netCoins > 0
                    ? 'text-emerald-300 font-bold'
                    : rankedSummary.breakdown.netCoins < 0
                    ? 'text-red-300 font-bold'
                    : 'text-amber-300 font-bold'
                }
              >
                {rankedSummary.breakdown.payout} 🪙 (
                {rankedSummary.breakdown.netCoins >= 0
                  ? `+${rankedSummary.breakdown.netCoins}`
                  : rankedSummary.breakdown.netCoins}{' '}
                net)
              </span>
            </div>
            <div className="flex justify-between pt-1 border-t border-white/8">
              <span className="text-[#9AA4B2]">Perubahan Rating</span>
              <span
                className={
                  rankedSummary.breakdown.ratingDelta > 0
                    ? 'text-emerald-300 font-bold'
                    : rankedSummary.breakdown.ratingDelta < 0
                    ? 'text-red-300 font-bold'
                    : 'text-amber-300 font-bold'
                }
              >
                {rankedSummary.breakdown.ratingDelta >= 0
                  ? `+${rankedSummary.breakdown.ratingDelta}`
                  : rankedSummary.breakdown.ratingDelta}{' '}
                → {rankedSummary.newRating}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-[#7D8794]">Saldo Akhir</span>
              <span className="text-amber-300 font-bold">{rankedSummary.newBalance} 🪙</span>
            </div>
          </div>
        )}

        {/* Friends Rematch Auto-Swap Info */}
        {gameMode === 'friends' && nextFriendsColor && (
          <div className="mt-3.5 p-3 rounded-xl bg-[#13171C] border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed">
            <div className="font-semibold flex items-center justify-center gap-1.5 text-emerald-300">
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rematch? Warna Ditukar Otomatis</span>
            </div>
            <p className="mt-1 text-[11px] text-[#CBD5E1]">
              Kamu Jadi{' '}
              <strong className="text-white">
                {nextFriendsColor === 'w' ? 'Putih' : 'Hitam'}
              </strong>{' '}
              di Game Berikutnya (0 🪙 · Tanpa Rating).
            </p>
          </div>
        )}

        {/* Action Buttons */}
        {gameMode === 'friends' && onFriendsRematch && onFriendsNewRoom ? (
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={onFriendsRematch}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              <span>Rematch (Tukar Otomatis)</span>
            </button>
            <button
              type="button"
              onClick={onFriendsNewRoom}
              className="w-full min-h-[38px] px-4 py-2 rounded-xl bg-[#262D35] hover:bg-[#313A45] border border-white/10 text-xs font-semibold text-[#E5E7EB] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Buat Room Baru</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onRestart}
            className="mt-5 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A] text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>
              {gameMode === 'ranked'
                ? 'Cari Lawan Ranked Lagi'
                : gameMode === 'casual'
                ? 'Cari Lawan Casual Lagi'
                : 'Main Lagi'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
