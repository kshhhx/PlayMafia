export interface RoleInfo {
  name: string;
  faction: "civilian" | "mafia";
  ability: string;
  description: string;
  minPlayers: number;
}

export interface PhaseStep {
  icon: string;
  label: string;
  detail: string;
}

export interface TabContent {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  roles?: RoleInfo[];
  steps?: PhaseStep[];
  specialRules?: { title: string; description: string }[];
  winConditions?: { faction: "civilian" | "mafia"; condition: string }[];
}

export const HOW_TO_PLAY_TABS: TabContent[] = [
  {
    id: "goal",
    title: "The Goal",
    subtitle: "Who wins?",
    description: "Two factions fight in secret. Civilians must eliminate the Mafia before they lose control.",
    winConditions: [
      {
        faction: "civilian",
        condition: "Eliminate all Mafia members.",
      },
      {
        faction: "mafia",
        condition: "Match or outnumber the living civilians.",
      },
    ],
  },
  {
    id: "roles",
    title: "The Roles",
    subtitle: "Secret identities",
    description: "Each player gets a secret role. Your role determines your night action.",
    roles: [
      {
        name: "Bystander",
        faction: "civilian",
        ability: "Suspicion Vote",
        description: "No special power — cast a suspicion vote to share your reads with the town.",
        minPlayers: 6,
      },
      {
        name: "Detective",
        faction: "civilian",
        ability: "Investigate",
        description: "Each night, investigate one player to learn if they are Mafia.",
        minPlayers: 6,
      },
      {
        name: "Nurse",
        faction: "civilian",
        ability: "Protect",
        description: "Each night, shield one player from the Mafia kill. Cannot protect yourself.",
        minPlayers: 7,
      },
      {
        name: "Bodyguard",
        faction: "civilian",
        ability: "Guard",
        description: "Protect a player at night — if attacked, you die in their place.",
        minPlayers: 13,
      },
      {
        name: "Judge",
        faction: "civilian",
        ability: "Investigate + Double Vote",
        description: "Investigate one player's faction each night. Your day vote counts double.",
        minPlayers: 13,
      },
      {
        name: "Sheriff",
        faction: "civilian",
        ability: "Kill",
        description: "Each night, eliminate one player. Kill is announced publicly next morning.",
        minPlayers: 14,
      },
      {
        name: "Hypnotist",
        faction: "civilian",
        ability: "Hypnotize",
        description: "Each night, secretly override one player's day vote to match yours.",
        minPlayers: 16,
      },
      {
        name: "Priest",
        faction: "civilian",
        ability: "Kill or Investigate",
        description: "Each night, choose to kill a suspect or investigate a player's faction.",
        minPlayers: 17,
      },
      {
        name: "Journalist",
        faction: "civilian",
        ability: "Research",
        description: "Each night, compare two players to learn if they are on the same team.",
        minPlayers: 18,
      },
      {
        name: "Thug",
        faction: "mafia",
        ability: "Kill Vote",
        description: "Vote with your Mafia team each night on who to eliminate.",
        minPlayers: 6,
      },
      {
        name: "Godfather",
        faction: "mafia",
        ability: "Silence + Kill Vote",
        description: "Votes on the kill and silences one player per night. Appears innocent to investigators.",
        minPlayers: 8,
      },
      {
        name: "Snitch",
        faction: "mafia",
        ability: "Badmouth + Kill Vote",
        description: "Each night, frame one player — investigators see them as Mafia Thug.",
        minPlayers: 13,
      },
      {
        name: "Vixen",
        faction: "mafia",
        ability: "Seduce",
        description: "Each night, seduce one player — their night action is blocked.",
        minPlayers: 15,
      },
      {
        name: "Lawyer",
        faction: "mafia",
        ability: "Investigate Role + Kill Vote",
        description: "Each night, learn a player's exact role. Also votes on the Mafia kill.",
        minPlayers: 16,
      },
      {
        name: "Thief",
        faction: "mafia",
        ability: "Block + Kill Vote",
        description: "Each night, block one player's special ability. Also votes on the Mafia kill.",
        minPlayers: 18,
      },
    ],
  },
  {
    id: "night",
    title: "The Night",
    subtitle: "Everyone acts at once",
    description: "All players submit their night action simultaneously. The server resolves everything at once.",
    steps: [
      {
        icon: "🌙",
        label: "Night begins",
        detail: "The app enters Night Phase. Each player sees their private action screen.",
      },
      {
        icon: "🗳️",
        label: "Submit actions",
        detail: "Use your role's ability. Mafia votes on a kill target. Civilians cast suspicion votes.",
      },
      {
        icon: "⏳",
        label: "Wait for everyone",
        detail: "A counter shows how many players have submitted. Change your action until all are done.",
      },
      {
        icon: "📋",
        label: "Results revealed",
        detail: "The server announces who was eliminated, who was silenced, and shows the suspicion board.",
      },
    ],
  },
  {
    id: "day",
    title: "The Day",
    subtitle: "Discuss and vote",
    description: "The town debates and votes to eliminate one suspect. Silenced players cannot vote.",
    steps: [
      {
        icon: "☀️",
        label: "Discussion",
        detail: "Review the suspicion board. Debate freely — no app interaction needed.",
      },
      {
        icon: "👋",
        label: "Host opens vote",
        detail: "Host taps 'Start Vote.' Only alive, non-silenced players may vote.",
      },
      {
        icon: "🗳️",
        label: "Cast your vote",
        detail: "Vote to eliminate or abstain. Votes are hidden until everyone submits.",
      },
      {
        icon: "⚖️",
        label: "Result",
        detail: "Majority eliminates. A tie triggers a re-vote. A second tie — no elimination.",
      },
    ],
  },
  {
    id: "special",
    title: "Special Rules",
    subtitle: "Things to know",
    description: "Key mechanics to understand before your first night.",
    specialRules: [
      {
        title: "Suspicion Board",
        description: "Shows players who received suspicion votes, ranked by count. A social signal — not a game mechanic.",
      },
      {
        title: "Silencing",
        description: "The Godfather silences one player per night. That player cannot vote the next day.",
      },
      {
        title: "Mystery Mode",
        description: "Role details and vote breakdowns are hidden. You know outcomes, not specifics.",
      },
      {
        title: "Nurse Protection",
        description: "If the Nurse protects the Mafia's target, no one is eliminated that night.",
      },
      {
        title: "Spectators",
        description: "Spectators see everything in real time but cannot vote or act.",
      },
    ],
  },
];
