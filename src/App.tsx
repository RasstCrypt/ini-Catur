import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pickWniClosingLine, pickWniPlayingLine } from './components/aiChatBubble/wniLines';
import { ChessBoard } from './components/board/ChessBoard';
import { PlayerPanel } from './components/clock/PlayerPanel';
import { TimeControlBar } from './components/clock/TimeControlBar';
import { MatchActionBar } from './components/match/MatchActionBar';
import { VsAiSetupModal } from './components/match/VsAiSetupModal';
import { DrawOfferModal } from './components/modals/DrawOfferModal';
import { GameResultModal } from './components/modals/GameResultModal';
import { RankedExitModal } from './components/modals/RankedExitModal';
import { ResignModal } from './components/modals/ResignModal';
import { PromotionModal } from './components/promotion/PromotionModal';
import { QuickChatPanel } from './components/quickChat/QuickChatPanel';
import {
  CHAT_BUBBLE_DURATION_MS,
  CHAT_COOLDOWN_MS,
  CHAT_MAX_PER_MATCH,
} from './components/quickChat/constants';
import type { ChatBubbleState, PlayerChatQuota } from './components/quickChat/constants';
import {
  BOT_PROFILES,
  moveToUci,
  requestAiMove,
  shouldAiAcceptDraw,
} from './engine/ai';
import type { BotLevel, GameMode, OnlineMatchMode } from './engine/ai';
import {
  advanceDisconnectTimers,
  createInitialDisconnectState,
} from './engine/disconnectTimer';
import type { DisconnectManagerState } from './engine/disconnectTimer';
import {
  canAffordRankedStake,
  lockStakeBalance,
  releaseLockedStakeOnCancel,
  settleOnlineMatchEconomy,
} from './engine/economyRating';
import type {
  PlayerEconomyState,
  RankedOutcome,
  RankedPayoutBreakdown,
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
  getLegalMovesFrom,
  opponentOf,
  resolveTimeoutResult,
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
import { FriendsLobbyModal } from './features/friendsLobby/FriendsLobbyModal';
import {
  advanceFriendsRoomTimers,
  createFriendsRoom,
  getNextRematchLocalColor,
  guestLeavesRoom,
  hostLeavesRoomBeforeStart,
  startFriendsGame,
} from './features/friendsLobby';
import type { FriendsColorPreference, FriendsRoom } from './features/friendsLobby';
import { MatchmakingModal } from './features/rankedMatchmaking/MatchmakingModal';
import { OnlineModeSelectModal } from './features/rankedMatchmaking/OnlineModeSelectModal';
import { VsScreenOverlay } from './features/rankedMatchmaking/VsScreenOverlay';
import {
  advanceRankedSearchElapsed,
  continueExpandedSearch,
  createIdleRankedSession,
  enterVsScreen,
  startRankedSearchSession,
} from './features/rankedMatchmaking';
import type { RankedMatchSession } from './features/rankedMatchmaking';
import { AdWatchModal } from './features/homeQueueEconomy/AdWatchModal';
import { EventModal } from './features/homeQueueEconomy/EventModal';
import { HomePopupQueueModal } from './features/homeQueueEconomy/HomePopupQueueModal';
import { HomeScreen } from './features/homeQueueEconomy/HomeScreen';
import {
  SAFETY_NET_REWARD_COINS,
  WELCOME_BONUS_COINS,
  buildHomePopupQueue,
  getCheckInStatusForToday,
  getWibDateKey,
  loadPersistedAppState,
  savePersistedAppState,
} from './features/homeQueueEconomy';
import type {
  DailyCheckInState,
  SimulatedAdPurpose,
} from './features/homeQueueEconomy';
import { ProfileModal } from './features/profileProgression/ProfileModal';
import { StyledPlayerName } from './features/profileProgression/StyledPlayerName';
import {
  getEffectiveActiveTitle,
  hasActiveLegendAccess,
  isVipActive,
  recordMatchStats,
  resolveOpponentLegendDisplay,
  resolvePlayerNameDisplay,
  syncVipExpiryNotice,
} from './features/profileProgression';
import type { ProfileProgressionState } from './features/profileProgression';
import { InventoryModal } from './features/shopInventory/InventoryModal';
import { ShopModal } from './features/shopInventory/ShopModal';
import {
  SHOP_AD_REWARD_COINS,
  SUPPORTER_BONUS_COINS,
  VIP_BONUS_COINS,
  buyCosmeticItem,
  claimShopAdReward,
  computeVipExtensionExpiry,
  equipCosmeticItem,
  getEffectiveEquippedBoard,
  getEffectiveEquippedPiece,
  getEffectiveEquippedTheme,
} from './features/shopInventory';
import type {
  CosmeticSlot,
  InventoryState,
  ShopAdsState,
} from './features/shopInventory';
import { playChessSound } from './utils/sound';

const INITIAL_CHAT_QUOTA: Record<Color, PlayerChatQuota> = {
  w: { sentCount: 0, cooldownUntilMs: 0 },
  b: { sentCount: 0, cooldownUntilMs: 0 },
};

export default function App() {
  // Tahap 5 Persisted State & Active Screen ('home' vs 'game')
  const [initialSaved] = useState(() => loadPersistedAppState());
  const [activeScreen, setActiveScreen] = useState<'home' | 'game'>('home');
  const [clockNowMs, setClockNowMs] = useState(() => Date.now());

  const [profile, setProfile] = useState<ProfileProgressionState>(initialSaved.profile);
  const [inventory, setInventory] = useState<InventoryState>(initialSaved.inventory);
  const [shopAds, setShopAds] = useState<ShopAdsState>(initialSaved.shopAds);
  const [checkIn, setCheckIn] = useState<DailyCheckInState>(initialSaved.checkIn);
  const [welcomeClaimed, setWelcomeClaimed] = useState<boolean>(initialSaved.welcomeClaimed);

  const [dismissedSafetyNetThisVisit, setDismissedSafetyNetThisVisit] = useState(false);
  const [dismissedCheckInThisVisit, setDismissedCheckInThisVisit] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [adWatchPurpose, setAdWatchPurpose] = useState<SimulatedAdPurpose | null>(null);

  // Mode & AI configuration (Tahap 3)
  const [gameMode, setGameMode] = useState<GameMode>('vs_ai');
  const [botLevel, setBotLevel] = useState<BotLevel>('wni');
  const [humanColor, setHumanColor] = useState<Color>('w');
  const [easyAutoPromoteQueen, setEasyAutoPromoteQueen] = useState(false);
  const [wniChatEnabled, setWniChatEnabled] = useState<boolean>(initialSaved.wniChatEnabled);
  const [isSetupOpen, setIsSetupOpen] = useState(false);

  // Tahap 1 core game state
  const [timeMode, setTimeMode] = useState<TimeControlId>('10+2');
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [moveHistoryUci, setMoveHistoryUci] = useState<string[]>([]);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);

  const initialMs = TIME_CONTROLS[timeMode].initialMs;
  const [whiteTimeMs, setWhiteTimeMs] = useState<number | null>(initialMs);
  const [blackTimeMs, setBlackTimeMs] = useState<number | null>(initialMs);

  // Tahap 2 match state, disconnect timer & quick chat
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

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatQuota, setChatQuota] = useState<Record<Color, PlayerChatQuota>>(INITIAL_CHAT_QUOTA);
  const [chatNowMs, setChatNowMs] = useState(() => Date.now());
  const [chatBubbles, setChatBubbles] = useState<Record<Color, ChatBubbleState | null>>({
    w: null,
    b: null,
  });
  const [isOpponentMuted, setIsOpponentMuted] = useState(false);

  // Tahap 3 AI runtime & WNI automated chat state
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [wniBubbleText, setWniBubbleText] = useState<string | null>(null);
  const [resultModalDelayed, setResultModalDelayed] = useState(false);
  const botJustCapturedRef = useRef(false);
  const closingSequenceTriggeredRef = useRef(false);

  // Tahap 4 Friends Lobby, Ranked Matchmaking & Economy/Rating
  const [economy, setEconomy] = useState<PlayerEconomyState>(initialSaved.economy);
  const [friendsRoom, setFriendsRoom] = useState<FriendsRoom | null>(null);
  const [simJoinableRoom, setSimJoinableRoom] = useState<FriendsRoom>(() => ({
    ...createFriendsRoom('10+2', 'random', 'guest'),
    guest: null,
  }));
  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false);
  const [friendsNotice, setFriendsNotice] = useState<string | null>(null);

  const [rankedSession, setRankedSession] = useState<RankedMatchSession>(() =>
    createIdleRankedSession(10, '10+2', 'ranked')
  );
  const [isOnlineModeSelectOpen, setIsOnlineModeSelectOpen] = useState(false);
  const [isMatchmakingOpen, setIsMatchmakingOpen] = useState(false);
  const [rankedSummary, setRankedSummary] = useState<{
    mode: OnlineMatchMode;
    breakdown: RankedPayoutBreakdown;
    newRating: number;
    newBalance: number;
  } | null>(null);
  const rankedSettledRef = useRef(false);
  const nonRankedSettledRef = useRef(false);

  const [isRankedExitConfirmOpen, setIsRankedExitConfirmOpen] = useState(false);

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const timeModeRef = useRef(timeMode);
  timeModeRef.current = timeMode;

  const localPlayer: Color =
    gameMode === 'vs_ai' ||
    gameMode === 'friends' ||
    gameMode === 'casual' ||
    gameMode === 'ranked'
      ? humanColor
      : 'w';
  const botColor: Color = opponentOf(localPlayer);

  const botColorRef = useRef(botColor);
  botColorRef.current = botColor;

  const effectiveResult: MatchResult = overrideResult ?? gameState.result;
  const isUnlimited = TIME_CONTROLS[timeMode].initialMs === null;
  const isPlaying = effectiveResult.status === 'playing';
  const isWniActive = gameMode === 'vs_ai' && botLevel === 'wni';

  const legalMoves = useMemo<LegalMove[]>(() => {
    if (!selectedSquare || !isPlaying || pendingPromotion) return [];
    if (gameMode === 'vs_ai' && gameState.turn === botColor) return [];
    return getLegalMovesFrom(gameState, selectedSquare.row, selectedSquare.col);
  }, [gameState, selectedSquare, isPlaying, pendingPromotion, gameMode, botColor]);

  const resetMatch = useCallback(
    (nextConfig?: {
      mode?: GameMode;
      botLevel?: BotLevel;
      humanColor?: Color;
      timeMode?: TimeControlId;
      easyAutoPromoteQueen?: boolean;
      wniChatEnabled?: boolean;
    }) => {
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
      setWhiteTimeMs(cfg.initialMs);
      setBlackTimeMs(cfg.initialMs);

      setOverrideResult(null);
      setMoveCounts(createInitialMoveCounts());
      setDrawCooldownUntilMove(createInitialDrawCooldowns());
      setDrawOffer(null);
      setResignConfirm(null);
      setDisconnectState(createInitialDisconnectState());
      setIsChatOpen(false);
      setChatQuota({
        w: { sentCount: 0, cooldownUntilMs: 0 },
        b: { sentCount: 0, cooldownUntilMs: 0 },
      });
      setChatBubbles({ w: null, b: null });
      setIsOpponentMuted(false);

      setIsAiThinking(false);
      setWniBubbleText(null);
      setResultModalDelayed(false);
      botJustCapturedRef.current = false;
      closingSequenceTriggeredRef.current = false;
      nonRankedSettledRef.current = false;

      if (targetMode !== 'ranked') {
        setRankedSummary(null);
        rankedSettledRef.current = false;
      }
    },
    [gameMode, botLevel, humanColor, timeMode, easyAutoPromoteQueen, wniChatEnabled]
  );

  // Tahap 5 derived WIB clock, VIP/LEGEND status & equipped cosmetics
  const effectiveNowMs = clockNowMs;
  const todayWibDate = getWibDateKey(effectiveNowMs);
  const vipActive = isVipActive(profile.membership, effectiveNowMs);
  const legendActive = hasActiveLegendAccess(economy.rating, profile);
  const effectiveActiveTitle = getEffectiveActiveTitle(economy.rating, profile);

  const equippedBoard = useMemo(
    () => getEffectiveEquippedBoard(inventory, vipActive, profile.membership.supporterOwned),
    [inventory, vipActive, profile.membership.supporterOwned]
  );
  const equippedPiece = useMemo(() => getEffectiveEquippedPiece(inventory), [inventory]);
  const equippedTheme = useMemo(
    () => getEffectiveEquippedTheme(inventory, profile.membership.supporterOwned),
    [inventory, profile.membership.supporterOwned]
  );

  const checkInStatus = useMemo(
    () => getCheckInStatusForToday(checkIn, todayWibDate, vipActive),
    [checkIn, todayWibDate, vipActive]
  );

  // Sync clock every 30s & detect VIP expiry
  useEffect(() => {
    const id = window.setInterval(() => setClockNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setProfile((prev) => {
      const nextMembership = syncVipExpiryNotice(prev.membership, effectiveNowMs);
      if (nextMembership === prev.membership) return prev;
      return { ...prev, membership: nextMembership };
    });
  }, [effectiveNowMs]);

  // Keep economy.title synced with active effective title
  useEffect(() => {
    if (economy.title === effectiveActiveTitle) return;
    setEconomy((prev) => ({ ...prev, title: effectiveActiveTitle }));
  }, [economy.title, effectiveActiveTitle]);

  // Persist Tahap 5 state to localStorage
  useEffect(() => {
    savePersistedAppState({
      version: 1,
      economy,
      profile,
      inventory,
      shopAds,
      checkIn,
      welcomeClaimed,
      wniChatEnabled,
    });
  }, [economy, profile, inventory, shopAds, checkIn, welcomeClaimed, wniChatEnabled]);

  // Settle Online (Casual & Ranked) economy, rating & stats when match finishes
  useEffect(() => {
    if ((gameMode !== 'ranked' && gameMode !== 'casual') || isPlaying || rankedSettledRef.current) {
      return;
    }

    rankedSettledRef.current = true;
    const isRankedMode = gameMode === 'ranked';
    let outcome: RankedOutcome = 'draw';
    if (effectiveResult.status === 'cancelled') {
      outcome = 'cancelled';
    } else if (effectiveResult.status === 'draw') {
      outcome = 'draw';
    } else if (
      effectiveResult.status === 'checkmate' ||
      effectiveResult.status === 'timeout' ||
      effectiveResult.status === 'resign' ||
      effectiveResult.status === 'disconnect_forfeit'
    ) {
      outcome = effectiveResult.winner === localPlayer ? 'win' : 'loss';
    }

    const settled = settleOnlineMatchEconomy(economy, gameMode, rankedSession.stake, outcome);
    setEconomy(settled.economy);
    setProfile((prev) =>
      recordMatchStats(prev, {
        outcome,
        isRanked: isRankedMode,
        newRating: settled.economy.rating,
      })
    );
    setRankedSummary({
      mode: gameMode,
      breakdown: settled.breakdown,
      newRating: settled.economy.rating,
      newBalance: settled.economy.balance,
    });
    setRankedSession((prev) => ({ ...prev, phase: 'idle' }));
  }, [gameMode, isPlaying, effectiveResult, localPlayer, rankedSession.stake, economy]);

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
    let outcome: RankedOutcome = 'draw';
    if (effectiveResult.status === 'cancelled') {
      outcome = 'cancelled';
    } else if (effectiveResult.status === 'draw') {
      outcome = 'draw';
    } else if (
      effectiveResult.status === 'checkmate' ||
      effectiveResult.status === 'timeout' ||
      effectiveResult.status === 'resign' ||
      effectiveResult.status === 'disconnect_forfeit'
    ) {
      outcome = effectiveResult.winner === localPlayer ? 'win' : 'loss';
    }

    setProfile((prev) =>
      recordMatchStats(prev, {
        outcome,
        isRanked: false,
        newRating: economy.rating,
      })
    );
  }, [gameMode, isPlaying, effectiveResult, localPlayer, economy.rating]);

  // Automatically close chat/popups when match finishes & handle WNI 2s closing bubble
  useEffect(() => {
    if (isPlaying) {
      closingSequenceTriggeredRef.current = false;
      setResultModalDelayed(false);
      return;
    }

    setIsChatOpen(false);
    setDrawOffer(null);
    setResignConfirm(null);
    setIsRankedExitConfirmOpen(false);
    setIsAiThinking(false);

    if (
      isWniActive &&
      wniChatEnabled &&
      !closingSequenceTriggeredRef.current
    ) {
      closingSequenceTriggeredRef.current = true;
      setResultModalDelayed(true);
      setWniBubbleText(pickWniClosingLine(effectiveResult, botColor));

      const timerId = window.setTimeout(() => {
        setWniBubbleText(null);
        setResultModalDelayed(false);
      }, 2000);

      return () => window.clearTimeout(timerId);
    }
  }, [isPlaying, isWniActive, wniChatEnabled, effectiveResult, botColor]);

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
      setFriendsNotice(`Room ${friendsRoom.code} kedaluwarsa karena kosong selama 5 menit.`);
    } else if (friendsRoom.status === 'deleted') {
      setFriendsNotice(`Room ${friendsRoom.code} dihapus otomatis setelah 30 detik kosong.`);
    }
  }, [friendsRoom?.code, friendsRoom?.status]);

  // Ranked Matchmaking Search Ticker
  useEffect(() => {
    if (rankedSession.phase !== 'searching') return;

    const timer = window.setInterval(() => {
      setRankedSession((prev) => {
        if (prev.phase !== 'searching') return prev;
        const next = advanceRankedSearchElapsed(prev, 1);
        // Auto-match cleanly at 5s during live preview unless paused at timeout_options
        if (next.phase === 'searching' && next.elapsedSec === 5) {
          return enterVsScreen(next, economy.rating);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [rankedSession.phase, economy.rating]);

  // Ranked 3-Second Non-Skippable VS Screen Countdown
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

  const commitMove = useCallback(
    (move: LegalMove, promotionPiece: PromotionPieceType = 'q') => {
      const current = gameStateRef.current;
      if (current.result.status !== 'playing') return;

      const movingColor = current.turn;
      const nextState = applyMoveToState(current, move, promotionPiece);
      const cfg = TIME_CONTROLS[timeModeRef.current];

      if (movingColor === botColorRef.current) {
        botJustCapturedRef.current = Boolean(move.captured);
      }

      if (cfg.initialMs !== null && cfg.incrementMs > 0 && nextState.result.status === 'playing') {
        if (movingColor === 'w') {
          setWhiteTimeMs((prev) => (prev !== null ? prev + cfg.incrementMs : null));
        } else {
          setBlackTimeMs((prev) => (prev !== null ? prev + cfg.incrementMs : null));
        }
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
    },
    []
  );

  // Trigger AI move in background Web Worker when in Vs AI mode
  useEffect(() => {
    if (
      activeScreen !== 'game' ||
      gameMode !== 'vs_ai' ||
      !isPlaying ||
      isSetupOpen ||
      pendingPromotion ||
      gameState.turn !== botColor
    ) {
      return;
    }

    const controller = new AbortController();
    setIsAiThinking(true);

    requestAiMove(
      gameState,
      {
        level: botLevel,
        moveHistoryUci,
        maxThinkMs: botLevel === 'wni' ? 850 : botLevel === 'hard' ? 750 : 450,
      },
      controller.signal
    ).then((choice) => {
      if (controller.signal.aborted || !choice) return;
      setIsAiThinking(false);
      commitMove(choice.move, choice.promotion);
    });

    return () => {
      controller.abort();
      setIsAiThinking(false);
    };
  }, [activeScreen, gameMode, isPlaying, isSetupOpen, pendingPromotion, gameState, botColor, botLevel, moveHistoryUci, commitMove]);

  // WNI periodic automated chat (every 15-20s, displayed for 2.5s)
  useEffect(() => {
    if (!isPlaying || !isWniActive || !wniChatEnabled) {
      if (isPlaying) setWniBubbleText(null);
      return;
    }

    let showTimerId: number | null = null;
    let hideTimerId: number | null = null;
    let cancelled = false;

    const scheduleNext = () => {
      if (cancelled) return;
      const delayMs = 15_000 + Math.floor(Math.random() * 5_000);
      showTimerId = window.setTimeout(() => {
        if (cancelled) return;
        const current = gameStateRef.current;
        if (current.result.status !== 'playing') return;

        const line = pickWniPlayingLine({
          humanInCheck: current.inCheck === localPlayer,
          botJustCaptured: botJustCapturedRef.current,
        });
        botJustCapturedRef.current = false;
        setWniBubbleText(line);

        hideTimerId = window.setTimeout(() => {
          if (!cancelled) {
            setWniBubbleText(null);
            scheduleNext();
          }
        }, 2_500);
      }, delayMs);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (showTimerId !== null) window.clearTimeout(showTimerId);
      if (hideTimerId !== null) window.clearTimeout(hideTimerId);
    };
  }, [isPlaying, isWniActive, wniChatEnabled, localPlayer]);

  // Active chess clock countdown (paused while on Home/menu/VS screen/search modal)
  const isInBoardPlay =
    activeScreen === 'game' &&
    isPlaying &&
    !isSetupOpen &&
    rankedSession.phase !== 'vs_screen' &&
    rankedSession.phase !== 'searching' &&
    rankedSession.phase !== 'timeout_options';

  useEffect(() => {
    if (!isInBoardPlay || isUnlimited || pendingPromotion) return;

    let lastTick = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastTick;
      lastTick = now;

      const currentTurn = gameStateRef.current.turn;
      if (currentTurn === 'w') {
        setWhiteTimeMs((prev) => {
          if (prev === null) return null;
          const next = Math.max(0, prev - elapsed);
          if (next === 0) {
            setGameState((gs) => resolveTimeoutResult(gs, 'w'));
            playChessSound('end');
          }
          return next;
        });
      } else {
        setBlackTimeMs((prev) => {
          if (prev === null) return null;
          const next = Math.max(0, prev - elapsed);
          if (next === 0) {
            setGameState((gs) => resolveTimeoutResult(gs, 'b'));
            playChessSound('end');
          }
          return next;
        });
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [isInBoardPlay, isUnlimited, pendingPromotion, gameState.turn]);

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

  // AI responds to draw offers in Vs AI mode
  useEffect(() => {
    if (gameMode !== 'vs_ai' || !isPlaying || !drawOffer || drawOffer.from !== localPlayer) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const current = gameStateRef.current;
      if (current.result.status !== 'playing') return;

      const accepted = shouldAiAcceptDraw({
        state: current,
        botColor,
        level: botLevel,
      });

      setDrawOffer(null);
      if (accepted) {
        setOverrideResult(createAgreedDrawResult());
        playChessSound('end');
      } else {
        setDrawCooldownUntilMove((prev) =>
          applyDrawRejectionCooldown(localPlayer, moveCounts, prev)
        );
      }
    }, 900);

    return () => window.clearTimeout(timerId);
  }, [gameMode, isPlaying, drawOffer, localPlayer, botColor, botLevel, moveCounts]);

  // Disconnect 30-second timer (1v1 / Friends / Ranked in-game)
  const hasDisconnectTracking =
    gameMode !== 'vs_ai' &&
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

  // Quick Chat 5s cooldown & 2.5s bubbles
  const anyChatCoolingDown =
    chatQuota.w.cooldownUntilMs > chatNowMs || chatQuota.b.cooldownUntilMs > chatNowMs;

  useEffect(() => {
    if (!anyChatCoolingDown) return;
    const id = window.setInterval(() => setChatNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [anyChatCoolingDown]);

  useEffect(() => {
    if (!chatBubbles.w) return;
    const id = window.setTimeout(() => setChatBubbles((prev) => ({ ...prev, w: null })), CHAT_BUBBLE_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [chatBubbles.w?.id]);

  useEffect(() => {
    if (!chatBubbles.b) return;
    const id = window.setTimeout(() => setChatBubbles((prev) => ({ ...prev, b: null })), CHAT_BUBBLE_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [chatBubbles.b?.id]);

  const handleSquareClick = useCallback(
    (row: number, col: number) => {
      if (!isPlaying || pendingPromotion) return;
      if (gameMode === 'vs_ai' && gameState.turn === botColor) return;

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
      if (clickedPiece && clickedPiece.color === gameState.turn) {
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

  // Match Actions (Menyerah, Tawar Remis, Quick Chat)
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
  }, [localPlayer, moveCounts, drawCooldownUntilMove, drawOffer, isPlaying]);

  const handleAcceptDraw = useCallback(() => {
    if (!isPlaying || !drawOffer) return;
    setDrawOffer(null);
    setOverrideResult(createAgreedDrawResult());
    playChessSound('end');
  }, [isPlaying, drawOffer]);

  const handleRejectDraw = useCallback(() => {
    if (!isPlaying || !drawOffer) return;
    const proposer = drawOffer.from;
    setDrawOffer(null);
    setDrawCooldownUntilMove((prev) =>
      applyDrawRejectionCooldown(proposer, moveCounts, prev)
    );
  }, [isPlaying, drawOffer, moveCounts]);

  const handleConfirmResign = useCallback(() => {
    if (!isPlaying || !resignConfirm) return;
    const res = createResignResult(resignConfirm.side);
    setResignConfirm(null);
    setOverrideResult(res);
    playChessSound('end');
  }, [isPlaying, resignConfirm]);

  const sendQuickChat = useCallback(
    (sender: Color, text: string) => {
      if (!isPlaying) return;
      const now = Date.now();
      const quota = chatQuota[sender];
      if (quota.sentCount >= CHAT_MAX_PER_MATCH || now < quota.cooldownUntilMs) {
        return;
      }

      setChatNowMs(now);
      setChatQuota((prev) => ({
        ...prev,
        [sender]: {
          sentCount: prev[sender].sentCount + 1,
          cooldownUntilMs: now + CHAT_COOLDOWN_MS,
        },
      }));

      if (!(sender === botColor && isOpponentMuted)) {
        setChatBubbles((prev) => ({
          ...prev,
          [sender]: { id: now + Math.random(), sender, text },
        }));
      }

      if (sender === localPlayer) {
        setIsChatOpen(false);
      }
    },
    [isPlaying, chatQuota, botColor, localPlayer, isOpponentMuted]
  );

  // Friends Lobby Handlers
  const handleCreateFriendsRoom = useCallback((newRoom: FriendsRoom) => {
    setFriendsNotice(null);
    setFriendsRoom(newRoom);
  }, []);

  const handleJoinRoomByCode = useCallback(
    (code: string) => {
      setFriendsNotice(null);
      const target = friendsRoom ?? simJoinableRoom;
      if (target.code !== code) return;
      setFriendsRoom({
        ...target,
        localRole: 'guest',
        host: { name: 'Teman (Host)', present: true },
        guest: { name: 'Kamu (Tamu)', present: true },
      });
    },
    [friendsRoom, simJoinableRoom]
  );

  const handleUpdateFriendsLobbySettings = useCallback(
    (nextTime: TimeControlId, nextColorPref: FriendsColorPreference) => {
      setFriendsRoom((prev) =>
        prev ? { ...prev, timeMode: nextTime, colorPreference: nextColorPref } : null
      );
    },
    []
  );

  const handleStartFriendsMatch = useCallback(() => {
    if (!friendsRoom || !friendsRoom.guest?.present) return;
    const started = startFriendsGame(friendsRoom);
    setFriendsRoom(started);
    setIsFriendsModalOpen(false);
    setFriendsNotice(null);
    setActiveScreen('game');
    resetMatch({
      mode: 'friends',
      humanColor: started.assignedLocalColor ?? 'w',
      timeMode: started.timeMode,
    });
  }, [friendsRoom, resetMatch]);

  const handleLeaveFriendsLobby = useCallback(() => {
    if (!friendsRoom) return;
    if (friendsRoom.localRole === 'host') {
      const next = hostLeavesRoomBeforeStart(friendsRoom);
      setFriendsRoom(next);
      setFriendsNotice(
        `Host keluar sebelum mulai — room ${next.code} dibubarkan total dan kode hangus.`
      );
    } else {
      const next = guestLeavesRoom(friendsRoom);
      // Keep the waiting room intact so re-entering the same 6-char code works
      setSimJoinableRoom({ ...next, localRole: 'guest' });
      setFriendsRoom(null);
      setFriendsNotice(
        `Kamu keluar dari room ${next.code}. Room tetap menunggu tamu baru dengan kode yang sama.`
      );
    }
  }, [friendsRoom]);

  const handleFriendsRematch = useCallback(() => {
    if (!friendsRoom) return;
    const nextGame = startFriendsGame(friendsRoom);
    setFriendsRoom(nextGame);
    resetMatch({
      mode: 'friends',
      humanColor: nextGame.assignedLocalColor ?? 'w',
      timeMode: nextGame.timeMode,
    });
  }, [friendsRoom, resetMatch]);

  const handleFriendsNewRoom = useCallback(() => {
    setFriendsRoom(null);
    setFriendsNotice(null);
    setSimJoinableRoom({
      ...createFriendsRoom('10+2', 'random', 'guest'),
      guest: null,
    });
    setIsFriendsModalOpen(true);
  }, []);

  // Online Matchmaking Handlers (Casual & Ranked)
  const handleStartOnlineSearch = useCallback(
    (mode: OnlineMatchMode) => {
      if (mode === 'ranked') {
        if (!canAffordRankedStake(economy, rankedSession.stake)) return;
        setEconomy((prev) => lockStakeBalance(prev, rankedSession.stake));
      }
      setIsOnlineModeSelectOpen(false);
      setIsMatchmakingOpen(true);
      setRankedSession((prev) => startRankedSearchSession(prev.stake, prev.timeMode, mode));
    },
    [economy, rankedSession.stake]
  );

  const handleCancelOnlineSearch = useCallback(() => {
    setEconomy((prev) => releaseLockedStakeOnCancel(prev));
    setRankedSession((prev) =>
      createIdleRankedSession(prev.stake, prev.timeMode, prev.onlineMode)
    );
    setIsMatchmakingOpen(false);
    setIsOnlineModeSelectOpen(true);
  }, []);

  const handleRequestBackToMenu = useCallback(() => {
    // 1. Online matchmaking running -> cancel search & release 100% locked stake (if Ranked)
    if (rankedSession.phase === 'searching' || rankedSession.phase === 'timeout_options') {
      setEconomy((prev) => releaseLockedStakeOnCancel(prev));
      setRankedSession((prev) =>
        createIdleRankedSession(prev.stake, prev.timeMode, prev.onlineMode)
      );
      setIsMatchmakingOpen(false);
      setIsOnlineModeSelectOpen(false);
      setDismissedSafetyNetThisVisit(false);
      setDismissedCheckInThisVisit(false);
      setActiveScreen('home');
      return;
    }

    // 2. Active Online in-game (Ranked or Casual) -> require short confirmation
    if ((gameMode === 'ranked' || gameMode === 'casual') && isPlaying) {
      setIsRankedExitConfirmOpen(true);
      return;
    }

    // 3. Friends Lobby, Vs AI, Local 1v1, or finished match result -> clean up session/room & return to Home
    setFriendsRoom(null);
    setFriendsNotice(null);
    setSimJoinableRoom({
      ...createFriendsRoom('10+2', 'random', 'guest'),
      guest: null,
    });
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
    setDismissedSafetyNetThisVisit(false);
    setDismissedCheckInThisVisit(false);
    setActiveScreen('home');
  }, [rankedSession.phase, gameMode, isPlaying, resetMatch]);

  const handleConfirmRankedExitToMenu = useCallback(() => {
    if ((gameMode !== 'ranked' && gameMode !== 'casual') || !isPlaying) {
      setIsRankedExitConfirmOpen(false);
      return;
    }
    const settled = settleOnlineMatchEconomy(economy, gameMode, rankedSession.stake, 'loss');
    rankedSettledRef.current = true;
    setEconomy(settled.economy);
    setProfile((prev) =>
      recordMatchStats(prev, {
        outcome: 'loss',
        isRanked: gameMode === 'ranked',
        newRating: settled.economy.rating,
      })
    );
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
    setDismissedSafetyNetThisVisit(false);
    setDismissedCheckInThisVisit(false);
    setActiveScreen('home');
  }, [gameMode, isPlaying, economy, rankedSession.stake, resetMatch]);

  // Tahap 5 Shop, Inventory, Profile & Popup Queue Handlers
  const handleBuyCosmetic = useCallback(
    (slot: CosmeticSlot, itemId: string) => {
      const res = buyCosmeticItem({
        inventory,
        balance: economy.balance,
        slot,
        itemId,
        hasLegendAccess: legendActive,
        vipActive,
        supporterOwned: profile.membership.supporterOwned,
      });
      if (!res.ok) return;
      setInventory(res.inventory);
      setEconomy((prev) => ({ ...prev, balance: res.balance }));
    },
    [inventory, economy.balance, legendActive, vipActive, profile.membership.supporterOwned]
  );

  const handleEquipCosmetic = useCallback(
    (slot: CosmeticSlot, itemId: string) => {
      setInventory((prev) =>
        equipCosmeticItem({
          inventory: prev,
          slot,
          itemId,
          vipActive,
          supporterOwned: profile.membership.supporterOwned,
        })
      );
    },
    [vipActive, profile.membership.supporterOwned]
  );

  const handleActivateOrExtendVip = useCallback(() => {
    const nextExpiry = computeVipExtensionExpiry(
      profile.membership.vipExpiresAtMs,
      effectiveNowMs
    );
    setEconomy((prev) => ({ ...prev, balance: prev.balance + VIP_BONUS_COINS }));
    setProfile((prev) => ({
      ...prev,
      membership: {
        ...prev.membership,
        vipExpiresAtMs: nextExpiry,
        vipExpiredPendingNotice: false,
      },
    }));
  }, [profile.membership.vipExpiresAtMs, effectiveNowMs]);

  const handleBuySupporter = useCallback(() => {
    if (profile.membership.supporterOwned) return;
    setEconomy((prev) => ({ ...prev, balance: prev.balance + SUPPORTER_BONUS_COINS }));
    setProfile((prev) => ({
      ...prev,
      membership: {
        ...prev.membership,
        supporterOwned: true,
      },
    }));
  }, [profile.membership.supporterOwned]);

  const handleCompleteAdWatch = useCallback(() => {
    if (!adWatchPurpose) return;
    if (adWatchPurpose === 'safety_net') {
      setEconomy((prev) => ({
        ...prev,
        balance: prev.balance + SAFETY_NET_REWARD_COINS,
      }));
    } else {
      const claimed = claimShopAdReward(shopAds, todayWibDate);
      setShopAds(claimed.ads);
      if (claimed.rewardCoins > 0) {
        setEconomy((prev) => ({ ...prev, balance: prev.balance + claimed.rewardCoins }));
      }
    }
    setAdWatchPurpose(null);
  }, [adWatchPurpose, shopAds, todayWibDate]);

  const handleClaimWelcome = useCallback(() => {
    setWelcomeClaimed(true);
    setEconomy((prev) => ({
      ...prev,
      balance: prev.balance < WELCOME_BONUS_COINS ? prev.balance + WELCOME_BONUS_COINS : prev.balance,
    }));
  }, []);

  const handleClaimDailyCheckIn = useCallback(() => {
    if (!checkInStatus.canClaimToday) return;
    setEconomy((prev) => ({
      ...prev,
      balance: prev.balance + checkInStatus.rewardCoins,
    }));
    setCheckIn({
      lastClaimedWibDate: todayWibDate,
      lastClaimedDay: checkInStatus.nextDayIndex,
    });
    setProfile((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        totalCheckIns: prev.stats.totalCheckIns + 1,
      },
    }));
    setDismissedCheckInThisVisit(false);
  }, [checkInStatus, todayWibDate]);

  const isBoardLocked =
    !isPlaying ||
    pendingPromotion !== null ||
    rankedSession.phase === 'vs_screen' ||
    (gameMode === 'vs_ai' && gameState.turn === botColor);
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

  const localQuota = chatQuota[localPlayer];
  const chatCooldownSec = Math.max(0, Math.ceil((localQuota.cooldownUntilMs - chatNowMs) / 1000));
  const chatRemainingQuota = Math.max(0, CHAT_MAX_PER_MATCH - localQuota.sentCount);
  const bothDisconnected = disconnectState.bothDisconnectedRemainingMs !== null;

  const botProfile = BOT_PROFILES[botLevel];
  const timeLabel = TIME_CONTROLS[timeMode].label;

  const topIsBot = gameMode === 'vs_ai' && botColor === 'b';
  const bottomIsBot = gameMode === 'vs_ai' && botColor === 'w';

  const localNameDisplay = resolvePlayerNameDisplay({
    rating: economy.rating,
    profile,
    nowMs: effectiveNowMs,
  });

  const rankedOpponentDisplay = rankedSession.opponent
    ? resolveOpponentLegendDisplay({
        opponentRating: rankedSession.opponent.rating,
        disableOpponentRgb: profile.displaySettings.disableOpponentRgb,
      })
    : undefined;

  const isOnlineMode = gameMode === 'casual' || gameMode === 'ranked';

  const topPanelLabel =
    gameMode === 'vs_ai'
      ? topIsBot
        ? `${botProfile.nickname} ${botProfile.emoji}`
        : `${profile.playerName} (Hitam)`
      : gameMode === 'friends'
      ? localPlayer === 'b'
        ? `${profile.playerName} (Hitam)`
        : 'Teman (Hitam)'
      : isOnlineMode
      ? localPlayer === 'b'
        ? `${profile.playerName} (${economy.rating})`
        : `${rankedSession.opponent?.name ?? 'Lawan'} (${rankedSession.opponent?.rating ?? economy.rating})`
      : 'Hitam';

  const topPanelLabelNode =
    gameMode === 'local_1v1'
      ? undefined
      : (gameMode === 'vs_ai' && !topIsBot) ||
        ((gameMode === 'friends' || isOnlineMode) && localPlayer === 'b')
      ? (
        <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
          <StyledPlayerName name={profile.playerName} display={localNameDisplay} />
          <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
            {isOnlineMode ? `(${economy.rating})` : '(Hitam)'}
          </span>
        </span>
      )
      : isOnlineMode && localPlayer === 'w' && rankedSession.opponent && rankedOpponentDisplay
      ? (
        <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
          <StyledPlayerName
            name={rankedSession.opponent.name}
            display={rankedOpponentDisplay}
          />
          <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
            ({rankedSession.opponent.rating})
          </span>
        </span>
      )
      : undefined;

  const bottomPanelLabel =
    gameMode === 'vs_ai'
      ? bottomIsBot
        ? `${botProfile.nickname} ${botProfile.emoji}`
        : `${profile.playerName} (Putih)`
      : gameMode === 'friends'
      ? localPlayer === 'w'
        ? `${profile.playerName} (Putih)`
        : 'Teman (Putih)'
      : isOnlineMode
      ? localPlayer === 'w'
        ? `${profile.playerName} (${economy.rating})`
        : `${rankedSession.opponent?.name ?? 'Lawan'} (${rankedSession.opponent?.rating ?? economy.rating})`
      : 'Putih';

  const bottomPanelLabelNode =
    gameMode === 'local_1v1'
      ? undefined
      : (gameMode === 'vs_ai' && !bottomIsBot) ||
        ((gameMode === 'friends' || isOnlineMode) && localPlayer === 'w')
      ? (
        <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
          <StyledPlayerName name={profile.playerName} display={localNameDisplay} />
          <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
            {isOnlineMode ? `(${economy.rating})` : '(Putih)'}
          </span>
        </span>
      )
      : isOnlineMode && localPlayer === 'b' && rankedSession.opponent && rankedOpponentDisplay
      ? (
        <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
          <StyledPlayerName
            name={rankedSession.opponent.name}
            display={rankedOpponentDisplay}
          />
          <span className="text-[11px] text-[#9AA4B2] font-clock shrink-0">
            ({rankedSession.opponent.rating})
          </span>
        </span>
      )
      : undefined;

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

  // Home Sequential Popup Queue (1 -> 2 -> 3 -> 4)
  const homePopupQueue = useMemo(
    () =>
      buildHomePopupQueue({
        availableBalance: economy.balance,
        vipExpiredPendingNotice: profile.membership.vipExpiredPendingNotice,
        welcomeClaimed,
        canClaimCheckInToday: checkInStatus.canClaimToday,
        dismissedSafetyNetThisVisit,
        dismissedCheckInThisVisit,
      }),
    [
      economy.balance,
      profile.membership.vipExpiredPendingNotice,
      welcomeClaimed,
      checkInStatus.canClaimToday,
      dismissedSafetyNetThisVisit,
      dismissedCheckInThisVisit,
    ]
  );

  const isAnySubModalOpen =
    isSetupOpen ||
    isFriendsModalOpen ||
    isOnlineModeSelectOpen ||
    isMatchmakingOpen ||
    isShopOpen ||
    isInventoryOpen ||
    isProfileOpen ||
    isEventModalOpen ||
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
          onOpenEvent={() => setIsEventModalOpen(true)}
          onWatchSafetyNetAd={() => setAdWatchPurpose('safety_net')}
        />
      ) : (
        <main className="w-full max-w-[480px] h-[100dvh] max-h-[900px] flex flex-col justify-between overflow-hidden">
        {/* Top Mode + Time Control Bar */}
        <TimeControlBar
          gameMode={gameMode}
          selectedMode={timeMode}
          timeLocked={
            (isOnlineMode && (isPlaying || economy.lockedAmount > 0)) ||
            (gameMode === 'friends' && isPlaying)
          }
          restartDisabled={isOnlineMode && isPlaying}
          onSelectTimeMode={(nextTime) => {
            if (isOnlineMode && nextTime === 'unlimited') return;
            resetMatch({ timeMode: nextTime });
          }}
          onRestart={() => {
            if (gameMode === 'ranked') {
              if (isPlaying && economy.lockedAmount > 0) return;
              if (canAffordRankedStake(economy, rankedSession.stake)) {
                handleStartOnlineSearch('ranked');
              } else {
                setIsOnlineModeSelectOpen(true);
              }
            } else if (gameMode === 'casual') {
              if (isPlaying) return;
              handleStartOnlineSearch('casual');
            } else if (gameMode === 'friends') {
              setIsFriendsModalOpen(true);
            } else {
              resetMatch();
            }
          }}
          onBackToMenu={handleRequestBackToMenu}
        />

        {/* Core Chess Arena */}
        <section className="flex-1 flex flex-col justify-center gap-1 sm:gap-1.5 min-h-0">
          {/* 1-Line Portrait Header Strip Above Board */}
          <div className="px-3 flex items-center justify-between gap-2 text-[11px] text-[#A6B0BD]">
            <span className="truncate whitespace-nowrap font-medium">
              {headerStripLabel}
            </span>

            {isWniActive && (
              <button
                type="button"
                role="switch"
                aria-checked={wniChatEnabled}
                onClick={() => {
                  setWniChatEnabled((prev) => {
                    if (prev) setWniBubbleText(null);
                    return !prev;
                  });
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  wniChatEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#1A1E24] border-white/10 text-[#8D96A3]'
                }`}
              >
                Chat WNI: {wniChatEnabled ? 'ON' : 'OFF'}
              </button>
            )}

            {gameMode === 'vs_ai' && botLevel === 'easy' && (
              <button
                type="button"
                role="switch"
                aria-checked={easyAutoPromoteQueen}
                onClick={() => setEasyAutoPromoteQueen((prev) => !prev)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  easyAutoPromoteQueen
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#1A1E24] border-white/10 text-[#8D96A3]'
                }`}
              >
                Auto-Menteri: {easyAutoPromoteQueen ? 'ON' : 'OFF'}
              </button>
            )}

            {isOnlineMode && (
              <span
                className={`font-clock text-[11px] whitespace-nowrap shrink-0 ${
                  gameMode === 'casual' ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {gameMode === 'ranked' && economy.lockedAmount > 0
                  ? `🔒 ${economy.lockedAmount} · `
                  : ''}
                Rating {economy.rating}
              </span>
            )}

            {gameMode === 'friends' && friendsRoom && (
              <span className="font-clock text-[11px] text-emerald-300 whitespace-nowrap shrink-0">
                Room {friendsRoom.code} · G{friendsRoom.gameNumber}
              </span>
            )}
          </div>

          {/* Simultaneous disconnect banner */}
          {bothDisconnected && isPlaying && (
            <div className="mx-3 px-3 py-1 rounded-lg bg-red-950/70 border border-red-500/40 text-center text-[11px] font-medium text-red-200 font-clock">
              Keduanya terputus · Timer individu dijeda · Batal dalam{' '}
              {Math.ceil((disconnectState.bothDisconnectedRemainingMs ?? 0) / 1000)}d
            </div>
          )}

          {/* Top Player Panel: Black */}
          <div className="px-3">
            <PlayerPanel
              color="b"
              customLabel={topPanelLabel}
              customLabelNode={topPanelLabelNode}
              pieceSkin={equippedPiece}
              isActiveTurn={isPlaying && gameState.turn === 'b'}
              isClockPaused={isPromotionPaused && gameState.turn === 'b'}
              isThinking={topIsBot && isAiThinking}
              isUnlimited={isUnlimited}
              timeMs={blackTimeMs}
              capturedPieces={gameState.capturedByBlack}
              opponentCapturedPieces={gameState.capturedByWhite}
              inCheck={isPlaying && gameState.inCheck === 'b'}
              isConnected={disconnectState.b.connected}
              disconnectRemainingMs={disconnectState.b.remainingMs}
              bothDisconnected={bothDisconnected}
              chatBubbleText={chatBubbles.b?.text ?? null}
              aiChatBubbleText={topIsBot && isWniActive ? wniBubbleText : null}
              showMuteButton={isPlaying && gameMode !== 'vs_ai' && localPlayer === 'w'}
              isMuted={isOpponentMuted}
              onToggleMute={() => setIsOpponentMuted((prev) => !prev)}
            />
          </div>

          {/* Full-width Portrait Chessboard (edge-to-edge on mobile) */}
          <div className="relative w-full">
            <ChessBoard
              board={gameState.board}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              lastMove={gameState.lastMove}
              inCheck={gameState.inCheck}
              pendingPromotion={pendingPromotion}
              disabled={isBoardLocked}
              boardSkin={equippedBoard}
              pieceSkin={equippedPiece}
              onSquareClick={handleSquareClick}
            />

            {pendingPromotion?.phase === 'selecting' && (
              <PromotionModal
                color={pendingPromotion.color}
                remainingSeconds={pendingPromotion.remainingSelectSec}
                pieceSkin={equippedPiece}
                onSelect={handlePromotionSelect}
              />
            )}
          </div>

          {/* Bottom Player Panel: White */}
          <div className="px-3">
            <PlayerPanel
              color="w"
              customLabel={bottomPanelLabel}
              customLabelNode={bottomPanelLabelNode}
              pieceSkin={equippedPiece}
              isActiveTurn={isPlaying && gameState.turn === 'w'}
              isClockPaused={isPromotionPaused && gameState.turn === 'w'}
              isThinking={bottomIsBot && isAiThinking}
              isUnlimited={isUnlimited}
              timeMs={whiteTimeMs}
              capturedPieces={gameState.capturedByWhite}
              opponentCapturedPieces={gameState.capturedByBlack}
              inCheck={isPlaying && gameState.inCheck === 'w'}
              isConnected={disconnectState.w.connected}
              disconnectRemainingMs={disconnectState.w.remainingMs}
              bothDisconnected={bothDisconnected}
              chatBubbleText={chatBubbles.w?.text ?? null}
              aiChatBubbleText={bottomIsBot && isWniActive ? wniBubbleText : null}
              showMuteButton={isPlaying && gameMode !== 'vs_ai' && localPlayer === 'b'}
              isMuted={isOpponentMuted}
              onToggleMute={() => setIsOpponentMuted((prev) => !prev)}
            />
          </div>

          {/* Tahap 2 Action Bar: Tawar Remis · Menyerah · Chat */}
          {isPlaying && (
            <MatchActionBar
              canOfferDraw={canOffer}
              drawCooldownMoves={drawCooldownRemaining}
              hasPendingOffer={Boolean(drawOffer)}
              chatRemainingQuota={chatRemainingQuota}
              chatCooldownSec={chatCooldownSec}
              isChatOpen={isChatOpen}
              onOfferDraw={handleOfferDraw}
              onOpenResign={() => setResignConfirm({ side: localPlayer })}
              onToggleChat={() => setIsChatOpen((prev) => !prev)}
            />
          )}
        </section>

        {/* Quiet unboxed turn/move + wallet metadata footer */}
        <footer className="px-3 pb-1.5 pt-0.5 flex items-center justify-between text-[11px] text-[#7D8794]">
          <span className="font-clock">
            {economy.balance.toLocaleString('id-ID')} 🪙 · Rating {economy.rating} · L{gameState.fullmoveNumber}
          </span>
          <span>
            {pendingPromotion?.phase === 'delay'
              ? 'Menyiapkan promosi...'
              : pendingPromotion?.phase === 'selecting'
              ? 'Pilih bidak promosi'
              : isPlaying
              ? `Giliran ${gameState.turn === 'w' ? 'Putih' : 'Hitam'}`
              : 'Permainan selesai'}
          </span>
        </footer>
      </main>
      )}

      {/* Tahap 5: Sequential Home Popup Queue (1 -> 2 -> 3 -> 4) */}
      <HomePopupQueueModal
        activePopup={activeHomePopup}
        queueLength={homePopupQueue.length}
        availableBalance={economy.balance}
        vipActive={vipActive}
        checkInNextDay={checkInStatus.nextDayIndex}
        checkInRewardCoins={checkInStatus.rewardCoins}
        checkInWasReset={checkInStatus.wasResetForMissedDay}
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
        onClaimDailyCheckIn={handleClaimDailyCheckIn}
        onCheckInLater={() => setDismissedCheckInThisVisit(true)}
      />

      {/* Tahap 5: Simulated Full-Ad Watcher (Safety Net +20 / Shop Ad +100) */}
      {adWatchPurpose && (
        <AdWatchModal
          purpose={adWatchPurpose}
          rewardCoins={
            adWatchPurpose === 'safety_net'
              ? SAFETY_NET_REWARD_COINS
              : SHOP_AD_REWARD_COINS
          }
          onCompleteClaim={handleCompleteAdWatch}
        />
      )}

      {/* Tahap 5: Shop (Khusus Beli & Iklan Shop) */}
      {isShopOpen && (
        <ShopModal
          balance={economy.balance}
          lockedAmount={economy.lockedAmount}
          inventory={inventory}
          shopAds={shopAds}
          todayWibDate={todayWibDate}
          hasLegendAccess={legendActive}
          vipActive={vipActive}
          supporterOwned={profile.membership.supporterOwned}
          onBuyCosmetic={handleBuyCosmetic}
          onBuyVip={handleActivateOrExtendVip}
          onBuySupporter={handleBuySupporter}
          onWatchShopAd={() => setAdWatchPurpose('shop_ad')}
          onClose={() => setIsShopOpen(false)}
        />
      )}

      {/* Tahap 5: Inventory (Khusus Pasang) */}
      {isInventoryOpen && (
        <InventoryModal
          inventory={inventory}
          vipActive={vipActive}
          supporterOwned={profile.membership.supporterOwned}
          onEquipCosmetic={handleEquipCosmetic}
          onClose={() => setIsInventoryOpen(false)}
        />
      )}

      {/* Tahap 5: Profil, Title & LEGEND */}
      {isProfileOpen && (
        <ProfileModal
          profile={profile}
          rating={economy.rating}
          nowMs={effectiveNowMs}
          onUpdateUsername={(nextUsername) => {
            const updatedAtMs = Date.now();
            setProfile((prev) => ({
              ...prev,
              playerName: nextUsername,
              usernameUpdatedAtMs: updatedAtMs,
            }));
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
          onClose={() => setIsProfileOpen(false)}
        />
      )}

      {/* Event & Hadiah (Daily Check-in & Events) */}
      {isEventModalOpen && (
        <EventModal
          vipActive={vipActive}
          checkInStatus={checkInStatus}
          onClaimCheckIn={handleClaimDailyCheckIn}
          onClose={() => setIsEventModalOpen(false)}
        />
      )}

      {/* Setup Play vs AI Modal */}
      {isSetupOpen && (
        <VsAiSetupModal
          currentBotLevel={botLevel}
          currentHumanColor={humanColor}
          currentTimeMode={timeMode}
          easyAutoPromoteQueen={easyAutoPromoteQueen}
          wniChatEnabled={wniChatEnabled}
          onToggleWniChat={(nextValue) => {
            setWniChatEnabled(nextValue);
            if (!nextValue) setWniBubbleText(null);
          }}
          onStartMatch={(cfg) => {
            setIsSetupOpen(false);
            setActiveScreen('game');
            resetMatch(cfg);
          }}
          onClose={() => setIsSetupOpen(false)}
        />
      )}

      {/* Tahap 4: Play vs Friends Lobby Modal */}
      {isFriendsModalOpen && (
        <FriendsLobbyModal
          room={friendsRoom}
          availableSimRoom={friendsRoom ?? simJoinableRoom}
          noticeMessage={friendsNotice}
          onCreateRoom={handleCreateFriendsRoom}
          onJoinRoomByCode={handleJoinRoomByCode}
          onUpdateLobbySettings={handleUpdateFriendsLobbySettings}
          onStartFriendsMatch={handleStartFriendsMatch}
          onLeaveRoom={handleLeaveFriendsLobby}
          onBackToMenu={handleRequestBackToMenu}
          onClose={() => setIsFriendsModalOpen(false)}
        />
      )}

      {/* Play Online: Modal Pilih Casual vs Ranked */}
      {isOnlineModeSelectOpen && (
        <OnlineModeSelectModal
          economy={economy}
          selectedStake={rankedSession.stake}
          selectedTimeMode={rankedSession.timeMode}
          onSelectStake={(stake: RankedStake) =>
            setRankedSession((prev) => ({ ...prev, stake, abortNotice: null }))
          }
          onSelectTime={(rt: RankedTimeControlId) =>
            setRankedSession((prev) => ({ ...prev, timeMode: rt, abortNotice: null }))
          }
          onChooseCasual={() => handleStartOnlineSearch('casual')}
          onChooseRanked={() => handleStartOnlineSearch('ranked')}
          onClose={() => setIsOnlineModeSelectOpen(false)}
        />
      )}

      {/* Play Online: Modal Pencarian Lawan (Casual / Ranked) */}
      {isMatchmakingOpen &&
        (rankedSession.phase === 'searching' ||
          rankedSession.phase === 'timeout_options') && (
          <MatchmakingModal
            economy={economy}
            session={rankedSession}
            onCancelSearch={handleCancelOnlineSearch}
            onContinueExpandedSearch={() =>
              setRankedSession((prev) => continueExpandedSearch(prev))
            }
            onBackToMenu={handleRequestBackToMenu}
          />
        )}

      {/* Non-Skippable 3-Second Online VS Screen */}
      {rankedSession.phase === 'vs_screen' && rankedSession.opponent && (
        <VsScreenOverlay
          onlineMode={rankedSession.onlineMode}
          playerName={profile.playerName}
          playerRating={economy.rating}
          playerTitle={effectiveActiveTitle}
          playerNameDisplay={localNameDisplay}
          opponentNameDisplay={rankedOpponentDisplay}
          pieceSkin={equippedPiece}
          localColor={rankedSession.localColor}
          opponent={rankedSession.opponent}
          stake={rankedSession.stake}
          timeMode={rankedSession.timeMode}
          countdownSec={rankedSession.vsCountdownSec}
        />
      )}

      {/* Draw Offer Popup (non-blocking clock) */}
      {activeScreen === 'game' && isPlaying && gameMode !== 'vs_ai' && drawOffer && (
        <DrawOfferModal
          offer={drawOffer}
          onAccept={handleAcceptDraw}
          onReject={handleRejectDraw}
        />
      )}

      {/* Resign Confirmation Popup (clock keeps running) */}
      {activeScreen === 'game' && isPlaying && resignConfirm && (
        <ResignModal
          side={resignConfirm.side}
          onCancel={() => setResignConfirm(null)}
          onConfirmResign={handleConfirmResign}
        />
      )}

      {/* Active Online (Ranked / Casual) Exit-to-Menu Confirmation Modal */}
      {activeScreen === 'game' && isPlaying && isOnlineMode && isRankedExitConfirmOpen && (
        <RankedExitModal
          stake={rankedSession.stake}
          isCasual={gameMode === 'casual'}
          onCancel={() => setIsRankedExitConfirmOpen(false)}
          onConfirmExit={handleConfirmRankedExitToMenu}
        />
      )}

      {/* Quick Chat Preset Drawer */}
      {activeScreen === 'game' && isPlaying && isChatOpen && (
        <QuickChatPanel
          senderSide={localPlayer}
          sentCount={localQuota.sentCount}
          cooldownRemainingSec={chatCooldownSec}
          onSend={(text) => sendQuickChat(localPlayer, text)}
          onClose={() => setIsChatOpen(false)}
        />
      )}

      {/* Result Modal (Friends auto-swap rematch / Casual / Ranked 5% fee + rating breakdown / AI / 1v1) */}
      {activeScreen === 'game' &&
        !resultModalDelayed &&
        !isOnlineModeSelectOpen &&
        !isMatchmakingOpen &&
        !isFriendsModalOpen &&
        !isSetupOpen &&
        rankedSession.phase !== 'vs_screen' && (
          <GameResultModal
            result={effectiveResult}
            gameMode={gameMode}
            nextFriendsColor={nextFriendsColor}
            rankedSummary={isOnlineMode ? rankedSummary : null}
            onRestart={() => {
              if (gameMode === 'ranked') {
                if (canAffordRankedStake(economy, rankedSession.stake)) {
                  handleStartOnlineSearch('ranked');
                } else {
                  setIsOnlineModeSelectOpen(true);
                }
              } else if (gameMode === 'casual') {
                handleStartOnlineSearch('casual');
              } else {
                resetMatch();
              }
            }}
            onFriendsRematch={handleFriendsRematch}
            onFriendsNewRoom={handleFriendsNewRoom}
            onBackToMenu={handleRequestBackToMenu}
          />
        )}
    </div>
  );
}
