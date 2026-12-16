import type { Square } from 'chess.js';
import type { Arrow, BoardMark } from '../board/Board';

/**
 * Where a step's board comes from: a FEN, moves (in normal notation) played from the
 * start position or from that FEN, or both. Writing openings as moves ("e4 e5 Nf3")
 * avoids hand-typed FEN mistakes.
 */
export interface Position {
  fen?: string;
  play?: string;
  /** Which side is at the bottom. Defaults to the side to move. */
  orientation?: 'w' | 'b';
}

export type Mark = BoardMark;

/** Read and look: text with an optional picture. */
export interface LearnStep extends Position {
  type: 'learn';
  text: string;
  arrows?: Arrow[];
  marks?: Mark[];
}

/** Click the right squares. Use `movesOf` to ask for every square a piece can move to. */
export interface SquaresStep extends Position {
  type: 'squares';
  text: string;
  answer?: Square[];
  movesOf?: Square;
}

/** "Collect the stars": move one piece to every star. The other side never moves. */
export interface StarsStep extends Position {
  type: 'stars';
  text: string;
  stars: Square[];
  /** The fewest moves that collect every star. Taking more than this is allowed. */
  par: number;
}

export type MoveGoal =
  /** Exact moves (UCI). The user plays the 1st, 3rd…; the app plays the replies. */
  | { kind: 'line'; moves: string[] }
  /** Any one of these moves (UCI). */
  | { kind: 'any'; moves: string[] }
  /** Any move that gives checkmate. */
  | { kind: 'mate' }
  /** Any move that gives check. */
  | { kind: 'check' };

/** Play the right move on the board. */
export interface MoveStep extends Position {
  type: 'move';
  text: string;
  goal: MoveGoal;
  hint?: string;
  success?: string;
  /** Set to false when the move teaches a rule (castling, en passant…), not the best move. */
  engineCheck?: boolean;
}

/** A multiple-choice question. */
export interface QuizStep extends Position {
  type: 'quiz';
  text: string;
  options: string[];
  answer: number;
  explain: string;
  arrows?: Arrow[];
  marks?: Mark[];
}

export type Step = LearnStep | SquaresStep | StarsStep | MoveStep | QuizStep;

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  steps: Step[];
}

export interface Section {
  id: string;
  number: number;
  title: string;
  icon: string;
  description: string;
  badge: string;
  lessons: Lesson[];
}

/** Steps fall into three phases: Learn → Try → Quiz. */
export function phaseOf(step: Step): 'Learn' | 'Try' | 'Quiz' {
  if (step.type === 'learn') return 'Learn';
  if (step.type === 'quiz') return 'Quiz';
  return 'Try';
}
