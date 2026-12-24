import { describe, expect, it } from 'vitest';
import { gameStats, normalisePlayer } from '@/domain/players';
import { player } from '../builders';

describe('players', () => {
  it('reads players saved by the old app', () => {
    expect(normalisePlayer({
      id: '1',
      name: 'Ann',
      status: 'DEAD',
      note: 'quiet',
      role: { name: 'Qupid', team: 'VILLAGER' },
    })).toEqual({
      id: '1', name: 'Ann', status: 'DEAD', note: 'quiet', roleId: 'cupid',
    });
  });

  it('keeps players saved by the new app', () => {
    const ann = player('Ann', 'seer');
    expect(normalisePlayer(ann)).toEqual(ann);
  });

  it('fills in anything that is missing', () => {
    expect(normalisePlayer({ id: '1', name: 'Ann' })).toEqual({
      id: '1', name: 'Ann', status: 'ALIVE', note: '', roleId: '',
    });
    expect(normalisePlayer({ name: 'Bob' }).id).not.toBe('');
  });

  it('counts the living', () => {
    expect(gameStats([
      player('Ann', 'werewolf'),
      player('Bob', 'alphaWolf', { status: 'DEAD' }),
      player('Cat', 'minion'),
      player('Dan'),
    ])).toEqual({ total: 4, alive: 3, wolves: 1 });
  });
});
