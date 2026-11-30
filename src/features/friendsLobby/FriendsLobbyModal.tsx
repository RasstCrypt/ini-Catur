import { Check, Copy, DoorOpen, Home, Loader2, Plus, Users, X } from 'lucide-react';
import { useState } from 'react';
import { TIME_CONTROLS } from '../../engine/rules';
import type { TimeControlId } from '../../engine/rules';
import type { FriendsRoom } from './types';

interface FriendsLobbyModalProps {
  room: FriendsRoom | null;
  noticeMessage: string | null;
  isBusy?: boolean;
  onCreateRoom: (timeMode: TimeControlId) => void;
  onJoinRoomByCode: (code: string) => void;
  onUpdateLobbySettings: (timeMode: TimeControlId) => void;
  onLeaveRoom: () => void;
  onBackToMenu: () => void;
  onClose: () => void;
}

const TIME_ORDER: TimeControlId[] = ['10+2', '5+2', '3+2', 'unlimited'];

function formatExpire(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function FriendsLobbyModal({
  room,
  noticeMessage,
  isBusy = false,
  onCreateRoom,
  onJoinRoomByCode,
  onUpdateLobbySettings,
  onLeaveRoom,
  onBackToMenu,
  onClose,
}: FriendsLobbyModalProps) {
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [selectedCreateTime, setSelectedCreateTime] = useState<TimeControlId>('10+2');
  const [copied, setCopied] = useState(false);

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const handleJoinSubmit = () => {
    const normalized = joinCode.trim().toUpperCase();
    if (normalized.length !== 6) {
      setJoinError('Masukkan kode room 6 karakter yang valid.');
      return;
    }
    setJoinError(null);
    onJoinRoomByCode(normalized);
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
              <span>Play vs Friend</span>
            </h2>
            <p className="text-[11px] text-[#9AA4B2]">
              Real-Time Online · 0 Koin · Tanpa Perubahan Rating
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

        {!room ||
        room.status === 'disbanded' ||
        room.status === 'expired' ||
        room.status === 'deleted' ? (
          <div className="space-y-3">
            {/* Pilih Waktu Sebelum Buat Room */}
            <div>
              <p className="text-xs font-semibold text-[#D0D7E0] mb-1.5">
                Kontrol Waktu Room
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {TIME_ORDER.map((id) => {
                  const active = selectedCreateTime === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setSelectedCreateTime(id)}
                      className={`min-h-[34px] px-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                          : 'bg-[#13171C] border-white/8 text-[#CBD5E1] hover:bg-[#1E242C]'
                      }`}
                    >
                      {TIME_CONTROLS[id].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Buat Room Baru */}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onCreateRoom(selectedCreateTime)}
              className="w-full min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#14171A] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {isBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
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
                  disabled={isBusy}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase());
                    setJoinError(null);
                  }}
                  placeholder="Misal AB12CD"
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13171C] border border-white/12 text-sm font-clock font-bold tracking-widest text-white uppercase placeholder:text-[#5B6573] focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleJoinSubmit}
                  className="min-h-[42px] px-4 rounded-xl bg-[#262D35] hover:bg-[#313A45] disabled:opacity-60 border border-white/10 text-xs font-bold text-white cursor-pointer"
                >
                  {isBusy ? '...' : 'Gabung'}
                </button>
              </div>
              {joinError && <p className="text-xs text-red-300">{joinError}</p>}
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
                    Kedaluwarsa jika kosong: {formatExpire(room.emptyExpireRemainingMs)}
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
                <div className="text-[10px] text-[#8D96A3]">Host (Putih)</div>
                <div className="text-xs font-semibold text-white truncate mt-0.5">
                  {room.host.name}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#13171C] border border-white/8">
                <div className="text-[10px] text-[#8D96A3]">Tamu (Hitam)</div>
                <div
                  className={`text-xs font-semibold truncate mt-0.5 ${
                    hasGuest ? 'text-emerald-300' : 'text-[#6D7785]'
                  }`}
                >
                  {hasGuest ? room.guest?.name : 'Menunggu teman...'}
                </div>
              </div>
            </div>

            {/* Pengaturan Waktu */}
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
                      disabled={!isHost || hasGuest}
                      onClick={() => onUpdateLobbySettings(id)}
                      className={`min-h-[36px] px-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap ${
                        active
                          ? 'bg-amber-400 border-amber-400 text-[#14171A]'
                          : 'bg-[#13171C] border-white/8 text-[#CBD5E1]'
                      } ${isHost && !hasGuest ? 'cursor-pointer' : 'opacity-70 cursor-default'}`}
                    >
                      {TIME_CONTROLS[id].label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#8D96A3] mt-1.5">
                Bagikan kode ini ke temanmu. Pertandingan langsung dimulai begitu teman bergabung!
              </p>
            </div>

            {/* Status & Keluar */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#252B33] hover:bg-red-950/50 border border-white/10 hover:border-red-500/40 text-xs font-semibold text-[#E5E7EB] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <DoorOpen className="w-4 h-4" aria-hidden="true" />
                <span>Batalkan</span>
              </button>

              <div className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#13171C] border border-amber-400/25 text-xs font-medium text-amber-200 flex items-center justify-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>Menunggu teman masuk...</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
