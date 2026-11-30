import type { OnlineMatchMode } from '../../engine/ai';
import type { RankedStake, RankedTimeControlId } from '../../engine/economyRating';
import type { Color } from '../../engine/rules';
import type { RankedMatchSession, RankedOpponent } from './types';

export * from './types';

export function createIdleRankedSession(
  stake: RankedStake = 10,
  timeMode: RankedTimeControlId = '10+2',
  onlineMode: OnlineMatchMode = 'ranked'
): RankedMatchSession {
  return {
    onlineMode,
    phase: 'idle',
    stake,
    timeMode,
    elapsedSec: 0,
    ratingRange: 100,
    vsCountdownSec: 3,
    opponent: null,
    localColor: 'w',
    abortNotice: null,
  };
}

export function startRankedSearchSession(
  stake: RankedStake,
  timeMode: RankedTimeControlId,
  onlineMode: OnlineMatchMode = 'ranked'
): RankedMatchSession {
  return {
    onlineMode,
    phase: 'searching',
    stake,
    timeMode,
    elapsedSec: 0,
    ratingRange: 100,
    vsCountdownSec: 3,
    opponent: null,
    localColor: 'w',
    abortNotice: null,
  };
}

export function advanceRankedSearchElapsed(
  session: RankedMatchSession,
  deltaSec: number
): RankedMatchSession {
  if (session.phase !== 'searching') return session;
  const nextElapsed = session.elapsedSec + deltaSec;

  if (nextElapsed >= 30 && session.ratingRange < 300) {
    return {
      ...session,
      elapsedSec: 30,
      phase: 'timeout_options',
    };
  }

  const nextRange: 100 | 200 | 300 =
    session.ratingRange === 300
      ? 300
      : nextElapsed >= 10
      ? 200
      : 100;

  return {
    ...session,
    elapsedSec: nextElapsed,
    ratingRange: nextRange,
  };
}

export function continueExpandedSearch(
  session: RankedMatchSession
): RankedMatchSession {
  return {
    ...session,
    phase: 'searching',
    ratingRange: 300,
  };
}

export function enterVsScreen(
  session: RankedMatchSession,
  opponent: RankedOpponent,
  forcedColor: Color,
  matchedTimeMode?: RankedTimeControlId
): RankedMatchSession {
  return {
    ...session,
    phase: 'vs_screen',
    vsCountdownSec: 3,
    opponent,
    localColor: forcedColor,
    timeMode: matchedTimeMode ?? session.timeMode,
    abortNotice: null,
  };
}

export function abortMatchmakingOnDisconnect(
  session: RankedMatchSession,
  customMessage?: string
): RankedMatchSession {
  return {
    ...session,
    phase: 'disconnected_aborted',
    elapsedSec: 0,
    ratingRange: 100,
    opponent: null,
    abortNotice:
      customMessage ??
      'Koneksi terputus saat matchmaking — pencarian dibatalkan, saldo terkunci dilepas 100%, rating +0.',
  };
}
