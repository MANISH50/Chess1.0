import { expect, test, type Page } from '@playwright/test';

/** The 3D battlefield board: playing by tapping, highlights, hints, switching to 2D and the fallback. */

const SETTINGS = 'chess1.settings.v1';
const board3d = (page: Page) => page.locator('[data-board="3d"]');

async function useSettings(page: Page, boardStyle: '3d' | '2d') {
  await page.addInitScript(
    ([key, style]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, boardStyle: style, effects: 'low' }));
    },
    [SETTINGS, boardStyle] as const,
  );
}

async function startTwoPlayers(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /^Direct Play/ }).click();
  await page.getByRole('button', { name: /Two Players/ }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(board3d(page)).toHaveAttribute('data-ready', 'true', { timeout: 60_000 });
}

/** Taps a square on the 3D board, where a finger would: the test hook finds a visible spot for it. */
async function tap(page: Page, sq: string) {
  await page.waitForFunction(() => window.__chess3d && !window.__chess3d.busy());
  const p = await page.evaluate((s) => window.__chess3d!.squareToScreen(s as never), sq);
  await page.mouse.click(p.x, p.y);
}

async function play(page: Page, moves: string[]) {
  for (const m of moves) {
    await tap(page, m.slice(0, 2));
    await expect(board3d(page)).toHaveAttribute('data-selected', m.slice(0, 2));
    await tap(page, m.slice(2, 4));
    await expect(board3d(page)).toHaveAttribute('data-selected', '');
  }
}

test.beforeEach(async ({ page }) => {
  await useSettings(page, '3d');
});

test('the 3D board is the default, and a tapped piece shows its moves', async ({ page }) => {
  await startTwoPlayers(page);
  await expect(page.getByRole('button', { name: 'Battlefield 3D' })).toHaveAttribute('aria-pressed', 'true');
  await tap(page, 'e2');
  await expect(board3d(page)).toHaveAttribute('data-selected', 'e2');
  await expect(board3d(page)).toHaveAttribute('data-targets', 'e3,e4');
  // Tapping the same piece again lets it go.
  await tap(page, 'e2');
  await expect(board3d(page)).toHaveAttribute('data-selected', '');
});

test("Scholar's mate, played by tapping the 3D board", async ({ page }) => {
  await startTwoPlayers(page);
  await play(page, ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']);
  await expect(page.getByTestId('status')).toHaveText('White wins by checkmate');
  await expect(board3d(page)).toHaveAttribute('data-check', 'e8');
  await expect(page.getByRole('list', { name: 'Moves played' })).toContainText('Qxf7#');
});

test('promotion on the 3D board asks which piece', async ({ page }) => {
  await startTwoPlayers(page);
  await play(page, ['h2h4', 'g7g5', 'h4g5', 'h7h6', 'g5h6', 'f8g7', 'h6g7', 'g8f6']);
  await tap(page, 'g7');
  await tap(page, 'h8');
  await page.getByRole('button', { name: 'Knight' }).click();
  await expect(page.getByRole('list', { name: 'Moves played' })).toContainText('gxh8=N');
});

test('the Guide hint arrow appears on the 3D board', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Direct Play/ }).click();
  await page.getByRole('button', { name: /Play vs Robot/ }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(board3d(page)).toHaveAttribute('data-ready', 'true', { timeout: 60_000 });
  await page.getByRole('button', { name: /Hint/ }).click();
  await expect(board3d(page)).toHaveAttribute('data-arrows', /:green/, { timeout: 60_000 });
});

test('switching to Classic 2D is remembered after a reload', async ({ page }) => {
  await startTwoPlayers(page);
  await page.getByRole('button', { name: 'Classic 2D' }).click();
  await expect(page.locator('rect[data-square="e2"]')).toBeVisible();
  await expect(board3d(page)).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: /^Direct Play/ }).click();
  await page.getByRole('button', { name: /Two Players/ }).click();
  await expect(page.getByRole('button', { name: 'Classic 2D' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Battlefield 3D' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(board3d(page)).toHaveAttribute('data-ready', 'true', { timeout: 60_000 });
});

test('without WebGL the game falls back to the classic board', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type.startsWith('webgl')) return null;
      return (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await page.goto('/');
  await page.getByRole('button', { name: /^Direct Play/ }).click();
  await page.getByRole('button', { name: /Two Players/ }).click();
  await expect(page.getByRole('button', { name: 'Battlefield 3D' })).toBeDisabled();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.locator('rect[data-square="e2"]')).toBeVisible();
  await expect(page.getByText('This device cannot show the 3D battlefield, so the classic board is used.')).toBeVisible();
});

test('lessons keep the flat board even when 3D is chosen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Training/ }).click();
  await page.getByRole('button', { name: /^Academy/ }).click();
  await page.locator('[data-lesson="s1-board"]').click();
  await expect(page.locator('svg.board')).toBeVisible();
  await expect(board3d(page)).toHaveCount(0);
});
