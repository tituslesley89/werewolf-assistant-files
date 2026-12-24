export type Team = 'VILLAGER' | 'WEREWOLF' | 'OTHER';
export type Complexity = 1 | 2 | 3;
type PlayerStatus = 'ALIVE' | 'DEAD';
export type Bias = 'village' | 'balanced' | 'werewolf';
export type Winner = 'VILLAGER' | 'WEREWOLF' | 'OTHER';

export type InspectMode = 'wolf' | 'seer' | 'special' | 'exact';
type PickEffect = 'kill' | 'heal' | 'protect' | 'bless' | 'convert' | 'link' | 'inspect' | 'mark';

export interface PickDefinition {
  id: string;
  label: string;
  effect: PickEffect;
  max: number;
  once?: boolean;
  noRepeat?: boolean;
  attackedOnly?: boolean;
  inspect?: InspectMode;
}

export interface NightAction {
  order: number;
  script: string;
  picks: PickDefinition[];
  firstNightOnly?: boolean;
  onlyAfterDeathOf?: string;
}

export interface Role {
  id: string;
  name: string;
  emoji: string;
  team: Team;
  isWolf: boolean;
  appearsAsWolf: boolean;
  balance: number;
  complexity: Complexity;
  minCopies: number;
  maxCopies: number;
  summary: string;
  details: string;
  winsWhen: string;
  houseRule: boolean;
  onDeath?: string;
  wakesWith?: string;
  night?: NightAction;
}

export interface Player {
  id: string;
  name: string;
  roleId: string;
  status: PlayerStatus;
  note: string;
}

export type DeckCards = Record<string, number>;

interface Deck {
  cards: DeckCards;
  playerCount: number;
  difficulty: Complexity;
  bias: Bias;
}

export interface NightPick {
  stepId: string;
  pickId: string;
  effect: PickEffect;
  actorIds: string[];
  targetIds: string[];
}

interface NightDeath {
  playerId: string;
  reasons: string[];
}

interface NightSave {
  playerId: string;
  by: string;
}

interface NightConversion {
  playerId: string;
  fromRoleId: string;
  toRoleId: string;
}

export interface NightOutcome {
  deaths: NightDeath[];
  saves: NightSave[];
  conversions: NightConversion[];
}

export interface NightRecord extends NightOutcome {
  number: number;
  picks: NightPick[];
}

interface ActiveNight {
  number: number;
  stepIndex: number;
  selections: Record<string, string[]>;
}

export interface DealtCard {
  name: string;
  roleId: string;
}

interface Deal {
  queue: string[];
  assigned: DealtCard[];
}

export interface GameState {
  id: string;
  startedAt: number;
  roundStartedAt: number | null;
  players: Player[];
  deck: Deck;
  nights: NightRecord[];
  activeNight: ActiveNight | null;
  deal: Deal | null;
}

export interface ArchivedGame {
  id: string;
  startedAt: number;
  endedAt: number;
  winner: Winner | null;
  players: Player[];
  nights: NightRecord[];
}

export interface SavedSession {
  id: string;
  name: string;
  players: Player[];
}
