import { ROLES, getRole, isKnownRole } from './roles';
import type {
  Bias, Complexity, DealtCard, DeckCards, NightRecord, Player, Role,
} from './types';

export interface DeckOptions {
  playerCount: number;
  difficulty: Complexity;
  bias: Bias;
}

export type Random = () => number;

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 30;

const PLAYERS_PER_WOLF = 4.5;
const ATTEMPTS = 300;
const BALANCE_MARGIN = 3;
const RULE_WEIGHT = 100;
const TARGET_SCORE: Record<Bias, number> = { village: 6, balanced: 0, werewolf: -6 };
const EXTRA_WOLVES: Record<Bias, number[]> = { village: [0, -1], balanced: [0], werewolf: [0, 1] };
const SPECIAL_SHARE: Record<Complexity, number> = { 1: 0.4, 2: 0.65, 3: 0.9 };
const MAX_LONERS: Record<Complexity, number> = { 1: 0, 2: 1, 3: 2 };

const entries = (cards: DeckCards): [Role, number][] => (
  Object.entries(cards).map(([id, count]) => [getRole(id), count])
);

const sum = (cards: DeckCards, value: (role: Role) => number): number => (
  entries(cards).reduce((total, [role, count]) => total + value(role) * count, 0)
);

export const deckSize = (cards: DeckCards): number => sum(cards, () => 1);
export const deckScore = (cards: DeckCards): number => sum(cards, (role) => role.balance);
export const wolfCount = (cards: DeckCards): number => sum(cards, (role) => Number(role.isWolf));

export const balanceLabel = (score: number): string => {
  if (score > BALANCE_MARGIN) return 'Villagers favoured';
  return score < -BALANCE_MARGIN ? 'Werewolves favoured' : 'Balanced';
};

const countCards = (roleIds: string[]): DeckCards => (
  roleIds.reduce<DeckCards>((cards, id) => ({ ...cards, [id]: (cards[id] ?? 0) + 1 }), {})
);

export const deckFromPlayers = (players: Player[]): DeckCards => (
  countCards(players.map(({ roleId }) => roleId).filter(isKnownRole))
);

export const startingCards = (players: Player[], nights: NightRecord[]): DeckCards => {
  const conversions = nights.flatMap((night) => night.conversions);
  return deckFromPlayers(players.map((player) => ({
    ...player,
    roleId: conversions.find(({ playerId }) => playerId === player.id)?.fromRoleId ?? player.roleId,
  })));
};

export const setCardCount = (cards: DeckCards, id: string, count: number): DeckCards => {
  const { minCopies, maxCopies } = getRole(id);
  if (count >= minCopies) return { ...cards, [id]: Math.min(count, maxCopies) };
  return Object.fromEntries(Object.entries(cards).filter(([other]) => other !== id));
};

export const addCard = (cards: DeckCards, id: string): DeckCards => (
  setCardCount(cards, id, Math.max((cards[id] ?? 0) + 1, getRole(id).minCopies))
);

export const removeCard = (cards: DeckCards, id: string): DeckCards => (
  setCardCount(cards, id, (cards[id] ?? 0) - 1)
);

export const remainingCards = (cards: DeckCards, dealt: DealtCard[]): DeckCards => {
  const used = countCards(dealt.map(({ roleId }) => roleId));
  return Object.fromEntries(
    Object.entries(cards)
      .map(([id, count]): [string, number] => [id, count - (used[id] ?? 0)])
      .filter(([, count]) => count > 0),
  );
};

const shuffle = <T>(items: T[], random: Random): T[] => (
  items.map((item) => ({ item, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item)
);

const suggestable = (difficulty: Complexity): Role[] => (
  ROLES.filter(({ houseRule, complexity }) => !houseRule && complexity <= difficulty)
);

const wolfTarget = (playerCount: number): number => (
  Math.max(1, Math.round(playerCount / PLAYERS_PER_WOLF))
);

const drawDeck = ({ playerCount, difficulty, bias }: DeckOptions, random: Random): DeckCards => {
  const [extraWolves] = shuffle(EXTRA_WOLVES[bias], random);
  const wolves = Math.max(1, wolfTarget(playerCount) + extraWolves);
  const pool = shuffle(suggestable(difficulty), random);
  const specialWolf = pool.find(({ isWolf, id }) => isWolf && id !== 'werewolf');
  const useSpecialWolf = specialWolf && wolves > 1 && random() < 0.5;

  let cards: DeckCards = { seer: 1, werewolf: useSpecialWolf ? wolves - 1 : wolves };
  if (useSpecialWolf) cards = addCard(cards, specialWolf.id);

  let specials = Math.round((playerCount - deckSize(cards)) * SPECIAL_SHARE[difficulty]);
  let loners = MAX_LONERS[difficulty];
  pool.filter(({ isWolf, id }) => !isWolf && id !== 'seer' && id !== 'villager').forEach((role) => {
    const isLoner = role.team === 'OTHER';
    if (role.minCopies > specials || (isLoner && loners === 0)) return;
    cards = addCard(cards, role.id);
    specials -= role.minCopies;
    loners -= Number(isLoner);
  });

  const villagers = playerCount - deckSize(cards);
  return villagers > 0 ? { ...cards, villager: villagers } : cards;
};

const closest = (decks: DeckCards[], cost: (cards: DeckCards) => number): DeckCards => (
  decks.reduce((best, cards) => (cost(cards) < cost(best) ? cards : best))
);

export const buildDeck = (options: DeckOptions, random: Random = Math.random): DeckCards => {
  const decks = Array.from({ length: ATTEMPTS }, () => drawDeck(options, random));
  return closest(decks, (cards) => Math.abs(deckScore(cards) - TARGET_SCORE[options.bias]));
};

const resizeCost = (options: DeckOptions) => (cards: DeckCards): number => {
  const wolvesOff = Math.abs(wolfCount(cards) - wolfTarget(deckSize(cards)));
  const loners = sum(cards, ({ team }) => Number(team === 'OTHER'));
  const extraLoners = Math.max(0, loners - MAX_LONERS[options.difficulty]);
  return (wolvesOff + extraLoners) * RULE_WEIGHT
    + Math.abs(deckScore(cards) - TARGET_SCORE[options.bias]);
};

export const resizeDeck = (
  cards: DeckCards,
  options: DeckOptions,
  random: Random = Math.random,
): DeckCards => {
  const size = deckSize(cards);
  if (size === 0) return buildDeck(options, random);
  if (size === options.playerCount) return cards;

  const step = size < options.playerCount ? 1 : -1;
  const candidates = step > 0
    ? suggestable(options.difficulty).map(({ id }) => addCard(cards, id))
    : Object.keys(cards).filter((id) => id !== 'seer').map((id) => removeCard(cards, id));
  const valid = shuffle(candidates, random).filter((deck) => deckSize(deck) === size + step);
  return valid.length ? resizeDeck(closest(valid, resizeCost(options)), options, random) : cards;
};

export const encodeDeck = (cards: DeckCards): string => (
  ROLES.filter(({ id }) => cards[id])
    .map(({ id }) => (cards[id] > 1 ? `${id}-${cards[id]}` : id))
    .join('.')
);

export const decodeDeck = (code: string): { cards: DeckCards; unknown: string[] } => {
  const cards: DeckCards = {};
  const unknown: string[] = [];
  code.split('.').filter(Boolean).forEach((token) => {
    const [, id, multiplier = '1'] = /^([A-Za-z]+)(?:-(\d+))?$/.exec(token) ?? [];
    const count = Number(multiplier);
    const isValid = id && isKnownRole(id) && count >= 1 && count <= MAX_PLAYERS;
    if (isValid) cards[id] = (cards[id] ?? 0) + count;
    else unknown.push(token);
  });
  return { cards, unknown };
};
