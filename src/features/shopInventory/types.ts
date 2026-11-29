export type CosmeticSlot = 'board' | 'piece' | 'theme';

export type ShopCategoryTab = CosmeticSlot | 'membership' | 'free_coins';

export interface BoardSkinPalette {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  lightHex: string;
  darkHex: string;
  frameHex: string;
  exclusiveKind?: 'vip' | 'supporter';
}

export interface PieceSkinPalette {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  whiteFill: string;
  whiteStroke: string;
  whiteDetail: string;
  blackFill: string;
  blackStroke: string;
  blackDetail: string;
}

export interface ThemeSkinPalette {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  arenaBgHex: string;
  panelBgHex: string;
  accentBorderClass: string;
  requiresLegend?: boolean;
  exclusiveKind?: 'supporter';
}

export interface InventoryState {
  ownedBoardIds: string[];
  ownedPieceIds: string[];
  ownedThemeIds: string[];
  equippedBoardId: string;
  equippedPieceId: string;
  equippedThemeId: string;
}

export interface ShopAdsState {
  claimedToday: number;
  lastWibDate: string;
}
