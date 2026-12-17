import { expect, test, type Page } from '@playwright/test';

// These tests check the game rules on the flat board (tap targets are SVG squares). The 3D board has its own spec.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chess1.settings.v1', JSON.stringify({ version: 1, boardStyle: '2d', effects: 'low' })));
});

const square = (page: Page, sq: string) => page.locator(`rect[data-square="${sq}"]`);

/** Plays moves like "e2e4" by tapping the start square, then the target square. */
async function tapMoves(page: Page, moves: string[]) {
  for (const m of moves) {
    await square(page, m.slice(0, 2)).click();
    await square(page, m.slice(2, 4)).click();
  }
}

async function startTwoPlayers(page: Page, clock = 'No clock') {
  await page.goto('/');
  await page.getByRole('button', { name: /Direct Play/ }).click();
  await page.getByRole('button', { name: /Two Players/ }).click();
  await page.getByRole('button', { name: clock, exact: true }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
}

test("Scholar's mate ends the game with White winning", async ({ page }) => {
  await startTwoPlayers(page);
  await expect(page.getByTestId('status')).toHaveText('White to move');
  await tapMoves(page, ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']);
  await expect(page.getByTestId('status')).toHaveText('White wins by checkmate');
  await expect(page.getByRole('list', { name: 'Moves played' })).toContainText('Qxf7#');
  await expect(page.getByRole('button', { name: 'New game' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PGN' })).toBeVisible();
});

test('shows legal move dots and ignores illegal moves', async ({ page }) => {
  await startTwoPlayers(page);
  await square(page, 'g1').click();
  await expect(page.locator('[data-target]')).toHaveCount(2);
  await square(page, 'g3').click(); // not a knight move: just unselects
  await expect(page.locator('[data-target]')).toHaveCount(0);
  await expect(page.getByTestId('status')).toHaveText('White to move');
});

test('moves a piece by dragging it', async ({ page }) => {
  await startTwoPlayers(page);
  const from = await square(page, 'd2').boundingBox();
  const to = await square(page, 'd4').boundingBox();
  await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
  await page.mouse.down();
  await page.mouse.move(to!.x + to!.width / 2, to!.y + to!.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('[data-on="d4"]')).toHaveAttribute('data-piece', 'wP');
  await expect(page.getByTestId('status')).toHaveText('Black to move');
});

test('undo needs the other player to agree', async ({ page }) => {
  await startTwoPlayers(page);
  await tapMoves(page, ['e2e4']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: 'Refuse' }).click();
  await expect(page.locator('[data-on="e4"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: 'Agree' }).click();
  await expect(page.locator('[data-on="e4"]')).toHaveCount(0);
  await expect(page.locator('[data-on="e2"]')).toHaveAttribute('data-piece', 'wP');
});

test('promotion lets the player choose a knight', async ({ page }) => {
  await startTwoPlayers(page);
  // 1.h4 g5 2.hxg5 h6 3.gxh6 Bg7 4.hxg7 Nf6 5.gxh8 (takes the rook and promotes)
  await tapMoves(page, ['h2h4', 'g7g5', 'h4g5', 'h7h6', 'g5h6', 'f8g7', 'h6g7', 'g8f6', 'g7h8']);
  await page.getByRole('button', { name: 'Knight' }).click();
  await expect(page.locator('[data-on="h8"]')).toHaveAttribute('data-piece', 'wN');
});

test('resign and draw offers end the game', async ({ page }) => {
  await startTwoPlayers(page);
  await tapMoves(page, ['e2e4', 'e7e5']);
  await page.getByRole('button', { name: 'Offer draw' }).click();
  await page.getByRole('button', { name: 'Accept draw' }).click();
  await expect(page.getByTestId('status')).toHaveText('Draw by agreement');
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await page.getByRole('button', { name: 'Resign' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Resign' }).click();
  await expect(page.getByTestId('status')).toHaveText('Black wins by resignation');
});

test('clock starts after the first move and stops when paused', async ({ page }) => {
  await startTwoPlayers(page, '5 min');
  await expect(page.locator('[data-clock="w"] .clock-time')).toHaveText('5:00');
  await tapMoves(page, ['e2e4']);
  await expect(page.locator('[data-clock="b"]')).toHaveClass(/running/);
  await page.waitForTimeout(1200);
  await expect(page.locator('[data-clock="b"] .clock-time')).not.toHaveText('5:00');
  await page.getByRole('button', { name: 'Pause' }).click();
  const paused = await page.locator('[data-clock="b"] .clock-time').textContent();
  await page.waitForTimeout(1200);
  await expect(page.locator('[data-clock="b"] .clock-time')).toHaveText(paused!);
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('[data-clock="b"]')).toHaveClass(/running/);
});

test('Game Review finds the blunder that allowed mate', async ({ page }) => {
  test.setTimeout(120_000);
  await startTwoPlayers(page);
  await tapMoves(page, ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']);
  await page.getByRole('button', { name: 'Review game' }).click();
  await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('review-summary')).toContainText('White');
  await expect(page.getByText('Allowed a checkmate')).toBeVisible();
  await page.getByRole('button', { name: /3\.\.\. Nf6/ }).click();
  await expect(page.getByTestId('review-detail')).toContainText('Blunder');
  await expect(page.locator('[data-arrow-color="green"]')).toHaveCount(1);
  // The mistake links to the Academy lesson that practises it.
  await page.getByRole('button', { name: /^Practise: / }).first().click();
  await expect(page.getByRole('region', { name: /^Lesson: / })).toBeVisible();
});
