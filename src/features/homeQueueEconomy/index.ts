import { createInitialProfileProgressionState } from '../profileProgression';
import {
  createInitialInventoryState,
  createInitialShopAdsState,
} from '../shopInventory';
import type {
  DailyCheckInState,
  HomePopupType,
  PersistedAppState,
} from './types';
import { diffWibDays, getWibDateKey } from './wibTime';

export * from './types';
export * from './wibTime';

export const SAFETY_NET_THRESHOLD = 10;
export const SAFETY_NET_REWARD_COINS = 20;
export const WELCOME_BONUS_COINS = 200;
export const INITIAL_RATING = 1000;

export const DAILY_CHECKIN_BASE_REWARDS: readonly number[] = [
  5, 10, 15, 20, 25, 30, 50,
];

const STORAGE_KEY = 'ini_catur_v1_2_state';

export function createNewAccountPersistedState(
  nowMs: number = Date.now()
): PersistedAppState {
  const todayWib = getWibDateKey(nowMs);
  return {
    version: 1,
    economy: {
      balance: WELCOME_BONUS_COINS,
      lockedAmount: 0,
      rating: INITIAL_RATING,
      title: 'NEWBIE',
    },
    profile: createInitialProfileProgressionState(),
    inventory: createInitialInventoryState(),
    shopAds: createInitialShopAdsState(todayWib),
    checkIn: {
      lastClaimedWibDate: null,
      lastClaimedDay: 0,
    },
    welcomeClaimed: false,
    wniChatEnabled: true,
  };
}

export function loadPersistedAppState(): PersistedAppState {
  const fallback = createNewAccountPersistedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (!parsed || parsed.version !== 1 || !parsed.economy || !parsed.profile || !parsed.inventory) {
      return fallback;
    }
    return {
      ...fallback,
      ...parsed,
      economy: {
        ...fallback.economy,
        ...parsed.economy,
        // Never persist a stale in-flight lockedAmount across hard reloads
        balance:
          parsed.economy.balance +
          (parsed.economy.lockedAmount > 0 ? parsed.economy.lockedAmount : 0),
        lockedAmount: 0,
      },
      profile: {
        ...fallback.profile,
        ...parsed.profile,
        stats: {
          ...fallback.profile.stats,
          ...parsed.profile.stats,
        },
        membership: {
          ...fallback.profile.membership,
          ...parsed.profile.membership,
        },
        displaySettings: {
          ...fallback.profile.displaySettings,
          ...parsed.profile.displaySettings,
        },
      },
      inventory: {
        ...fallback.inventory,
        ...parsed.inventory,
      },
      shopAds: {
        ...fallback.shopAds,
        ...parsed.shopAds,
      },
      checkIn: {
        ...fallback.checkIn,
        ...parsed.checkIn,
      },
    };
  } catch {
    return fallback;
  }
}

export function savePersistedAppState(state: PersistedAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getCheckInStatusForToday(
  checkIn: DailyCheckInState,
  todayWibDate: string,
  vipActive: boolean
): {
  canClaimToday: boolean;
  nextDayIndex: number; // 1..7
  rewardCoins: number;
  wasResetForMissedDay: boolean;
} {
  if (!checkIn.lastClaimedWibDate) {
    const base = DAILY_CHECKIN_BASE_REWARDS[0];
    return {
      canClaimToday: true,
      nextDayIndex: 1,
      rewardCoins: vipActive ? base * 2 : base,
      wasResetForMissedDay: false,
    };
  }

  const dayDiff = diffWibDays(checkIn.lastClaimedWibDate, todayWibDate);
  if (dayDiff <= 0) {
    const claimedBase =
      DAILY_CHECKIN_BASE_REWARDS[Math.max(0, checkIn.lastClaimedDay - 1)] ?? 5;
    return {
      canClaimToday: false,
      nextDayIndex: checkIn.lastClaimedDay || 1,
      rewardCoins: vipActive ? claimedBase * 2 : claimedBase,
      wasResetForMissedDay: false,
    };
  }

  if (dayDiff === 1) {
    const nextDay = (checkIn.lastClaimedDay % 7) + 1;
    const base = DAILY_CHECKIN_BASE_REWARDS[nextDay - 1];
    return {
      canClaimToday: true,
      nextDayIndex: nextDay,
      rewardCoins: vipActive ? base * 2 : base,
      wasResetForMissedDay: false,
    };
  }

  // Missed more than 1 day -> reset to Day 1
  const base = DAILY_CHECKIN_BASE_REWARDS[0];
  return {
    canClaimToday: true,
    nextDayIndex: 1,
    rewardCoins: vipActive ? base * 2 : base,
    wasResetForMissedDay: true,
  };
}

/**
 * Priority order:
 * 1. SAFETY_NET (saldo < 10)
 * 2. VIP_EXPIRED
 * 3. WELCOME (1x lifetime)
 * 4. DAILY_CHECKIN (1x/day reset 00:00 WIB)
 */
export function buildHomePopupQueue(params: {
  availableBalance: number;
  vipExpiredPendingNotice: boolean;
  welcomeClaimed: boolean;
  canClaimCheckInToday: boolean;
  dismissedSafetyNetThisVisit: boolean;
  dismissedCheckInThisVisit: boolean;
}): HomePopupType[] {
  const queue: HomePopupType[] = [];

  if (
    params.availableBalance < SAFETY_NET_THRESHOLD &&
    !params.dismissedSafetyNetThisVisit
  ) {
    queue.push('safety_net');
  }
  if (params.vipExpiredPendingNotice) {
    queue.push('vip_expired');
  }
  if (!params.welcomeClaimed) {
    queue.push('welcome');
  }
  if (params.canClaimCheckInToday && !params.dismissedCheckInThisVisit) {
    queue.push('daily_checkin');
  }

  return queue;
}
