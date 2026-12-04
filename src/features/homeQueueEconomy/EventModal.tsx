import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Coins,
  Crown,
  Flame,
  Gift,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { getTranslations } from '../../translations';
import type { AppLanguage } from '../../translations';
import { DAILY_CHECKIN_BASE_REWARDS } from './index';
import { EVENTS_LIST } from './eventsConfig';
import type { EventIconType } from './eventsConfig';

type EventTab = 'daily_checkin' | 'events';

export interface CheckInStatusSnapshot {
  canClaimToday: boolean;
  nextDayIndex: number;
  rewardCoins: number;
  wasResetForMissedDay: boolean;
}

interface EventModalProps {
  vipActive: boolean;
  checkInStatus: CheckInStatusSnapshot;
  isClaimingCheckIn?: boolean;
  checkInError?: string | null;
  lastClaimedReward?: number | null;
  language?: AppLanguage;
  onClaimCheckIn: () => void;
  onClose: () => void;
}

type DayCardStatus = 'claimed' | 'claimable_today' | 'locked';

function renderEventIcon(iconType: EventIconType) {
  switch (iconType) {
    case 'gift':
      return (
        <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
          <Gift className="w-4 h-4 text-amber-300" aria-hidden="true" />
        </div>
      );
    case 'sparkle':
      return (
        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-emerald-300" aria-hidden="true" />
        </div>
      );
    case 'crown':
      return (
        <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
          <Crown className="w-4 h-4 text-amber-300" aria-hidden="true" />
        </div>
      );
    case 'fire':
      return (
        <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shrink-0">
          <Flame className="w-4 h-4 text-rose-300" aria-hidden="true" />
        </div>
      );
  }
}

function DailyCheckInIllustration({
  vipActive,
  language = 'id',
}: {
  vipActive: boolean;
  language?: AppLanguage;
}) {
  const t = getTranslations(language).checkIn;

  return (
    <div className="relative rounded-2xl border border-amber-400/30 bg-gradient-to-b from-[#262015] via-[#1B1F26] to-[#151920] px-3.5 py-3 overflow-hidden">
      <div
        className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-44 h-28 rounded-full opacity-35 blur-xl"
        style={{ background: 'radial-gradient(circle, #FBBF24 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 220 92"
          className="w-48 h-[82px]"
          role="img"
          aria-label={t.illustrationAria}
        >
          <defs>
            <linearGradient id="evGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="evBox" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
          </defs>

          {/* Mini 4x2 perspective chessboard base */}
          <g transform="translate(22, 46)">
            <rect x="0" y="0" width="96" height="34" rx="5" fill="#1F242D" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.2" />
            <rect x="4" y="4" width="22" height="13" fill="#B45309" fillOpacity="0.55" />
            <rect x="26" y="4" width="22" height="13" fill="#2A303B" />
            <rect x="48" y="4" width="22" height="13" fill="#B45309" fillOpacity="0.55" />
            <rect x="70" y="4" width="22" height="13" fill="#2A303B" />
            <rect x="4" y="17" width="22" height="13" fill="#2A303B" />
            <rect x="26" y="17" width="22" height="13" fill="#B45309" fillOpacity="0.55" />
            <rect x="48" y="17" width="22" height="13" fill="#2A303B" />
            <rect x="70" y="17" width="22" height="13" fill="#B45309" fillOpacity="0.55" />
          </g>

          {/* Stylized Chess King */}
          <g transform="translate(48, 13)">
            <rect x="11" y="0" width="4" height="10" rx="1" fill="url(#evGold)" />
            <rect x="8" y="3" width="10" height="3.5" rx="1" fill="url(#evGold)" />
            <path
              d="M6 12 C6 9, 20 9, 20 12 L18 24 L21 38 L5 38 L8 24 Z"
              fill="url(#evGold)"
              stroke="#FEF3C7"
              strokeOpacity="0.5"
              strokeWidth="0.8"
            />
            <rect x="3" y="38" width="20" height="5" rx="2" fill="#F59E0B" />
          </g>

          {/* Stylized Chess Pawn */}
          <g transform="translate(82, 27)">
            <circle cx="9" cy="6" r="5" fill="#E5E7EB" />
            <path d="M5 12 L13 12 L15 26 L3 26 Z" fill="#CBD5E1" />
            <rect x="2" y="26" width="14" height="4" rx="1.5" fill="#94A3B8" />
          </g>

          {/* Open Gift Box with Gold Coins */}
          <g transform="translate(132, 16)">
            {/* Lid tilted open */}
            <path
              d="M6 14 L52 4 L55 12 L9 22 Z"
              fill="url(#evGold)"
              stroke="#FEF3C7"
              strokeOpacity="0.6"
              strokeWidth="0.8"
            />
            {/* Floating gold coins */}
            <circle cx="24" cy="18" r="7" fill="url(#evGold)" stroke="#FEF3C7" strokeWidth="1" />
            <text x="24" y="21" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#451A03">
              C
            </text>
            <circle cx="38" cy="14" r="7.5" fill="url(#evGold)" stroke="#FEF3C7" strokeWidth="1" />
            <text x="38" y="17" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#451A03">
              C
            </text>
            <circle cx="48" cy="22" r="6.5" fill="url(#evGold)" stroke="#FEF3C7" strokeWidth="1" />
            {/* Box body */}
            <rect x="10" y="25" width="46" height="36" rx="4" fill="url(#evBox)" stroke="#FBBF24" strokeOpacity="0.55" strokeWidth="1" />
            {/* Ribbon */}
            <rect x="29" y="25" width="8" height="36" fill="#FBBF24" />
            <rect x="10" y="39" width="46" height="6" fill="#FDE68A" fillOpacity="0.3" />
          </g>

          {/* Sparkles */}
          <circle cx="120" cy="18" r="2" fill="#FDE68A" />
          <circle cx="198" cy="22" r="1.8" fill="#FBBF24" />
          <circle cx="30" cy="24" r="1.6" fill="#FDE68A" />
        </svg>
      </div>

      <div className="relative text-center mt-1">
        <p className="text-xs font-bold text-amber-200">
          {t.illustrationSubtitle}
        </p>
        {vipActive && (
          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/40 text-[10px] font-bold text-amber-200">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            {t.vipBadge}
          </span>
        )}
      </div>
    </div>
  );
}

export function EventModal({
  vipActive,
  checkInStatus,
  isClaimingCheckIn = false,
  checkInError = null,
  lastClaimedReward = null,
  language = 'id',
  onClaimCheckIn,
  onClose,
}: EventModalProps) {
  const [activeTab, setActiveTab] = useState<EventTab>('daily_checkin');
  const t = getTranslations(language).checkIn;

  const getDayStatus = (dayNum: number): DayCardStatus => {
    if (checkInStatus.canClaimToday) {
      if (dayNum < checkInStatus.nextDayIndex) return 'claimed';
      if (dayNum === checkInStatus.nextDayIndex) return 'claimable_today';
      return 'locked';
    }
    if (dayNum <= checkInStatus.nextDayIndex) return 'claimed';
    return 'locked';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label={t.modalAria}
    >
      <div className="w-full max-w-[400px] max-h-[90dvh] rounded-2xl bg-[#1A1F25] border border-white/12 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4 text-amber-300" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-extrabold tracking-wide text-white truncate">
              {t.modalTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="w-8 h-8 rounded-lg bg-[#252B33] hover:bg-[#303843] text-[#CBD5E1] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 2 Sub-tabs: Daily Check-in & Events */}
        <div className="px-4 pt-2.5 pb-2 border-b border-white/8 grid grid-cols-2 gap-2 shrink-0 bg-[#161A20]">
          <button
            type="button"
            onClick={() => setActiveTab('daily_checkin')}
            className={`relative min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === 'daily_checkin'
                ? 'bg-amber-400 text-[#14171A] border-amber-300'
                : 'bg-[#1F252D] text-[#CBD5E1] border-white/10 hover:bg-[#272F3A]'
            }`}
          >
            <span>{t.tabs.dailyCheckIn}</span>
            {checkInStatus.canClaimToday && (
              <span
                className={`w-2 h-2 rounded-full ${
                  activeTab === 'daily_checkin' ? 'bg-red-600' : 'bg-amber-400'
                }`}
                aria-label={t.availableAria}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === 'events'
                ? 'bg-amber-400 text-[#14171A] border-amber-300'
                : 'bg-[#1F252D] text-[#CBD5E1] border-white/10 hover:bg-[#272F3A]'
            }`}
          >
            <span>{t.tabs.events}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1 min-h-0">
          {activeTab === 'daily_checkin' ? (
            <>
              <DailyCheckInIllustration vipActive={vipActive} language={language} />

              {checkInError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-xl bg-rose-500/12 border border-rose-400/35 text-[11px] text-rose-200 flex items-center gap-2"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
                  <span>{checkInError}</span>
                </div>
              )}

              {checkInStatus.wasResetForMissedDay && checkInStatus.canClaimToday && (
                <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 text-center">
                  {t.resetNotice}
                </div>
              )}

              {!checkInStatus.canClaimToday && (
                <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-[11px] text-emerald-200 text-center font-medium space-y-0.5">
                  {lastClaimedReward !== null && lastClaimedReward > 0 && (
                    <div className="font-bold text-amber-200">
                      {t.claimSuccessPrefix} +{lastClaimedReward} {t.coinsLabel}
                    </div>
                  )}
                  <div>{t.alreadyClaimedNotice}</div>
                </div>
              )}

              {/* 7-Day Sequential Grid */}
              <div className="grid grid-cols-2 gap-2">
                {DAILY_CHECKIN_BASE_REWARDS.map((base, idx) => {
                  const dayNum = idx + 1;
                  const reward = vipActive ? base * 2 : base;
                  const status = getDayStatus(dayNum);
                  const isDay7 = dayNum === 7;

                  return (
                    <div
                      key={dayNum}
                      className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-colors ${
                        isDay7 ? 'col-span-2' : ''
                      } ${
                        status === 'claimable_today'
                          ? 'bg-amber-400/15 border-amber-400 shadow-sm'
                          : status === 'claimed'
                          ? 'bg-emerald-500/10 border-emerald-500/35'
                          : 'bg-[#14181D] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-extrabold ${
                            status === 'claimable_today'
                              ? 'text-amber-200'
                              : status === 'claimed'
                              ? 'text-emerald-300'
                              : 'text-[#CBD5E1]'
                          }`}
                        >
                          {t.dayLabel} {dayNum}
                        </span>

                        {status === 'claimed' ? (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-300">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.claimedBadge}</span>
                          </span>
                        ) : status === 'locked' ? (
                          <span className="inline-flex items-center gap-1 text-[#7D8794]">
                            {isDay7 && (
                              <Gift
                                className="w-3.5 h-3.5 text-amber-300"
                                aria-hidden="true"
                              />
                            )}
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        ) : (
                          isDay7 && (
                            <Gift
                              className="w-4 h-4 text-amber-300"
                              aria-hidden="true"
                            />
                          )
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 font-clock text-sm font-extrabold text-amber-300">
                          <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>+{reward}</span>
                        </div>

                        {status === 'claimable_today' && (
                          <button
                            type="button"
                            disabled={isClaimingCheckIn}
                            onClick={onClaimCheckIn}
                            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait text-[#14171A] text-xs font-extrabold cursor-pointer transition-all"
                          >
                            {isClaimingCheckIn ? t.claimingButton : t.claimButton}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              {EVENTS_LIST.filter((item) => item.isActive).map((item) => {
                const isCheckInEvent = item.id === 'daily_checkin_streak';
                const isWniEvent = item.id === 'wni_bot_challenge';

                const resolvedDescription =
                  isCheckInEvent && vipActive
                    ? 'Reset 00:00 WIB · Hari 7 berhadiah 100 Koin'
                    : item.description;

                const resolvedBadge = isCheckInEvent
                  ? checkInStatus.canClaimToday
                    ? 'Tersedia'
                    : 'Selesai'
                  : item.badge;

                const badgeClasses = isCheckInEvent
                  ? checkInStatus.canClaimToday
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                  : resolvedBadge === 'Selesai'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                  : 'bg-amber-400/20 text-amber-200 border border-amber-400/40';

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-[#151920] p-3 ${
                      isCheckInEvent
                        ? 'border-amber-400/30 space-y-2'
                        : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`flex ${
                          isCheckInEvent ? 'items-center gap-2' : 'items-start gap-2.5'
                        } min-w-0`}
                      >
                        {renderEventIcon(item.iconType)}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-xs font-extrabold text-white">
                              {item.title}
                            </h3>
                            {isWniEvent && (
                              <Bot
                                className="w-3.5 h-3.5 text-amber-300 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p
                            className={`text-[11px] text-[#9AA4B2] ${
                              isCheckInEvent ? '' : 'mt-0.5 leading-relaxed'
                            }`}
                          >
                            {resolvedDescription}
                          </p>
                        </div>
                      </div>

                      {resolvedBadge && (
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${badgeClasses}`}
                        >
                          {resolvedBadge}
                        </span>
                      )}
                    </div>

                    {isCheckInEvent && checkInStatus.canClaimToday && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('daily_checkin')}
                        className="w-full min-h-[36px] rounded-lg bg-amber-400 hover:bg-amber-300 text-[#14171A] text-xs font-extrabold cursor-pointer transition-colors"
                      >
                        {t.openDailyCheckInButton}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-white/8 text-center text-[10px] text-[#7D8794] shrink-0 bg-[#161A20]">
          {t.copyright}
        </div>
      </div>
    </div>
  );
}
