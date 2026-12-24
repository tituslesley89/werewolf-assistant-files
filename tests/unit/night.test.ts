import { describe, expect, it } from 'vitest';
import {
  inspectTargets, nightSteps, nightRoles, pickLimit, resolveNight, usedOnNight,
} from '@/domain/night';
import { getRole } from '@/domain/roles';
import type { NightPick, NightRecord } from '@/domain/types';
import { nightPick, nightRecord, player } from '../builders';

const ids = (steps: { role: { id: string } }[]) => steps.map((step) => step.role.id);

describe('night roles', () => {
  it('lists a role once however many players hold it', () => {
    const players = [player('Ann', 'werewolf'), player('Bob', 'werewolf'), player('Cat', 'seer')];
    expect(ids(nightRoles(players))).toEqual(['werewolf', 'seer']);
  });

  it('lists the pack once when only special werewolves are in play', () => {
    const players = [player('Ann', 'loneWolf'), player('Bob', 'wolfCub')];
    const [step, ...rest] = nightRoles(players);
    expect(rest).toEqual([]);
    expect(step.role.id).toBe('werewolf');
    expect(step.holders.map(({ name }) => name)).toEqual(['Ann', 'Bob']);
  });

  it('gives the Alpha Wolf a turn after the pack', () => {
    expect(ids(nightRoles([player('Ann', 'alphaWolf')]))).toEqual(['werewolf', 'alphaWolf']);
  });

  it('leaves out roles that sleep all night', () => {
    expect(nightRoles([player('Ann'), player('Bob', 'hunter')])).toEqual([]);
  });
});

describe('night steps', () => {
  it('calls first-night roles only on the first night', () => {
    const players = [player('Ann', 'cupid'), player('Bob', 'werewolf')];
    expect(ids(nightSteps(players, 1))).toEqual(['cupid', 'werewolf']);
    expect(ids(nightSteps(players, 2))).toEqual(['werewolf']);
  });

  it('keeps calling dead roles so their death is not revealed', () => {
    const [step] = nightSteps([player('Ann', 'seer', { status: 'DEAD' })], 2);
    expect(step.allDead).toBe(true);
    expect(nightSteps([player('Ann', 'seer'), player('Bob', 'seer', { status: 'DEAD' })], 2)[0].allDead).toBe(false);
  });

  it('wakes the Apprentice Seer only after the Seer dies', () => {
    const apprentice = player('Ann', 'apprenticeSeer');
    expect(ids(nightSteps([apprentice, player('Bob', 'seer')], 1))).toEqual(['seer']);
    expect(ids(nightSteps([apprentice, player('Bob', 'seer', { status: 'DEAD' })], 2)))
      .toEqual(['seer', 'apprenticeSeer']);
    expect(ids(nightSteps([apprentice], 2))).toEqual([]);
  });
});

describe('pick limits', () => {
  const [attack] = getRole('werewolf').night!.picks;
  const dead = { status: 'DEAD' as const };

  it('allows one victim normally', () => {
    expect(pickLimit('werewolf', attack, [player('Ann', 'wolfCub')], [])).toBe(1);
  });

  it('allows two victims once after the Wolf Cub dies', () => {
    const players = [player('Ann', 'wolfCub', dead), player('Bob', 'werewolf')];
    const revenge = nightRecord({ picks: [nightPick('werewolf', 'attack', 'kill', 'x', 'y')] });
    expect(pickLimit('werewolf', attack, players, [])).toBe(2);
    expect(pickLimit('werewolf', attack, players, [revenge])).toBe(1);
  });

  it('does not change other roles', () => {
    const [shoot] = getRole('huntress').night!.picks;
    expect(pickLimit('huntress', shoot, [player('Ann', 'wolfCub', dead)], [])).toBe(1);
  });
});

describe('once per game powers', () => {
  it('finds the night a power was used', () => {
    const history = [
      nightRecord({ number: 1, picks: [nightPick('witch', 'poison', 'kill')] }),
      nightRecord({ number: 2, picks: [nightPick('witch', 'poison', 'kill', 'ann')] }),
    ];
    expect(usedOnNight('witch', 'poison', history)).toBe(2);
    expect(usedOnNight('witch', 'heal', history)).toBeNull();
    expect(usedOnNight('huntress', 'poison', history)).toBeNull();
  });
});

describe('inspections', () => {
  const answer = (mode: 'wolf' | 'seer' | 'special' | 'exact', ...roles: string[]) => (
    inspectTargets(mode, roles.map((role, index) => player(`P${index}`, role)))
  );

  it('tells the Seer who is a werewolf', () => {
    expect(answer('wolf', 'werewolf')).toEqual({ positive: true, text: 'Yes, a werewolf' });
    expect(answer('wolf', 'villager')).toEqual({ positive: false, text: 'No, not a werewolf' });
    expect(answer('wolf', 'lycan').positive).toBe(true);
    expect(answer('wolf', 'minion').positive).toBe(false);
  });

  it('checks a whole group at once', () => {
    expect(answer('wolf', 'villager', 'werewolf', 'seer').positive).toBe(true);
  });

  it('finds the Seer', () => {
    expect(answer('seer', 'seer')).toEqual({ positive: true, text: 'Yes, the Seer' });
    expect(answer('seer', 'witch')).toEqual({ positive: false, text: 'No, not the Seer' });
  });

  it('senses special roles', () => {
    expect(answer('special', 'witch')).toEqual({ positive: true, text: 'Yes, a special role' });
    expect(answer('special', 'villager')).toEqual({ positive: false, text: 'No special role' });
    expect(answer('special', 'werewolf').positive).toBe(false);
  });

  it('shows the exact role', () => {
    expect(answer('exact', 'witch')).toEqual({ positive: true, text: '🧪 Witch' });
  });
});

describe('resolving a night', () => {
  const players = [
    player('Ann'), player('Bob', 'cursed'), player('Cat', 'toughGuy'), player('Dan', 'seer'),
    player('Eve', 'villager', { status: 'DEAD' }),
  ];
  const attack = (...targets: string[]) => nightPick('werewolf', 'attack', 'kill', ...targets);
  const resolve = (picks: NightPick[], history: NightRecord[] = []) => (
    resolveNight({ players, picks, history })
  );

  it('has nothing to report on a quiet night', () => {
    expect(resolve([])).toEqual({ deaths: [], saves: [], conversions: [] });
  });

  it('suggests that an attacked player dies', () => {
    expect(resolve([attack('ann')]).deaths).toEqual([{ playerId: 'ann', reasons: ['Werewolf'] }]);
  });

  it('combines the reasons for one death', () => {
    expect(resolve([attack('ann'), nightPick('huntress', 'shoot', 'kill', 'ann')]).deaths)
      .toEqual([{ playerId: 'ann', reasons: ['Werewolf', 'Huntress'] }]);
  });

  it('ignores players who are already dead or missing', () => {
    expect(resolve([attack('eve', 'nobody')]).deaths).toEqual([]);
  });

  it('lets the Bodyguard stop every attack', () => {
    const outcome = resolve([
      attack('ann'),
      nightPick('witch', 'poison', 'kill', 'ann'),
      nightPick('bodyguard', 'protect', 'protect', 'ann'),
    ]);
    expect(outcome).toEqual({ deaths: [], saves: [{ playerId: 'ann', by: 'bodyguard' }], conversions: [] });
  });

  it('lets the Witch heal a werewolf attack but not other attacks', () => {
    const heal = nightPick('witch', 'heal', 'heal', 'ann');
    expect(resolve([attack('ann'), heal]).saves).toEqual([{ playerId: 'ann', by: 'witch' }]);
    const shot = resolve([attack('ann'), heal, nightPick('huntress', 'shoot', 'kill', 'ann')]);
    expect(shot.deaths).toEqual([{ playerId: 'ann', reasons: ['Huntress'] }]);
    expect(shot.saves).toEqual([]);
  });

  it('keeps a blessing until it saves somebody', () => {
    const blessed = nightRecord({ number: 1, picks: [nightPick('priest', 'bless', 'bless', 'ann')] });
    const spent = nightRecord({ number: 2, saves: [{ playerId: 'ann', by: 'priest' }] });
    expect(resolve([attack('ann')], [blessed]).saves).toEqual([{ playerId: 'ann', by: 'priest' }]);
    expect(resolve([attack('ann')], [blessed, spent]).deaths).toHaveLength(1);
    expect(resolve([attack('ann'), nightPick('priest', 'bless', 'bless', 'ann')]).deaths).toEqual([]);
  });

  it('turns the Cursed only when the werewolves attack', () => {
    expect(resolve([attack('bob')])).toEqual({
      deaths: [], saves: [], conversions: [{ playerId: 'bob', fromRoleId: 'cursed', toRoleId: 'werewolf' }],
    });
    expect(resolve([nightPick('huntress', 'shoot', 'kill', 'bob')]).deaths).toHaveLength(1);
  });

  it('turns a victim chosen by the Alpha Wolf', () => {
    const turn = nightPick('alphaWolf', 'turn', 'convert', 'ann');
    expect(resolve([attack('ann'), turn]).conversions).toEqual([{ playerId: 'ann', fromRoleId: 'villager', toRoleId: 'werewolf' }]);
    expect(resolve([turn]).conversions).toEqual([]);
    const shot = nightPick('huntress', 'shoot', 'kill', 'ann');
    expect(resolve([attack('ann'), turn, shot]).conversions).toEqual([]);
  });

  it('delays the death of the Tough Guy by one night', () => {
    const first = resolve([attack('cat')]);
    expect(first.saves).toEqual([{ playerId: 'cat', by: 'toughGuy' }]);
    expect(first.deaths).toEqual([]);
    const second = resolve([], [nightRecord({ saves: first.saves })]);
    expect(second.deaths).toEqual([{ playerId: 'cat', reasons: ['Wounds'] }]);
    const later = [nightRecord({ saves: first.saves }), nightRecord({ number: 2 })];
    expect(resolve([], later).deaths).toEqual([]);
  });

  it('breaks the heart of a surviving lover', () => {
    const linked = nightRecord({ picks: [nightPick('cupid', 'link', 'link', 'ann', 'dan')] });
    expect(resolve([attack('dan')], [linked]).deaths).toEqual([
      { playerId: 'dan', reasons: ['Werewolf'] },
      { playerId: 'ann', reasons: ['Heartbreak'] },
    ]);
    expect(resolve([attack('ann', 'dan')], [linked]).deaths.map(({ reasons }) => reasons))
      .toEqual([['Werewolf'], ['Werewolf']]);
    expect(resolve([attack('bob')], [linked]).deaths).toEqual([]);
  });
});
