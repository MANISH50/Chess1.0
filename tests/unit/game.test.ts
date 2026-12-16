import { describe, expect, it } from 'vitest';
import { ChessGame, describeResult, type MoveInput } from '../../src/core/game';

const play = (g: ChessGame, moves: string[]) => {
  for (const m of moves) {
    const input: MoveInput = { from: m.slice(0, 2) as MoveInput['from'], to: m.slice(2, 4) as MoveInput['to'] };
    if (m.length === 5) input.promotion = m[4] as MoveInput['promotion'];
    expect(g.move(input), `move ${m}`).not.toBeNull();
  }
};

describe('ChessGame', () => {
  it('starts with White to move and 20 legal moves', () => {
    const g = new ChessGame();
    expect(g.turn).toBe('w');
    expect(g.legalTargets('e2').sort()).toEqual(['e3', 'e4']);
    expect(g.legalTargets('g1').sort()).toEqual(['f3', 'h3']);
    expect(g.result()).toBeNull();
  });

  it('rejects illegal moves without changing the position', () => {
    const g = new ChessGame();
    const before = g.fen;
    expect(g.move({ from: 'e2', to: 'e5' })).toBeNull();
    expect(g.move({ from: 'e7', to: 'e5' })).toBeNull(); // not Black's turn
    expect(g.fen).toBe(before);
  });

  it("detects Scholar's mate as checkmate for White", () => {
    const g = new ChessGame();
    play(g, ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']);
    expect(g.result()).toEqual({ reason: 'checkmate', winner: 'w' });
    expect(describeResult(g.result()!)).toBe('White wins by checkmate');
    expect(g.legalTargets('e5')).toEqual([]);
    expect(g.move({ from: 'a7', to: 'a6' })).toBeNull();
  });

  it('reports the checked king square', () => {
    const g = new ChessGame();
    play(g, ['e2e4', 'f7f6', 'd2d4', 'g7g5', 'd1h5']);
    expect(g.inCheck()).toBe(true);
    expect(g.checkedKingSquare()).toBe('e8');
  });

  it('detects stalemate', () => {
    const g = new ChessGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(g.result()).toEqual({ reason: 'stalemate', winner: null });
  });

  it('knows when a pawn move needs a promotion choice and promotes to the chosen piece', () => {
    const g = new ChessGame('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    expect(g.needsPromotion('a7', 'a8')).toBe(true);
    expect(g.needsPromotion('a1', 'a2')).toBe(false);
    g.move({ from: 'a7', to: 'a8', promotion: 'n' });
    expect(g.pieceAt('a8')).toEqual({ type: 'n', color: 'w' });
  });

  it('allows castling and en passant', () => {
    const g = new ChessGame();
    play(g, ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6', 'a6a5', 'g1f3', 'a5a4', 'f1e2', 'a4a3', 'e1g1']);
    expect(g.pieceAt('d5')).toBeNull(); // captured en passant
    expect(g.pieceAt('g1')).toEqual({ type: 'k', color: 'w' });
    expect(g.pieceAt('f1')).toEqual({ type: 'r', color: 'w' });
  });

  it('handles resign, draw by agreement, and undo cancels them', () => {
    const g = new ChessGame();
    play(g, ['e2e4']);
    g.resign('b');
    expect(g.result()).toEqual({ reason: 'resign', winner: 'w' });
    g.undo();
    expect(g.result()).toBeNull();
    expect(g.history).toHaveLength(0);
    g.agreeDraw();
    expect(describeResult(g.result()!)).toBe('Draw by agreement');
  });

  it('timeout: the opponent wins, unless they only have a king', () => {
    const g = new ChessGame();
    g.timeout('w');
    expect(g.result()).toEqual({ reason: 'timeout', winner: 'b' });
    const bare = new ChessGame('8/8/8/8/8/5k2/8/K6Q w - - 0 1');
    bare.timeout('w');
    expect(bare.result()).toEqual({ reason: 'timeout', winner: null });
  });

  it('detects threefold repetition', () => {
    const g = new ChessGame();
    play(g, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']);
    expect(g.result()).toEqual({ reason: 'threefold', winner: null });
  });

  it('exports PGN with the result', () => {
    const g = new ChessGame();
    play(g, ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    const pgn = g.pgn({ White: 'Player 1', Black: 'Player 2' });
    expect(pgn).toContain('[White "Player 1"]');
    expect(pgn).toContain('[Result "0-1"]');
    expect(pgn).toContain('1. f3 e5 2. g4 Qh4#');
  });
});
