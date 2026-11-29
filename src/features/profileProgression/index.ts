import type {
  MembershipState,
  ProfileDisplaySettings,
  ProfileProgressionState,
  ProfileStats,
  ResolvedNameDisplay,
  TitleDefinition,
  TitleId,
} from './types';

export * from './types';

export const TITLE_CATALOG: readonly TitleDefinition[] = [
  {
    id: 'NEWBIE',
    label: 'NEWBIE',
    requirementText: 'Rating awal 100–1399 (otomatis terbuka)',
    category: 'rating',
  },
  {
    id: 'MASTER CATUR',
    label: 'MASTER CATUR',
    requirementText: 'Capai Rating 1400+',
    category: 'rating',
  },
  {
    id: 'GRANDMASTER',
    label: 'GRANDMASTER',
    requirementText: 'Capai Rating 1600+',
    category: 'rating',
  },
  {
    id: 'LEGEND',
    label: 'LEGEND',
    requirementText: 'Rating 2700+ (sementara) atau Win Streak 50x Ranked (permanen)',
    category: 'rating',
  },
  {
    id: 'SI TAK TERKALAHKAN',
    label: 'SI TAK TERKALAHKAN',
    requirementText: 'Raih Win Streak 5x beruntun',
    category: 'achievement',
  },
  {
    id: 'VETERAN PAPAN',
    label: 'VETERAN PAPAN',
    requirementText: 'Selesaikan minimal 10 pertandingan',
    category: 'achievement',
  },
  {
    id: 'RAJIN CHECK-IN',
    label: 'RAJIN CHECK-IN',
    requirementText: 'Klaim Check-in Harian 7 kali',
    category: 'achievement',
  },
];

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 16;

const PLAYER_ID_REGEX = /^USR-[A-Z0-9]{8}$/;

export function isValidPlayerId(value: unknown): value is string {
  return typeof value === 'string' && PLAYER_ID_REGEX.test(value);
}

export function generatePermanentPlayerId(): string {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;

  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    const compact = cryptoApi.randomUUID().replace(/-/g, '').toUpperCase();
    if (compact.length >= 8) {
      return `USR-${compact.slice(0, 8)}`;
    }
  }

  const alphabet = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let suffix = '';
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = new Uint8Array(8);
    cryptoApi.getRandomValues(bytes);
    for (let i = 0; i < 8; i += 1) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    return `USR-${suffix}`;
  }

  for (let i = 0; i < 8; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `USR-${suffix}`;
}

export function normalizeAndValidateUsername(raw: string):
  | { ok: true; username: string }
  | { ok: false; error: string } {
  const normalized = raw.trim().replace(/\s+/g, ' ');
  if (normalized.length < USERNAME_MIN_LENGTH) {
    return {
      ok: false,
      error: `Username minimal ${USERNAME_MIN_LENGTH} karakter.`,
    };
  }
  if (normalized.length > USERNAME_MAX_LENGTH) {
    return {
      ok: false,
      error: `Username maksimal ${USERNAME_MAX_LENGTH} karakter.`,
    };
  }
  return { ok: true, username: normalized };
}

export function createInitialProfileProgressionState(
  existingPlayerId?: string,
  existingUsername?: string
): ProfileProgressionState {
  const playerId = isValidPlayerId(existingPlayerId)
    ? existingPlayerId
    : generatePermanentPlayerId();
  const validatedName = existingUsername
    ? normalizeAndValidateUsername(existingUsername)
    : null;
  const playerName = validatedName && validatedName.ok ? validatedName.username : 'Kamu';

  return {
    playerId,
    playerName,
    usernameUpdatedAtMs: Date.now(),
    stats: {
      wins: 0,
      losses: 0,
      draws: 0,
      generalWinStreak: 0,
      bestGeneralWinStreak: 0,
      rankedWinStreak: 0,
      bestRankedWinStreak: 0,
      peakRating: 1000,
      totalCheckIns: 0,
    },
    activeTitleId: 'NEWBIE',
    legendPermanent: false,
    membership: {
      vipExpiresAtMs: null,
      vipExpiredPendingNotice: false,
      supporterOwned: false,
    },
    displaySettings: {
      useLegendRgb: true,
      preferredNameColor: 'supporter_purple',
      disableOpponentRgb: false,
    },
  };
}

export function isVipActive(membership: MembershipState, nowMs: number): boolean {
  return membership.vipExpiresAtMs !== null && membership.vipExpiresAtMs > nowMs;
}

export function hasActiveLegendAccess(
  rating: number,
  profile: ProfileProgressionState
): boolean {
  return profile.legendPermanent || rating >= 2700;
}

export function isTitleUnlocked(
  titleId: TitleId,
  rating: number,
  profile: ProfileProgressionState
): boolean {
  const { stats, legendPermanent } = profile;
  const peak = Math.max(rating, stats.peakRating);
  const totalMatches = stats.wins + stats.losses + stats.draws;

  switch (titleId) {
    case 'NEWBIE':
      return true;
    case 'MASTER CATUR':
      return peak >= 1400;
    case 'GRANDMASTER':
      return peak >= 1600;
    case 'LEGEND':
      return legendPermanent || rating >= 2700;
    case 'SI TAK TERKALAHKAN':
      return stats.bestGeneralWinStreak >= 5 || stats.bestRankedWinStreak >= 5;
    case 'VETERAN PAPAN':
      return totalMatches >= 10;
    case 'RAJIN CHECK-IN':
      return stats.totalCheckIns >= 7;
  }
}

export function getEffectiveActiveTitle(
  rating: number,
  profile: ProfileProgressionState
): TitleId {
  if (isTitleUnlocked(profile.activeTitleId, rating, profile)) {
    return profile.activeTitleId;
  }
  // If LEGEND via rating dropped < 2700, fall back to highest unlocked title
  if (isTitleUnlocked('GRANDMASTER', rating, profile)) return 'GRANDMASTER';
  if (isTitleUnlocked('MASTER CATUR', rating, profile)) return 'MASTER CATUR';
  return 'NEWBIE';
}

/**
 * Priority: LEGEND RGB -> Supporter 💜 / VIP 💎 -> Plain
 */
export function resolvePlayerNameDisplay(params: {
  rating: number;
  profile: ProfileProgressionState;
  nowMs: number;
  isOpponent?: boolean;
  opponentDisableRgb?: boolean;
}): ResolvedNameDisplay {
  const { rating, profile, nowMs, isOpponent = false, opponentDisableRgb = false } = params;
  const legendActive = hasActiveLegendAccess(rating, profile);
  const vipActive = isVipActive(profile.membership, nowMs);
  const supporterOwned = profile.membership.supporterOwned;

  const canUseRgb =
    legendActive &&
    profile.displaySettings.useLegendRgb &&
    !(isOpponent && opponentDisableRgb);

  if (canUseRgb) {
    return {
      kind: 'legend_rgb',
      badgeIcon: '👑',
      textClassName: 'legend-rgb-text font-extrabold',
    };
  }

  if (supporterOwned && vipActive) {
    if (profile.displaySettings.preferredNameColor === 'vip_gold') {
      return {
        kind: 'vip_gold',
        badgeIcon: '💎',
        textClassName: 'text-amber-300 font-bold',
      };
    }
    return {
      kind: 'supporter_purple',
      badgeIcon: '💜',
      textClassName: 'text-purple-300 font-bold',
    };
  }

  if (supporterOwned) {
    return {
      kind: 'supporter_purple',
      badgeIcon: '💜',
      textClassName: 'text-purple-300 font-bold',
    };
  }

  if (vipActive) {
    return {
      kind: 'vip_gold',
      badgeIcon: '💎',
      textClassName: 'text-amber-300 font-bold',
    };
  }

  return {
    kind: 'plain',
    badgeIcon: null,
    textClassName: 'text-[#F1F3F5] font-semibold',
  };
}

export function resolveOpponentLegendDisplay(params: {
  opponentRating: number;
  disableOpponentRgb: boolean;
}): ResolvedNameDisplay {
  const { opponentRating, disableOpponentRgb } = params;
  if (opponentRating >= 2700 && !disableOpponentRgb) {
    return {
      kind: 'legend_rgb',
      badgeIcon: '👑',
      textClassName: 'legend-rgb-text font-extrabold',
    };
  }
  return {
    kind: 'plain',
    badgeIcon: null,
    textClassName: 'text-[#F1F3F5] font-semibold',
  };
}

export function recordMatchStats(
  profile: ProfileProgressionState,
  params: {
    outcome: 'win' | 'loss' | 'draw' | 'cancelled';
    isRanked: boolean;
    newRating: number;
  }
): ProfileProgressionState {
  const { outcome, isRanked, newRating } = params;
  if (outcome === 'cancelled') {
    return profile;
  }

  const nextStats: ProfileStats = {
    ...profile.stats,
    peakRating: Math.max(profile.stats.peakRating, newRating),
  };

  if (outcome === 'win') {
    nextStats.wins += 1;
    nextStats.generalWinStreak += 1;
    nextStats.bestGeneralWinStreak = Math.max(
      nextStats.bestGeneralWinStreak,
      nextStats.generalWinStreak
    );
    if (isRanked) {
      nextStats.rankedWinStreak += 1;
      nextStats.bestRankedWinStreak = Math.max(
        nextStats.bestRankedWinStreak,
        nextStats.rankedWinStreak
      );
    }
  } else if (outcome === 'loss') {
    nextStats.losses += 1;
    nextStats.generalWinStreak = 0;
    if (isRanked) {
      nextStats.rankedWinStreak = 0;
    }
  } else {
    nextStats.draws += 1;
    nextStats.generalWinStreak = 0;
    if (isRanked) {
      nextStats.rankedWinStreak = 0;
    }
  }

  const unlockedPermanentLegend =
    profile.legendPermanent || (isRanked && nextStats.rankedWinStreak >= 50);

  return {
    ...profile,
    stats: nextStats,
    legendPermanent: unlockedPermanentLegend,
  };
}

export function syncVipExpiryNotice(
  membership: MembershipState,
  nowMs: number
): MembershipState {
  if (membership.vipExpiresAtMs !== null && membership.vipExpiresAtMs <= nowMs) {
    return {
      vipExpiresAtMs: null,
      vipExpiredPendingNotice: true,
      supporterOwned: membership.supporterOwned,
    };
  }
  return membership;
}

export function getDisplaySettingSummary(settings: ProfileDisplaySettings): string {
  return settings.disableOpponentRgb ? 'RGB Lawan Mati' : 'RGB Lawan Aktif';
}
