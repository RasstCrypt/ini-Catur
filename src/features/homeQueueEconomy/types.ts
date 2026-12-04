import type { PlayerEconomyState } from '../../engine/economyRating';
import type { ProfileProgressionState } from '../profileProgression';
import type { InventoryState, ShopAdsState } from '../shopInventory';

export type HomePopupType =
  | 'safety_net'
  | 'vip_expired'
  | 'welcome'
  | 'daily_checkin';

export interface DailyCheckInState {
  lastClaimedWibDate: string | null;
  lastClaimedDay: number; // 0..7
  lastCheckInAt?: string | null;
  lastRewardCoins?: number | null;
}

export interface PersistedAppState {
  version: 1;
  economy: PlayerEconomyState;
  profile: ProfileProgressionState;
  inventory: InventoryState;
  shopAds: ShopAdsState;
  checkIn: DailyCheckInState;
  welcomeClaimed: boolean;
  wniChatEnabled: boolean;
}

export type SimulatedAdPurpose = 'safety_net' | 'shop_ad';
