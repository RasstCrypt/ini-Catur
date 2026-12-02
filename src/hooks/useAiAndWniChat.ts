import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { pickWniClosingLine, pickWniPlayingLine } from '../components/aiChatBubble/wniLines';
import { requestAiMove, shouldAiAcceptDraw } from '../engine/ai';
import type { BotLevel, GameMode } from '../engine/ai';
import {
  applyDrawRejectionCooldown,
  createAgreedDrawResult,
} from '../engine/matchState';
import type {
  DrawCooldownState,
  DrawOfferState,
  MatchResult,
  MoveCountByColor,
  ResignConfirmState,
} from '../engine/matchState';
import type { Color, GameState, LegalMove, PendingPromotion, PromotionPieceType } from '../engine/rules';
import { playChessSound } from '../utils/sound';

interface UseAiAndWniChatParams {
  activeScreen: 'home' | 'game';
  gameMode: GameMode;
  botLevel: BotLevel;
  botColor: Color;
  localPlayer: Color;
  isPlaying: boolean;
  isSetupOpen: boolean;
  isWniActive: boolean;
  wniChatEnabled: boolean;
  pendingPromotion: PendingPromotion | null;
  gameState: GameState;
  gameStateRef: MutableRefObject<GameState>;
  botJustCapturedRef: MutableRefObject<boolean>;
  effectiveResult: MatchResult;
  moveHistoryUci: string[];
  drawOffer: DrawOfferState | null;
  moveCounts: MoveCountByColor;
  commitMove: (move: LegalMove, promotionPiece?: PromotionPieceType, fromRemote?: boolean) => void;
  setDrawOffer: (offer: DrawOfferState | null) => void;
  setDrawCooldownUntilMove: (
    updater: (prev: DrawCooldownState) => DrawCooldownState
  ) => void;
  setOverrideResult: (res: MatchResult | null) => void;
  setResignConfirm: (val: ResignConfirmState | null) => void;
  setIsChatOpen: (open: boolean) => void;
  setIsRankedExitConfirmOpen: (open: boolean) => void;
}

export function useAiAndWniChat({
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
}: UseAiAndWniChatParams) {
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [wniBubbleText, setWniBubbleText] = useState<string | null>(null);
  const [resultModalDelayed, setResultModalDelayed] = useState(false);
  const closingSequenceTriggeredRef = useRef(false);

  const resetAiAndWniState = useCallback(() => {
    setIsAiThinking(false);
    setWniBubbleText(null);
    setResultModalDelayed(false);
    botJustCapturedRef.current = false;
    closingSequenceTriggeredRef.current = false;
  }, [botJustCapturedRef]);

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
  }, [
    isPlaying,
    isWniActive,
    wniChatEnabled,
    effectiveResult,
    botColor,
    setIsChatOpen,
    setDrawOffer,
    setResignConfirm,
    setIsRankedExitConfirmOpen,
  ]);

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
  }, [
    activeScreen,
    gameMode,
    isPlaying,
    isSetupOpen,
    pendingPromotion,
    gameState,
    botColor,
    botLevel,
    moveHistoryUci,
    commitMove,
  ]);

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
  }, [isPlaying, isWniActive, wniChatEnabled, localPlayer, gameStateRef, botJustCapturedRef]);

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
  }, [
    gameMode,
    isPlaying,
    drawOffer,
    localPlayer,
    botColor,
    botLevel,
    moveCounts,
    gameStateRef,
    setDrawOffer,
    setOverrideResult,
    setDrawCooldownUntilMove,
  ]);

  return {
    isAiThinking,
    wniBubbleText,
    setWniBubbleText,
    resultModalDelayed,
    resetAiAndWniState,
  };
}
