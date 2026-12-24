import {
  beforeEach, describe, expect, it,
} from 'vitest';
import { effectScope, nextTick } from 'vue';
import { listGames, loadGame } from '@/services/storage';
import { createGameStore } from '@/store/game';
import { deckSize } from '@/domain/deck';

type Store = ReturnType<typeof createGameStore>;
let store: Store;
const names = () => store.state.players.map(({ name }) => name);
const find = (name: string) => store.state.players.find((player) => player.name === name)!;
const seat = (...pairs: [string, string][]) => {
  pairs.forEach(([name, role]) => store.addPlayer(name, role));
};

beforeEach(() => {
  store = createGameStore();
});

describe('players', () => {
  it('can be added, changed and removed', () => {
    seat(['Ann ', 'seer'], ['Bob', 'villager']);
    store.updatePlayer(find('Bob').id, { name: 'Rob', roleId: 'witch' });
    expect(names()).toEqual(['Ann', 'Rob']);
    expect(find('Rob').roleId).toBe('witch');
    store.removePlayer(find('Ann').id);
    expect(names()).toEqual(['Rob']);
  });

  it('are still saved after the screen that opened the game closes', async () => {
    const screen = effectScope();
    screen.run(() => {
      store = createGameStore();
    });
    screen.stop();
    seat(['Ann', 'seer']);
    await nextTick();
    expect(loadGame()?.players).toHaveLength(1);
  });

  it('can be killed and revived', () => {
    seat(['Ann', 'seer']);
    store.toggleAlive(find('Ann').id);
    expect(find('Ann').status).toBe('DEAD');
    store.toggleAlive(find('Ann').id);
    expect(find('Ann').status).toBe('ALIVE');
  });

  it('are still there after the page reloads', async () => {
    seat(['Ann', 'seer']);
    await nextTick();
    expect(loadGame()?.players[0].name).toBe('Ann');
    expect(createGameStore().state.players[0].name).toBe('Ann');
  });
});

describe('nights', () => {
  beforeEach(() => seat(['Ann', 'werewolf'], ['Bob', 'villager'], ['Cat', 'seer']));

  it('walks through the night and records it', () => {
    store.startNight();
    expect(store.state.activeNight).toMatchObject({ number: 1, stepIndex: 0 });
    expect(store.state.roundStartedAt).not.toBeNull();
    store.select('werewolf', 'attack', [find('Bob').id]);
    expect(store.tonight.value).toEqual([{
      stepId: 'werewolf', pickId: 'attack', effect: 'kill', actorIds: [find('Ann').id], targetIds: [find('Bob').id],
    }]);
    store.goToStep(1);
    expect(store.state.activeNight?.stepIndex).toBe(1);
    store.finishNight(store.outcome.value);
    expect(find('Bob').status).toBe('DEAD');
    expect(store.state.activeNight).toBeNull();
    expect(store.state.nights[0]).toMatchObject({ number: 1, deaths: [{ reasons: ['Werewolf'] }] });
    store.startNight();
    expect(store.state.activeNight?.number).toBe(2);
  });

  it('resumes a night instead of restarting it', () => {
    store.startNight();
    store.goToStep(1);
    store.startNight();
    expect(store.state.activeNight?.stepIndex).toBe(1);
  });

  it('records only what the moderator confirms', () => {
    store.startNight();
    store.select('werewolf', 'attack', [find('Bob').id]);
    store.finishNight({
      deaths: [], saves: [], conversions: [{ playerId: find('Bob').id, fromRoleId: 'villager', toRoleId: 'werewolf' }],
    });
    expect(find('Bob')).toMatchObject({ status: 'ALIVE', roleId: 'werewolf' });
  });

  it('forgets a potion for somebody who is no longer the victim', () => {
    store.updatePlayer(find('Cat').id, { roleId: 'witch' });
    store.startNight();
    store.select('werewolf', 'attack', [find('Bob').id]);
    store.select('witch', 'heal', [find('Bob').id]);
    expect(store.tonight.value).toHaveLength(2);
    store.select('werewolf', 'attack', [find('Cat').id]);
    expect(store.tonight.value.map(({ pickId }) => pickId)).toEqual(['attack']);
  });

  it('can be cancelled without a trace', () => {
    store.startNight();
    store.cancelNight();
    expect(store.state.activeNight).toBeNull();
    expect(store.state.nights).toEqual([]);
    expect(listGames()).toEqual([]);
  });

  it('keeps a record of the game it replaces', () => {
    seat(['Ann', 'seer']);
    store.startNight();
    store.finishNight({ deaths: [], saves: [], conversions: [] });
    store.openPlayers([]);
    expect(listGames()).toHaveLength(1);
  });
});

describe('dealing cards', () => {
  it('gives players the cards from the deck', () => {
    store.state.deck.cards = { seer: 1, villager: 1 };
    store.startDeal(['Ann', 'Bob']);
    store.dealCard('Ann', 'seer');
    expect(store.state.deal).toEqual({ queue: ['Bob'], assigned: [{ name: 'Ann', roleId: 'seer' }] });
    expect(store.cardsLeft.value).toEqual({ villager: 1 });
    store.dealCard('Zoe', 'villager');
    store.finishDeal();
    expect(names()).toEqual(['Ann', 'Zoe']);
    expect(find('Ann')).toMatchObject({ roleId: 'seer', status: 'ALIVE', note: '' });
    expect(store.state.deal).toBeNull();
  });

  it('can take a card back', () => {
    store.state.deck.cards = { seer: 1 };
    store.startDeal(['Ann', 'Bob']);
    store.dealCard('Ann', 'seer');
    store.undoDeal(0);
    expect(store.state.deal).toEqual({ queue: ['Ann', 'Bob'], assigned: [] });
  });

  it('can skip somebody who has left', () => {
    store.startDeal(['Ann', 'Bob']);
    store.skipPlayer('Ann');
    expect(store.state.deal?.queue).toEqual(['Bob']);
  });
});

describe('the next game', () => {
  beforeEach(() => {
    seat(['Ann', 'werewolf'], ['Bob', 'villager']);
    store.toggleAlive(find('Bob').id);
    store.startNight();
    store.finishNight({ deaths: [], saves: [], conversions: [] });
  });

  it('archives the old game and keeps the players and cards', () => {
    const oldId = store.state.id;
    store.nextGame({ winner: 'WEREWOLF', keepPlayers: true });
    expect(listGames()[0]).toMatchObject({ id: oldId, winner: 'WEREWOLF', nights: [{ number: 1 }] });
    expect(listGames()[0].players.map(({ name }) => name)).toEqual(['Ann', 'Bob']);
    expect(store.state).toMatchObject({
      players: [], nights: [], deal: { queue: ['Ann', 'Bob'], assigned: [] }, roundStartedAt: null,
    });
    expect(store.state.deck.cards).toEqual({ werewolf: 1, villager: 1 });
    expect(store.state.deck.playerCount).toBe(2);
    expect(store.state.id).not.toBe(oldId);
  });

  it('uses a deck that was prepared in advance', () => {
    store.state.deck.cards = { seer: 1, werewolf: 1 };
    store.nextGame({ winner: null, keepPlayers: true });
    expect(store.state.deck.cards).toEqual({ seer: 1, werewolf: 1 });
  });

  it('can start with nobody', () => {
    store.nextGame({ winner: null, keepPlayers: false });
    expect(store.state.players).toEqual([]);
    expect(store.state.deal).toBeNull();
  });

  it('deals the original cards again when somebody was turned', () => {
    store.startNight();
    store.finishNight({
      deaths: [],
      saves: [],
      conversions: [{ playerId: find('Bob').id, fromRoleId: 'cursed', toRoleId: 'werewolf' }],
    });
    store.nextGame({ winner: null, keepPlayers: true });
    expect(store.state.deck.cards).toEqual({ werewolf: 1, cursed: 1 });
  });

  it('does not archive an empty game', () => {
    store.nextGame({ winner: null, keepPlayers: false });
    store.nextGame({ winner: null, keepPlayers: false });
    expect(listGames()).toHaveLength(1);
  });
});

describe('the deck', () => {
  it('follows the number of players', () => {
    store.suggestDeck();
    const { playerCount } = store.state.deck;
    expect(deckSize(store.state.deck.cards)).toBe(playerCount);
    store.setPlayerCount(playerCount + 1);
    expect(deckSize(store.state.deck.cards)).toBe(playerCount + 1);
    store.setPlayerCount(2);
    expect(store.state.deck.playerCount).toBe(5);
    store.setPlayerCount(99);
    expect(store.state.deck.playerCount).toBe(30);
  });
});

describe('opening a saved session', () => {
  it('starts a fresh game with a copy of its players', () => {
    seat(['Ann', 'seer']);
    const saved = [{ ...find('Ann'), name: 'Zed' }];
    store.openPlayers(saved);
    store.updatePlayer(saved[0].id, { name: 'Changed' });
    expect(saved[0].name).toBe('Zed');
    expect(names()).toEqual(['Changed']);
    expect(store.state.nights).toEqual([]);
    expect(listGames()).toEqual([]);
  });

  it('keeps a record of the game it replaces', () => {
    seat(['Ann', 'seer']);
    store.startNight();
    store.finishNight({ deaths: [], saves: [], conversions: [] });
    store.openPlayers([]);
    expect(listGames()).toHaveLength(1);
  });
});
