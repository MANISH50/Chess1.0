import { Chess, type Square } from 'chess.js';
import type { MoveGoal, Position, SquaresStep } from './types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * A chess.js board that also accepts lesson positions without kings
 * (e.g. a lone rook collecting stars).
 */
export function lessonChess(fen: string): Chess {
  return new Chess(fen, { skipValidation: true });
}

/** Works out the FEN for a step's position. Throws if a move in `play` is illegal. */
export function resolveFen(p: Position): string {
  const chess = lessonChess(p.fen ?? START_FEN);
  if (p.play) {
    for (const san of p.play.trim().split(/\s+/)) {
      chess.move(san); // throws on an illegal move, which the content tests catch
    }
  }
  return chess.fen();
}

export const uciOf = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');

/** The squares a SquaresStep wants clicked. */
export function squaresAnswer(step: SquaresStep): Square[] {
  if (step.movesOf) {
    const chess = lessonChess(resolveFen(step));
    const piece = chess.get(step.movesOf);
    if (piece && piece.color !== chess.turn()) chess.setTurn(piece.color);
    return [...new Set(chess.moves({ square: step.movesOf, verbose: true }).map((m) => m.to))].sort();
  }
  return [...(step.answer ?? [])].sort();
}

/**
 * Judges a move for a MoveStep. `chess` is the position before the move and `ply`
 * how many moves of a "line" goal are already played.
 */
export function judgeMove(chess: Chess, goal: MoveGoal, ply: number, uci: string): boolean {
  switch (goal.kind) {
    case 'line':
      return goal.moves[ply] === uci;
    case 'any':
      return goal.moves.includes(uci);
    case 'mate':
    case 'check': {
      const copy = lessonChess(chess.fen());
      try {
        copy.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      } catch {
        return false;
      }
      return goal.kind === 'mate' ? copy.isCheckmate() : copy.inCheck();
    }
  }
}

/** One correct answer for a MoveStep, used for "Show me" after a few wrong tries. */
export function exampleAnswer(chess: Chess, goal: MoveGoal, ply: number): string | null {
  if (goal.kind === 'line') return goal.moves[ply] ?? null;
  if (goal.kind === 'any') return goal.moves[0] ?? null;
  for (const m of chess.moves({ verbose: true })) {
    if (judgeMove(chess, goal, 0, uciOf(m))) return uciOf(m);
  }
  return null;
}

/** The fewest moves for `square`'s piece to visit every star (breadth-first search, other side never moves). */
/** The shortest route (the squares the piece visits) that collects every star, or null. */
export function starsRoute(fen: string, from: Square, stars: Square[]): Square[] | null {
  const start = lessonChess(fen);
  const piece = start.get(from);
  if (!piece) return null;
  type Node = { sq: Square; left: string; path: Square[] };
  const key = (n: Node) => `${n.sq}|${n.left}`;
  const first: Node = { sq: from, left: [...stars].sort().join(','), path: [] };
  const queue: Node[] = [first];
  const seen = new Set([key(first)]);
  while (queue.length) {
    const n = queue.shift()!;
    if (!n.left) return n.path;
    if (n.path.length > 12) return null;
    // Put the piece on its current square to list its moves.
    const board = lessonChess(fen);
    board.remove(from);
    board.put(piece, n.sq);
    board.setTurn(piece.color);
    for (const m of board.moves({ square: n.sq, verbose: true })) {
      const left = n.left
        .split(',')
        .filter((x) => x && x !== m.to)
        .join(',');
      const next = { sq: m.to, left, path: [...n.path, m.to] };
      if (!seen.has(key(next))) {
        seen.add(key(next));
        queue.push(next);
      }
    }
  }
  return null;
}

/** The fewest moves that collect every star, or null if they cannot all be reached. */
export function fewestMovesForStars(fen: string, from: Square, stars: Square[]): number | null {
  return starsRoute(fen, from, stars)?.length ?? null;
}
