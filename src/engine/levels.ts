import { Chess } from 'chess.js';
import type { AnalyseOptions, Engine } from './engine';

export interface RobotLevel {
  level: number;
  name: string;
  description: string;
  /** Chance (0 to 1) that the robot plays a random legal move instead of thinking. */
  randomChance: number;
  search: AnalyseOptions;
}

/**
 * 8 levels. Even Stockfish's weakest setting beats most beginners, so the lowest
 * levels also play some random moves, which leaves mistakes for a new player to punish.
 */
export const LEVELS: RobotLevel[] = [
  { level: 1, name: 'Pawn', description: 'Just learned the moves. Often gives pieces away.', randomChance: 0.5, search: { skill: 0, depth: 1 } },
  { level: 2, name: 'Knight', description: 'Knows the basics but still makes big mistakes.', randomChance: 0.3, search: { skill: 0, depth: 2 } },
  { level: 3, name: 'Bishop', description: 'A casual club newcomer.', randomChance: 0.15, search: { skill: 2, depth: 3 } },
  { level: 4, name: 'Rook', description: 'Spots simple tactics.', randomChance: 0.05, search: { skill: 5, depth: 5 } },
  { level: 5, name: 'Queen', description: 'A solid club player. The Academy graduation level.', randomChance: 0, search: { skill: 8, depth: 8 } },
  { level: 6, name: 'King', description: 'A strong club player.', randomChance: 0, search: { skill: 12, depth: 10 } },
  { level: 7, name: 'Master', description: 'Master strength. Punishes every mistake.', randomChance: 0, search: { skill: 16, movetime: 800 } },
  { level: 8, name: 'Grandmaster', description: 'Full strength. Good luck!', randomChance: 0, search: { skill: 20, movetime: 1500 } },
];

/** Picks the robot's move (UCI format, e.g. "e7e5" or "a2a1q"). `random` can be replaced in tests. */
export async function chooseRobotMove(
  engine: Engine,
  fen: string,
  level: RobotLevel,
  random: () => number = Math.random,
): Promise<string | null> {
  const moves = new Chess(fen).moves({ verbose: true });
  if (moves.length === 0) return null;
  if (random() < level.randomChance) {
    const m = moves[Math.floor(random() * moves.length)];
    return m.from + m.to + (m.promotion ?? '');
  }
  const a = await engine.analyse(fen, level.search);
  return a.bestMove;
}
