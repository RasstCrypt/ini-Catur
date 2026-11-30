import type { Color, GameState, LegalMove, PromotionPieceType } from '../rules';

export type OnlineMatchMode = 'casual' | 'ranked';

export type GameMode = 'local_1v1' | 'vs_ai' | 'friends' | 'casual' | 'ranked';

export type BotLevel = 'easy' | 'medium' | 'hard' | 'wni';

export interface BotProfile {
  id: BotLevel;
  name: string;
  nickname: string;
  emoji: string;
  eloFeel: string;
  description: string;
}

export interface AiSearchOptions {
  level: BotLevel;
  moveHistoryUci: string[];
  maxThinkMs?: number;
}

export interface AiMoveChoice {
  move: LegalMove;
  promotion: PromotionPieceType;
  fromBook?: boolean;
}

export interface AiWorkerRequest {
  requestId: number;
  state: GameState;
  options: AiSearchOptions;
}

export interface AiWorkerResponse {
  requestId: number;
  choice: AiMoveChoice | null;
  error?: string;
}

export interface AiDrawEvalInput {
  state: GameState;
  botColor: Color;
  level: BotLevel;
}
