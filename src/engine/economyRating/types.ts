export type RankedStake = 10 | 20 | 50 | 100;

export type RankedTimeControlId = '10+2' | '5+2' | '3+2';

export type RankedOutcome = 'win' | 'loss' | 'draw' | 'cancelled';

export interface PlayerEconomyState {
  balance: number;
  lockedAmount: number;
  rating: number;
  title: string;
}

export interface RankedPayoutBreakdown {
  stake: RankedStake;
  pool: number;
  fee: number;
  payout: number;
  netCoins: number;
  ratingDelta: number;
}
