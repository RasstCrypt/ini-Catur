import { Award, Coins, Crown, RefreshCw, Star, Trophy, WifiOff, X } from 'lucide-react';
import type { LeaderboardEntryRow, LeaderboardSortBy } from '../../lib/supabase';
import { getTranslations } from '../../translations';
import type { AppLanguage } from '../../translations';
import {
  resolveOpponentLegendDisplay,
  resolvePlayerNameDisplay,
} from './index';
import { StyledPlayerName } from './StyledPlayerName';
import type { ProfileProgressionState } from './types';

interface LeaderboardModalProps {
  sortBy: LeaderboardSortBy;
  loading: boolean;
  error: string | null;
  topPlayers: LeaderboardEntryRow[];
  currentPlayerEntry: LeaderboardEntryRow | null;
  currentPlayerRank: number | null;
  profile: ProfileProgressionState;
  rating: number;
  nowMs: number;
  language?: AppLanguage;
  onChangeSortBy: (sortBy: LeaderboardSortBy) => void;
  onRefresh: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  sortBy,
  loading,
  error,
  topPlayers,
  currentPlayerEntry,
  currentPlayerRank,
  profile,
  rating,
  nowMs,
  language = 'id',
  onChangeSortBy,
  onRefresh,
  onClose,
}: LeaderboardModalProps) {
  const t = getTranslations(language).leaderboard;
  const locale = language === 'en' ? 'en-US' : 'id-ID';

  const localNameDisplay = resolvePlayerNameDisplay({
    rating,
    profile,
    nowMs,
  });

  const resolvedSelfRank = currentPlayerRank ?? currentPlayerEntry?.rank ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <div className="w-full max-w-[400px] max-h-[88dvh] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>{t.title}</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2]">
              {sortBy === 'rating' ? t.subtitleRating : t.subtitleCoins}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t.refreshAria}
              title={t.refreshTitle}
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
              aria-label={t.closeAria}
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#303843] text-[#D0D7E0] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sort Tab Switcher: Rating | Koin */}
        <div
          role="tablist"
          aria-label={t.title}
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#13171C] border border-white/10 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sortBy === 'rating'}
            onClick={() => onChangeSortBy('rating')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              sortBy === 'rating'
                ? 'bg-amber-400 text-[#14171A] font-extrabold shadow-sm'
                : 'text-[#9AA4B2] hover:text-white hover:bg-white/5'
            }`}
          >
            <Star className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.tabs.rating}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sortBy === 'coins'}
            onClick={() => onChangeSortBy('coins')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              sortBy === 'coins'
                ? 'bg-amber-400 text-[#14171A] font-extrabold shadow-sm'
                : 'text-[#9AA4B2] hover:text-white hover:bg-white/5'
            }`}
          >
            <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.tabs.coins}</span>
          </button>
        </div>

        {/* Current Player Rank Summary Banner (shown when active player is detected) */}
        {currentPlayerEntry && (
          <div className="p-2.5 rounded-xl bg-[#13171C] border border-amber-400/35 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="min-w-[38px] h-8 px-1.5 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center font-clock text-xs font-extrabold text-amber-300 shrink-0">
                {resolvedSelfRank ? `#${resolvedSelfRank}` : '#-'}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wide text-amber-300/90 leading-tight">
                  {t.yourRankTitle}
                </div>
                <div className="text-xs font-bold leading-tight truncate">
                  <StyledPlayerName
                    name={currentPlayerEntry.username}
                    display={localNameDisplay}
                  />
                </div>
                <div className="text-[10.5px] text-[#9AA4B2] font-clock truncate">
                  {currentPlayerEntry.player_id} · {currentPlayerEntry.wins}
                  {t.winShort} {currentPlayerEntry.losses}
                  {t.lossShort} {currentPlayerEntry.draws}
                  {t.drawShort}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0 font-clock">
              {sortBy === 'rating' ? (
                <>
                  <div className="text-xs font-extrabold text-amber-300">
                    {currentPlayerEntry.rating}
                  </div>
                  <div className="text-[10px] text-[#8D96A3] inline-flex items-center justify-end gap-0.5">
                    <Coins className="w-2.5 h-2.5 text-amber-300/75" aria-hidden="true" />
                    <span>
                      {currentPlayerEntry.coins.toLocaleString(locale)} {t.coinsUnit}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs font-extrabold text-amber-300 inline-flex items-center justify-end gap-1">
                    <Coins className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{currentPlayerEntry.coins.toLocaleString(locale)}</span>
                  </div>
                  <div className="text-[10px] text-[#8D96A3]">
                    {t.ratingLabel} {currentPlayerEntry.rating}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Body List */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
          {loading && topPlayers.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-center text-xs text-[#9AA4B2]">
              <RefreshCw
                className="w-5 h-5 animate-spin text-amber-300"
                aria-hidden="true"
              />
              <span>{t.loading}</span>
            </div>
          ) : error ? (
            <div className="py-8 px-3 rounded-xl bg-[#13171C] border border-white/8 text-center space-y-2.5">
              <WifiOff className="w-6 h-6 text-[#7D8794] mx-auto" aria-hidden="true" />
              <p className="text-xs text-[#CBD5E1] leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={onRefresh}
                className="min-h-[32px] px-3 rounded-lg bg-[#252B33] hover:bg-[#303843] border border-white/10 text-[11px] font-bold text-white cursor-pointer"
              >
                {t.retry}
              </button>
            </div>
          ) : topPlayers.length === 0 ? (
            <div className="py-8 px-3 rounded-xl bg-[#13171C] border border-white/8 text-center text-xs text-[#9AA4B2]">
              {t.empty}
            </div>
          ) : (
            topPlayers.map((player, index) => {
              const rank = player.rank || index + 1;
              const isSelf =
                player.is_current_user || player.player_id === profile.playerId;
              const isLegend =
                player.active_title === 'LEGEND' || player.rating >= 2700;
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
                      ? 'bg-amber-400/12 border-amber-400/45 ring-1 ring-amber-400/25'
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
                            {t.youTag}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#8D96A3] flex items-center gap-1.5 truncate">
                        <span className="inline-flex items-center gap-0.5 text-[#A6B0BD]">
                          <Award
                            className="w-2.5 h-2.5 text-amber-300/80"
                            aria-hidden="true"
                          />
                          {player.active_title || t.defaultTitle}
                        </span>
                        <span className="font-clock">
                          · {player.wins}
                          {t.winShort}/{player.losses}
                          {t.lossShort}/{player.draws}
                          {t.drawShort}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-clock">
                    {sortBy === 'rating' ? (
                      <>
                        <div className="text-xs font-extrabold text-amber-300 leading-tight">
                          {player.rating}
                        </div>
                        <div className="text-[10px] text-[#9AA4B2] inline-flex items-center justify-end gap-0.5 leading-tight">
                          <Coins
                            className="w-2.5 h-2.5 text-amber-300/75"
                            aria-hidden="true"
                          />
                          <span>{player.coins.toLocaleString(locale)}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-xs font-extrabold text-amber-300 inline-flex items-center justify-end gap-1 leading-tight">
                          <Coins className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{player.coins.toLocaleString(locale)}</span>
                        </div>
                        <div className="text-[10px] text-[#9AA4B2] leading-tight">
                          {t.ratingLabel} {player.rating}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Minimalist Footer Copyright */}
        <div className="pt-1 border-t border-white/8 text-center text-[10px] text-[#7D8794] shrink-0">
          {t.copyright}
        </div>
      </div>
    </div>
  );
}
