import { Bot, Home, RotateCcw, Swords, Trophy, Users } from 'lucide-react';
import type { GameMode } from '../../engine/ai';
import { TIME_CONTROLS } from '../../engine/rules';
import type { TimeControlId } from '../../engine/rules';

interface TimeControlBarProps {
  gameMode: GameMode;
  selectedMode: TimeControlId;
  timeLocked: boolean;
  restartDisabled?: boolean;
  onSelectTimeMode: (mode: TimeControlId) => void;
  onRestart: () => void;
  onBackToMenu: () => void;
}

const MODE_ORDER: TimeControlId[] = ['10+2', '5+2', '3+2', 'unlimited'];

export function TimeControlBar({
  gameMode,
  selectedMode,
  timeLocked,
  restartDisabled = false,
  onSelectTimeMode,
  onRestart,
  onBackToMenu,
}: TimeControlBarProps) {
  const showTimeSwitcher = gameMode === 'friends';

  return (
    <header className="w-full flex items-center justify-between gap-1.5 px-3 pt-2 pb-1.5">
      {/* Static Non-Interactive Mode Badge */}
      <div
        aria-label={
          gameMode === 'vs_ai'
            ? 'Mode Vs AI'
            : gameMode === 'friends'
            ? 'Mode Friends'
            : gameMode === 'casual'
            ? 'Mode Casual'
            : gameMode === 'ranked'
            ? 'Mode Ranked'
            : 'Mode Lokal 1v1'
        }
        className={`min-h-[32px] px-2.5 py-1 flex items-center gap-1.5 rounded-xl bg-[#1A1E24] border border-white/10 text-[11px] font-semibold whitespace-nowrap shrink-0 select-none ${
          gameMode === 'casual' ? 'text-emerald-300' : 'text-amber-300'
        }`}
      >
        {gameMode === 'vs_ai' ? (
          <>
            <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Vs AI</span>
          </>
        ) : gameMode === 'friends' ? (
          <>
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Friends</span>
          </>
        ) : gameMode === 'casual' ? (
          <>
            <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Casual</span>
          </>
        ) : gameMode === 'ranked' ? (
          <>
            <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Ranked</span>
          </>
        ) : (
          <>
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>1v1</span>
          </>
        )}
      </div>

      {/* Time Switcher (hidden on Vs AI, Ranked, and Lokal 1v1) */}
      {showTimeSwitcher && (
        <div
          className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[#1A1E24] border border-white/8 overflow-x-auto"
          role="tablist"
          aria-label="Pilih mode waktu"
        >
          {MODE_ORDER.map((modeId) => {
            const cfg = TIME_CONTROLS[modeId];
            const isActive = selectedMode === modeId;
            return (
              <button
                key={modeId}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={timeLocked}
                onClick={() => onSelectTimeMode(modeId)}
                className={`min-h-[28px] px-1.5 py-1 rounded-lg text-[10.5px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-amber-400 text-[#14171A]'
                    : timeLocked
                    ? 'text-[#555F6D] cursor-not-allowed'
                    : 'text-[#A6B0BD] hover:text-white hover:bg-white/6 cursor-pointer'
                }`}
              >
                {modeId === 'unlimited' ? '∞' : cfg.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Restart + Home Icon */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          disabled={restartDisabled}
          onClick={onRestart}
          aria-label="Mulai ulang permainan"
          className={`min-h-[32px] min-w-[32px] flex items-center justify-center rounded-xl bg-[#1A1E24] border border-white/10 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            restartDisabled
              ? 'text-[#555F6D] cursor-not-allowed opacity-60'
              : 'hover:bg-[#242A32] text-[#D0D7E0] cursor-pointer'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onBackToMenu}
          aria-label="Kembali ke menu utama"
          title="Menu Utama"
          className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-xl bg-[#1A1E24] hover:bg-[#242A32] border border-white/10 text-[#D0D7E0] hover:text-amber-300 shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
