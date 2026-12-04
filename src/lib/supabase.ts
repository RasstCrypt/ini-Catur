import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Color, Square, TimeControlId } from '../engine/rules';

export const APP_VERSION_CODE = 1;

const cleanUrl = (import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/rest\/v1$/i, '')
  .replace(/\/+$/, '');
const cleanAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const hasSupabaseEnv = isValidHttpUrl(cleanUrl) && cleanAnonKey.length > 0;

export const supabase: SupabaseClient | null = hasSupabaseEnv
  ? createClient(cleanUrl, cleanAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export function isSupabaseAvailable(): boolean {
  if (!supabase) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  return true;
}

export interface PlayerRow {
  player_id: string;
  username: string;
  rating: number;
  coins?: number;
  wins: number;
  losses: number;
  draws: number;
  ranked_win_streak: number;
  best_ranked_win_streak: number;
  active_title: string;
  legend_permanent: boolean;
  updated_at?: string;
}

export type LeaderboardSortBy = 'rating' | 'coins';

export interface LeaderboardEntryRow {
  rank: number;
  player_id: string;
  username: string;
  rating: number;
  coins: number;
  wins: number;
  losses: number;
  draws: number;
  active_title: string;
  is_current_user: boolean;
}

export type QueueMode = 'casual' | 'ranked';
export type QueueStatus = 'waiting' | 'matched' | 'cancelled';

export interface MatchmakingQueueRow {
  id?: string;
  player_id: string;
  mode: QueueMode;
  coin_stake: number;
  time_control: TimeControlId;
  status: QueueStatus;
  match_id: string | null;
  created_at?: string;
  updated_at?: string;
}

export type OnlineDbMatchMode = 'casual' | 'ranked' | 'friend';
export type OnlineDbMatchStatus =
  | 'waiting_friend'
  | 'active'
  | 'finished'
  | 'cancelled';

export interface LastMovePayload {
  from: Square;
  to: Square;
}

export interface OnlineMatchRow {
  id: string;
  mode: OnlineDbMatchMode;
  coin_stake: number;
  time_control: TimeControlId;
  room_code: string | null;
  status: OnlineDbMatchStatus;
  white_player_id: string | null;
  black_player_id: string | null;
  fen: string;
  last_move: LastMovePayload | null;
  turn: Color;
  winner_color: Color | null;
  end_reason: string | null;
  white_last_seen: string | null;
  black_last_seen: string | null;
  settled_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AppReleaseRow {
  id?: number;
  latest_version_code: number;
  latest_version_name: string;
  apk_download_url: string;
  release_notes: string | null;
  force_update: boolean;
}
