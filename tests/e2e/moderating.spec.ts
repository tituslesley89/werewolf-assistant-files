import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

test('changing a role takes two taps', async ({ page }) => {
  await openGame(page, ['werewolf', 'villager']);
  await page.getByRole('button', { name: 'Edit Player 2' }).click();
  await page.getByRole('button', { name: 'Witch', exact: true }).click();
  await expect(page.getByTestId('player-row').last()).toContainText('Witch');
  await page.reload();
  await expect(page.getByTestId('player-row').last()).toContainText('Witch');
});

test('several players can be added in a row', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Seer', exact: true }).click();
  await expect(page.getByText('Enter a name first')).toBeVisible();
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Ann');
  await page.getByRole('button', { name: 'Seer', exact: true }).click();
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Bob');
  await page.getByRole('button', { name: 'Witch', exact: true }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByTestId('player-row')).toHaveCount(2);
});

test('the wizard guides a whole night and records it', async ({ page }) => {
  await openGame(page, ['werewolf', 'werewolf', 'seer', 'bodyguard', 'witch', 'villager', 'hunter']);
  await page.getByRole('link', { name: 'Night', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Werewolf', exact: true })).toBeVisible();
  await expect(page.getByText('1 of 4')).toBeVisible();
  await page.getByRole('button', { name: 'Player 7' }).click();
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByRole('button', { name: 'Player 1' }).click();
  await expect(page.getByTestId('inspect-result')).toContainText('Yes, a werewolf');
  await page.reload();
  await expect(page.getByTestId('inspect-result')).toContainText('Yes, a werewolf');
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByRole('button', { name: 'Player 3' }).click();
  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.getByRole('button', { name: 'Player 7 Attacked tonight' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.getByRole('heading', { name: 'Night 1 summary' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Player 7 Cause: Werewolf' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('The Hunter chooses somebody')).toBeVisible();
  await page.getByRole('button', { name: 'Start the day' }).click();

  await expect(page.getByText('6/7 players alive')).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByText('Night history').click();
  await expect(page.getByText('Player 7 died (Werewolf)')).toBeVisible();
});

test('a dead role is still called', async ({ page }) => {
  await openGame(page, ['seer']);
  await page.getByRole('button', { name: 'Kill Player 1' }).click();
  await page.getByRole('link', { name: 'Night', exact: true }).click();
  await expect(page.getByText('Call this role anyway')).toBeVisible();
});

test('the next game keeps the players and only asks for cards', async ({ page }) => {
  await openGame(page, ['werewolf', 'seer', 'villager']);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByText('Next game').click();
  await page.getByText('Villager team').click();
  await page.getByRole('button', { name: 'Deal to the same players' }).click();
  await page.getByRole('button', { name: 'Villager', exact: true }).click();
  await page.getByRole('button', { name: 'Werewolf', exact: true }).click();
  await page.getByRole('button', { name: 'Seer', exact: true }).click();
  await page.getByRole('button', { name: 'Start the game' }).click();
  await expect(page.getByTestId('player-row')).toHaveText([/Player 1.*Villager/, /Player 2.*Werewolf/, /Player 3.*Seer/]);
});

test('groups saved by the old app still open', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gameSessions', JSON.stringify({
    version: '1',
    sessions: [{
      id: 's',
      name: 'Friday',
      info: {
        players: ['Ann', 'Bob'].map((name) => ({
          id: name, name, status: 'ALIVE', note: '', role: { name: 'Werewolf', team: 'WEREWOLF', nightActionOrder: 1 },
        })),
      },
    }],
  })));
  await page.goto('./');
  await page.getByRole('button', { name: 'Open a saved group' }).click();
  await page.getByText('Friday').click();
  await expect(page.getByTestId('player-row')).toHaveCount(2);
  await page.getByRole('link', { name: 'Night', exact: true }).click();
  await expect(page.getByText('1 of 1')).toBeVisible();
});
