import { describe, expect, it } from 'vitest';
import {
  addCard, balanceLabel, buildDeck, deckFromPlayers, deckScore, deckSize, decodeDeck, encodeDeck,
  remainingCards, resizeDeck, setCardCount, startingCards, wolfCount,
} from '@/domain/deck';
import { ROLES, getRole } from '@/domain/roles';
import type { Bias, Complexity } from '@/domain/types';
import { nightRecord, player, seededRandom } from '../builders';

const levels: Complexity[] = [1, 2, 3];
const biases: Bias[] = ['village', 'balanced', 'werewolf'];
const options = (playerCount: number, difficulty: Complexity = 2, bias: Bias = 'balanced') => (
  { playerCount, difficulty, bias }
);

describe('deck facts', () => {
  it('counts cards, wolves and balance', () => {
    const cards = {
      werewolf: 2, minion: 1, seer: 1, villager: 3,
    };
    expect(deckSize(cards)).toBe(7);
    expect(wolfCount(cards)).toBe(2);
    expect(deckScore(cards)).toBe(-8);
  });

  it('describes who has the advantage', () => {
    expect(balanceLabel(4)).toBe('Villagers favoured');
    expect(balanceLabel(3)).toBe('Balanced');
    expect(balanceLabel(-3)).toBe('Balanced');
    expect(balanceLabel(-4)).toBe('Werewolves favoured');
  });

  it('is derived from the players in a game', () => {
    expect(deckFromPlayers([player('Ann'), player('Bob'), player('Cat', 'seer')])).toEqual({ villager: 2, seer: 1 });
  });

  it('never reveals that somebody was turned into a werewolf', () => {
    const nights = [
      nightRecord({ conversions: [{ playerId: 'ann', fromRoleId: 'cursed', toRoleId: 'werewolf' }] }),
      nightRecord({ conversions: [{ playerId: 'ann', fromRoleId: 'werewolf', toRoleId: 'werewolf' }] }),
    ];
    expect(startingCards([player('Ann', 'werewolf'), player('Bob', 'seer')], nights))
      .toEqual({ cursed: 1, seer: 1 });
    expect(deckFromPlayers([player('Ann', 'Space Wolf'), player('Bob')])).toEqual({ villager: 1 });
  });

  it('knows which cards are still to be dealt', () => {
    expect(remainingCards({ villager: 2, seer: 1 }, [
      { name: 'Ann', roleId: 'seer' }, { name: 'Bob', roleId: 'villager' },
    ])).toEqual({ villager: 1 });
  });
});

describe('editing a deck', () => {
  it('adds and removes whole cards', () => {
    expect(setCardCount({ villager: 1 }, 'villager', 3)).toEqual({ villager: 3 });
    expect(setCardCount({ villager: 1, seer: 1 }, 'seer', 0)).toEqual({ villager: 1 });
    expect(setCardCount({ villager: 1 }, 'villager', -2)).toEqual({});
  });

  it('respects the number of copies', () => {
    expect(addCard({ seer: 1 }, 'seer')).toEqual({ seer: 1 });
    expect(addCard({}, 'mason')).toEqual({ mason: 2 });
    expect(addCard({ mason: 2 }, 'mason')).toEqual({ mason: 3 });
    expect(setCardCount({ mason: 2 }, 'mason', 1)).toEqual({});
  });
});

describe('building a deck', () => {
  it.each(levels.flatMap((level) => biases.map((bias) => [level, bias] as const)))(
    'builds valid decks for difficulty %i, %s',
    (level, bias) => {
      for (let count = 5; count <= 24; count += 1) {
        const cards = buildDeck(options(count, level, bias), seededRandom(count * 7 + level));
        expect(deckSize(cards)).toBe(count);
        expect(cards.seer).toBe(1);
        expect(wolfCount(cards)).toBeGreaterThanOrEqual(1);
        expect(wolfCount(cards)).toBeLessThan(count / 2);
        Object.entries(cards).forEach(([id, copies]) => {
          const role = getRole(id);
          expect(role.complexity).toBeLessThanOrEqual(level);
          expect(copies).toBeGreaterThanOrEqual(role.minCopies);
          expect(copies).toBeLessThanOrEqual(role.maxCopies);
          expect(role.houseRule).toBe(false);
        });
      }
    },
  );

  it('leans the way the moderator asks', () => {
    const average = (bias: Bias) => {
      const scores = Array.from({ length: 20 }, (_, seed) => (
        deckScore(buildDeck(options(12, 2, bias), seededRandom(seed + 1)))
      ));
      return scores.reduce((sum, score) => sum + score, 0) / scores.length;
    };
    expect(average('village')).toBeGreaterThan(3);
    expect(Math.abs(average('balanced'))).toBeLessThan(2);
    expect(average('werewolf')).toBeLessThan(-3);
  });

  const samples = (...args: Parameters<typeof options>) => (
    Array.from({ length: 30 }, (_, seed) => buildDeck(options(...args), seededRandom(seed + 1)))
  );
  const loners = (cards: Record<string, number>) => (
    Object.keys(cards).filter((id) => getRole(id).team === 'OTHER').length
  );

  const packSizes = [[5, 1], [9, 2], [14, 3], [18, 4]];
  it.each(packSizes)('puts the right pack in a %i player game', (count, wolves) => {
    samples(count).forEach((cards) => expect(wolfCount(cards)).toBe(wolves));
  });

  it('changes the size of the pack only towards the chosen side', () => {
    samples(14, 1, 'village').forEach((cards) => expect([2, 3]).toContain(wolfCount(cards)));
    const packs = samples(14, 1, 'werewolf').map(wolfCount);
    expect(packs).toContain(4);
    expect(Math.min(...packs)).toBeGreaterThanOrEqual(3);
  });

  it('limits players who win on their own', () => {
    expect(Math.max(...samples(14, 1).map(loners))).toBe(0);
    expect(Math.max(...samples(14, 2).map(loners))).toBe(1);
    expect(Math.max(...samples(14, 3).map(loners))).toBe(2);
  });

  it('sometimes swaps in one special werewolf', () => {
    const special = samples(14, 3).map((cards) => wolfCount(cards) - (cards.werewolf ?? 0));
    expect(new Set(special)).toEqual(new Set([0, 1]));
    samples(14, 1).forEach((cards) => expect(cards.werewolf).toBe(3));
  });

  it('gives most players a power only in complex games', () => {
    const villagers = (difficulty: Complexity) => (
      samples(16, difficulty).reduce((total, cards) => total + (cards.villager ?? 0), 0) / 30
    );
    expect(villagers(1)).toBeGreaterThan(villagers(3) + 3);
  });

  it('offers something different when shuffled', () => {
    const decks = Array.from({ length: 10 }, (_, seed) => (
      encodeDeck(buildDeck(options(12), seededRandom(seed + 1)))
    ));
    expect(new Set(decks).size).toBeGreaterThan(5);
  });
});

describe('players joining and leaving', () => {
  it('changes only the cards it has to', () => {
    const cards = buildDeck(options(9), seededRandom(3));
    const bigger = resizeDeck(cards, options(10), seededRandom(4));
    Object.entries(cards).forEach(([id, count]) => {
      expect(bigger[id]).toBeGreaterThanOrEqual(count);
    });
    expect(deckSize(bigger)).toBe(10);
  });

  it('keeps the deck playable over many changes', () => {
    let cards = buildDeck(options(8), seededRandom(5));
    [9, 10, 11, 12, 15, 11, 8, 6, 5].forEach((count) => {
      cards = resizeDeck(cards, options(count), seededRandom(count));
      expect(deckSize(cards)).toBe(count);
      expect(wolfCount(cards)).toBeGreaterThanOrEqual(1);
      expect(wolfCount(cards)).toBeLessThan(count / 2);
      expect(cards.seer).toBe(1);
      expect(cards.mason ?? 2).toBeGreaterThanOrEqual(2);
    });
  });

  it('keeps the pack, loners and balance right while growing and shrinking', () => {
    const start = buildDeck(options(8), seededRandom(9));
    const grown = resizeDeck(start, options(18), seededRandom(2));
    expect(wolfCount(grown)).toBe(4);
    expect(Object.keys(grown).filter((id) => getRole(id).team === 'OTHER').length).toBeLessThanOrEqual(1);
    expect(Math.abs(deckScore(grown))).toBeLessThanOrEqual(6);
    expect(wolfCount(resizeDeck(grown, options(9), seededRandom(2)))).toBe(2);
  });

  it('keeps leaning the chosen way as players join', () => {
    const start = { seer: 1, werewolf: 2, villager: 5 };
    const grow = (bias: Bias) => (
      deckScore(resizeDeck(start, options(11, 2, bias), seededRandom(3)))
    );
    expect(grow('village')).toBeGreaterThan(grow('werewolf') + 5);
  });

  it('leaves a deck of the right size alone', () => {
    const cards = { seer: 1, werewolf: 1, villager: 3 };
    expect(resizeDeck(cards, options(5), seededRandom(1))).toEqual(cards);
  });

  it('starts from scratch when there is no deck', () => {
    expect(deckSize(resizeDeck({}, options(7), seededRandom(1)))).toBe(7);
  });
});

describe('sharing a deck', () => {
  it('survives a round trip for every role', () => {
    const cards = Object.fromEntries(ROLES.map((role) => [role.id, role.minCopies]));
    expect(decodeDeck(encodeDeck(cards))).toEqual({ cards, unknown: [] });
  });

  it('uses a short link with multipliers', () => {
    expect(encodeDeck({ seer: 1, werewolf: 2, villager: 4 })).toBe('werewolf-2.villager-4.seer');
  });

  it('accepts repeated cards', () => {
    expect(decodeDeck('villager.villager-2.seer').cards).toEqual({ villager: 3, seer: 1 });
  });

  it('ignores anything it does not understand', () => {
    expect(decodeDeck('seer.space-wolf.dragon-2..villager-0.villager-x.villager-999')).toEqual({
      cards: { seer: 1 }, unknown: ['space-wolf', 'dragon-2', 'villager-0', 'villager-x', 'villager-999'],
    });
    expect(decodeDeck('')).toEqual({ cards: {}, unknown: [] });
    expect(decodeDeck('constructor.toString').cards).toEqual({});
    expect(decodeDeck('2seer.seer-2x').cards).toEqual({});
  });
});
