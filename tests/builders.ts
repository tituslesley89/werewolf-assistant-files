import type { NightPick, NightRecord, Player } from '@/domain/types';

export const player = (name: string, roleId = 'villager', extra: Partial<Player> = {}): Player => ({
  id: name.toLowerCase(), name, roleId, status: 'ALIVE', note: '', ...extra,
});

export const nightPick = (
  stepId: string,
  pickId: string,
  effect: NightPick['effect'],
  ...targetIds: string[]
): NightPick => ({
  stepId, pickId, effect, actorIds: [], targetIds,
});

export const nightRecord = (extra: Partial<NightRecord> = {}): NightRecord => ({
  number: 1, picks: [], deaths: [], saves: [], conversions: [], ...extra,
});

export const seededRandom = (seed: number) => {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
};
