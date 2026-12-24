import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

const manyPlayers = Array.from({ length: 20 }, () => 'villager');

test('the last player is never hidden behind the bottom toolbar', async ({ page }) => {
  await openGame(page, manyPlayers);
  const lastRow = page.getByTestId('player-row').last();
  const clearance = async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const row = (await lastRow.boundingBox())!;
    const bar = (await page.getByTestId('bottom-bar').boundingBox())!;
    return bar.y - (row.y + row.height);
  };
  await expect.poll(clearance).toBeGreaterThanOrEqual(8);
  await lastRow.getByRole('button', { name: 'Kill Player 20' }).click();
  await expect(lastRow.getByRole('button', { name: 'Revive Player 20' })).toBeVisible();
});

test('the whole toolbar stays on screen with touch-sized buttons', async ({ page }) => {
  await openGame(page, manyPlayers);
  const bar = page.getByTestId('bottom-bar');
  const { height } = (page.viewportSize()!);
  const box = (await bar.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(height);
  await Promise.all(['Add', 'Mark time', 'Night'].map(async (name) => {
    const button = bar.getByText(name, { exact: true });
    await expect(button).toBeInViewport({ ratio: 1 });
    const target = (await bar.locator('.v-btn', { hasText: name }).boundingBox())!;
    expect(target.height).toBeGreaterThanOrEqual(44);
    expect(target.y + target.height).toBeLessThanOrEqual(height);
  }));
});

const pages = ['', '#/deck-builder', '#/night', '#/history', '#/deck?cards=werewolf-2.paranormalInvestigator.villager-5'];
pages.forEach((path) => test(`nothing overflows sideways on /${path}`, async ({ page }) => {
  await openGame(page, ['werewolf', 'paranormalInvestigator', 'witch'], `./${path}`);
  await expect(page.locator('.page')).toBeVisible();
  const overflow = await page.evaluate(() => (
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  ));
  expect(overflow).toBeLessThanOrEqual(0);
}));
