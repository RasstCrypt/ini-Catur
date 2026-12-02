import { Check, Crown, Package, X } from 'lucide-react';
import { useState } from 'react';
import { ChessPiece } from '../../components/board/ChessPiece';
import {
  BOARD_SKINS,
  PIECE_SKINS,
  THEME_SKINS,
  getBoardSquareStyle,
  getEffectiveEquippedBoard,
  getEffectiveEquippedPiece,
  getEffectiveEquippedTheme,
  isCosmeticOwned,
  resolvePieceSet,
} from './index';
import type { CosmeticSlot, InventoryState } from './types';

interface InventoryModalProps {
  inventory: InventoryState;
  vipActive: boolean;
  supporterOwned: boolean;
  onEquipCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  onClose: () => void;
}

const INVENTORY_TABS: { id: CosmeticSlot; label: string }[] = [
  { id: 'board', label: 'Papan' },
  { id: 'piece', label: 'Bidak' },
  { id: 'theme', label: 'Tema' },
];

export function InventoryModal({
  inventory,
  vipActive,
  supporterOwned,
  onEquipCosmetic,
  onClose,
}: InventoryModalProps) {
  const [slot, setSlot] = useState<CosmeticSlot>('board');

  const activeBoard = getEffectiveEquippedBoard(inventory, vipActive, supporterOwned);
  const activePiece = getEffectiveEquippedPiece(inventory);
  const activeTheme = getEffectiveEquippedTheme(inventory, supporterOwned);

  const ownedBoards = BOARD_SKINS.filter((b) =>
    isCosmeticOwned(inventory, 'board', b.id, vipActive, supporterOwned)
  );
  const ownedPieces = PIECE_SKINS.filter((p) =>
    isCosmeticOwned(inventory, 'piece', p.id, vipActive, supporterOwned)
  );
  const ownedThemes = THEME_SKINS.filter((t) =>
    isCosmeticOwned(inventory, 'theme', t.id, vipActive, supporterOwned)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Inventory Kosmetik"
    >
      <div className="w-full max-w-[400px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3 max-h-[90dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-1.5">
              <Package className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              <span>Inventory</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2]">
              Pilih kosmetik yang dimiliki untuk dipasang di papan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup inventory"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2F3742] text-[#D0D7E0] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Slot Filter */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#13171C] border border-white/8 shrink-0"
          role="tablist"
          aria-label="Filter Slot Inventory"
        >
          {INVENTORY_TABS.map((tab) => {
            const active = slot === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSlot(tab.id)}
                className={`min-h-[34px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-400 text-[#0F1714]'
                    : 'text-[#9AA4B2] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Owned Items List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {slot === 'board' &&
            ownedBoards.map((board) => {
              const equipped = activeBoard.id === board.id;
              return (
                <div
                  key={board.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                    equipped
                      ? 'bg-emerald-500/10 border-emerald-400/55 ring-1 ring-emerald-400/25'
                      : 'bg-[#13171C] border-white/8'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-lg overflow-hidden grid grid-cols-2 grid-rows-2 border border-white/15 shrink-0"
                      style={{ backgroundColor: board.frameHex }}
                      aria-hidden="true"
                    >
                      <span style={getBoardSquareStyle(board, true)} />
                      <span style={getBoardSquareStyle(board, false)} />
                      <span style={getBoardSquareStyle(board, false)} />
                      <span style={getBoardSquareStyle(board, true)} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {board.name}
                      </div>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug">
                        {board.description}
                      </p>
                    </div>
                  </div>
                  {equipped ? (
                    <span className="min-h-[34px] px-2.5 rounded-lg bg-emerald-400 text-[#0F1714] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>TERPASANG</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEquipCosmetic('board', board.id)}
                      className="min-h-[34px] px-3 rounded-lg bg-[#252B33] hover:bg-[#313944] border border-white/10 text-xs font-bold text-white cursor-pointer shrink-0 transition-colors"
                    >
                      Pasang
                    </button>
                  )}
                </div>
              );
            })}

          {slot === 'piece' &&
            ownedPieces.map((piece) => {
              const equipped = activePiece.id === piece.id;
              return (
                <div
                  key={piece.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                    equipped
                      ? 'bg-emerald-500/10 border-emerald-400/55 ring-1 ring-emerald-400/25'
                      : 'bg-[#13171C] border-white/8'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#232931] border border-white/12 flex items-center justify-center shrink-0">
                      <ChessPiece
                        type="n"
                        color="w"
                        skin={piece}
                        pieceSet={resolvePieceSet(piece)}
                        className="w-8 h-8"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {piece.name}
                      </div>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug">
                        {piece.description}
                      </p>
                    </div>
                  </div>
                  {equipped ? (
                    <span className="min-h-[34px] px-2.5 rounded-lg bg-emerald-400 text-[#0F1714] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>TERPASANG</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEquipCosmetic('piece', piece.id)}
                      className="min-h-[34px] px-3 rounded-lg bg-[#252B33] hover:bg-[#313944] border border-white/10 text-xs font-bold text-white cursor-pointer shrink-0 transition-colors"
                    >
                      Pasang
                    </button>
                  )}
                </div>
              );
            })}

          {slot === 'theme' &&
            ownedThemes.map((theme) => {
              const equipped = activeTheme.id === theme.id;
              return (
                <div
                  key={theme.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                    equipped
                      ? 'bg-emerald-500/10 border-emerald-400/55 ring-1 ring-emerald-400/25'
                      : 'bg-[#13171C] border-white/8'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-lg border shrink-0 flex items-center justify-center ${theme.accentBorderClass}`}
                      style={{ backgroundColor: theme.arenaBgHex }}
                      aria-hidden="true"
                    >
                      {theme.requiresLegend && (
                        <Crown className="w-4 h-4 text-amber-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {theme.name}
                      </div>
                      <p className="text-[11px] text-[#9AA4B2] leading-snug">
                        {theme.description}
                      </p>
                    </div>
                  </div>
                  {equipped ? (
                    <span className="min-h-[34px] px-2.5 rounded-lg bg-emerald-400 text-[#0F1714] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>TERPASANG</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEquipCosmetic('theme', theme.id)}
                      className="min-h-[34px] px-3 rounded-lg bg-[#252B33] hover:bg-[#313944] border border-white/10 text-xs font-bold text-white cursor-pointer shrink-0 transition-colors"
                    >
                      Pasang
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
