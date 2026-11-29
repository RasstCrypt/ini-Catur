import { Award, Check, Crown, Flame, Lock, Shield, User, X } from 'lucide-react';
import {
  TITLE_CATALOG,
  getEffectiveActiveTitle,
  hasActiveLegendAccess,
  isTitleUnlocked,
  isVipActive,
  resolvePlayerNameDisplay,
} from './index';
import { StyledPlayerName } from './StyledPlayerName';
import type { NameColorChoice, ProfileProgressionState, TitleId } from './types';

interface ProfileModalProps {
  profile: ProfileProgressionState;
  rating: number;
  nowMs: number;
  onSelectTitle: (titleId: TitleId) => void;
  onToggleLegendRgb: () => void;
  onSelectPreferredNameColor: (choice: NameColorChoice) => void;
  onToggleDisableOpponentRgb: () => void;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  rating,
  nowMs,
  onSelectTitle,
  onToggleLegendRgb,
  onSelectPreferredNameColor,
  onToggleDisableOpponentRgb,
  onClose,
}: ProfileModalProps) {
  const vipActive = isVipActive(profile.membership, nowMs);
  const supporterOwned = profile.membership.supporterOwned;
  const legendActive = hasActiveLegendAccess(rating, profile);
  const effectiveTitle = getEffectiveActiveTitle(rating, profile);
  const nameDisplay = resolvePlayerNameDisplay({ rating, profile, nowMs });

  const totalMatches =
    profile.stats.wins + profile.stats.losses + profile.stats.draws;

  const vipDaysLeft =
    vipActive && profile.membership.vipExpiresAtMs
      ? Math.max(1, Math.ceil((profile.membership.vipExpiresAtMs - nowMs) / 86_400_000))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Profil Pemain"
    >
      <div className="w-full max-w-[400px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3.5 max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#252B33] border border-white/12 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-base leading-tight">
                <StyledPlayerName name={profile.playerName} display={nameDisplay} />
              </div>
              <p className="text-xs text-[#9AA4B2] mt-0.5 font-clock">
                {effectiveTitle} · Rating {rating}
              </p>
              <p className="text-[11px] text-[#7D8794]">
                {vipActive ? `VIP Aktif (${vipDaysLeft} hari)` : 'VIP Tidak Aktif'}
                {' · '}
                {supporterOwned ? 'Supporter Permanen' : 'Non-Supporter'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2F3742] text-[#D0D7E0] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Statistik W/L/D & Streaks */}
        <div className="grid grid-cols-3 gap-1.5 font-clock">
          <div className="p-2 rounded-xl bg-[#13171C] border border-white/8 text-center">
            <div className="text-sm font-bold text-emerald-300">{profile.stats.wins}</div>
            <div className="text-[10px] text-[#9AA4B2]">Menang</div>
          </div>
          <div className="p-2 rounded-xl bg-[#13171C] border border-white/8 text-center">
            <div className="text-sm font-bold text-red-300">{profile.stats.losses}</div>
            <div className="text-[10px] text-[#9AA4B2]">Kalah</div>
          </div>
          <div className="p-2 rounded-xl bg-[#13171C] border border-white/8 text-center">
            <div className="text-sm font-bold text-amber-300">{profile.stats.draws}</div>
            <div className="text-[10px] text-[#9AA4B2]">Remis</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 font-clock">
          <div className="px-3 py-2 rounded-xl bg-[#13171C] border border-white/8 flex items-center justify-between text-xs">
            <span className="text-[#9AA4B2] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Streak Umum</span>
            </span>
            <span className="font-bold text-white">{profile.stats.generalWinStreak}x</span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#13171C] border border-white/8 flex items-center justify-between text-xs">
            <span className="text-[#9AA4B2] flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Streak Ranked</span>
            </span>
            <span className="font-bold text-amber-300">
              {profile.stats.rankedWinStreak}/50
            </span>
          </div>
        </div>

        <div className="text-[11px] text-[#8D96A3] font-clock flex justify-between px-0.5">
          <span>Total Main: {totalMatches}</span>
          <span>Rekor Streak Ranked: {profile.stats.bestRankedWinStreak}x</span>
        </div>

        {/* Status LEGEND */}
        <div className="p-3 rounded-xl bg-[#13171C] border border-white/10 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Status LEGEND</span>
            </span>
            <span
              className={`font-clock text-[11px] font-bold ${
                profile.legendPermanent
                  ? 'text-emerald-300'
                  : legendActive
                  ? 'text-amber-300'
                  : 'text-[#8D96A3]'
              }`}
            >
              {profile.legendPermanent
                ? 'PERMANEN (50x Ranked)'
                : legendActive
                ? 'AKTIF SEMENTARA (2700+)'
                : 'BELUM TERBUKA'}
            </span>
          </div>
          <p className="text-[11px] text-[#9AA4B2] leading-snug">
            {profile.legendPermanent
              ? 'LEGEND terbuka permanen lewat Win Streak 50x Ranked dan tidak hilang walau rating turun.'
              : 'Capai Rating 2700+ untuk LEGEND sementara (nonaktif otomatis jika rating < 2700), atau raih Win Streak 50x Ranked untuk LEGEND permanen.'}
          </p>
        </div>

        {/* Pengaturan Tampilan Nama & RGB */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#D0D7E0] flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            <span>Pengaturan Tampilan</span>
          </p>

          {/* Toggle Pakai Efek LEGEND RGB */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#13171C] border border-white/8">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">Pakai Efek LEGEND RGB</div>
              <div className="text-[11px] text-[#8D96A3]">
                {legendActive
                  ? 'Prioritas tertinggi jika aktif'
                  : 'Butuh status LEGEND aktif'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.displaySettings.useLegendRgb}
              disabled={!legendActive}
              onClick={onToggleLegendRgb}
              className={`min-w-[54px] min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-colors ${
                !legendActive
                  ? 'bg-[#222830] text-[#5B6573] cursor-not-allowed'
                  : profile.displaySettings.useLegendRgb
                  ? 'bg-emerald-500 text-[#0F1714] cursor-pointer'
                  : 'bg-[#262D35] text-[#9AA4B2] cursor-pointer'
              }`}
            >
              {profile.displaySettings.useLegendRgb ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Pilihan Emas (VIP) vs Ungu (Supporter) saat punya keduanya */}
          {vipActive && supporterOwned && (
            <div className="p-2.5 rounded-xl bg-[#13171C] border border-white/8 space-y-1.5">
              <div className="text-xs font-semibold text-white">
                Warna Nama (VIP &amp; Supporter Aktif)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectPreferredNameColor('vip_gold')}
                  className={`min-h-[36px] rounded-lg text-xs font-bold border cursor-pointer ${
                    profile.displaySettings.preferredNameColor === 'vip_gold'
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-[#1A1F25] border-white/8 text-[#9AA4B2]'
                  }`}
                >
                  Emas VIP 💎
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPreferredNameColor('supporter_purple')}
                  className={`min-h-[36px] rounded-lg text-xs font-bold border cursor-pointer ${
                    profile.displaySettings.preferredNameColor === 'supporter_purple'
                      ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                      : 'bg-[#1A1F25] border-white/8 text-[#9AA4B2]'
                  }`}
                >
                  Ungu Supporter 💜
                </button>
              </div>
            </div>
          )}

          {/* Toggle Matikan RGB Lawan */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#13171C] border border-white/8">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">Matikan RGB Lawan</div>
              <div className="text-[11px] text-[#8D96A3]">
                Tampilkan nama lawan secara polos di pertandingan
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.displaySettings.disableOpponentRgb}
              onClick={onToggleDisableOpponentRgb}
              className={`min-w-[54px] min-h-[32px] px-2.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                profile.displaySettings.disableOpponentRgb
                  ? 'bg-amber-400 text-[#14171A]'
                  : 'bg-[#262D35] text-[#9AA4B2]'
              }`}
            >
              {profile.displaySettings.disableOpponentRgb ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Daftar Title */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#D0D7E0] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            <span>Pilih Title Aktif</span>
          </p>
          <div className="space-y-1.5">
            {TITLE_CATALOG.map((item) => {
              const unlocked = isTitleUnlocked(item.id, rating, profile);
              const isSelected = effectiveTitle === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectTitle(item.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 text-white cursor-pointer'
                      : unlocked
                      ? 'bg-[#13171C] hover:bg-[#1E242C] border-white/8 text-[#D0D7E0] cursor-pointer'
                      : 'bg-[#13171C]/70 border-white/5 text-[#6D7785] cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{item.label}</div>
                    <div className="text-[10.5px] text-[#8D96A3] leading-snug">
                      {item.requirementText}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {isSelected ? (
                      <Check className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    ) : !unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-[#5B6573]" aria-hidden="true" />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
