import { v4 as uuid } from 'uuid';
import {
  computed, effectScope, reactive, watch,
} from 'vue';
import {
  MAX_PLAYERS, MIN_PLAYERS, buildDeck, deckSize, remainingCards, resizeDeck, startingCards,
} from '@/domain/deck';
import { nightSteps, resolveNight } from '@/domain/night';
import { createPlayer } from '@/domain/players';
import type {
  GameState, NightOutcome, NightPick, Player, Winner,
} from '@/domain/types';
import { archiveGame, loadGame, saveGame } from '@/services/storage';

export const createGame = (): GameState => ({
  id: uuid(),
  startedAt: Date.now(),
  roundStartedAt: null,
  players: [],
  deck: {
    cards: {}, playerCount: 8, difficulty: 1, bias: 'balanced',
  },
  nights: [],
  activeNight: null,
  deal: null,
});

const selectionKey = (stepId: string, pickId: string) => `${stepId}/${pickId}`;

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const createGameStore = () => {
  const state = reactive<GameState>({ ...createGame(), ...loadGame() });
  effectScope(true).run(() => watch(state, () => saveGame(state)));

  const findPlayer = (id: string) => state.players.find((player) => player.id === id);

  const steps = computed(() => (
    state.activeNight ? nightSteps(state.players, state.activeNight.number) : []
  ));

  const selected = (stepId: string, pickId: string): string[] => (
    state.activeNight?.selections[selectionKey(stepId, pickId)] ?? []
  );

  const attackedIds = computed(() => selected('werewolf', 'attack'));

  const tonight = computed((): NightPick[] => steps.value.flatMap(({ role, night, holders }) => (
    night.picks.map(({ id, effect, attackedOnly }) => ({
      stepId: role.id,
      pickId: id,
      effect,
      actorIds: holders.map((holder) => holder.id),
      targetIds: selected(role.id, id)
        .filter((targetId) => !attackedOnly || attackedIds.value.includes(targetId)),
    })).filter(({ targetIds }) => targetIds.length > 0)
  )));

  const outcome = computed(() => resolveNight({
    players: state.players, picks: tonight.value, history: state.nights,
  }));

  const cardsLeft = computed(() => remainingCards(state.deck.cards, state.deal?.assigned ?? []));

  const addPlayer = (name: string, roleId: string) => {
    state.players.push(createPlayer(name, roleId));
  };

  const updatePlayer = (id: string, changes: Partial<Omit<Player, 'id'>>) => {
    const player = findPlayer(id);
    if (player) Object.assign(player, changes);
  };

  const removePlayer = (id: string) => {
    state.players = state.players.filter((player) => player.id !== id);
  };

  const toggleAlive = (id: string) => {
    updatePlayer(id, { status: findPlayer(id)?.status === 'ALIVE' ? 'DEAD' : 'ALIVE' });
  };

  const markRound = () => {
    state.roundStartedAt = Date.now();
  };

  const startNight = () => {
    if (state.activeNight) return;
    state.activeNight = { number: state.nights.length + 1, stepIndex: 0, selections: {} };
    markRound();
  };

  const goToStep = (index: number) => {
    if (state.activeNight) state.activeNight.stepIndex = index;
  };

  const select = (stepId: string, pickId: string, targetIds: string[]) => {
    if (state.activeNight) state.activeNight.selections[selectionKey(stepId, pickId)] = targetIds;
  };

  const cancelNight = () => {
    state.activeNight = null;
  };

  const finishNight = (confirmed: NightOutcome) => {
    if (!state.activeNight) return;
    state.nights.push(copy({
      number: state.activeNight.number, picks: tonight.value, ...confirmed,
    }));
    confirmed.deaths.forEach(({ playerId }) => updatePlayer(playerId, { status: 'DEAD' }));
    confirmed.conversions.forEach(({ playerId, toRoleId }) => (
      updatePlayer(playerId, { roleId: toRoleId })
    ));
    cancelNight();
  };

  const startDeal = (queue: string[]) => {
    state.deal = { queue: [...queue], assigned: [] };
  };

  const skipPlayer = (name: string) => {
    if (!state.deal) return;
    const index = state.deal.queue.indexOf(name);
    if (index >= 0) state.deal.queue.splice(index, 1);
  };

  const dealCard = (name: string, roleId: string) => {
    if (!state.deal) return;
    skipPlayer(name);
    state.deal.assigned.push({ name, roleId });
  };

  const undoDeal = (index: number) => {
    const [card] = state.deal?.assigned.splice(index, 1) ?? [];
    if (card) state.deal?.queue.unshift(card.name);
  };

  const resetGame = (changes: Partial<GameState> = {}) => {
    Object.assign(state, createGame(), { deck: state.deck }, changes);
  };

  const finishDeal = () => {
    const dealt = state.deal?.assigned ?? [];
    const players = dealt.map(({ name, roleId }) => createPlayer(name, roleId));
    resetGame({ players });
  };

  const archiveCurrent = (winner: Winner | null) => {
    const {
      id, startedAt, players, nights,
    } = state;
    archiveGame(copy({
      id, startedAt, endedAt: Date.now(), winner, players, nights,
    }));
  };

  const nextGame = ({ winner, keepPlayers }: { winner: Winner | null; keepPlayers: boolean }) => {
    const { players, nights, deck } = state;
    if (players.length) archiveCurrent(winner);
    if (keepPlayers && players.length) {
      if (deckSize(deck.cards) !== players.length) deck.cards = startingCards(players, nights);
      deck.playerCount = players.length;
    }
    resetGame();
    if (keepPlayers) startDeal(players.map(({ name }) => name));
  };

  const openPlayers = (players: Player[]) => {
    if (state.nights.length) archiveCurrent(null);
    resetGame({ players: copy(players) });
  };

  const suggestDeck = () => {
    state.deck.cards = buildDeck(state.deck);
  };

  const setPlayerCount = (count: number) => {
    state.deck.playerCount = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, count));
    state.deck.cards = resizeDeck(state.deck.cards, state.deck);
  };

  return {
    state,
    steps,
    tonight,
    outcome,
    attackedIds,
    cardsLeft,
    selected,
    addPlayer,
    updatePlayer,
    removePlayer,
    toggleAlive,
    markRound,
    startNight,
    goToStep,
    select,
    cancelNight,
    finishNight,
    startDeal,
    skipPlayer,
    dealCard,
    undoDeal,
    finishDeal,
    nextGame,
    openPlayers,
    suggestDeck,
    setPlayerCount,
  };
};

let shared: ReturnType<typeof createGameStore> | undefined;

export const useGame = () => {
  shared ??= createGameStore();
  return shared;
};
