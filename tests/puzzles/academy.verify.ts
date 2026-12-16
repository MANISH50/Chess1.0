/// <reference types="node" />
import { copyFileSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Engine, type EngineWorker } from '../../src/engine/engine';
import { scoreToCp, winPercent } from '../../src/engine/evaluate';
import { SECTIONS } from '../../src/training/academy';
import { lessonChess, resolveFen } from '../../src/training/rules';
import type { MoveStep } from '../../src/training/types';

/**
 * An accepted move may fall behind the engine's best by at most 60 centipawns, or by at most
 * 3 points of winning chance (so +8 instead of +9 in a won position is fine).
 */
const TOLERANCE_CP = 60;
const TOLERANCE_WIN = 3;
const winChance = (cp: number) => winPercent({ type: 'cp', value: cp });
const DEPTH = 16;

let engine: Engine;

beforeAll(async () => {
  // The engine file is browser JavaScript. Node treats .js in this project as an ES module,
  // so copy it with a .cjs name (next to its .wasm) and load it with require().
  const dir = mkdtempSync(join(tmpdir(), 'chess1-sf-'));
  for (const ext of ['js', 'wasm']) {
    const to = ext === 'js' ? 'stockfish-19-lite-single.cjs' : 'stockfish-19-lite-single.wasm';
    copyFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../public/stockfish', `stockfish-19-lite-single.${ext}`), join(dir, to));
  }
  const require = createRequire(import.meta.url);
  const sf = await Promise.resolve(require(join(dir, 'stockfish-19-lite-single.cjs'))());
  const worker: EngineWorker = {
    onmessage: null,
    postMessage: (cmd) => sf.processCommand(cmd),
    terminate: () => sf.terminate?.(),
  };
  sf.listener = (line: string) => worker.onmessage?.({ data: line });
  engine = new Engine(() => worker);
});

afterAll(() => engine?.terminate());

/** Score of `fen` for the side to move, at our depth. */
async function evalFen(fen: string) {
  const c = lessonChess(fen);
  if (c.isCheckmate()) return -100_000;
  if (c.isGameOver()) return 0;
  const a = await engine.analyse(fen, { depth: DEPTH });
  return scoreToCp(a.score);
}

/**
 * Every move of a step that should be (near) best, each with the position it is played in:
 * the user's moves, and also the replies the app plays for the opponent, so the lesson
 * always shows the opponent's best defence.
 */
function checkedMoves(step: MoveStep): { fen: string; uci: string[]; who: 'user' | 'reply' }[] {
  const fen = resolveFen(step);
  const g = step.goal;
  if (g.kind === 'any') return [{ fen, uci: g.moves, who: 'user' }];
  if (g.kind !== 'line') return [];
  const chess = lessonChess(fen);
  const out: { fen: string; uci: string[]; who: 'user' | 'reply' }[] = [];
  g.moves.forEach((uci, i) => {
    out.push({ fen: chess.fen(), uci: [uci], who: i % 2 === 0 ? 'user' : 'reply' });
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  });
  return out;
}

const steps = SECTIONS.flatMap((s) =>
  s.lessons.flatMap((l) =>
    l.steps
      .map((step, i) => ({ where: `${l.id} step ${i + 1}`, step }))
      .filter((x): x is { where: string; step: MoveStep } => x.step.type === 'move' && x.step.engineCheck !== false),
  ),
);

describe('Stockfish agrees with the Academy answers', () => {
  it.each(steps)('$where', async ({ where, step }) => {
    for (const { fen, uci, who } of checkedMoves(step)) {
      const best = await evalFen(fen);
      for (const m of uci) {
        const chess = lessonChess(fen);
        chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
        const after = -(await evalFen(chess.fen())); // back to the mover's point of view
        const loss = best - after;
        const ok = loss <= TOLERANCE_CP || winChance(best) - winChance(after) <= TOLERANCE_WIN;
        expect(ok, `${where}: ${who} move ${m} loses ${loss} centipawns (best ${best}, after ${after}) in ${fen}`).toBe(true);
      }
    }
  });
});
