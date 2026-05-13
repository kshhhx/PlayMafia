import type {
  Room,
  Player,
  NightActions,
  NightResult,
  VoteBreakdown,
  DayVoteRound,
  EliminationEvent,
  Faction,
} from "./types.js";
import { getRole } from "./roles.js";

export function getAlivePlayers(room: Room): Player[] {
  return Array.from(room.players.values()).filter((p) => p.isAlive);
}

export function validateNightActionTarget(
  room: Room,
  actor: Player,
  targetId: string,
  options: { allowSelf?: boolean } = {}
): { ok: true } | { ok: false; error: string } {
  if (targetId === "abstain") return { ok: true };

  const target = room.players.get(targetId);
  if (!target) {
    return { ok: false, error: "Target player not found in room" };
  }

  if (!target.isAlive) {
    return { ok: false, error: "Target player is not alive" };
  }

  if (!options.allowSelf && targetId === actor.id) {
    return { ok: false, error: "Cannot target yourself" };
  }

  return { ok: true };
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

function killPlayer(
  room: Room,
  playerId: string,
  round: number
): EliminationEvent | null {
  const player = room.players.get(playerId);
  if (!player || !player.isAlive) return null;
  player.isAlive = false;
  return {
    type: "night-kill",
    playerId,
    playerName: player.name,
    round,
  };
}

export function resolveNightActions(
  room: Room,
  actions: NightActions
): NightResult {
  const phase = room.phase as Extract<typeof room.phase, { type: "night" }>;
  const round = phase.round;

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
        suspicionBoard.push({ playerId, playerName: player.name, count });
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

  const alive = getAlivePlayers(room);

  // Step 1: Thief blocks
  const blockedPlayerId = actions.thiefTarget;
  if (blockedPlayerId && blockedPlayerId !== "abstain") {
    const blockedPlayer = room.players.get(blockedPlayerId);
    if (blockedPlayer && blockedPlayer.isAlive) {
      blockedPlayer.isBlocked = true;
    }
  }

  // Step 2: Vixen seduces — if Vixen is blocked or seduced, seduction is discarded.
  // Thief > Vixen precedence: if both target the same player, block wins (no seduction).
  const vixenPlayer = alive.find((p) => p.roleId === "vixen");
  const vixenIsDisabled = (vixenPlayer?.isBlocked || vixenPlayer?.isSeduced) ?? false;
  const sameTarget =
    blockedPlayerId !== null &&
    blockedPlayerId !== "abstain" &&
    actions.vixenTarget === blockedPlayerId;
  const seducedPlayerId =
    !vixenIsDisabled && !sameTarget && actions.vixenTarget && actions.vixenTarget !== "abstain"
      ? actions.vixenTarget
      : null;

  if (seducedPlayerId) {
    const seducedPlayer = room.players.get(seducedPlayerId);
    if (seducedPlayer && seducedPlayer.isAlive) {
      seducedPlayer.isSeduced = true;
    }
  }

  // Between steps 2 and 3: if Thief was seduced OR blocked, undo the block applied in step 1
  const thiefPlayer = alive.find((p) => p.roleId === "thief");
  if (
    thiefPlayer &&
    (thiefPlayer.isSeduced || thiefPlayer.isBlocked) &&
    blockedPlayerId &&
    blockedPlayerId !== "abstain"
  ) {
    const wasBlockedPlayer = room.players.get(blockedPlayerId);
    if (wasBlockedPlayer) {
      wasBlockedPlayer.isBlocked = false;
    }
  }

  // Step 3: Discard ability inputs for blocked/seduced players
  // Detective
  const detectivePlayer = alive.find((p) => p.roleId === "detective");
  if (detectivePlayer && (detectivePlayer.isBlocked || detectivePlayer.isSeduced)) {
    actions.detectiveTarget = null;
  }

  // Nurse
  const nursePlayer = alive.find((p) => p.roleId === "nurse");
  if (nursePlayer && (nursePlayer.isBlocked || nursePlayer.isSeduced)) {
    actions.nurseTarget = null;
  }

  // Priest
  const priestPlayer = alive.find((p) => p.roleId === "priest");
  if (priestPlayer && (priestPlayer.isBlocked || priestPlayer.isSeduced)) {
    actions.priestTarget = null;
    actions.priestMode = null;
  }

  // Judge
  const judgePlayer = alive.find((p) => p.roleId === "judge");
  if (judgePlayer && (judgePlayer.isBlocked || judgePlayer.isSeduced)) {
    actions.judgeTarget = null;
  }

  // Sheriff
  const sheriffPlayer = alive.find((p) => p.roleId === "sheriff");
  if (sheriffPlayer && (sheriffPlayer.isBlocked || sheriffPlayer.isSeduced)) {
    actions.sheriffTarget = null;
  }

  // Bodyguard
  const bodyguardPlayer = alive.find((p) => p.roleId === "bodyguard");
  if (bodyguardPlayer && (bodyguardPlayer.isBlocked || bodyguardPlayer.isSeduced)) {
    actions.bodyguardTarget = null;
  }

  // Hypnotist
  const hypnotistPlayer = alive.find((p) => p.roleId === "hypnotist");
  if (hypnotistPlayer && (hypnotistPlayer.isBlocked || hypnotistPlayer.isSeduced)) {
    actions.hypnotistTarget = null;
  }

  // Journalist
  const journalistPlayer = alive.find((p) => p.roleId === "journalist");
  if (journalistPlayer && (journalistPlayer.isBlocked || journalistPlayer.isSeduced)) {
    actions.journalistTarget1 = null;
    actions.journalistTarget2 = null;
  }

  // Lawyer
  const lawyerPlayer = alive.find((p) => p.roleId === "lawyer");
  if (lawyerPlayer && (lawyerPlayer.isBlocked || lawyerPlayer.isSeduced)) {
    actions.lawyerTarget = null;
  }

  // Snitch
  const snitchPlayer = alive.find((p) => p.roleId === "snitch");
  if (snitchPlayer && (snitchPlayer.isBlocked || snitchPlayer.isSeduced)) {
    actions.snitchTarget = null;
  }

  // Godfather
  const godfatherPlayer = alive.find((p) => p.roleId === "godfather");
  if (godfatherPlayer && (godfatherPlayer.isBlocked || godfatherPlayer.isSeduced)) {
    actions.godfatherSilenceTarget = null;
  }

  // Thief
  if (thiefPlayer && (thiefPlayer.isBlocked || thiefPlayer.isSeduced)) {
    actions.thiefTarget = null;
  }

  // Vixen
  if (vixenPlayer && (vixenPlayer.isBlocked || vixenPlayer.isSeduced)) {
    actions.vixenTarget = null;
  }

  // Step 4: Snitch badmouth registration (stored in actions.snitchTarget for use in investigation resolution)
  const badmouthedPlayerId =
    actions.snitchTarget && actions.snitchTarget !== "abstain"
      ? actions.snitchTarget
      : null;

  // Step 5: Bodyguard protection
  const bodyguardTargetId =
    actions.bodyguardTarget && actions.bodyguardTarget !== "abstain"
      ? actions.bodyguardTarget
      : null;

  // Step 6: Nurse protection
  const nurseTargetId =
    actions.nurseTarget && actions.nurseTarget !== "abstain"
      ? actions.nurseTarget
      : null;

  // Step 7: Mafia kill (with Vixen immunity and nurse/bodyguard deflection)
  const killVotes = actions.mafiaKillVotes;

  const effectiveKillVotes: Record<string, string | "abstain"> = {};
  for (const [voterId, targetId] of Object.entries(killVotes)) {
    const voter = room.players.get(voterId);
    if (voter && voter.isSeduced) continue; // seduced player's kill vote discarded
    effectiveKillVotes[voterId] = targetId;
  }

  const killCounts = new Map<string, number>();
  for (const targetId of Object.values(effectiveKillVotes)) {
    if (targetId === "abstain") continue;
    killCounts.set(targetId, (killCounts.get(targetId) ?? 0) + 1);
  }

  let mafiaKillTarget: string | null = null;
  if (killCounts.size > 0) {
    const maxVotes = Math.max(...killCounts.values());
    const tied = Array.from(killCounts.entries())
      .filter(([, v]) => v === maxVotes)
      .map(([k]) => k);
    mafiaKillTarget = tied[Math.floor(Math.random() * tied.length)];
  }

  // Vixen immunity: seduced target cannot be killed by mafia
  if (mafiaKillTarget && seducedPlayerId && mafiaKillTarget === seducedPlayerId) {
    mafiaKillTarget = null;
  }

  let eliminated: EliminationEvent | null = null;
  const additionalEliminated: EliminationEvent[] = [];

  if (mafiaKillTarget) {
    const nurseProtected = nurseTargetId === mafiaKillTarget;
    const bodyguardProtected = bodyguardTargetId === mafiaKillTarget;

    if (nurseProtected) {
      // Nurse takes precedence: target survives, bodyguard does not die
    } else if (bodyguardProtected && bodyguardPlayer && bodyguardPlayer.isAlive) {
      // Bodyguard dies instead
      const bgEvent = killPlayer(room, bodyguardPlayer.id, round);
      if (bgEvent) eliminated = bgEvent;
    } else {
      const killEvent = killPlayer(room, mafiaKillTarget, round);
      if (killEvent) eliminated = killEvent;
    }
  }

  // Step 8: Sheriff kill
  const sheriffTargetId =
    actions.sheriffTarget && actions.sheriffTarget !== "abstain"
      ? actions.sheriffTarget
      : null;

  if (sheriffTargetId) {
    // If mafia already killed the same target, they still die once (no double-kill)
    const sheriffEvent = killPlayer(room, sheriffTargetId, round);
    if (sheriffEvent) {
      if (!eliminated) {
        eliminated = sheriffEvent;
      } else if (sheriffEvent.playerId !== eliminated.playerId) {
        additionalEliminated.push(sheriffEvent);
      }
    }
  }

  // Step 9: Priest kill (if mode = "kill")
  if (
    actions.priestMode === "kill" &&
    actions.priestTarget &&
    actions.priestTarget !== "abstain"
  ) {
    const priestEvent = killPlayer(room, actions.priestTarget, round);
    if (priestEvent) {
      if (!eliminated) {
        eliminated = priestEvent;
      } else if (priestEvent.playerId !== eliminated.playerId) {
        additionalEliminated.push(priestEvent);
      }
    }
  }

  // Step 10: Silence (Godfather)
  let silenced: { playerId: string; playerName: string; round: number } | null = null;

  if (actions.godfatherSilenceTarget) {
    const target = room.players.get(actions.godfatherSilenceTarget);
    if (target && target.isAlive) {
      target.isSilenced = true;
      silenced = {
        playerId: target.id,
        playerName: target.name,
        round,
      };
    }
  }

  // Step 11: Hypnotist — set hypnotizedBy on target player
  if (
    actions.hypnotistTarget &&
    actions.hypnotistTarget !== "abstain" &&
    hypnotistPlayer
  ) {
    const hypnotizedPlayer = room.players.get(actions.hypnotistTarget);
    if (hypnotizedPlayer && hypnotizedPlayer.isAlive) {
      hypnotizedPlayer.hypnotizedBy = hypnotistPlayer.id;
    }
  }

  return {
    eliminated,
    silenced,
    suspicionBoard,
    suspicionVoteBreakdown,
    additionalEliminated,
    badmouthedPlayerId,
  };
}

export function buildNightActions(_round: number): NightActions {
  return {
    suspicionVotes: {},
    detectiveTarget: null,
    nurseTarget: null,
    godfatherSilenceTarget: null,
    mafiaKillVotes: {},
    priestTarget: null,
    priestMode: null,
    judgeTarget: null,
    sheriffTarget: null,
    bodyguardTarget: null,
    vixenTarget: null,
    hypnotistTarget: null,
    journalistTarget1: null,
    journalistTarget2: null,
    thiefTarget: null,
    lawyerTarget: null,
    snitchTarget: null,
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

  // Apply hypnotist mirroring and judge double-vote
  const effectiveVotes: Record<string, string | "abstain"> = { ...voteRound.votes };

  for (const player of room.players.values()) {
    if (player.hypnotizedBy && voteRound.eligibleVoters.includes(player.id)) {
      const hypnotist = room.players.get(player.hypnotizedBy);
      if (hypnotist && voteRound.eligibleVoters.includes(hypnotist.id)) {
        const hypnotistVote = effectiveVotes[hypnotist.id];
        if (hypnotistVote !== undefined) {
          effectiveVotes[player.id] = hypnotistVote;
        }
      } else {
        effectiveVotes[player.id] = "abstain";
      }
    }
  }

  for (const [voterId, targetId] of Object.entries(effectiveVotes)) {
    if (targetId === "abstain") continue;
    if (!voteRound.eligibleVoters.includes(voterId)) continue;

    const voter = room.players.get(voterId);
    const voteWeight = voter?.roleId === "judge" ? 2 : 1;
    voteCounts.set(targetId, (voteCounts.get(targetId) ?? 0) + voteWeight);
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

export function clearNightFlags(room: Room): void {
  for (const player of room.players.values()) {
    player.isSilenced = false;
    player.isBlocked = false;
    player.isSeduced = false;
    player.hypnotizedBy = null;
  }
}

// Keep backward compat alias
export function clearSilences(room: Room): void {
  clearNightFlags(room);
}

export function getDetectiveResult(
  room: Room,
  targetId: string,
  badmouthedPlayerId?: string | null
): "mafia" | "not-mafia" {
  if (badmouthedPlayerId && targetId === badmouthedPlayerId) return "mafia";
  const target = room.players.get(targetId);
  if (!target || !target.roleId) return "not-mafia";
  const role = getRole(target.roleId);
  return role.faction === "mafia" ? "mafia" : "not-mafia";
}

export function getLawyerResult(
  room: Room,
  targetId: string,
  badmouthedPlayerId?: string | null
): string {
  if (badmouthedPlayerId && targetId === badmouthedPlayerId) return "Thug";
  const target = room.players.get(targetId);
  if (!target || !target.roleId) return "Unknown";
  return getRole(target.roleId).displayName;
}

export function getJournalistResult(
  room: Room,
  targetId1: string,
  targetId2: string
): boolean {
  const p1 = room.players.get(targetId1);
  const p2 = room.players.get(targetId2);
  if (!p1?.roleId || !p2?.roleId) return false;
  const f1 = getRole(p1.roleId).faction;
  const f2 = getRole(p2.roleId).faction;
  return f1 === f2;
}
