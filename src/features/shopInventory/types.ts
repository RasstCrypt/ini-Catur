export type CosmeticSlot = 'board' | 'piece' | 'theme';

export type ShopCategoryTab = CosmeticSlot | 'membership' | 'free_coins';

export interface ShopTabConfig {
  id: ShopCategoryTab;
  label: string;
}

export type ShopMembershipIconType = 'gem' | 'heart';

export interface ShopMembershipItem {
  id: 'vip_30d' | 'supporter_permanent';
  title: string;
  priceLabel: string;
  bonusCoins: number;
  iconType: ShopMembershipIconType;
  borderClass: string;
  titleColorClass: string;
  buttonClass: string;
  activeButtonLabel: string;
  inactiveButtonLabel: string;
  ownedBadgeLabel: string | null;
  benefits: readonly string[];
  isActive: boolean;
}

export type ShopSpecialIconType = 'coins';

export interface ShopSpecialItem {
  id: 'shop_ad_coins';
  title: string;
  description: string;
  rewardCoins: number;
  maxPerDay: number;
  iconType: ShopSpecialIconType;
  iconBoxClass: string;
  iconColorClass: string;
  actionButtonLabel: string;
  exhaustedButtonLabel: string;
  isActive: boolean;
}

export interface BoardSkinPalette {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  lightHex: string;
  darkHex: string;
  lightBackgroundImage?: string;
  darkBackgroundImage?: string;
  frameHex: string;
  exclusiveKind?: 'vip' | 'supporter';
  isActive?: boolean;
}

export type PieceSetType =
  | 'standard'
  | 'merida'
  | 'alpha'
  | 'maestro'
  | 'california'
  | 'staunty'
  | 'cardinal'
  | 'gioco'
  | 'governor'
  | 'dubrovny'
  | 'fresca'
  | 'tatiana'
  | 'kosal'
  | 'spatial';

export interface PieceSkinPalette {
  id: string;
  name: string;
  description: string;
  priceCoins: number;
  pieceSet?: PieceSetType;
  whiteFill: string;
  whiteStroke: string;
  whiteDetail: string;
  blackFill: string;
  blackStroke: string;
  blackDetail: string;
  isActive?: boolean;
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
  isActive?: boolean;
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
