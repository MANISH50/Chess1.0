import { expect, test, type Page } from '@playwright/test';

// These tests check the game rules on the flat board (tap targets are SVG squares). The 3D board has its own spec.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chess1.settings.v1', JSON.stringify({ version: 1, boardStyle: '2d', effects: 'low' })));
});

const square = (page: Page, sq: string) => page.locator(`rect[data-square="${sq}"]`);

async function startRobot(page: Page, opts: { guide?: boolean; color?: 'White' | 'Black' } = {}) {
  await page.goto('/');
  await page.getByRole('button', { name: /Direct Play/ }).click();
  await page.getByRole('button', { name: /Play vs Robot/ }).click();
  if (opts.color) await page.getByRole('button', { name: opts.color, exact: true }).click();
  if (opts.guide) await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Start game' }).click();
}

const status = (page: Page) => page.getByTestId('status');

test('Guide is off by default and the robot answers a move', async ({ page }) => {
  await startRobot(page);
  await expect(page.getByRole('checkbox', { name: 'Guide mode' })).not.toBeChecked();
  await expect(page.getByRole('button', { name: /Hint/ })).toHaveCount(0);
  await square(page, 'e2').click();
  await square(page, 'e4').click();
  await expect(status(page)).toHaveText('Your move', { timeout: 30_000 });
  await expect(page.getByRole('list', { name: 'Moves played' }).locator('li').first()).toContainText(/e4\s*\S+/);
});

test('playing as Black, the robot moves first', async ({ page }) => {
  await startRobot(page, { color: 'Black' });
  await expect(status(page)).toHaveText('Your move', { timeout: 30_000 });
  await expect(page.locator('[data-on="e8"]')).toHaveAttribute('data-piece', 'bK');
  // Board is turned: Black's pieces at the bottom, so a8 is in the bottom-right corner.
  const a8 = await square(page, 'a8').boundingBox();
  const h1 = await square(page, 'h1').boundingBox();
  expect(a8!.y).toBeGreaterThan(h1!.y);
});

test('take back returns to the position before my move', async ({ page }) => {
  await startRobot(page);
  const startFen = await page.locator('svg.board').getAttribute('data-fen');
  await square(page, 'd2').click();
  await square(page, 'd4').click();
  await expect(status(page)).toHaveText('Your move', { timeout: 30_000 });
  await page.getByRole('button', { name: 'Take back' }).click();
  await expect(page.locator('svg.board')).toHaveAttribute('data-fen', startFen!);
});

test('beat Robot Level 1 by following the Guide hints, then review the game', async ({ page }) => {
  test.setTimeout(300_000);
  await startRobot(page, { guide: true });
  for (let i = 0; i < 120; i++) {
    const text = (await status(page).textContent()) ?? '';
    if (!text.startsWith('Your move') && !text.startsWith('Robot')) break; // game over
    if (text.startsWith('Robot')) {
      await page.waitForTimeout(200);
      continue;
    }
    await page.getByRole('button', { name: /Hint/ }).click();
    const arrow = page.locator('[data-arrow-color="green"]');
    await expect(arrow).toHaveCount(1, { timeout: 30_000 });
    const uci = (await arrow.getAttribute('data-arrow'))!;
    await square(page, uci.slice(0, 2)).click();
    await square(page, uci.slice(2, 4)).click();
    const promo = page.getByRole('button', { name: 'Queen' });
    if (await promo.isVisible()) await promo.click();
    await expect(page.locator('[data-arrow-color="green"]')).toHaveCount(0);
  }
  await expect(status(page)).toContainText('You win!');
  await expect(page.getByTestId('feedback')).toHaveCount(0); // the Guide box closes when the game is over

  await page.getByRole('button', { name: 'Review game' }).click();
  await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 120_000 });
  await expect(page.getByTestId('review-summary')).toContainText('Best');
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(status(page)).toContainText('You win!');
});

test('the Guide rates my move and shows the plan', async ({ page }) => {
  await startRobot(page, { guide: true });
  // 1.e4: Level 1 replies; then the Guide rates e4.
  await square(page, 'e2').click();
  await square(page, 'e4').click();
  await expect(page.getByTestId('feedback')).toContainText('Your move e4', { timeout: 30_000 });
  await page.getByRole('button', { name: /Show me the plan/ }).click();
  await expect(page.getByTestId('plan')).toContainText('Best line: 2.', { timeout: 30_000 });
  await expect(page.locator('[data-arrow-color="blue"]')).not.toHaveCount(0);
});
