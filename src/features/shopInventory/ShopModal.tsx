import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Crown,
  Gem,
  Heart,
  Lock,
  PlayCircle,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { ChessPiece } from '../../components/board/ChessPiece';
import { getTranslations } from '../../translations';
import type { AppLanguage } from '../../translations';
import {
  BOARD_SKINS,
  PIECE_SKINS,
  SHOP_MEMBERSHIP_ITEMS,
  SHOP_SPECIAL_ITEMS,
  SHOP_TABS,
  THEME_SKINS,
  getBoardSquareStyle,
  getRemainingShopAds,
  isCosmeticOwned,
  resolvePieceSet,
} from './index';
import type {
  CosmeticSlot,
  InventoryState,
  ShopAdsState,
  ShopCategoryTab,
  ShopMembershipIconType,
  ShopSpecialIconType,
} from './types';

interface ShopModalProps {
  balance: number;
  lockedAmount: number;
  inventory: InventoryState;
  shopAds: ShopAdsState;
  todayWibDate: string;
  hasLegendAccess: boolean;
  vipActive: boolean;
  supporterOwned: boolean;
  buyingItemId?: string | null;
  shopError?: string | null;
  shopNotice?: string | null;
  language?: AppLanguage;
  onBuyCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  onBuyVip: () => void;
  onBuySupporter: () => void;
  onWatchShopAd: () => void;
  onClose: () => void;
}

function renderMembershipIcon(iconType: ShopMembershipIconType) {
  switch (iconType) {
    case 'gem':
      return <Gem className="w-4 h-4" aria-hidden="true" />;
    case 'heart':
      return <Heart className="w-4 h-4" aria-hidden="true" />;
  }
}

function renderSpecialIcon(iconType: ShopSpecialIconType, colorClass: string) {
  switch (iconType) {
    case 'coins':
      return <Coins className={`w-5 h-5 ${colorClass}`} aria-hidden="true" />;
  }
}

export function ShopModal({
  balance,
  lockedAmount,
  inventory,
  shopAds,
  todayWibDate,
  hasLegendAccess,
  vipActive,
  supporterOwned,
  buyingItemId = null,
  shopError = null,
  shopNotice = null,
  language = 'id',
  onBuyCosmetic,
  onBuyVip,
  onBuySupporter,
  onWatchShopAd,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<ShopCategoryTab>('board');
  const remainingAds = getRemainingShopAds(shopAds, todayWibDate);
  const t = getTranslations(language).shop;
  const locale = language === 'en' ? 'en-US' : 'id-ID';
  const isAnyBuying = buyingItemId !== null;

  const renderPriceAction = (params: {
    itemId: string;
    owned: boolean;
    price: number;
    lockedMessage?: string;
    exclusiveNote?: string;
    onBuy: () => void;
  }) => {
    const { itemId, owned, price, lockedMessage, exclusiveNote, onBuy } = params;
    if (owned) {
      return (
        <span className="min-h-[32px] px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300 inline-flex items-center justify-center whitespace-nowrap">
          {t.ownedBadge}
        </span>
      );
    }
    if (exclusiveNote) {
      return (
        <span className="min-h-[32px] px-2.5 rounded-lg bg-[#20262E] border border-white/12 text-[11px] font-medium text-[#CBD5E1] inline-flex items-center justify-center whitespace-nowrap">
          {exclusiveNote}
        </span>
      );
    }
    if (lockedMessage) {
      return (
        <span className="min-h-[32px] px-2.5 py-1 rounded-lg bg-red-500/12 border border-red-500/30 text-[10.5px] font-semibold text-red-200 inline-flex items-center gap-1 leading-tight">
          <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{lockedMessage}</span>
        </span>
      );
    }
    const shortage = price - balance;
    if (shortage > 0) {
      return (
        <span className="min-h-[32px] px-2.5 rounded-lg bg-[#222830] border border-white/12 text-[11px] font-semibold text-[#CBD5E1] inline-flex items-center justify-center whitespace-nowrap font-clock">
          {t.needMoreCoinsPrefix} {shortage.toLocaleString(locale)} {t.needMoreCoinsSuffix}
        </span>
      );
    }

    const isBuyingThis = buyingItemId === itemId;
    return (
      <button
        type="button"
        disabled={isAnyBuying}
        onClick={onBuy}
        className={`min-h-[34px] px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A] text-xs font-bold inline-flex items-center justify-center gap-1 transition-all whitespace-nowrap font-clock ${
          isAnyBuying
            ? isBuyingThis
              ? 'opacity-65 cursor-wait'
              : 'opacity-50 cursor-not-allowed'
            : 'cursor-pointer'
        }`}
      >
        <span>
          {isBuyingThis
            ? t.buyingButton
            : `${t.buyButtonPrefix} ${price.toLocaleString(locale)} 🪙`}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.modalAria}
    >
      <div className="w-full max-w-[400px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3 max-h-[90dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>{t.modalTitle}</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2] font-clock">
              {t.availableBalanceLabel} {balance.toLocaleString(locale)} 🪙
              {lockedAmount > 0 && ` · 🔒 ${lockedAmount}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2F3742] text-[#D0D7E0] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Category Tabs */}
        <div
          className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#13171C] border border-white/8 shrink-0"
          role="tablist"
          aria-label={t.tabsLabel}
        >
          {SHOP_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[32px] px-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-[#14171A]'
                    : 'text-[#9AA4B2] hover:text-white'
                }`}
              >
                {t.tabs[tab.id]}
              </button>
            );
          })}
        </div>

        {shopError && (
          <div
            role="alert"
            className="px-3 py-2 rounded-xl bg-rose-500/12 border border-rose-400/35 text-[11px] text-rose-200 flex items-center gap-2 shrink-0"
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
            <span>{shopError}</span>
          </div>
        )}

        {!shopError && shopNotice && (
          <div
            role="status"
            className="px-3 py-2 rounded-xl bg-emerald-500/12 border border-emerald-400/35 text-[11px] text-emerald-200 flex items-center gap-2 shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
            <span>{shopNotice}</span>
          </div>
        )}

        {/* Scrollable Catalog */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {activeTab === 'board' &&
            BOARD_SKINS.filter((item) => item.isActive !== false).map((board) => {
              const owned = isCosmeticOwned(
                inventory,
                'board',
                board.id,
                vipActive,
                supporterOwned
              );
              const exclusiveNote =
                board.exclusiveKind === 'vip' && !owned
                  ? t.exclusiveVip
                  : board.exclusiveKind === 'supporter' && !owned
                  ? t.exclusiveSupporter
                  : undefined;

              return (
                <div
                  key={board.id}
                  className="p-2.5 rounded-xl bg-[#13171C] border border-white/8 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* Lightweight 2x2 CSS Solid / Gradient Swatch */}
                    <div
                      className="w-10 h-10 rounded-lg overflow-hidden grid grid-cols-2 grid-rows-2 border border-white/15 shrink-0"
                      style={{ backgroundColor: board.frameHex }}
                      aria-hidden="true"
                    >
                      <span style={getBoardSquareStyle(board, true)} />
                      <span style={getBoardSquareStyle(board, false)} />
                      <span style={getBoardSquareStyle(board, false)} />
                      <span style={getBoardSquareStyle(board, true)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {board.name}
                      </div>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug">
                        {board.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    {renderPriceAction({
                      itemId: board.id,
                      owned,
                      price: board.priceCoins,
                      exclusiveNote,
                      onBuy: () => onBuyCosmetic('board', board.id),
                    })}
                  </div>
                </div>
              );
            })}

          {activeTab === 'piece' &&
            PIECE_SKINS.filter((item) => item.isActive !== false).map((piece) => {
              const owned = isCosmeticOwned(
                inventory,
                'piece',
                piece.id,
                vipActive,
                supporterOwned
              );
              return (
                <div
                  key={piece.id}
                  className="p-2.5 rounded-xl bg-[#13171C] border border-white/8 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#232931] border border-white/12 flex items-center justify-center shrink-0">
                      <ChessPiece
                        type="n"
                        color="w"
                        skin={piece}
                        pieceSet={resolvePieceSet(piece)}
                        className="w-8 h-8"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {piece.name}
                      </div>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug">
                        {piece.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    {renderPriceAction({
                      itemId: piece.id,
                      owned,
                      price: piece.priceCoins,
                      onBuy: () => onBuyCosmetic('piece', piece.id),
                    })}
                  </div>
                </div>
              );
            })}

          {activeTab === 'theme' &&
            THEME_SKINS.filter((item) => item.isActive !== false).map((theme) => {
              const owned = isCosmeticOwned(
                inventory,
                'theme',
                theme.id,
                vipActive,
                supporterOwned
              );
              const exclusiveNote =
                theme.exclusiveKind === 'supporter' && !owned
                  ? t.exclusiveSupporter
                  : undefined;
              const lockedMessage =
                theme.requiresLegend && !hasLegendAccess && !owned
                  ? t.legendLocked
                  : undefined;

              return (
                <div
                  key={theme.id}
                  className="p-2.5 rounded-xl bg-[#13171C] border border-white/8 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-lg border shrink-0 flex items-center justify-center ${theme.accentBorderClass}`}
                      style={{ backgroundColor: theme.arenaBgHex }}
                      aria-hidden="true"
                    >
                      {theme.requiresLegend && (
                        <Crown className="w-4 h-4 text-amber-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {theme.name}
                      </div>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug">
                        {theme.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    {renderPriceAction({
                      itemId: theme.id,
                      owned,
                      price: theme.priceCoins,
                      exclusiveNote,
                      lockedMessage,
                      onBuy: () => onBuyCosmetic('theme', theme.id),
                    })}
                  </div>
                </div>
              );
            })}

          {activeTab === 'membership' && (
            <div className="space-y-2.5">
              {SHOP_MEMBERSHIP_ITEMS.filter((item) => item.isActive).map((pkg) => {
                const isVipPkg = pkg.id === 'vip_30d';
                const isOwnedPermanent =
                  !isVipPkg && supporterOwned && pkg.ownedBadgeLabel !== null;
                const actionLabel = isVipPkg
                  ? vipActive
                    ? pkg.activeButtonLabel
                    : pkg.inactiveButtonLabel
                  : pkg.inactiveButtonLabel;

                return (
                  <div
                    key={pkg.id}
                    className={`p-3 rounded-xl bg-[#13171C] border ${pkg.borderClass} space-y-2`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div
                          className={`text-sm font-bold ${pkg.titleColorClass} flex items-center gap-1.5`}
                        >
                          {renderMembershipIcon(pkg.iconType)}
                          <span>{pkg.title}</span>
                        </div>
                        <p className="text-[11px] font-clock text-[#CBD5E1] mt-0.5">
                          {pkg.priceLabel}
                        </p>
                      </div>
                      {isOwnedPermanent ? (
                        <span className="min-h-[34px] px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 inline-flex items-center">
                          {pkg.ownedBadgeLabel}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={isVipPkg ? onBuyVip : onBuySupporter}
                          className={`min-h-[34px] px-3 rounded-lg ${pkg.buttonClass} text-xs font-bold cursor-pointer shrink-0`}
                        >
                          {actionLabel}
                        </button>
                      )}
                    </div>
                    <ul className="text-[11px] text-[#9AA4B2] space-y-0.5">
                      {pkg.benefits.map((benefit, idx) => (
                        <li key={idx}>• {benefit}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'free_coins' && (
            <div className="space-y-2.5">
              {SHOP_SPECIAL_ITEMS.filter((item) => item.isActive).map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-[#13171C] border border-white/10 space-y-3 text-center"
                >
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center mx-auto ${item.iconBoxClass}`}
                  >
                    {renderSpecialIcon(item.iconType, item.iconColorClass)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <p className="text-xs text-[#9AA4B2] mt-1">
                      {item.description}
                    </p>
                    <p className="text-xs font-clock text-amber-300 mt-1.5">
                      {t.adQuotaPrefix} {remainingAds}/{item.maxPerDay} {t.adQuotaSuffix}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={remainingAds <= 0}
                    onClick={onWatchShopAd}
                    className={`w-full min-h-[42px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                      remainingAds > 0
                        ? 'bg-amber-400 hover:bg-amber-300 text-[#14171A] cursor-pointer'
                        : 'bg-[#222830] text-[#6D7785] border border-white/8 cursor-not-allowed'
                    }`}
                  >
                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {remainingAds > 0
                        ? item.actionButtonLabel
                        : item.exhaustedButtonLabel}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Minimalist Footer Copyright */}
        <div className="pt-2 border-t border-white/8 text-center text-[10px] text-[#7D8794] shrink-0">
          {t.copyright}
        </div>
      </div>
    </div>
  );
}

