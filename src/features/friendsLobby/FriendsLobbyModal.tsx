import { Copy, Check, DoorOpen, Home, Play, Plus, Users, X } from 'lucide-react';
import { useState } from 'react';
import { TIME_CONTROLS } from '../../engine/rules';
import type { TimeControlId } from '../../engine/rules';
import {
  createFriendsRoom,
  validateJoinFriendsRoom,
} from './index';
import type { FriendsColorPreference, FriendsRoom } from './types';

interface FriendsLobbyModalProps {
  room: FriendsRoom | null;
  availableSimRoom: FriendsRoom | null;
  noticeMessage: string | null;
  onCreateRoom: (room: FriendsRoom) => void;
  onJoinRoomByCode: (code: string) => void;
  onUpdateLobbySettings: (timeMode: TimeControlId, colorPref: FriendsColorPreference) => void;
  onStartFriendsMatch: () => void;
  onLeaveRoom: () => void;
  onBackToMenu: () => void;
  onClose: () => void;
}

const TIME_ORDER: TimeControlId[] = ['10+2', '5+2', '3+2', 'unlimited'];
const COLOR_OPTIONS: { id: FriendsColorPreference; label: string }[] = [
  { id: 'random', label: 'Acak' },
  { id: 'w', label: 'Putih' },
  { id: 'b', label: 'Hitam' },
];

function formatExpire(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function FriendsLobbyModal({
  room,
  availableSimRoom,
  noticeMessage,
  onCreateRoom,
  onJoinRoomByCode,
  onUpdateLobbySettings,
  onStartFriendsMatch,
  onLeaveRoom,
  onBackToMenu,
  onClose,
}: FriendsLobbyModalProps) {
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleJoinSubmit = () => {
    const check = validateJoinFriendsRoom(availableSimRoom, joinCode);
    if (!check.ok) {
      setJoinError(check.error ?? 'Gagal masuk room.');
      return;
    }
    setJoinError(null);
    onJoinRoomByCode(joinCode.trim().toUpperCase());
  };

  const isHost = room?.localRole === 'host';
  const hasGuest = Boolean(room?.guest?.present);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Lobby Play vs Friends"
    >
      <div className="w-full max-w-[380px] rounded-2xl bg-[#1A1F25] border border-white/12 p-4 shadow-2xl space-y-3.5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>Play vs Friends</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2]">
              Selalu 0 Koin · Tanpa fee · Tanpa perubahan rating
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup lobby friends"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2E3640] text-[#D0D7E0] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              aria-label="Kembali ke menu utama"
              title="Menu Utama"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#252B33] hover:bg-[#2E3640] text-[#D0D7E0] hover:text-amber-300 cursor-pointer"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {noticeMessage && (
          <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 leading-snug">
            {noticeMessage}
          </div>
        )}

        {!room || room.status === 'disbanded' || room.status === 'expired' || room.status === 'deleted' ? (
          <div className="space-y-3">
            {/* Buat Room Baru */}
            <button
              type="button"
              onClick={() => onCreateRoom(createFriendsRoom('10+2', 'random', 'host'))}
              className="w-full min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14171A] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Buat Room Baru (Kode 6 Karakter)</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-white/10" />
              <span className="shrink mx-3 text-[11px] text-[#7D8794]">atau masuk room</span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            {/* Gabung Room Lewat Kode */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#D0D7E0]">
                Masukkan Kode 6 Karakter
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase());
                    setJoinError(null);
                  }}
                  placeholder="Misal AB12CD"
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13171C] border border-white/12 text-sm font-clock font-bold tracking-widest text-white uppercase placeholder:text-[#5B6573] focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handleJoinSubmit}
                  className="min-h-[42px] px-4 rounded-xl bg-[#262D35] hover:bg-[#313A45] border border-white/10 text-xs font-bold text-white cursor-pointer"
                >
                  Gabung
                </button>
              </div>
              {joinError && (
                <p className="text-xs text-red-300">{joinError}</p>
              )}
              {availableSimRoom && availableSimRoom.status === 'waiting' && (
                <p className="text-[11px] text-[#9AA4B2]">
                  Kode aktif tersedia untuk uji masuk:{' '}
                  <button
                    type="button"
                    onClick={() => setJoinCode(availableSimRoom.code)}
                    className="font-clock font-bold text-amber-300 underline cursor-pointer"
                  >
                    {availableSimRoom.code}
                  </button>
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Kode Room 6 Karakter & Expiry */}
            <div className="p-3 rounded-xl bg-[#13171C] border border-white/10 flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] text-[#9AA4B2]">Kode Room</span>
                <div className="text-xl font-clock font-bold tracking-[0.2em] text-amber-300">
                  {room.code}
                </div>
                {!hasGuest && (
                  <p className="text-[11px] text-[#8D96A3] mt-0.5 font-clock">
                    Kedaluwarsa otomatis jika kosong: {formatExpire(room.emptyExpireRemainingMs)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(room.code)}
                className="min-h-[38px] px-3 rounded-lg bg-[#252B33] hover:bg-[#303843] text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>

            {/* Daftar Pemain */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-[#13171C] border border-white/8">
                <div className="text-[10px] text-[#8D96A3]">Host</div>
                <div className="text-xs font-semibold text-white truncate mt-0.5">
                  {room.host.name}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#13171C] border border-white/8">
                <div className="text-[10px] text-[#8D96A3]">Tamu</div>
                <div
                  className={`text-xs font-semibold truncate mt-0.5 ${
                    hasGuest ? 'text-emerald-300' : 'text-[#6D7785]'
                  }`}
                >
                  {hasGuest ? room.guest?.name : 'Menunggu tamu...'}
                </div>
              </div>
            </div>

            {/* Pengaturan Waktu & Warna oleh Host */}
            <div className="space-y-2">
              <div>
                <p className="text-xs font-semibold text-[#D0D7E0] mb-1">
                  Kontrol Waktu {!isHost && '(Diatur Host)'}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {TIME_ORDER.map((id) => {
                    const active = room.timeMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateLobbySettings(id, room.colorPreference)}
                        className={`min-h-[36px] px-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap ${
                          active
                            ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                            : 'bg-[#13171C] border-white/8 text-[#CBD5E1]'
                        } ${isHost ? 'cursor-pointer' : 'opacity-70 cursor-default'}`}
                      >
                        {TIME_CONTROLS[id].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#D0D7E0] mb-1">
                  Warna Bidak Game 1 {!isHost && '(Diatur Host)'}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {COLOR_OPTIONS.map((opt) => {
                    const active = room.colorPreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateLobbySettings(room.timeMode, opt.id)}
                        className={`min-h-[36px] rounded-lg text-xs font-semibold border ${
                          active
                            ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                            : 'bg-[#13171C] border-white/8 text-[#CBD5E1]'
                        } ${isHost ? 'cursor-pointer' : 'opacity-70 cursor-default'}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#8D96A3] mt-1">
                  Rematch di room yang sama otomatis menukar warna (Putih ↔ Hitam).
                </p>
              </div>
            </div>

            {/* Tombol Mulai & Keluar */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="min-h-[42px] px-3 rounded-xl bg-[#252B33] hover:bg-red-950/50 border border-white/10 hover:border-red-500/40 text-xs font-semibold text-[#E5E7EB] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <DoorOpen className="w-4 h-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>

              {isHost ? (
                <button
                  type="button"
                  disabled={!hasGuest}
                  onClick={onStartFriendsMatch}
                  className={`flex-1 min-h-[42px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    hasGuest
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0F1714] cursor-pointer'
                      : 'bg-[#1D2229] text-[#6D7785] border border-white/8 cursor-not-allowed'
                  }`}
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{hasGuest ? 'Mulai Permainan' : 'Menunggu Tamu'}</span>
                </button>
              ) : (
                <div className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13171C] border border-white/8 text-xs font-medium text-[#9AA4B2] flex items-center justify-center">
                  Menunggu Host memulai...
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
