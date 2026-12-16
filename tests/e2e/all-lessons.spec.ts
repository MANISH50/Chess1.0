import { expect, test, type Page } from '@playwright/test';
import type { Square } from 'chess.js';
import { SECTIONS } from '../../src/content/academy';
import { exampleAnswer, lessonChess, resolveFen, squaresAnswer, starsRoute } from '../../src/training/rules';
import type { MoveStep, Step } from '../../src/training/types';

/**
 * Plays every Academy lesson in the browser, using the answers from the lesson files.
 * This catches a lesson that crashes, or one that cannot be finished in the app.
 */

const square = (page: Page, sq: string) => page.locator(`rect[data-square="${sq}"]`);
const PROMO_NAME: Record<string, string> = { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' };
const allIds = SECTIONS.flatMap((s) => s.lessons.map((l) => l.id));

async function playMove(page: Page, uci: string) {
  await square(page, uci.slice(0, 2)).click();
  await square(page, uci.slice(2, 4)).click();
  if (uci.length === 5) await page.getByRole('dialog', { name: /promotion/ }).getByRole('button', { name: PROMO_NAME[uci[4]] }).click();
}

async function solveMoveStep(page: Page, step: MoveStep) {
  const goal = step.goal;
  if (goal.kind === 'line') {
    for (let ply = 0; ply < goal.moves.length; ply += 2) {
      await playMove(page, goal.moves[ply]);
      // Wait for the app to play the opponent's reply.
      if (ply + 1 < goal.moves.length) await expect(page.getByText('Keep going: find the next move.')).toBeVisible();
    }
  } else {
    const uci = exampleAnswer(lessonChess(resolveFen(step)), goal, 0);
    expect(uci, 'the step has an answer').toBeTruthy();
    await playMove(page, uci!);
  }
  await expect(page.getByTestId('step-success')).toBeVisible();
}

async function solveStep(page: Page, step: Step) {
  switch (step.type) {
    case 'learn':
      break;
    case 'squares':
      for (const sq of squaresAnswer(step)) await square(page, sq).click();
      break;
    case 'stars': {
      const chess = lessonChess(resolveFen(step));
      let at = chess.board().flat().find((p) => p && p.color === chess.turn())!.square;
      for (const to of starsRoute(resolveFen(step), at, step.stars)!) {
        await playMove(page, at + to);
        at = to as Square;
      }
      await expect(page.getByText(/Perfect!/)).toBeVisible();
      break;
    }
    case 'move':
      await solveMoveStep(page, step);
      break;
    case 'quiz':
      await page.getByRole('button', { name: step.options[step.answer], exact: true }).click();
      await expect(page.getByText(/^Correct!/)).toBeVisible();
      break;
  }
  await page.getByRole('button', { name: 'Continue' }).click();
}

for (const section of SECTIONS) {
  for (const lesson of section.lessons) {
    test(`lesson ${section.number}.${section.lessons.indexOf(lesson) + 1} ${lesson.id} can be finished`, async ({ page }) => {
      // Every section open, so the lesson can be reached.
      await page.addInitScript((ids) => {
        localStorage.setItem('chess1.progress.v1', JSON.stringify({ version: 1, completedLessons: ids, robotWins: {}, graduated: false }));
      }, allIds);
      await page.goto('/');
      await page.getByRole('button', { name: /^Training/ }).click();
      await page.getByRole('button', { name: /^Academy/ }).click();
      const head = page.locator(`[data-section="${section.number}"] .section-head`);
      if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
      await page.locator(`[data-lesson="${lesson.id}"]`).click();

      for (const step of lesson.steps) await solveStep(page, step);
      await expect(page.getByText('Lesson complete! 🎉')).toBeVisible();
    });
  }
}
