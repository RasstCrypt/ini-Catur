import {
  AlertCircle,
  ArrowLeftRight,
  Home,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { GameMode, OnlineMatchMode } from '../../engine/ai';
import type {
  RankedOutcome,
  RankedPayoutBreakdown,
} from '../../engine/economyRating';
import type { MatchResult } from '../../engine/matchState';
import type { Color } from '../../engine/rules';
import { getTranslations } from '../../translations';
import type { AppLanguage } from '../../translations';

export interface OnlineMatchSummary {
  mode: OnlineMatchMode;
  breakdown: RankedPayoutBreakdown;
  newRating: number;
  newBalance: number;
  matchId: string;
  outcome: RankedOutcome;
  isSettlingCoins: boolean;
  serverRewardCoins: number | null;
  alreadyClaimed: boolean;
  coinSettlementError: string | null;
}

interface GameResultModalProps {
  result: MatchResult;
  gameMode: GameMode;
  nextFriendsColor?: Color;
  rankedSummary?: OnlineMatchSummary | null;
  language?: AppLanguage;
  onRetrySettleCoins?: () => void;
  onRestart: () => void;
  onFriendsRematch?: () => void;
  onFriendsNewRoom?: () => void;
  onBackToMenu: () => void;
}

export function GameResultModal({
  result,
  gameMode,
  nextFriendsColor,
  rankedSummary,
  language = 'id',
  onRetrySettleCoins,
  onRestart,
  onFriendsRematch,
  onFriendsNewRoom,
  onBackToMenu,
}: GameResultModalProps) {
  if (result.status === 'playing') return null;

  const t = getTranslations(language).matchResult;
  const locale = language === 'en' ? 'en-US' : 'id-ID';

  let kicker = t.kickerGameOver;
  let title = '';
  let detail = '';
  let accentClass = 'text-emerald-400';

  const colorLabel = (side: Color) => (side === 'w' ? t.whiteLabel : t.blackLabel);

  if (result.status === 'checkmate') {
    title = `${colorLabel(result.winner)} ${t.winSuffix}`;
    detail = t.checkmateDetail;
  } else if (result.status === 'timeout') {
    title = `${colorLabel(result.winner)} ${t.winSuffix}`;
    detail = t.timeoutDetail;
  } else if (result.status === 'resign') {
    title = `${colorLabel(result.winner)} ${t.winSuffix}`;
    detail = `${colorLabel(result.resignedBy)} ${t.resignDetailSuffix}`;
  } else if (result.status === 'disconnect_forfeit') {
    title = `${colorLabel(result.winner)} ${t.winSuffix}`;
    detail = `${colorLabel(result.disconnectedSide)} ${t.disconnectDetailSuffix}`;
  } else if (result.status === 'draw') {
    kicker =
      result.reason === 'draw_agreement' ? t.kickerAgreedDraw : t.kickerAutoDraw;
    title = t.drawTitle;
    detail =
      t.drawReasons[result.reason as keyof typeof t.drawReasons] ??
      t.drawFallbackDetail;
    accentClass = 'text-amber-300';
  } else if (result.status === 'cancelled') {
    kicker = t.kickerNeutral;
    title = t.cancelledTitle;
    detail = t.cancelledDetail;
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
          aria-label={t.backToMenuAria}
          title={t.backToMenuTitle}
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
              <span className="text-[#9AA4B2]">{t.casualModeLabel}</span>
              <span className="text-emerald-300 font-bold">{t.casualModeValue}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-white/8">
              <span className="text-[#9AA4B2]">{t.ratingChangeLabel}</span>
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
              {t.casualNote}
            </div>
          </div>
        )}

        {/* Ranked Server Coin & Rating Settlement Breakdown */}
        {gameMode === 'ranked' && rankedSummary && (
          <div className="mt-3.5 p-3 rounded-xl bg-[#13171C] border border-white/10 text-xs font-clock space-y-1.5 text-left">
            {rankedSummary.breakdown.stake > 0 && (
              <div className="flex justify-between">
                <span className="text-[#9AA4B2]">{t.stakeLabel}</span>
                <span className="text-white">{rankedSummary.breakdown.stake} 🪙</span>
              </div>
            )}

            <div className="flex justify-between items-center gap-2">
              <span className="text-[#9AA4B2]">{t.coinRewardLabel}</span>
              {rankedSummary.isSettlingCoins ? (
                <span className="text-amber-300 font-semibold inline-flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
                  <span>{t.settlingCoins}</span>
                </span>
              ) : rankedSummary.coinSettlementError ? (
                <span className="text-rose-300 font-semibold">—</span>
              ) : rankedSummary.alreadyClaimed ? (
                <span className="text-amber-300 font-bold">
                  {t.alreadyClaimedBadge}
                </span>
              ) : (
                <span
                  className={
                    (rankedSummary.serverRewardCoins ?? 0) > 0
                      ? 'text-emerald-300 font-bold'
                      : 'text-[#CBD5E1] font-bold'
                  }
                >
                  {(rankedSummary.serverRewardCoins ?? 0) > 0
                    ? `+${(rankedSummary.serverRewardCoins ?? 0).toLocaleString(locale)} 🪙`
                    : '0 🪙'}
                </span>
              )}
            </div>

            {rankedSummary.alreadyClaimed && (
              <div className="px-2 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/25 text-[10.5px] text-amber-200 font-sans leading-snug">
                {t.alreadyClaimedNotice}
              </div>
            )}

            {rankedSummary.coinSettlementError && (
              <div
                role="alert"
                className="px-2.5 py-2 rounded-lg bg-rose-500/12 border border-rose-400/35 text-[10.5px] text-rose-200 font-sans space-y-1.5"
              >
                <div className="flex items-start gap-1.5 leading-snug">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{rankedSummary.coinSettlementError}</span>
                </div>
                {onRetrySettleCoins && (
                  <button
                    type="button"
                    onClick={onRetrySettleCoins}
                    className="w-full min-h-[28px] rounded-md bg-rose-400/20 hover:bg-rose-400/30 border border-rose-300/30 text-[11px] font-bold text-rose-100 cursor-pointer transition-colors"
                  >
                    {t.retrySettleButton}
                  </button>
                )}
              </div>
            )}

            <div className="flex justify-between pt-1 border-t border-white/8">
              <span className="text-[#9AA4B2]">{t.ratingChangeLabel}</span>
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
              <span className="text-[#7D8794]">{t.finalBalanceLabel}</span>
              <span className="text-amber-300 font-bold">
                {rankedSummary.newBalance.toLocaleString(locale)} 🪙
              </span>
            </div>
          </div>
        )}

        {/* Friends Rematch Auto-Swap Info */}
        {gameMode === 'friends' && nextFriendsColor && (
          <div className="mt-3.5 p-3 rounded-xl bg-[#13171C] border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed">
            <div className="font-semibold flex items-center justify-center gap-1.5 text-emerald-300">
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.friendsRematchTitle}</span>
            </div>
            <p className="mt-1 text-[11px] text-[#CBD5E1]">
              {t.friendsNextColorPrefix}{' '}
              <strong className="text-white">
                {nextFriendsColor === 'w' ? t.whiteLabel : t.blackLabel}
              </strong>{' '}
              {t.friendsNextColorSuffix}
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
              <span>{t.friendsRematchButton}</span>
            </button>
            <button
              type="button"
              onClick={onFriendsNewRoom}
              className="w-full min-h-[38px] px-4 py-2 rounded-xl bg-[#262D35] hover:bg-[#313A45] border border-white/10 text-xs font-semibold text-[#E5E7EB] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.friendsNewRoomButton}</span>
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
                ? t.findRankedAgainButton
                : gameMode === 'casual'
                ? t.findCasualAgainButton
                : t.playAgainButton}
            </span>
          </button>
        )}

        <div className="mt-4 pt-2.5 border-t border-white/8 text-center text-[10px] text-[#7D8794]">
          {t.copyright}
        </div>
      </div>
    </div>
  );
}

