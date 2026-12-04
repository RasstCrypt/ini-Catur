import { useCallback, useRef, useState } from 'react';
import type { ProfileProgressionState } from '../features/profileProgression';
import type { LeaderboardEntryRow, LeaderboardSortBy } from '../lib/supabase';
import {
  fetchLeaderboardData,
  hasUnsyncedProfileChanges,
  syncPlayerProfile,
} from '../lib/supabaseService';
import { getTranslations } from '../translations';
import type { AppLanguage } from '../translations';

export function useLeaderboard(
  profile: ProfileProgressionState,
  rating: number,
  language: AppLanguage = 'id'
) {
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [leaderboardSortBy, setLeaderboardSortBy] =
    useState<LeaderboardSortBy>('rating');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [leaderboardTopPlayers, setLeaderboardTopPlayers] = useState<
    LeaderboardEntryRow[]
  >([]);
  const [leaderboardSelfEntry, setLeaderboardSelfEntry] =
    useState<LeaderboardEntryRow | null>(null);
  const [leaderboardSelfRank, setLeaderboardSelfRank] = useState<number | null>(
    null
  );

  const requestSeqRef = useRef(0);

  const handleLoadLeaderboard = useCallback(
    async (sortOverride?: LeaderboardSortBy, forceSync = false) => {
      const targetSortBy = sortOverride ?? leaderboardSortBy;
      const reqId = requestSeqRef.current + 1;
      requestSeqRef.current = reqId;

      setLeaderboardLoading(true);
      setLeaderboardError(null);

      if (forceSync || hasUnsyncedProfileChanges(profile, rating)) {
        await syncPlayerProfile(profile, rating, { force: forceSync });
      }

      const res = await fetchLeaderboardData({
        sortBy: targetSortBy,
        currentPlayerId: profile.playerId,
        limit: 50,
        language,
      });

      if (reqId !== requestSeqRef.current) {
        return;
      }

      setLeaderboardLoading(false);
      if (!res.ok) {
        setLeaderboardError(
          res.error ?? `${getTranslations(language).leaderboard.loadErrorPrefix}.`
        );
        return;
      }

      setLeaderboardTopPlayers(res.topPlayers);
      setLeaderboardSelfEntry(res.currentPlayerEntry);
      setLeaderboardSelfRank(res.currentPlayerRank);
    },
    [profile, rating, leaderboardSortBy, language]
  );

  const handleOpenLeaderboard = useCallback(() => {
    setIsLeaderboardOpen(true);
    void handleLoadLeaderboard(leaderboardSortBy, true);
  }, [handleLoadLeaderboard, leaderboardSortBy]);

  const handleChangeLeaderboardSort = useCallback(
    (nextSortBy: LeaderboardSortBy) => {
      if (nextSortBy === leaderboardSortBy) return;
      setLeaderboardSortBy(nextSortBy);
      setLeaderboardTopPlayers([]);
      setLeaderboardSelfEntry(null);
      setLeaderboardSelfRank(null);
      void handleLoadLeaderboard(nextSortBy);
    },
    [leaderboardSortBy, handleLoadLeaderboard]
  );

  return {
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
  };
}
