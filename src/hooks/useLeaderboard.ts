import { useCallback, useState } from 'react';
import type { ProfileProgressionState } from '../features/profileProgression';
import type { PlayerRow } from '../lib/supabase';
import {
  fetchLeaderboardData,
  hasUnsyncedProfileChanges,
  syncPlayerToSupabase,
} from '../lib/supabaseService';

export function useLeaderboard(profile: ProfileProgressionState, rating: number) {
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [leaderboardTopPlayers, setLeaderboardTopPlayers] = useState<PlayerRow[]>([]);
  const [leaderboardSelfEntry, setLeaderboardSelfEntry] = useState<PlayerRow | null>(null);
  const [leaderboardSelfRank, setLeaderboardSelfRank] = useState<number | null>(null);

  const handleLoadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    if (hasUnsyncedProfileChanges(profile, rating)) {
      await syncPlayerToSupabase(profile, rating);
    }
    const res = await fetchLeaderboardData(profile.playerId);
    setLeaderboardLoading(false);
    if (!res.ok) {
      setLeaderboardError(res.error ?? 'Gagal memuat Leaderboard.');
      return;
    }
    setLeaderboardTopPlayers(res.topPlayers);
    setLeaderboardSelfEntry(res.currentPlayerEntry);
    setLeaderboardSelfRank(res.currentPlayerRank);
  }, [profile, rating]);

  const handleOpenLeaderboard = useCallback(() => {
    setIsLeaderboardOpen(true);
    void handleLoadLeaderboard();
  }, [handleLoadLeaderboard]);

  return {
    isLeaderboardOpen,
    setIsLeaderboardOpen,
    leaderboardLoading,
    leaderboardError,
    leaderboardTopPlayers,
    leaderboardSelfEntry,
    leaderboardSelfRank,
    handleLoadLeaderboard,
    handleOpenLeaderboard,
  };
}
