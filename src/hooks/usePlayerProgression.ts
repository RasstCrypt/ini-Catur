import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PlayerEconomyState } from '../engine/economyRating';
import {
  SAFETY_NET_REWARD_COINS,
  WELCOME_BONUS_COINS,
  buildHomePopupQueue,
  getCheckInStatusForToday,
  getWibDateKey,
  loadPersistedAppState,
  savePersistedAppState,
} from '../features/homeQueueEconomy';
import type { DailyCheckInState, SimulatedAdPurpose } from '../features/homeQueueEconomy';
import {
  getEffectiveActiveTitle,
  hasActiveLegendAccess,
  isVipActive,
  syncVipExpiryNotice,
} from '../features/profileProgression';
import type { ProfileProgressionState } from '../features/profileProgression';
import {
  SUPPORTER_BONUS_COINS,
  VIP_BONUS_COINS,
  buyCosmeticItem,
  claimShopAdReward,
  computeVipExtensionExpiry,
  equipCosmeticItem,
  getEffectiveEquippedBoard,
  getEffectiveEquippedPiece,
  getEffectiveEquippedTheme,
} from '../features/shopInventory';
import type { CosmeticSlot, InventoryState, ShopAdsState } from '../features/shopInventory';
import { checkAppReleaseUpdate, syncPlayerToSupabase } from '../lib/supabaseService';
import type { AppUpdateInfo } from '../lib/supabaseService';

export function usePlayerProgression() {
  const [initialSaved] = useState(() => loadPersistedAppState());
  const [clockNowMs, setClockNowMs] = useState(() => Date.now());

  const [economy, setEconomy] = useState<PlayerEconomyState>(initialSaved.economy);
  const [profile, setProfile] = useState<ProfileProgressionState>(initialSaved.profile);
  const [inventory, setInventory] = useState<InventoryState>(initialSaved.inventory);
  const [shopAds, setShopAds] = useState<ShopAdsState>(initialSaved.shopAds);
  const [checkIn, setCheckIn] = useState<DailyCheckInState>(initialSaved.checkIn);
  const [welcomeClaimed, setWelcomeClaimed] = useState<boolean>(initialSaved.welcomeClaimed);
  const [wniChatEnabled, setWniChatEnabled] = useState<boolean>(initialSaved.wniChatEnabled);

  const [dismissedSafetyNetThisVisit, setDismissedSafetyNetThisVisit] = useState(false);
  const [dismissedCheckInThisVisit, setDismissedCheckInThisVisit] = useState(false);
  const [adWatchPurpose, setAdWatchPurpose] = useState<SimulatedAdPurpose | null>(null);
  const [appUpdateInfo, setAppUpdateInfo] = useState<AppUpdateInfo | null>(null);

  const effectiveNowMs = clockNowMs;
  const todayWibDate = getWibDateKey(effectiveNowMs);
  const vipActive = isVipActive(profile.membership, effectiveNowMs);
  const legendActive = hasActiveLegendAccess(economy.rating, profile);
  const effectiveActiveTitle = getEffectiveActiveTitle(economy.rating, profile);

  const equippedBoard = useMemo(
    () => getEffectiveEquippedBoard(inventory, vipActive, profile.membership.supporterOwned),
    [inventory, vipActive, profile.membership.supporterOwned]
  );
  const equippedPiece = useMemo(() => getEffectiveEquippedPiece(inventory), [inventory]);
  const equippedTheme = useMemo(
    () => getEffectiveEquippedTheme(inventory, profile.membership.supporterOwned),
    [inventory, profile.membership.supporterOwned]
  );

  const checkInStatus = useMemo(
    () => getCheckInStatusForToday(checkIn, todayWibDate, vipActive),
    [checkIn, todayWibDate, vipActive]
  );

  const homePopupQueue = useMemo(
    () =>
      buildHomePopupQueue({
        availableBalance: economy.balance,
        vipExpiredPendingNotice: profile.membership.vipExpiredPendingNotice,
        welcomeClaimed,
        canClaimCheckInToday: checkInStatus.canClaimToday,
        dismissedSafetyNetThisVisit,
        dismissedCheckInThisVisit,
      }),
    [
      economy.balance,
      profile.membership.vipExpiredPendingNotice,
      welcomeClaimed,
      checkInStatus.canClaimToday,
      dismissedSafetyNetThisVisit,
      dismissedCheckInThisVisit,
    ]
  );

  // Sync clock every 30s & detect VIP expiry
  useEffect(() => {
    const id = window.setInterval(() => setClockNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setProfile((prev) => {
      const nextMembership = syncVipExpiryNotice(prev.membership, effectiveNowMs);
      if (nextMembership === prev.membership) return prev;
      return { ...prev, membership: nextMembership };
    });
  }, [effectiveNowMs]);

  // Keep economy.title synced with active effective title
  useEffect(() => {
    if (economy.title === effectiveActiveTitle) return;
    setEconomy((prev) => ({ ...prev, title: effectiveActiveTitle }));
  }, [economy.title, effectiveActiveTitle]);

  // Persist Tahap 5 state to localStorage
  useEffect(() => {
    savePersistedAppState({
      version: 1,
      economy,
      profile,
      inventory,
      shopAds,
      checkIn,
      welcomeClaimed,
      wniChatEnabled,
    });
  }, [economy, profile, inventory, shopAds, checkIn, welcomeClaimed, wniChatEnabled]);

  // Startup: sync player profile to Supabase (when online) & check APK Auto-Update
  useEffect(() => {
    void syncPlayerToSupabase(initialSaved.profile, initialSaved.economy.rating);
    void checkAppReleaseUpdate().then((update) => {
      if (update) {
        setAppUpdateInfo(update);
      }
    });
  }, [initialSaved.profile, initialSaved.economy.rating]);

  const handleBuyCosmetic = useCallback(
    (slot: CosmeticSlot, itemId: string) => {
      const res = buyCosmeticItem({
        inventory,
        balance: economy.balance,
        slot,
        itemId,
        hasLegendAccess: legendActive,
        vipActive,
        supporterOwned: profile.membership.supporterOwned,
      });
      if (!res.ok) return;
      setInventory(res.inventory);
      setEconomy((prev) => ({ ...prev, balance: res.balance }));
    },
    [inventory, economy.balance, legendActive, vipActive, profile.membership.supporterOwned]
  );

  const handleEquipCosmetic = useCallback(
    (slot: CosmeticSlot, itemId: string) => {
      setInventory((prev) =>
        equipCosmeticItem({
          inventory: prev,
          slot,
          itemId,
          vipActive,
          supporterOwned: profile.membership.supporterOwned,
        })
      );
    },
    [vipActive, profile.membership.supporterOwned]
  );

  const handleActivateOrExtendVip = useCallback(() => {
    const nextExpiry = computeVipExtensionExpiry(
      profile.membership.vipExpiresAtMs,
      effectiveNowMs
    );
    setEconomy((prev) => ({ ...prev, balance: prev.balance + VIP_BONUS_COINS }));
    setProfile((prev) => ({
      ...prev,
      membership: {
        ...prev.membership,
        vipExpiresAtMs: nextExpiry,
        vipExpiredPendingNotice: false,
      },
    }));
  }, [profile.membership.vipExpiresAtMs, effectiveNowMs]);

  const handleBuySupporter = useCallback(() => {
    if (profile.membership.supporterOwned) return;
    setEconomy((prev) => ({ ...prev, balance: prev.balance + SUPPORTER_BONUS_COINS }));
    setProfile((prev) => ({
      ...prev,
      membership: {
        ...prev.membership,
        supporterOwned: true,
      },
    }));
  }, [profile.membership.supporterOwned]);

  const handleCompleteAdWatch = useCallback(() => {
    if (!adWatchPurpose) return;
    if (adWatchPurpose === 'safety_net') {
      setEconomy((prev) => ({
        ...prev,
        balance: prev.balance + SAFETY_NET_REWARD_COINS,
      }));
    } else {
      const claimed = claimShopAdReward(shopAds, todayWibDate);
      setShopAds(claimed.ads);
      if (claimed.rewardCoins > 0) {
        setEconomy((prev) => ({ ...prev, balance: prev.balance + claimed.rewardCoins }));
      }
    }
    setAdWatchPurpose(null);
  }, [adWatchPurpose, shopAds, todayWibDate]);

  const handleClaimWelcome = useCallback(() => {
    setWelcomeClaimed(true);
    setEconomy((prev) => ({
      ...prev,
      balance: prev.balance < WELCOME_BONUS_COINS ? prev.balance + WELCOME_BONUS_COINS : prev.balance,
    }));
  }, []);

  const handleClaimDailyCheckIn = useCallback(() => {
    if (!checkInStatus.canClaimToday) return;
    setEconomy((prev) => ({
      ...prev,
      balance: prev.balance + checkInStatus.rewardCoins,
    }));
    setCheckIn({
      lastClaimedWibDate: todayWibDate,
      lastClaimedDay: checkInStatus.nextDayIndex,
    });
    setProfile((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        totalCheckIns: prev.stats.totalCheckIns + 1,
      },
    }));
    setDismissedCheckInThisVisit(false);
  }, [checkInStatus, todayWibDate]);

  const resetHomeVisitNotices = useCallback(() => {
    setDismissedSafetyNetThisVisit(false);
    setDismissedCheckInThisVisit(false);
  }, []);

  return {
    economy,
    setEconomy,
    profile,
    setProfile,
    inventory,
    shopAds,
    wniChatEnabled,
    setWniChatEnabled,
    effectiveNowMs,
    todayWibDate,
    vipActive,
    legendActive,
    effectiveActiveTitle,
    equippedBoard,
    equippedPiece,
    equippedTheme,
    checkInStatus,
    homePopupQueue,
    adWatchPurpose,
    setAdWatchPurpose,
    appUpdateInfo,
    setAppUpdateInfo,
    setDismissedSafetyNetThisVisit,
    setDismissedCheckInThisVisit,
    resetHomeVisitNotices,
    handleBuyCosmetic,
    handleEquipCosmetic,
    handleActivateOrExtendVip,
    handleBuySupporter,
    handleCompleteAdWatch,
    handleClaimWelcome,
    handleClaimDailyCheckIn,
  };
}
