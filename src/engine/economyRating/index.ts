import type {
  PlayerEconomyState,
  RankedOutcome,
  RankedPayoutBreakdown,
  RankedStake,
} from './types';

export * from './types';

export const RANKED_STAKES: readonly RankedStake[] = [10, 20, 50, 100];
export const RATING_FLOOR = 100;
export const RATING_STEP = 10;
export const RANKED_FEE_RATE = 0.05;

export function createInitialEconomyState(): PlayerEconomyState {
  return {
    balance: 250,
    lockedAmount: 0,
    rating: 120,
    title: 'Pemain',
  };
}

/**
 * Pool = 2x stake. Fee = 5% of pool.
 * Win: pool - fee.
 * Loss: 0 returned (-stake net).
 * Draw: Math.floor((pool - fee) / 2).
 * Cancelled (both disconnect > 30s): 100% stake returned, fee 0, rating +0.
 */
export function calculateRankedPayout(
  stake: RankedStake,
  outcome: RankedOutcome
): RankedPayoutBreakdown {
  const pool = stake * 2;
  if (outcome === 'cancelled') {
    return {
      stake,
      pool,
      fee: 0,
      payout: stake,
      netCoins: 0,
      ratingDelta: 0,
    };
  }

  const fee = Math.floor(pool * RANKED_FEE_RATE);
  const netPool = pool - fee;

  if (outcome === 'win') {
    return {
      stake,
      pool,
      fee,
      payout: netPool,
      netCoins: netPool - stake,
      ratingDelta: RATING_STEP,
    };
  }

  if (outcome === 'loss') {
    return {
      stake,
      pool,
      fee,
      payout: 0,
      netCoins: -stake,
      ratingDelta: -RATING_STEP,
    };
  }

  // Draw: floor division of (pool - fee) / 2
  const drawPayout = Math.floor(netPool / 2);
  return {
    stake,
    pool,
    fee,
    payout: drawPayout,
    netCoins: drawPayout - stake,
    ratingDelta: 0,
  };
}

export function calculateNextRating(
  currentRating: number,
  outcome: RankedOutcome
): number {
  const delta =
    outcome === 'win'
      ? RATING_STEP
      : outcome === 'loss'
      ? -RATING_STEP
      : 0;
  return Math.max(RATING_FLOOR, currentRating + delta);
}

export function canAffordRankedStake(
  economy: PlayerEconomyState,
  stake: RankedStake
): boolean {
  return economy.lockedAmount === 0 && economy.balance >= stake;
}

export function lockStakeBalance(
  economy: PlayerEconomyState,
  stake: RankedStake
): PlayerEconomyState {
  if (!canAffordRankedStake(economy, stake)) return economy;
  return {
    ...economy,
    balance: economy.balance - stake,
    lockedAmount: stake,
  };
}

export function releaseLockedStakeOnCancel(
  economy: PlayerEconomyState
): PlayerEconomyState {
  if (economy.lockedAmount === 0) return economy;
  return {
    ...economy,
    balance: economy.balance + economy.lockedAmount,
    lockedAmount: 0,
  };
}

export function settleRankedMatchEconomy(
  economy: PlayerEconomyState,
  stake: RankedStake,
  outcome: RankedOutcome
): { economy: PlayerEconomyState; breakdown: RankedPayoutBreakdown } {
  const breakdown = calculateRankedPayout(stake, outcome);
  const nextRating = calculateNextRating(economy.rating, outcome);

  return {
    economy: {
      ...economy,
      balance: economy.balance + breakdown.payout,
      lockedAmount: 0,
      rating: nextRating,
    },
    breakdown,
  };
}

export function settleOnlineMatchEconomy(
  economy: PlayerEconomyState,
  mode: 'casual' | 'ranked',
  stake: RankedStake,
  outcome: RankedOutcome
): { economy: PlayerEconomyState; breakdown: RankedPayoutBreakdown } {
  if (mode === 'casual') {
    const nextRating = calculateNextRating(economy.rating, outcome);
    const ratingDelta = nextRating - economy.rating;
    return {
      economy: {
        ...economy,
        lockedAmount: 0,
        rating: nextRating,
      },
      breakdown: {
        stake: 0,
        pool: 0,
        fee: 0,
        payout: 0,
        netCoins: 0,
        ratingDelta,
      },
    };
  }

  return settleRankedMatchEconomy(economy, stake, outcome);
}
