import { Award, Crown, RefreshCw, Trophy, WifiOff, X } from 'lucide-react';
import {
  resolveOpponentLegendDisplay,
  resolvePlayerNameDisplay,
} from './index';
import type { ProfileProgressionState } from './types';
import { StyledPlayerName } from './StyledPlayerName';
import type { PlayerRow } from '../../lib/supabase';

interface LeaderboardModalProps {
  loading: boolean;
  error: string | null;
  topPlayers: PlayerRow[];
  currentPlayerEntry: PlayerRow | null;
  currentPlayerRank: number | null;
  profile: ProfileProgressionState;
  rating: number;
  nowMs: number;
  onRefresh: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  loading,
  error,
  topPlayers,
  currentPlayerEntry,
  currentPlayerRank,
  profile,
  rating,
  nowMs,
  onRefresh,
  onClose,
}: LeaderboardModalProps) {
  const localNameDisplay = resolvePlayerNameDisplay({
    rating,
    profile,
    nowMs,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label="Leaderboard Global"
    >
      <div className="w-full max-w-[400px] max-h-[88dvh] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>Leaderboard Global</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2]">
              Top 50 Pemain Rating Tertinggi
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Muat ulang leaderboard"
              title="Refresh"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#303843] text-[#D0D7E0] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin text-amber-300' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup leaderboard"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#303843] text-[#D0D7E0] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Current Player Rank Summary Card */}
        <div className="p-2.5 rounded-xl bg-[#13171C] border border-amber-400/35 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="min-w-[38px] h-8 px-1.5 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center font-clock text-xs font-extrabold text-amber-300 shrink-0">
              {currentPlayerRank ? `#${currentPlayerRank}` : '#-'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight truncate">
                <StyledPlayerName name={profile.playerName} display={localNameDisplay} />
              </div>
              <div className="text-[10.5px] text-[#9AA4B2] font-clock truncate">
                {profile.playerId} · {currentPlayerEntry?.wins ?? profile.stats.wins}M{' '}
                {currentPlayerEntry?.losses ?? profile.stats.losses}K{' '}
                {currentPlayerEntry?.draws ?? profile.stats.draws}S
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs font-clock font-extrabold text-amber-300">
              {currentPlayerEntry?.rating ?? rating}
            </div>
            <div className="text-[10px] text-[#8D96A3]">Rating Kamu</div>
          </div>
        </div>

        {/* Body List */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
          {loading && topPlayers.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#9AA4B2]">
              Memuat peringkat global...
            </div>
          ) : error ? (
            <div className="py-8 px-3 rounded-xl bg-[#13171C] border border-white/8 text-center space-y-2">
              <WifiOff className="w-6 h-6 text-[#7D8794] mx-auto" aria-hidden="true" />
              <p className="text-xs text-[#CBD5E1] leading-relaxed">{error}</p>
            </div>
          ) : topPlayers.length === 0 ? (
            <div className="py-8 px-3 rounded-xl bg-[#13171C] border border-white/8 text-center text-xs text-[#9AA4B2]">
              Belum ada pemain terdaftar di Leaderboard.
            </div>
          ) : (
            topPlayers.map((player, index) => {
              const rank = index + 1;
              const isSelf = player.player_id === profile.playerId;
              const isLegend = player.legend_permanent || player.rating >= 2700;
              const nameDisplay = isSelf
                ? localNameDisplay
                : resolveOpponentLegendDisplay({
                    opponentRating: isLegend ? Math.max(2700, player.rating) : player.rating,
                    disableOpponentRgb: profile.displaySettings.disableOpponentRgb,
                  });

              return (
                <div
                  key={player.player_id}
                  className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                    isSelf
                      ? 'bg-amber-400/12 border-amber-400/45'
                      : 'bg-[#13171C] border-white/8'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-clock text-[11px] font-extrabold shrink-0 ${
                        rank === 1
                          ? 'bg-amber-400 text-[#14171A]'
                          : rank === 2
                          ? 'bg-slate-300 text-[#14171A]'
                          : rank === 3
                          ? 'bg-amber-700/80 text-white'
                          : 'bg-[#1D232B] text-[#9AA4B2]'
                      }`}
                    >
                      {rank <= 3 ? (
                        <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        rank
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-1 min-w-0">
                        <StyledPlayerName name={player.username} display={nameDisplay} />
                        {isSelf && (
                          <span className="text-[10px] font-bold text-amber-300 shrink-0">
                            (Kamu)
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#8D96A3] flex items-center gap-1.5 truncate">
                        <span className="inline-flex items-center gap-0.5 text-[#A6B0BD]">
                          <Award className="w-2.5 h-2.5 text-amber-300/80" aria-hidden="true" />
                          {player.active_title || 'NEWBIE'}
                        </span>
                        <span className="font-clock">
                          · {player.wins}M/{player.losses}K/{player.draws}S
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-clock">
                    <div className="text-xs font-extrabold text-amber-300">
                      {player.rating}
                    </div>
                    {player.ranked_win_streak > 0 && (
                      <div className="text-[10px] text-emerald-300">
                        🔥{player.ranked_win_streak}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
