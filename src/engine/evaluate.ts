import { Chess } from 'chess.js';
import type { Analysis, Engine, Score } from './engine';

export type MoveRating = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export const RATING_INFO: Record<MoveRating, { label: string; symbol: string }> = {
  best: { label: 'Best', symbol: '★' },
  good: { label: 'Good', symbol: '✓' },
  inaccuracy: { label: 'Inaccuracy', symbol: '?!' },
  mistake: { label: 'Mistake', symbol: '?' },
  blunder: { label: 'Blunder', symbol: '??' },
};

/** Turns a score into centipawns (1 pawn = 100). A forced mate counts as a huge number. */
export function scoreToCp(s: Score): number {
  if (s.type === 'cp') return s.value;
  if (s.value > 0) return 10_000 - s.value * 10;
  return -10_000 - s.value * 10; // value <= 0: being mated (0 = mated now)
}

/** Chance to win, 0 to 100, for the side the score belongs to (the curve used by many chess sites). */
export function winPercent(s: Score): number {
  const cp = Math.max(-1000, Math.min(1000, scoreToCp(s)));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

/**
 * Rates a move by how much it lowered the mover's chance to win.
 * `before` is the best-play score before the move (mover's view);
 * `after` is the score after the move (opponent's view, because it is then their turn).
 */
export function rateMove(played: string, best: string | null, before: Score, after: Score): MoveRating {
  const drop = winPercent(before) - (100 - winPercent(after));
  if (played === best || drop < 2) return 'best';
  if (drop < 10) return 'good';
  if (drop < 20) return 'inaccuracy';
  if (drop < 30) return 'mistake';
  return 'blunder';
}

/** Analyses a position; finished games (mate, stalemate, draws) are scored without the engine. */
export async function analysePosition(engine: Engine, fen: string, depth: number): Promise<Analysis> {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { bestMove: null, score: { type: 'mate', value: 0 }, lines: [] };
  if (c.isGameOver()) return { bestMove: null, score: { type: 'cp', value: 0 }, lines: [] };
  return engine.analyse(fen, { depth });
}

/** "+1.4", "-0.3" or "M3" (mate in 3), always from White's point of view. */
export function formatScore(s: Score, sideToMove: 'w' | 'b'): string {
  const sign = sideToMove === 'w' ? 1 : -1;
  if (s.type === 'mate') {
    const v = s.value * sign;
    return v === 0 ? '#' : `${v > 0 ? '' : '-'}M${Math.abs(v)}`;
  }
  const v = (s.value * sign) / 100;
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}
