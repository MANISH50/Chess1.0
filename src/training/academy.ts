import type { MistakeTheme } from '../guide/guide';
import type { Progress } from '../progress/progressStore';
import { SECTIONS } from '../content/academy';
import type { Lesson, Section } from './types';

export { SECTIONS };

export function findLesson(id: string): { section: Section; lesson: Lesson; index: number } | null {
  for (const section of SECTIONS) {
    const index = section.lessons.findIndex((l) => l.id === id);
    if (index >= 0) return { section, lesson: section.lessons[index], index };
  }
  return null;
}

export function sectionDone(section: Section, progress: Progress): boolean {
  return section.lessons.every((l) => progress.completedLessons.includes(l.id));
}

/** Section 1 is always open; every other section opens when the one before it is finished. */
export function sectionUnlocked(sectionIndex: number, progress: Progress): boolean {
  return sectionIndex === 0 || sectionDone(SECTIONS[sectionIndex - 1], progress);
}

/** The lesson after `id`, or null at the end of the Academy. */
export function nextLesson(id: string): Lesson | null {
  const all = SECTIONS.flatMap((s) => s.lessons);
  const i = all.findIndex((l) => l.id === id);
  return i >= 0 && i + 1 < all.length ? all[i + 1] : null;
}

/** Game Review sends the player to the lesson that practises their mistake. */
export const THEME_LESSON: Record<MistakeTheme, string> = {
  'missed-mate': 's4-mate-in-one',
  'allowed-mate': 's4-back-rank',
  'missed-material': 's6-fork',
  'hung-piece': 's6-hanging',
  positional: 's7-plan',
};

/** Master Mind (Training Level 2) opens after Academy Section 6 (Tactics). */
export function masterMindUnlocked(progress: Progress): boolean {
  return SECTIONS.slice(0, 6).every((s) => sectionDone(s, progress));
}
