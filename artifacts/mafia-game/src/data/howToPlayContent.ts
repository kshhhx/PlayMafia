export interface RoleInfo {
  name: string;
  faction: "civilian" | "mafia";
  ability: string;
  description: string;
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
    description:
      "Two factions are locked in a hidden war. The town must unmask and eliminate the Mafia before the criminals seize control.",
    winConditions: [
      {
        faction: "civilian",
        condition:
          "Civilians win when all Mafia members have been eliminated from the game.",
      },
      {
        faction: "mafia",
        condition:
          "Mafia wins when living Mafia equals or outnumbers living civilians.",
      },
    ],
  },
  {
    id: "roles",
    title: "The Roles",
    subtitle: "Secret identities",
    description:
      "Each player receives a secret role at the start of the game. Your role determines what you can do each night.",
    roles: [
      {
        name: "Bystander",
        faction: "civilian",
        ability: "Suspicion Vote",
        description:
          "An innocent civilian with no special powers. Each night, cast a suspicion vote to broadcast your reads to the town — it's a social signal, not a game mechanic.",
      },
      {
        name: "Detective",
        faction: "civilian",
        ability: "Investigate",
        description:
          "Each night, secretly investigate one player to learn if they are Mafia or not. Your identity stays hidden — but the Mafia will silence you if they suspect.",
      },
      {
        name: "Nurse",
        faction: "civilian",
        ability: "Protect",
        description:
          "Each night, choose one player to shield from the Mafia's kill. If the Mafia targets your patient, they survive unharmed. You cannot protect yourself.",
      },
      {
        name: "Thug",
        faction: "mafia",
        ability: "Kill Vote",
        description:
          "A Mafia enforcer. Each night, vote with your fellow Mafia on who to eliminate. Majority rules — ties are broken randomly.",
      },
      {
        name: "Godfather",
        faction: "mafia",
        ability: "Silence + Kill Vote",
        description:
          "The Mafia boss. Votes on the kill like a Thug, and can silence one player per night — preventing them from voting the next day. The Detective sees you as innocent.",
      },
    ],
  },
  {
    id: "night",
    title: "The Night",
    subtitle: "Everyone acts at once",
    description:
      "No eye-closing, no taking turns. Every player simultaneously submits their night action through the app. Once all actions are in, the server resolves them and reveals the result.",
    steps: [
      {
        icon: "🌙",
        label: "Night begins",
        detail: "The app enters Night Phase. Each player sees their private action screen.",
      },
      {
        icon: "🗳️",
        label: "Submit actions",
        detail:
          "Civilians cast suspicion votes. Roles (Detective, Nurse, Godfather) take their special action. Mafia votes on a kill target.",
      },
      {
        icon: "⏳",
        label: "Wait for all players",
        detail:
          "A progress counter shows how many players have submitted. You can change your action until everyone is done.",
      },
      {
        icon: "📋",
        label: "Results revealed",
        detail:
          "The server announces who was eliminated (if anyone), who was silenced, and shows the suspicion board of last night's reads.",
      },
    ],
  },
  {
    id: "day",
    title: "The Day",
    subtitle: "Discuss and vote",
    description:
      "The town debates, accuses, and ultimately votes to eliminate one suspect. Silenced players cannot vote. A tie triggers a re-vote.",
    steps: [
      {
        icon: "☀️",
        label: "Day discussion",
        detail:
          "Review the suspicion board and last night's events. Discuss freely — no app interaction required during discussion.",
      },
      {
        icon: "👋",
        label: "Host opens the vote",
        detail:
          "When ready, the host taps 'Start Vote.' Only alive, non-silenced players can cast a vote.",
      },
      {
        icon: "🗳️",
        label: "Cast your vote",
        detail:
          "Vote to eliminate a player or abstain. All votes are submitted simultaneously — no one can see others' votes until the reveal.",
      },
      {
        icon: "⚖️",
        label: "Result",
        detail:
          "A majority eliminates the player. A tie triggers a re-vote among only the tied players. A second tie means no elimination this day.",
      },
    ],
  },
  {
    id: "special",
    title: "Special Rules",
    subtitle: "Things to know",
    description:
      "A few mechanics that give this game its edge. Know these before your first night.",
    specialRules: [
      {
        title: "Suspicion Board",
        description:
          "Each morning, a board shows every player who received at least one suspicion vote the night before, ranked by vote count. It's a social tool — it reveals instincts, not facts.",
      },
      {
        title: "Silencing",
        description:
          "The Godfather can silence one player per night. A silenced player cannot vote in the next day's elimination. Their name is revealed publicly when the day begins.",
      },
      {
        title: "Mystery Mode",
        description:
          "When the host enables Mystery Mode, role details and vote breakdowns are hidden. You know the outcome, but not who voted for whom — or which exact role was eliminated.",
      },
      {
        title: "Nurse Protection",
        description:
          "If the Nurse protects the Mafia's kill target, no one is eliminated that night. The Nurse's identity remains secret unless they choose to reveal it.",
      },
      {
        title: "Spectators",
        description:
          "Players can join as spectators — they see everything in real time but cannot vote, act, or communicate with active players during the game.",
      },
    ],
  },
];
