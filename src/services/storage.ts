import { v4 as uuid } from 'uuid';
import { normalisePlayer, type StoredPlayer } from '@/domain/players';
import type {
  ArchivedGame, GameState, Player, SavedSession,
} from '@/domain/types';

export const MAX_SESSIONS = 10;
export const MAX_GAMES = 20;

const KEYS = { sessions: 'gameSessions', game: 'currentGame', history: 'gameHistory' };

interface StoredSession {
  id: string;
  name: string;
  info: { players: StoredPlayer[] };
}

const read = <T>(key: string, fallback: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

const readSessions = (): StoredSession[] => (
  read<{ sessions?: StoredSession[] }>(KEYS.sessions, {}).sessions ?? []
);

const writeSessions = (sessions: StoredSession[]) => write(KEYS.sessions, { version: '2', sessions });

export const listSessions = (): SavedSession[] => readSessions().map(({ id, name, info }) => ({
  id, name, players: info.players.map(normalisePlayer),
}));

export const addSession = (name: string, players: Player[]) => (
  writeSessions([...readSessions(), { id: uuid(), name, info: { players } }])
);

export const deleteSession = (sessionId: string) => (
  writeSessions(readSessions().filter(({ id }) => id !== sessionId))
);

export const listGames = (): ArchivedGame[] => read<ArchivedGame[]>(KEYS.history, []);

export const archiveGame = (game: ArchivedGame) => (
  write(KEYS.history, [game, ...listGames()].slice(0, MAX_GAMES))
);

export const deleteGame = (gameId: string) => (
  write(KEYS.history, listGames().filter(({ id }) => id !== gameId))
);

export const loadGame = (): GameState | null => read<GameState | null>(KEYS.game, null);

export const saveGame = (game: GameState) => write(KEYS.game, game);
