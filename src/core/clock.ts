import type { Color } from './game';

/**
 * A chess clock for two players. Time is read from `now()`, which tests can replace
 * with a fake clock. The clock does not tick by itself: the screen asks it for the time left.
 */
export class ChessClock {
  private left: Record<Color, number>;
  private running: Color | null = null;
  private since = 0;

  constructor(
    initialMs: number,
    private readonly now: () => number = () => performance.now(),
  ) {
    this.left = { w: initialMs, b: initialMs };
  }

  /** Whose clock is running, or null when it is stopped. */
  get active(): Color | null {
    return this.running;
  }

  /** Starts (or switches to) the clock of `color`. */
  start(color: Color): void {
    this.stop();
    this.running = color;
    this.since = this.now();
  }

  /** Stops the clock and keeps the time used so far. */
  stop(): void {
    if (this.running) {
      this.left[this.running] = this.timeLeft(this.running);
      this.running = null;
    }
  }

  timeLeft(color: Color): number {
    const base = this.left[color];
    if (this.running !== color) return base;
    return Math.max(0, base - (this.now() - this.since));
  }

  /** The player whose time has run out, or null. */
  flagged(): Color | null {
    if (this.timeLeft('w') <= 0) return 'w';
    if (this.timeLeft('b') <= 0) return 'b';
    return null;
  }

  /** Puts back the times as they were (used for take-backs). */
  setTimes(times: Record<Color, number>): void {
    const was = this.running;
    this.stop();
    this.left = { ...times };
    if (was) this.start(was);
  }

  snapshot(): Record<Color, number> {
    return { w: this.timeLeft('w'), b: this.timeLeft('b') };
  }
}

/** "4:05" for normal times, "0:09.4" in the last 10 seconds. */
export function formatTime(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (clamped < 10_000) return `0:0${s}.${Math.floor((clamped % 1000) / 100)}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
