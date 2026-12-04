import { AlertCircle, CalendarCheck, Check, Crown, Gem, Gift, PlayCircle } from 'lucide-react';
import { getTranslations } from '../../translations';
import type { AppLanguage } from '../../translations';
import {
  DAILY_CHECKIN_BASE_REWARDS,
  SAFETY_NET_REWARD_COINS,
  WELCOME_BONUS_COINS,
} from './index';
import type { HomePopupType } from './types';

interface HomePopupQueueModalProps {
  activePopup: HomePopupType | null;
  queueLength: number;
  availableBalance: number;
  vipActive: boolean;
  checkInNextDay: number;
  checkInRewardCoins: number;
  checkInWasReset: boolean;
  isClaimingCheckIn?: boolean;
  checkInError?: string | null;
  language?: AppLanguage;
  onSafetyNetWatchAd: () => void;
  onSafetyNetLater: () => void;
  onVipExtend: () => void;
  onVipLater: () => void;
  onClaimWelcome: () => void;
  onClaimDailyCheckIn: () => void;
  onCheckInLater: () => void;
}

export function HomePopupQueueModal({
  activePopup,
  queueLength,
  availableBalance,
  vipActive,
  checkInNextDay,
  checkInRewardCoins,
  checkInWasReset,
  isClaimingCheckIn = false,
  checkInError = null,
  language = 'id',
  onSafetyNetWatchAd,
  onSafetyNetLater,
  onVipExtend,
  onVipLater,
  onClaimWelcome,
  onClaimDailyCheckIn,
  onCheckInLater,
}: HomePopupQueueModalProps) {
  if (!activePopup) return null;
  const t = getTranslations(language).checkIn;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Notifikasi Home"
    >
      <div className="w-full max-w-[355px] max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#1A1F25] border border-white/12 p-5 shadow-2xl text-center space-y-4">
        {queueLength > 1 && (
          <div className="flex justify-center">
            <span className="px-2.5 py-0.5 rounded-md bg-[#252B33] border border-white/10 text-[10.5px] font-clock font-semibold text-[#CBD5E1]">
              Antrean Info · 1 dari {queueLength}
            </span>
          </div>
        )}

        {/* 1. SAFETY NET (saldo < 10) */}
        {activePopup === 'safety_net' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center mx-auto">
              <PlayCircle className="w-6 h-6 text-amber-300" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Safety Net Koin
              </p>
              <h2 className="text-lg font-bold text-white mt-1">
                Saldo Kamu Tinggal {availableBalance} 🪙
              </h2>
              <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
                Tonton 1 iklan penuh untuk langsung mendapat +{SAFETY_NET_REWARD_COINS}{' '}
                Koin gratis agar bisa lanjut main Ranked!
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={onSafetyNetWatchAd}
                className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-sm font-bold cursor-pointer transition-colors"
              >
                NONTON IKLAN (+{SAFETY_NET_REWARD_COINS} KOIN)
              </button>
              <button
                type="button"
                onClick={onSafetyNetLater}
                className="w-full min-h-[38px] rounded-xl bg-[#252B33] hover:bg-[#2F3742] text-xs font-semibold text-[#CBD5E1] cursor-pointer"
              >
                NANTI
              </button>
            </div>
          </>
        )}

        {/* 2. VIP HABIS */}
        {activePopup === 'vip_expired' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center mx-auto">
              <Gem className="w-6 h-6 text-amber-300" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Masa VIP Berakhir
              </p>
              <h2 className="text-lg font-bold text-white mt-1">
                Paket VIP 30 Hari Sudah Habis
              </h2>
              <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
                Perpanjang VIP untuk mengaktifkan lagi check-in 2x, nama warna Emas 💎,
                dan Papan VIP Emas (+200 🪙).
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onVipLater}
                className="min-h-[42px] rounded-xl bg-[#252B33] hover:bg-[#2F3742] text-xs font-semibold text-[#CBD5E1] cursor-pointer"
              >
                NANTI
              </button>
              <button
                type="button"
                onClick={onVipExtend}
                className="min-h-[42px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-xs font-bold cursor-pointer"
              >
                PERPANJANG
              </button>
            </div>
          </>
        )}

        {/* 3. WELCOME AKUN BARU (1x seumur hidup, tanpa tombol batal/X) */}
        {activePopup === 'welcome' && (
          <>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center mx-auto">
              <Gift className="w-6 h-6 text-emerald-300" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Akun Baru
              </p>
              <h2 className="text-lg font-bold text-white mt-1 leading-snug">
                Selamat Datang! Kamu Dapet {WELCOME_BONUS_COINS} Koin Bonus Awal 🎉
              </h2>
              <p className="text-xs text-[#9AA4B2] mt-2 leading-relaxed font-clock">
                Rating Awal 1000 · Title NEWBIE · Saldo 200 🪙
              </p>
            </div>
            <button
              type="button"
              onClick={onClaimWelcome}
              className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-sm font-extrabold cursor-pointer transition-colors"
            >
              AMBIL
            </button>
          </>
        )}

        {/* 4. CHECK-IN HARIAN (reset 00:00 WIB) */}
        {activePopup === 'daily_checkin' && (
          <>
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center mx-auto">
              <CalendarCheck className="w-5 h-5 text-emerald-300" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                {t.popupBadge} {vipActive ? t.popupVipTag : ''}
              </p>
              <h2 className="text-base font-bold text-white mt-1">
                {t.popupDayPrefix}
                {checkInNextDay} · +{checkInRewardCoins} {t.coinsLabel}
              </h2>
              {checkInWasReset && (
                <p className="text-[11px] text-amber-300 mt-1">
                  {t.resetNotice}
                </p>
              )}
              <p className="text-[11px] text-[#8D96A3] mt-0.5">
                {t.popupResetInfo} {vipActive ? 100 : 50} 🪙
              </p>
            </div>

            {checkInError && (
              <div
                role="alert"
                className="px-3 py-2 rounded-xl bg-rose-500/12 border border-rose-400/35 text-[11px] text-rose-200 flex items-center justify-center gap-1.5 text-left"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
                <span>{checkInError}</span>
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5 font-clock">
              {DAILY_CHECKIN_BASE_REWARDS.map((base, idx) => {
                const dayNum = idx + 1;
                const reward = vipActive ? base * 2 : base;
                const isToday = dayNum === checkInNextDay;
                const isPast = dayNum < checkInNextDay;
                return (
                  <div
                    key={dayNum}
                    className={`p-1.5 rounded-xl border text-center ${
                      dayNum === 7 ? 'col-span-2' : ''
                    } ${
                      isToday
                        ? 'bg-emerald-500/20 border-emerald-400 text-white'
                        : isPast
                        ? 'bg-[#13171C] border-emerald-500/30 text-emerald-300/80'
                        : 'bg-[#13171C] border-white/8 text-[#9AA4B2]'
                    }`}
                  >
                    <div className="text-[10px] flex items-center justify-center gap-0.5">
                      <span>{language === 'en' ? `D${dayNum}` : `H${dayNum}`}</span>
                      {isPast && <Check className="w-2.5 h-2.5" aria-hidden="true" />}
                      {dayNum === 7 && !isPast && (
                        <Crown className="w-2.5 h-2.5 text-amber-300" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-xs font-bold mt-0.5">+{reward}</div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isClaimingCheckIn}
                onClick={onCheckInLater}
                className="min-h-[42px] rounded-xl bg-[#252B33] hover:bg-[#2F3742] disabled:opacity-50 text-xs font-semibold text-[#CBD5E1] cursor-pointer"
              >
                {t.popupLater}
              </button>
              <button
                type="button"
                disabled={isClaimingCheckIn}
                onClick={onClaimDailyCheckIn}
                className="min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-wait text-[#0F1714] text-xs font-extrabold cursor-pointer"
              >
                {isClaimingCheckIn
                  ? t.claimingButton
                  : `${t.popupClaimPrefix} +${checkInRewardCoins} 🪙`}
              </button>
            </div>
          </>
        )}

        <div className="pt-1 border-t border-white/8 text-center text-[10px] text-[#7D8794]">
          {t.copyright}
        </div>
      </div>
    </div>
  );
}
