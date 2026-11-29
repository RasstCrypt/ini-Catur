import { opponentOf } from '../../engine/rules';
import type { Color, TimeControlId } from '../../engine/rules';
import type {
  FriendsColorPreference,
  FriendsRoom,
  JoinRoomValidationResult,
} from './types';

export * from './types';

export const ROOM_EMPTY_EXPIRE_MS = 5 * 60 * 1000; // 5 minutes
export const ROOM_BOTH_LEFT_DELETE_MS = 30 * 1000; // 30 seconds

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function createFriendsRoom(
  timeMode: TimeControlId = '10+2',
  colorPreference: FriendsColorPreference = 'random',
  localRole: 'host' | 'guest' = 'host'
): FriendsRoom {
  return {
    code: generateRoomCode(),
    host: { name: localRole === 'host' ? 'Kamu (Host)' : 'Teman (Host)', present: true },
    guest: localRole === 'guest' ? { name: 'Kamu (Tamu)', present: true } : null,
    timeMode,
    colorPreference,
    status: 'waiting',
    emptyExpireRemainingMs: ROOM_EMPTY_EXPIRE_MS,
    bothLeftDeleteRemainingMs: null,
    localRole,
    assignedLocalColor: null,
    gameNumber: 0,
  };
}

export function validateJoinFriendsRoom(
  room: FriendsRoom | null,
  inputCode: string
): JoinRoomValidationResult {
  const normalized = inputCode.trim().toUpperCase();
  if (normalized.length !== 6) {
    return { ok: false, error: 'Masukkan kode room 6 karakter yang valid.' };
  }
  if (!room || room.status === 'deleted') {
    return { ok: false, error: 'Kode room tidak ditemukan atau sudah dihapus.' };
  }
  if (room.status === 'expired') {
    return { ok: false, error: 'Room sudah kedaluwarsa karena kosong selama 5 menit.' };
  }
  if (room.status === 'disbanded') {
    return { ok: false, error: 'Room sudah dibubarkan oleh host dan kode hangus.' };
  }
  if (room.code !== normalized) {
    return { ok: false, error: 'Kode room salah atau tidak ditemukan.' };
  }
  if (room.guest && room.guest.present) {
    return { ok: false, error: 'Room sudah penuh (2/2 pemain).' };
  }
  return { ok: true };
}

export function resolveFirstGameLocalColor(
  preference: FriendsColorPreference,
  localRole: 'host' | 'guest'
): Color {
  let hostColor: Color;
  if (preference === 'w') hostColor = 'w';
  else if (preference === 'b') hostColor = 'b';
  else hostColor = Math.random() < 0.5 ? 'w' : 'b';

  return localRole === 'host' ? hostColor : opponentOf(hostColor);
}

export function getNextRematchLocalColor(room: FriendsRoom): Color {
  if (room.assignedLocalColor) {
    // Rematch ALWAYS swaps colors automatically (Putih <-> Hitam)
    return opponentOf(room.assignedLocalColor);
  }
  return resolveFirstGameLocalColor(room.colorPreference, room.localRole);
}

export function startFriendsGame(room: FriendsRoom): FriendsRoom {
  const nextLocalColor = getNextRematchLocalColor(room);
  return {
    ...room,
    status: 'playing',
    assignedLocalColor: nextLocalColor,
    gameNumber: room.gameNumber + 1,
  };
}

export function guestLeavesRoom(room: FriendsRoom): FriendsRoom {
  const hostPresent = room.host.present;
  return {
    ...room,
    guest: null,
    // Keep same code & waiting status if host is still present
    status: hostPresent ? 'waiting' : room.status,
    bothLeftDeleteRemainingMs: !hostPresent ? ROOM_BOTH_LEFT_DELETE_MS : null,
  };
}

export function hostLeavesRoomBeforeStart(room: FriendsRoom): FriendsRoom {
  const guestPresent = Boolean(room.guest?.present);
  if (!guestPresent) {
    // Both are now absent -> auto-delete after 30s
    return {
      ...room,
      host: { ...room.host, present: false },
      status: 'disbanded',
      bothLeftDeleteRemainingMs: ROOM_BOTH_LEFT_DELETE_MS,
    };
  }
  // Host left while guest present -> room disbands completely, code invalidated
  return {
    ...room,
    host: { ...room.host, present: false },
    status: 'disbanded',
    bothLeftDeleteRemainingMs: null,
  };
}

export function advanceFriendsRoomTimers(
  room: FriendsRoom,
  elapsedMs: number
): FriendsRoom {
  if (elapsedMs <= 0) return room;

  // Both left -> 30s auto-deletion
  if (room.bothLeftDeleteRemainingMs !== null && room.status !== 'deleted') {
    const nextDelete = Math.max(0, room.bothLeftDeleteRemainingMs - elapsedMs);
    if (nextDelete === 0) {
      return { ...room, bothLeftDeleteRemainingMs: 0, status: 'deleted' };
    }
    return { ...room, bothLeftDeleteRemainingMs: nextDelete };
  }

  // Empty room (no guest) waiting -> 5-minute auto-expire
  if (room.status === 'waiting' && (!room.guest || !room.guest.present)) {
    const nextExpire = Math.max(0, room.emptyExpireRemainingMs - elapsedMs);
    if (nextExpire === 0) {
      return { ...room, emptyExpireRemainingMs: 0, status: 'expired' };
    }
    return { ...room, emptyExpireRemainingMs: nextExpire };
  }

  return room;
}
