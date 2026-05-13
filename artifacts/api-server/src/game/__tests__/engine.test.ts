import { describe, it, expect, beforeEach } from "vitest";
import {
  resolveNightActions,
  resolveDayVote,
  buildNightActions,
  buildDayVoteRound,
  getAlivePlayers,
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
    room.phase = { type: "day", round: 1, nightResult: { eliminated: null, silenced: null, suspicionBoard: [], suspicionVoteBreakdown: [], additionalEliminated: [], badmouthedPlayerId: null } };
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
