import {
  Bot,
  Coins,
  Gift,
  Globe,
  Package,
  PlayCircle,
  ShoppingBag,
  Smartphone,
  Star,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { ChessPiece } from '../../components/board/ChessPiece';
import type { ProfileProgressionState } from '../profileProgression';
import {
  getEffectiveActiveTitle,
  resolvePlayerNameDisplay,
} from '../profileProgression';
import { StyledPlayerName } from '../profileProgression/StyledPlayerName';
import type { PieceSkinPalette, ThemeSkinPalette } from '../shopInventory';
import { SAFETY_NET_REWARD_COINS, SAFETY_NET_THRESHOLD } from './index';

interface HomeScreenProps {
  balance: number;
  rating: number;
  profile: ProfileProgressionState;
  equippedPiece: PieceSkinPalette;
  equippedTheme: ThemeSkinPalette;
  nowMs: number;
  canClaimCheckInToday: boolean;
  onPlayOnline: () => void;
  onPlayFriends: () => void;
  onPlayVsAi: () => void;
  onPlayLocal1v1: () => void;
  onOpenShop: () => void;
  onOpenInventory: () => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onOpenEvent: () => void;
  onWatchSafetyNetAd: () => void;
}

export function HomeScreen({
  balance,
  rating,
  profile,
  equippedPiece,
  equippedTheme,
  nowMs,
  canClaimCheckInToday,
  onPlayOnline,
  onPlayFriends,
  onPlayVsAi,
  onPlayLocal1v1,
  onOpenShop,
  onOpenInventory,
  onOpenProfile,
  onOpenLeaderboard,
  onOpenEvent,
  onWatchSafetyNetAd,
}: HomeScreenProps) {
  const nameDisplay = resolvePlayerNameDisplay({ rating, profile, nowMs });
  const activeTitle = getEffectiveActiveTitle(rating, profile);
  const showSafetyNet = balance < SAFETY_NET_THRESHOLD;

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center transition-colors"
      style={{ backgroundColor: equippedTheme.arenaBgHex }}
    >
      <main className="w-full max-w-[480px] h-[100dvh] max-h-[900px] px-3.5 py-2.5 sm:px-4 sm:py-3.5 flex flex-col justify-between gap-2 overflow-hidden">
        {/* Top Header: Avatar, Styled Name, Title, Saldo, Rating + Shop/Inventory/Profil/Rank/Event */}
        <header className="space-y-2 shrink-0">
          <div
            className={`px-3 py-2.5 rounded-2xl border ${equippedTheme.accentBorderClass} flex items-center justify-between gap-2.5 shadow-sm`}
            style={{ backgroundColor: equippedTheme.panelBgHex }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#252B33] border border-white/15 flex items-center justify-center shrink-0">
                <ChessPiece
                  type="k"
                  color="w"
                  skin={equippedPiece}
                  className="w-7 h-7 sm:w-8 sm:h-8"
                />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-tight">
                  <StyledPlayerName name={profile.playerName} display={nameDisplay} />
                </div>
                <div className="text-[11px] font-medium text-[#A6B0BD] mt-0.5 truncate">
                  {activeTitle}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0 font-clock pl-2 border-l border-white/8">
              <div className="text-sm font-bold text-amber-300 flex items-center justify-end gap-1 leading-tight">
                <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{balance.toLocaleString('id-ID')}</span>
              </div>
              <div className="text-xs font-semibold text-[#E5E7EB] flex items-center justify-end gap-1 mt-0.5 leading-tight">
                <Star className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{rating}</span>
              </div>
            </div>
          </div>

          {/* Shop · Inventory · Profil · Rank · Event Navigation */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenShop}
              className="flex-1 min-w-0 min-h-[38px] px-1 rounded-xl border border-white/10 bg-[#1C2229] hover:bg-[#252D36] active:scale-[0.99] text-[10.5px] sm:text-xs font-bold text-white flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span className="truncate">Shop</span>
            </button>

            <button
              type="button"
              onClick={onOpenInventory}
              className="flex-[1.2] min-w-0 min-h-[38px] px-1 rounded-xl border border-white/10 bg-[#1C2229] hover:bg-[#252D36] active:scale-[0.99] text-[10.5px] sm:text-xs font-bold text-white flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <Package className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
              <span className="truncate">Inventory</span>
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              className="flex-1 min-w-0 min-h-[38px] px-1 rounded-xl border border-white/10 bg-[#1C2229] hover:bg-[#252D36] active:scale-[0.99] text-[10.5px] sm:text-xs font-bold text-white flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
              <span className="truncate">Profil</span>
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              aria-label="Leaderboard Global"
              className="flex-none shrink-0 min-h-[38px] px-2 rounded-xl border border-white/10 bg-[#1C2229] hover:bg-[#252D36] active:scale-[0.99] text-[10.5px] sm:text-xs font-bold text-white flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Rank</span>
            </button>

            <button
              type="button"
              onClick={onOpenEvent}
              aria-label={
                canClaimCheckInToday
                  ? 'Event (Hadiah Daily Check-in tersedia)'
                  : 'Event'
              }
              className="relative flex-none shrink-0 min-h-[38px] px-2 rounded-xl border border-white/10 bg-[#1C2229] hover:bg-[#252D36] active:scale-[0.99] text-[10.5px] sm:text-xs font-bold text-white flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Event</span>
              {canClaimCheckInToday && (
                <span
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[#1C2229]"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </header>

        {/* Center Focal Zone: Brand + Primary Play Modes */}
        <section className="flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3">
          <div className="text-center">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-[#1E242B] border border-amber-400/35 flex items-center justify-center mx-auto mb-1 shadow-lg">
              <ChessPiece
                type="n"
                color="w"
                skin={equippedPiece}
                className="w-7 h-7 sm:w-9 sm:h-9"
              />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-tight">
              Ini catur
            </h1>
            <p className="text-[11px] sm:text-xs text-[#9AA4B2] mt-0.5">
              Catur 1v1 Portrait · Online · Friends · AI WNI
            </p>
          </div>

          <div className="w-full space-y-2">
            <button
              type="button"
              onClick={onPlayOnline}
              className="w-full min-h-[54px] sm:min-h-[58px] px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A] flex items-center gap-3 shadow-lg transition-all cursor-pointer text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-[#14171A]/12 flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold leading-tight">
                  Play Online
                </div>
                <div className="text-[11px] font-semibold text-[#14171A]/75 leading-tight mt-0.5 truncate">
                  Cari Lawan • Casual &amp; Ranked
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onPlayFriends}
              className="w-full min-h-[50px] sm:min-h-[54px] px-4 py-2 rounded-2xl bg-[#1F262E] hover:bg-[#28313B] active:scale-[0.99] border border-white/12 text-white flex items-center gap-3 transition-all cursor-pointer text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-400/25 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight">Play vs Friend</div>
                <div className="text-[11px] text-[#9AA4B2] leading-tight mt-0.5 truncate">
                  Room Code • Main Bareng Teman
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onPlayVsAi}
              className="w-full min-h-[50px] sm:min-h-[54px] px-4 py-2 rounded-2xl bg-[#1F262E] hover:bg-[#28313B] active:scale-[0.99] border border-white/12 text-white flex items-center gap-3 transition-all cursor-pointer text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-400/12 border border-amber-400/25 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-amber-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight">Play vs AI</div>
                <div className="text-[11px] text-[#9AA4B2] leading-tight mt-0.5 truncate">
                  Offline • Tier 1–3 &amp; Bos WNI
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onPlayLocal1v1}
              className="w-full min-h-[50px] sm:min-h-[54px] px-4 py-2 rounded-2xl bg-[#1F262E] hover:bg-[#28313B] active:scale-[0.99] border border-white/12 text-white flex items-center gap-3 transition-all cursor-pointer text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-500/12 border border-sky-400/25 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-sky-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight">
                  Play PvP (1 Perangkat)
                </div>
                <div className="text-[11px] text-[#9AA4B2] leading-tight mt-0.5 truncate">
                  Offline Pass &amp; Play
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Bottom Home Utilities: Safety Net (only when < 10) */}
        {showSafetyNet && (
          <footer className="shrink-0">
            <button
              type="button"
              onClick={onWatchSafetyNetAd}
              className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-[#0F1714] text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
            >
              <PlayCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>NONTON IKLAN +{SAFETY_NET_REWARD_COINS} KOIN</span>
            </button>
          </footer>
        )}
      </main>
    </div>
  );
}
