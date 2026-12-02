import type { ReactNode } from 'react';
import type { BotLevel, GameMode } from '../../engine/ai';
import type { DisconnectManagerState } from '../../engine/disconnectTimer';
import type { PlayerEconomyState } from '../../engine/economyRating';
import type { DrawOfferState } from '../../engine/matchState';
import type {
  Color,
  GameState,
  LegalMove,
  PendingPromotion,
  PromotionPieceType,
  TimeControlId,
} from '../../engine/rules';
import type { FriendsRoom } from '../../features/friendsLobby';
import type { BoardSkinPalette, PieceSkinPalette } from '../../features/shopInventory';
import { ChessBoard } from '../board/ChessBoard';
import { PlayerPanel } from '../clock/PlayerPanel';
import { TimeControlBar } from '../clock/TimeControlBar';
import { MatchActionBar } from '../match/MatchActionBar';
import { PromotionModal } from '../promotion/PromotionModal';
import type { ChatBubbleState } from '../quickChat/constants';

export interface PanelDisplayInfo {
  label: string;
  labelNode?: ReactNode;
}

interface GameArenaViewProps {
  gameMode: GameMode;
  botLevel: BotLevel;
  timeMode: TimeControlId;
  headerStripLabel: string;
  isPlaying: boolean;
  isOnlineMode: boolean;
  isWniActive: boolean;
  wniChatEnabled: boolean;
  easyAutoPromoteQueen: boolean;
  economy: PlayerEconomyState;
  friendsRoom: FriendsRoom | null;
  disconnectState: DisconnectManagerState;
  bothDisconnected: boolean;
  topColor: Color;
  bottomColor: Color;
  topPanelDisplay: PanelDisplayInfo;
  bottomPanelDisplay: PanelDisplayInfo;
  topIsBot: boolean;
  bottomIsBot: boolean;
  localPlayer: Color;
  equippedPiece: PieceSkinPalette;
  equippedBoard: BoardSkinPalette;
  gameState: GameState;
  selectedSquare: { row: number; col: number } | null;
  legalMoves: LegalMove[];
  pendingPromotion: PendingPromotion | null;
  isBoardLocked: boolean;
  isBoardFlipped: boolean;
  isPromotionPaused: boolean;
  isAiThinking: boolean;
  isUnlimited: boolean;
  subscribeClockTime: (color: Color, listener: () => void) => () => void;
  getClockTimeMs: (color: Color) => number | null;
  chatBubbles: Record<Color, ChatBubbleState | null>;
  wniBubbleText: string | null;
  isOpponentMuted: boolean;
  canOffer: boolean;
  drawCooldownRemaining: number;
  drawOffer: DrawOfferState | null;
  chatRemainingQuota: number;
  chatCooldownSec: number;
  isChatOpen: boolean;
  onSelectTimeMode: (nextTime: TimeControlId) => void;
  onRestart: () => void;
  onBackToMenu: () => void;
  onToggleWniChat: () => void;
  onToggleEasyAutoPromote: () => void;
  onToggleOpponentMute: () => void;
  onSquareClick: (row: number, col: number) => void;
  onPromotionSelect: (piece: PromotionPieceType) => void;
  onOfferDraw: () => void;
  onOpenResign: () => void;
  onToggleChat: () => void;
}

export function GameArenaView({
  gameMode,
  botLevel,
  timeMode,
  headerStripLabel,
  isPlaying,
  isOnlineMode,
  isWniActive,
  wniChatEnabled,
  easyAutoPromoteQueen,
  economy,
  friendsRoom,
  disconnectState,
  bothDisconnected,
  topColor,
  bottomColor,
  topPanelDisplay,
  bottomPanelDisplay,
  topIsBot,
  bottomIsBot,
  localPlayer,
  equippedPiece,
  equippedBoard,
  gameState,
  selectedSquare,
  legalMoves,
  pendingPromotion,
  isBoardLocked,
  isBoardFlipped,
  isPromotionPaused,
  isAiThinking,
  isUnlimited,
  subscribeClockTime,
  getClockTimeMs,
  chatBubbles,
  wniBubbleText,
  isOpponentMuted,
  canOffer,
  drawCooldownRemaining,
  drawOffer,
  chatRemainingQuota,
  chatCooldownSec,
  isChatOpen,
  onSelectTimeMode,
  onRestart,
  onBackToMenu,
  onToggleWniChat,
  onToggleEasyAutoPromote,
  onToggleOpponentMute,
  onSquareClick,
  onPromotionSelect,
  onOfferDraw,
  onOpenResign,
  onToggleChat,
}: GameArenaViewProps) {
  return (
    <main className="w-full max-w-[480px] h-[100dvh] max-h-[900px] flex flex-col justify-between overflow-hidden">
      {/* Top Mode + Time Control Bar */}
      <TimeControlBar
        gameMode={gameMode}
        selectedMode={timeMode}
        timeLocked={
          (isOnlineMode && (isPlaying || economy.lockedAmount > 0)) ||
          (gameMode === 'friends' && isPlaying)
        }
        restartDisabled={isOnlineMode && isPlaying}
        onSelectTimeMode={onSelectTimeMode}
        onRestart={onRestart}
        onBackToMenu={onBackToMenu}
      />

      {/* Core Chess Arena */}
      <section className="flex-1 flex flex-col justify-center gap-1 sm:gap-1.5 min-h-0">
        {/* 1-Line Portrait Header Strip Above Board */}
        <div className="px-3 flex items-center justify-between gap-2 text-[11px] text-[#A6B0BD]">
          <span className="truncate whitespace-nowrap font-medium">
            {headerStripLabel}
          </span>

          {isWniActive && (
            <button
              type="button"
              role="switch"
              aria-checked={wniChatEnabled}
              onClick={onToggleWniChat}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                wniChatEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#1A1E24] border-white/10 text-[#8D96A3]'
              }`}
            >
              Chat WNI: {wniChatEnabled ? 'ON' : 'OFF'}
            </button>
          )}

          {gameMode === 'vs_ai' && botLevel === 'easy' && (
            <button
              type="button"
              role="switch"
              aria-checked={easyAutoPromoteQueen}
              onClick={onToggleEasyAutoPromote}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                easyAutoPromoteQueen
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#1A1E24] border-white/10 text-[#8D96A3]'
              }`}
            >
              Auto-Menteri: {easyAutoPromoteQueen ? 'ON' : 'OFF'}
            </button>
          )}

          {isOnlineMode && (
            <span
              className={`font-clock text-[11px] whitespace-nowrap shrink-0 ${
                gameMode === 'casual' ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {gameMode === 'ranked' && economy.lockedAmount > 0
                ? `🔒 ${economy.lockedAmount} · `
                : ''}
              Rating {economy.rating}
            </span>
          )}

          {gameMode === 'friends' && friendsRoom && (
            <span className="font-clock text-[11px] text-emerald-300 whitespace-nowrap shrink-0">
              Room {friendsRoom.code} · G{friendsRoom.gameNumber}
            </span>
          )}
        </div>

        {/* Simultaneous disconnect banner */}
        {bothDisconnected && isPlaying && (
          <div className="mx-3 px-3 py-1 rounded-lg bg-red-950/70 border border-red-500/40 text-center text-[11px] font-medium text-red-200 font-clock">
            Keduanya terputus · Timer individu dijeda · Batal dalam{' '}
            {Math.ceil((disconnectState.bothDisconnectedRemainingMs ?? 0) / 1000)}d
          </div>
        )}

        {/* Top Player Panel: Opponent (or Black in Local 1v1) */}
        <div className="px-3">
          <PlayerPanel
            color={topColor}
            panelPosition="top"
            customLabel={topPanelDisplay.label}
            customLabelNode={topPanelDisplay.labelNode}
            pieceSkin={equippedPiece}
            isActiveTurn={isPlaying && gameState.turn === topColor}
            isClockPaused={isPromotionPaused && gameState.turn === topColor}
            isThinking={topIsBot && isAiThinking}
            isUnlimited={isUnlimited}
            subscribeTime={subscribeClockTime}
            getTimeMs={getClockTimeMs}
            capturedPieces={
              topColor === 'w' ? gameState.capturedByWhite : gameState.capturedByBlack
            }
            opponentCapturedPieces={
              topColor === 'w' ? gameState.capturedByBlack : gameState.capturedByWhite
            }
            inCheck={isPlaying && gameState.inCheck === topColor}
            isConnected={disconnectState[topColor].connected}
            disconnectRemainingMs={disconnectState[topColor].remainingMs}
            bothDisconnected={bothDisconnected}
            chatBubbleText={chatBubbles[topColor]?.text ?? null}
            aiChatBubbleText={topIsBot && isWniActive ? wniBubbleText : null}
            showMuteButton={isPlaying && gameMode !== 'vs_ai' && topColor !== localPlayer}
            isMuted={isOpponentMuted}
            onToggleMute={onToggleOpponentMute}
          />
        </div>

        {/* Full-width Portrait Chessboard (edge-to-edge on mobile, auto-flipped when playing Black) */}
        <div className="relative w-full">
          <ChessBoard
            board={gameState.board}
            selectedSquare={selectedSquare}
            legalMoves={legalMoves}
            lastMove={gameState.lastMove}
            inCheck={gameState.inCheck}
            pendingPromotion={pendingPromotion}
            disabled={isBoardLocked}
            isFlipped={isBoardFlipped}
            boardSkin={equippedBoard}
            pieceSkin={equippedPiece}
            onSquareClick={onSquareClick}
          />

          {pendingPromotion?.phase === 'selecting' && (
            <PromotionModal
              color={pendingPromotion.color}
              remainingSeconds={pendingPromotion.remainingSelectSec}
              pieceSkin={equippedPiece}
              onSelect={onPromotionSelect}
            />
          )}
        </div>

        {/* Bottom Player Panel: Local Player (or White in Local 1v1) */}
        <div className="px-3">
          <PlayerPanel
            color={bottomColor}
            panelPosition="bottom"
            customLabel={bottomPanelDisplay.label}
            customLabelNode={bottomPanelDisplay.labelNode}
            pieceSkin={equippedPiece}
            isActiveTurn={isPlaying && gameState.turn === bottomColor}
            isClockPaused={isPromotionPaused && gameState.turn === bottomColor}
            isThinking={bottomIsBot && isAiThinking}
            isUnlimited={isUnlimited}
            subscribeTime={subscribeClockTime}
            getTimeMs={getClockTimeMs}
            capturedPieces={
              bottomColor === 'w' ? gameState.capturedByWhite : gameState.capturedByBlack
            }
            opponentCapturedPieces={
              bottomColor === 'w' ? gameState.capturedByBlack : gameState.capturedByWhite
            }
            inCheck={isPlaying && gameState.inCheck === bottomColor}
            isConnected={disconnectState[bottomColor].connected}
            disconnectRemainingMs={disconnectState[bottomColor].remainingMs}
            bothDisconnected={bothDisconnected}
            chatBubbleText={chatBubbles[bottomColor]?.text ?? null}
            aiChatBubbleText={bottomIsBot && isWniActive ? wniBubbleText : null}
            showMuteButton={false}
            isMuted={isOpponentMuted}
            onToggleMute={onToggleOpponentMute}
          />
        </div>

        {/* Tahap 2 Action Bar: Tawar Remis · Menyerah · Chat */}
        {isPlaying && (
          <MatchActionBar
            canOfferDraw={canOffer}
            drawCooldownMoves={drawCooldownRemaining}
            hasPendingOffer={Boolean(drawOffer)}
            chatRemainingQuota={chatRemainingQuota}
            chatCooldownSec={chatCooldownSec}
            isChatOpen={isChatOpen}
            onOfferDraw={onOfferDraw}
            onOpenResign={onOpenResign}
            onToggleChat={onToggleChat}
          />
        )}
      </section>

      {/* Quiet unboxed turn/move + wallet metadata footer */}
      <footer className="px-3 pb-1.5 pt-0.5 flex items-center justify-between text-[11px] text-[#7D8794]">
        <span className="font-clock">
          {economy.balance.toLocaleString('id-ID')} 🪙 · Rating {economy.rating} · L{gameState.fullmoveNumber}
        </span>
        <span>
          {pendingPromotion?.phase === 'delay'
            ? 'Menyiapkan promosi...'
            : pendingPromotion?.phase === 'selecting'
            ? 'Pilih bidak promosi'
            : isPlaying
            ? `Giliran ${gameState.turn === 'w' ? 'Putih' : 'Hitam'}`
            : 'Permainan selesai'}
        </span>
      </footer>
    </main>
  );
}
