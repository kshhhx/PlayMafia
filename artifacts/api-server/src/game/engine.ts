import type {
  Room,
  Player,
  NightActions,
  NightResult,
  VoteBreakdown,
  DayVoteRound,
  EliminationEvent,
  Faction,
  GamePhase,
} from "./types.js";
import { getRole } from "./roles.js";

export function getAlivePlayers(room: Room): Player[] {
  return Array.from(room.players.values()).filter((p) => p.isAlive);
}

export function getMafiaPlayers(room: Room): Player[] {
  return Array.from(room.players.values()).filter(
    (p) => p.roleId && getRole(p.roleId).faction === "mafia"
  );
}

export function getAliveMafia(room: Room): Player[] {
  return getMafiaPlayers(room).filter((p) => p.isAlive);
}

export function getAliveCivilians(room: Room): Player[] {
  return getAlivePlayers(room).filter(
    (p) => p.roleId && getRole(p.roleId).faction === "civilian"
  );
}

export function checkWinCondition(room: Room): Faction | null {
  const aliveMafia = getAliveMafia(room).length;
  const aliveCivilians = getAliveCivilians(room).length;

  if (aliveMafia === 0) return "civilian";
  if (aliveMafia >= aliveCivilians) return "mafia";
  return null;
}

export function hasRequiredNightAction(player: Player): boolean {
  if (!player.isAlive || !player.roleId) return false;
  const role = getRole(player.roleId);
  return role.hasNightAction || role.hasMafiaKillVote;
}

export function countNightActionsRequired(room: Room): number {
  return getAlivePlayers(room).filter((p) => {
    if (!p.roleId) return false;
    const role = getRole(p.roleId);
    return role.hasNightAction || role.hasMafiaKillVote;
  }).length;
}

export function resolveNightActions(
  room: Room,
  actions: NightActions
): NightResult {
  const alive = getAlivePlayers(room);

  const suspicionBoard: Array<{
    playerId: string;
    playerName: string;
    count: number;
  }> = [];
  const suspicionCounts = new Map<string, number>();

  for (const targetId of Object.values(actions.suspicionVotes)) {
    if (targetId === "abstain") continue;
    suspicionCounts.set(targetId, (suspicionCounts.get(targetId) ?? 0) + 1);
  }

  for (const [playerId, count] of suspicionCounts.entries()) {
    if (count > 0) {
      const player = room.players.get(playerId);
      if (player) {
        suspicionBoard.push({
          playerId,
          playerName: player.name,
          count,
        });
      }
    }
  }

  suspicionBoard.sort((a, b) => b.count - a.count);

  const suspicionVoteBreakdown: VoteBreakdown[] = [];
  for (const [voterId, targetId] of Object.entries(actions.suspicionVotes)) {
    if (targetId === "abstain") continue;
    const voter = room.players.get(voterId);
    const target = room.players.get(targetId);
    if (voter && target) {
      suspicionVoteBreakdown.push({ voterName: voter.name, targetName: target.name });
    }
  }

  const killVotes = actions.mafiaKillVotes;
  const killCounts = new Map<string, number>();

  for (const targetId of Object.values(killVotes)) {
    if (targetId === "abstain") continue;
    killCounts.set(targetId, (killCounts.get(targetId) ?? 0) + 1);
  }

  let killTarget: string | null = null;
  if (killCounts.size > 0) {
    const maxVotes = Math.max(...killCounts.values());
    const tied = Array.from(killCounts.entries())
      .filter(([, v]) => v === maxVotes)
      .map(([k]) => k);
    killTarget = tied[Math.floor(Math.random() * tied.length)];
  }

  const nurseTarget = actions.nurseTarget;
  const protectedFromKill = nurseTarget && killTarget === nurseTarget;

  let eliminated: EliminationEvent | null = null;

  if (killTarget && !protectedFromKill) {
    const player = room.players.get(killTarget);
    if (player) {
      player.isAlive = false;
      const phase = room.phase as Extract<
        typeof room.phase,
        { type: "night" }
      >;
      eliminated = {
        type: "night-kill",
        playerId: killTarget,
        playerName: player.name,
        round: phase.round,
      };
    }
  }

  let silenced: { playerId: string; playerName: string; round: number } | null =
    null;

  if (actions.godfatherSilenceTarget) {
    const target = room.players.get(actions.godfatherSilenceTarget);
    if (target && target.isAlive) {
      target.isSilenced = true;
      const phase = room.phase as Extract<
        typeof room.phase,
        { type: "night" }
      >;
      silenced = {
        playerId: target.id,
        playerName: target.name,
        round: phase.round,
      };
    }
  }

  return { eliminated, silenced, suspicionBoard, suspicionVoteBreakdown };
}

export function buildNightActions(_round: number): NightActions {
  return {
    suspicionVotes: {},
    detectiveTarget: null,
    nurseTarget: null,
    godfatherSilenceTarget: null,
    mafiaKillVotes: {},
    submitted: new Set(),
  };
}

export function buildDayVoteRound(
  room: Room,
  roundNumber: number,
  eligibleTargets: string[]
): DayVoteRound {
  const eligibleVoters = getAlivePlayers(room)
    .filter((p) => !p.isSilenced)
    .map((p) => p.id);

  const label =
    roundNumber === 1 ? "Day Vote" : `Re-vote ${roundNumber - 1}`;

  return {
    roundNumber,
    label,
    eligibleVoters,
    eligibleTargets,
    votes: {},
    submitted: new Set(),
    result: null,
  };
}

export function resolveDayVote(
  room: Room,
  voteRound: DayVoteRound
): { result: "consensus" | "tie"; eliminated: string | null; tied: string[] } {
  const voteCounts = new Map<string, number>();

  for (const targetId of Object.values(voteRound.votes)) {
    if (targetId === "abstain") continue;
    voteCounts.set(targetId, (voteCounts.get(targetId) ?? 0) + 1);
  }

  if (voteCounts.size === 0) {
    return { result: "consensus", eliminated: null, tied: [] };
  }

  const maxVotes = Math.max(...voteCounts.values());
  const tied = Array.from(voteCounts.entries())
    .filter(([, v]) => v === maxVotes)
    .map(([k]) => k);

  if (tied.length === 1) {
    const eliminatedId = tied[0];
    const player = room.players.get(eliminatedId);
    if (player) {
      player.isAlive = false;
    }
    return { result: "consensus", eliminated: eliminatedId, tied: [] };
  }

  return { result: "tie", eliminated: null, tied };
}

export function clearSilences(room: Room): void {
  for (const player of room.players.values()) {
    player.isSilenced = false;
  }
}

export function getDetectiveResult(
  room: Room,
  targetId: string
): "mafia" | "not-mafia" {
  const target = room.players.get(targetId);
  if (!target || !target.roleId) return "not-mafia";
  const role = getRole(target.roleId);
  return role.faction === "mafia" ? "mafia" : "not-mafia";
}
