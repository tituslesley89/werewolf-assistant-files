import type { Page } from '@playwright/test';

const savedPlayers = (roles: string[]) => roles.map((roleId, index) => ({
  id: `p${index}`, name: `Player ${index + 1}`, roleId, status: 'ALIVE', note: '',
}));

export const openGame = async (page: Page, roles: string[], path = '') => {
  await page.addInitScript((players) => {
    if (!localStorage.getItem('currentGame')) localStorage.setItem('currentGame', JSON.stringify({ players }));
  }, savedPlayers(roles));
  await page.goto(path || './');
};
