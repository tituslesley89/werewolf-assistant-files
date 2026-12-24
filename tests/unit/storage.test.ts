import {
  describe, expect, it, vi,
} from 'vitest';
import {
  addSession, archiveGame, deleteGame, deleteSession, listGames, listSessions, loadGame,
  MAX_GAMES, saveGame,
} from '@/services/storage';
import { createGame } from '@/store/game';
import { player } from '../builders';

const archived = (id: string) => ({
  id, startedAt: 1, endedAt: 2, winner: null, players: [], nights: [],
});

describe('saved sessions', () => {
  it('opens sessions saved by the old app', () => {
    localStorage.setItem('gameSessions', JSON.stringify({
      version: '1',
      sessions: [{
        id: 's1',
        name: 'Friday',
        info: {
          players: [{
            id: 'a', name: 'Ann', status: 'ALIVE', note: '', role: { name: 'Werewolf', team: 'WEREWOLF', nightActionOrder: 1 },
          }],
        },
      }],
    }));
    expect(listSessions()).toEqual([{ id: 's1', name: 'Friday', players: [player('Ann', 'werewolf', { id: 'a' })] }]);
  });

  it('adds and deletes sessions', () => {
    addSession('One', [player('Ann')]);
    addSession('Two', []);
    const [one, two] = listSessions();
    expect(one).toMatchObject({ name: 'One', players: [player('Ann')] });
    deleteSession(one.id);
    expect(listSessions()).toEqual([two]);
    deleteSession('missing');
    expect(listSessions()).toHaveLength(1);
  });

  it('survives damaged storage', () => {
    localStorage.setItem('gameSessions', '{oops');
    localStorage.setItem('currentGame', 'null');
    expect(listSessions()).toEqual([]);
    expect(loadGame()).toBeNull();
  });
});

describe('game history', () => {
  it('shows the newest game first and forgets the oldest', () => {
    for (let index = 0; index <= MAX_GAMES; index += 1) archiveGame(archived(`g${index}`));
    const games = listGames();
    expect(games).toHaveLength(MAX_GAMES);
    expect(games[0].id).toBe(`g${MAX_GAMES}`);
    expect(games.at(-1)?.id).toBe('g1');
  });

  it('deletes one game', () => {
    archiveGame(archived('a'));
    archiveGame(archived('b'));
    deleteGame('b');
    expect(listGames().map(({ id }) => id)).toEqual(['a']);
  });
});

describe('current game', () => {
  it('is restored after a reload', () => {
    const game = { ...createGame(), players: [player('Ann')] };
    saveGame(game);
    expect(loadGame()).toEqual(game);
  });

  it('does not break the game when storage is full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('full');
    });
    expect(() => saveGame(createGame())).not.toThrow();
  });
});
