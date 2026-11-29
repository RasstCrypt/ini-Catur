import type { Color } from '../../engine/rules';

export const QUICK_CHAT_PHRASES: readonly string[] = [
  'Halo! 👋',
  'Good game! 👍',
  'Langkah bagus! 👏',
  'Ayo cepet dong 😅',
  'Waduh, salah jalan 😭',
  'Remis aja yuk? 🤝',
];

export const QUICK_CHAT_EMOTES: readonly string[] = ['😂', '😮', '😡', '🔥'];

export const CHAT_COOLDOWN_MS = 5_000;
export const CHAT_MAX_PER_MATCH = 10;
export const CHAT_BUBBLE_DURATION_MS = 2_500;

export interface ChatBubbleState {
  id: number;
  sender: Color;
  text: string;
}

export interface PlayerChatQuota {
  sentCount: number;
  cooldownUntilMs: number;
}
