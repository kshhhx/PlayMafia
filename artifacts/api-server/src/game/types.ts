export type RoleId = "bystander" | "detective" | "nurse" | "thug" | "godfather";

export type Faction = "civilian" | "mafia";

export type PhaseType = "lobby" | "role-reveal" | "night" | "day" | "elimination" | "end";

export interface RoleDefinition {
  id: RoleId;
  faction: Faction;
  displayName: string;
  description: string;
  hasNightAction: boolean;
  hasMafiaKillVote: boolean;
  hasSilenceAction: boolean;
}

export interface Player {
  id: string;
  name: string;
  sessionId: string;
  socketId: string | null;
  roleId: RoleId | null;
  isAlive: boolean;
  isSilenced: boolean;
  isConnected: boolean;
  isHost: boolean;
}

export interface NightActions {
  suspicionVotes: Record<string, string | "abstain">;
  detectiveTarget: string | null;
  nurseTarget: string | null;
  godfatherSilenceTarget: string | null;
  mafiaKillVotes: Record<string, string | "abstain">;
  submitted: Set<string>;
}

export interface DayVoteRound {
  roundNumber: number;
  label: string;
  eligibleVoters: string[];
  eligibleTargets: string[];
  votes: Record<string, string | "abstain">;
  submitted: Set<string>;
  result: string | null;
}

export interface EliminationEvent {
  type: "night-kill" | "day-vote";
  playerId: string;
  playerName: string;
  round: number;
}

export interface SilenceEvent {
  playerId: string;
  playerName: string;
  round: number;
}

export interface VoteBreakdown {
  voterName: string;
  targetName: string;
}

export interface NightResult {
  eliminated: EliminationEvent | null;
  silenced: SilenceEvent | null;
  suspicionBoard: Array<{ playerId: string; playerName: string; count: number }>;
  suspicionVoteBreakdown: VoteBreakdown[];
}

export interface GameRound {
  round: number;
  nightResult: NightResult | null;
  dayVoteRounds: DayVoteRound[];
  dayElimination: EliminationEvent | null;
}

export type GamePhase =
  | { type: "lobby" }
  | { type: "role-reveal" }
  | { type: "night"; round: number; actions: NightActions }
  | { type: "day"; round: number; nightResult: NightResult }
  | { type: "day-voting"; round: number; voteRound: DayVoteRound }
  | { type: "elimination"; round: number; event: EliminationEvent | null }
  | { type: "end"; winner: Faction; roles: Record<string, RoleId> };

export type PendingTransition =
  | { type: "to-night"; round: number }
  | { type: "to-end"; winner: Faction };

export interface Spectator {
  id: string;
  name: string;
  sessionId: string;
  socketId: string | null;
  isConnected: boolean;
}

export interface Room {
  code: string;
  hostId: string;
  players: Map<string, Player>;
  spectators: Map<string, Spectator>;
  phase: GamePhase;
  history: GameRound[];
  paused: boolean;
  pausedPhase: GamePhase | null;
  pendingTransition: PendingTransition | null;
  createdAt: number;
  mysteryMode: boolean;
}
