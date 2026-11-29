import type { Board, PieceType, TimeControlConfig, TimeControlId } from './types';

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PROMOTION_OPTIONS: { type: 'q' | 'r' | 'b' | 'n'; label: string }[] = [
  { type: 'q', label: 'Menteri' },
  { type: 'r', label: 'Benteng' },
  { type: 'b', label: 'Gajah' },
  { type: 'n', label: 'Kuda' },
];

export const TIME_CONTROLS: Record<TimeControlId, TimeControlConfig> = {
  '10+2': {
    id: '10+2',
    label: '10+2',
    initialMs: 10 * 60 * 1000,
    incrementMs: 2000,
  },
  '5+2': {
    id: '5+2',
    label: '5+2',
    initialMs: 5 * 60 * 1000,
    incrementMs: 2000,
  },
  '3+2': {
    id: '3+2',
    label: '3+2',
    initialMs: 3 * 60 * 1000,
    incrementMs: 2000,
  },
  unlimited: {
    id: 'unlimited',
    label: 'Tanpa Batas',
    initialMs: null,
    incrementMs: 0,
  },
};

export function createInitialBoard(): Board {
  const backRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let col = 0; col < 8; col++) {
    board[0][col] = { color: 'b', type: backRank[col] };
    board[1][col] = { color: 'b', type: 'p' };
    board[6][col] = { color: 'w', type: 'p' };
    board[7][col] = { color: 'w', type: backRank[col] };
  }

  return board;
}
