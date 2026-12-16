/**
 * A small wrapper around a UCI chess engine (Stockfish) running in a Web Worker.
 * UCI is a text protocol: we send lines like "go depth 12" and the engine answers
 * with "info ..." lines and finally "bestmove e2e4".
 */

/** The parts of a Worker we use, so tests can pass a fake engine. */
export interface EngineWorker {
  postMessage(message: string): void;
  onmessage: ((event: { data: unknown }) => void) | null;
  terminate(): void;
}

/** An evaluation from the point of view of the side to move. */
export type Score = { type: 'cp'; value: number } | { type: 'mate'; value: number };

export interface PvLine {
  multipv: number;
  depth: number;
  score: Score;
  /** Moves in UCI format, e.g. ["e2e4", "e7e5"]. */
  pv: string[];
}

export interface Analysis {
  /** Best move in UCI format, or null when the side to move has no legal moves. */
  bestMove: string | null;
  /** Score of the best line, from the side to move's point of view. */
  score: Score;
  /** Best line first. */
  lines: PvLine[];
}

export interface AnalyseOptions {
  depth?: number;
  movetime?: number;
  /** Stockfish "Skill Level", 0 (weakest) to 20 (full strength). */
  skill?: number;
  /** How many best lines to return. */
  multipv?: number;
}

/** Reads one "info" line. Returns null for info lines without a score and a line of moves. */
export function parseInfo(line: string): PvLine | null {
  const t = line.trim().split(/\s+/);
  if (t[0] !== 'info') return null;
  const scoreAt = t.indexOf('score');
  const pvAt = t.indexOf('pv');
  if (scoreAt < 0 || pvAt < 0) return null;
  const kind = t[scoreAt + 1];
  const value = Number(t[scoreAt + 2]);
  if ((kind !== 'cp' && kind !== 'mate') || Number.isNaN(value)) return null;
  const num = (key: string, fallback: number) => {
    const i = t.indexOf(key);
    return i >= 0 ? Number(t[i + 1]) : fallback;
  };
  return {
    multipv: num('multipv', 1),
    depth: num('depth', 0),
    score: { type: kind, value },
    pv: t.slice(pvAt + 1),
  };
}

export class Engine {
  private worker: EngineWorker;
  private listener: ((line: string) => void) | null = null;
  private queue: Promise<unknown>;
  private dead = false;

  constructor(createWorker: () => EngineWorker) {
    this.worker = createWorker();
    this.worker.onmessage = (e) => {
      for (const line of String(e.data).split('\n')) if (line.trim()) this.listener?.(line.trim());
    };
    this.queue = this.handshake();
  }

  private send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  /** Waits for a line that starts with `prefix`. Every line seen first goes to `onLine`. */
  private waitFor(prefix: string, onLine?: (line: string) => void): Promise<string> {
    return new Promise((resolve) => {
      this.listener = (line) => {
        if (line.startsWith(prefix)) {
          this.listener = null;
          resolve(line);
        } else {
          onLine?.(line);
        }
      };
    });
  }

  private async handshake() {
    const uciok = this.waitFor('uciok');
    this.send('uci');
    await uciok;
    const ready = this.waitFor('readyok');
    this.send('isready');
    await ready;
  }

  /** Runs jobs one at a time, because the engine can only think about one position at once. */
  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job);
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Finds the best move and the evaluation of a position (FEN). */
  analyse(fen: string, opts: AnalyseOptions = {}): Promise<Analysis> {
    return this.enqueue(async () => {
      if (this.dead) throw new Error('Engine was stopped');
      const lines = new Map<number, PvLine>();
      this.send(`setoption name Skill Level value ${opts.skill ?? 20}`);
      this.send(`setoption name MultiPV value ${opts.multipv ?? 1}`);
      this.send(`position fen ${fen}`);
      const done = this.waitFor('bestmove', (line) => {
        const info = parseInfo(line);
        if (info) lines.set(info.multipv, info);
      });
      const limits = [opts.depth ? `depth ${opts.depth}` : '', opts.movetime ? `movetime ${opts.movetime}` : ''].join(' ').trim();
      this.send(`go ${limits || 'depth 12'}`);
      const best = (await done).split(/\s+/)[1];
      const sorted = [...lines.values()].sort((a, b) => a.multipv - b.multipv);
      const bestMove = best && best !== '(none)' ? best : null;
      return {
        bestMove,
        score: sorted[0]?.score ?? { type: 'cp', value: 0 },
        lines: sorted,
      };
    });
  }

  terminate() {
    this.dead = true;
    this.worker.terminate();
  }
}

let shared: Engine | null = null;

/** The one engine the whole app shares. It is created the first time it is needed. */
export function getEngine(): Engine {
  if (!shared) {
    const url = `${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`;
    shared = new Engine(() => new Worker(url) as unknown as EngineWorker);
  }
  return shared;
}
