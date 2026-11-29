import { FILES, RANKS } from '../rules';
import type { Color, LegalMove } from '../rules';

export function moveToUci(move: LegalMove): string {
  return `${FILES[move.from.col]}${RANKS[move.from.row]}${FILES[move.to.col]}${RANKS[move.to.row]}`;
}

/**
 * Opening Book khusus Bot WNI (10 langkah pertama):
 * Mengutamakan pembukaan tajam, gambit/jebakan (King's Gambit, Evans Gambit,
 * Smith-Morra, Danish, Wing Gambit, Latvian, Englund, Budapest, Albin, Stafford)
 * serta langkah unorthodox/ekstrem (h4/a4/g4/a3/h3, Na3/Nh3).
 */
const WNI_BOOK_LINES: Record<string, string[]> = {
  // === BOT WNI SEBAGAI PUTIH ===
  '': ['e2e4', 'd2d4', 'h2h4', 'g2g4', 'b2b4', 'a2a4', 'b1a3', 'g1h3', 'a2a3', 'h2h3'],

  // King's Gambit, Danish Gambit, Evans Gambit, Fried Liver, Halloween Gambit
  'e2e4 e7e5': ['f2f4', 'd2d4', 'f1c4', 'g1f3'],
  'e2e4 e7e5 f2f4 e5f4': ['g1f3', 'f1c4', 'h2h4', 'b1c3'], // King's Gambit Accepted: sharp!
  'e2e4 e7e5 f2f4 f8c5': ['g1f3', 'f4e5', 'b2b4'],
  'e2e4 e7e5 f2f4 d7d5': ['e4d5', 'g1f3'], // Falkbeer Countergambit
  'e2e4 e7e5 d2d4 e5d4': ['c2c3', 'f1c4'], // Danish Gambit!
  'e2e4 e7e5 d2d4 e5d4 c2c3 d4c3': ['f1c4', 'b1c3'],
  'e2e4 e7e5 g1f3 b8c6': ['f1c4', 'd2d4', 'b1c3'],
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5': ['b2b4'], // Evans Gambit!
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4': ['c2c3', 'd2d4'],
  'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6': ['f3g5', 'd2d4'], // Fried Liver / Knight Attack!
  'e2e4 e7e5 g1f3 b8c6 b1c3 g8f6': ['f3e5'], // Halloween Gambit!

  // Smith-Morra Gambit & Wing Gambit vs Sicilian
  'e2e4 c7c5': ['d2d4', 'b2b4', 'f2f4', 'b1a3'],
  'e2e4 c7c5 d2d4 c5d4': ['c2c3', 'g1f3'], // Smith-Morra Gambit!
  'e2e4 c7c5 d2d4 c5d4 c2c3 d4c3': ['b1c3'],
  'e2e4 c7c5 b2b4 c5b4': ['a2a3', 'd2d4'], // Wing Gambit!

  // Milner-Barry / Wing vs French & Caro
  'e2e4 e7e6': ['d2d4', 'b2b4', 'h2h4', 'e4e5'],
  'e2e4 e7e6 d2d4 d7d5': ['e4e5', 'b1c3', 'c2c4'],
  'e2e4 c7c6': ['d2d4', 'c2c4', 'h2h4', 'g2g4'],

  // Blackmar-Diemer Gambit vs 1...d5
  'd2d4 d7d5': ['e2e4', 'c2c4', 'h2h4'],
  'd2d4 d7d5 e2e4 d5e4': ['b1c3', 'f2f3'], // Blackmar-Diemer!
  'd2d4 g8f6': ['c2c4', 'g2g4', 'h2h4', 'b1c3'],

  // === BOT WNI SEBAGAI HITAM ===
  'e2e4': ['e7e5', 'c7c5', 'g7g5', 'h7h5', 'b8a6', 'a7a6'],
  'e2e4 g1f3': ['f7f5', 'd7d5'],
  // Latvian Gambit (f5!), Elephant Gambit (d5!), Stafford-style (Nf6)
  'e2e4 e7e5 g1f3': ['f7f5', 'd7d5', 'g8f6', 'b8c6'],
  'e2e4 e7e5 g1f3 f7f5': ['f5e4', 'b8c6', 'd7d6'],
  'e2e4 e7e5 g1f3 d7d5': ['e5e4', 'f8d6'], // Elephant Gambit
  'e2e4 e7e5 g1f3 g8f6 f3e5': ['b8c6'], // Stafford Gambit!
  'e2e4 e7e5 g1f3 g8f6 f3e5 b8c6 e5c6': ['d7c6'],
  'e2e4 e7e5 g1f3 b8c6 f1c4': ['f7f5', 'g8f6', 'f8c5'], // Rousseau Gambit (f5!) / Traxler
  'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5': ['f8c5'], // Traxler Counterattack!!
  'e2e4 e7e5 f1c4': ['f7f5', 'b7b5', 'g8f6'],
  'e2e4 e7e5 d2d4': ['e5d4', 'f7f5'],
  'e2e4 e7e5 f2f4': ['d7d5', 'e5f4'], // Falkbeer Countergambit vs King's Gambit!

  // Sicilian sharp Dragon / Najdorf / Kalashnikov / Wing counter
  'e2e4 c7c5 g1f3': ['b8c6', 'd7d6', 'a7a6', 'e7e6'],
  'e2e4 c7c5 d2d4': ['c5d4', 'b8c6'],
  'e2e4 c7c5 c2c3': ['d7d5', 'g8f6'],

  // vs 1. d4: Englund Gambit, Budapest Gambit, Albin Countergambit, Benko Gambit, Dutch
  'd2d4': ['e7e5', 'g8f6', 'd7d5', 'f7f5', 'b7b5', 'h7h5'],
  'd2d4 e7e5 d4e5': ['b8c6', 'd7d6', 'f7f6'], // Englund Gambit
  'd2d4 e7e5 d4e5 b8c6 g1f3': ['d8e7', 'f7f6'], // Englund Queen trap!
  'd2d4 e7e5 d4e5 b8c6 g1f3 d8e7 c1f4': ['e7b4'], // Englund Trap fork!
  'd2d4 g8f6 c2c4': ['e7e5', 'c7c5', 'g7g6'], // Budapest Gambit / Benoni
  'd2d4 g8f6 c2c4 e7e5 d4e5': ['f6g4', 'f6e4'], // Budapest Fajarowicz / Adler
  'd2d4 g8f6 c2c4 c7c5 d4d5': ['b7b5'], // Benko Gambit!
  'd2d4 d7d5 c2c4': ['e7e5', 'c7c5'], // Albin Countergambit!
  'd2d4 d7d5 c2c4 e7e5 d4e5': ['d5d4'], // Lasker Trap line!

  // vs Flank openings
  'c2c4': ['e7e5', 'b7b5', 'f7f5', 'g8h6', 'h7h5'],
  'g1f3': ['d7d5', 'f7f5', 'g7g5', 'b8a6', 'h7h5'],
  'b2b3': ['e7e5', 'd7d5', 'h7h5'],
};

const WNI_UNORTHODOX_POOL: Record<Color, string[]> = {
  w: ['h2h4', 'a2a4', 'g2g4', 'a2a3', 'h2h3', 'b1a3', 'g1h3', 'b2b4', 'f2f4'],
  b: ['h7h5', 'a7a5', 'g7g5', 'a7a6', 'h7h6', 'b8a6', 'g8h6', 'b7b5', 'f7f5'],
};

export function pickWniBookCandidates(
  moveHistoryUci: string[],
  legalMoves: LegalMove[],
  botColor: Color,
  fullmoveNumber: number
): LegalMove[] {
  if (fullmoveNumber > 10 || legalMoves.length === 0) return [];

  const key = moveHistoryUci.join(' ');
  const exactBook = WNI_BOOK_LINES[key];
  if (exactBook && exactBook.length > 0) {
    const matches = legalMoves.filter((m) => exactBook.includes(moveToUci(m)));
    if (matches.length > 0) return matches;
  }

  // Within first 6 moves, keep unorthodox flank/gambit moves available
  // (filtered by search safety in search.ts so WNI stays 1800-2000+ without free blunders)
  if (fullmoveNumber <= 6) {
    const pool = WNI_UNORTHODOX_POOL[botColor];
    const spicyMatches = legalMoves.filter((m) => pool.includes(moveToUci(m)));
    if (spicyMatches.length > 0 && Math.random() < 0.48) {
      return spicyMatches;
    }
  }

  return [];
}
