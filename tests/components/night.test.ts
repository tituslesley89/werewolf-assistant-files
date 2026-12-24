import { flushPromises } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { nightPick, nightRecord, player } from '../builders';
import { mountApp } from './mount';

const pageText = () => document.body.textContent ?? '';

it('tells the Witch who was attacked and lets the moderator overrule the result', async () => {
  const players = [player('Ann', 'werewolf'), player('Bob'), player('Cat', 'witch'), player('Dan')];
  const { click } = await mountApp('/night', { players });
  await flushPromises();
  await click('Bob');
  await click('Next');
  expect(pageText()).toContain('BobAttacked tonight');
  await click('Next');
  expect(pageText()).toContain('Werewolf (Ann) attacked Bob');
  await click('Bob');
  await click('Dan');
  await click('Start the day');
  await flushPromises();
  expect(pageText()).toContain('3/4 players alive');
  expect(document.querySelector('.player-row--dead')?.textContent).toContain('Dan');
});

it('warns when a power was already used or repeated', async () => {
  const players = [player('Ann', 'huntress'), player('Bob', 'bodyguard'), player('Cat')];
  const nights = [nightRecord({
    picks: [nightPick('huntress', 'shoot', 'kill', 'x'), nightPick('bodyguard', 'protect', 'protect', 'cat')],
  })];
  const { click } = await mountApp('/night', { players, nights });
  await flushPromises();
  expect(pageText()).toContain('Cat was chosen last night');
  await click('Next');
  expect(pageText()).toContain('Already used on night 1');
});

it('goes home when there is nobody to moderate', async () => {
  const { router } = await mountApp('/night', { players: [] });
  await flushPromises();
  expect(router.currentRoute.value.name).toBe('home');
});
