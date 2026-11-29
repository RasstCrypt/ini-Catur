import type { Color, TimeControlId } from '../../engine/rules';

export type FriendsColorPreference = 'random' | 'w' | 'b';

export type FriendsRoomStatus =
  | 'waiting'
  | 'playing'
  | 'disbanded'
  | 'expired'
  | 'deleted';

export interface FriendsRoomParticipant {
  name: string;
  present: boolean;
}

export interface FriendsRoom {
  code: string;
  host: FriendsRoomParticipant;
  guest: FriendsRoomParticipant | null;
  timeMode: TimeControlId;
  colorPreference: FriendsColorPreference;
  status: FriendsRoomStatus;
  /** Empty-room 5-minute expiration countdown in ms */
  emptyExpireRemainingMs: number;
  /** When both host & guest have left, 30-second deletion countdown in ms */
  bothLeftDeleteRemainingMs: number | null;
  /** Local player's role in the current preview session */
  localRole: 'host' | 'guest';
  /** Color played by the local player in the current/last game */
  assignedLocalColor: Color | null;
  gameNumber: number;
}

export interface JoinRoomValidationResult {
  ok: boolean;
  error?: string;
}
