import { Coins, Crown, Gem, Heart, Lock, PlayCircle, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { ChessPiece } from '../../components/board/ChessPiece';
import {
  BOARD_SKINS,
  PIECE_SKINS,
  SHOP_AD_MAX_PER_DAY,
  SHOP_AD_REWARD_COINS,
  SUPPORTER_BONUS_COINS,
  SUPPORTER_PRICE_IDR_LABEL,
  THEME_SKINS,
  VIP_BONUS_COINS,
  VIP_PRICE_IDR_LABEL,
  getRemainingShopAds,
  isCosmeticOwned,
} from './index';
import type { CosmeticSlot, InventoryState, ShopAdsState, ShopCategoryTab } from './types';

interface ShopModalProps {
  balance: number;
  lockedAmount: number;
  inventory: InventoryState;
  shopAds: ShopAdsState;
  todayWibDate: string;
  hasLegendAccess: boolean;
  vipActive: boolean;
  supporterOwned: boolean;
  onBuyCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  onBuyVip: () => void;
  onBuySupporter: () => void;
  onWatchShopAd: () => void;
  onClose: () => void;
}

const SHOP_TABS: { id: ShopCategoryTab; label: string }[] = [
  { id: 'board', label: 'Papan' },
  { id: 'piece', label: 'Bidak' },
  { id: 'theme', label: 'Tema' },
  { id: 'membership', label: 'VIP & 💜' },
  { id: 'free_coins', label: 'Iklan' },
];

export function ShopModal({
  balance,
  lockedAmount,
  inventory,
  shopAds,
  todayWibDate,
  hasLegendAccess,
  vipActive,
  supporterOwned,
  onBuyCosmetic,
  onBuyVip,
  onBuySupporter,
  onWatchShopAd,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<ShopCategoryTab>('board');
  const remainingAds = getRemainingShopAds(shopAds, todayWibDate);

  const renderPriceAction = (params: {
    owned: boolean;
    price: number;
    lockedMessage?: string;
    exclusiveNote?: string;
    onBuy: () => void;
  }) => {
    const { owned, price, lockedMessage, exclusiveNote, onBuy } = params;
    if (owned) {
      return (
        <span className="min-h-[32px] px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300 inline-flex items-center justify-center whitespace-nowrap">
          Sudah Dimiliki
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
          Butuh {shortage.toLocaleString('id-ID')} koin lagi
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={onBuy}
        className="min-h-[34px] px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-all whitespace-nowrap font-clock"
      >
        <span>Beli {price.toLocaleString('id-ID')} 🪙</span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Shop Kosmetik dan Paket"
    >
      <div className="w-full max-w-[400px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3 max-h-[90dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>Shop</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2] font-clock">
              Saldo Tersedia: {balance.toLocaleString('id-ID')} 🪙
              {lockedAmount > 0 && ` · 🔒 ${lockedAmount}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup shop"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2F3742] text-[#D0D7E0] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Category Tabs */}
        <div
          className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#13171C] border border-white/8 shrink-0"
          role="tablist"
          aria-label="Kategori Shop"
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
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Catalog */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {activeTab === 'board' &&
            BOARD_SKINS.map((board) => {
              const owned = isCosmeticOwned(
                inventory,
                'board',
                board.id,
                vipActive,
                supporterOwned
              );
              const exclusiveNote =
                board.exclusiveKind === 'vip' && !owned
                  ? 'Khusus VIP 💎 Aktif'
                  : board.exclusiveKind === 'supporter' && !owned
                  ? 'Khusus Supporter 💜'
                  : undefined;

              return (
                <div
                  key={board.id}
                  className="p-2.5 rounded-xl bg-[#13171C] border border-white/8 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* Lightweight 2x2 Hex Swatch */}
                    <div
                      className="w-10 h-10 rounded-lg overflow-hidden grid grid-cols-2 grid-rows-2 border border-white/15 shrink-0"
                      aria-hidden="true"
                    >
                      <span style={{ backgroundColor: board.lightHex }} />
                      <span style={{ backgroundColor: board.darkHex }} />
                      <span style={{ backgroundColor: board.darkHex }} />
                      <span style={{ backgroundColor: board.lightHex }} />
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
            PIECE_SKINS.map((piece) => {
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
                      owned,
                      price: piece.priceCoins,
                      onBuy: () => onBuyCosmetic('piece', piece.id),
                    })}
                  </div>
                </div>
              );
            })}

          {activeTab === 'theme' &&
            THEME_SKINS.map((theme) => {
              const owned = isCosmeticOwned(
                inventory,
                'theme',
                theme.id,
                vipActive,
                supporterOwned
              );
              const exclusiveNote =
                theme.exclusiveKind === 'supporter' && !owned
                  ? 'Khusus Supporter 💜'
                  : undefined;
              const lockedMessage =
                theme.requiresLegend && !hasLegendAccess && !owned
                  ? 'Butuh LEGEND: Rating 2700 / Streak 50x Ranked'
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
              {/* VIP 30 Hari */}
              <div className="p-3 rounded-xl bg-[#13171C] border border-amber-400/35 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                      <Gem className="w-4 h-4" aria-hidden="true" />
                      <span>Paket VIP 💎</span>
                    </div>
                    <p className="text-[11px] font-clock text-[#CBD5E1] mt-0.5">
                      {VIP_PRICE_IDR_LABEL}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onBuyVip}
                    className="min-h-[34px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#14171A] text-xs font-bold cursor-pointer shrink-0"
                  >
                    {vipActive ? 'Perpanjang +30h' : 'Aktifkan VIP'}
                  </button>
                </div>
                <ul className="text-[11px] text-[#9AA4B2] space-y-0.5">
                  <li>• +{VIP_BONUS_COINS} Koin langsung</li>
                  <li>• Hadiah Check-in Harian 2x lipat selama 30 hari</li>
                  <li>• Nama warna Emas + ikon 💎 &amp; akses Papan VIP Emas</li>
                </ul>
              </div>

              {/* Supporter Permanen */}
              <div className="p-3 rounded-xl bg-[#13171C] border border-purple-400/35 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-purple-300 flex items-center gap-1.5">
                      <Heart className="w-4 h-4" aria-hidden="true" />
                      <span>Paket Supporter 💜</span>
                    </div>
                    <p className="text-[11px] font-clock text-[#CBD5E1] mt-0.5">
                      {SUPPORTER_PRICE_IDR_LABEL}
                    </p>
                  </div>
                  {supporterOwned ? (
                    <span className="min-h-[34px] px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 inline-flex items-center">
                      Sudah Dimiliki
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={onBuySupporter}
                      className="min-h-[34px] px-3 rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Beli Permanen
                    </button>
                  )}
                </div>
                <ul className="text-[11px] text-[#9AA4B2] space-y-0.5">
                  <li>• +{SUPPORTER_BONUS_COINS.toLocaleString('id-ID')} Koin langsung</li>
                  <li>• Nama warna Ungu + ikon 💜 permanen</li>
                  <li>• Papan &amp; Tema Eksklusif Supporter permanen</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'free_coins' && (
            <div className="p-3.5 rounded-xl bg-[#13171C] border border-white/10 space-y-3 text-center">
              <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center mx-auto">
                <Coins className="w-5 h-5 text-amber-300" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Koin Gratis (Iklan Shop)
                </h3>
                <p className="text-xs text-[#9AA4B2] mt-1">
                  Tonton 1 iklan penuh untuk mendapat +{SHOP_AD_REWARD_COINS} Koin.
                </p>
                <p className="text-xs font-clock text-amber-300 mt-1.5">
                  Kuota hari ini: {remainingAds}/{SHOP_AD_MAX_PER_DAY} tersisa · Reset 00:00 WIB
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
                    ? `Tonton Iklan (+${SHOP_AD_REWARD_COINS} 🪙)`
                    : 'Kuota Iklan Hari Ini Habis'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
