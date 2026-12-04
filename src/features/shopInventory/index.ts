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
  PieceSetType,
  PieceSkinPalette,
  ShopAdsState,
  ThemeSkinPalette,
} from './types';

export * from './types';
export * from './shopConfig';

export const DEFAULT_BOARD_SKIN_ID = 'rainbow';
export const DEFAULT_PIECE_SET: PieceSetType = 'standard';

export const DEFAULT_OWNED_BOARD_IDS: readonly string[] = [
  'rainbow',
  'violet_eclipse',
  'iris_pulse',
  'frost_mist',
  'cyber_moss',
  'classic_green',
];

export function resolvePieceSet(
  skin?: Pick<PieceSkinPalette, 'pieceSet'>
): PieceSetType {
  return skin?.pieceSet ?? DEFAULT_PIECE_SET;
}

export function getBoardSquareStyle(
  board: Pick<
    BoardSkinPalette,
    'lightHex' | 'darkHex' | 'lightBackgroundImage' | 'darkBackgroundImage'
  >,
  isLight: boolean
): { backgroundColor: string; backgroundImage?: string } {
  const backgroundColor = isLight ? board.lightHex : board.darkHex;
  const backgroundImage = isLight ? board.lightBackgroundImage : board.darkBackgroundImage;
  return backgroundImage ? { backgroundColor, backgroundImage } : { backgroundColor };
}

export function createInitialInventoryState(): InventoryState {
  return {
    ownedBoardIds: [...DEFAULT_OWNED_BOARD_IDS],
    ownedPieceIds: ['classic_ivory'],
    ownedThemeIds: ['theme_dark'],
    equippedBoardId: DEFAULT_BOARD_SKIN_ID,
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
  const resolvedId = available ? id : DEFAULT_BOARD_SKIN_ID;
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

export function findCosmeticItemById(itemId: string): {
  slot: CosmeticSlot;
  name: string;
  priceCoins: number;
  exclusiveKind?: 'vip' | 'supporter';
  requiresLegend?: boolean;
  isActive?: boolean;
} | null {
  const board = BOARD_SKINS.find((b) => b.id === itemId);
  if (board) {
    return {
      slot: 'board',
      name: board.name,
      priceCoins: board.priceCoins,
      exclusiveKind: board.exclusiveKind,
      isActive: board.isActive,
    };
  }
  const piece = PIECE_SKINS.find((p) => p.id === itemId);
  if (piece) {
    return {
      slot: 'piece',
      name: piece.name,
      priceCoins: piece.priceCoins,
      isActive: piece.isActive,
    };
  }
  const theme = THEME_SKINS.find((t) => t.id === itemId);
  if (theme) {
    return {
      slot: 'theme',
      name: theme.name,
      priceCoins: theme.priceCoins,
      exclusiveKind: theme.exclusiveKind,
      requiresLegend: theme.requiresLegend,
      isActive: theme.isActive,
    };
  }
  return null;
}

export function unlockOwnedItemsInInventory(
  inventory: InventoryState,
  itemIds: readonly string[]
): InventoryState {
  const boardIds = new Set(inventory.ownedBoardIds);
  const pieceIds = new Set(inventory.ownedPieceIds);
  const themeIds = new Set(inventory.ownedThemeIds);
  let changed = false;

  for (const rawId of itemIds) {
    const id = rawId.trim();
    if (!id) continue;
    const meta = findCosmeticItemById(id);
    if (!meta) continue;
    if (meta.slot === 'board' && !boardIds.has(id)) {
      boardIds.add(id);
      changed = true;
    } else if (meta.slot === 'piece' && !pieceIds.has(id)) {
      pieceIds.add(id);
      changed = true;
    } else if (meta.slot === 'theme' && !themeIds.has(id)) {
      themeIds.add(id);
      changed = true;
    }
  }

  if (!changed) return inventory;
  return {
    ...inventory,
    ownedBoardIds: Array.from(boardIds),
    ownedPieceIds: Array.from(pieceIds),
    ownedThemeIds: Array.from(themeIds),
  };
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
