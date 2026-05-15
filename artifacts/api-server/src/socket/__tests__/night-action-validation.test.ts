import { describe, it, expect } from "vitest";
import { buildNightActions, validateNightActionTarget, getAlivePlayers } from "../../game/engine.js";
import { getRole } from "../../game/roles.js";
import type { Room, Player } from "../../game/types.js";

function makePlayer(overrides: Partial<Player> & { id: string; name: string }): Player {
  return {
    sessionId: overrides.id,
    socketId: null,
    roleId: "bystander",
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

function simulateSuspicionVoteValidation(
  room: Room,
  actor: Player,
  targetId: string
): { ok: boolean; error?: string } {
  const result = validateNightActionTarget(room, actor, targetId, { allowSelf: true });
  return result.ok ? { ok: true } : { ok: false, error: result.error };
}

function simulateRoleActionValidation(
  room: Room,
  actor: Player,
  targetId: string
): { ok: boolean; error?: string } {
  const role = actor.roleId ? getRole(actor.roleId) : null;
  if (!role?.hasNightAction) return { ok: false, error: "Role has no night action" };

  const aliveOthers = getAlivePlayers(room)
    .filter((p) => p.id !== actor.id)
    .map((p) => p.id);

  const validRoleTarget =
    targetId === "abstain" ||
    aliveOthers.includes(targetId) ||
    (role.id === "journalist" && getAlivePlayers(room).map((p) => p.id).includes(targetId)) ||
    (role.id === "vixen" && targetId === actor.id);

  return validRoleTarget
    ? { ok: true }
    : { ok: false, error: "Invalid role action target (must be alive, non-self)" };
}

function simulatePriestModeValidation(
  priestMode: unknown
): { ok: boolean; error?: string } {
  if (priestMode !== "kill" && priestMode !== "investigate") {
    return { ok: false, error: "Invalid priest mode: must be 'kill' or 'investigate'" };
  }
  return { ok: true };
}

function simulateMafiaKillVoteValidation(
  room: Room,
  actor: Player,
  targetId: string
): { ok: boolean; error?: string } {
  const result = validateNightActionTarget(room, actor, targetId, { allowSelf: false });
  return result.ok ? { ok: true } : { ok: false, error: result.error };
}

// ─── suspicion vote validation ────────────────────────────────────────────────

describe("night:action – suspicion vote validation", () => {
  it("accepts a vote for a valid alive player", () => {
    const actor = makePlayer({ id: "actor", name: "Actor" });
    const target = makePlayer({ id: "target", name: "Target" });
    const room = makeRoom([actor, target], "actor");

    const result = simulateSuspicionVoteValidation(room, actor, target.id);
    expect(result.ok).toBe(true);
  });

  it("accepts self-vote (suspicion votes allow self)", () => {
    const actor = makePlayer({ id: "actor", name: "Actor" });
    const other = makePlayer({ id: "other", name: "Other" });
    const room = makeRoom([actor, other], "actor");

    const result = simulateSuspicionVoteValidation(room, actor, actor.id);
    expect(result.ok).toBe(true);
  });

  it("accepts 'abstain'", () => {
    const actor = makePlayer({ id: "actor", name: "Actor" });
    const room = makeRoom([actor], "actor");

    const result = simulateSuspicionVoteValidation(room, actor, "abstain");
    expect(result.ok).toBe(true);
  });

  it("rejects a vote for a dead player (stale client scenario)", () => {
    const actor = makePlayer({ id: "actor", name: "Actor" });
    const dead = makePlayer({ id: "dead", name: "Dead", isAlive: false });
    const room = makeRoom([actor, dead], "actor");

    const result = simulateSuspicionVoteValidation(room, actor, dead.id);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not alive/i);
  });

  it("rejects a vote for a player ID not in the room", () => {
    const actor = makePlayer({ id: "actor", name: "Actor" });
    const room = makeRoom([actor], "actor");

    const result = simulateSuspicionVoteValidation(room, actor, "ghost-id");
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });
});

// ─── role action validation ───────────────────────────────────────────────────

describe("night:action – role action validation", () => {
  it("rejects a dead player as a role action target", () => {
    const detective = makePlayer({ id: "det", name: "Det", roleId: "detective" });
    const dead = makePlayer({ id: "dead", name: "Dead", roleId: "bystander", isAlive: false });
    const alive = makePlayer({ id: "alive", name: "Alive", roleId: "bystander" });
    const room = makeRoom([detective, dead, alive], "det");

    const result = simulateRoleActionValidation(room, detective, dead.id);
    expect(result.ok).toBe(false);
  });

  it("rejects self-targeting for non-vixen roles", () => {
    const detective = makePlayer({ id: "det", name: "Det", roleId: "detective" });
    const other = makePlayer({ id: "other", name: "Other", roleId: "bystander" });
    const room = makeRoom([detective, other], "det");

    const result = simulateRoleActionValidation(room, detective, detective.id);
    expect(result.ok).toBe(false);
  });

  it("accepts a valid alive non-self target", () => {
    const detective = makePlayer({ id: "det", name: "Det", roleId: "detective" });
    const target = makePlayer({ id: "target", name: "Target", roleId: "bystander" });
    const room = makeRoom([detective, target], "det");

    const result = simulateRoleActionValidation(room, detective, target.id);
    expect(result.ok).toBe(true);
  });

  it("allows vixen to self-target (normalised to abstain)", () => {
    const vixen = makePlayer({ id: "vixen", name: "Vixen", roleId: "vixen" });
    const other = makePlayer({ id: "other", name: "Other", roleId: "bystander" });
    const room = makeRoom([vixen, other], "vixen");

    const result = simulateRoleActionValidation(room, vixen, vixen.id);
    expect(result.ok).toBe(true);
  });

  it("allows journalist to target themselves", () => {
    const journalist = makePlayer({ id: "jour", name: "Jour", roleId: "journalist" });
    const other = makePlayer({ id: "other", name: "Other", roleId: "bystander" });
    const room = makeRoom([journalist, other], "jour");

    const result = simulateRoleActionValidation(room, journalist, journalist.id);
    expect(result.ok).toBe(true);
  });

  it("rejects a player ID not in the room as a role action target", () => {
    const nurse = makePlayer({ id: "nurse", name: "Nurse", roleId: "nurse" });
    const other = makePlayer({ id: "other", name: "Other", roleId: "bystander" });
    const room = makeRoom([nurse, other], "nurse");

    const result = simulateRoleActionValidation(room, nurse, "unknown-id");
    expect(result.ok).toBe(false);
  });
});

// ─── priestMode validation ────────────────────────────────────────────────────

describe("night:action – priest mode validation", () => {
  it("accepts 'kill'", () => {
    expect(simulatePriestModeValidation("kill").ok).toBe(true);
  });

  it("accepts 'investigate'", () => {
    expect(simulatePriestModeValidation("investigate").ok).toBe(true);
  });

  it("rejects an arbitrary string", () => {
    const result = simulatePriestModeValidation("revive");
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/kill.*investigate|investigate.*kill/i);
  });

  it("rejects null", () => {
    const result = simulatePriestModeValidation(null);
    expect(result.ok).toBe(false);
  });

  it("rejects undefined", () => {
    const result = simulatePriestModeValidation(undefined);
    expect(result.ok).toBe(false);
  });
});

// ─── mafia kill vote validation ───────────────────────────────────────────────

describe("night:action – mafia kill vote validation", () => {
  it("accepts a valid alive civilian target", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const civ = makePlayer({ id: "civ", name: "Civ", roleId: "bystander" });
    const room = makeRoom([mafia, civ], "mafia");

    const result = simulateMafiaKillVoteValidation(room, mafia, civ.id);
    expect(result.ok).toBe(true);
  });

  it("accepts 'abstain'", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const civ = makePlayer({ id: "civ", name: "Civ", roleId: "bystander" });
    const room = makeRoom([mafia, civ], "mafia");

    const result = simulateMafiaKillVoteValidation(room, mafia, "abstain");
    expect(result.ok).toBe(true);
  });

  it("rejects a dead player as a kill target (stale client scenario)", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const dead = makePlayer({ id: "dead", name: "Dead", roleId: "bystander", isAlive: false });
    const room = makeRoom([mafia, dead], "mafia");

    const result = simulateMafiaKillVoteValidation(room, mafia, dead.id);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not alive/i);
  });

  it("rejects self-vote (mafia cannot kill themselves)", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const civ = makePlayer({ id: "civ", name: "Civ", roleId: "bystander" });
    const room = makeRoom([mafia, civ], "mafia");

    const result = simulateMafiaKillVoteValidation(room, mafia, mafia.id);
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/yourself/i);
  });

  it("rejects a player ID not present in the room", () => {
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const civ = makePlayer({ id: "civ", name: "Civ", roleId: "bystander" });
    const room = makeRoom([mafia, civ], "mafia");

    const result = simulateMafiaKillVoteValidation(room, mafia, "ghost-player");
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });
});
