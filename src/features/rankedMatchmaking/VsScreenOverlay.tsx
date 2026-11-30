import type { OnlineMatchMode } from '../../engine/ai';
import type { RankedStake, RankedTimeControlId } from '../../engine/economyRating';
import { ChessPiece } from '../../components/board/ChessPiece';
import type { Color } from '../../engine/rules';
import type { ResolvedNameDisplay } from '../../features/profileProgression';
import { StyledPlayerName } from '../../features/profileProgression/StyledPlayerName';
import type { PieceSkinPalette } from '../../features/shopInventory';
import type { RankedOpponent } from './types';

interface VsScreenOverlayProps {
  onlineMode?: OnlineMatchMode;
  playerName: string;
  playerRating: number;
  playerTitle: string;
  playerNameDisplay?: ResolvedNameDisplay;
  opponentNameDisplay?: ResolvedNameDisplay;
  pieceSkin?: PieceSkinPalette;
  localColor: Color;
  opponent: RankedOpponent;
  stake: RankedStake;
  timeMode: RankedTimeControlId;
  countdownSec: number;
}

export function VsScreenOverlay({
  onlineMode = 'ranked',
  playerName,
  playerRating,
  playerTitle,
  playerNameDisplay,
  opponentNameDisplay,
  pieceSkin,
  localColor,
  opponent,
  stake,
  timeMode,
  countdownSec,
}: VsScreenOverlayProps) {
  const oppColor: Color = localColor === 'w' ? 'b' : 'w';
  const isCasual = onlineMode === 'casual';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101317]/95 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isCasual ? 'Layar VS Casual' : 'Layar VS Ranked'}
    >
      <div
        className={`w-full max-w-[360px] rounded-2xl bg-[#1A1F25] border p-5 shadow-2xl text-center space-y-5 ${
          isCasual ? 'border-emerald-400/35' : 'border-amber-400/35'
        }`}
      >
        <div
          className={`text-xs font-semibold font-clock ${
            isCasual ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {isCasual
            ? `Casual · 0 🪙 (Gratis) · ${timeMode}`
            : `Ranked · ${stake} 🪙 · ${timeMode}`}
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {/* Local Player */}
          <div className="flex flex-col items-center">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${
                localColor === 'w'
                  ? 'bg-[#EAE4D7] border-white/40'
                  : 'bg-[#252B33] border-white/20'
              }`}
            >
              <ChessPiece
                type="k"
                color={localColor}
                skin={pieceSkin}
                className="w-10 h-10"
              />
            </div>
            <span className="mt-2 text-xs font-bold text-white truncate max-w-[120px]">
              {playerNameDisplay ? (
                <StyledPlayerName name={playerName} display={playerNameDisplay} />
              ) : (
                playerName
              )}
            </span>
            <span className="text-[11px] text-[#9AA4B2]">{playerTitle}</span>
            <span className="text-xs font-clock font-semibold text-amber-300 mt-0.5">
              Rating {playerRating}
            </span>
          </div>

          {/* VS */}
          <div className="px-1">
            <div className="text-xl font-black tracking-wider text-amber-400">VS</div>
          </div>

          {/* Opponent */}
          <div className="flex flex-col items-center">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${
                oppColor === 'w'
                  ? 'bg-[#EAE4D7] border-white/40'
                  : 'bg-[#252B33] border-white/20'
              }`}
            >
              <ChessPiece
                type="k"
                color={oppColor}
                skin={pieceSkin}
                className="w-10 h-10"
              />
            </div>
            <span className="mt-2 text-xs font-bold text-white truncate max-w-[120px]">
              {opponentNameDisplay ? (
                <StyledPlayerName name={opponent.name} display={opponentNameDisplay} />
              ) : (
                opponent.name
              )}
            </span>
            <span className="text-[11px] text-[#9AA4B2]">{opponent.title}</span>
            <span className="text-xs font-clock font-semibold text-amber-300 mt-0.5">
              Rating {opponent.rating}
            </span>
          </div>
        </div>

        {/* Non-skippable 3-second countdown */}
        <div className="pt-1">
          <div className="text-[11px] text-[#9AA4B2]">Masuk ke papan dalam</div>
          <div className="text-3xl font-clock font-bold text-white mt-0.5">
            {countdownSec}
          </div>
        </div>
      </div>
    </div>
  );
}
