import type { OnlineMatchMode } from '../../engine/ai';
import type { RankedStake, RankedTimeControlId } from '../../engine/economyRating';
import type { Color } from '../../engine/rules';

export type MatchmakingPhase =
  | 'idle'
  | 'searching'
  | 'timeout_options'
  | 'disconnected_aborted'
  | 'vs_screen'
  | 'in_game';

export interface RankedOpponent {
  name: string;
  rating: number;
  title: string;
}

export interface RankedMatchSession {
  onlineMode: OnlineMatchMode;
  phase: MatchmakingPhase;
  stake: RankedStake;
  timeMode: RankedTimeControlId;
  elapsedSec: number;
  ratingRange: 100 | 200 | 300;
  vsCountdownSec: number;
  opponent: RankedOpponent | null;
  localColor: Color;
  abortNotice: string | null;
}
