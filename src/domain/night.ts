import { isAlive } from './players';
import { getRole } from './roles';
import type {
  InspectMode, NightAction, NightOutcome, NightPick, NightRecord, PickDefinition, Player, Role,
} from './types';

export interface NightStep {
  role: Role;
  night: NightAction;
  holders: Player[];
  allDead: boolean;
}

const PACK = 'werewolf';

const wakingRoleIds = (player: Player): string[] => {
  const role = getRole(player.roleId);
  return [...(role.wakesWith ? [role.wakesWith] : []), ...(role.night ? [role.id] : [])];
};

export const nightRoles = (players: Player[]): NightStep[] => {
  const holdersByRole = new Map<string, Player[]>();
  players.forEach((player) => wakingRoleIds(player).forEach((id) => {
    holdersByRole.set(id, [...(holdersByRole.get(id) ?? []), player]);
  }));
  return [...holdersByRole]
    .flatMap(([id, holders]) => {
      const role = getRole(id);
      return role.night
        ? [{
          role, night: role.night, holders, allDead: !holders.some(isAlive),
        }]
        : [];
    })
    .sort((a, b) => a.night.order - b.night.order);
};

const isRoleGone = (players: Player[], roleId: string): boolean => {
  const holders = players.filter((player) => player.roleId === roleId);
  return holders.length > 0 && !holders.some(isAlive);
};

export const nightSteps = (players: Player[], nightNumber: number): NightStep[] => (
  nightRoles(players).filter(({ night }) => (
    (!night.firstNightOnly || nightNumber === 1)
    && (!night.onlyAfterDeathOf || isRoleGone(players, night.onlyAfterDeathOf))
  ))
);

const picksFor = (stepId: string, pickId: string, history: NightRecord[]) => (
  history.flatMap(({ number, picks }) => picks
    .filter((pick) => pick.stepId === stepId && pick.pickId === pickId && pick.targetIds.length)
    .map((pick) => ({ number, targetIds: pick.targetIds })))
);

export const usedOnNight = (
  stepId: string,
  pickId: string,
  history: NightRecord[],
): number | null => (
  picksFor(stepId, pickId, history)[0]?.number ?? null
);

export const lastTargets = (stepId: string, pickId: string, history: NightRecord[]): string[] => (
  picksFor(stepId, pickId, history.slice(-1))[0]?.targetIds ?? []
);

export const pickLimit = (
  stepId: string,
  pick: PickDefinition,
  players: Player[],
  history: NightRecord[],
): number => {
  if (stepId !== PACK || !isRoleGone(players, 'wolfCub')) return pick.max;
  const revengeTaken = picksFor(stepId, pick.id, history)
    .some(({ targetIds }) => targetIds.length > 1);
  return revengeTaken ? pick.max : 2;
};

const seemsWolf = ({ isWolf, appearsAsWolf }: Role) => isWolf || appearsAsWolf;
const isPlain = ({ id }: Role) => id === 'villager' || id === PACK;

export const inspectTargets = (mode: InspectMode, targets: Player[]) => {
  const roles = targets.map(({ roleId }) => getRole(roleId));
  if (mode === 'exact') {
    return { positive: true, text: roles.map(({ emoji, name }) => `${emoji} ${name}`).join(', ') };
  }
  const checks = {
    wolf: { test: seemsWolf, yes: 'Yes, a werewolf', no: 'No, not a werewolf' },
    seer: { test: ({ id }: Role) => id === 'seer', yes: 'Yes, the Seer', no: 'No, not the Seer' },
    special: { test: (role: Role) => !isPlain(role), yes: 'Yes, a special role', no: 'No special role' },
  };
  const { test, yes, no } = checks[mode];
  const positive = roles.some(test);
  return { positive, text: positive ? yes : no };
};

const targetsOf = (picks: NightPick[], effect: NightPick['effect']): Set<string> => (
  new Set(picks.filter((pick) => pick.effect === effect).flatMap(({ targetIds }) => targetIds))
);

const activeBlessings = (history: NightRecord[], tonight: NightPick[]): Set<string> => {
  const blessed = new Set<string>();
  history.forEach(({ picks, saves }) => {
    targetsOf(picks, 'bless').forEach((id) => blessed.add(id));
    saves.filter(({ by }) => by === 'priest').forEach(({ playerId }) => blessed.delete(playerId));
  });
  targetsOf(tonight, 'bless').forEach((id) => blessed.add(id));
  return blessed;
};

const loversOf = (playerId: string, picks: NightPick[]): string[] => (
  picks.filter(({ effect, targetIds }) => effect === 'link' && targetIds.includes(playerId))
    .flatMap(({ targetIds }) => targetIds.filter((id) => id !== playerId))
);

interface NightInput {
  players: Player[];
  picks: NightPick[];
  history: NightRecord[];
}

export const resolveNight = ({ players, picks, history }: NightInput): NightOutcome => {
  const living = new Map(players.filter(isAlive).map((player) => [player.id, player]));
  const deaths = new Map<string, string[]>();
  const saves = new Map<string, string>();
  const conversions = new Map<string, string>();
  const protectedIds = targetsOf(picks, 'protect');
  const healedIds = targetsOf(picks, 'heal');
  const turnedIds = targetsOf(picks, 'convert');
  const blessedIds = activeBlessings(history, picks);

  const kill = (id: string, reason: string) => deaths.set(id, [...(deaths.get(id) ?? []), reason]);

  const attack = (target: Player, sourceId: string) => {
    const { id, roleId } = target;
    const byPack = sourceId === PACK;
    if (protectedIds.has(id)) saves.set(id, 'bodyguard');
    else if (byPack && healedIds.has(id)) saves.set(id, 'witch');
    else if (blessedIds.has(id)) saves.set(id, 'priest');
    else if (byPack && (turnedIds.has(id) || roleId === 'cursed')) conversions.set(id, roleId);
    else if (byPack && roleId === 'toughGuy') saves.set(id, 'toughGuy');
    else kill(id, getRole(sourceId).name);
  };

  picks.filter(({ effect }) => effect === 'kill').forEach(({ stepId, targetIds }) => {
    targetIds.forEach((id) => {
      const target = living.get(id);
      if (target) attack(target, stepId);
    });
  });

  history.at(-1)?.saves
    .filter(({ by, playerId }) => by === 'toughGuy' && living.has(playerId))
    .forEach(({ playerId }) => kill(playerId, 'Wounds'));

  const allPicks = [...history.flatMap((record) => record.picks), ...picks];
  [...deaths.keys()].forEach((id) => {
    loversOf(id, allPicks)
      .filter((loverId) => living.has(loverId) && !deaths.has(loverId))
      .forEach((loverId) => kill(loverId, 'Heartbreak'));
  });

  return {
    deaths: [...deaths].map(([playerId, reasons]) => ({ playerId, reasons })),
    saves: [...saves].filter(([id]) => !deaths.has(id)).map(([playerId, by]) => ({ playerId, by })),
    conversions: [...conversions].filter(([id]) => !deaths.has(id))
      .map(([playerId, fromRoleId]) => ({ playerId, fromRoleId, toRoleId: PACK })),
  };
};
