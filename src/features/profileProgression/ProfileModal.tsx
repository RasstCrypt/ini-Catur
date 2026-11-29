import { useEffect, useRef, useState } from 'react';
import { Award, Check, Copy, Crown, Flame, Lock, Pencil, Shield, User, X } from 'lucide-react';
import {
  TITLE_CATALOG,
  USERNAME_MAX_LENGTH,
  getEffectiveActiveTitle,
  hasActiveLegendAccess,
  isTitleUnlocked,
  isVipActive,
  normalizeAndValidateUsername,
  resolvePlayerNameDisplay,
} from './index';
import { StyledPlayerName } from './StyledPlayerName';
import type { NameColorChoice, ProfileProgressionState, TitleId } from './types';

interface ProfileModalProps {
  profile: ProfileProgressionState;
  rating: number;
  nowMs: number;
  onUpdateUsername: (nextUsername: string) => void;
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
  onUpdateUsername,
  onSelectTitle,
  onToggleLegendRgb,
  onSelectPreferredNameColor,
  onToggleDisableOpponentRgb,
  onClose,
}: ProfileModalProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile.playerName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isIdCopied, setIsIdCopied] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isEditingName) return;
    const input = nameInputRef.current;
    if (input) {
      input.focus();
      input.select();
    }
  }, [isEditingName]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleStartEditName = () => {
    setDraftName(profile.playerName);
    setNameError(null);
    setIsEditingName(true);
  };

  const handleCancelEditName = () => {
    setDraftName(profile.playerName);
    setNameError(null);
    setIsEditingName(false);
  };

  const handleSaveName = () => {
    const check = normalizeAndValidateUsername(draftName);
    if (!check.ok) {
      setNameError(check.error);
      nameInputRef.current?.focus();
      return;
    }
    onUpdateUsername(check.username);
    setNameError(null);
    setIsEditingName(false);
  };

  const handleCopyPlayerId = () => {
    const idText = profile.playerId;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(idText).catch(() => {});
    } else if (typeof document !== 'undefined') {
      try {
        const el = document.createElement('textarea');
        el.value = idText;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        // Ignore clipboard fallback errors
      }
    }

    setIsIdCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setIsIdCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  };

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
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-11 h-11 rounded-xl bg-[#252B33] border border-white/12 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              {isEditingName ? (
                <div>
                  <div className="flex items-center gap-1">
                    <input
                      ref={nameInputRef}
                      type="text"
                      value={draftName}
                      maxLength={USERNAME_MAX_LENGTH}
                      autoFocus
                      aria-label="Edit username"
                      placeholder="Username (3-16 karakter)"
                      onChange={(e) => {
                        setDraftName(e.target.value);
                        if (nameError) setNameError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveName();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          handleCancelEditName();
                        }
                      }}
                      className="min-w-0 flex-1 h-7 px-2 rounded-lg bg-[#13171C] border border-amber-400/60 focus:border-amber-300 focus:outline-none text-xs font-semibold text-white"
                    />
                    <button
                      type="button"
                      onClick={handleSaveName}
                      aria-label="Simpan username"
                      title="Simpan"
                      className="w-7 h-7 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEditName}
                      aria-label="Batal ubah username"
                      title="Batal"
                      className="w-7 h-7 rounded-lg bg-[#252B33] hover:bg-[#303843] border border-white/10 text-[#CBD5E1] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {nameError && (
                    <p className="text-[10.5px] text-red-400 mt-1 leading-tight">
                      {nameError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="text-base leading-tight min-w-0">
                    <StyledPlayerName name={profile.playerName} display={nameDisplay} />
                  </div>
                  <button
                    type="button"
                    onClick={handleStartEditName}
                    aria-label="Ubah username"
                    title="Ubah username"
                    className="w-6 h-6 rounded-md bg-[#252B33] hover:bg-[#303843] border border-white/10 text-[#9AA4B2] hover:text-amber-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              )}

              <p className="text-xs text-[#9AA4B2] mt-0.5 font-clock">
                {effectiveTitle} · Rating {rating}
              </p>

              {/* Permanent Player ID + Salin / Disalin */}
              <div className="flex items-center gap-1.5 mt-1 min-w-0">
                <span className="text-[11px] font-clock text-[#A6B0BD] truncate">
                  ID: {profile.playerId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyPlayerId}
                  aria-label="Salin ID pemain"
                  className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                    isIdCopied
                      ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                      : 'bg-[#252B33] hover:bg-[#303843] border-white/10 text-[#CBD5E1]'
                  }`}
                >
                  {isIdCopied ? (
                    <>
                      <Check className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[#7D8794] mt-0.5">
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
