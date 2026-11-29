import type { Color, DrawReason, GameResult } from '../rules';

export type MatchResult =
  | GameResult
  | { status: 'resign'; winner: Color; resignedBy: Color }
  | { status: 'draw'; reason: DrawReason | 'draw_agreement' }
  | { status: 'disconnect_forfeit'; winner: Color; disconnectedSide: Color }
  | { status: 'cancelled'; reason: 'both_disconnected' };

export interface DrawOfferState {
  from: Color;
  remainingSec: number;
}

export interface DrawCooldownState {
  w: number;
  b: number;
}

export interface MoveCountByColor {
  w: number;
  b: number;
}

export interface ResignConfirmState {
  side: Color;
}
