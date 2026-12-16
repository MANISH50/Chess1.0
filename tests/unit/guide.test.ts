import { describe, expect, it } from 'vitest';
import { explainMove, findThreats, formatLine, mistakeTheme, pvToSan } from '../../src/guide/guide';

describe('findThreats', () => {
  it("warns about Scholar's mate", () => {
    // 1.e4 e5 2.Bc4 Nc6 3.Qh5 — Black to move, White threatens Qxf7#.
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
    const threats = findThreats(fen, 'b');
    expect(threats[0]).toMatchObject({ kind: 'mate', from: 'h5', to: 'f7' });
    expect(threats[0].text).toContain('Qxf7#');
  });

  it('finds a hanging piece and the cheapest attacker', () => {
    // White knight on e5 attacked by the d6 pawn and not defended.
    const fen = 'rnbqkbnr/ppp2ppp/3p4/4N3/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 3';
    const threats = findThreats(fen, 'w');
    expect(threats).toHaveLength(1);
    expect(threats[0]).toMatchObject({ kind: 'piece', from: 'd6', to: 'e5' });
    expect(threats[0].text).toBe('Your knight on e5 is under attack by the pawn on d6.');
  });

  it('finds nothing in the starting position', () => {
    expect(findThreats('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'w')).toEqual([]);
  });
});

describe('explainMove', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  it('explains simple opening moves', () => {
    expect(explainMove(start, 'e2e4')).toBe('Takes space in the centre.');
    expect(explainMove(start, 'g1f3')).toMatch(/^Develops your knight/);
  });

  it('explains checkmate and forced mates', () => {
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    expect(explainMove(fen, 'h5f7')).toBe('Checkmate! This move wins the game.');
    expect(explainMove(start, 'e2e4', { type: 'mate', value: 3 })).toBe('This starts a forced checkmate in 3 moves.');
  });

  it('explains captures', () => {
    // White pawn on d4 can take an undefended knight on e5.
    const fen = 'rnbqkb1r/pppppppp/8/4n3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 3';
    expect(explainMove(fen, 'd4e5')).toBe('Wins material: your pawn takes their knight, which is worth more.');
    // Knight takes a free pawn.
    const free = 'rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2';
    expect(explainMove(free, 'f3e5')).toBe('Wins the pawn on e5 for free.');
  });

  it('explains castling and escaping danger', () => {
    const castle = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
    expect(explainMove(castle, 'e1g1')).toMatch(/^Castles/);
    const danger = 'rnbqkbnr/ppp2ppp/3p4/4N3/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 3';
    expect(explainMove(danger, 'e5f3')).toBe('Moves your knight away from danger.');
  });

  it('explains stopping a checkmate threat', () => {
    // 1.e4 e5 2.Bc4 Nc6 3.Qh5: Black must stop Qxf7#.
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
    expect(explainMove(fen, 'd8e7')).toBe('Stops the checkmate threat: your opponent wanted to play Qxf7#.');
  });

  it('explains promotion', () => {
    expect(explainMove('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8q')).toBe('Promotes your pawn to a queen.');
  });
});

describe('lines of moves', () => {
  it('converts engine moves to normal notation with move numbers', () => {
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const sans = pvToSan(start, ['e2e4', 'e7e5', 'g1f3', 'zzzz', 'b8c6']);
    expect(sans).toEqual(['e4', 'e5', 'Nf3']);
    expect(formatLine(start, sans)).toBe('1. e4 e5 2. Nf3');
    const black = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    expect(formatLine(black, ['e5', 'Nf3', 'Nc6'])).toBe('1... e5 2. Nf3 Nc6');
  });
});

describe('mistakeTheme', () => {
  const cp = (value: number) => ({ type: 'cp' as const, value });
  it('names missed and allowed mates first', () => {
    expect(mistakeTheme('8/8/8/8/8/8/8/K6k w - - 0 1', 'a1a2', 'a1b1', { type: 'mate', value: 2 }, cp(0))).toBe('missed-mate');
    expect(mistakeTheme('8/8/8/8/8/8/8/K6k w - - 0 1', 'a1a2', 'a1b1', cp(0), { type: 'mate', value: 1 })).toBe('allowed-mate');
  });

  it('spots a missed capture, a piece left hanging, and otherwise a weaker plan', () => {
    // White's knight on f3 could have taken the free pawn on e5.
    const free = 'rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2';
    expect(mistakeTheme(free, 'a2a3', 'f3e5', cp(100), cp(0))).toBe('missed-material');
    // Nc3-e4 puts the knight where the d5 pawn can take it.
    const pawnTakes = 'rnbqkbnr/ppp1pppp/8/3p4/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 0 2';
    expect(mistakeTheme(pawnTakes, 'c3e4', 'e2e4', cp(30), cp(200))).toBe('hung-piece');
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(mistakeTheme(start, 'g1h3', 'e2e4', cp(30), cp(0))).toBe('positional');
  });
});
