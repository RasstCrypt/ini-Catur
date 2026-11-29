import {
  BOARD_SKINS,
  PIECE_SKINS,
  SHOP_AD_MAX_PER_DAY,
  SHOP_AD_REWARD_COINS,
  SUPPORTER_BONUS_COINS,
  THEME_SKINS,
  VIP_BONUS_COINS,
  VIP_DURATION_MS,
} from './shopConfig';
import type {
  BoardSkinPalette,
  CosmeticSlot,
  InventoryState,
  PieceSkinPalette,
  ShopAdsState,
  ThemeSkinPalette,
} from './types';

export * from './types';
export * from './shopConfig';

export function createInitialInventoryState(): InventoryState {
  return {
    ownedBoardIds: ['classic_green'],
    ownedPieceIds: ['classic_ivory'],
    ownedThemeIds: ['theme_dark'],
    equippedBoardId: 'classic_green',
    equippedPieceId: 'classic_ivory',
    equippedThemeId: 'theme_dark',
  };
}

export function createInitialShopAdsState(todayWibDate: string): ShopAdsState {
  return {
    claimedToday: 0,
    lastWibDate: todayWibDate,
  };
}

export function syncShopAdsForWibDay(
  ads: ShopAdsState,
  todayWibDate: string
): ShopAdsState {
  if (ads.lastWibDate === todayWibDate) return ads;
  return {
    claimedToday: 0,
    lastWibDate: todayWibDate,
  };
}

export function getRemainingShopAds(ads: ShopAdsState, todayWibDate: string): number {
  const synced = syncShopAdsForWibDay(ads, todayWibDate);
  return Math.max(0, SHOP_AD_MAX_PER_DAY - synced.claimedToday);
}

export function claimShopAdReward(
  ads: ShopAdsState,
  todayWibDate: string
): { ads: ShopAdsState; rewardCoins: number } {
  const synced = syncShopAdsForWibDay(ads, todayWibDate);
  if (synced.claimedToday >= SHOP_AD_MAX_PER_DAY) {
    return { ads: synced, rewardCoins: 0 };
  }
  return {
    ads: {
      claimedToday: synced.claimedToday + 1,
      lastWibDate: todayWibDate,
    },
    rewardCoins: SHOP_AD_REWARD_COINS,
  };
}

export function isCosmeticOwned(
  inventory: InventoryState,
  slot: CosmeticSlot,
  itemId: string,
  vipActive: boolean,
  supporterOwned: boolean
): boolean {
  if (slot === 'board') {
    if (itemId === 'vip_gold') return vipActive;
    if (itemId === 'supporter_royal') return supporterOwned;
    return inventory.ownedBoardIds.includes(itemId);
  }
  if (slot === 'piece') {
    return inventory.ownedPieceIds.includes(itemId);
  }
  if (itemId === 'theme_supporter') return supporterOwned;
  return inventory.ownedThemeIds.includes(itemId);
}

export function getEffectiveEquippedBoard(
  inventory: InventoryState,
  vipActive: boolean,
  supporterOwned: boolean
): BoardSkinPalette {
  const id = inventory.equippedBoardId;
  const available = isCosmeticOwned(inventory, 'board', id, vipActive, supporterOwned);
  const resolvedId = available ? id : 'classic_green';
  return BOARD_SKINS.find((b) => b.id === resolvedId) ?? BOARD_SKINS[0];
}

export function getEffectiveEquippedPiece(inventory: InventoryState): PieceSkinPalette {
  return (
    PIECE_SKINS.find((p) => p.id === inventory.equippedPieceId) ?? PIECE_SKINS[0]
  );
}

export function getEffectiveEquippedTheme(
  inventory: InventoryState,
  supporterOwned: boolean
): ThemeSkinPalette {
  const id = inventory.equippedThemeId;
  const available = isCosmeticOwned(inventory, 'theme', id, false, supporterOwned);
  const resolvedId = available ? id : 'theme_dark';
  return THEME_SKINS.find((t) => t.id === resolvedId) ?? THEME_SKINS[0];
}

export function buyCosmeticItem(params: {
  inventory: InventoryState;
  balance: number;
  slot: CosmeticSlot;
  itemId: string;
  hasLegendAccess: boolean;
  vipActive: boolean;
  supporterOwned: boolean;
}): { ok: boolean; inventory: InventoryState; balance: number } {
  const {
    inventory,
    balance,
    slot,
    itemId,
    hasLegendAccess,
    vipActive,
    supporterOwned,
  } = params;

  if (isCosmeticOwned(inventory, slot, itemId, vipActive, supporterOwned)) {
    return { ok: false, inventory, balance };
  }

  let price = 0;
  if (slot === 'board') {
    const item = BOARD_SKINS.find((b) => b.id === itemId);
    if (!item || item.exclusiveKind) return { ok: false, inventory, balance };
    price = item.priceCoins;
  } else if (slot === 'piece') {
    const item = PIECE_SKINS.find((p) => p.id === itemId);
    if (!item) return { ok: false, inventory, balance };
    price = item.priceCoins;
  } else {
    const item = THEME_SKINS.find((t) => t.id === itemId);
    if (!item || item.exclusiveKind) return { ok: false, inventory, balance };
    if (item.requiresLegend && !hasLegendAccess) {
      return { ok: false, inventory, balance };
    }
    price = item.priceCoins;
  }

  if (balance < price) {
    return { ok: false, inventory, balance };
  }

  const nextInventory: InventoryState = {
    ...inventory,
    ownedBoardIds:
      slot === 'board'
        ? [...inventory.ownedBoardIds, itemId]
        : inventory.ownedBoardIds,
    ownedPieceIds:
      slot === 'piece'
        ? [...inventory.ownedPieceIds, itemId]
        : inventory.ownedPieceIds,
    ownedThemeIds:
      slot === 'theme'
        ? [...inventory.ownedThemeIds, itemId]
        : inventory.ownedThemeIds,
  };

  return {
    ok: true,
    inventory: nextInventory,
    balance: balance - price,
  };
}

export function equipCosmeticItem(params: {
  inventory: InventoryState;
  slot: CosmeticSlot;
  itemId: string;
  vipActive: boolean;
  supporterOwned: boolean;
}): InventoryState {
  const { inventory, slot, itemId, vipActive, supporterOwned } = params;
  if (!isCosmeticOwned(inventory, slot, itemId, vipActive, supporterOwned)) {
    return inventory;
  }
  if (slot === 'board') {
    return { ...inventory, equippedBoardId: itemId };
  }
  if (slot === 'piece') {
    return { ...inventory, equippedPieceId: itemId };
  }
  return { ...inventory, equippedThemeId: itemId };
}

export function computeVipExtensionExpiry(
  currentExpiresAtMs: number | null,
  nowMs: number
): number {
  const base = currentExpiresAtMs && currentExpiresAtMs > nowMs ? currentExpiresAtMs : nowMs;
  return base + VIP_DURATION_MS;
}

export const MEMBERSHIP_REWARDS = {
  vipBonusCoins: VIP_BONUS_COINS,
  supporterBonusCoins: SUPPORTER_BONUS_COINS,
};
