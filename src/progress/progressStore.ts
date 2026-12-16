import { useSyncExternalStore } from 'react';

/** Everything Chess 1.0 remembers on this device. No account, no server. */
export interface Progress {
  version: 1;
  completedLessons: string[];
  /** Wins against the robot, by level (1 to 8). */
  robotWins: Record<string, number>;
  /** Won against Robot Level 5 with the Guide off: the Academy graduation test. */
  graduated: boolean;
}

export const STORAGE_KEY = 'chess1.progress.v1';

const empty = (): Progress => ({ version: 1, completedLessons: [], robotWins: {}, graduated: false });

/** The parts of localStorage we use, so tests can pass a fake. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export class ProgressStore {
  private state: Progress;
  private listeners = new Set<() => void>();

  constructor(private readonly storage: KeyValueStorage | null) {
    this.state = this.read();
  }

  private read(): Progress {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      if (!raw) return empty();
      const data = JSON.parse(raw) as Partial<Progress>;
      return {
        version: 1,
        completedLessons: Array.isArray(data.completedLessons) ? data.completedLessons.filter((x) => typeof x === 'string') : [],
        robotWins: data.robotWins && typeof data.robotWins === 'object' ? data.robotWins : {},
        graduated: data.graduated === true,
      };
    } catch {
      return empty(); // damaged data: start fresh rather than crash
    }
  }

  private write(next: Progress) {
    this.state = next;
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked (private mode): keep working in memory */
    }
    this.listeners.forEach((l) => l());
  }

  get(): Progress {
    return this.state;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  isLessonDone(id: string): boolean {
    return this.state.completedLessons.includes(id);
  }

  completeLesson(id: string) {
    if (this.isLessonDone(id)) return;
    this.write({ ...this.state, completedLessons: [...this.state.completedLessons, id] });
  }

  /** Records a win against the robot. Level 5 or higher with the Guide off counts as graduation. */
  recordRobotWin(level: number, guideUsed: boolean) {
    const key = String(level);
    this.write({
      ...this.state,
      robotWins: { ...this.state.robotWins, [key]: (this.state.robotWins[key] ?? 0) + 1 },
      graduated: this.state.graduated || (level >= 5 && !guideUsed),
    });
  }

  reset() {
    this.write(empty());
  }
}

function browserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export const progressStore = new ProgressStore(browserStorage());

/** React hook: re-renders when progress changes. */
export function useProgress(): Progress {
  return useSyncExternalStore(progressStore.subscribe, () => progressStore.get());
}
