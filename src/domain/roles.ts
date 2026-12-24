import type {
  Complexity, NightAction, PickDefinition, Role, Team,
} from './types';

interface RoleInput {
  name: string;
  emoji: string;
  team: Team;
  balance: number;
  complexity: Complexity;
  summary: string;
  details: string;
  isWolf?: boolean;
  appearsAsWolf?: boolean;
  minCopies?: number;
  maxCopies?: number;
  winsWhen?: string;
  houseRule?: boolean;
  onDeath?: string;
  wakesWith?: string;
  night?: NightAction;
}

const TEAM_GOAL: Record<Team, string> = {
  VILLAGER: 'Every werewolf has been eliminated.',
  WEREWOLF: 'The werewolves equal or outnumber everyone else.',
  OTHER: 'You meet your own personal goal.',
};

const pick = (
  id: string,
  label: string,
  effect: PickDefinition['effect'],
  extra: Partial<PickDefinition> = {},
): PickDefinition => ({
  id, label, effect, max: 1, ...extra,
});

const catalogue = {
  werewolf: {
    name: 'Werewolf',
    emoji: '🐺',
    team: 'WEREWOLF',
    isWolf: true,
    balance: -6,
    complexity: 1,
    maxCopies: 20,
    summary: 'Hunts a villager every night with the pack.',
    details: 'Each night, along with the wolves, choose a player to eliminate',
    night: {
      order: 10,
      script: 'Werewolves, wake up and choose a victim.',
      picks: [pick('attack', 'Who do they attack?', 'kill')],
    },
  },
  alphaWolf: {
    name: 'Alpha Wolf',
    emoji: '👑',
    team: 'WEREWOLF',
    isWolf: true,
    balance: -9,
    complexity: 3,
    summary: 'A werewolf who can turn one victim into a werewolf.',
    details: 'You wake and hunt with the werewolves. Once per game, you may turn the pack\'s victim into a werewolf instead of killing them.',
    wakesWith: 'werewolf',
    night: {
      order: 11,
      script: 'Alpha Wolf, do you want to turn tonight\'s victim?',
      picks: [pick('turn', 'Turn the victim?', 'convert', { once: true, attackedOnly: true })],
    },
  },
  wolfCub: {
    name: 'Wolf Cub',
    emoji: '🐾',
    team: 'WEREWOLF',
    isWolf: true,
    balance: -8,
    complexity: 2,
    summary: 'If you die, the pack takes revenge.',
    details: 'You wake and hunt with the werewolves. If you are eliminated, the werewolves choose two victims on the following night.',
    wakesWith: 'werewolf',
    onDeath: 'The werewolves choose two victims next night.',
  },
  loneWolf: {
    name: 'Lone Wolf',
    emoji: '🌑',
    team: 'WEREWOLF',
    isWolf: true,
    balance: -5,
    complexity: 3,
    summary: 'Hunts with the pack but wants to win alone.',
    details: 'You wake and hunt with the werewolves, but sharing their victory is not enough. You need to outlast the rest of the pack too.',
    winsWhen: 'You are the last werewolf alive and the werewolves win.',
    wakesWith: 'werewolf',
  },
  minion: {
    name: 'Minion',
    emoji: '😈',
    team: 'WEREWOLF',
    balance: -6,
    complexity: 2,
    summary: 'Knows the werewolves and helps them win.',
    details: 'On the first night you learn who the werewolves are, but they do not learn about you. You look like a villager to the Seer. Protect the pack, even with your own life.',
    night: {
      order: 12,
      firstNightOnly: true,
      script: 'Minion, wake up. Werewolves, keep your eyes closed and raise a thumb.',
      picks: [],
    },
  },
  sorcerer: {
    name: 'Sorcerer',
    emoji: '🔮',
    team: 'WEREWOLF',
    balance: -3,
    complexity: 2,
    summary: 'Searches for the Seer on behalf of the werewolves.',
    details: 'Each night you point at a player and learn whether they are the Seer. You are on the werewolf team, but you do not wake with the pack or know who they are.',
    night: {
      order: 14,
      script: 'Sorcerer, wake up and look for the Seer.',
      picks: [pick('inspect', 'Who do they check?', 'inspect', { inspect: 'seer' })],
    },
  },
  villager: {
    name: 'Villager',
    emoji: '🧑‍🌾',
    team: 'VILLAGER',
    balance: 1,
    complexity: 1,
    maxCopies: 20,
    summary: 'No special power, just your wits and your vote.',
    details: 'You sleep through the night. During the day, listen carefully, ask questions and vote for whoever you believe is a werewolf.',
  },
  seer: {
    name: 'Seer',
    emoji: '👁️',
    team: 'VILLAGER',
    balance: 7,
    complexity: 1,
    summary: 'Checks one player each night to spot werewolves.',
    details: 'Each night you point at a player and the moderator tells you whether they are a werewolf. Share what you know carefully, because the werewolves want you gone.',
    night: {
      order: 20,
      script: 'Seer, wake up and choose somebody to check.',
      picks: [pick('inspect', 'Who do they check?', 'inspect', { inspect: 'wolf' })],
    },
  },
  auraSeer: {
    name: 'Aura Seer',
    emoji: '✨',
    team: 'VILLAGER',
    balance: 3,
    complexity: 2,
    summary: 'Senses which players have a special role.',
    details: 'Each night you point at a player and learn whether they are something other than a plain Villager or plain Werewolf.',
    night: {
      order: 21,
      script: 'Aura Seer, wake up and choose somebody to check.',
      picks: [pick('inspect', 'Who do they check?', 'inspect', { inspect: 'special' })],
    },
  },
  apprenticeSeer: {
    name: 'Apprentice Seer',
    emoji: '🎓',
    team: 'VILLAGER',
    balance: 4,
    complexity: 2,
    summary: 'Takes over if the Seer dies.',
    details: 'You begin without a power. Once the Seer has been eliminated, you wake each night and check players in their place.',
    night: {
      order: 22,
      onlyAfterDeathOf: 'seer',
      script: 'Apprentice Seer, wake up and choose somebody to check.',
      picks: [pick('inspect', 'Who do they check?', 'inspect', { inspect: 'wolf' })],
    },
  },
  paranormalInvestigator: {
    name: 'Paranormal Investigator',
    emoji: '🔦',
    team: 'VILLAGER',
    balance: 3,
    complexity: 3,
    summary: 'Once per game, checks three neighbours at once.',
    details: 'Once per game, you point at a player at night. You learn whether at least one werewolf is among that player and the two people sitting beside them.',
    night: {
      order: 23,
      script: 'Paranormal Investigator, do you want to investigate tonight?',
      picks: [pick('inspect', 'Pick the player and both neighbours', 'inspect', { inspect: 'wolf', max: 3, once: true })],
    },
  },
  beholder: {
    name: 'Beholder',
    emoji: '👀',
    team: 'VILLAGER',
    balance: 2,
    complexity: 2,
    summary: 'Knows who the Seer is from the start.',
    details: 'On the first night you learn who the Seer is. Support them, but do not give them away to the werewolves.',
    night: {
      order: 24,
      firstNightOnly: true,
      script: 'Beholder, wake up. Seer, keep your eyes closed and raise a thumb.',
      picks: [],
    },
  },
  oracle: {
    name: 'Oracle',
    emoji: '🏛️',
    team: 'VILLAGER',
    balance: 3,
    complexity: 2,
    summary: 'One night per game, learn a player\'s exact role.',
    details: 'One night per game, learn a player\'s exact role.',
    night: {
      order: 25,
      script: 'Oracle, do you want to learn somebody\'s role tonight?',
      picks: [pick('inspect', 'Whose role do they learn?', 'inspect', { inspect: 'exact', once: true })],
    },
  },
  bodyguard: {
    name: 'Bodyguard',
    emoji: '🛡️',
    team: 'VILLAGER',
    balance: 3,
    complexity: 1,
    summary: 'Protects one player each night.',
    details: 'Each night you choose a player who cannot be killed that night. You cannot protect the same player on two nights in a row.',
    night: {
      order: 30,
      script: 'Bodyguard, wake up and choose somebody to protect.',
      picks: [pick('protect', 'Who do they protect?', 'protect', { noRepeat: true })],
    },
  },
  witch: {
    name: 'Witch',
    emoji: '🧪',
    team: 'VILLAGER',
    balance: 4,
    complexity: 2,
    summary: 'Has one healing potion and one poison.',
    details: 'You have two potions, each usable once per game. One saves the werewolves\' victim that night. The other kills a player of your choice.',
    night: {
      order: 40,
      script: 'Witch, wake up. This is tonight\'s victim. Will you use a potion?',
      picks: [
        pick('heal', 'Save the victim?', 'heal', { once: true, attackedOnly: true }),
        pick('poison', 'Poison somebody?', 'kill', { once: true }),
      ],
    },
  },
  huntress: {
    name: 'Huntress',
    emoji: '🏹',
    team: 'VILLAGER',
    balance: 3,
    complexity: 2,
    summary: 'Can kill one player at night, once per game.',
    details: 'Once per game, you may wake at night and eliminate a player of your choice. Choose well, because you only have one arrow.',
    night: {
      order: 50,
      script: 'Huntress, do you want to use your arrow tonight?',
      picks: [pick('shoot', 'Who do they shoot?', 'kill', { once: true })],
    },
  },
  spellcaster: {
    name: 'Spellcaster',
    emoji: '🤫',
    team: 'VILLAGER',
    balance: 1,
    complexity: 2,
    summary: 'Silences one player for the next day.',
    details: 'Each night you choose a player who may not speak during the following day. They can still vote.',
    night: {
      order: 60,
      script: 'Spellcaster, wake up and choose somebody to silence.',
      picks: [pick('silence', 'Who is silenced tomorrow?', 'mark')],
    },
  },
  oldHag: {
    name: 'Old Hag',
    emoji: '🧹',
    team: 'VILLAGER',
    balance: 1,
    complexity: 2,
    summary: 'Sends one player away for the next day.',
    details: 'Each night you choose a player who must leave the village during the following day. They cannot take part in the discussion or the vote.',
    night: {
      order: 61,
      script: 'Old Hag, wake up and choose somebody to send away.',
      picks: [pick('banish', 'Who is sent away tomorrow?', 'mark')],
    },
  },
  troublemaker: {
    name: 'Troublemaker',
    emoji: '🔥',
    team: 'VILLAGER',
    balance: 2,
    complexity: 2,
    summary: 'Once per game, causes a double elimination.',
    details: 'Once per game, you can stir up trouble at night. On the following day the village eliminates two players instead of one.',
    night: {
      order: 62,
      script: 'Troublemaker, do you want to stir up trouble tomorrow? If so, point at yourself.',
      picks: [pick('trouble', 'Stirring up trouble? Pick the Troublemaker', 'mark', { once: true })],
    },
  },
  priest: {
    name: 'Priest',
    emoji: '⛪',
    team: 'VILLAGER',
    balance: 3,
    complexity: 2,
    summary: 'Blesses a player, saving them from one attack.',
    details: 'Once per game, you bless a player at night. The blessing stays until it saves them from one night-time attack.',
    night: {
      order: 90,
      script: 'Priest, wake up. Do you want to bless somebody?',
      picks: [pick('bless', 'Who is blessed?', 'bless', { once: true })],
    },
  },
  apprenticeExposer: {
    name: 'Apprentice Exposer',
    emoji: '📸',
    team: 'VILLAGER',
    balance: 3,
    complexity: 3,
    houseRule: true,
    summary: 'Once per game, uncovers a player\'s exact role.',
    details: 'Once per game, you choose a player at night and the moderator shows you exactly which role they have.',
    night: {
      order: 101,
      script: 'Apprentice Exposer, do you want to expose somebody tonight?',
      picks: [pick('inspect', 'Who do they expose?', 'inspect', { inspect: 'exact', once: true })],
    },
  },
  cupid: {
    name: 'Cupid',
    emoji: '💘',
    team: 'VILLAGER',
    balance: -3,
    complexity: 2,
    summary: 'Links two lovers on the first night.',
    details: 'On the first night you choose two players to fall in love. If one of them dies, the other dies of heartbreak.',
    night: {
      order: 2,
      firstNightOnly: true,
      script: 'Cupid, wake up and choose two lovers.',
      picks: [pick('link', 'Who falls in love?', 'link', { max: 2 })],
    },
  },
  mason: {
    name: 'Mason',
    emoji: '🧱',
    team: 'VILLAGER',
    balance: 2,
    complexity: 2,
    minCopies: 2,
    maxCopies: 3,
    summary: 'Knows the other Masons are innocent.',
    details: 'On the first night you wake with the other Masons and learn who they are. You can trust each other completely.',
    night: {
      order: 3,
      firstNightOnly: true,
      script: 'Masons, wake up and look for each other.',
      picks: [],
    },
  },
  hunter: {
    name: 'Hunter',
    emoji: '🎯',
    team: 'VILLAGER',
    balance: 3,
    complexity: 1,
    summary: 'Takes somebody with you when you die.',
    details: 'When you are eliminated, day or night, you immediately choose another player to be eliminated with you.',
    onDeath: 'The Hunter chooses somebody to take with them.',
  },
  mayor: {
    name: 'Mayor',
    emoji: '🎩',
    team: 'VILLAGER',
    balance: 2,
    complexity: 1,
    summary: 'Your vote counts twice.',
    details: 'Whenever the village votes, your vote is worth two. You can keep that secret or use it to gain trust.',
  },
  prince: {
    name: 'Prince',
    emoji: '🤴',
    team: 'VILLAGER',
    balance: 3,
    complexity: 1,
    summary: 'Survives being voted out.',
    details: 'If the village votes to eliminate you, reveal your card and stay in the game. You can still be killed at night.',
  },
  lycan: {
    name: 'Lycan',
    emoji: '🌕',
    team: 'VILLAGER',
    appearsAsWolf: true,
    balance: -1,
    complexity: 2,
    summary: 'Innocent, but looks like a werewolf to the Seer.',
    details: 'You are an ordinary villager, except that the Seer is told you are a werewolf. Be ready to defend yourself.',
  },
  cursed: {
    name: 'Cursed',
    emoji: '🩸',
    team: 'VILLAGER',
    balance: -3,
    complexity: 2,
    summary: 'Becomes a werewolf if the pack attacks you.',
    details: 'You start as a villager. If the werewolves attack you, you survive and join them as a werewolf from then on.',
    winsWhen: 'Your current team wins: villagers at first, werewolves once turned.',
  },
  toughGuy: {
    name: 'Tough Guy',
    emoji: '💪',
    team: 'VILLAGER',
    balance: 3,
    complexity: 2,
    summary: 'Survives a werewolf attack for one more day.',
    details: 'If the werewolves attack you, you live through the next day and die of your wounds the following night.',
  },
  diseased: {
    name: 'Diseased',
    emoji: '🤒',
    team: 'VILLAGER',
    balance: 3,
    complexity: 2,
    summary: 'Makes the werewolves sick if they eat you.',
    details: 'If the werewolves kill you, they become ill and cannot choose a victim on the following night.',
    onDeath: 'If the werewolves killed them, the werewolves skip next night\'s attack.',
  },
  villageIdiot: {
    name: 'Village Idiot',
    emoji: '🤪',
    team: 'VILLAGER',
    balance: 2,
    complexity: 1,
    summary: 'Always votes to eliminate.',
    details: 'You must vote for elimination every single time, no matter who is accused.',
  },
  pacifist: {
    name: 'Pacifist',
    emoji: '🕊️',
    team: 'VILLAGER',
    balance: -1,
    complexity: 1,
    summary: 'Always votes to spare.',
    details: 'You must vote to let the accused player live every time, even when you are sure they are a werewolf.',
  },
  drunk: {
    name: 'Drunk',
    emoji: '🍺',
    team: 'VILLAGER',
    balance: 3,
    complexity: 3,
    summary: 'Discovers their real role on the third night.',
    details: 'You begin as a villager with no power. On the third night the moderator gives you your real role, which could be on any team.',
    winsWhen: 'The team of your real role wins.',
  },
  doppelganger: {
    name: 'Doppelgänger',
    emoji: '🪞',
    team: 'OTHER',
    balance: -2,
    complexity: 3,
    summary: 'Takes over another player\'s role when they die.',
    details: 'On the first night you choose a player. When that player is eliminated, you secretly take on their role and team.',
    winsWhen: 'Your current team wins. Until you copy a role, you count as a villager.',
    night: {
      order: 1,
      firstNightOnly: true,
      script: 'Doppelgänger, wake up and choose somebody to copy.',
      picks: [pick('copy', 'Who do they copy?', 'mark')],
    },
  },
  tanner: {
    name: 'Tanner',
    emoji: '🪢',
    team: 'OTHER',
    balance: -2,
    complexity: 2,
    summary: 'Wants to be eliminated.',
    details: 'You hate your job and want out. Act suspicious enough to be voted out, without making it obvious.',
    winsWhen: 'You are eliminated.',
  },
  cultLeader: {
    name: 'Cult Leader',
    emoji: '🕯️',
    team: 'OTHER',
    balance: 1,
    complexity: 3,
    summary: 'Recruits a new cult member every night.',
    details: 'Each night you add a player to your cult. They are not told, and they keep their own role and team.',
    winsWhen: 'Everybody still alive is in your cult.',
    night: {
      order: 70,
      script: 'Cult Leader, wake up and choose somebody to recruit.',
      picks: [pick('recruit', 'Who joins the cult?', 'mark')],
    },
  },
  hoodlum: {
    name: 'Hoodlum',
    emoji: '🧢',
    team: 'OTHER',
    balance: 0,
    complexity: 3,
    summary: 'Bets on two players being eliminated.',
    details: 'On the first night you choose two players. You need both of them gone while you are still alive.',
    winsWhen: 'Both chosen players are eliminated and you are alive at the end.',
    night: {
      order: 4,
      firstNightOnly: true,
      script: 'Hoodlum, wake up and choose two players.',
      picks: [pick('bet', 'Which two players?', 'mark', { max: 2 })],
    },
  },
  countDracula: {
    name: 'Count Dracula',
    emoji: '🧛',
    team: 'OTHER',
    balance: -6,
    complexity: 3,
    houseRule: true,
    summary: 'Bites a player each night to build a following.',
    details: 'Each night you bite one player. Bitten players keep their role, but they count towards your victory.',
    winsWhen: 'Everybody else still alive has been bitten.',
    night: {
      order: 100,
      script: 'Count Dracula, wake up and choose somebody to bite.',
      picks: [pick('bite', 'Who is bitten?', 'mark')],
    },
  },
  illuminati: {
    name: 'Illuminati',
    emoji: '🔺',
    team: 'OTHER',
    balance: -2,
    complexity: 3,
    houseRule: true,
    summary: 'Pulls the strings and aims to survive.',
    details: 'You belong to neither the villagers nor the werewolves. Influence both sides without drawing attention to yourself.',
    winsWhen: 'You are still alive when the game ends.',
  },
} satisfies Record<string, RoleInput>;

type RoleId = keyof typeof catalogue;

const toRole = (id: string, input: RoleInput): Role => ({
  isWolf: false,
  appearsAsWolf: false,
  minCopies: 1,
  maxCopies: 1,
  houseRule: false,
  winsWhen: TEAM_GOAL[input.team],
  ...input,
  id,
});

export const ROLES: Role[] = Object.entries(catalogue).map(([id, input]) => toRole(id, input));

const byId = new Map(ROLES.map((role) => [role.id, role]));

const LEGACY_NAMES: Record<string, RoleId> = { Qupid: 'cupid' };

export const isKnownRole = (id: string): boolean => byId.has(id);

export const getRole = (id: string): Role => byId.get(id) ?? toRole(id, {
  name: id || 'No role',
  emoji: '❔',
  team: 'OTHER',
  balance: 0,
  complexity: 3,
  summary: 'This role is not in the catalogue.',
  details: 'Ask your moderator how this role works.',
});

export const findRoleIdByName = (name: string): string => (
  LEGACY_NAMES[name] ?? ROLES.find((role) => role.name === name)?.id ?? name
);

export const TEAMS: { id: Team; label: string; color: string }[] = [
  { id: 'WEREWOLF', label: 'Werewolf team', color: 'werewolf' },
  { id: 'VILLAGER', label: 'Villager team', color: 'villager' },
  { id: 'OTHER', label: 'On their own', color: 'loner' },
];

export const teamColor = (team: Team): string => (
  TEAMS.find(({ id }) => id === team)?.color ?? 'loner'
);
