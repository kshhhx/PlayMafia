import { describe, it, expect, beforeEach } from "vitest";
import {
  resolveNightActions,
  resolveDayVote,
  buildNightActions,
  buildDayVoteRound,
  checkWinCondition,
  validateNightActionTarget,
} from "../engine.js";
import type { Room, Player, NightActions } from "../types.js";

function makePlayer(overrides: Partial<Player> & { id: string; name: string }): Player {
  return {
    sessionId: overrides.id,
    socketId: null,
    roleId: null,
    isAlive: true,
    isSilenced: false,
    isConnected: true,
    isHost: false,
    isBlocked: false,
    isSeduced: false,
    hypnotizedBy: null,
    ...overrides,
  };
}

function makeRoom(players: Player[], hostId: string): Room {
  const playerMap = new Map<string, Player>();
  for (const p of players) playerMap.set(p.id, p);
  return {
    code: "TEST",
    hostId,
    players: playerMap,
    spectators: new Map(),
    phase: { type: "night", round: 1, actions: buildNightActions(1) },
    history: [],
    paused: false,
    pausedPhase: null,
    pendingTransition: null,
    createdAt: Date.now(),
    mysteryMode: false,
    discussionDuration: 60,
    dayTimer: null,
  };
}

function makeNightActions(overrides: Partial<NightActions> = {}): NightActions {
  return { ...buildNightActions(1), ...overrides };
}

// ─── resolveNightActions: night kill paths ────────────────────────────────────

describe("resolveNightActions – night kill", () => {
  let host: Player;
  let mafia: Player;
  let civilian: Player;
  let room: Room;

  beforeEach(() => {
    host = makePlayer({ id: "host", name: "Host", roleId: "bystander" });
    mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    civilian = makePlayer({ id: "civ", name: "Civilian", roleId: "bystander" });
    room = makeRoom([host, mafia, civilian], "host");
  });

  it("eliminates the mafia's chosen target", () => {
    const actions = makeNightActions({ mafiaKillVotes: { [mafia.id]: civilian.id } });
    const result = resolveNightActions(room, actions);
    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(civilian.id);
    expect(civilian.isAlive).toBe(false);
  });

  it("host is night-killed → host player is dead", () => {
    const actions = makeNightActions({ mafiaKillVotes: { [mafia.id]: host.id } });
    const result = resolveNightActions(room, actions);
    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(host.id);
    expect(host.isAlive).toBe(false);
  });

  it("returns no eliminated event when mafia abstains", () => {
    const actions = makeNightActions({ mafiaKillVotes: { [mafia.id]: "abstain" } });
    const result = resolveNightActions(room, actions);
    expect(result.eliminated).toBeNull();
  });

  it("does not kill an already-dead player (double-kill guard)", () => {
    civilian.isAlive = false;
    const actions = makeNightActions({ mafiaKillVotes: { [mafia.id]: civilian.id } });
    const result = resolveNightActions(room, actions);
    expect(result.eliminated).toBeNull();
  });
});

// ─── resolveNightActions: Bodyguard sacrifice ─────────────────────────────────

describe("resolveNightActions – Bodyguard sacrifice", () => {
  it("bodyguard dies instead of the protected target", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const bodyguard = makePlayer({ id: "bg", name: "Bodyguard", roleId: "bodyguard" });
    const room = makeRoom([mafia, target, bodyguard], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      bodyguardTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(bodyguard.id);
    expect(bodyguard.isAlive).toBe(false);
    expect(target.isAlive).toBe(true);
  });

  it("bodyguard sacrifice when the protected target is the host", () => {
    const host = makePlayer({ id: "host", name: "Host", roleId: "bystander" });
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const bodyguard = makePlayer({ id: "bg", name: "Bodyguard", roleId: "bodyguard" });
    const room = makeRoom([host, mafia, bodyguard], "host");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: host.id },
      bodyguardTarget: host.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated!.playerId).toBe(bodyguard.id);
    expect(bodyguard.isAlive).toBe(false);
    expect(host.isAlive).toBe(true);
  });
});

// ─── resolveNightActions: Nurse protection ────────────────────────────────────

describe("resolveNightActions – Nurse protection", () => {
  it("nurse protection prevents the mafia kill", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const nurse = makePlayer({ id: "nurse", name: "Nurse", roleId: "nurse" });
    const room = makeRoom([mafia, target, nurse], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      nurseTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated).toBeNull();
    expect(target.isAlive).toBe(true);
  });
});

// ─── resolveNightActions: Sheriff kill ────────────────────────────────────────

describe("resolveNightActions – Sheriff kill", () => {
  let mafia: Player;
  let sheriff: Player;
  let civA: Player;
  let civB: Player;
  let room: Room;

  beforeEach(() => {
    mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    sheriff = makePlayer({ id: "sheriff", name: "Sheriff", roleId: "sheriff" });
    civA = makePlayer({ id: "civA", name: "CivA", roleId: "bystander" });
    civB = makePlayer({ id: "civB", name: "CivB", roleId: "bystander" });
    room = makeRoom([mafia, sheriff, civA, civB], "civA");
  });

  it("sheriff kill of a different player lands in additionalEliminated", () => {
    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: civA.id },
      sheriffTarget: civB.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated!.playerId).toBe(civA.id);
    expect(result.additionalEliminated).toHaveLength(1);
    expect(result.additionalEliminated[0].playerId).toBe(civB.id);
    expect(civB.isAlive).toBe(false);
  });

  it("sheriff kills the host → host appears in additionalEliminated", () => {
    const host = makePlayer({ id: "host", name: "Host", roleId: "bystander" });
    room = makeRoom([mafia, sheriff, civA, host], "host");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: civA.id },
      sheriffTarget: host.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated!.playerId).toBe(civA.id);
    expect(result.additionalEliminated).toHaveLength(1);
    expect(result.additionalEliminated[0].playerId).toBe(host.id);
    expect(host.isAlive).toBe(false);
  });

  it("sheriff kills the same player as mafia → no double entry in additionalEliminated", () => {
    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: civA.id },
      sheriffTarget: civA.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated!.playerId).toBe(civA.id);
    expect(result.additionalEliminated).toHaveLength(0);
    expect(civA.isAlive).toBe(false);
  });

  it("sheriff is sole killer when mafia abstains → sheriff kill fills eliminated", () => {
    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      sheriffTarget: civA.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated!.playerId).toBe(civA.id);
    expect(result.additionalEliminated).toHaveLength(0);
  });

  it("sheriff kills host who is also the mafia target → no double entry", () => {
    const host = makePlayer({ id: "host", name: "Host", roleId: "bystander" });
    room = makeRoom([mafia, sheriff, civA, host], "host");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: host.id },
      sheriffTarget: host.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated!.playerId).toBe(host.id);
    expect(result.additionalEliminated).toHaveLength(0);
    expect(host.isAlive).toBe(false);
  });
});

// ─── resolveDayVote ───────────────────────────────────────────────────────────

describe("resolveDayVote – day vote", () => {
  let host: Player;
  let playerA: Player;
  let playerB: Player;
  let room: Room;

  beforeEach(() => {
    host = makePlayer({ id: "host", name: "Host", roleId: "bystander" });
    playerA = makePlayer({ id: "pA", name: "PlayerA", roleId: "bystander" });
    playerB = makePlayer({ id: "pB", name: "PlayerB", roleId: "thug" });
    room = makeRoom([host, playerA, playerB], "host");
    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null }, dayVoteDeadline: Date.now() + 60000 };
  });

  it("host is day-voted out → host.isAlive is false", () => {
    const voteRound = buildDayVoteRound(room, 1, [host.id, playerB.id]);
    voteRound.votes = {
      [host.id]: playerB.id,
      [playerA.id]: host.id,
      [playerB.id]: host.id,
    };

    const result = resolveDayVote(room, voteRound);

    expect(result.result).toBe("consensus");
    expect(result.eliminated).toBe(host.id);
    expect(host.isAlive).toBe(false);
  });

  it("non-host player is day-voted out → correct player is eliminated", () => {
    const voteRound = buildDayVoteRound(room, 1, [host.id, playerB.id]);
    voteRound.votes = {
      [host.id]: playerB.id,
      [playerA.id]: playerB.id,
      [playerB.id]: host.id,
    };

    const result = resolveDayVote(room, voteRound);

    expect(result.result).toBe("consensus");
    expect(result.eliminated).toBe(playerB.id);
    expect(playerB.isAlive).toBe(false);
    expect(host.isAlive).toBe(true);
  });

  it("tie → no elimination, tied players returned", () => {
    const voteRound = buildDayVoteRound(room, 1, [host.id, playerB.id]);
    voteRound.votes = {
      [host.id]: playerB.id,
      [playerA.id]: playerB.id,
      [playerB.id]: host.id,
    };
    voteRound.votes = {
      [playerA.id]: host.id,
      [playerB.id]: playerA.id,
    };

    const result = resolveDayVote(room, voteRound);

    expect(result.result).toBe("tie");
    expect(result.eliminated).toBeNull();
    expect(result.tied).toHaveLength(2);
  });

  it("all abstain → no elimination", () => {
    const voteRound = buildDayVoteRound(room, 1, [host.id, playerB.id]);
    voteRound.votes = {
      [host.id]: "abstain",
      [playerA.id]: "abstain",
      [playerB.id]: "abstain",
    };

    const result = resolveDayVote(room, voteRound);

    expect(result.result).toBe("consensus");
    expect(result.eliminated).toBeNull();
  });
});

// ─── checkWinCondition ────────────────────────────────────────────────────────

describe("checkWinCondition", () => {
  it("returns 'civilian' when all mafia are dead", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug", isAlive: false });
    const civ1 = makePlayer({ id: "c1", name: "Civ1", roleId: "bystander" });
    const civ2 = makePlayer({ id: "c2", name: "Civ2", roleId: "bystander" });
    const room = makeRoom([mafia, civ1, civ2], "c1");
    expect(checkWinCondition(room)).toBe("civilian");
  });

  it("returns 'mafia' when mafia count equals civilian count", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug" });
    const civ = makePlayer({ id: "c1", name: "Civ1", roleId: "bystander" });
    const room = makeRoom([mafia, civ], "c1");
    expect(checkWinCondition(room)).toBe("mafia");
  });

  it("returns 'mafia' when mafia outnumber civilians", () => {
    const m1 = makePlayer({ id: "m1", name: "Mafia1", roleId: "thug" });
    const m2 = makePlayer({ id: "m2", name: "Mafia2", roleId: "godfather" });
    const civ = makePlayer({ id: "c1", name: "Civ1", roleId: "bystander" });
    const room = makeRoom([m1, m2, civ], "c1");
    expect(checkWinCondition(room)).toBe("mafia");
  });

  it("returns null when game is still ongoing (civilians outnumber mafia)", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug" });
    const civ1 = makePlayer({ id: "c1", name: "Civ1", roleId: "bystander" });
    const civ2 = makePlayer({ id: "c2", name: "Civ2", roleId: "bystander" });
    const room = makeRoom([mafia, civ1, civ2], "c1");
    expect(checkWinCondition(room)).toBeNull();
  });

  it("dead civilians do not count toward civilian total", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug" });
    const civ1 = makePlayer({ id: "c1", name: "Civ1", roleId: "bystander" });
    const civ2 = makePlayer({ id: "c2", name: "Civ2", roleId: "bystander", isAlive: false });
    const room = makeRoom([mafia, civ1, civ2], "c1");
    // 1 alive mafia, 1 alive civilian → mafia wins (>=)
    expect(checkWinCondition(room)).toBe("mafia");
  });
});

// ─── Night action ordering: Thief block → Vixen seduce ───────────────────────

describe("resolveNightActions – Thief block → Vixen seduce ordering", () => {
  it("Thief blocks Vixen → Vixen's seduce is discarded", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, vixen, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      thiefTarget: vixen.id,
      vixenTarget: target.id,
    });

    resolveNightActions(room, actions);

    // Vixen is blocked so target should NOT be seduced
    expect(target.isSeduced).toBe(false);
    // target is not immune from mafia kill
    expect(target.isAlive).toBe(false);
  });

  it("Vixen seduces Thief → block on Thief's target is undone", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const nurse = makePlayer({ id: "nurse", name: "Nurse", roleId: "nurse" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander" });
    const room = makeRoom([mafia, thief, vixen, nurse, victim], "victim");

    // Thief tries to block nurse, but Vixen seduces Thief → block is undone → nurse protects victim
    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: victim.id },
      thiefTarget: nurse.id,
      vixenTarget: thief.id,
      nurseTarget: victim.id,
    });

    resolveNightActions(room, actions);

    // The thief was seduced so the block on nurse is undone → nurse protect victim survives
    expect(victim.isAlive).toBe(true);
  });

  it("seduced target is immune to mafia kill", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      vixenTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(target.isAlive).toBe(true);
    expect(result.eliminated).toBeNull();
  });
});

// ─── Night action ordering: Nurse takes precedence over Bodyguard ─────────────

describe("resolveNightActions – Nurse vs Bodyguard precedence", () => {
  it("nurse protection takes precedence: target survives and bodyguard does not die", () => {
    const mafia = makePlayer({ id: "m1", name: "Mafia", roleId: "thug" });
    const nurse = makePlayer({ id: "nurse", name: "Nurse", roleId: "nurse" });
    const bodyguard = makePlayer({ id: "bg", name: "Bodyguard", roleId: "bodyguard" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, nurse, bodyguard, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      nurseTarget: target.id,
      bodyguardTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    // Nurse takes precedence → nobody dies
    expect(result.eliminated).toBeNull();
    expect(target.isAlive).toBe(true);
    expect(bodyguard.isAlive).toBe(true);
  });
});

// ─── resolveDayVote: Judge double-vote ───────────────────────────────────────

describe("resolveDayVote – Judge double-vote", () => {
  it("Judge's vote counts as 2 and can break a tie", () => {
    const judge = makePlayer({ id: "judge", name: "Judge", roleId: "judge" });
    const playerA = makePlayer({ id: "pA", name: "PlayerA", roleId: "bystander" });
    const playerB = makePlayer({ id: "pB", name: "PlayerB", roleId: "thug" });
    const room = makeRoom([judge, playerA, playerB], "judge");
    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null }, dayVoteDeadline: Date.now() + 60000 };

    const voteRound = buildDayVoteRound(room, 1, [playerA.id, playerB.id]);
    // playerA votes for playerB, playerB votes for playerA (1 each), Judge votes for playerB → playerB gets 3, playerA gets 1
    voteRound.votes = {
      [judge.id]: playerB.id,
      [playerA.id]: playerB.id,
      [playerB.id]: playerA.id,
    };

    const result = resolveDayVote(room, voteRound);

    expect(result.result).toBe("consensus");
    expect(result.eliminated).toBe(playerB.id);
    expect(playerB.isAlive).toBe(false);
  });

  it("Judge double-vote alone can eliminate a target", () => {
    const judge = makePlayer({ id: "judge", name: "Judge", roleId: "judge" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "thug" });
    const room = makeRoom([judge, target], "judge");
    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null }, dayVoteDeadline: Date.now() + 60000 };

    const voteRound = buildDayVoteRound(room, 1, [target.id]);
    voteRound.votes = {
      [judge.id]: target.id,
      [target.id]: "abstain",
    };

    const result = resolveDayVote(room, voteRound);

    expect(result.result).toBe("consensus");
    expect(result.eliminated).toBe(target.id);
    expect(target.isAlive).toBe(false);
  });
});

// ─── resolveDayVote: Hypnotist mirroring ─────────────────────────────────────

describe("resolveDayVote – Hypnotist mirroring", () => {
  it("hypnotized player's vote mirrors the hypnotist's vote", () => {
    const hypnotist = makePlayer({ id: "hyp", name: "Hypnotist", roleId: "hypnotist" });
    const victim = makePlayer({ id: "vic", name: "Victim", roleId: "bystander", hypnotizedBy: "hyp" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "thug" });
    const room = makeRoom([hypnotist, victim, target], "hypnotist");
    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null }, dayVoteDeadline: Date.now() + 60000 };

    const voteRound = buildDayVoteRound(room, 1, [target.id, hypnotist.id]);
    // Hypnotist votes for target; victim also votes for target (mirrored) → target gets 2 votes
    voteRound.votes = {
      [hypnotist.id]: target.id,
      [victim.id]: hypnotist.id, // victim's actual vote is overridden
      [target.id]: hypnotist.id,
    };

    const result = resolveDayVote(room, voteRound);

    // target gets 2 (hyp + mirrored victim), hypnotist gets 1 (target) → target eliminated
    expect(result.result).toBe("consensus");
    expect(result.eliminated).toBe(target.id);
  });

  it("hypnotized player abstains if hypnotist is not an eligible voter", () => {
    // Hypnotist is silenced → not an eligible voter
    const hypnotist = makePlayer({ id: "hyp", name: "Hypnotist", roleId: "hypnotist", isSilenced: true });
    // victim is hypnotized by hyp; their vote will be forced to abstain because hyp is ineligible
    const victim = makePlayer({ id: "vic", name: "Victim", roleId: "bystander", hypnotizedBy: "hyp" });
    const playerA = makePlayer({ id: "pA", name: "PlayerA", roleId: "thug" });
    const playerB = makePlayer({ id: "pB", name: "PlayerB", roleId: "bystander" });
    const room = makeRoom([hypnotist, victim, playerA, playerB], "pA");
    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null }, dayVoteDeadline: Date.now() + 60000 };

    // Build round — silenced hypnotist is excluded from eligibleVoters
    const voteRound = buildDayVoteRound(room, 1, [playerA.id, playerB.id]);
    // Without override: victim votes playerA → playerA gets 2 (victim + playerB), playerB gets 1 → playerA eliminated
    // With override:    victim abstains   → playerA gets 1 (playerB), playerB gets 1 (playerA) → tie
    voteRound.votes = {
      [victim.id]: playerA.id, // overridden to abstain because hyp is ineligible
      [playerA.id]: playerB.id,
      [playerB.id]: playerA.id,
    };

    const result = resolveDayVote(room, voteRound);

    // victim's vote is forced to abstain → playerA and playerB each get 1 vote → tie
    expect(result.result).toBe("tie");
    expect(result.eliminated).toBeNull();
    expect(result.tied).toHaveLength(2);
  });
});

// ─── buildDayVoteRound: re-vote rounds ───────────────────────────────────────

describe("buildDayVoteRound – re-vote rounds", () => {
  it("roundNumber=1 produces label 'Day Vote'", () => {
    const p1 = makePlayer({ id: "p1", name: "P1", roleId: "bystander" });
    const p2 = makePlayer({ id: "p2", name: "P2", roleId: "thug" });
    const room = makeRoom([p1, p2], "p1");

    const round = buildDayVoteRound(room, 1, [p1.id, p2.id]);

    expect(round.label).toBe("Day Vote");
    expect(round.roundNumber).toBe(1);
  });

  it("roundNumber=2 produces label 'Re-vote 1'", () => {
    const p1 = makePlayer({ id: "p1", name: "P1", roleId: "bystander" });
    const p2 = makePlayer({ id: "p2", name: "P2", roleId: "thug" });
    const room = makeRoom([p1, p2], "p1");

    const round = buildDayVoteRound(room, 2, [p1.id, p2.id]);

    expect(round.label).toBe("Re-vote 1");
    expect(round.roundNumber).toBe(2);
  });

  it("roundNumber=3 produces label 'Re-vote 2'", () => {
    const p1 = makePlayer({ id: "p1", name: "P1", roleId: "bystander" });
    const p2 = makePlayer({ id: "p2", name: "P2", roleId: "thug" });
    const room = makeRoom([p1, p2], "p1");

    const round = buildDayVoteRound(room, 3, [p1.id]);

    expect(round.label).toBe("Re-vote 2");
    expect(round.roundNumber).toBe(3);
  });

  it("re-vote round only includes alive, non-silenced players as eligible voters", () => {
    const p1 = makePlayer({ id: "p1", name: "P1", roleId: "bystander" });
    const p2 = makePlayer({ id: "p2", name: "P2", roleId: "thug", isSilenced: true });
    const p3 = makePlayer({ id: "p3", name: "P3", roleId: "bystander", isAlive: false });
    const room = makeRoom([p1, p2, p3], "p1");

    const round = buildDayVoteRound(room, 2, [p1.id, p2.id]);

    expect(round.eligibleVoters).toContain(p1.id);
    expect(round.eligibleVoters).not.toContain(p2.id); // silenced
    expect(round.eligibleVoters).not.toContain(p3.id); // dead
  });

  it("re-vote round uses the provided eligibleTargets (tied players)", () => {
    const p1 = makePlayer({ id: "p1", name: "P1", roleId: "bystander" });
    const p2 = makePlayer({ id: "p2", name: "P2", roleId: "thug" });
    const p3 = makePlayer({ id: "p3", name: "P3", roleId: "bystander" });
    const room = makeRoom([p1, p2, p3], "p1");

    const tiedPlayers = [p2.id, p3.id];
    const round = buildDayVoteRound(room, 2, tiedPlayers);

    expect(round.eligibleTargets).toEqual(tiedPlayers);
    expect(round.votes).toEqual({});
    expect(round.result).toBeNull();
  });
});

// ─── validateNightActionTarget ────────────────────────────────────────────────

describe("validateNightActionTarget", () => {
  let actor: Player;
  let aliveTarget: Player;
  let deadTarget: Player;
  let room: Room;

  beforeEach(() => {
    actor = makePlayer({ id: "actor", name: "Actor", roleId: "detective" });
    aliveTarget = makePlayer({ id: "alive", name: "Alive", roleId: "bystander" });
    deadTarget = makePlayer({ id: "dead", name: "Dead", roleId: "bystander", isAlive: false });
    room = makeRoom([actor, aliveTarget, deadTarget], "actor");
  });

  it("accepts 'abstain' without any checks", () => {
    const result = validateNightActionTarget(room, actor, "abstain");
    expect(result.ok).toBe(true);
  });

  it("rejects a target ID not present in the room", () => {
    const result = validateNightActionTarget(room, actor, "nonexistent-id");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not found/i);
    }
  });

  it("rejects a dead player as a target", () => {
    const result = validateNightActionTarget(room, actor, deadTarget.id);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not alive/i);
    }
  });

  it("rejects self-targeting by default", () => {
    const result = validateNightActionTarget(room, actor, actor.id);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/yourself/i);
    }
  });

  it("allows self-targeting when allowSelf is true", () => {
    const result = validateNightActionTarget(room, actor, actor.id, { allowSelf: true });
    expect(result.ok).toBe(true);
  });

  it("accepts a valid alive non-self target", () => {
    const result = validateNightActionTarget(room, actor, aliveTarget.id);
    expect(result.ok).toBe(true);
  });

  it("rejects a dead player even when allowSelf is true", () => {
    const result = validateNightActionTarget(room, actor, deadTarget.id, { allowSelf: true });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not alive/i);
    }
  });

  it("stale client cannot submit a suspicion vote for a dead player", () => {
    const staleActor = makePlayer({ id: "stale", name: "Stale", roleId: "bystander" });
    const deadVoteTarget = makePlayer({ id: "ghost", name: "Ghost", roleId: "thug", isAlive: false });
    const r = makeRoom([staleActor, deadVoteTarget], "stale");

    const result = validateNightActionTarget(r, staleActor, deadVoteTarget.id, { allowSelf: true });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not alive/i);
    }
  });

  it("stale client cannot submit a mafia kill vote for a dead player", () => {
    const mafiaActor = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const deadCiv = makePlayer({ id: "deadciv", name: "DeadCiv", roleId: "bystander", isAlive: false });
    const r = makeRoom([mafiaActor, deadCiv], "mafia");

    const result = validateNightActionTarget(r, mafiaActor, deadCiv.id, { allowSelf: false });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not alive/i);
    }
  });

  it("mafia member cannot vote to kill themselves", () => {
    const mafiaActor = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const civ = makePlayer({ id: "civ", name: "Civ", roleId: "bystander" });
    const r = makeRoom([mafiaActor, civ], "mafia");

    const result = validateNightActionTarget(r, mafiaActor, mafiaActor.id, { allowSelf: false });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/yourself/i);
    }
  });
});

// ─── resolveNightActions: Priest ─────────────────────────────────────────────

describe("resolveNightActions – Priest", () => {
  it("Priest in kill mode eliminates the target", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const priest = makePlayer({ id: "priest", name: "Priest", roleId: "priest" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const other = makePlayer({ id: "other", name: "Other", roleId: "bystander" });
    const room = makeRoom([mafia, priest, target, other], "other");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: other.id },
      priestTarget: target.id,
      priestMode: "kill",
    });

    const result = resolveNightActions(room, actions);

    expect(result.additionalEliminated).toHaveLength(1);
    expect(result.additionalEliminated[0].playerId).toBe(target.id);
    expect(target.isAlive).toBe(false);
  });

  it("Priest in investigate mode does NOT kill the target", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const priest = makePlayer({ id: "priest", name: "Priest", roleId: "priest" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, priest, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      priestTarget: target.id,
      priestMode: "investigate",
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated).toBeNull();
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(true);
  });

  it("Priest kill when mafia abstains → priest kill fills eliminated slot", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const priest = makePlayer({ id: "priest", name: "Priest", roleId: "priest" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, priest, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      priestTarget: target.id,
      priestMode: "kill",
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(target.id);
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(false);
  });

});

// ─── resolveNightActions: Priest blocked or seduced ──────────────────────────

describe("resolveNightActions – Priest blocked or seduced", () => {
  it("Priest blocked by Thief → priestTarget and priestMode are nulled, target is not affected", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const priest = makePlayer({ id: "priest", name: "Priest", roleId: "priest" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, priest, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: priest.id,
      priestTarget: target.id,
      priestMode: "kill",
    });

    const result = resolveNightActions(room, actions);

    expect(actions.priestTarget).toBeNull();
    expect(actions.priestMode).toBeNull();
    expect(result.eliminated).toBeNull();
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(true);
  });

  it("Priest seduced by Vixen → priestTarget and priestMode are nulled, target is not affected", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const priest = makePlayer({ id: "priest", name: "Priest", roleId: "priest" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, priest, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: priest.id,
      priestTarget: target.id,
      priestMode: "kill",
    });

    const result = resolveNightActions(room, actions);

    expect(actions.priestTarget).toBeNull();
    expect(actions.priestMode).toBeNull();
    expect(result.eliminated).toBeNull();
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(true);
  });

  it("Priest blocked by Thief in investigate mode → priestTarget and priestMode are nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const priest = makePlayer({ id: "priest", name: "Priest", roleId: "priest" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, priest, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: priest.id,
      priestTarget: target.id,
      priestMode: "investigate",
    });

    const result = resolveNightActions(room, actions);

    expect(actions.priestTarget).toBeNull();
    expect(actions.priestMode).toBeNull();
    expect(result.eliminated).toBeNull();
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(true);
  });

  it("Priest seduced by Vixen in investigate mode → priestTarget and priestMode are nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const priest = makePlayer({ id: "priest", name: "Priest", roleId: "priest" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, priest, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: priest.id,
      priestTarget: target.id,
      priestMode: "investigate",
    });

    const result = resolveNightActions(room, actions);

    expect(actions.priestTarget).toBeNull();
    expect(actions.priestMode).toBeNull();
    expect(result.eliminated).toBeNull();
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(true);
  });
});

// ─── resolveNightActions: Sheriff blocked/seduced ────────────────────────────

describe("resolveNightActions – Sheriff blocked or seduced", () => {
  it("Sheriff blocked by Thief → sheriff kill is discarded", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const sheriff = makePlayer({ id: "sheriff", name: "Sheriff", roleId: "sheriff" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, sheriff, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: sheriff.id,
      sheriffTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated).toBeNull();
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(true);
  });

  it("Sheriff seduced by Vixen → sheriff kill is discarded", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const sheriff = makePlayer({ id: "sheriff", name: "Sheriff", roleId: "sheriff" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, sheriff, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: sheriff.id,
      sheriffTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated).toBeNull();
    expect(result.additionalEliminated).toHaveLength(0);
    expect(target.isAlive).toBe(true);
  });

  it("Sheriff blocked while mafia also kills → only mafia kill goes through", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const sheriff = makePlayer({ id: "sheriff", name: "Sheriff", roleId: "sheriff" });
    const mafiaTarget = makePlayer({ id: "mafiaTarget", name: "MafiaTarget", roleId: "bystander" });
    const sheriffTarget = makePlayer({ id: "sheriffTarget", name: "SheriffTarget", roleId: "bystander" });
    const room = makeRoom([mafia, thief, sheriff, mafiaTarget, sheriffTarget], "mafiaTarget");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: mafiaTarget.id },
      thiefTarget: sheriff.id,
      sheriffTarget: sheriffTarget.id,
    });

    const result = resolveNightActions(room, actions);

    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(mafiaTarget.id);
    expect(result.additionalEliminated).toHaveLength(0);
    expect(mafiaTarget.isAlive).toBe(false);
    expect(sheriffTarget.isAlive).toBe(true);
  });
});

// ─── resolveNightActions + buildDayVoteRound: Godfather silence ───────────────

describe("Godfather silence → excluded from eligibleVoters in buildDayVoteRound", () => {
  it("Godfather silences a player → isSilenced is set on target after resolveNightActions", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const godfather = makePlayer({ id: "gf", name: "Godfather", roleId: "godfather" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander" });
    const room = makeRoom([mafia, godfather, victim], "victim");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      godfatherSilenceTarget: victim.id,
    });

    resolveNightActions(room, actions);

    expect(victim.isSilenced).toBe(true);
  });

  it("silenced player is excluded from eligibleVoters in buildDayVoteRound", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const godfather = makePlayer({ id: "gf", name: "Godfather", roleId: "godfather" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander" });
    const other = makePlayer({ id: "other", name: "Other", roleId: "bystander" });
    const room = makeRoom([mafia, godfather, victim, other], "other");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      godfatherSilenceTarget: victim.id,
    });

    resolveNightActions(room, actions);

    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null }, dayVoteDeadline: Date.now() + 60000 };
    const voteRound = buildDayVoteRound(room, 1, [mafia.id, godfather.id]);

    expect(voteRound.eligibleVoters).not.toContain(victim.id);
    expect(voteRound.eligibleVoters).toContain(other.id);
    expect(voteRound.eligibleVoters).toContain(mafia.id);
    expect(voteRound.eligibleVoters).toContain(godfather.id);
  });

  it("silenced player's vote does not count in resolveDayVote", () => {
    const godfather = makePlayer({ id: "gf", name: "Godfather", roleId: "godfather" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander", isSilenced: true });
    const playerA = makePlayer({ id: "pA", name: "PlayerA", roleId: "bystander" });
    const playerB = makePlayer({ id: "pB", name: "PlayerB", roleId: "bystander" });
    const room = makeRoom([godfather, victim, playerA, playerB], "pA");
    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null }, dayVoteDeadline: Date.now() + 60000 };

    // Without silencing: victim votes for playerA → playerA gets 2, playerB gets 1 → playerA eliminated
    // With silencing:    victim is excluded from eligibleVoters → playerA gets 1 (playerB), playerB gets 1 (playerA) → tie
    const voteRound = buildDayVoteRound(room, 1, [playerA.id, playerB.id]);
    voteRound.votes = {
      [victim.id]: playerA.id,  // should be ignored — victim is silenced / not eligible voter
      [playerA.id]: playerB.id,
      [playerB.id]: playerA.id,
      [godfather.id]: "abstain",
    };

    const result = resolveDayVote(room, voteRound);

    expect(result.result).toBe("tie");
    expect(result.eliminated).toBeNull();
    expect(result.tied).toHaveLength(2);
  });

  it("Godfather silence blocked → target is NOT silenced", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const godfather = makePlayer({ id: "gf", name: "Godfather", roleId: "godfather" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander" });
    const room = makeRoom([mafia, thief, godfather, victim], "victim");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: godfather.id,
      godfatherSilenceTarget: victim.id,
    });

    resolveNightActions(room, actions);

    expect(actions.godfatherSilenceTarget).toBeNull();
    expect(victim.isSilenced).toBe(false);
  });

  it("Godfather silence seduced → godfatherSilenceTarget is nulled, target is NOT silenced", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const godfather = makePlayer({ id: "gf", name: "Godfather", roleId: "godfather" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, godfather, victim], "victim");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: godfather.id,
      godfatherSilenceTarget: victim.id,
    });

    resolveNightActions(room, actions);

    expect(actions.godfatherSilenceTarget).toBeNull();
    expect(victim.isSilenced).toBe(false);
  });
});

// ─── resolveNightActions: Detective blocked or seduced ───────────────────────

describe("resolveNightActions – Detective blocked or seduced", () => {
  it("Detective blocked by Thief → detectiveTarget is nulled, no investigation result", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const detective = makePlayer({ id: "det", name: "Detective", roleId: "detective" });
    const suspect = makePlayer({ id: "suspect", name: "Suspect", roleId: "bystander" });
    const room = makeRoom([mafia, thief, detective, suspect], "suspect");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: detective.id,
      detectiveTarget: suspect.id,
    });

    resolveNightActions(room, actions);

    expect(actions.detectiveTarget).toBeNull();
  });

  it("Detective seduced by Vixen → detectiveTarget is nulled, no investigation result", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const detective = makePlayer({ id: "det", name: "Detective", roleId: "detective" });
    const suspect = makePlayer({ id: "suspect", name: "Suspect", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, detective, suspect], "suspect");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: detective.id,
      detectiveTarget: suspect.id,
    });

    resolveNightActions(room, actions);

    expect(actions.detectiveTarget).toBeNull();
  });
});

// ─── resolveNightActions: Nurse blocked or seduced ───────────────────────────

describe("resolveNightActions – Nurse blocked or seduced", () => {
  it("Nurse blocked by Thief → nurseTarget is nulled, mafia kill lands", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const nurse = makePlayer({ id: "nurse", name: "Nurse", roleId: "nurse" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, nurse, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      thiefTarget: nurse.id,
      nurseTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(actions.nurseTarget).toBeNull();
    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(target.id);
    expect(target.isAlive).toBe(false);
  });

  it("Nurse seduced by Vixen → nurseTarget is nulled, mafia kill lands", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const nurse = makePlayer({ id: "nurse", name: "Nurse", roleId: "nurse" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, nurse, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      vixenTarget: nurse.id,
      nurseTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(actions.nurseTarget).toBeNull();
    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(target.id);
    expect(target.isAlive).toBe(false);
  });
});

// ─── resolveNightActions: Bodyguard blocked or seduced ───────────────────────

describe("resolveNightActions – Bodyguard blocked or seduced", () => {
  it("Bodyguard blocked by Thief → bodyguardTarget is nulled, bodyguard does not sacrifice", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const bodyguard = makePlayer({ id: "bg", name: "Bodyguard", roleId: "bodyguard" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, bodyguard, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      thiefTarget: bodyguard.id,
      bodyguardTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(actions.bodyguardTarget).toBeNull();
    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(target.id);
    expect(target.isAlive).toBe(false);
    expect(bodyguard.isAlive).toBe(true);
  });

  it("Bodyguard seduced by Vixen → bodyguardTarget is nulled, bodyguard does not sacrifice", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const bodyguard = makePlayer({ id: "bg", name: "Bodyguard", roleId: "bodyguard" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, bodyguard, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: target.id },
      vixenTarget: bodyguard.id,
      bodyguardTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(actions.bodyguardTarget).toBeNull();
    expect(result.eliminated).not.toBeNull();
    expect(result.eliminated!.playerId).toBe(target.id);
    expect(target.isAlive).toBe(false);
    expect(bodyguard.isAlive).toBe(true);
  });
});

// ─── resolveNightActions: Hypnotist blocked or seduced ───────────────────────

describe("resolveNightActions – Hypnotist blocked or seduced", () => {
  it("Hypnotist blocked by Thief → hypnotistTarget is nulled, target's hypnotizedBy is not set", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const hypnotist = makePlayer({ id: "hyp", name: "Hypnotist", roleId: "hypnotist" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander" });
    const room = makeRoom([mafia, thief, hypnotist, victim], "victim");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: hypnotist.id,
      hypnotistTarget: victim.id,
    });

    resolveNightActions(room, actions);

    expect(actions.hypnotistTarget).toBeNull();
    expect(victim.hypnotizedBy).toBeNull();
  });

  it("Hypnotist seduced by Vixen → hypnotistTarget is nulled, target's hypnotizedBy is not set", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const hypnotist = makePlayer({ id: "hyp", name: "Hypnotist", roleId: "hypnotist" });
    const victim = makePlayer({ id: "victim", name: "Victim", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, hypnotist, victim], "victim");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: hypnotist.id,
      hypnotistTarget: victim.id,
    });

    resolveNightActions(room, actions);

    expect(actions.hypnotistTarget).toBeNull();
    expect(victim.hypnotizedBy).toBeNull();
  });
});

// ─── resolveNightActions: Lawyer blocked or seduced ──────────────────────────

describe("resolveNightActions – Lawyer blocked or seduced", () => {
  it("Lawyer blocked by Thief → lawyerTarget is nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const lawyer = makePlayer({ id: "lawyer", name: "Lawyer", roleId: "lawyer" });
    const suspect = makePlayer({ id: "suspect", name: "Suspect", roleId: "bystander" });
    const room = makeRoom([mafia, thief, lawyer, suspect], "suspect");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: lawyer.id,
      lawyerTarget: suspect.id,
    });

    resolveNightActions(room, actions);

    expect(actions.lawyerTarget).toBeNull();
  });

  it("Lawyer seduced by Vixen → lawyerTarget is nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const lawyer = makePlayer({ id: "lawyer", name: "Lawyer", roleId: "lawyer" });
    const suspect = makePlayer({ id: "suspect", name: "Suspect", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, lawyer, suspect], "suspect");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: lawyer.id,
      lawyerTarget: suspect.id,
    });

    resolveNightActions(room, actions);

    expect(actions.lawyerTarget).toBeNull();
  });
});

// ─── resolveNightActions: Journalist blocked or seduced ──────────────────────

describe("resolveNightActions – Journalist blocked or seduced", () => {
  it("Journalist blocked by Thief → journalistTarget1 and journalistTarget2 are both nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const journalist = makePlayer({ id: "journalist", name: "Journalist", roleId: "journalist" });
    const suspect1 = makePlayer({ id: "suspect1", name: "Suspect1", roleId: "bystander" });
    const suspect2 = makePlayer({ id: "suspect2", name: "Suspect2", roleId: "bystander" });
    const room = makeRoom([mafia, thief, journalist, suspect1, suspect2], "suspect1");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: journalist.id,
      journalistTarget1: suspect1.id,
      journalistTarget2: suspect2.id,
    });

    resolveNightActions(room, actions);

    expect(actions.journalistTarget1).toBeNull();
    expect(actions.journalistTarget2).toBeNull();
  });

  it("Journalist seduced by Vixen → journalistTarget1 and journalistTarget2 are both nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const journalist = makePlayer({ id: "journalist", name: "Journalist", roleId: "journalist" });
    const suspect1 = makePlayer({ id: "suspect1", name: "Suspect1", roleId: "bystander" });
    const suspect2 = makePlayer({ id: "suspect2", name: "Suspect2", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, journalist, suspect1, suspect2], "suspect1");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: journalist.id,
      journalistTarget1: suspect1.id,
      journalistTarget2: suspect2.id,
    });

    resolveNightActions(room, actions);

    expect(actions.journalistTarget1).toBeNull();
    expect(actions.journalistTarget2).toBeNull();
  });
});

// ─── resolveNightActions: Snitch blocked or seduced ──────────────────────────

describe("resolveNightActions – Snitch blocked or seduced", () => {
  it("Snitch blocked by Thief → snitchTarget is nulled, badmouthedPlayerId is null", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const snitch = makePlayer({ id: "snitch", name: "Snitch", roleId: "snitch" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, snitch, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: snitch.id,
      snitchTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(actions.snitchTarget).toBeNull();
    expect(result.badmouthedPlayerId).toBeNull();
  });

  it("Snitch seduced by Vixen → snitchTarget is nulled, badmouthedPlayerId is null", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const snitch = makePlayer({ id: "snitch", name: "Snitch", roleId: "snitch" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, snitch, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: snitch.id,
      snitchTarget: target.id,
    });

    const result = resolveNightActions(room, actions);

    expect(actions.snitchTarget).toBeNull();
    expect(result.badmouthedPlayerId).toBeNull();
  });
});

// ─── resolveNightActions: Thief blocked or seduced ───────────────────────────

describe("resolveNightActions – Thief blocked or seduced", () => {
  it("Thief blocked by another Thief → thiefTarget is nulled, intended block target is not blocked", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, target], "target");

    // Simulate another Thief having blocked this Thief before resolveNightActions runs
    thief.isBlocked = true;

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: target.id,
    });

    resolveNightActions(room, actions);

    expect(actions.thiefTarget).toBeNull();
    expect(target.isBlocked).toBe(false);
  });

  it("Thief seduced by Vixen → thiefTarget is nulled, intended block target is not blocked", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, thief, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: thief.id,
      thiefTarget: target.id,
    });

    resolveNightActions(room, actions);

    expect(actions.thiefTarget).toBeNull();
    expect(target.isBlocked).toBe(false);
  });
});

// ─── resolveNightActions: Vixen blocked or seduced ───────────────────────────

describe("resolveNightActions – Vixen blocked or seduced", () => {
  it("Vixen blocked by Thief → vixenTarget is nulled, intended seduce target is not seduced", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, vixen, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: vixen.id,
      vixenTarget: target.id,
    });

    resolveNightActions(room, actions);

    expect(actions.vixenTarget).toBeNull();
    expect(target.isSeduced).toBe(false);
  });

  it("Vixen seduced by another Vixen → vixenTarget is nulled, intended seduce target is not seduced", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, target], "target");

    // Simulate another Vixen having seduced this Vixen before resolveNightActions runs
    vixen.isSeduced = true;

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: target.id,
    });

    resolveNightActions(room, actions);

    expect(actions.vixenTarget).toBeNull();
    expect(target.isSeduced).toBe(false);
  });
});

// ─── resolveNightActions: Judge blocked or seduced ───────────────────────────

describe("resolveNightActions – Judge blocked or seduced", () => {
  it("Judge blocked by Thief → judgeTarget is nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const thief = makePlayer({ id: "thief", name: "Thief", roleId: "thief" });
    const judge = makePlayer({ id: "judge", name: "Judge", roleId: "judge" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, thief, judge, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      thiefTarget: judge.id,
      judgeTarget: target.id,
    });

    resolveNightActions(room, actions);

    expect(actions.judgeTarget).toBeNull();
  });

  it("Judge seduced by Vixen → judgeTarget is nulled", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const judge = makePlayer({ id: "judge", name: "Judge", roleId: "judge" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([mafia, vixen, judge, target], "target");

    const actions = makeNightActions({
      mafiaKillVotes: { [mafia.id]: "abstain" },
      vixenTarget: judge.id,
      judgeTarget: target.id,
    });

    resolveNightActions(room, actions);

    expect(actions.judgeTarget).toBeNull();
  });
});
