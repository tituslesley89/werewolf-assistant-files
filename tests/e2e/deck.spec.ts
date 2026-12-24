import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

test('a deck can be built, resized and dealt', async ({ page }) => {
  await page.goto('./#/deck-builder');
  await expect(page.getByText(/^8 cards/)).toBeVisible();
  await page.getByRole('button', { name: 'One player more' }).click();
  await expect(page.getByTestId('player-count')).toHaveText('9');
  await expect(page.getByText(/^9 cards/)).toBeVisible();
  await expect(page.getByTestId('deck-change')).toContainText('Add 1');
  await page.getByRole('button', { name: 'Remove one Seer' }).click();
  await expect(page.getByText('1 card short for 9 players')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Deal these cards' })).toBeDisabled();
  await page.getByRole('button', { name: 'Fix' }).click();
  await page.getByRole('button', { name: 'Deal these cards' }).click();

  await page.getByRole('textbox', { name: 'Player name' }).fill('Ann');
  await page.getByRole('button', { name: /^Werewolf/ }).click();
  await expect(page.getByText('Ann, Werewolf')).toBeVisible();
  await page.getByRole('button', { name: 'Start with 8 cards left over' }).click();
  await expect(page.getByTestId('player-row')).toHaveCount(1);
});

test('the shared link explains every card', async ({ page }) => {
  await page.goto('./#/deck-builder');
  const cardCount = await page.getByTestId('deck-card').count();
  await page.getByRole('button', { name: 'Show the deck to players' }).click();
  await expect(page.getByTestId('qr')).toBeVisible();
  const link = await page.getByRole('link', { name: 'Open guide' }).getAttribute('href');
  expect(link).toContain('/werewolf-assistant/#/deck?cards=');

  await page.goto('about:blank');
  await page.goto(link!);
  await expect(page.getByText('This game has 8 cards')).toBeVisible();
  await expect(page.getByTestId('guide-card')).toHaveCount(cardCount);
  await page.getByTestId('guide-card').first().click();
  await expect(page.getByRole('heading', { name: 'You win when' })).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByTestId('role-detail')).toContainText('Villager team');
});

test('a phone camera can read the code for a big, varied deck', async ({ page }) => {
  const roles = ['werewolf', 'alphaWolf', 'wolfCub', 'minion', 'sorcerer', 'seer', 'auraSeer',
    'paranormalInvestigator', 'bodyguard', 'witch', 'huntress', 'troublemaker', 'hunter',
    'villageIdiot', 'doppelganger', 'cultLeader', 'countDracula', 'apprenticeExposer'];
  await openGame(page, roles);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByText('Show deck to players').click();
  const link = await page.getByRole('link', { name: 'Open guide' }).getAttribute('href');
  const screenshot = await page.getByTestId('qr').screenshot({ animations: 'disabled' });
  await page.addScriptTag({ path: 'node_modules/jsqr/dist/jsQR.js' });
  const decoded = await page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const { jsQR } = window as unknown as { jsQR: typeof import('jsqr').default };
    return jsQR(data, canvas.width, canvas.height)?.data;
  }, screenshot.toString('base64'));
  expect(decoded).toBe(link);
});

[null, { width: 844, height: 390 }, { width: 1280, height: 800 }].forEach((size) => {
  const label = size ? `${size.width}x${size.height}` : 'phone';
  test(`showing the QR code hides every player and role (${label})`, async ({ page }) => {
    if (size) await page.setViewportSize(size);
    await openGame(page, ['werewolf', 'seer', 'villager']);
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByText('Show deck to players').click();
    await expect(page.getByTestId('qr')).toBeVisible();
    const exposed = () => page.evaluate(() => {
      const panel = document.querySelector('[data-testid="qr"]')!.closest('.sheet')!;
      const { innerWidth: width, innerHeight: height } = window;
      const steps = Array.from({ length: 21 }, (_, index) => index / 20);
      return steps.flatMap((x) => steps.map((y) => (
        document.elementFromPoint(x * (width - 1), y * (height - 1))
      ))).filter((element) => !element || !panel.contains(element)).length;
    });
    await expect.poll(exposed).toBe(0);
  });
});

test('a broken link says what to do', async ({ page }) => {
  await page.goto('./#/deck?cards=nonsense');
  await expect(page.getByText('Ask your moderator to show you the QR code again')).toBeVisible();
});
