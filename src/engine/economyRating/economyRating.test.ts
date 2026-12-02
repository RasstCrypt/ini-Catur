import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapMatchResultToOutcome } from '../matchState';
import {
  RATING_FLOOR,
  calculateNextRating,
  calculateRankedPayout,
  canAffordRankedStake,
  createInitialEconomyState,
  lockStakeBalance,
  releaseLockedStakeOnCancel,
  settleOnlineMatchEconomy,
} from './index';

describe('economy, rating, and outcome mapping engine', () => {
  it('calculates ranked payouts with 5% pool fee, floor division on draws, and 100% refund on cancel', () => {
    const win100 = calculateRankedPayout(100, 'win');
    assert.deepEqual(win100, {
      stake: 100,
      pool: 200,
      fee: 10,
      payout: 190,
      netCoins: 90,
      ratingDelta: 10,
    });

    const loss50 = calculateRankedPayout(50, 'loss');
    assert.deepEqual(loss50, {
      stake: 50,
      pool: 100,
      fee: 5,
      payout: 0,
      netCoins: -50,
      ratingDelta: -10,
    });

    // Stake 10 -> pool 20, fee 1, netPool 19 -> Math.floor(19 / 2) = 9
    const draw10 = calculateRankedPayout(10, 'draw');
    assert.deepEqual(draw10, {
      stake: 10,
      pool: 20,
      fee: 1,
      payout: 9,
      netCoins: -1,
      ratingDelta: 0,
    });

    const cancelled20 = calculateRankedPayout(20, 'cancelled');
    assert.deepEqual(cancelled20, {
      stake: 20,
      pool: 40,
      fee: 0,
      payout: 20,
      netCoins: 0,
      ratingDelta: 0,
    });
  });

  it('clamps rating changes at RATING_FLOOR', () => {
    assert.equal(calculateNextRating(120, 'win'), 130);
    assert.equal(calculateNextRating(120, 'draw'), 120);
    assert.equal(calculateNextRating(120, 'cancelled'), 120);
    assert.equal(calculateNextRating(105, 'loss'), RATING_FLOOR);
    assert.equal(calculateNextRating(RATING_FLOOR, 'loss'), RATING_FLOOR);
  });

  it('locks and releases stakes safely without double-locking or overspending', () => {
    const initial = createInitialEconomyState(); // balance 250, locked 0
    assert.equal(canAffordRankedStake(initial, 100), true);

    const locked = lockStakeBalance(initial, 100);
    assert.equal(locked.balance, 150);
    assert.equal(locked.lockedAmount, 100);
    assert.equal(canAffordRankedStake(locked, 10), false);

    // Second lock is a no-op while stake is already locked
    assert.deepEqual(lockStakeBalance(locked, 20), locked);

    const released = releaseLockedStakeOnCancel(locked);
    assert.equal(released.balance, 250);
    assert.equal(released.lockedAmount, 0);
  });

  it('settles casual and ranked matches accurately', () => {
    const base = { ...createInitialEconomyState(), balance: 100, lockedAmount: 50, rating: 1000 };

    const casualWin = settleOnlineMatchEconomy(base, 'casual', 50, 'win');
    assert.equal(casualWin.economy.balance, 100);
    assert.equal(casualWin.economy.lockedAmount, 0);
    assert.equal(casualWin.economy.rating, 1010);
    assert.equal(casualWin.breakdown.payout, 0);
    assert.equal(casualWin.breakdown.ratingDelta, 10);

    const rankedWin = settleOnlineMatchEconomy(base, 'ranked', 50, 'win');
    assert.equal(rankedWin.economy.balance, 195);
    assert.equal(rankedWin.economy.lockedAmount, 0);
    assert.equal(rankedWin.economy.rating, 1010);
    assert.equal(rankedWin.breakdown.payout, 95);
  });

  it('maps MatchResult variants to RankedOutcome consistently', () => {
    assert.equal(mapMatchResultToOutcome({ status: 'cancelled', reason: 'both_disconnected' }, 'w'), 'cancelled');
    assert.equal(mapMatchResultToOutcome({ status: 'draw', reason: 'stalemate' }, 'w'), 'draw');
    assert.equal(mapMatchResultToOutcome({ status: 'checkmate', winner: 'w' }, 'w'), 'win');
    assert.equal(mapMatchResultToOutcome({ status: 'checkmate', winner: 'w' }, 'b'), 'loss');
    assert.equal(mapMatchResultToOutcome({ status: 'timeout', winner: 'b' }, 'b'), 'win');
    assert.equal(
      mapMatchResultToOutcome({ status: 'resign', winner: 'w', resignedBy: 'b' }, 'b'),
      'loss'
    );
    assert.equal(
      mapMatchResultToOutcome(
        { status: 'disconnect_forfeit', winner: 'w', disconnectedSide: 'b' },
        'w'
      ),
      'win'
    );
  });
});
