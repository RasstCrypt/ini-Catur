import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  claimShopAdReward,
  computeVipExtensionExpiry,
  equipCosmeticItem,
  findCosmeticItemById,
  getEffectiveEquippedBoard,
  getEffectiveEquippedPiece,
  getEffectiveEquippedTheme,
  isCosmeticOwned,
  unlockOwnedItemsInInventory,
} from '../features/shopInventory';
import type { CosmeticSlot, InventoryState, ShopAdsState } from '../features/shopInventory';
import {
  buyShopItem,
  checkAppReleaseUpdate,
  claimCheckInReward,
  syncPlayerProfile,
} from '../lib/supabaseService';
import type { AppUpdateInfo } from '../lib/supabaseService';
import { getTranslations } from '../translations';
import type { AppLanguage } from '../translations';

export function usePlayerProgression(language: AppLanguage = 'id') {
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
  const [isClaimingCheckIn, setIsClaimingCheckIn] = useState(false);
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const [lastClaimedCheckInReward, setLastClaimedCheckInReward] = useState<number | null>(null);
  const [buyingItemId, setBuyingItemId] = useState<string | null>(null);
  const buyingItemRef = useRef(false);
  const [shopError, setShopError] = useState<string | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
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

  const didMountSyncRef = useRef(false);

  // Startup: sync player profile to Supabase (when online) & check APK Auto-Update
  useEffect(() => {
    void syncPlayerProfile(initialSaved.profile, initialSaved.economy.rating);
    void checkAppReleaseUpdate().then((update) => {
      if (update) {
        setAppUpdateInfo(update);
      }
    });
  }, [initialSaved.profile, initialSaved.economy.rating]);

  // Keep player username/title synced to Supabase when profile or rating changes
  useEffect(() => {
    if (!didMountSyncRef.current) {
      didMountSyncRef.current = true;
      return;
    }
    void syncPlayerProfile(profile, economy.rating);
  }, [profile, economy.rating]);

  const clearShopFeedback = useCallback(() => {
    setShopError(null);
    setShopNotice(null);
  }, []);

  const handleBuyCosmetic = useCallback(
    async (slot: CosmeticSlot, itemId: string) => {
      if (buyingItemRef.current) return;
      if (
        isCosmeticOwned(
          inventory,
          slot,
          itemId,
          vipActive,
          profile.membership.supporterOwned
        )
      ) {
        return;
      }

      const meta = findCosmeticItemById(itemId);
      const shopT = getTranslations(language).shop;
      if (!meta || meta.slot !== slot || meta.isActive === false) {
        setShopError(shopT.errors.itemUnavailable);
        setShopNotice(null);
        return;
      }
      if (meta.exclusiveKind || (meta.requiresLegend && !legendActive)) {
        return;
      }

      buyingItemRef.current = true;
      setBuyingItemId(itemId);
      setShopError(null);
      setShopNotice(null);

      try {
        const res = await buyShopItem({
          profile,
          rating: economy.rating,
          itemId,
          language,
        });

        if (!res.ok || typeof res.coins !== 'number') {
          setShopError(res.error ?? shopT.errors.generic);
          return;
        }

        const serverCoins = res.coins;
        const purchasedId = res.itemId ?? itemId;
        const itemsToUnlock =
          res.ownedSkins && res.ownedSkins.length > 0
            ? [...res.ownedSkins, purchasedId]
            : [purchasedId];

        setInventory((prev) => unlockOwnedItemsInInventory(prev, itemsToUnlock));
        setEconomy((prev) => ({
          ...prev,
          balance: serverCoins,
        }));
        setShopNotice(
          res.alreadyOwned
            ? shopT.alreadyOwnedNotice
            : `${shopT.purchaseSuccessPrefix} ${meta.name}!`
        );
      } finally {
        buyingItemRef.current = false;
        setBuyingItemId(null);
      }
    },
    [
      inventory,
      vipActive,
      profile,
      economy.rating,
      legendActive,
      language,
    ]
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

  const clearCheckInError = useCallback(() => {
    setCheckInError(null);
  }, []);

  const handleClaimDailyCheckIn = useCallback(async () => {
    if (isClaimingCheckIn || !checkInStatus.canClaimToday) return;

    setIsClaimingCheckIn(true);
    setCheckInError(null);

    const res = await claimCheckInReward({
      profile,
      rating: economy.rating,
      language,
    });

    setIsClaimingCheckIn(false);

    if (!res.ok || typeof res.coins !== 'number') {
      setCheckInError(
        res.error ?? getTranslations(language).checkIn.errors.generic
      );
      return;
    }

    const serverCoins = res.coins;
    const parsedClaimedMs = res.claimedAt ? Date.parse(res.claimedAt) : NaN;
    const claimedTimestampMs = Number.isFinite(parsedClaimedMs)
      ? parsedClaimedMs
      : Date.now();
    const claimedWibDate = getWibDateKey(claimedTimestampMs);
    const claimedAtIso = res.claimedAt ?? new Date(claimedTimestampMs).toISOString();

    setEconomy((prev) => ({
      ...prev,
      balance: serverCoins,
    }));
    setCheckIn({
      lastClaimedWibDate: claimedWibDate,
      lastClaimedDay: res.day ?? checkInStatus.nextDayIndex,
      lastCheckInAt: claimedAtIso,
      lastRewardCoins: res.reward ?? null,
    });
    setLastClaimedCheckInReward(res.reward ?? null);
    setProfile((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        totalCheckIns: prev.stats.totalCheckIns + 1,
      },
    }));
    setDismissedCheckInThisVisit(false);
  }, [
    isClaimingCheckIn,
    checkInStatus.canClaimToday,
    checkInStatus.nextDayIndex,
    profile,
    economy.rating,
    language,
  ]);

  const resetHomeVisitNotices = useCallback(() => {
    setDismissedSafetyNetThisVisit(false);
    setDismissedCheckInThisVisit(false);
    setCheckInError(null);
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
    isClaimingCheckIn,
    checkInError,
    lastClaimedCheckInReward,
    clearCheckInError,
    buyingItemId,
    shopError,
    shopNotice,
    clearShopFeedback,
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
