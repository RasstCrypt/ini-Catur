import { useCallback, useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import type { MatchResult } from '../engine/matchState';
import { resolveTimeoutResult } from '../engine/rules';
import type { Color, GameState, PendingPromotion } from '../engine/rules';
import { pushOnlineMatchFinish } from '../lib/supabaseService';
import { playChessSound } from '../utils/sound';

interface UseMatchClockParams {
  initialMs: number | null;
  isInBoardPlay: boolean;
  isUnlimited: boolean;
  pendingPromotion: PendingPromotion | null;
  turn: Color;
  gameStateRef: MutableRefObject<GameState>;
  overrideResultRef: MutableRefObject<MatchResult | null>;
  isOnlineRealtimeMatch: boolean;
  onlineMatchId: string | null;
  playerId: string;
  onTimeoutApply: (nextState: GameState) => void;
}

export function useMatchClock({
  initialMs,
  isInBoardPlay,
  isUnlimited,
  pendingPromotion,
  turn,
  gameStateRef,
  overrideResultRef,
  isOnlineRealtimeMatch,
  onlineMatchId,
  playerId,
  onTimeoutApply,
}: UseMatchClockParams) {
  const timeoutHandledRef = useRef(false);

  // Isolated 100ms clock store so clock ticks do not trigger full App / ChessBoard re-renders
  const clockStoreRef = useRef<{
    w: number | null;
    b: number | null;
    listeners: { w: Set<() => void>; b: Set<() => void> };
  } | null>(null);
  if (!clockStoreRef.current) {
    clockStoreRef.current = {
      w: initialMs,
      b: initialMs,
      listeners: { w: new Set(), b: new Set() },
    };
  }

  const subscribeClockTime = useCallback((side: Color, listener: () => void) => {
    const listeners = clockStoreRef.current!.listeners[side];
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const getClockTimeMs = useCallback((side: Color) => {
    return clockStoreRef.current![side];
  }, []);

  const updateClockSide = useCallback(
    (side: Color, updater: (prev: number | null) => number | null): number | null => {
      const store = clockStoreRef.current!;
      const prev = store[side];
      const next = updater(prev);
      if (next === prev) return prev;
      store[side] = next;
      store.listeners[side].forEach((listener) => listener());
      return next;
    },
    []
  );

  const resetClocks = useCallback(
    (nextInitialMs: number | null) => {
      timeoutHandledRef.current = false;
      for (const side of ['w', 'b'] as const) {
        updateClockSide(side, () => nextInitialMs);
      }
    },
    [updateClockSide]
  );

  const isInBoardPlayRef = useRef(isInBoardPlay);
  isInBoardPlayRef.current = isInBoardPlay;

  const isUnlimitedRef = useRef(isUnlimited);
  isUnlimitedRef.current = isUnlimited;

  const pendingPromotionRef = useRef(pendingPromotion);
  pendingPromotionRef.current = pendingPromotion;

  const isOnlineRealtimeMatchRef = useRef(isOnlineRealtimeMatch);
  isOnlineRealtimeMatchRef.current = isOnlineRealtimeMatch;

  const onlineMatchIdRef = useRef(onlineMatchId);
  onlineMatchIdRef.current = onlineMatchId;

  const playerIdRef = useRef(playerId);
  playerIdRef.current = playerId;

  const onTimeoutApplyRef = useRef(onTimeoutApply);
  onTimeoutApplyRef.current = onTimeoutApply;

  const handleClockTimeout = useCallback((timedOutSide: Color) => {
    if (
      !isInBoardPlayRef.current ||
      isUnlimitedRef.current ||
      pendingPromotionRef.current ||
      timeoutHandledRef.current ||
      gameStateRef.current.result.status !== 'playing' ||
      overrideResultRef.current !== null
    ) {
      return;
    }

    timeoutHandledRef.current = true;
    const nextState = resolveTimeoutResult(gameStateRef.current, timedOutSide);
    onTimeoutApplyRef.current(nextState);
    playChessSound('end');

    if (isOnlineRealtimeMatchRef.current && onlineMatchIdRef.current) {
      void pushOnlineMatchFinish({
        matchId: onlineMatchIdRef.current,
        playerId: playerIdRef.current,
        winnerColor:
          nextState.result.status === 'timeout' ? nextState.result.winner : null,
        endReason:
          nextState.result.status === 'timeout'
            ? 'timeout'
            : 'timeout_insufficient_material',
      });
    }
  }, [gameStateRef, overrideResultRef]);

  useEffect(() => {
    if (!isInBoardPlay || isUnlimited || pendingPromotion) return;

    let lastTick = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastTick;
      lastTick = now;

      const currentTurn = gameStateRef.current.turn;
      const nextMs = updateClockSide(currentTurn, (prev) =>
        prev === null ? null : Math.max(0, prev - elapsed)
      );
      if (nextMs === 0) {
        handleClockTimeout(currentTurn);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [
    isInBoardPlay,
    isUnlimited,
    pendingPromotion,
    turn,
    gameStateRef,
    updateClockSide,
    handleClockTimeout,
  ]);

  // Handle case where a side's clock is already 0 when entering/resuming board play
  useEffect(() => {
    if (!isInBoardPlay || isUnlimited || pendingPromotion) return;
    const store = clockStoreRef.current!;
    for (const side of ['w', 'b'] as const) {
      if (store[side] === 0) {
        handleClockTimeout(side);
        break;
      }
    }
  }, [isInBoardPlay, isUnlimited, pendingPromotion, handleClockTimeout]);

  return {
    subscribeClockTime,
    getClockTimeMs,
    updateClockSide,
    resetClocks,
  };
}
