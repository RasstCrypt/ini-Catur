import type { RankedOutcome } from '../economyRating';
import { opponentOf } from '../rules';
import type { Color } from '../rules';
import type { DrawCooldownState, MatchResult, MoveCountByColor } from './types';

export * from './types';

export const DRAW_OFFER_TIMEOUT_SEC = 15;
export const DRAW_OFFER_COOLDOWN_MOVES = 10;

export function createInitialMoveCounts(): MoveCountByColor {
  return { w: 0, b: 0 };
}

export function createInitialDrawCooldowns(): DrawCooldownState {
  return { w: 0, b: 0 };
}

export function getRemainingDrawCooldown(
  side: Color,
  moveCounts: MoveCountByColor,
  cooldownUntilMove: DrawCooldownState
): number {
  const diff = cooldownUntilMove[side] - moveCounts[side];
  return Math.max(0, diff);
}

export function canOfferDraw(
  side: Color,
  moveCounts: MoveCountByColor,
  cooldownUntilMove: DrawCooldownState,
  hasActiveOffer: boolean,
  isPlaying: boolean
): boolean {
  if (!isPlaying || hasActiveOffer) return false;
  return getRemainingDrawCooldown(side, moveCounts, cooldownUntilMove) === 0;
}

export function applyDrawRejectionCooldown(
  proposer: Color,
  moveCounts: MoveCountByColor,
  cooldownUntilMove: DrawCooldownState
): DrawCooldownState {
  return {
    ...cooldownUntilMove,
    [proposer]: moveCounts[proposer] + DRAW_OFFER_COOLDOWN_MOVES,
  };
}

export function createResignResult(resignedBy: Color): MatchResult {
  return {
    status: 'resign',
    winner: opponentOf(resignedBy),
    resignedBy,
  };
}

export function createAgreedDrawResult(): MatchResult {
  return {
    status: 'draw',
    reason: 'draw_agreement',
  };
}

export function mapMatchResultToOutcome(
  result: MatchResult,
  localPlayer: Color
): RankedOutcome {
  if (result.status === 'cancelled') {
    return 'cancelled';
  }
  if (
    result.status === 'checkmate' ||
    result.status === 'timeout' ||
    result.status === 'resign' ||
    result.status === 'disconnect_forfeit'
  ) {
    return result.winner === localPlayer ? 'win' : 'loss';
  }
  return 'draw';
}
