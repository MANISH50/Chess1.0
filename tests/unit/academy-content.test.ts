import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { SECTIONS, THEME_LESSON, findLesson } from '../../src/training/academy';
import { fewestMovesForStars, judgeMove, lessonChess, resolveFen, squaresAnswer, uciOf } from '../../src/training/rules';
import type { Step } from '../../src/training/types';

const allLessons = SECTIONS.flatMap((s) => s.lessons);
const allSteps: { where: string; step: Step }[] = SECTIONS.flatMap((s) =>
  s.lessons.flatMap((l) => l.steps.map((step, i) => ({ where: `${l.id} step ${i + 1}`, step }))),
);
const SQUARE = /^[a-h][1-8]$/;

const hasBothKings = (fen: string) => fen.split(' ')[0].includes('K') && fen.split(' ')[0].includes('k');

describe('Academy structure', () => {
  it('has 8 sections and about 40+ lessons, with unique ids', () => {
    expect(SECTIONS).toHaveLength(8);
    expect(SECTIONS.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(allLessons.length).toBeGreaterThanOrEqual(40);
    const ids = allLessons.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every lesson has steps, and every step has text', () => {
    for (const l of allLessons) expect(l.steps.length, l.id).toBeGreaterThan(0);
    for (const { where, step } of allSteps) expect(step.text.trim(), where).not.toBe('');
  });

  it('every Game Review theme points to a real lesson', () => {
    for (const id of Object.values(THEME_LESSON)) expect(findLesson(id), id).not.toBeNull();
  });
});

describe('Academy positions and answers', () => {
  it.each(allSteps)('$where', ({ where, step }) => {
    const fen = resolveFen(step); // throws on an illegal "play" move
    if (hasBothKings(fen)) expect(() => new Chess(fen), `${where}: not a legal position`).not.toThrow();

    switch (step.type) {
      case 'squares': {
        const answer = squaresAnswer(step);
        expect(answer.length, where).toBeGreaterThan(0);
        for (const sq of answer) expect(sq, where).toMatch(SQUARE);
        break;
      }
      case 'stars': {
        const chess = lessonChess(fen);
        const pieces = chess.board().flat().filter((p) => p && p.color === chess.turn());
        expect(pieces, `${where}: needs exactly one piece to move`).toHaveLength(1);
        for (const s of step.stars) expect(chess.get(s), `${where}: star on an occupied square`).toBeFalsy();
        expect(fewestMovesForStars(fen, pieces[0]!.square, step.stars), where).toBe(step.par);
        break;
      }
      case 'quiz':
        expect(step.options.length, where).toBeGreaterThanOrEqual(2);
        expect(step.answer, where).toBeLessThan(step.options.length);
        break;
      case 'move': {
        const chess = lessonChess(fen);
        const { goal } = step;
        if (goal.kind === 'line') {
          for (let i = 0; i < goal.moves.length; i++) {
            const uci = goal.moves[i];
            expect(judgeMove(chess, goal, i, uci)).toBe(true);
            expect(() => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }), `${where}: ${uci}`).not.toThrow();
          }
          expect(goal.moves.length % 2, `${where}: a line must end with the user's move`).toBe(1);
        } else if (goal.kind === 'any') {
          const legal = chess.moves({ verbose: true }).map(uciOf);
          for (const m of goal.moves) expect(legal, `${where}: ${m} is not legal`).toContain(m);
        } else {
          const solutions = chess.moves({ verbose: true }).filter((m) => judgeMove(chess, goal, 0, uciOf(m)));
          expect(solutions.length, `${where}: no move reaches the goal "${goal.kind}"`).toBeGreaterThan(0);
        }
        break;
      }
      case 'learn':
        break;
    }
  });
});

describe('lesson rules', () => {
  it('judges mate and check goals by the position, not a fixed answer', () => {
    const c = lessonChess('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1');
    expect(judgeMove(c, { kind: 'mate' }, 0, 'g1g7')).toBe(true);
    expect(judgeMove(c, { kind: 'mate' }, 0, 'g1g2')).toBe(false);
    expect(judgeMove(c, { kind: 'check' }, 0, 'g1g8')).toBe(true);
    expect(judgeMove(c, { kind: 'check' }, 0, 'h9h9')).toBe(false);
  });

  it('finds the fewest moves to collect stars', () => {
    expect(fewestMovesForStars('8/8/8/8/8/8/8/R7 w - - 0 1', 'a1', ['a5', 'e5', 'e8'])).toBe(3);
    expect(fewestMovesForStars('8/8/8/8/8/8/8/R7 w - - 0 1', 'a1', ['h8'])).toBe(2);
  });

  it('lists every square a piece can reach', () => {
    expect(squaresAnswer({ type: 'squares', text: '', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', movesOf: 'd4' })).toEqual(
      ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'],
    );
  });
});
