import { describe, expect, it } from 'vitest';
import { Engine, parseInfo, type EngineWorker } from '../../src/engine/engine';
import { analysePosition, formatScore, rateMove, scoreToCp, winPercent } from '../../src/engine/evaluate';
import { chooseRobotMove, LEVELS } from '../../src/engine/levels';

/** A fake engine: answers the UCI handshake and replies to "go" with the scripted lines. */
function fakeWorker(script: (fen: string, go: string) => string[]) {
  const sent: string[] = [];
  let fen = '';
  const w: EngineWorker & { sent: string[] } = {
    sent,
    onmessage: null,
    terminate() {},
    postMessage(cmd: string) {
      sent.push(cmd);
      const reply = (lines: string[]) => setTimeout(() => lines.forEach((l) => w.onmessage?.({ data: l })), 0);
      if (cmd === 'uci') reply(['id name FakeFish', 'uciok']);
      else if (cmd === 'isready') reply(['readyok']);
      else if (cmd.startsWith('position fen ')) fen = cmd.slice(13);
      else if (cmd.startsWith('go')) reply(script(fen, cmd));
    },
  };
  return w;
}

describe('parseInfo', () => {
  it('reads depth, score and moves', () => {
    expect(parseInfo('info depth 12 seldepth 18 multipv 1 score cp 34 nodes 100 pv e2e4 e7e5 g1f3')).toEqual({
      multipv: 1,
      depth: 12,
      score: { type: 'cp', value: 34 },
      pv: ['e2e4', 'e7e5', 'g1f3'],
    });
    expect(parseInfo('info depth 5 score mate -2 pv d8h4')?.score).toEqual({ type: 'mate', value: -2 });
    expect(parseInfo('info string NNUE enabled')).toBeNull();
    expect(parseInfo('bestmove e2e4')).toBeNull();
  });
});

describe('Engine', () => {
  it('handshakes, sends options and returns the best line', async () => {
    const w = fakeWorker(() => ['info depth 1 score cp 10 pv d2d4', 'info depth 2 score cp 25 pv e2e4 e7e5', 'bestmove e2e4 ponder e7e5']);
    const engine = new Engine(() => w);
    const a = await engine.analyse('startfen', { depth: 2, skill: 5 });
    expect(a.bestMove).toBe('e2e4');
    expect(a.score).toEqual({ type: 'cp', value: 25 });
    expect(a.lines[0].pv).toEqual(['e2e4', 'e7e5']);
    expect(w.sent).toEqual([
      'uci',
      'isready',
      'setoption name Skill Level value 5',
      'setoption name MultiPV value 1',
      'position fen startfen',
      'go depth 2',
    ]);
  });

  it('runs jobs one after another', async () => {
    const w = fakeWorker((fen) => [`info depth 1 score cp ${fen.length} pv a2a3`, 'bestmove a2a3']);
    const engine = new Engine(() => w);
    const [a, b] = await Promise.all([engine.analyse('one'), engine.analyse('three')]);
    expect(a.score).toEqual({ type: 'cp', value: 3 });
    expect(b.score).toEqual({ type: 'cp', value: 5 });
    expect(w.sent.filter((c) => c.startsWith('go'))).toEqual(['go depth 12', 'go depth 12']);
  });

  it('returns null when there is no move', async () => {
    const engine = new Engine(() => fakeWorker(() => ['info depth 0 score mate 0', 'bestmove (none)']));
    expect((await engine.analyse('x')).bestMove).toBeNull();
  });
});

describe('analysePosition', () => {
  it('scores finished games without asking the engine', async () => {
    const engine = new Engine(() => fakeWorker(() => { throw new Error('engine should not be asked'); }));
    const mated = await analysePosition(engine, 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', 10);
    expect(mated.score).toEqual({ type: 'mate', value: 0 });
    const stalemate = await analysePosition(engine, '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 10);
    expect(stalemate.score).toEqual({ type: 'cp', value: 0 });
  });
});

describe('move rating', () => {
  const cp = (value: number) => ({ type: 'cp' as const, value });
  it('turns scores into centipawns and win chances', () => {
    expect(scoreToCp({ type: 'mate', value: 3 })).toBe(9970);
    expect(scoreToCp({ type: 'mate', value: -2 })).toBe(-9980);
    expect(winPercent(cp(0))).toBeCloseTo(50);
    expect(winPercent(cp(300))).toBeGreaterThan(70);
    expect(winPercent({ type: 'mate', value: 1 })).toBeGreaterThan(95);
  });

  it('rates moves by how much they lose', () => {
    // before: mover's view. after: opponent's view.
    expect(rateMove('e2e4', 'e2e4', cp(30), cp(-30))).toBe('best');
    expect(rateMove('d2d4', 'e2e4', cp(30), cp(-20))).toBe('best');
    expect(rateMove('a2a3', 'e2e4', cp(30), cp(40))).toBe('good');
    expect(rateMove('x', 'y', cp(50), cp(100))).toBe('inaccuracy');
    expect(rateMove('x', 'y', cp(50), cp(200))).toBe('mistake');
    expect(rateMove('x', 'y', cp(50), cp(500))).toBe('blunder');
    expect(rateMove('x', 'y', { type: 'mate', value: 2 }, cp(0))).toBe('blunder'); // missed a mate
  });

  it('formats scores from White’s side', () => {
    expect(formatScore(cp(150), 'w')).toBe('+1.5');
    expect(formatScore(cp(150), 'b')).toBe('-1.5');
    expect(formatScore({ type: 'mate', value: 2 }, 'b')).toBe('-M2');
  });
});

describe('robot levels', () => {
  it('has 8 levels from Pawn to Grandmaster', () => {
    expect(LEVELS.map((l) => l.name)).toEqual(['Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King', 'Master', 'Grandmaster']);
  });

  it('plays a random legal move when the dice say so, otherwise asks the engine', async () => {
    const w = fakeWorker(() => ['info depth 1 score cp 0 pv g8f6', 'bestmove g8f6']);
    const engine = new Engine(() => w);
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const randomMove = await chooseRobotMove(engine, fen, LEVELS[0], () => 0); // 0 < 0.5: random, first move
    expect(randomMove).toMatch(/^[a-h][1-8][a-h][1-8]$/);
    expect(w.sent.some((c) => c.startsWith('go'))).toBe(false);
    const thought = await chooseRobotMove(engine, fen, LEVELS[0], () => 0.9);
    expect(thought).toBe('g8f6');
    expect(w.sent).toContain('go depth 1');
  });
});
