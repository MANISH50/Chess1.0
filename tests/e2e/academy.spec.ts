import { expect, test, type Page } from '@playwright/test';
import { SECTIONS } from '../../src/content/academy';

const square = (page: Page, sq: string) => page.locator(`rect[data-square="${sq}"]`);
const STORAGE_KEY = 'chess1.progress.v1';

async function openAcademy(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /^Training/ }).click();
  await page.getByRole('button', { name: /^Academy/ }).click();
}

/** Starts the app with these lessons already finished. */
async function seedProgress(page: Page, completedLessons: string[]) {
  await page.addInitScript(
    ([key, lessons]) => {
      if (!localStorage.getItem(key as string))
        localStorage.setItem(key as string, JSON.stringify({ version: 1, completedLessons: lessons, robotWins: {}, graduated: false }));
    },
    [STORAGE_KEY, completedLessons] as const,
  );
}

const lessonsOf = (n: number) => SECTIONS[n - 1].lessons.map((l) => l.id);

test('a new player finishes lesson 1.1, and progress survives a reload', async ({ page }) => {
  await openAcademy(page);
  await expect(page.getByTestId('academy-progress')).toHaveText(`0 of ${SECTIONS.flatMap((s) => s.lessons).length} lessons done`);
  // Only Section 1 is open.
  await expect(page.locator('[data-section="2"] .section-head')).toBeDisabled();

  await page.locator('[data-lesson="s1-board"]').click();
  await expect(page.getByRole('heading', { name: 'The chessboard' })).toBeVisible();
  await expect(page.locator('.phase.current')).toHaveText('Learn');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Try: click the bottom-right corner. A wrong square first.
  await expect(page.locator('.phase.current')).toHaveText('Try');
  await square(page, 'a1').click();
  await expect(page.getByText('Not that square. Try again!')).toBeVisible();
  await square(page, 'h1').click();
  await expect(page.getByText('Well done! ✓')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Quiz: a wrong answer, then the right one.
  await expect(page.locator('.phase.current')).toHaveText('Quiz');
  await page.getByRole('button', { name: '32' }).click();
  await expect(page.getByText('Not quite. Try another answer.')).toBeVisible();
  await page.getByRole('button', { name: '64' }).click();
  await expect(page.getByText(/Correct!/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByText('Lesson complete! 🎉')).toBeVisible();
  await expect(page.getByRole('button', { name: /Next lesson: Files, ranks and coordinates/ })).toBeVisible();

  await page.reload();
  await openAcademy(page);
  await expect(page.getByTestId('academy-progress')).toHaveText(/^1 of /);
  await expect(page.locator('[data-lesson="s1-board"] .lesson-check')).toHaveAttribute('aria-label', 'Done');
});

test('finishing the last lesson of a section earns its badge and opens the next section', async ({ page }) => {
  await seedProgress(page, lessonsOf(1).filter((id) => id !== 's1-board'));
  await openAcademy(page);
  await page.locator('[data-lesson="s1-board"]').click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await square(page, 'h1').click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: '64' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByTestId('badge-earned')).toContainText(SECTIONS[0].badge);

  await page.getByRole('button', { name: 'Back to the Academy' }).click();
  await expect(page.locator('[data-section="2"] .section-head')).toBeEnabled();
  await expect(page.locator('[data-section="1"] .section-count')).toContainText(SECTIONS[0].badge);
});

test('a move task: wrong moves get a hint, then "Show me", then the right move passes', async ({ page }) => {
  await seedProgress(page, [1, 2, 3].flatMap(lessonsOf));
  await openAcademy(page);
  await page.locator('[data-lesson="s4-mate-in-one"]').click();
  // Fool's mate position, Black to play: the board is turned for Black.
  await expect(page.getByText('You play Black.')).toBeVisible();
  await square(page, 'a7').click();
  await square(page, 'a6').click();
  await expect(page.getByText('Not quite. Try again!')).toBeVisible();
  await square(page, 'b7').click();
  await square(page, 'b6').click();
  await expect(page.getByText(/Hint: The queen can reach/)).toBeVisible();
  await page.getByRole('button', { name: 'Show me' }).click();
  await expect(page.locator('[data-arrow-color="green"]')).toHaveCount(1);
  await square(page, 'd8').click();
  await square(page, 'h4').click();
  await expect(page.getByTestId('step-success')).toContainText('Fool’s mate');
});

test('"click every square" and "collect the stars" tasks with the rook', async ({ page }) => {
  await seedProgress(page, lessonsOf(1));
  await openAcademy(page);
  await page.locator('[data-lesson="s2-rook"]').click();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Every square the rook on d4 reaches: 14 of them. Three misses unlock "Show me".
  await expect(page.getByTestId('found-count')).toHaveText('Found 0 of 14');
  await square(page, 'd5').click();
  await expect(page.getByTestId('found-count')).toHaveText('Found 1 of 14');
  for (let i = 0; i < 3; i++) await square(page, 'e5').click();
  await page.getByRole('button', { name: 'Show me' }).click();
  await expect(page.locator('rect.mark-good')).toHaveCount(14);
  await page.getByRole('button', { name: 'Continue' }).click();

  // Stars on a5, e5 and e8: three moves is the best.
  await expect(page.locator('[data-star]')).toHaveCount(3);
  for (const [from, to] of [['a1', 'a5'], ['a5', 'e5'], ['e5', 'e8']]) {
    await square(page, from).click();
    await square(page, to).click();
  }
  await expect(page.getByTestId('stars-left')).toContainText('★ 3 of 3 · Moves: 3');
  await expect(page.getByText(/Perfect! The fewest moves possible/)).toBeVisible();
});

test('the Training screen shows Master Mind as locked', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Training/ }).click();
  await expect(page.getByRole('button', { name: /Master Mind/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /Master Mind/ })).toContainText('Locked');
});

test('the graduation test opens the robot at Level 5 with the Guide off', async ({ page }) => {
  await openAcademy(page);
  await page.getByRole('button', { name: 'Take the test' }).click();
  await expect(page.getByTestId('robot-note')).toContainText('Graduation test');
  await expect(page.getByRole('button', { name: /Queen/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox')).not.toBeChecked();
});
