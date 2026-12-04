import {
  createInitialProfileProgressionState,
  generatePermanentPlayerId,
  isValidPlayerId,
  normalizeAndValidateUsername,
} from '../profileProgression';
import type { PlayerIdentityBinding } from '../profileProgression';
import {
  DEFAULT_BOARD_SKIN_ID,
  DEFAULT_OWNED_BOARD_IDS,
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
export const PLAYER_IDENTITY_STORAGE_KEY = 'ini_catur_player_identity_v1';

let cachedIdentity: PlayerIdentityBinding | null | undefined = undefined;
let lastSavedAppStateJson: string | null = null;

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === PLAYER_IDENTITY_STORAGE_KEY) {
      cachedIdentity = undefined;
    }
    if (event.key === null || event.key === STORAGE_KEY) {
      lastSavedAppStateJson = null;
    }
  });
}

export function clearPersistedStateCache(): void {
  cachedIdentity = undefined;
  lastSavedAppStateJson = null;
}

export function loadPersistedPlayerIdentity(): PlayerIdentityBinding | null {
  if (cachedIdentity !== undefined) {
    return cachedIdentity;
  }

  try {
    const raw = window.localStorage.getItem(PLAYER_IDENTITY_STORAGE_KEY);
    if (!raw) {
      cachedIdentity = null;
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerIdentityBinding>;
    if (!parsed || !isValidPlayerId(parsed.playerId)) {
      cachedIdentity = null;
      return null;
    }
    const usernameCheck =
      typeof parsed.username === 'string'
        ? normalizeAndValidateUsername(parsed.username)
        : null;
    const username = usernameCheck && usernameCheck.ok ? usernameCheck.username : 'Kamu';
    const updatedAtMs =
      typeof parsed.updatedAtMs === 'number' && Number.isFinite(parsed.updatedAtMs)
        ? parsed.updatedAtMs
        : Date.now();
    const identity: PlayerIdentityBinding = {
      playerId: parsed.playerId,
      username,
      updatedAtMs,
    };
    cachedIdentity = identity;
    return identity;
  } catch {
    return null;
  }
}

export function savePersistedPlayerIdentity(binding: PlayerIdentityBinding): void {
  try {
    // Preserve any existing valid permanent playerId so it can never be overwritten
    const existing = loadPersistedPlayerIdentity();
    const immutablePlayerId =
      existing && isValidPlayerId(existing.playerId)
        ? existing.playerId
        : isValidPlayerId(binding.playerId)
        ? binding.playerId
        : generatePermanentPlayerId();
    const checkedName = normalizeAndValidateUsername(binding.username);
    const payload: PlayerIdentityBinding = {
      playerId: immutablePlayerId,
      username: checkedName.ok ? checkedName.username : 'Kamu',
      updatedAtMs:
        typeof binding.updatedAtMs === 'number' && Number.isFinite(binding.updatedAtMs)
          ? binding.updatedAtMs
          : existing?.updatedAtMs ?? Date.now(),
    };

    if (
      existing &&
      existing.playerId === payload.playerId &&
      existing.username === payload.username &&
      existing.updatedAtMs === payload.updatedAtMs
    ) {
      return;
    }

    window.localStorage.setItem(PLAYER_IDENTITY_STORAGE_KEY, JSON.stringify(payload));
    cachedIdentity = payload;
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createNewAccountPersistedState(
  nowMs: number = Date.now()
): PersistedAppState {
  const todayWib = getWibDateKey(nowMs);
  const existingIdentity = loadPersistedPlayerIdentity();
  const profile = createInitialProfileProgressionState(
    existingIdentity?.playerId,
    existingIdentity?.username
  );
  if (!existingIdentity) {
    savePersistedPlayerIdentity({
      playerId: profile.playerId,
      username: profile.playerName,
      updatedAtMs: profile.usernameUpdatedAtMs ?? nowMs,
    });
  }
  return {
    version: 1,
    economy: {
      balance: WELCOME_BONUS_COINS,
      lockedAmount: 0,
      rating: INITIAL_RATING,
      title: 'NEWBIE',
    },
    profile,
    inventory: createInitialInventoryState(),
    shopAds: createInitialShopAdsState(todayWib),
    checkIn: {
      lastClaimedWibDate: null,
      lastClaimedDay: 0,
      lastCheckInAt: null,
      lastRewardCoins: null,
    },
    welcomeClaimed: false,
    wniChatEnabled: true,
  };
}

export function loadPersistedAppState(): PersistedAppState {
  clearPersistedStateCache();
  const storedIdentity = loadPersistedPlayerIdentity();
  const fallback = createNewAccountPersistedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (!parsed || parsed.version !== 1 || !parsed.economy || !parsed.profile || !parsed.inventory) {
      return fallback;
    }

    const permanentPlayerId = storedIdentity?.playerId
      ?? (isValidPlayerId(parsed.profile.playerId)
        ? parsed.profile.playerId
        : fallback.profile.playerId);

    const parsedNameCheck =
      typeof parsed.profile.playerName === 'string'
        ? normalizeAndValidateUsername(parsed.profile.playerName)
        : null;
    const resolvedUsername =
      parsedNameCheck && parsedNameCheck.ok
        ? parsedNameCheck.username
        : storedIdentity?.username ?? fallback.profile.playerName;

    const resolvedUpdatedAtMs =
      typeof parsed.profile.usernameUpdatedAtMs === 'number' &&
      Number.isFinite(parsed.profile.usernameUpdatedAtMs)
        ? parsed.profile.usernameUpdatedAtMs
        : storedIdentity?.updatedAtMs ?? fallback.profile.usernameUpdatedAtMs ?? Date.now();

    if (
      !storedIdentity ||
      storedIdentity.playerId !== permanentPlayerId ||
      storedIdentity.username !== resolvedUsername
    ) {
      savePersistedPlayerIdentity({
        playerId: permanentPlayerId,
        username: resolvedUsername,
        updatedAtMs: resolvedUpdatedAtMs,
      });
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
        playerId: permanentPlayerId,
        playerName: resolvedUsername,
        usernameUpdatedAtMs: resolvedUpdatedAtMs,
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
        ownedBoardIds: Array.from(
          new Set([
            ...DEFAULT_OWNED_BOARD_IDS,
            ...(Array.isArray(parsed.inventory.ownedBoardIds)
              ? parsed.inventory.ownedBoardIds
              : []),
          ])
        ),
        equippedBoardId:
          parsed.inventory.equippedBoardId &&
          parsed.inventory.equippedBoardId !== 'vip_gold'
            ? parsed.inventory.equippedBoardId
            : DEFAULT_BOARD_SKIN_ID,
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
    const existingIdentity = loadPersistedPlayerIdentity();
    const immutablePlayerId =
      existingIdentity && isValidPlayerId(existingIdentity.playerId)
        ? existingIdentity.playerId
        : isValidPlayerId(state.profile.playerId)
        ? state.profile.playerId
        : generatePermanentPlayerId();

    const safeState: PersistedAppState =
      state.profile.playerId === immutablePlayerId
        ? state
        : {
            ...state,
            profile: {
              ...state.profile,
              playerId: immutablePlayerId,
            },
          };

    const serializedState = JSON.stringify(safeState);
    if (serializedState !== lastSavedAppStateJson) {
      window.localStorage.setItem(STORAGE_KEY, serializedState);
      lastSavedAppStateJson = serializedState;
    }

    const nextUpdatedAtMs =
      typeof safeState.profile.usernameUpdatedAtMs === 'number' &&
      Number.isFinite(safeState.profile.usernameUpdatedAtMs)
        ? safeState.profile.usernameUpdatedAtMs
        : existingIdentity?.updatedAtMs ?? Date.now();

    const checkedName = normalizeAndValidateUsername(safeState.profile.playerName);
    const nextUsername = checkedName.ok ? checkedName.username : 'Kamu';

    if (
      !existingIdentity ||
      existingIdentity.playerId !== immutablePlayerId ||
      existingIdentity.username !== nextUsername ||
      existingIdentity.updatedAtMs !== nextUpdatedAtMs
    ) {
      savePersistedPlayerIdentity({
        playerId: immutablePlayerId,
        username: nextUsername,
        updatedAtMs: nextUpdatedAtMs,
      });
    }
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
