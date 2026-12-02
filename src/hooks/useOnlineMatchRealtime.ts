import { useEffect, useRef } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { GameMode } from '../engine/ai';
import type { BotLevel } from '../engine/ai';
import type { DisconnectManagerState } from '../engine/disconnectTimer';
import {
  DRAW_OFFER_TIMEOUT_SEC,
  applyDrawRejectionCooldown,
  createAgreedDrawResult,
  createResignResult,
} from '../engine/matchState';
import type {
  DrawCooldownState,
  DrawOfferState,
  MatchResult,
  MoveCountByColor,
} from '../engine/matchState';
import {
  START_FEN,
  TIME_CONTROLS,
  fenToGameState,
  gameStateToFen,
  opponentOf,
} from '../engine/rules';
import type {
  Color,
  GameState,
  PendingPromotion,
  Square,
  TimeControlId,
} from '../engine/rules';
import type { FriendsRoom } from '../features/friendsLobby';
import type { OnlineMatchRow } from '../lib/supabase';
import {
  fetchPlayerById,
  pushOnlineMatchFinish,
  subscribeOnlineMatch,
} from '../lib/supabaseService';
import type { OnlineBroadcastEvent } from '../lib/supabaseService';
import { playChessSound } from '../utils/sound';

interface ResetMatchConfig {
  mode?: GameMode;
  botLevel?: BotLevel;
  humanColor?: Color;
  timeMode?: TimeControlId;
  easyAutoPromoteQueen?: boolean;
  wniChatEnabled?: boolean;
}

interface FriendOpponentMeta {
  name: string;
  rating: number;
  legendPermanent: boolean;
}

interface UseOnlineMatchRealtimeParams {
  onlineMatchId: string | null;
  playerId: string;
  activeScreen: 'home' | 'game';
  isPlaying: boolean;
  isOnlineRealtimeMatch: boolean;
  localPlayer: Color;
  activeScreenRef: MutableRefObject<'home' | 'game'>;
  gameStateRef: MutableRefObject<GameState>;
  timeModeRef: MutableRefObject<TimeControlId>;
  overrideResultRef: MutableRefObject<MatchResult | null>;
  moveCountsRef: MutableRefObject<MoveCountByColor>;
  localPlayerRef: MutableRefObject<Color>;
  isOpponentMutedRef: MutableRefObject<boolean>;
  resetMatchRef: MutableRefObject<(nextConfig?: ResetMatchConfig) => void>;
  matchBroadcastRef: MutableRefObject<((event: OnlineBroadcastEvent) => void) | null>;
  opponentLastSeenLocalMsRef: MutableRefObject<number>;
  prevOpponentServerSeenRef: MutableRefObject<string | null>;
  setOnlineMatchRow: Dispatch<SetStateAction<OnlineMatchRow | null>>;
  setOnlineMatchId: Dispatch<SetStateAction<string | null>>;
  setFriendOpponentMeta: Dispatch<SetStateAction<FriendOpponentMeta | null>>;
  setFriendsRoom: Dispatch<SetStateAction<FriendsRoom | null>>;
  setIsFriendsModalOpen: Dispatch<SetStateAction<boolean>>;
  setFriendsNotice: Dispatch<SetStateAction<string | null>>;
  setActiveScreen: Dispatch<SetStateAction<'home' | 'game'>>;
  updateClockSide: (
    side: Color,
    updater: (prev: number | null) => number | null
  ) => number | null;
  setMoveCounts: Dispatch<SetStateAction<MoveCountByColor>>;
  setGameState: Dispatch<SetStateAction<GameState>>;
  setSelectedSquare: Dispatch<SetStateAction<Square | null>>;
  setPendingPromotion: Dispatch<SetStateAction<PendingPromotion | null>>;
  setOverrideResult: Dispatch<SetStateAction<MatchResult | null>>;
  setDrawOffer: Dispatch<SetStateAction<DrawOfferState | null>>;
  setDrawCooldownUntilMove: Dispatch<SetStateAction<DrawCooldownState>>;
  setDisconnectState: Dispatch<SetStateAction<DisconnectManagerState>>;
  onIncomingChat: (sender: Color, text: string) => void;
}

export function useOnlineMatchRealtime({
  onlineMatchId,
  playerId,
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
  onIncomingChat,
}: UseOnlineMatchRealtimeParams) {
  const opponentPresentRef = useRef<boolean>(false);

  const onIncomingChatRef = useRef(onIncomingChat);
  onIncomingChatRef.current = onIncomingChat;

  const updateClockSideRef = useRef(updateClockSide);
  updateClockSideRef.current = updateClockSide;

  // Real-Time Online Match Subscription (Casual, Ranked & Friend Room) + Presence + Broadcast Chat/Draw
  useEffect(() => {
    if (!onlineMatchId) {
      opponentPresentRef.current = false;
      matchBroadcastRef.current = null;
      return;
    }

    opponentPresentRef.current = false;

    const handleIncomingMatchRow = async (row: OnlineMatchRow) => {
      setOnlineMatchRow(row);

      // 1. Waiting Friend Room -> Guest joined & game turned active
      if (
        row.mode === 'friend' &&
        row.status === 'active' &&
        row.black_player_id &&
        activeScreenRef.current === 'home'
      ) {
        const guestPlayer = await fetchPlayerById(row.black_player_id);
        const guestName = guestPlayer?.username ?? 'Teman';
        setFriendOpponentMeta({
          name: guestName,
          rating: guestPlayer?.rating ?? 1000,
          legendPermanent: Boolean(guestPlayer?.legend_permanent),
        });
        setFriendsRoom((prev) =>
          prev
            ? {
                ...prev,
                timeMode: row.time_control,
                guest: { name: guestName, present: true },
                status: 'playing',
                assignedLocalColor: 'w',
                gameNumber: Math.max(1, prev.gameNumber + 1),
              }
            : null
        );
        opponentLastSeenLocalMsRef.current = Date.now();
        prevOpponentServerSeenRef.current = row.black_last_seen;
        setIsFriendsModalOpen(false);
        setFriendsNotice(null);
        setActiveScreen('game');
        resetMatchRef.current({
          mode: 'friends',
          humanColor: 'w',
          timeMode: row.time_control,
        });
        return;
      }

      // 2. Host cancelled waiting friend room
      if (
        row.mode === 'friend' &&
        row.status === 'cancelled' &&
        activeScreenRef.current === 'home'
      ) {
        setFriendsRoom(null);
        setOnlineMatchId(null);
        setOnlineMatchRow(null);
        return;
      }

      // 3. Friend Rematch triggered (status active & START_FEN after previous game ended)
      if (
        row.mode === 'friend' &&
        row.status === 'active' &&
        row.fen === START_FEN &&
        gameStateRef.current.result.status !== 'playing'
      ) {
        const newLocalColor: Color =
          row.white_player_id === playerId ? 'w' : 'b';
        opponentLastSeenLocalMsRef.current = Date.now();
        prevOpponentServerSeenRef.current =
          newLocalColor === 'w' ? row.black_last_seen : row.white_last_seen;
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
        resetMatchRef.current({
          mode: 'friends',
          humanColor: newLocalColor,
          timeMode: row.time_control,
        });
        return;
      }

      // 4. Refresh opponent heartbeat timestamp when opponent seen timestamp changes
      const myColorInRow: Color =
        row.white_player_id === playerId ? 'w' : 'b';
      const oppLastSeen =
        myColorInRow === 'w' ? row.black_last_seen : row.white_last_seen;
      if (oppLastSeen && oppLastSeen !== prevOpponentServerSeenRef.current) {
        prevOpponentServerSeenRef.current = oppLastSeen;
        opponentLastSeenLocalMsRef.current = Date.now();
      }

      // 5. Sync Board FEN if remote move arrived
      const localFen = gameStateToFen(gameStateRef.current);
      if (row.fen && row.fen !== localFen) {
        opponentLastSeenLocalMsRef.current = Date.now();
        const reconstructed = fenToGameState(
          row.fen,
          row.last_move ?? null,
          gameStateRef.current.positionCounts
        );
        const cfg = TIME_CONTROLS[row.time_control ?? timeModeRef.current];
        const oppColor = opponentOf(myColorInRow);
        if (cfg.initialMs !== null && cfg.incrementMs > 0 && reconstructed.result.status === 'playing') {
          updateClockSideRef.current(oppColor, (prev) =>
            prev !== null ? prev + cfg.incrementMs : null
          );
        }
        setMoveCounts((prev) => ({
          ...prev,
          [oppColor]: prev[oppColor] + 1,
        }));
        setGameState(reconstructed);
        setSelectedSquare(null);
        setPendingPromotion(null);

        if (reconstructed.result.status !== 'playing') {
          playChessSound('end');
        } else if (reconstructed.inCheck) {
          playChessSound('check');
        } else {
          playChessSound('move');
        }
      }

      // 6. Sync Remote Match Finish (resign, disconnect_forfeit, draw_agreement, timeout)
      if (row.status === 'finished' && overrideResultRef.current === null) {
        const gsStatus = gameStateRef.current.result.status;
        if (gsStatus === 'playing') {
          if (row.end_reason === 'resign' && row.winner_color) {
            setOverrideResult(createResignResult(opponentOf(row.winner_color)));
            playChessSound('end');
          } else if (row.end_reason === 'disconnect_forfeit' && row.winner_color) {
            setOverrideResult({
              status: 'disconnect_forfeit',
              winner: row.winner_color,
              disconnectedSide: opponentOf(row.winner_color),
            });
            playChessSound('end');
          } else if (row.end_reason === 'draw_agreement') {
            setOverrideResult(createAgreedDrawResult());
            playChessSound('end');
          } else if (row.end_reason === 'timeout' && row.winner_color) {
            setOverrideResult({
              status: 'timeout',
              winner: row.winner_color,
            });
            playChessSound('end');
          } else if (row.end_reason === 'timeout_insufficient_material') {
            setOverrideResult({
              status: 'draw',
              reason: 'timeout_insufficient_material',
            });
            playChessSound('end');
          }
        }
      }
    };

    const { sendBroadcast, unsubscribe } = subscribeOnlineMatch({
      matchId: onlineMatchId,
      playerId,
      onRowUpdate: (row) => {
        void handleIncomingMatchRow(row);
      },
      onOpponentPresenceChange: (isPresent) => {
        opponentPresentRef.current = isPresent;
        if (isPresent) {
          opponentLastSeenLocalMsRef.current = Date.now();
        }
      },
      onBroadcastEvent: (event) => {
        opponentLastSeenLocalMsRef.current = Date.now();
        if (event.type === 'chat') {
          if (event.sender !== localPlayerRef.current && !isOpponentMutedRef.current) {
            onIncomingChatRef.current(event.sender, event.text);
          }
        } else if (event.type === 'draw_offer') {
          if (event.from !== localPlayerRef.current) {
            setDrawOffer({
              from: event.from,
              remainingSec: DRAW_OFFER_TIMEOUT_SEC,
            });
          }
        } else if (event.type === 'draw_accept') {
          setDrawOffer(null);
          setOverrideResult(createAgreedDrawResult());
          playChessSound('end');
        } else if (event.type === 'draw_reject') {
          setDrawOffer(null);
          setDrawCooldownUntilMove((prev) =>
            applyDrawRejectionCooldown(localPlayerRef.current, moveCountsRef.current, prev)
          );
        }
      },
    });

    matchBroadcastRef.current = sendBroadcast;

    return () => {
      opponentPresentRef.current = false;
      matchBroadcastRef.current = null;
      unsubscribe();
    };
  }, [
    onlineMatchId,
    playerId,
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
    setMoveCounts,
    setGameState,
    setSelectedSquare,
    setPendingPromotion,
    setOverrideResult,
    setDrawOffer,
    setDrawCooldownUntilMove,
  ]);

  // Online Presence-backed 10s Warning & 30s Opponent Disconnect Detector (no periodic DB writes)
  useEffect(() => {
    if (
      activeScreen !== 'game' ||
      !isPlaying ||
      !isOnlineRealtimeMatch ||
      !onlineMatchId
    ) {
      return;
    }

    opponentLastSeenLocalMsRef.current = Date.now();

    const disconnectCheckTimer = window.setInterval(() => {
      if (opponentPresentRef.current) {
        opponentLastSeenLocalMsRef.current = Date.now();
      }
      const silentMs = Date.now() - opponentLastSeenLocalMsRef.current;
      const oppColor = opponentOf(localPlayer);

      if (silentMs >= 30_000) {
        setOverrideResult({
          status: 'disconnect_forfeit',
          winner: localPlayer,
          disconnectedSide: oppColor,
        });
        playChessSound('end');
        void pushOnlineMatchFinish({
          matchId: onlineMatchId,
          playerId,
          winnerColor: localPlayer,
          endReason: 'disconnect_forfeit',
        });
        return;
      }

      const nextConnected = silentMs < 10_000;
      const nextRemainingMs = Math.max(0, 30_000 - silentMs);
      const nextHasActiveTimer = silentMs >= 10_000;

      setDisconnectState((prev) => {
        const cur = prev[oppColor];
        if (
          cur.connected === nextConnected &&
          !cur.hasActiveTimer &&
          !nextHasActiveTimer
        ) {
          return prev;
        }
        return {
          ...prev,
          [oppColor]: {
            connected: nextConnected,
            remainingMs: nextRemainingMs,
            hasActiveTimer: nextHasActiveTimer,
          },
        };
      });
    }, 1000);

    return () => {
      window.clearInterval(disconnectCheckTimer);
    };
  }, [
    activeScreen,
    isPlaying,
    isOnlineRealtimeMatch,
    onlineMatchId,
    localPlayer,
    playerId,
    opponentLastSeenLocalMsRef,
    setOverrideResult,
    setDisconnectState,
  ]);
}
