import { describe, expect, it } from 'vitest';
import { ProgressStore, STORAGE_KEY, type KeyValueStorage } from '../../src/progress/progressStore';
import { SECTIONS, masterMindUnlocked, nextLesson, sectionDone, sectionUnlocked } from '../../src/training/academy';

const memory = (initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } => {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) };
};

describe('ProgressStore', () => {
  it('saves completed lessons and survives a reload', () => {
    const storage = memory();
    const a = new ProgressStore(storage);
    a.completeLesson('s1-board');
    a.completeLesson('s1-board'); // twice counts once
    const b = new ProgressStore(storage); // "reload"
    expect(b.get().completedLessons).toEqual(['s1-board']);
  });

  it('records robot wins; graduation needs level 5+ without the Guide', () => {
    const s = new ProgressStore(memory());
    s.recordRobotWin(5, true);
    expect(s.get().graduated).toBe(false);
    s.recordRobotWin(3, false);
    expect(s.get().graduated).toBe(false);
    s.recordRobotWin(5, false);
    expect(s.get()).toMatchObject({ graduated: true, robotWins: { '3': 1, '5': 2 } });
  });

  it('starts fresh from damaged data and works without storage', () => {
    expect(new ProgressStore(memory({ [STORAGE_KEY]: '{oops' })).get().completedLessons).toEqual([]);
    const s = new ProgressStore(null);
    s.completeLesson('x');
    expect(s.get().completedLessons).toEqual(['x']);
  });

  it('tells listeners about changes', () => {
    const s = new ProgressStore(memory());
    let calls = 0;
    const stop = s.subscribe(() => calls++);
    s.completeLesson('a');
    stop();
    s.completeLesson('b');
    expect(calls).toBe(1);
  });
});

describe('unlocking', () => {
  it('opens each section after the one before it, and Master Mind after section 6', () => {
    const s = new ProgressStore(memory());
    expect(sectionUnlocked(0, s.get())).toBe(true);
    expect(sectionUnlocked(1, s.get())).toBe(false);
    for (const l of SECTIONS[0].lessons) s.completeLesson(l.id);
    expect(sectionDone(SECTIONS[0], s.get())).toBe(true);
    expect(sectionUnlocked(1, s.get())).toBe(true);
    expect(masterMindUnlocked(s.get())).toBe(false);
    for (const sec of SECTIONS.slice(0, 6)) for (const l of sec.lessons) s.completeLesson(l.id);
    expect(masterMindUnlocked(s.get())).toBe(true);
  });

  it('finds the next lesson across sections', () => {
    const lastOfS1 = SECTIONS[0].lessons.at(-1)!.id;
    expect(nextLesson(lastOfS1)?.id).toBe(SECTIONS[1].lessons[0].id);
    expect(nextLesson(SECTIONS[7].lessons.at(-1)!.id)).toBeNull();
  });
});
