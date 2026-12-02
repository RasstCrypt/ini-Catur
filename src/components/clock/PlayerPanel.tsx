import { memo, useCallback, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { Clock, Infinity as InfinityIcon, Pause, Volume2, VolumeX, WifiOff } from 'lucide-react';
import { PIECE_VALUES } from '../../engine/rules';
import type { Color, PieceType } from '../../engine/rules';
import type { PieceSkinPalette } from '../../features/shopInventory';
import { AiChatBubble } from '../aiChatBubble/AiChatBubble';
import { ChessPiece } from '../board/ChessPiece';

interface PlayerPanelProps {
  color: Color;
  customLabel?: string;
  customLabelNode?: ReactNode;
  pieceSkin?: PieceSkinPalette;
  isActiveTurn: boolean;
  isClockPaused: boolean;
  isThinking?: boolean;
  isUnlimited: boolean;
  timeMs?: number | null;
  subscribeTime?: (color: Color, listener: () => void) => () => void;
  getTimeMs?: (color: Color) => number | null;
  capturedPieces: PieceType[];
  opponentCapturedPieces: PieceType[];
  inCheck: boolean;
  isConnected?: boolean;
  disconnectRemainingMs?: number;
  bothDisconnected?: boolean;
  chatBubbleText?: string | null;
  aiChatBubbleText?: string | null;
  showMuteButton?: boolean;
  isMuted?: boolean;
  panelPosition?: 'top' | 'bottom';
  onToggleMute?: () => void;
}

function formatClock(ms: number): string {
  const safeMs = Math.max(0, ms);
  if (safeMs < 10_000 && safeMs > 0) {
    const totalTenths = Math.ceil(safeMs / 100);
    const secs = Math.floor(totalTenths / 10);
    const tenths = totalTenths % 10;
    return `0:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  const totalSeconds = Math.ceil(safeMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function calcMaterialScore(pieces: PieceType[]): number {
  return pieces.reduce((sum, type) => sum + PIECE_VALUES[type], 0);
}

interface PlayerClockBadgeProps {
  color: Color;
  sideLabel: string;
  isActiveTurn: boolean;
  isClockPaused: boolean;
  isUnlimited: boolean;
  timeMs?: number | null;
  subscribeTime?: (color: Color, listener: () => void) => () => void;
  getTimeMs?: (color: Color) => number | null;
}

const PlayerClockBadge = memo(function PlayerClockBadge({
  color,
  sideLabel,
  isActiveTurn,
  isClockPaused,
  isUnlimited,
  timeMs = null,
  subscribeTime,
  getTimeMs,
}: PlayerClockBadgeProps) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!subscribeTime) return () => {};
      return subscribeTime(color, onStoreChange);
    },
    [subscribeTime, color]
  );

  const getSnapshot = useCallback(
    () => (getTimeMs ? getTimeMs(color) : timeMs),
    [getTimeMs, color, timeMs]
  );

  const liveTimeMs = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const isLowTime = !isUnlimited && liveTimeMs !== null && liveTimeMs <= 20_000 && liveTimeMs > 0;
  const isTimeZero = !isUnlimited && liveTimeMs !== null && liveTimeMs <= 0;

  return (
    <div
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-clock text-base sm:text-lg font-bold tracking-tight ${
        isTimeZero
          ? 'bg-red-950/70 border-red-500/60 text-red-300'
          : isActiveTurn && isClockPaused
          ? 'bg-amber-950/50 border-amber-400/50 text-amber-200'
          : isActiveTurn && isLowTime
          ? 'bg-red-950/60 border-red-500/50 text-red-300'
          : isActiveTurn
          ? 'bg-[#2E3640] border-white/20 text-white'
          : 'bg-[#15181C] border-white/8 text-[#8D96A3]'
      }`}
      aria-label={`Jam ${sideLabel}`}
    >
      {isUnlimited ? (
        <div className="flex items-center gap-1 text-xs font-medium py-0.5">
          <InfinityIcon className="w-4 h-4" aria-hidden="true" />
          <span className="whitespace-nowrap">Tanpa Batas</span>
        </div>
      ) : (
        <>
          {isActiveTurn && isClockPaused ? (
            <Pause className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
          ) : (
            <Clock className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
          )}
          <span>{formatClock(liveTimeMs ?? 0)}</span>
        </>
      )}
    </div>
  );
});

export const PlayerPanel = memo(function PlayerPanel({
  color,
  customLabel,
  customLabelNode,
  pieceSkin,
  isActiveTurn,
  isClockPaused,
  isThinking = false,
  isUnlimited,
  timeMs = null,
  subscribeTime,
  getTimeMs,
  capturedPieces,
  opponentCapturedPieces,
  inCheck,
  isConnected = true,
  disconnectRemainingMs,
  bothDisconnected = false,
  chatBubbleText = null,
  aiChatBubbleText = null,
  showMuteButton = false,
  isMuted = false,
  panelPosition,
  onToggleMute,
}: PlayerPanelProps) {
  const effectivePosition = panelPosition ?? (color === 'b' ? 'top' : 'bottom');
  const sideLabel = customLabel ?? (color === 'w' ? 'Putih' : 'Hitam');
  const capturedPieceColor: Color = color === 'w' ? 'b' : 'w';

  const advantage = useMemo(() => {
    const myPoints = calcMaterialScore(capturedPieces);
    const oppPoints = calcMaterialScore(opponentCapturedPieces);
    return myPoints - oppPoints;
  }, [capturedPieces, opponentCapturedPieces]);

  return (
    <div
      className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${
        !isConnected
          ? 'bg-[#261D20] border-red-500/40'
          : isActiveTurn
          ? 'bg-[#222830] border-amber-400/50'
          : 'bg-[#1A1E24] border-white/8'
      }`}
    >
      {/* Left: Avatar (with chat bubble), side label, status, captured pieces */}
      <div className="min-w-0 flex-1 flex items-center gap-2.5">
        <div className="relative shrink-0">
          {/* Quick Chat Bubble (1v1 / Player) */}
          {chatBubbleText && (
            <div
              className={`absolute ${
                effectivePosition === 'top' ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
              } left-0 z-30 max-w-[200px] px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] text-[#14171A] text-xs font-semibold shadow-lg whitespace-nowrap pointer-events-none`}
              role="status"
            >
              {chatBubbleText}
            </div>
          )}

          {/* Automated WNI Bot Chat Bubble in opponent area */}
          {aiChatBubbleText && (
            <div
              className={`absolute ${
                effectivePosition === 'top' ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
              } left-0 z-30 pointer-events-none`}
            >
              <AiChatBubble text={aiChatBubbleText} />
            </div>
          )}

          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
              color === 'w'
                ? 'bg-[#EAE4D7] border-white/40'
                : 'bg-[#252B33] border-white/15'
            }`}
            aria-hidden="true"
          >
            <ChessPiece
              type="k"
              color={color}
              skin={pieceSkin}
              className="w-6 h-6"
            />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
            <span className="text-sm font-semibold text-[#F1F3F5] truncate min-w-0">
              {customLabelNode ?? sideLabel}
            </span>

            {!isConnected ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-300 whitespace-nowrap shrink-0 font-clock">
                <WifiOff className="w-3 h-3" aria-hidden="true" />
                {bothDisconnected
                  ? 'Putus (Jeda)'
                  : `Menunggu ${Math.ceil((disconnectRemainingMs ?? 0) / 1000)}d`}
              </span>
            ) : (
              <>
                {isActiveTurn && (
                  <span className="text-[11px] sm:text-xs font-medium text-amber-300 whitespace-nowrap shrink-0">
                    · {isClockPaused ? 'Jeda Promosi' : isThinking ? 'Mikir...' : 'Giliran'}
                  </span>
                )}
                {inCheck && (
                  <span className="text-[11px] sm:text-xs font-bold text-red-400 whitespace-nowrap shrink-0">
                    · Skak!
                  </span>
                )}
              </>
            )}
          </div>

          {/* Captured pieces strip */}
          <div className="flex items-center gap-0.5 min-h-[16px] mt-0.5 overflow-hidden">
            {capturedPieces.length > 0 ? (
              <>
                <div className="flex items-center flex-wrap -space-x-1">
                  {capturedPieces.map((pieceType, idx) => (
                    <ChessPiece
                      key={`${pieceType}-${idx}`}
                      type={pieceType}
                      color={capturedPieceColor}
                      skin={pieceSkin}
                      className="w-3.5 h-3.5"
                    />
                  ))}
                </div>
                {advantage > 0 && (
                  <span className="ml-1.5 text-[11px] font-medium text-[#9AA4B2] font-clock">
                    +{advantage}
                  </span>
                )}
              </>
            ) : (
              <span className="text-[11px] text-[#6B7684]">Belum ada tangkapan</span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Optional Opponent Mute button + Digital Clock */}
      <div className="shrink-0 flex items-center gap-1.5">
        {showMuteButton && onToggleMute && (
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Bunyikan chat lawan' : 'Bisukan chat lawan'}
            title={isMuted ? 'Chat lawan dibisukan' : 'Bisukan chat lawan'}
            className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              isMuted
                ? 'bg-red-500/15 border-red-500/40 text-red-300'
                : 'bg-[#15181C] hover:bg-[#242A32] border-white/10 text-[#9AA4B2] hover:text-white'
            }`}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}

        <PlayerClockBadge
          color={color}
          sideLabel={sideLabel}
          isActiveTurn={isActiveTurn}
          isClockPaused={isClockPaused}
          isUnlimited={isUnlimited}
          timeMs={timeMs}
          subscribeTime={subscribeTime}
          getTimeMs={getTimeMs}
        />
      </div>
    </div>
  );
});
