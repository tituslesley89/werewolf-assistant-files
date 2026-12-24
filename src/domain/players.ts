import { v4 as uuid } from 'uuid';
import { findRoleIdByName, getRole } from './roles';
import type { Player } from './types';

export interface StoredPlayer {
  id?: string;
  name: string;
  status?: string;
  note?: string;
  roleId?: string;
  role?: { name: string; [key: string]: unknown };
}

export const isAlive = (player: Player): boolean => player.status === 'ALIVE';

export const createPlayer = (name: string, roleId = ''): Player => ({
  id: uuid(), name: name.trim(), roleId, status: 'ALIVE', note: '',
});

export const normalisePlayer = (stored: StoredPlayer): Player => ({
  id: stored.id ?? uuid(),
  name: stored.name,
  roleId: stored.roleId ?? (stored.role ? findRoleIdByName(stored.role.name) : ''),
  status: stored.status === 'DEAD' ? 'DEAD' : 'ALIVE',
  note: stored.note ?? '',
});

export const gameStats = (players: Player[]) => {
  const alive = players.filter(isAlive);
  return {
    total: players.length,
    alive: alive.length,
    wolves: alive.filter(({ roleId }) => getRole(roleId).isWolf).length,
  };
};
