import { X } from 'lucide-react';
import type { Color } from '../../engine/rules';
import {
  CHAT_MAX_PER_MATCH,
  QUICK_CHAT_EMOTES,
  QUICK_CHAT_PHRASES,
} from './constants';

interface QuickChatPanelProps {
  senderSide: Color;
  sentCount: number;
  cooldownRemainingSec: number;
  onSend: (text: string) => void;
  onClose: () => void;
}

export function QuickChatPanel({
  senderSide,
  sentCount,
  cooldownRemainingSec,
  onSend,
  onClose,
}: QuickChatPanelProps) {
  const remainingQuota = Math.max(0, CHAT_MAX_PER_MATCH - sentCount);
  const isLimitReached = remainingQuota === 0;
  const isCoolingDown = cooldownRemainingSec > 0;
  const isDisabled = isLimitReached || isCoolingDown;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center pointer-events-none"
      role="dialog"
      aria-label="Quick Chat Preset"
    >
      <div className="w-full max-w-[480px] pointer-events-auto rounded-t-2xl bg-[#1D2228] border-t border-x border-white/12 p-3.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-white">
              Quick Chat · {senderSide === 'w' ? 'Putih' : 'Hitam'}
            </h3>
            <p className="text-[11px] text-[#9AA4B2] mt-0.5 font-clock">
              {isLimitReached
                ? 'Batas 10/10 chat per pertandingan tercapai'
                : isCoolingDown
                ? `Cooldown spam: tunggu ${cooldownRemainingSec} detik · Sisa ${remainingQuota}/10`
                : `Sisa chat: ${remainingQuota}/10`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel chat"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#2A313A] hover:bg-[#353E49] text-[#D0D7E0] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 4 Quick Emotes */}
        <div className="grid grid-cols-4 gap-2 mb-2.5">
          {QUICK_CHAT_EMOTES.map((emote) => (
            <button
              key={emote}
              type="button"
              disabled={isDisabled}
              onClick={() => onSend(emote)}
              className={`min-h-[44px] rounded-xl text-xl flex items-center justify-center border transition-all ${
                isDisabled
                  ? 'bg-[#171B20] border-white/5 opacity-45 cursor-not-allowed'
                  : 'bg-[#262D35] hover:bg-[#313A45] active:scale-95 border-white/10 cursor-pointer'
              }`}
              aria-label={`Kirim emot ${emote}`}
            >
              {emote}
            </button>
          ))}
        </div>

        {/* 6 Preset Phrases */}
        <div className="grid grid-cols-2 gap-2">
          {QUICK_CHAT_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              disabled={isDisabled}
              onClick={() => onSend(phrase)}
              className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-medium text-left border transition-all truncate ${
                isDisabled
                  ? 'bg-[#171B20] border-white/5 text-[#7A8490] opacity-45 cursor-not-allowed'
                  : 'bg-[#262D35] hover:bg-[#313A45] active:scale-[0.98] border-white/10 text-[#F1F3F5] cursor-pointer'
              }`}
            >
              {phrase}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
