import type { OnlineMatchMode } from '../../engine/ai';
import type { RankedStake, RankedTimeControlId } from '../../engine/economyRating';
import type { Color } from '../../engine/rules';
import type { RankedMatchSession, RankedOpponent } from './types';

export * from './types';

const OPPONENT_NAMES = [
  'BimaSakti',
  'RakaTaktik',
  'SuryaGambit',
  'DinaCatur',
  'Naufal99',
  'KudaPutih_ID',
];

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
    localColor: Math.random() < 0.5 ? 'w' : 'b',
    abortNotice: null,
  };
}

export function createMatchedOpponent(
  playerRating: number,
  range: 100 | 200 | 300
): RankedOpponent {
  const offset = Math.floor((Math.random() * 2 - 1) * range);
  const rating = Math.max(100, playerRating + offset);
  const name = OPPONENT_NAMES[Math.floor(Math.random() * OPPONENT_NAMES.length)];
  return {
    name,
    rating,
    title: 'Pemain',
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
  playerRating: number,
  forcedColor?: Color
): RankedMatchSession {
  return {
    ...session,
    phase: 'vs_screen',
    vsCountdownSec: 3,
    opponent: createMatchedOpponent(playerRating, session.ratingRange),
    localColor: forcedColor ?? session.localColor,
    abortNotice: null,
  };
}

export function abortMatchmakingOnDisconnect(
  session: RankedMatchSession
): RankedMatchSession {
  return {
    ...session,
    phase: 'disconnected_aborted',
    elapsedSec: 0,
    ratingRange: 100,
    opponent: null,
    abortNotice:
      'Koneksi terputus saat matchmaking — pencarian dibatalkan, saldo terkunci dilepas 100%, rating +0.',
  };
}
