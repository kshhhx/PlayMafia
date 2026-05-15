import type { Room, Player, RoleId, DayVoteRound } from "../game/types.js";
import { getRole } from "../game/roles.js";
import { getAlivePlayers, getAliveMafia } from "../game/engine.js";

export interface PlayerView {
  id: string;
  name: string;
  isAlive: boolean;
  isSilenced: boolean;
  isConnected: boolean;
  isHost: boolean;
  hasCompletedAction: boolean | null;
}

export interface SpectatorView {
  id: string;
  name: string;
}

export interface RoleRevealInfo {
  roleId: RoleId;
  roleName: string;
  roleDescription: string;
  faction: string;
  mafiaTeammates: Array<{ id: string; name: string }> | null;
}

export interface EliminationEventView {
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

export interface VoteBreakdownEntry {
  voterName: string;
  targetName: string;
}

export interface RoomPublicState {
  code: string;
  hostId: string;
  phase: string;
  round: number | null;
  paused: boolean;
  mysteryMode: boolean;
  discussionDuration: number;
  dayVoteDeadline?: number | null;
  players: PlayerView[];
  spectators: SpectatorView[];
  activeRoles?: Array<{ roleId: RoleId; count: number }>;
  nightProgress?: { submitted: number; total: number };
  dayVoteProgress?: { submitted: number; total: number };
  suspicionBoard?: Array<{
    playerId: string;
    playerName: string;
    count: number;
  }>;
  nightEliminated?: { playerName: string; roleId?: RoleId } | null;
  additionalNightEliminated?: Array<{ playerName: string; roleId?: RoleId }>;
  nightSilenced?: { playerName: string } | null;
  dayVoteLabel?: string;
  dayVoteEligibleTargets?: string[];
  dayVoteMyVote?: string | null;
  dayVoteResults?: Record<string, number> | null;
  dayVoteBreakdown?: VoteBreakdownEntry[] | null;
  mafiaKillVotes?: Record<string, string>;
  eliminationEvent?: EliminationEventView | null;
  eliminationRoleId?: RoleId | null;
  winner?: string | null;
  endRoles?: Record<string, RoleId>;
  gameHistory?: ChronicleEntry[];
  prevSuspicionVoteBreakdown?: VoteBreakdownEntry[];
  prevDayVoteBreakdown?: VoteBreakdownEntry[];
}

function computeActiveRoles(room: Room): Array<{ roleId: RoleId; count: number }> {
  const counts = new Map<RoleId, number>();
  for (const player of room.players.values()) {
    if (player.roleId) {
      counts.set(player.roleId, (counts.get(player.roleId) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries()).map(([roleId, count]) => ({ roleId, count }));
}

function getPlayerViews(
  room: Room,
  getHasCompleted?: (playerId: string) => boolean | null
): PlayerView[] {
  return Array.from(room.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    isAlive: p.isAlive,
    isSilenced: p.isSilenced,
    isConnected: p.isConnected,
    isHost: p.id === room.hostId,
    hasCompletedAction: getHasCompleted ? getHasCompleted(p.id) : null,
  }));
}

function getSpectatorViews(room: Room): SpectatorView[] {
  return Array.from(room.spectators.values()).map((s) => ({
    id: s.id,
    name: s.name,
  }));
}

function computeEffectiveVoteCounts(
  room: Room,
  vr: DayVoteRound
): Record<string, number> {
  const effectiveVotes: Record<string, string | "abstain"> = { ...vr.votes };

  for (const player of room.players.values()) {
    if (player.hypnotizedBy && vr.eligibleVoters.includes(player.id)) {
      const hypnotist = room.players.get(player.hypnotizedBy);
      if (hypnotist && vr.eligibleVoters.includes(hypnotist.id)) {
        const hypnotistVote = effectiveVotes[hypnotist.id];
        if (hypnotistVote !== undefined) {
          effectiveVotes[player.id] = hypnotistVote;
        }
      } else {
        effectiveVotes[player.id] = "abstain";
      }
    }
  }

  const counts: Record<string, number> = {};
  for (const [voterId, targetId] of Object.entries(effectiveVotes)) {
    if (targetId === "abstain") continue;
    if (!vr.eligibleVoters.includes(voterId)) continue;
    const voter = room.players.get(voterId);
    const weight = voter?.roleId === "judge" ? 2 : 1;
    counts[targetId] = (counts[targetId] ?? 0) + weight;
  }
  return counts;
}

export function buildRoleReveal(
  room: Room,
  player: Player
): RoleRevealInfo | null {
  if (!player.roleId) return null;
  const role = getRole(player.roleId);

  let mafiaTeammates: Array<{ id: string; name: string }> | null = null;
  if (role.faction === "mafia") {
    mafiaTeammates = getAliveMafia(room)
      .filter((p) => p.id !== player.id)
      .map((p) => ({ id: p.id, name: p.name }));
  }

  return {
    roleId: player.roleId,
    roleName: role.displayName,
    roleDescription: role.description,
    faction: role.faction,
    mafiaTeammates,
  };
}

export function buildPlayerRoomState(
  room: Room,
  player: Player
): RoomPublicState {
  const phase = room.phase;

  const base: RoomPublicState = {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase.type,
    round: null,
    paused: room.paused,
    mysteryMode: room.mysteryMode,
    discussionDuration: room.discussionDuration,
    players: getPlayerViews(room),
    spectators: getSpectatorViews(room),
    ...(phase.type !== "lobby" && !room.mysteryMode ? { activeRoles: computeActiveRoles(room) } : {}),
  };

  if (phase.type === "night") {
    base.round = phase.round;
    const alive = getAlivePlayers(room);
    const submitted = phase.actions.submitted.size;
    const total = alive.length;
    base.nightProgress = { submitted, total };

    base.players = getPlayerViews(room, (id) => {
      const p = room.players.get(id);
      if (!p || !p.isAlive) return null;
      return phase.actions.submitted.has(id);
    });

    if (
      player.roleId &&
      getRole(player.roleId).faction === "mafia"
    ) {
      base.mafiaKillVotes = { ...phase.actions.mafiaKillVotes };
    }
  }

  if (phase.type === "day") {
    base.round = phase.round;
    base.dayVoteDeadline = phase.dayVoteDeadline;
    const nr = phase.nightResult;
    base.suspicionBoard = nr.suspicionBoard;
    if (nr.eliminated) {
      const eliminatedPlayer = room.players.get(nr.eliminated.playerId);
      base.nightEliminated = {
        playerName: nr.eliminated.playerName,
        roleId: !room.mysteryMode ? (eliminatedPlayer?.roleId ?? undefined) : undefined,
      };
    } else {
      base.nightEliminated = null;
    }
    if (nr.additionalEliminated && nr.additionalEliminated.length > 0) {
      base.additionalNightEliminated = nr.additionalEliminated.map((e) => {
        const ep = room.players.get(e.playerId);
        return {
          playerName: e.playerName,
          roleId: !room.mysteryMode ? (ep?.roleId ?? undefined) : undefined,
        };
      });
    }
    base.nightSilenced = nr.silenced
      ? { playerName: nr.silenced.playerName }
      : null;

    if (!room.mysteryMode) {
      if (nr.suspicionVoteBreakdown && nr.suspicionVoteBreakdown.length > 0) {
        base.prevSuspicionVoteBreakdown = nr.suspicionVoteBreakdown;
      }
      const prevRound = room.history.find((h) => h.round === phase.round - 1);
      if (prevRound && prevRound.dayVoteRounds.length > 0) {
        const lastDayVote = prevRound.dayVoteRounds[prevRound.dayVoteRounds.length - 1];
        const breakdown: VoteBreakdownEntry[] = [];
        for (const [voterId, targetId] of Object.entries(lastDayVote.votes)) {
          const voter = room.players.get(voterId);
          const target = targetId === "abstain"
            ? { name: "Abstain" }
            : room.players.get(targetId);
          if (voter && target) {
            breakdown.push({ voterName: voter.name, targetName: target.name });
          }
        }
        if (breakdown.length > 0) {
          base.prevDayVoteBreakdown = breakdown;
        }
      }
    }
  }

  if (phase.type === "day-voting") {
    base.round = phase.voteRound.roundNumber;
    const vr = phase.voteRound;
    const submitted = vr.submitted.size;
    const total = vr.eligibleVoters.length;
    base.dayVoteProgress = { submitted, total };
    base.dayVoteLabel = vr.label;
    base.dayVoteEligibleTargets = vr.eligibleTargets;
    base.dayVoteMyVote = vr.votes[player.id] ?? null;

    base.players = getPlayerViews(room, (id) => {
      const p = room.players.get(id);
      if (!p || !p.isAlive) return null;
      if (!vr.eligibleVoters.includes(id)) return null;
      return vr.submitted.has(id);
    });

    if (
      vr.submitted.size === vr.eligibleVoters.length ||
      vr.result !== null
    ) {
      base.dayVoteResults = computeEffectiveVoteCounts(room, vr);

      if (!room.mysteryMode) {
        const breakdown: VoteBreakdownEntry[] = [];
        for (const [voterId, targetId] of Object.entries(vr.votes)) {
          const voter = room.players.get(voterId);
          const target = targetId === "abstain"
            ? { name: "Abstain" }
            : room.players.get(targetId);
          if (voter && target) {
            breakdown.push({ voterName: voter.name, targetName: target.name });
          }
        }
        base.dayVoteBreakdown = breakdown;
      }
    }
  }

  if (phase.type === "elimination") {
    base.round = phase.round;
    base.eliminationEvent = phase.event ?? null;
    if (!room.mysteryMode && phase.event) {
      const eliminatedPlayer = room.players.get(phase.event.playerId);
      base.eliminationRoleId = eliminatedPlayer?.roleId ?? null;
    }
  }

  if (phase.type === "end") {
    base.winner = phase.winner;
    base.endRoles = phase.roles;
    base.gameHistory = room.history.map((gr) => ({
      round: gr.round,
      nightKill: gr.nightResult?.eliminated?.playerName ?? null,
      nightSilence: gr.nightResult?.silenced?.playerName ?? null,
      dayElimination: gr.dayElimination?.playerName ?? null,
    }));
  }

  return base;
}

export function buildSpectatorRoomState(room: Room): RoomPublicState {
  const phase = room.phase;

  const base: RoomPublicState = {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase.type,
    round: null,
    paused: room.paused,
    mysteryMode: room.mysteryMode,
    discussionDuration: room.discussionDuration,
    players: getPlayerViews(room),
    spectators: getSpectatorViews(room),
    ...(phase.type !== "lobby" && !room.mysteryMode ? { activeRoles: computeActiveRoles(room) } : {}),
  };

  if (phase.type === "night") {
    base.round = phase.round;
    const alive = getAlivePlayers(room);
    const submitted = phase.actions.submitted.size;
    const total = alive.length;
    base.nightProgress = { submitted, total };

    base.players = getPlayerViews(room, (id) => {
      const p = room.players.get(id);
      if (!p || !p.isAlive) return null;
      return phase.actions.submitted.has(id);
    });
  }

  if (phase.type === "day") {
    base.round = phase.round;
    base.dayVoteDeadline = phase.dayVoteDeadline;
    const nr = phase.nightResult;
    base.suspicionBoard = nr.suspicionBoard;
    if (nr.eliminated) {
      const eliminatedPlayer = room.players.get(nr.eliminated.playerId);
      base.nightEliminated = {
        playerName: nr.eliminated.playerName,
        roleId: !room.mysteryMode ? (eliminatedPlayer?.roleId ?? undefined) : undefined,
      };
    } else {
      base.nightEliminated = null;
    }
    if (nr.additionalEliminated && nr.additionalEliminated.length > 0) {
      base.additionalNightEliminated = nr.additionalEliminated.map((e) => {
        const ep = room.players.get(e.playerId);
        return {
          playerName: e.playerName,
          roleId: !room.mysteryMode ? (ep?.roleId ?? undefined) : undefined,
        };
      });
    }
    base.nightSilenced = nr.silenced
      ? { playerName: nr.silenced.playerName }
      : null;

    if (!room.mysteryMode) {
      if (nr.suspicionVoteBreakdown && nr.suspicionVoteBreakdown.length > 0) {
        base.prevSuspicionVoteBreakdown = nr.suspicionVoteBreakdown;
      }
      const prevRound = room.history.find((h) => h.round === phase.round - 1);
      if (prevRound && prevRound.dayVoteRounds.length > 0) {
        const lastDayVote = prevRound.dayVoteRounds[prevRound.dayVoteRounds.length - 1];
        const breakdown: VoteBreakdownEntry[] = [];
        for (const [voterId, targetId] of Object.entries(lastDayVote.votes)) {
          const voter = room.players.get(voterId);
          const target = targetId === "abstain"
            ? { name: "Abstain" }
            : room.players.get(targetId);
          if (voter && target) {
            breakdown.push({ voterName: voter.name, targetName: target.name });
          }
        }
        if (breakdown.length > 0) {
          base.prevDayVoteBreakdown = breakdown;
        }
      }
    }
  }

  if (phase.type === "day-voting") {
    base.round = phase.voteRound.roundNumber;
    const vr = phase.voteRound;
    const submitted = vr.submitted.size;
    const total = vr.eligibleVoters.length;
    base.dayVoteProgress = { submitted, total };
    base.dayVoteLabel = vr.label;

    base.players = getPlayerViews(room, (id) => {
      const p = room.players.get(id);
      if (!p || !p.isAlive) return null;
      if (!vr.eligibleVoters.includes(id)) return null;
      return vr.submitted.has(id);
    });

    if (
      vr.submitted.size === vr.eligibleVoters.length ||
      vr.result !== null
    ) {
      base.dayVoteResults = computeEffectiveVoteCounts(room, vr);

      if (!room.mysteryMode) {
        const breakdown: VoteBreakdownEntry[] = [];
        for (const [voterId, targetId] of Object.entries(vr.votes)) {
          const voter = room.players.get(voterId);
          const target = targetId === "abstain"
            ? { name: "Abstain" }
            : room.players.get(targetId);
          if (voter && target) {
            breakdown.push({ voterName: voter.name, targetName: target.name });
          }
        }
        base.dayVoteBreakdown = breakdown;
      }
    }
  }

  if (phase.type === "elimination") {
    base.round = phase.round;
    base.eliminationEvent = phase.event ?? null;
    if (!room.mysteryMode && phase.event) {
      const eliminatedPlayer = room.players.get(phase.event.playerId);
      base.eliminationRoleId = eliminatedPlayer?.roleId ?? null;
    }
  }

  if (phase.type === "end") {
    base.winner = phase.winner;
    base.endRoles = phase.roles;
  }

  return base;
}
