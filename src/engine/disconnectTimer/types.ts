import type { Color } from '../rules';

export interface PlayerConnectionState {
  connected: boolean;
  /** Remaining disconnect grace time in ms (starts at 30_000ms) */
  remainingMs: number;
  /** Continuous stable connection time in ms before anti-flapping window clears */
  stableConnectedMs: number;
  /** Whether player currently has an active/pending disconnect grace timer */
  hasActiveTimer: boolean;
}

export interface DisconnectManagerState {
  w: PlayerConnectionState;
  b: PlayerConnectionState;
  /** Separate 30s timer when BOTH players are disconnected simultaneously */
  bothDisconnectedRemainingMs: number | null;
}

export type DisconnectOutcome =
  | { type: 'none' }
  | { type: 'forfeit'; winner: Color; disconnectedSide: Color }
  | { type: 'cancelled'; reason: 'both_disconnected' };
