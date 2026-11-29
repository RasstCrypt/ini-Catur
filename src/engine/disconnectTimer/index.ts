import { opponentOf } from '../rules';
import type { Color } from '../rules';
import type {
  DisconnectManagerState,
  DisconnectOutcome,
  PlayerConnectionState,
} from './types';

export * from './types';

export const DISCONNECT_TIMEOUT_MS = 30_000;
/**
 * Anti-flapping stability threshold:
 * Reconnecting briefly (e.g. 1s) lets gameplay resume, but does NOT reset the
 * 30s disconnect budget unless the connection stays stable for >= 10s.
 */
export const ANTI_FLAP_STABLE_RECOVERY_MS = 10_000;

function createConnectedPlayer(): PlayerConnectionState {
  return {
    connected: true,
    remainingMs: DISCONNECT_TIMEOUT_MS,
    stableConnectedMs: 0,
    hasActiveTimer: false,
  };
}

export function createInitialDisconnectState(): DisconnectManagerState {
  return {
    w: createConnectedPlayer(),
    b: createConnectedPlayer(),
    bothDisconnectedRemainingMs: null,
  };
}

export function setPlayerConnection(
  state: DisconnectManagerState,
  side: Color,
  connected: boolean
): DisconnectManagerState {
  const prevPlayer = state[side];
  if (prevPlayer.connected === connected) return state;

  const otherSide = opponentOf(side);
  const otherPlayer = state[otherSide];

  let nextPlayer: PlayerConnectionState;
  if (!connected) {
    // Disconnected: if hasActiveTimer is still true (flapped within stable recovery window),
    // continue from existing remainingMs instead of resetting to 30_000ms!
    const preservedRemaining = prevPlayer.hasActiveTimer
      ? prevPlayer.remainingMs
      : DISCONNECT_TIMEOUT_MS;

    nextPlayer = {
      connected: false,
      remainingMs: preservedRemaining,
      stableConnectedMs: 0,
      hasActiveTimer: true,
    };
  } else {
    // Reconnected: resume immediately, but keep remainingMs & hasActiveTimer
    // until stableConnectedMs reaches ANTI_FLAP_STABLE_RECOVERY_MS.
    nextPlayer = {
      ...prevPlayer,
      connected: true,
      stableConnectedMs: 0,
    };
  }

  const nextState: DisconnectManagerState = {
    ...state,
    [side]: nextPlayer,
  };

  const bothNowDisconnected = !nextState.w.connected && !nextState.b.connected;
  if (bothNowDisconnected) {
    // Both disconnected simultaneously: individual 30s timers pause,
    // and bothDisconnectedRemainingMs starts at 30_000ms from first moment both are out.
    if (nextState.bothDisconnectedRemainingMs === null) {
      nextState.bothDisconnectedRemainingMs = DISCONNECT_TIMEOUT_MS;
    }
  } else {
    // At least one player is connected: clear the simultaneous-disconnect timer.
    // The player who reconnected is freed from their timer immediately on reconnection
    // only if they came back from a simultaneous disconnect? Wait:
    // "Jika satu kembali < 30 detik, yang kembali bebas dari timer dan yang belum kembali
    //  melanjutkan sisa waktunya (bukan mengulang penuh 30 detik)."
    if (state.bothDisconnectedRemainingMs !== null && connected) {
      nextState[side] = {
        ...nextState[side],
        remainingMs: DISCONNECT_TIMEOUT_MS,
        hasActiveTimer: false,
        stableConnectedMs: 0,
      };
    }
    nextState.bothDisconnectedRemainingMs = null;
  }

  // Keep reference to otherPlayer explicit
  void otherPlayer;

  return nextState;
}

export function advanceDisconnectTimers(
  state: DisconnectManagerState,
  elapsedMs: number
): { state: DisconnectManagerState; outcome: DisconnectOutcome } {
  if (elapsedMs <= 0) return { state, outcome: { type: 'none' } };

  const wDown = !state.w.connected;
  const bDown = !state.b.connected;

  // Case 1: Both players disconnected simultaneously
  if (wDown && bDown) {
    const currentBoth = state.bothDisconnectedRemainingMs ?? DISCONNECT_TIMEOUT_MS;
    const nextBoth = Math.max(0, currentBoth - elapsedMs);
    const nextState: DisconnectManagerState = {
      ...state,
      // Individual timers stay paused at their current remainingMs!
      bothDisconnectedRemainingMs: nextBoth,
    };

    if (nextBoth === 0) {
      return {
        state: nextState,
        outcome: { type: 'cancelled', reason: 'both_disconnected' },
      };
    }
    return { state: nextState, outcome: { type: 'none' } };
  }

  // Case 2: At least one connected; advance disconnected player's timer & connected player's anti-flap recovery
  let nextW = { ...state.w };
  let nextB = { ...state.b };

  if (wDown) {
    nextW.remainingMs = Math.max(0, nextW.remainingMs - elapsedMs);
  } else if (nextW.hasActiveTimer) {
    nextW.stableConnectedMs += elapsedMs;
    if (nextW.stableConnectedMs >= ANTI_FLAP_STABLE_RECOVERY_MS) {
      nextW.remainingMs = DISCONNECT_TIMEOUT_MS;
      nextW.stableConnectedMs = 0;
      nextW.hasActiveTimer = false;
    }
  }

  if (bDown) {
    nextB.remainingMs = Math.max(0, nextB.remainingMs - elapsedMs);
  } else if (nextB.hasActiveTimer) {
    nextB.stableConnectedMs += elapsedMs;
    if (nextB.stableConnectedMs >= ANTI_FLAP_STABLE_RECOVERY_MS) {
      nextB.remainingMs = DISCONNECT_TIMEOUT_MS;
      nextB.stableConnectedMs = 0;
      nextB.hasActiveTimer = false;
    }
  }

  const nextState: DisconnectManagerState = {
    w: nextW,
    b: nextB,
    bothDisconnectedRemainingMs: null,
  };

  if (wDown && nextW.remainingMs === 0) {
    return {
      state: nextState,
      outcome: { type: 'forfeit', winner: 'b', disconnectedSide: 'w' },
    };
  }
  if (bDown && nextB.remainingMs === 0) {
    return {
      state: nextState,
      outcome: { type: 'forfeit', winner: 'w', disconnectedSide: 'b' },
    };
  }

  return { state: nextState, outcome: { type: 'none' } };
}
