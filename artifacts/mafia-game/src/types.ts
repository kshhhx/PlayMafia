export type RoleId =
  | "bystander"
  | "detective"
  | "nurse"
  | "thug"
  | "godfather"
  | "priest"
  | "judge"
  | "sheriff"
  | "bodyguard"
  | "vixen"
  | "hypnotist"
  | "journalist"
  | "thief"
  | "lawyer"
  | "snitch";

export type Faction = "civilian" | "mafia";
export type PhaseType = "lobby" | "role-reveal" | "night" | "day" | "day-voting" | "elimination" | "end";

export interface PlayerView {
  id: string;
  name: string;
  isAlive: boolean;
  isSilenced: boolean;
  isConnected: boolean;
  isHost: boolean;
  hasCompletedAction?: boolean | null;
}

export interface SpectatorView {
  id: string;
  name: string;
}

export interface SuspicionEntry {
  playerId: string;
  playerName: string;
  count: number;
}

export interface NightSilencedInfo {
  playerName: string;
}

export interface EliminationEvent {
  type: "night-kill" | "day-vote";
  playerId: string;
  playerName: string;
  round: number;
}

export interface ChronicleEntry {
  round: number;
  nightKill: string | null;
  nightSilence: string | null;
  dayElimination: string | null;
}

export interface NightEliminatedInfo {
  playerName: string;
  roleId?: RoleId;
}

export interface VoteBreakdownEntry {
  voterName: string;
  targetName: string;
}

export interface RoomPublicState {
  code: string;
  hostId: string;
  phase: PhaseType;
  round: number | null;
  paused: boolean;
  mysteryMode: boolean;
  discussionDuration: number;
  dayVoteDeadline?: number | null;
  players: PlayerView[];
  spectators: SpectatorView[];

  activeRoles?: Array<{ roleId: RoleId; count: number }>;
  nightProgress?: { submitted: number; total: number };
  mafiaKillVotes?: Record<string, string>;

  suspicionBoard?: SuspicionEntry[];
  nightEliminated?: NightEliminatedInfo | null;
  additionalNightEliminated?: NightEliminatedInfo[];
  nightSilenced?: NightSilencedInfo | null;

  dayVoteLabel?: string;
  dayVoteEligibleTargets?: string[];
  dayVoteMyVote?: string | null;
  dayVoteProgress?: { submitted: number; total: number };
  dayVoteResults?: Record<string, number> | null;
  dayVoteBreakdown?: VoteBreakdownEntry[] | null;

  eliminationEvent?: EliminationEvent | null;
  eliminationRoleId?: RoleId | null;

  winner?: "civilian" | "mafia";
  endRoles?: Record<string, RoleId>;
  gameHistory?: ChronicleEntry[];

  prevSuspicionVoteBreakdown?: VoteBreakdownEntry[];
  prevDayVoteBreakdown?: VoteBreakdownEntry[];
}

export interface RoleRevealInfo {
  roleId: RoleId;
  roleName: string;
  roleDescription: string;
  faction: Faction;
  mafiaTeammates: Array<{ id: string; name: string }> | null;
}

export interface DetectiveResult {
  targetId: string;
  targetName: string;
  verdict: "mafia" | "not-mafia";
}

export interface JudgeResult {
  targetId: string;
  targetName: string;
  verdict: "mafia" | "not-mafia";
}

export interface LawyerResult {
  targetId: string;
  targetName: string;
  roleName: string;
}

export interface JournalistResult {
  target1Id: string;
  target1Name: string;
  target2Id: string;
  target2Name: string;
  sameTeam: boolean;
}

export interface PriestInvestigateResult {
  targetId: string;
  targetName: string;
  verdict: "mafia" | "not-mafia";
}

export interface LobbyJoinResponse {
  ok: boolean;
  error?: string;
  sessionId?: string;
  playerId?: string;
  spectatorId?: string;
  roomCode?: string;
  state?: RoomPublicState;
  isSpectator?: boolean;
}
