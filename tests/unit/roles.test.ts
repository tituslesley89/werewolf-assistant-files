import { describe, expect, it } from 'vitest';
import {
  ROLES, findRoleIdByName, getRole, isKnownRole, teamColor,
} from '@/domain/roles';

describe('role catalogue', () => {
  it('keeps every role from the original app', () => {
    const original = ['Werewolf', 'Villager', 'Hunter', 'Seer', 'Tanner', 'Bodyguard', 'Lycan',
      'Village Idiot', 'Huntress', 'Beholder', 'Priest', 'Count Dracula', 'Apprentice Exposer',
      'Illuminati', 'Qupid'];
    original.forEach((name) => expect(isKnownRole(findRoleIdByName(name)), name).toBe(true));
  });

  it('has unique names and night positions', () => {
    const orders = ROLES.flatMap((role) => (role.night ? [role.night.order] : []));
    expect(new Set(ROLES.map((role) => role.name)).size).toBe(ROLES.length);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('explains every role to a new player', () => {
    ROLES.forEach((role) => {
      expect(role.emoji, role.id).not.toBe('');
      expect(role.summary.length, role.id).toBeGreaterThan(10);
      expect(role.details.length, role.id).toBeGreaterThan(30);
      expect(role.winsWhen.length, role.id).toBeGreaterThan(10);
    });
  });

  it('separates real werewolves from their helpers', () => {
    expect(getRole('alphaWolf').isWolf).toBe(true);
    expect(getRole('minion')).toMatchObject({ team: 'WEREWOLF', isWolf: false });
  });

  it('lets the Oracle learn one exact role per game', () => {
    const oracle = getRole('oracle');
    expect(oracle).toMatchObject({
      name: 'Oracle',
      team: 'VILLAGER',
      houseRule: false,
      summary: 'One night per game, learn a player\'s exact role.',
    });
    expect(oracle.night?.picks).toEqual([
      expect.objectContaining({
        effect: 'inspect', inspect: 'exact', once: true, max: 1,
      }),
    ]);
  });

  it('falls back safely for unknown roles', () => {
    expect(getRole('Space Wolf')).toMatchObject({ name: 'Space Wolf', team: 'OTHER' });
    expect(getRole('').name).toBe('No role');
    expect(isKnownRole('Space Wolf')).toBe(false);
    expect(findRoleIdByName('Space Wolf')).toBe('Space Wolf');
  });

  it('gives each team its own colour', () => {
    expect(teamColor('WEREWOLF')).toBe('werewolf');
    expect(teamColor('VILLAGER')).toBe('villager');
    expect(teamColor('OTHER')).toBe('loner');
  });
});
