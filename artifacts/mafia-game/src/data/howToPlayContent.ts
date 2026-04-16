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
      "Each player receives a secret role at the start of the game. Your role determines what you can do each night. Roles are assigned automatically based on player count.",
    roles: [
      {
        name: "Bystander",
        faction: "civilian",
        ability: "Suspicion Vote",
        description:
          "An innocent civilian with no special powers. Each night, cast a suspicion vote to broadcast your reads to the town — it is a social signal, not a game mechanic.",
      },
      {
        name: "Detective",
        faction: "civilian",
        ability: "Investigate",
        description:
          "Each night, secretly investigate one player to learn whether they are Mafia or not. Your identity stays hidden — but the Mafia will silence you if they suspect.",
      },
      {
        name: "Nurse",
        faction: "civilian",
        ability: "Protect",
        description:
          "Each night, choose one player to shield from the Mafia's kill. If the Mafia targets your patient, they survive unharmed. You cannot protect yourself.",
      },
      {
        name: "Priest",
        faction: "civilian",
        ability: "Kill or Investigate",
        description:
          "Each night, choose to either kill a suspected Mafia member (like a vigilante) or investigate a player to learn their faction. Use the in-app mode toggle to switch between the two. Your investigation is as accurate as the Detective's.",
      },
      {
        name: "Judge",
        faction: "civilian",
        ability: "Investigate + Double Vote",
        description:
          "Each night, investigate one player to learn their faction — just like the Detective. Your day elimination vote counts double, making you a powerful swing vote. Use your influence wisely.",
      },
      {
        name: "Sheriff",
        faction: "civilian",
        ability: "Kill",
        description:
          "Each night, choose one player to eliminate. If the Sheriff and the Mafia both target the same person, that player still dies only once. The Sheriff's kill is announced publicly the next morning.",
      },
      {
        name: "Bodyguard",
        faction: "civilian",
        ability: "Protect",
        description:
          "Each night, choose one player to protect. If the Mafia targets your ward, the Bodyguard is eliminated instead — saving the protected player at the cost of your own life.",
      },
      {
        name: "Vixen",
        faction: "civilian",
        ability: "Seduce",
        description:
          "Each night, seduce one player — discarding their night action entirely and making them immune to the Mafia's kill that night. The seduced player is notified the following morning.",
      },
      {
        name: "Hypnotist",
        faction: "civilian",
        ability: "Hypnotize",
        description:
          "Each night, hypnotize one player. During the next day's elimination vote, the hypnotized player's vote is secretly overridden to mirror the Hypnotist's own vote. If the Hypnotist is silenced and cannot vote, the hypnotized player's vote is nullified to an abstain. The target is notified they were hypnotized.",
      },
      {
        name: "Journalist",
        faction: "civilian",
        ability: "Research",
        description:
          "Each night, pick two players to compare. The app tells you whether those two players are on the same team or on different teams — without revealing who is who. Use repeated comparisons to build a picture of the factions.",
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
          "The Mafia boss. Votes on the kill like a Thug and silences one player per night, preventing them from voting the next day. The Detective and Judge see you as innocent.",
      },
      {
        name: "Thief",
        faction: "mafia",
        ability: "Block + Kill Vote",
        description:
          "Each night, block one player — discarding their special ability for that night. Blocked players are told they were blocked the following morning. Also votes on the Mafia kill.",
      },
      {
        name: "Lawyer",
        faction: "mafia",
        ability: "Investigate Role + Kill Vote",
        description:
          "Each night, investigate one player to learn their exact role (not just faction). This is more detailed than the Detective's result. Also votes on the Mafia kill. If the target was badmouthed by the Snitch, the result shows 'Thug' instead of their real role.",
      },
      {
        name: "Snitch",
        faction: "mafia",
        ability: "Badmouth + Kill Vote",
        description:
          "Each night, badmouth one player — causing all investigators (Detective, Judge, Priest, Lawyer) to receive a false 'Mafia Thug' result for that player. Also votes on the Mafia kill.",
      },
    ],
  },
  {
    id: "night",
    title: "The Night",
    subtitle: "Everyone acts at once",
    description:
      "No eye-closing, no taking turns. Every player simultaneously submits their night action through the app. Once all actions are in, the server resolves them in order and reveals the results.",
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
          "All players cast a suspicion vote. Roles with special abilities (Detective, Nurse, Priest, Sheriff, Bodyguard, Vixen, Hypnotist, Journalist, Judge, Thief, Lawyer, Snitch, Godfather) also pick a target. Mafia members additionally vote on a kill.",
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
          "The server resolves all actions in sequence and announces who was eliminated, who was silenced, and shows the suspicion board.",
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
          "A majority eliminates the player. A tie triggers a re-vote among only the tied players. A second tie means no elimination this day. The Judge's vote counts double.",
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
          "Each morning, a board shows every player who received at least one suspicion vote the night before, ranked by vote count. It is a social tool — it reveals instincts, not facts.",
      },
      {
        title: "Silencing",
        description:
          "The Godfather can silence one player per night. A silenced player cannot vote in the next day's elimination. Their name is revealed publicly when the day begins.",
      },
      {
        title: "Blocking",
        description:
          "The Thief can block one player's night ability. The blocked player's special action is discarded — they still submit a suspicion vote, but their role action does nothing. They are told they were blocked the next morning.",
      },
      {
        title: "Seduction",
        description:
          "The Vixen seduces one player per night, discarding their night ability and shielding them from the Mafia's kill that night. Seduced players are notified the next morning.",
      },
      {
        title: "Hypnosis",
        description:
          "The Hypnotist's target casts their day vote normally, but the app secretly replaces it with a copy of the Hypnotist's own vote. If the Hypnotist is silenced and cannot vote, the hypnotized player's vote is set to abstain. The target is told they were hypnotized the next morning.",
      },
      {
        title: "Night Resolution Order",
        description:
          "Actions are resolved in this sequence: (1) Thief blocks, (2) Vixen seduces, (3) blocked/seduced abilities discarded, (4) Snitch badmouth registered, (5) Bodyguard protection, (6) Nurse protection, (7) Mafia kill, (8) Sheriff kill, (9) Priest kill, (10) Godfather silence and Hypnotist tracking.",
      },
      {
        title: "Mystery Mode",
        description:
          "When the host enables Mystery Mode, role details and vote breakdowns are hidden. You know the outcome, but not who voted for whom — or which exact role was eliminated.",
      },
      {
        title: "Spectators",
        description:
          "Players can join as spectators — they see everything in real time but cannot vote, act, or communicate with active players during the game.",
      },
      {
        title: "Player Count",
        description:
          "Games require between 6 and 20 players. Roles scale automatically — more players means more special roles in play.",
      },
    ],
  },
];
