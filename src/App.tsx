import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameArenaView } from './components/game/GameArenaView';
import { AppModals } from './components/modals/AppModals';
import type { OnlineMatchSummary } from './components/modals/GameResultModal';
import { BOT_PROFILES, moveToUci } from './engine/ai';
import type { BotLevel, GameMode, OnlineMatchMode } from './engine/ai';
import {
  advanceDisconnectTimers,
  createInitialDisconnectState,
} from './engine/disconnectTimer';
import type { DisconnectManagerState } from './engine/disconnectTimer';
import {
  calculateNextRating,
  calculateRankedPayout,
  canAffordRankedStake,
  lockStakeBalance,
  releaseLockedStakeOnCancel,
  settleOnlineMatchEconomy,
} from './engine/economyRating';
import type {
  RankedStake,
  RankedTimeControlId,
} from './engine/economyRating';
import {
  DRAW_OFFER_TIMEOUT_SEC,
  applyDrawRejectionCooldown,
  canOfferDraw,
  createAgreedDrawResult,
  createInitialDrawCooldowns,
  createInitialMoveCounts,
  createResignResult,
  getRemainingDrawCooldown,
  mapMatchResultToOutcome,
} from './engine/matchState';
import type {
  DrawCooldownState,
  DrawOfferState,
  MatchResult,
  MoveCountByColor,
  ResignConfirmState,
} from './engine/matchState';
import {
  TIME_CONTROLS,
  applyMoveToState,
  createInitialGameState,
  gameStateToFen,
  getLegalMovesFrom,
  opponentOf,
} from './engine/rules';
import type {
  Color,
  GameState,
  LegalMove,
  PendingPromotion,
  PromotionPieceType,
  Square,
  TimeControlId,
} from './engine/rules';
import {
  advanceFriendsRoomTimers,
  getNextRematchLocalColor,
} from './features/friendsLobby';
import type { FriendsRoom } from './features/friendsLobby';
import { HomeScreen } from './features/homeQueueEconomy/HomeScreen';
import {
  getEffectiveActiveTitle,
  recordMatchStats,
  resolveOpponentLegendDisplay,
  resolvePlayerNameDisplay,
} from './features/profileProgression';
import type { ProfileProgressionState } from './features/profileProgression';
import { StyledPlayerName } from './features/profileProgression/StyledPlayerName';
import {
  abortMatchmakingOnDisconnect,
  advanceRankedSearchElapsed,
  continueExpandedSearch,
  createIdleRankedSession,
  enterVsScreen,
  startRankedSearchSession,
} from './features/rankedMatchmaking';
import type { RankedMatchSession } from './features/rankedMatchmaking';
import { useAiAndWniChat } from './hooks/useAiAndWniChat';
import { useLeaderboard } from './hooks/useLeaderboard';
import { useMatchClock } from './hooks/useMatchClock';
import { useOnlineMatchRealtime } from './hooks/useOnlineMatchRealtime';
import { usePlayerProgression } from './hooks/usePlayerProgression';
import { useQuickChat } from './hooks/useQuickChat';
import type { OnlineMatchRow } from './lib/supabase';
import {
  cancelFriendOnlineRoom,
  cancelMatchmakingQueue,
  createFriendOnlineRoom,
  fetchMyQueueStatus,
  fetchOnlineMatchById,
  fetchPlayerById,
  joinFriendOnlineRoom,
  pushOnlineMatchFinish,
  pushOnlineMatchMove,
  rematchFriendOnlineRoom,
  searchOrJoinOnlineMatch,
  settleMatchCoins,
  subscribeToMatchmakingQueue,
  syncPlayerProfile,
  updateFriendRoomTimeControl,
} from './lib/supabaseService';
import type { OnlineBroadcastEvent, SettleMatchOutcome } from './lib/supabaseService';
import { getTranslations } from './translations';
import { playChessSound } from './utils/sound';

interface ResetMatchConfig {
  mode?: GameMode;
  botLevel?: BotLevel;
  humanColor?: Color;
  timeMode?: TimeControlId;
  easyAutoPromoteQueen?: boolean;
  wniChatEnabled?: boolean;
}

function generateUniqueMatchSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `match_${crypto.randomUUID()}`;
  }
  return `match_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  // Active Screen & Modals
  const [activeScreen, setActiveScreen] = useState<'home' | 'game'>('home');
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  // Tahap 5 Persisted Progression, Cosmetics, Popups & Supabase Startup Sync
  const {
    economy,
    setEconomy,
    profile,
    setProfile,
    inventory,
    shopAds,
    wniChatEnabled,
    setWniChatEnabled,
    effectiveNowMs,
    todayWibDate,
    vipActive,
    legendActive,
    equippedBoard,
    equippedPiece,
    equippedTheme,
    checkInStatus,
    isClaimingCheckIn,
    checkInError,
    lastClaimedCheckInReward,
    clearCheckInError,
    buyingItemId,
    shopError,
    shopNotice,
    clearShopFeedback,
    homePopupQueue,
    adWatchPurpose,
    setAdWatchPurpose,
    appUpdateInfo,
    setAppUpdateInfo,
    setDismissedSafetyNetThisVisit,
    setDismissedCheckInThisVisit,
    resetHomeVisitNotices,
    handleBuyCosmetic,
    handleEquipCosmetic,
    handleActivateOrExtendVip,
    handleBuySupporter,
    handleCompleteAdWatch,
    handleClaimWelcome,
    handleClaimDailyCheckIn,
  } = usePlayerProgression();

  // Global Leaderboard
  const {
    isLeaderboardOpen,
    setIsLeaderboardOpen,
    leaderboardSortBy,
    leaderboardLoading,
    leaderboardError,
    leaderboardTopPlayers,
    leaderboardSelfEntry,
    leaderboardSelfRank,
    handleLoadLeaderboard,
    handleOpenLeaderboard,
    handleChangeLeaderboardSort,
  } = useLeaderboard(profile, economy.rating);

  // Mode & AI configuration (Tahap 3)
  const [gameMode, setGameMode] = useState<GameMode>('vs_ai');
  const [botLevel, setBotLevel] = useState<BotLevel>('wni');
  const [humanColor, setHumanColor] = useState<Color>('w');
  const [easyAutoPromoteQueen, setEasyAutoPromoteQueen] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);

  // Tahap 1 core game state
  const [timeMode, setTimeMode] = useState<TimeControlId>('10+2');
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [moveHistoryUci, setMoveHistoryUci] = useState<string[]>([]);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);

  // Tahap 2 match state & disconnect timer
  const [overrideResult, setOverrideResult] = useState<MatchResult | null>(null);
  const [moveCounts, setMoveCounts] = useState<MoveCountByColor>(() => createInitialMoveCounts());
  const [drawCooldownUntilMove, setDrawCooldownUntilMove] = useState<DrawCooldownState>(() =>
    createInitialDrawCooldowns()
  );
  const [drawOffer, setDrawOffer] = useState<DrawOfferState | null>(null);
  const [resignConfirm, setResignConfirm] = useState<ResignConfirmState | null>(null);
  const [disconnectState, setDisconnectState] = useState<DisconnectManagerState>(() =>
    createInitialDisconnectState()
  );

  // Tahap 4 & Supabase Realtime: Friends Lobby, Ranked/Casual Matchmaking
  const [friendsRoom, setFriendsRoom] = useState<FriendsRoom | null>(null);
  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false);
  const [isFriendsBusy, setIsFriendsBusy] = useState(false);
  const [friendsNotice, setFriendsNotice] = useState<string | null>(null);

  const [matchSessionId, setMatchSessionId] = useState<string>(() =>
    generateUniqueMatchSessionId()
  );
  const [onlineMatchId, setOnlineMatchId] = useState<string | null>(null);
  const [onlineMatchRow, setOnlineMatchRow] = useState<OnlineMatchRow | null>(null);
  const [friendOpponentMeta, setFriendOpponentMeta] = useState<{
    name: string;
    rating: number;
    legendPermanent: boolean;
  } | null>(null);

  const [rankedSession, setRankedSession] = useState<RankedMatchSession>(() =>
    createIdleRankedSession(10, '10+2', 'ranked')
  );
  const [isOnlineModeSelectOpen, setIsOnlineModeSelectOpen] = useState(false);
  const [isMatchmakingOpen, setIsMatchmakingOpen] = useState(false);
  const [rankedSummary, setRankedSummary] = useState<OnlineMatchSummary | null>(null);
  const [isRankedExitConfirmOpen, setIsRankedExitConfirmOpen] = useState(false);

  // Shared refs for async callbacks, Realtime listeners, and clock ticks
  const rankedSettledRef = useRef(false);
  const nonRankedSettledRef = useRef(false);
  const matchSessionIdRef = useRef(matchSessionId);
  matchSessionIdRef.current = matchSessionId;
  const settledCoinMatchIdsRef = useRef<Set<string>>(new Set());
  const settlingCoinMatchIdRef = useRef<string | null>(null);
  const opponentLastSeenLocalMsRef = useRef<number>(Date.now());
  const prevOpponentServerSeenRef = useRef<string | null>(null);
  const matchBroadcastRef = useRef<((event: OnlineBroadcastEvent) => void) | null>(null);
  const searchActiveRef = useRef(false);
  const botJustCapturedRef = useRef(false);
  const resetMatchRef = useRef<(nextConfig?: ResetMatchConfig) => void>(() => {});

  const activeScreenRef = useRef(activeScreen);
  activeScreenRef.current = activeScreen;

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const timeModeRef = useRef(timeMode);
  timeModeRef.current = timeMode;

  const overrideResultRef = useRef(overrideResult);
  overrideResultRef.current = overrideResult;

  const moveCountsRef = useRef(moveCounts);
  moveCountsRef.current = moveCounts;

  const localPlayer: Color =
    gameMode === 'vs_ai' ||
    gameMode === 'friends' ||
    gameMode === 'casual' ||
    gameMode === 'ranked'
      ? humanColor
      : 'w';
  const botColor: Color = opponentOf(localPlayer);

  const localPlayerRef = useRef(localPlayer);
  localPlayerRef.current = localPlayer;

  const botColorRef = useRef(botColor);
  botColorRef.current = botColor;

  const isOnlineRealtimeMatch =
    Boolean(onlineMatchId) &&
    (gameMode === 'casual' || gameMode === 'ranked' || gameMode === 'friends');

  const effectiveResult: MatchResult = overrideResult ?? gameState.result;
  const isUnlimited = TIME_CONTROLS[timeMode].initialMs === null;
  const isPlaying = effectiveResult.status === 'playing';
  const isWniActive = gameMode === 'vs_ai' && botLevel === 'wni';

  const isInBoardPlay =
    activeScreen === 'game' &&
    isPlaying &&
    !isSetupOpen &&
    rankedSession.phase !== 'vs_screen' &&
    rankedSession.phase !== 'searching' &&
    rankedSession.phase !== 'timeout_options';

  const handleTimeoutApply = useCallback((nextState: GameState) => {
    setGameState(nextState);
  }, []);

  // Isolated 100ms chess clock store & timeout handler
  const { subscribeClockTime, getClockTimeMs, updateClockSide, resetClocks } = useMatchClock({
    initialMs: TIME_CONTROLS[timeMode].initialMs,
    isInBoardPlay,
    isUnlimited,
    pendingPromotion,
    turn: gameState.turn,
    gameStateRef,
    overrideResultRef,
    isOnlineRealtimeMatch,
    onlineMatchId,
    playerId: profile.playerId,
    onTimeoutApply: handleTimeoutApply,
  });

  // Quick Chat state, cooldowns, bubbles & mute toggle
  const {
    isChatOpen,
    setIsChatOpen,
    chatBubbles,
    isOpponentMuted,
    isOpponentMutedRef,
    localQuota,
    chatCooldownSec,
    chatRemainingQuota,
    sendQuickChat,
    handleIncomingChatBroadcast,
    resetQuickChat,
    handleToggleOpponentMute,
  } = useQuickChat({
    isPlaying,
    localPlayer,
    botColor,
    isOnlineRealtimeMatch,
    matchBroadcastRef,
  });

  // Real-time online match subscription, Presence disconnect detection & Broadcast handling
  useOnlineMatchRealtime({
    onlineMatchId,
    playerId: profile.playerId,
    activeScreen,
    isPlaying,
    isOnlineRealtimeMatch,
    localPlayer,
    activeScreenRef,
    gameStateRef,
    timeModeRef,
    overrideResultRef,
    moveCountsRef,
    localPlayerRef,
    isOpponentMutedRef,
    resetMatchRef,
    matchBroadcastRef,
    opponentLastSeenLocalMsRef,
    prevOpponentServerSeenRef,
    setOnlineMatchRow,
    setOnlineMatchId,
    setFriendOpponentMeta,
    setFriendsRoom,
    setIsFriendsModalOpen,
    setFriendsNotice,
    setActiveScreen,
    updateClockSide,
    setMoveCounts,
    setGameState,
    setSelectedSquare,
    setPendingPromotion,
    setOverrideResult,
    setDrawOffer,
    setDrawCooldownUntilMove,
    setDisconnectState,
    onIncomingChat: handleIncomingChatBroadcast,
  });

  const legalMoves = useMemo<LegalMove[]>(() => {
    if (!selectedSquare || !isPlaying || pendingPromotion) return [];
    if (gameMode === 'vs_ai' && gameState.turn === botColor) return [];
    if (isOnlineRealtimeMatch && gameState.turn !== localPlayer) return [];
    return getLegalMovesFrom(gameState, selectedSquare.row, selectedSquare.col);
  }, [
    gameState,
    selectedSquare,
    isPlaying,
    pendingPromotion,
    gameMode,
    botColor,
    isOnlineRealtimeMatch,
    localPlayer,
  ]);

  const commitMove = useCallback(
    (move: LegalMove, promotionPiece: PromotionPieceType = 'q', fromRemote = false) => {
      const current = gameStateRef.current;
      if (current.result.status !== 'playing') return;

      const movingColor = current.turn;
      const nextState = applyMoveToState(current, move, promotionPiece);
      const cfg = TIME_CONTROLS[timeModeRef.current];

      if (movingColor === botColorRef.current) {
        botJustCapturedRef.current = Boolean(move.captured);
      }

      if (cfg.initialMs !== null && cfg.incrementMs > 0 && nextState.result.status === 'playing') {
        updateClockSide(movingColor, (prev) => (prev !== null ? prev + cfg.incrementMs : null));
      }

      setMoveHistoryUci((prev) => [...prev, moveToUci(move)]);
      setMoveCounts((prev) => ({
        ...prev,
        [movingColor]: prev[movingColor] + 1,
      }));
      setGameState(nextState);
      setSelectedSquare(null);
      setPendingPromotion(null);

      if (nextState.result.status !== 'playing') {
        playChessSound('end');
      } else if (nextState.inCheck) {
        playChessSound('check');
      } else if (move.isPromotion) {
        playChessSound('promote');
      } else if (move.captured) {
        playChessSound('capture');
      } else {
        playChessSound('move');
      }

      // Sync move immediately to Supabase online_matches if this is a local move in an online game
      if (!fromRemote && isOnlineRealtimeMatch && onlineMatchId) {
        const nextResult: MatchResult = nextState.result;
        void pushOnlineMatchMove({
          matchId: onlineMatchId,
          playerId: profile.playerId,
          fen: gameStateToFen(nextState),
          lastMove: { from: move.from, to: move.to },
          turn: nextState.turn,
          result: nextResult,
        });
      }
    },
    [isOnlineRealtimeMatch, onlineMatchId, profile.playerId, updateClockSide]
  );

  // Vs AI Web Worker, WNI periodic/closing chat, AI draw response & end-of-match UI cleanup
  const {
    isAiThinking,
    wniBubbleText,
    setWniBubbleText,
    resultModalDelayed,
    resetAiAndWniState,
  } = useAiAndWniChat({
    activeScreen,
    gameMode,
    botLevel,
    botColor,
    localPlayer,
    isPlaying,
    isSetupOpen,
    isWniActive,
    wniChatEnabled,
    pendingPromotion,
    gameState,
    gameStateRef,
    botJustCapturedRef,
    effectiveResult,
    moveHistoryUci,
    drawOffer,
    moveCounts,
    commitMove,
    setDrawOffer,
    setDrawCooldownUntilMove,
    setOverrideResult,
    setResignConfirm,
    setIsChatOpen,
    setIsRankedExitConfirmOpen,
  });

  const resetMatch = useCallback(
    (nextConfig?: ResetMatchConfig) => {
      const targetMode = nextConfig?.mode ?? gameMode;
      const targetBot = nextConfig?.botLevel ?? botLevel;
      const targetHumanColor = nextConfig?.humanColor ?? humanColor;
      const targetTime = nextConfig?.timeMode ?? timeMode;
      const targetEasyPromo = nextConfig?.easyAutoPromoteQueen ?? easyAutoPromoteQueen;
      const targetWniChat = nextConfig?.wniChatEnabled ?? wniChatEnabled;

      const cfg = TIME_CONTROLS[targetTime];

      setGameMode(targetMode);
      setBotLevel(targetBot);
      setHumanColor(targetHumanColor);
      setTimeMode(targetTime);
      setEasyAutoPromoteQueen(targetEasyPromo);
      setWniChatEnabled(targetWniChat);

      setGameState(createInitialGameState());
      setMoveHistoryUci([]);
      setSelectedSquare(null);
      setPendingPromotion(null);
      resetClocks(cfg.initialMs);

      setOverrideResult(null);
      setMoveCounts(createInitialMoveCounts());
      setDrawCooldownUntilMove(createInitialDrawCooldowns());
      setDrawOffer(null);
      setResignConfirm(null);
      setDisconnectState(createInitialDisconnectState());
      resetQuickChat();
      resetAiAndWniState();

      const nextSessionId = generateUniqueMatchSessionId();
      setMatchSessionId(nextSessionId);
      matchSessionIdRef.current = nextSessionId;

      nonRankedSettledRef.current = false;

      if (targetMode !== 'ranked') {
        setRankedSummary(null);
        rankedSettledRef.current = false;
      }
    },
    [
      gameMode,
      botLevel,
      humanColor,
      timeMode,
      easyAutoPromoteQueen,
      wniChatEnabled,
      setWniChatEnabled,
      resetClocks,
      resetQuickChat,
      resetAiAndWniState,
    ]
  );

  resetMatchRef.current = resetMatch;

  const settleRankedCoinsOnServer = useCallback(
    async ({
      matchId,
      outcome,
      ratingAfterMatch,
    }: {
      matchId: string;
      outcome: SettleMatchOutcome;
      ratingAfterMatch: number;
    }) => {
      if (
        settledCoinMatchIdsRef.current.has(matchId) ||
        settlingCoinMatchIdRef.current === matchId
      ) {
        return;
      }

      settlingCoinMatchIdRef.current = matchId;
      setRankedSummary((prev) =>
        prev && prev.matchId === matchId
          ? { ...prev, isSettlingCoins: true, coinSettlementError: null }
          : prev
      );

      try {
        const res = await settleMatchCoins({
          profile,
          rating: ratingAfterMatch,
          matchId,
          outcome,
        });

        if (res.ok && typeof res.coins === 'number') {
          settledCoinMatchIdsRef.current.add(matchId);
          setEconomy((prev) => ({
            ...prev,
            balance: res.coins!,
            lockedAmount: 0,
          }));
          setRankedSummary((prev) =>
            prev && prev.matchId === matchId
              ? {
                  ...prev,
                  newBalance: res.coins!,
                  serverRewardCoins: res.reward ?? 0,
                  alreadyClaimed: Boolean(res.alreadyClaimed),
                  isSettlingCoins: false,
                  coinSettlementError: null,
                }
              : prev
          );
          return;
        }

        const fallbackError = getTranslations().matchResult.errors.generic;
        setRankedSummary((prev) =>
          prev && prev.matchId === matchId
            ? {
                ...prev,
                isSettlingCoins: false,
                coinSettlementError: res.error ?? fallbackError,
              }
            : prev
        );
      } finally {
        if (settlingCoinMatchIdRef.current === matchId) {
          settlingCoinMatchIdRef.current = null;
        }
      }
    },
    [profile, setEconomy]
  );

  const handleRetrySettleCoins = useCallback(() => {
    if (
      !rankedSummary ||
      rankedSummary.mode !== 'ranked' ||
      rankedSummary.outcome === 'cancelled' ||
      rankedSummary.isSettlingCoins
    ) {
      return;
    }
    void settleRankedCoinsOnServer({
      matchId: rankedSummary.matchId,
      outcome: rankedSummary.outcome,
      ratingAfterMatch: rankedSummary.newRating,
    });
  }, [rankedSummary, settleRankedCoinsOnServer]);

  // Settle Online (Casual & Ranked) rating, stats & server coin rewards when match finishes
  useEffect(() => {
    if ((gameMode !== 'ranked' && gameMode !== 'casual') || isPlaying || rankedSettledRef.current) {
      return;
    }

    rankedSettledRef.current = true;
    const isRankedMode = gameMode === 'ranked';
    const outcome = mapMatchResultToOutcome(effectiveResult, localPlayer);
    const activeMatchId = onlineMatchId ?? matchSessionIdRef.current;

    if (!isRankedMode) {
      const settled = settleOnlineMatchEconomy(economy, 'casual', rankedSession.stake, outcome);
      const updatedProfile = recordMatchStats(profile, {
        outcome,
        isRanked: false,
        newRating: settled.economy.rating,
      });

      setEconomy(settled.economy);
      setProfile(updatedProfile);
      setRankedSummary({
        mode: 'casual',
        breakdown: settled.breakdown,
        newRating: settled.economy.rating,
        newBalance: settled.economy.balance,
        matchId: activeMatchId,
        outcome,
        isSettlingCoins: false,
        serverRewardCoins: 0,
        alreadyClaimed: false,
        coinSettlementError: null,
      });
      setRankedSession((prev) => ({ ...prev, phase: 'idle' }));
      void syncPlayerProfile(updatedProfile, settled.economy.rating);
      return;
    }

    if (outcome === 'cancelled') {
      const releasedEconomy = releaseLockedStakeOnCancel(economy);
      const breakdown = calculateRankedPayout(rankedSession.stake, 'cancelled');
      const updatedProfile = recordMatchStats(profile, {
        outcome: 'cancelled',
        isRanked: true,
        newRating: releasedEconomy.rating,
      });

      setEconomy(releasedEconomy);
      setProfile(updatedProfile);
      setRankedSummary({
        mode: 'ranked',
        breakdown,
        newRating: releasedEconomy.rating,
        newBalance: releasedEconomy.balance,
        matchId: activeMatchId,
        outcome: 'cancelled',
        isSettlingCoins: false,
        serverRewardCoins: 0,
        alreadyClaimed: false,
        coinSettlementError: null,
      });
      setRankedSession((prev) => ({ ...prev, phase: 'idle' }));
      void syncPlayerProfile(updatedProfile, releasedEconomy.rating);
      return;
    }

    const nextRating = calculateNextRating(economy.rating, outcome);
    const baseBreakdown = calculateRankedPayout(rankedSession.stake, outcome);
    const breakdown = {
      ...baseBreakdown,
      ratingDelta: nextRating - economy.rating,
    };
    const updatedEconomy = {
      ...economy,
      lockedAmount: 0,
      rating: nextRating,
    };
    const updatedProfile = recordMatchStats(profile, {
      outcome,
      isRanked: true,
      newRating: nextRating,
    });

    setEconomy(updatedEconomy);
    setProfile(updatedProfile);
    setRankedSummary({
      mode: 'ranked',
      breakdown,
      newRating: nextRating,
      newBalance: updatedEconomy.balance,
      matchId: activeMatchId,
      outcome,
      isSettlingCoins: true,
      serverRewardCoins: null,
      alreadyClaimed: false,
      coinSettlementError: null,
    });
    setRankedSession((prev) => ({ ...prev, phase: 'idle' }));
    void syncPlayerProfile(updatedProfile, nextRating);
    void settleRankedCoinsOnServer({
      matchId: activeMatchId,
      outcome,
      ratingAfterMatch: nextRating,
    });
  }, [
    gameMode,
    isPlaying,
    effectiveResult,
    localPlayer,
    onlineMatchId,
    rankedSession.stake,
    economy,
    profile,
    setEconomy,
    setProfile,
    settleRankedCoinsOnServer,
  ]);

  // Record Vs AI / Friends match stats (without touching rating, coins, or Ranked streak)
  useEffect(() => {
    if (
      (gameMode !== 'vs_ai' && gameMode !== 'friends') ||
      isPlaying ||
      nonRankedSettledRef.current
    ) {
      return;
    }

    nonRankedSettledRef.current = true;
    const outcome = mapMatchResultToOutcome(effectiveResult, localPlayer);

    const updatedProfile = recordMatchStats(profile, {
      outcome,
      isRanked: false,
      newRating: economy.rating,
    });
    setProfile(updatedProfile);
    if (gameMode === 'friends' && onlineMatchId) {
      void syncPlayerProfile(updatedProfile, economy.rating);
    }
  }, [
    gameMode,
    isPlaying,
    effectiveResult,
    localPlayer,
    economy.rating,
    profile,
    onlineMatchId,
    setProfile,
  ]);

  // Friends Room Timers (5-minute empty expire + 30-second both-left deletion)
  useEffect(() => {
    if (!friendsRoom) return;
    const needsTick =
      (friendsRoom.status === 'waiting' && !friendsRoom.guest?.present) ||
      (friendsRoom.bothLeftDeleteRemainingMs !== null && friendsRoom.status !== 'deleted');
    if (!needsTick) return;

    const timer = window.setInterval(() => {
      setFriendsRoom((prev) => (prev ? advanceFriendsRoomTimers(prev, 1000) : null));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [friendsRoom?.code, friendsRoom?.status, friendsRoom?.guest?.present, friendsRoom?.bothLeftDeleteRemainingMs]);

  useEffect(() => {
    if (!friendsRoom) return;
    if (friendsRoom.status === 'expired') {
      if (onlineMatchId) {
        void cancelFriendOnlineRoom(onlineMatchId);
        setOnlineMatchId(null);
        setOnlineMatchRow(null);
      }
      setFriendsNotice(`Room ${friendsRoom.code} kedaluwarsa karena kosong selama 5 menit.`);
    } else if (friendsRoom.status === 'deleted') {
      setFriendsNotice(`Room ${friendsRoom.code} dihapus otomatis setelah 30 detik kosong.`);
    }
  }, [friendsRoom?.code, friendsRoom?.status, onlineMatchId]);

  // Real-Time Online Matchmaking Search Ticker (elapsed timer only — NO bots)
  useEffect(() => {
    if (rankedSession.phase !== 'searching') return;

    const timer = window.setInterval(() => {
      setRankedSession((prev) => {
        if (prev.phase !== 'searching') return prev;
        return advanceRankedSearchElapsed(prev, 1);
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [rankedSession.phase]);

  // Helper: Enter Online Match from Supabase online_matches row
  const handleMatchedFromQueue = useCallback(
    async (matchId: string) => {
      if (!searchActiveRef.current) return;
      const match = await fetchOnlineMatchById(matchId);
      if (!match || !searchActiveRef.current) return;

      searchActiveRef.current = false;
      const myColor: Color = match.white_player_id === profile.playerId ? 'w' : 'b';
      const oppId = myColor === 'w' ? match.black_player_id : match.white_player_id;
      const oppPlayer = oppId ? await fetchPlayerById(oppId) : null;

      await cancelMatchmakingQueue(profile.playerId);

      setOnlineMatchId(match.id);
      setOnlineMatchRow(match);
      opponentLastSeenLocalMsRef.current = Date.now();
      prevOpponentServerSeenRef.current =
        myColor === 'w' ? match.black_last_seen : match.white_last_seen;

      const matchedTime: RankedTimeControlId =
        match.time_control === '5+2' || match.time_control === '3+2'
          ? match.time_control
          : '10+2';

      setRankedSession((prev) =>
        enterVsScreen(
          prev,
          {
            name: oppPlayer?.username ?? 'Pemain Online',
            rating: oppPlayer?.rating ?? 1000,
            title: oppPlayer?.active_title ?? 'NEWBIE',
          },
          myColor,
          matchedTime
        )
      );
    },
    [profile.playerId]
  );

  // Real-Time Queue Listener + 3s Backup Poll while searching in matchmaking_queue
  useEffect(() => {
    if (
      rankedSession.phase !== 'searching' &&
      rankedSession.phase !== 'timeout_options'
    ) {
      return;
    }

    const unsubscribe = subscribeToMatchmakingQueue(profile.playerId, (matchId) => {
      void handleMatchedFromQueue(matchId);
    });

    const backupPoll = window.setInterval(() => {
      void fetchMyQueueStatus(profile.playerId).then((row) => {
        if (row && row.status === 'matched' && row.match_id) {
          void handleMatchedFromQueue(row.match_id);
        }
      });
    }, 3000);

    return () => {
      unsubscribe();
      window.clearInterval(backupPoll);
    };
  }, [rankedSession.phase, profile.playerId, handleMatchedFromQueue]);

  // Ranked / Casual 3-Second Non-Skippable VS Screen Countdown
  useEffect(() => {
    if (rankedSession.phase !== 'vs_screen') return;

    const timer = window.setInterval(() => {
      setRankedSession((prev) => {
        if (prev.phase !== 'vs_screen') return prev;
        if (prev.vsCountdownSec <= 1) {
          return { ...prev, vsCountdownSec: 0 };
        }
        return { ...prev, vsCountdownSec: prev.vsCountdownSec - 1 };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [rankedSession.phase]);

  // Transition cleanly into Online board (Casual or Ranked) when VS countdown reaches 0
  useEffect(() => {
    if (rankedSession.phase !== 'vs_screen' || rankedSession.vsCountdownSec > 0) return;

    setIsOnlineModeSelectOpen(false);
    setIsMatchmakingOpen(false);
    setRankedSummary(null);
    rankedSettledRef.current = false;
    setActiveScreen('game');
    resetMatch({
      mode: rankedSession.onlineMode,
      humanColor: rankedSession.localColor,
      timeMode: rankedSession.timeMode,
    });
    setRankedSession((prev) => ({ ...prev, phase: 'in_game' }));
  }, [
    rankedSession.phase,
    rankedSession.vsCountdownSec,
    rankedSession.onlineMode,
    rankedSession.localColor,
    rankedSession.timeMode,
    resetMatch,
  ]);

  // Promotion Phase 1: 0.5s pause
  useEffect(() => {
    if (!pendingPromotion || pendingPromotion.phase !== 'delay' || !isPlaying) return;
    const timeoutId = window.setTimeout(() => {
      setPendingPromotion((prev) =>
        prev && prev.phase === 'delay'
          ? { ...prev, phase: 'selecting', remainingSelectSec: 10 }
          : prev
      );
    }, 500);
    return () => window.clearTimeout(timeoutId);
  }, [pendingPromotion?.phase, isPlaying]);

  // Promotion Phase 2: 10s auto-Queen countdown
  useEffect(() => {
    if (!pendingPromotion || pendingPromotion.phase !== 'selecting' || !isPlaying) return;
    const intervalId = window.setInterval(() => {
      setPendingPromotion((prev) => {
        if (!prev || prev.phase !== 'selecting') return prev;
        if (prev.remainingSelectSec <= 1) return { ...prev, remainingSelectSec: 0 };
        return { ...prev, remainingSelectSec: prev.remainingSelectSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [pendingPromotion?.phase, isPlaying]);

  useEffect(() => {
    if (
      isPlaying &&
      pendingPromotion &&
      pendingPromotion.phase === 'selecting' &&
      pendingPromotion.remainingSelectSec === 0
    ) {
      commitMove(pendingPromotion.move, 'q');
    }
  }, [isPlaying, pendingPromotion, commitMove]);

  // Draw Offer 15-second auto-reject timer
  useEffect(() => {
    if (!isPlaying || !drawOffer) return;
    const intervalId = window.setInterval(() => {
      setDrawOffer((prev) => {
        if (!prev) return null;
        if (prev.remainingSec <= 1) return { ...prev, remainingSec: 0 };
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isPlaying, Boolean(drawOffer)]);

  useEffect(() => {
    if (isPlaying && drawOffer && drawOffer.remainingSec === 0) {
      const proposer = drawOffer.from;
      setDrawOffer(null);
      setDrawCooldownUntilMove((prev) =>
        applyDrawRejectionCooldown(proposer, moveCounts, prev)
      );
    }
  }, [isPlaying, drawOffer, moveCounts]);

  // Disconnect 30-second timer (Local 1v1 fallback tracking)
  const hasDisconnectTracking =
    gameMode === 'local_1v1' &&
    (!disconnectState.w.connected ||
      !disconnectState.b.connected ||
      disconnectState.w.hasActiveTimer ||
      disconnectState.b.hasActiveTimer);

  useEffect(() => {
    if (!isPlaying || !hasDisconnectTracking) return;

    let lastTick = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastTick;
      lastTick = now;

      setDisconnectState((prev) => {
        const { state: nextState, outcome } = advanceDisconnectTimers(prev, elapsed);
        if (outcome.type === 'forfeit') {
          setOverrideResult({
            status: 'disconnect_forfeit',
            winner: outcome.winner,
            disconnectedSide: outcome.disconnectedSide,
          });
          playChessSound('end');
        } else if (outcome.type === 'cancelled') {
          setOverrideResult({
            status: 'cancelled',
            reason: 'both_disconnected',
          });
          playChessSound('end');
        }
        return nextState;
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [isPlaying, hasDisconnectTracking]);

  const handleSquareClick = useCallback(
    (row: number, col: number) => {
      if (!isPlaying || pendingPromotion) return;
      if (gameMode === 'vs_ai' && gameState.turn === botColor) return;
      if (isOnlineRealtimeMatch && gameState.turn !== localPlayer) return;

      if (selectedSquare) {
        const chosenMove = legalMoves.find((m) => m.to.row === row && m.to.col === col);
        if (chosenMove) {
          if (chosenMove.isPromotion) {
            const shouldAutoPromoteEasy =
              gameMode === 'vs_ai' && botLevel === 'easy' && easyAutoPromoteQueen;
            if (shouldAutoPromoteEasy) {
              commitMove(chosenMove, 'q');
            } else {
              setSelectedSquare(null);
              setPendingPromotion({
                move: chosenMove,
                color: gameState.turn,
                phase: 'delay',
                remainingSelectSec: 10,
              });
              playChessSound('move');
            }
          } else {
            commitMove(chosenMove);
          }
          return;
        }
      }

      const clickedPiece = gameState.board[row][col];
      if (
        clickedPiece &&
        clickedPiece.color === gameState.turn &&
        (!isOnlineRealtimeMatch || clickedPiece.color === localPlayer)
      ) {
        if (selectedSquare && selectedSquare.row === row && selectedSquare.col === col) {
          setSelectedSquare(null);
        } else {
          setSelectedSquare({ row, col });
        }
      } else {
        setSelectedSquare(null);
      }
    },
    [
      isPlaying,
      pendingPromotion,
      gameMode,
      botColor,
      isOnlineRealtimeMatch,
      localPlayer,
      botLevel,
      easyAutoPromoteQueen,
      selectedSquare,
      legalMoves,
      gameState,
      commitMove,
    ]
  );

  const handlePromotionSelect = useCallback(
    (piece: PromotionPieceType) => {
      if (!isPlaying || !pendingPromotion || pendingPromotion.phase !== 'selecting') return;
      commitMove(pendingPromotion.move, piece);
    },
    [isPlaying, pendingPromotion, commitMove]
  );

  // Match Actions (Menyerah, Tawar Remis)
  const handleOfferDraw = useCallback(() => {
    if (
      !canOfferDraw(
        localPlayer,
        moveCounts,
        drawCooldownUntilMove,
        Boolean(drawOffer),
        isPlaying
      )
    ) {
      return;
    }
    setDrawOffer({
      from: localPlayer,
      remainingSec: DRAW_OFFER_TIMEOUT_SEC,
    });
    if (isOnlineRealtimeMatch) {
      matchBroadcastRef.current?.({ type: 'draw_offer', from: localPlayer });
    }
  }, [localPlayer, moveCounts, drawCooldownUntilMove, drawOffer, isPlaying, isOnlineRealtimeMatch]);

  const handleAcceptDraw = useCallback(() => {
    if (!isPlaying || !drawOffer) return;
    setDrawOffer(null);
    setOverrideResult(createAgreedDrawResult());
    playChessSound('end');
    if (isOnlineRealtimeMatch && onlineMatchId) {
      matchBroadcastRef.current?.({ type: 'draw_accept', by: localPlayer });
      void pushOnlineMatchFinish({
        matchId: onlineMatchId,
        playerId: profile.playerId,
        winnerColor: null,
        endReason: 'draw_agreement',
      });
    }
  }, [isPlaying, drawOffer, isOnlineRealtimeMatch, onlineMatchId, localPlayer, profile.playerId]);

  const handleRejectDraw = useCallback(() => {
    if (!isPlaying || !drawOffer) return;
    const proposer = drawOffer.from;
    setDrawOffer(null);
    setDrawCooldownUntilMove((prev) =>
      applyDrawRejectionCooldown(proposer, moveCounts, prev)
    );
    if (isOnlineRealtimeMatch) {
      matchBroadcastRef.current?.({ type: 'draw_reject', by: localPlayer });
    }
  }, [isPlaying, drawOffer, moveCounts, isOnlineRealtimeMatch, localPlayer]);

  const handleConfirmResign = useCallback(() => {
    if (!isPlaying || !resignConfirm) return;
    const res = createResignResult(resignConfirm.side);
    setResignConfirm(null);
    setOverrideResult(res);
    playChessSound('end');
    if (isOnlineRealtimeMatch && onlineMatchId) {
      void pushOnlineMatchFinish({
        matchId: onlineMatchId,
        playerId: profile.playerId,
        winnerColor: opponentOf(resignConfirm.side),
        endReason: 'resign',
      });
    }
  }, [isPlaying, resignConfirm, isOnlineRealtimeMatch, onlineMatchId, profile.playerId]);

  // Friends Lobby Handlers (Real-Time Supabase online_matches)
  const handleCreateFriendsRoom = useCallback(
    async (selectedTime: TimeControlId) => {
      setFriendsNotice(null);
      setIsFriendsBusy(true);
      const res = await createFriendOnlineRoom({
        profile,
        rating: economy.rating,
        timeControl: selectedTime,
      });
      setIsFriendsBusy(false);

      if (!res.ok) {
        setFriendsNotice(res.error);
        return;
      }

      setOnlineMatchId(res.match.id);
      setOnlineMatchRow(res.match);
      setFriendOpponentMeta(null);
      setFriendsRoom({
        code: res.match.room_code ?? '',
        host: { name: profile.playerName, present: true },
        guest: null,
        timeMode: res.match.time_control,
        colorPreference: 'w',
        status: 'waiting',
        emptyExpireRemainingMs: 5 * 60 * 1000,
        bothLeftDeleteRemainingMs: null,
        localRole: 'host',
        assignedLocalColor: 'w',
        gameNumber: 0,
      });
    },
    [profile, economy.rating]
  );

  const handleJoinRoomByCode = useCallback(
    async (code: string) => {
      setFriendsNotice(null);
      setIsFriendsBusy(true);
      const res = await joinFriendOnlineRoom({
        roomCode: code,
        profile,
        rating: economy.rating,
      });
      setIsFriendsBusy(false);

      if (!res.ok) {
        setFriendsNotice(res.error);
        return;
      }

      const hostName = res.hostPlayer?.username ?? 'Teman (Host)';
      setOnlineMatchId(res.match.id);
      setOnlineMatchRow(res.match);
      setFriendOpponentMeta({
        name: hostName,
        rating: res.hostPlayer?.rating ?? 1000,
        legendPermanent: Boolean(res.hostPlayer?.legend_permanent),
      });
      opponentLastSeenLocalMsRef.current = Date.now();
      prevOpponentServerSeenRef.current = res.match.white_last_seen;

      setFriendsRoom({
        code: res.match.room_code ?? code,
        host: { name: hostName, present: true },
        guest: { name: profile.playerName, present: true },
        timeMode: res.match.time_control,
        colorPreference: 'w',
        status: 'playing',
        emptyExpireRemainingMs: 5 * 60 * 1000,
        bothLeftDeleteRemainingMs: null,
        localRole: 'guest',
        assignedLocalColor: 'b',
        gameNumber: 1,
      });
      setIsFriendsModalOpen(false);
      setActiveScreen('game');
      resetMatch({
        mode: 'friends',
        humanColor: 'b',
        timeMode: res.match.time_control,
      });
    },
    [profile, economy.rating, resetMatch]
  );

  const handleUpdateFriendsLobbySettings = useCallback(
    (nextTime: TimeControlId) => {
      setFriendsRoom((prev) => (prev ? { ...prev, timeMode: nextTime } : null));
      if (onlineMatchId) {
        void updateFriendRoomTimeControl(onlineMatchId, nextTime);
      }
    },
    [onlineMatchId]
  );

  const handleLeaveFriendsLobby = useCallback(() => {
    if (onlineMatchId && friendsRoom?.localRole === 'host') {
      void cancelFriendOnlineRoom(onlineMatchId);
    }
    setOnlineMatchId(null);
    setOnlineMatchRow(null);
    setFriendOpponentMeta(null);
    setFriendsRoom(null);
    setFriendsNotice('Room dibatalkan.');
  }, [onlineMatchId, friendsRoom?.localRole]);

  const handleFriendsRematch = useCallback(async () => {
    if (!onlineMatchRow || !friendsRoom) return;
    const rematched = await rematchFriendOnlineRoom(onlineMatchRow, profile.playerId);
    if (!rematched) return;

    const newLocalColor: Color =
      rematched.white_player_id === profile.playerId ? 'w' : 'b';
    setOnlineMatchRow(rematched);
    opponentLastSeenLocalMsRef.current = Date.now();
    prevOpponentServerSeenRef.current =
      newLocalColor === 'w' ? rematched.black_last_seen : rematched.white_last_seen;

    setFriendsRoom((prev) =>
      prev
        ? {
            ...prev,
            status: 'playing',
            assignedLocalColor: newLocalColor,
            gameNumber: prev.gameNumber + 1,
          }
        : null
    );
    resetMatch({
      mode: 'friends',
      humanColor: newLocalColor,
      timeMode: rematched.time_control,
    });
  }, [onlineMatchRow, friendsRoom, profile.playerId, resetMatch]);

  const handleFriendsNewRoom = useCallback(() => {
    setOnlineMatchId(null);
    setOnlineMatchRow(null);
    setFriendOpponentMeta(null);
    setFriendsRoom(null);
    setFriendsNotice(null);
    setIsFriendsModalOpen(true);
  }, []);

  // Online Matchmaking Handlers (Casual & Ranked via Supabase matchmaking_queue)
  const handleStartOnlineSearch = useCallback(
    async (mode: OnlineMatchMode) => {
      const stakeToUse = mode === 'casual' ? 0 : rankedSession.stake;
      if (mode === 'ranked') {
        if (!canAffordRankedStake(economy, rankedSession.stake)) return;
        setEconomy((prev) => lockStakeBalance(prev, rankedSession.stake));
      }

      searchActiveRef.current = true;
      setOnlineMatchId(null);
      setOnlineMatchRow(null);
      setIsOnlineModeSelectOpen(false);
      setIsMatchmakingOpen(true);
      setRankedSession((prev) =>
        startRankedSearchSession(prev.stake, prev.timeMode, mode)
      );

      const res = await searchOrJoinOnlineMatch({
        mode,
        coinStake: stakeToUse,
        timeControl: rankedSession.timeMode,
        profile,
        rating: economy.rating,
      });

      if (!searchActiveRef.current) {
        if (res.kind === 'waiting') {
          void cancelMatchmakingQueue(profile.playerId);
        }
        return;
      }

      if (res.kind === 'error') {
        searchActiveRef.current = false;
        if (mode === 'ranked') {
          setEconomy((prev) => releaseLockedStakeOnCancel(prev));
        }
        setRankedSession((prev) => abortMatchmakingOnDisconnect(prev, res.error));
        return;
      }

      if (res.kind === 'matched') {
        searchActiveRef.current = false;
        setOnlineMatchId(res.match.id);
        setOnlineMatchRow(res.match);
        opponentLastSeenLocalMsRef.current = Date.now();
        prevOpponentServerSeenRef.current =
          res.localColor === 'w'
            ? res.match.black_last_seen
            : res.match.white_last_seen;

        const matchedTime: RankedTimeControlId =
          res.match.time_control === '5+2' || res.match.time_control === '3+2'
            ? res.match.time_control
            : '10+2';

        setRankedSession((prev) =>
          enterVsScreen(
            prev,
            {
              name: res.opponent?.username ?? 'Pemain Online',
              rating: res.opponent?.rating ?? 1000,
              title: res.opponent?.active_title ?? 'NEWBIE',
            },
            res.localColor,
            matchedTime
          )
        );
      }
    },
    [economy, rankedSession.stake, rankedSession.timeMode, profile, setEconomy]
  );

  const handleCancelOnlineSearch = useCallback(() => {
    searchActiveRef.current = false;
    void cancelMatchmakingQueue(profile.playerId);
    setEconomy((prev) => releaseLockedStakeOnCancel(prev));
    setRankedSession((prev) =>
      createIdleRankedSession(prev.stake, prev.timeMode, prev.onlineMode)
    );
    setIsMatchmakingOpen(false);
    setIsOnlineModeSelectOpen(true);
  }, [profile.playerId, setEconomy]);

  const handleRequestBackToMenu = useCallback(() => {
    if (
      rankedSession.phase === 'searching' ||
      rankedSession.phase === 'timeout_options' ||
      rankedSession.phase === 'disconnected_aborted'
    ) {
      searchActiveRef.current = false;
      void cancelMatchmakingQueue(profile.playerId);
      setEconomy((prev) => releaseLockedStakeOnCancel(prev));
      setRankedSession((prev) =>
        createIdleRankedSession(prev.stake, prev.timeMode, prev.onlineMode)
      );
      setIsMatchmakingOpen(false);
      setIsOnlineModeSelectOpen(false);
      resetHomeVisitNotices();
      setActiveScreen('home');
      return;
    }

    if ((gameMode === 'ranked' || gameMode === 'casual') && isPlaying) {
      setIsRankedExitConfirmOpen(true);
      return;
    }

    if (onlineMatchId && friendsRoom?.status === 'waiting' && friendsRoom.localRole === 'host') {
      void cancelFriendOnlineRoom(onlineMatchId);
    } else if (isOnlineRealtimeMatch && onlineMatchId && isPlaying) {
      void pushOnlineMatchFinish({
        matchId: onlineMatchId,
        playerId: profile.playerId,
        winnerColor: opponentOf(localPlayer),
        endReason: 'resign',
      });
    }

    setOnlineMatchId(null);
    setOnlineMatchRow(null);
    setFriendOpponentMeta(null);
    setFriendsRoom(null);
    setFriendsNotice(null);
    setIsFriendsModalOpen(false);
    setIsOnlineModeSelectOpen(false);
    setIsMatchmakingOpen(false);
    setIsSetupOpen(false);
    setIsRankedExitConfirmOpen(false);
    setRankedSummary(null);
    rankedSettledRef.current = false;
    setRankedSession((prev) =>
      createIdleRankedSession(prev.stake, prev.timeMode, prev.onlineMode)
    );
    resetMatch({ mode: 'vs_ai', humanColor: 'w' });
    resetHomeVisitNotices();
    setActiveScreen('home');
  }, [
    rankedSession.phase,
    profile.playerId,
    gameMode,
    isPlaying,
    onlineMatchId,
    friendsRoom?.status,
    friendsRoom?.localRole,
    isOnlineRealtimeMatch,
    localPlayer,
    resetMatch,
    setEconomy,
    resetHomeVisitNotices,
  ]);

  const handleConfirmRankedExitToMenu = useCallback(() => {
    if ((gameMode !== 'ranked' && gameMode !== 'casual') || !isPlaying) {
      setIsRankedExitConfirmOpen(false);
      return;
    }
    const activeMatchId = onlineMatchId ?? matchSessionIdRef.current;
    if (onlineMatchId) {
      void pushOnlineMatchFinish({
        matchId: onlineMatchId,
        playerId: profile.playerId,
        winnerColor: opponentOf(localPlayer),
        endReason: 'resign',
      });
    }

    if (gameMode === 'ranked') {
      const nextRating = calculateNextRating(economy.rating, 'loss');
      const updatedEconomy = {
        ...economy,
        lockedAmount: 0,
        rating: nextRating,
      };
      const updatedProfile = recordMatchStats(profile, {
        outcome: 'loss',
        isRanked: true,
        newRating: nextRating,
      });
      rankedSettledRef.current = true;
      setEconomy(updatedEconomy);
      setProfile(updatedProfile);
      void syncPlayerProfile(updatedProfile, nextRating);
      void settleRankedCoinsOnServer({
        matchId: activeMatchId,
        outcome: 'loss',
        ratingAfterMatch: nextRating,
      });
    } else {
      const settled = settleOnlineMatchEconomy(economy, 'casual', rankedSession.stake, 'loss');
      const updatedProfile = recordMatchStats(profile, {
        outcome: 'loss',
        isRanked: false,
        newRating: settled.economy.rating,
      });
      rankedSettledRef.current = true;
      setEconomy(settled.economy);
      setProfile(updatedProfile);
      void syncPlayerProfile(updatedProfile, settled.economy.rating);
    }

    setOnlineMatchId(null);
    setOnlineMatchRow(null);
    setRankedSummary(null);
    setRankedSession((prev) =>
      createIdleRankedSession(prev.stake, prev.timeMode, prev.onlineMode)
    );
    setIsRankedExitConfirmOpen(false);
    setIsOnlineModeSelectOpen(false);
    setIsMatchmakingOpen(false);
    setIsSetupOpen(false);
    playChessSound('end');
    resetMatch({ mode: 'vs_ai', humanColor: 'w' });
    resetHomeVisitNotices();
    setActiveScreen('home');
  }, [
    gameMode,
    isPlaying,
    onlineMatchId,
    localPlayer,
    economy,
    rankedSession.stake,
    profile,
    resetMatch,
    setEconomy,
    setProfile,
    resetHomeVisitNotices,
    settleRankedCoinsOnServer,
  ]);

  // Derived panel, display & modal states
  const effectiveActiveTitle = getEffectiveActiveTitle(economy.rating, profile);
  const isBoardLocked =
    !isPlaying ||
    pendingPromotion !== null ||
    rankedSession.phase === 'vs_screen' ||
    (gameMode === 'vs_ai' && gameState.turn === botColor) ||
    (isOnlineRealtimeMatch && gameState.turn !== localPlayer);
  const isPromotionPaused = pendingPromotion !== null;

  const drawCooldownRemaining = getRemainingDrawCooldown(
    localPlayer,
    moveCounts,
    drawCooldownUntilMove
  );
  const canOffer = canOfferDraw(
    localPlayer,
    moveCounts,
    drawCooldownUntilMove,
    Boolean(drawOffer),
    isPlaying
  );

  const bothDisconnected = disconnectState.bothDisconnectedRemainingMs !== null;
  const botProfile = BOT_PROFILES[botLevel];
  const timeLabel = TIME_CONTROLS[timeMode].label;

  const isOnlineMode = gameMode === 'casual' || gameMode === 'ranked';
  const isBoardFlipped = gameMode !== 'local_1v1' && localPlayer === 'b';
  const bottomColor: Color = isBoardFlipped ? 'b' : 'w';
  const topColor: Color = opponentOf(bottomColor);

  const topIsBot = gameMode === 'vs_ai' && botColor === topColor;
  const bottomIsBot = gameMode === 'vs_ai' && botColor === bottomColor;

  const localNameDisplay = useMemo(
    () =>
      resolvePlayerNameDisplay({
        rating: economy.rating,
        profile,
        nowMs: effectiveNowMs,
      }),
    [economy.rating, profile, effectiveNowMs]
  );

  const rankedOpponentDisplay = useMemo(
    () =>
      rankedSession.opponent
        ? resolveOpponentLegendDisplay({
            opponentRating: rankedSession.opponent.rating,
            disableOpponentRgb: profile.displaySettings.disableOpponentRgb,
          })
        : undefined,
    [rankedSession.opponent, profile.displaySettings.disableOpponentRgb]
  );

  const friendDisplayName = friendOpponentMeta?.name ?? 'Teman';

  const buildPanelDisplay = useCallback(
    (side: Color) => {
      const sideName = side === 'w' ? 'Putih' : 'Hitam';
      if (gameMode === 'local_1v1') {
        return { label: sideName, labelNode: undefined };
      }
      if (gameMode === 'vs_ai') {
        if (side === botColor) {
          return {
            label: `${botProfile.nickname} ${botProfile.emoji}`,
            labelNode: undefined,
          };
        }
        return {
          label: `${profile.playerName} (${sideName})`,
          labelNode: (
            <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
              <StyledPlayerName name={profile.playerName} display={localNameDisplay} />
              <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
                ({sideName})
              </span>
            </span>
          ),
        };
      }
      if (gameMode === 'friends') {
        if (side === localPlayer) {
          return {
            label: `${profile.playerName} (${sideName})`,
            labelNode: (
              <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
                <StyledPlayerName name={profile.playerName} display={localNameDisplay} />
                <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
                  ({sideName})
                </span>
              </span>
            ),
          };
        }
        return {
          label: `${friendDisplayName} (${sideName})`,
          labelNode: undefined,
        };
      }
      if (side === localPlayer) {
        return {
          label: `${profile.playerName} (${economy.rating})`,
          labelNode: (
            <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
              <StyledPlayerName name={profile.playerName} display={localNameDisplay} />
              <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
                ({economy.rating})
              </span>
            </span>
          ),
        };
      }
      const oppName = rankedSession.opponent?.name ?? 'Lawan';
      const oppRating = rankedSession.opponent?.rating ?? economy.rating;
      return {
        label: `${oppName} (${oppRating})`,
        labelNode:
          rankedSession.opponent && rankedOpponentDisplay ? (
            <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
              <StyledPlayerName name={oppName} display={rankedOpponentDisplay} />
              <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
                ({oppRating})
              </span>
            </span>
          ) : undefined,
      };
    },
    [
      gameMode,
      botColor,
      botProfile.nickname,
      botProfile.emoji,
      profile.playerName,
      localNameDisplay,
      localPlayer,
      friendDisplayName,
      economy.rating,
      rankedSession.opponent,
      rankedOpponentDisplay,
    ]
  );

  const topPanelDisplay = useMemo(
    () => buildPanelDisplay(topColor),
    [buildPanelDisplay, topColor]
  );
  const bottomPanelDisplay = useMemo(
    () => buildPanelDisplay(bottomColor),
    [buildPanelDisplay, bottomColor]
  );

  const nextFriendsColor = friendsRoom ? getNextRematchLocalColor(friendsRoom) : undefined;
  const headerStripLabel =
    gameMode === 'vs_ai'
      ? `Vs AI (${botProfile.name}) • Gratis • ${timeLabel}`
      : gameMode === 'friends'
      ? `Friends • 0 🪙 • ${timeLabel}`
      : gameMode === 'casual'
      ? `Casual • Gratis (0 🪙) • ${timeLabel}`
      : gameMode === 'ranked'
      ? `Ranked • ${rankedSession.stake} 🪙 • ${timeLabel}`
      : `Lokal 1v1 • ${timeLabel}`;

  const isAnySubModalOpen =
    isSetupOpen ||
    isFriendsModalOpen ||
    isOnlineModeSelectOpen ||
    isMatchmakingOpen ||
    isShopOpen ||
    isInventoryOpen ||
    isProfileOpen ||
    isLeaderboardOpen ||
    isEventModalOpen ||
    appUpdateInfo !== null ||
    adWatchPurpose !== null ||
    rankedSession.phase === 'vs_screen';

  const activeHomePopup =
    activeScreen === 'home' && !isAnySubModalOpen
      ? homePopupQueue[0] ?? null
      : null;

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center transition-colors"
      style={{ backgroundColor: equippedTheme.arenaBgHex }}
    >
      {activeScreen === 'home' ? (
        <HomeScreen
          balance={economy.balance}
          rating={economy.rating}
          profile={profile}
          equippedPiece={equippedPiece}
          equippedTheme={equippedTheme}
          nowMs={effectiveNowMs}
          canClaimCheckInToday={checkInStatus.canClaimToday}
          onPlayOnline={() => setIsOnlineModeSelectOpen(true)}
          onPlayFriends={() => setIsFriendsModalOpen(true)}
          onPlayVsAi={() => setIsSetupOpen(true)}
          onPlayLocal1v1={() => {
            setActiveScreen('game');
            resetMatch({ mode: 'local_1v1' });
          }}
          onOpenShop={() => setIsShopOpen(true)}
          onOpenInventory={() => setIsInventoryOpen(true)}
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenLeaderboard={handleOpenLeaderboard}
          onOpenEvent={() => setIsEventModalOpen(true)}
          onWatchSafetyNetAd={() => setAdWatchPurpose('safety_net')}
        />
      ) : (
        <GameArenaView
          gameMode={gameMode}
          botLevel={botLevel}
          timeMode={timeMode}
          headerStripLabel={headerStripLabel}
          isPlaying={isPlaying}
          isOnlineMode={isOnlineMode}
          isWniActive={isWniActive}
          wniChatEnabled={wniChatEnabled}
          easyAutoPromoteQueen={easyAutoPromoteQueen}
          economy={economy}
          friendsRoom={friendsRoom}
          disconnectState={disconnectState}
          bothDisconnected={bothDisconnected}
          topColor={topColor}
          bottomColor={bottomColor}
          topPanelDisplay={topPanelDisplay}
          bottomPanelDisplay={bottomPanelDisplay}
          topIsBot={topIsBot}
          bottomIsBot={bottomIsBot}
          localPlayer={localPlayer}
          equippedPiece={equippedPiece}
          equippedBoard={equippedBoard}
          gameState={gameState}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          pendingPromotion={pendingPromotion}
          isBoardLocked={isBoardLocked}
          isBoardFlipped={isBoardFlipped}
          isPromotionPaused={isPromotionPaused}
          isAiThinking={isAiThinking}
          isUnlimited={isUnlimited}
          subscribeClockTime={subscribeClockTime}
          getClockTimeMs={getClockTimeMs}
          chatBubbles={chatBubbles}
          wniBubbleText={wniBubbleText}
          isOpponentMuted={isOpponentMuted}
          canOffer={canOffer}
          drawCooldownRemaining={drawCooldownRemaining}
          drawOffer={drawOffer}
          chatRemainingQuota={chatRemainingQuota}
          chatCooldownSec={chatCooldownSec}
          isChatOpen={isChatOpen}
          onSelectTimeMode={(nextTime) => {
            if (isOnlineMode && nextTime === 'unlimited') return;
            resetMatch({ timeMode: nextTime });
          }}
          onRestart={() => {
            if (gameMode === 'ranked') {
              if (isPlaying && economy.lockedAmount > 0) return;
              if (canAffordRankedStake(economy, rankedSession.stake)) {
                void handleStartOnlineSearch('ranked');
              } else {
                setIsOnlineModeSelectOpen(true);
              }
            } else if (gameMode === 'casual') {
              if (isPlaying) return;
              void handleStartOnlineSearch('casual');
            } else if (gameMode === 'friends') {
              setIsFriendsModalOpen(true);
            } else {
              resetMatch();
            }
          }}
          onBackToMenu={handleRequestBackToMenu}
          onToggleWniChat={() => {
            setWniChatEnabled((prev) => {
              if (prev) setWniBubbleText(null);
              return !prev;
            });
          }}
          onToggleEasyAutoPromote={() => setEasyAutoPromoteQueen((prev) => !prev)}
          onToggleOpponentMute={handleToggleOpponentMute}
          onSquareClick={handleSquareClick}
          onPromotionSelect={handlePromotionSelect}
          onOfferDraw={handleOfferDraw}
          onOpenResign={() => setResignConfirm({ side: localPlayer })}
          onToggleChat={() => setIsChatOpen((prev) => !prev)}
        />
      )}

      <AppModals
        activeScreen={activeScreen}
        gameMode={gameMode}
        isPlaying={isPlaying}
        isOnlineMode={isOnlineMode}
        isOnlineRealtimeMatch={isOnlineRealtimeMatch}
        localPlayer={localPlayer}
        botLevel={botLevel}
        humanColor={humanColor}
        timeMode={timeMode}
        easyAutoPromoteQueen={easyAutoPromoteQueen}
        wniChatEnabled={wniChatEnabled}
        economy={economy}
        profile={profile}
        inventory={inventory}
        shopAds={shopAds}
        todayWibDate={todayWibDate}
        effectiveNowMs={effectiveNowMs}
        vipActive={vipActive}
        legendActive={legendActive}
        effectiveActiveTitle={effectiveActiveTitle}
        localNameDisplay={localNameDisplay}
        rankedOpponentDisplay={rankedOpponentDisplay}
        equippedPiece={equippedPiece}
        checkInStatus={checkInStatus}
        isClaimingCheckIn={isClaimingCheckIn}
        checkInError={checkInError}
        lastClaimedCheckInReward={lastClaimedCheckInReward}
        activeHomePopup={activeHomePopup}
        homePopupQueueLength={homePopupQueue.length}
        adWatchPurpose={adWatchPurpose}
        isShopOpen={isShopOpen}
        buyingItemId={buyingItemId}
        shopError={shopError}
        shopNotice={shopNotice}
        isInventoryOpen={isInventoryOpen}
        isProfileOpen={isProfileOpen}
        isLeaderboardOpen={isLeaderboardOpen}
        leaderboardSortBy={leaderboardSortBy}
        leaderboardLoading={leaderboardLoading}
        leaderboardError={leaderboardError}
        leaderboardTopPlayers={leaderboardTopPlayers}
        leaderboardSelfEntry={leaderboardSelfEntry}
        leaderboardSelfRank={leaderboardSelfRank}
        appUpdateInfo={appUpdateInfo}
        isEventModalOpen={isEventModalOpen}
        isSetupOpen={isSetupOpen}
        isFriendsModalOpen={isFriendsModalOpen}
        friendsRoom={friendsRoom}
        friendsNotice={friendsNotice}
        isFriendsBusy={isFriendsBusy}
        nextFriendsColor={nextFriendsColor}
        isOnlineModeSelectOpen={isOnlineModeSelectOpen}
        isMatchmakingOpen={isMatchmakingOpen}
        rankedSession={rankedSession}
        rankedSummary={rankedSummary}
        drawOffer={drawOffer}
        resignConfirm={resignConfirm}
        isRankedExitConfirmOpen={isRankedExitConfirmOpen}
        isChatOpen={isChatOpen}
        chatSentCount={localQuota.sentCount}
        chatCooldownSec={chatCooldownSec}
        resultModalDelayed={resultModalDelayed}
        effectiveResult={effectiveResult}
        onSafetyNetWatchAd={() => setAdWatchPurpose('safety_net')}
        onSafetyNetLater={() => setDismissedSafetyNetThisVisit(true)}
        onVipExtend={handleActivateOrExtendVip}
        onVipLater={() =>
          setProfile((prev) => ({
            ...prev,
            membership: { ...prev.membership, vipExpiredPendingNotice: false },
          }))
        }
        onClaimWelcome={handleClaimWelcome}
        onClaimDailyCheckIn={() => {
          void handleClaimDailyCheckIn();
        }}
        onCheckInLater={() => {
          clearCheckInError();
          setDismissedCheckInThisVisit(true);
        }}
        onCompleteAdWatch={handleCompleteAdWatch}
        onBuyCosmetic={(slot, itemId) => {
          void handleBuyCosmetic(slot, itemId);
        }}
        onBuySupporter={handleBuySupporter}
        onWatchShopAd={() => setAdWatchPurpose('shop_ad')}
        onCloseShop={() => {
          clearShopFeedback();
          setIsShopOpen(false);
        }}
        onEquipCosmetic={handleEquipCosmetic}
        onCloseInventory={() => setIsInventoryOpen(false)}
        onUpdateUsername={(nextUsername) => {
          const updatedAtMs = Date.now();
          const updatedProfile: ProfileProgressionState = {
            ...profile,
            playerName: nextUsername,
            usernameUpdatedAtMs: updatedAtMs,
          };
          setProfile(updatedProfile);
          void syncPlayerProfile(updatedProfile, economy.rating);
        }}
        onSelectTitle={(titleId) =>
          setProfile((prev) => ({ ...prev, activeTitleId: titleId }))
        }
        onToggleLegendRgb={() =>
          setProfile((prev) => ({
            ...prev,
            displaySettings: {
              ...prev.displaySettings,
              useLegendRgb: !prev.displaySettings.useLegendRgb,
            },
          }))
        }
        onSelectPreferredNameColor={(preferredNameColor) =>
          setProfile((prev) => ({
            ...prev,
            displaySettings: { ...prev.displaySettings, preferredNameColor },
          }))
        }
        onToggleDisableOpponentRgb={() =>
          setProfile((prev) => ({
            ...prev,
            displaySettings: {
              ...prev.displaySettings,
              disableOpponentRgb: !prev.displaySettings.disableOpponentRgb,
            },
          }))
        }
        onCloseProfile={() => setIsProfileOpen(false)}
        onChangeLeaderboardSort={handleChangeLeaderboardSort}
        onRefreshLeaderboard={() => {
          void handleLoadLeaderboard(undefined, true);
        }}
        onCloseLeaderboard={() => setIsLeaderboardOpen(false)}
        onDismissAppUpdate={() => setAppUpdateInfo(null)}
        onCloseEvent={() => {
          clearCheckInError();
          setIsEventModalOpen(false);
        }}
        onToggleWniChat={(nextValue) => {
          setWniChatEnabled(nextValue);
          if (!nextValue) setWniBubbleText(null);
        }}
        onStartVsAiMatch={(cfg) => {
          setIsSetupOpen(false);
          setActiveScreen('game');
          resetMatch(cfg);
        }}
        onCloseSetup={() => setIsSetupOpen(false)}
        onCreateFriendsRoom={(selectedTime) => {
          void handleCreateFriendsRoom(selectedTime);
        }}
        onJoinFriendsRoomByCode={(code) => {
          void handleJoinRoomByCode(code);
        }}
        onUpdateFriendsLobbySettings={handleUpdateFriendsLobbySettings}
        onLeaveFriendsLobby={handleLeaveFriendsLobby}
        onBackToMenu={handleRequestBackToMenu}
        onCloseFriendsModal={() => setIsFriendsModalOpen(false)}
        onSelectOnlineStake={(stake: RankedStake) =>
          setRankedSession((prev) => ({ ...prev, stake, abortNotice: null }))
        }
        onSelectOnlineTime={(rt: RankedTimeControlId) =>
          setRankedSession((prev) => ({ ...prev, timeMode: rt, abortNotice: null }))
        }
        onChooseCasual={() => {
          void handleStartOnlineSearch('casual');
        }}
        onChooseRanked={() => {
          void handleStartOnlineSearch('ranked');
        }}
        onCloseOnlineModeSelect={() => setIsOnlineModeSelectOpen(false)}
        onCancelOnlineSearch={handleCancelOnlineSearch}
        onContinueExpandedSearch={() =>
          setRankedSession((prev) => continueExpandedSearch(prev))
        }
        onAcceptDraw={handleAcceptDraw}
        onRejectDraw={handleRejectDraw}
        onCancelResign={() => setResignConfirm(null)}
        onConfirmResign={handleConfirmResign}
        onCancelRankedExit={() => setIsRankedExitConfirmOpen(false)}
        onConfirmRankedExit={handleConfirmRankedExitToMenu}
        onSendQuickChat={(text) => sendQuickChat(localPlayer, text)}
        onCloseQuickChat={() => setIsChatOpen(false)}
        onRetrySettleCoins={handleRetrySettleCoins}
        onRestartFromResult={() => {
          if (gameMode === 'ranked') {
            if (canAffordRankedStake(economy, rankedSession.stake)) {
              void handleStartOnlineSearch('ranked');
            } else {
              setIsOnlineModeSelectOpen(true);
            }
          } else if (gameMode === 'casual') {
            void handleStartOnlineSearch('casual');
          } else {
            resetMatch();
          }
        }}
        onFriendsRematch={() => {
          void handleFriendsRematch();
        }}
        onFriendsNewRoom={handleFriendsNewRoom}
      />
    </div>
  );
}
