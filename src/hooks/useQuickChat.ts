import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import {
  CHAT_BUBBLE_DURATION_MS,
  CHAT_COOLDOWN_MS,
  CHAT_MAX_PER_MATCH,
} from '../components/quickChat/constants';
import type { ChatBubbleState, PlayerChatQuota } from '../components/quickChat/constants';
import type { Color } from '../engine/rules';
import type { OnlineBroadcastEvent } from '../lib/supabaseService';

const INITIAL_CHAT_QUOTA: Record<Color, PlayerChatQuota> = {
  w: { sentCount: 0, cooldownUntilMs: 0 },
  b: { sentCount: 0, cooldownUntilMs: 0 },
};

interface UseQuickChatParams {
  isPlaying: boolean;
  localPlayer: Color;
  botColor: Color;
  isOnlineRealtimeMatch: boolean;
  matchBroadcastRef: MutableRefObject<((event: OnlineBroadcastEvent) => void) | null>;
}

export function useQuickChat({
  isPlaying,
  localPlayer,
  botColor,
  isOnlineRealtimeMatch,
  matchBroadcastRef,
}: UseQuickChatParams) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatQuota, setChatQuota] = useState<Record<Color, PlayerChatQuota>>(INITIAL_CHAT_QUOTA);
  const [chatNowMs, setChatNowMs] = useState(() => Date.now());
  const [chatBubbles, setChatBubbles] = useState<Record<Color, ChatBubbleState | null>>({
    w: null,
    b: null,
  });
  const [isOpponentMuted, setIsOpponentMuted] = useState(false);

  const isOpponentMutedRef = useRef(isOpponentMuted);
  isOpponentMutedRef.current = isOpponentMuted;

  const anyChatCoolingDown =
    chatQuota.w.cooldownUntilMs > chatNowMs || chatQuota.b.cooldownUntilMs > chatNowMs;

  useEffect(() => {
    if (!anyChatCoolingDown) return;
    const id = window.setInterval(() => setChatNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [anyChatCoolingDown]);

  useEffect(() => {
    if (!chatBubbles.w) return;
    const id = window.setTimeout(
      () => setChatBubbles((prev) => ({ ...prev, w: null })),
      CHAT_BUBBLE_DURATION_MS
    );
    return () => window.clearTimeout(id);
  }, [chatBubbles.w?.id]);

  useEffect(() => {
    if (!chatBubbles.b) return;
    const id = window.setTimeout(
      () => setChatBubbles((prev) => ({ ...prev, b: null })),
      CHAT_BUBBLE_DURATION_MS
    );
    return () => window.clearTimeout(id);
  }, [chatBubbles.b?.id]);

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

      if (isOnlineRealtimeMatch && sender === localPlayer) {
        matchBroadcastRef.current?.({ type: 'chat', sender, text });
      }

      if (sender === localPlayer) {
        setIsChatOpen(false);
      }
    },
    [
      isPlaying,
      chatQuota,
      botColor,
      localPlayer,
      isOpponentMuted,
      isOnlineRealtimeMatch,
      matchBroadcastRef,
    ]
  );

  const handleIncomingChatBroadcast = useCallback((sender: Color, text: string) => {
    const now = Date.now();
    setChatBubbles((prev) => ({
      ...prev,
      [sender]: { id: now + Math.random(), sender, text },
    }));
  }, []);

  const resetQuickChat = useCallback(() => {
    setIsChatOpen(false);
    setChatQuota({
      w: { sentCount: 0, cooldownUntilMs: 0 },
      b: { sentCount: 0, cooldownUntilMs: 0 },
    });
    setChatBubbles({ w: null, b: null });
    setIsOpponentMuted(false);
  }, []);

  const handleToggleOpponentMute = useCallback(() => {
    setIsOpponentMuted((prev) => !prev);
  }, []);

  const localQuota = chatQuota[localPlayer];
  const chatCooldownSec = Math.max(0, Math.ceil((localQuota.cooldownUntilMs - chatNowMs) / 1000));
  const chatRemainingQuota = Math.max(0, CHAT_MAX_PER_MATCH - localQuota.sentCount);

  return {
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
  };
}
