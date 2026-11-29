import { Bot, X } from 'lucide-react';
import { useState } from 'react';
import { BOT_PROFILES } from '../../engine/ai';
import type { BotLevel } from '../../engine/ai';
import { TIME_CONTROLS } from '../../engine/rules';
import type { Color, TimeControlId } from '../../engine/rules';

interface VsAiSetupModalProps {
  currentBotLevel: BotLevel;
  currentHumanColor: Color;
  currentTimeMode: TimeControlId;
  easyAutoPromoteQueen: boolean;
  wniChatEnabled: boolean;
  onToggleWniChat: (nextValue: boolean) => void;
  onStartMatch: (config: {
    mode: 'vs_ai';
    botLevel: BotLevel;
    humanColor: Color;
    timeMode: TimeControlId;
    easyAutoPromoteQueen: boolean;
    wniChatEnabled: boolean;
  }) => void;
  onClose: () => void;
}

const BOT_ORDER: BotLevel[] = ['easy', 'medium', 'hard', 'wni'];
const TIME_ORDER: TimeControlId[] = ['10+2', '5+2', '3+2', 'unlimited'];

export function VsAiSetupModal({
  currentBotLevel,
  currentHumanColor,
  currentTimeMode,
  easyAutoPromoteQueen,
  wniChatEnabled,
  onToggleWniChat,
  onStartMatch,
  onClose,
}: VsAiSetupModalProps) {
  const [botLevel, setBotLevel] = useState<BotLevel>(currentBotLevel);
  const [humanColor, setHumanColor] = useState<Color>(currentHumanColor);
  const [timeMode, setTimeMode] = useState<TimeControlId>(currentTimeMode);
  const [autoPromoEasy, setAutoPromoEasy] = useState(easyAutoPromoteQueen);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Play vs AI"
    >
      <div className="w-full max-w-[380px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3.5 max-h-[90dvh] overflow-y-auto">
        {/* Ringkas: Judul + Tombol [ X ] */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span>Play vs AI</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan Play vs AI"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2F3742] text-[#D0D7E0] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Pilihan Level Bot (Gratis) */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#D0D7E0]">Pilih Level Bot (Gratis)</p>
          <div className="grid grid-cols-1 gap-1.5">
            {BOT_ORDER.map((lvl) => {
              const profile = BOT_PROFILES[lvl];
              const selected = botLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setBotLevel(lvl)}
                  className={`w-full text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-amber-400/15 border-amber-400 text-white'
                      : 'bg-[#13171C] hover:bg-[#1E242C] border-white/8 text-[#CBD5E1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">
                      {profile.name} (&ldquo;{profile.nickname}&rdquo;) {profile.emoji}
                    </span>
                    <span className="text-[11px] font-clock text-amber-300 whitespace-nowrap">
                      {profile.eloFeel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9AA4B2] mt-0.5 leading-snug">
                    {profile.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bermain Sebagai */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#D0D7E0]">Bermain Sebagai</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setHumanColor('w')}
              className={`min-h-[38px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                humanColor === 'w'
                  ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                  : 'bg-[#13171C] border-white/8 text-[#CBD5E1] hover:bg-[#1E242C]'
              }`}
            >
              Putih (Jalan Duluan)
            </button>
            <button
              type="button"
              onClick={() => setHumanColor('b')}
              className={`min-h-[38px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                humanColor === 'b'
                  ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                  : 'bg-[#13171C] border-white/8 text-[#CBD5E1] hover:bg-[#1E242C]'
              }`}
            >
              Hitam (Bot Duluan)
            </button>
          </div>
        </div>

        {/* Opsi Auto-Promosi khusus level Mudah */}
        {botLevel === 'easy' && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#13171C] border border-white/8">
            <div>
              <div className="text-xs font-semibold text-white">
                Auto-Promosi ke Menteri
              </div>
              <div className="text-[11px] text-[#9AA4B2]">
                Opsi khusus level Mudah
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoPromoEasy}
              onClick={() => setAutoPromoEasy((v) => !v)}
              className={`min-w-[54px] min-h-[32px] px-2.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                autoPromoEasy
                  ? 'bg-emerald-500 text-[#0F1714]'
                  : 'bg-[#262D35] text-[#9AA4B2]'
              }`}
            >
              {autoPromoEasy ? 'ON' : 'OFF'}
            </button>
          </div>
        )}

        {/* Chat WNI (langsung tersedia & tersinkron) */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#13171C] border border-white/8">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white">Chat WNI</div>
            <div className="text-[11px] text-[#9AA4B2] leading-snug">
              Bubble otomatis tiap 15–20d &amp; penutup 2d (Bot WNI)
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={wniChatEnabled}
            onClick={() => onToggleWniChat(!wniChatEnabled)}
            className={`min-w-[54px] min-h-[32px] px-2.5 rounded-lg text-xs font-bold cursor-pointer transition-colors shrink-0 ${
              wniChatEnabled
                ? 'bg-emerald-500 text-[#0F1714]'
                : 'bg-[#262D35] text-[#9AA4B2]'
            }`}
          >
            {wniChatEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Mode Waktu: Tanpa Batas diberi ruang ekstra agar tidak terpotong */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#D0D7E0]">Mode Waktu</p>
          <div className="grid grid-cols-[1fr_1fr_1fr_1.65fr] gap-1.5">
            {TIME_ORDER.map((id) => {
              const cfg = TIME_CONTROLS[id];
              const active = timeMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTimeMode(id)}
                  className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center ${
                    active
                      ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                      : 'bg-[#13171C] border-white/8 text-[#CBD5E1] hover:bg-[#1E242C]'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onStartMatch({
              mode: 'vs_ai',
              botLevel,
              humanColor,
              timeMode,
              easyAutoPromoteQueen: autoPromoEasy,
              wniChatEnabled,
            })
          }
          className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#14171A] text-sm font-bold cursor-pointer transition-all"
        >
          Mulai Vs AI
        </button>
      </div>
    </div>
  );
}
