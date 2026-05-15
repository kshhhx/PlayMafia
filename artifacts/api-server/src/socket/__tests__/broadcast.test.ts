import { describe, it, expect } from "vitest";
import { ensureValidHost } from "../broadcast.js";
import { buildNightActions } from "../../game/engine.js";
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

function makeRoom(players: Player[], hostId: string, phaseType: "lobby" | "night" | "day" | "elimination" | "end" = "night"): Room {
  const playerMap = new Map<string, Player>();
  for (const p of players) playerMap.set(p.id, p);

  let phase: Room["phase"];
  if (phaseType === "lobby") {
    phase = { type: "lobby" };
  } else if (phaseType === "end") {
    phase = { type: "end", winner: "civilian", roles: {} };
  } else if (phaseType === "day") {
    phase = {
      type: "day",
      round: 1,
      nightResult: {
        eliminated: null,
        silenced: null,
        suspicionBoard: [],
        suspicionVoteBreakdown: [],
        additionalEliminated: [],
        badmouthedPlayerId: null,
      },
      dayVoteDeadline: Date.now() + 60000,
    };
  } else if (phaseType === "elimination") {
    phase = { type: "elimination", round: 1, event: null };
  } else {
    phase = { type: "night", round: 1, actions: buildNightActions(1) };
  }

  return {
    code: "TEST",
    hostId,
    players: playerMap,
    spectators: new Map(),
    phase,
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

// ─── ensureValidHost ──────────────────────────────────────────────────────────

describe("ensureValidHost", () => {
  describe("lobby / end phase (no-ops)", () => {
    it("does not reassign host during lobby phase", () => {
      const host = makePlayer({ id: "host", name: "Host", isAlive: false });
      const alive = makePlayer({ id: "alive", name: "Alive" });
      const room = makeRoom([host, alive], "host", "lobby");

      ensureValidHost(room);

      expect(room.hostId).toBe("host");
    });

    it("does not reassign host during end phase", () => {
      const host = makePlayer({ id: "host", name: "Host", isAlive: false });
      const alive = makePlayer({ id: "alive", name: "Alive" });
      const room = makeRoom([host, alive], "host", "end");

      ensureValidHost(room);

      expect(room.hostId).toBe("host");
    });
  });

  describe("host is alive", () => {
    it("does not reassign host when current host is alive (night)", () => {
      const host = makePlayer({ id: "host", name: "Host" });
      const other = makePlayer({ id: "other", name: "Other" });
      const room = makeRoom([host, other], "host", "night");

      ensureValidHost(room);

      expect(room.hostId).toBe("host");
    });

    it("does not reassign host when current host is alive (day)", () => {
      const host = makePlayer({ id: "host", name: "Host" });
      const other = makePlayer({ id: "other", name: "Other" });
      const room = makeRoom([host, other], "host", "day");

      ensureValidHost(room);

      expect(room.hostId).toBe("host");
    });
  });

  describe("host is dead", () => {
    it("reassigns host to an alive player when current host dies (night phase)", () => {
      const deadHost = makePlayer({ id: "host", name: "Host", isAlive: false });
      const alive = makePlayer({ id: "alive", name: "Alive" });
      const room = makeRoom([deadHost, alive], "host", "night");

      ensureValidHost(room);

      expect(room.hostId).toBe(alive.id);
    });

    it("reassigns host to an alive player when current host dies (day phase)", () => {
      const deadHost = makePlayer({ id: "host", name: "Host", isAlive: false });
      const alive = makePlayer({ id: "alive", name: "Alive" });
      const room = makeRoom([deadHost, alive], "host", "day");

      ensureValidHost(room);

      expect(room.hostId).toBe(alive.id);
    });

    it("reassigns host to an alive player during elimination phase", () => {
      const deadHost = makePlayer({ id: "host", name: "Host", isAlive: false });
      const alive = makePlayer({ id: "alive", name: "Alive" });
      const room = makeRoom([deadHost, alive], "host", "elimination");

      ensureValidHost(room);

      expect(room.hostId).toBe(alive.id);
    });

    it("new host is always one of the alive players", () => {
      const deadHost = makePlayer({ id: "host", name: "Host", isAlive: false });
      const deadOther = makePlayer({ id: "dead2", name: "Dead2", isAlive: false });
      const aliveA = makePlayer({ id: "aliveA", name: "AliveA" });
      const aliveB = makePlayer({ id: "aliveB", name: "AliveB" });
      const room = makeRoom([deadHost, deadOther, aliveA, aliveB], "host", "night");

      ensureValidHost(room);

      expect([aliveA.id, aliveB.id]).toContain(room.hostId);
    });
  });

  describe("host player missing from map", () => {
    it("reassigns host when hostId references a player not in the map", () => {
      const alive = makePlayer({ id: "alive", name: "Alive" });
      const room = makeRoom([alive], "ghost-id", "night");

      ensureValidHost(room);

      expect(room.hostId).toBe(alive.id);
    });
  });

  describe("no alive players", () => {
    it("does not change hostId when there are no alive players left", () => {
      const deadHost = makePlayer({ id: "host", name: "Host", isAlive: false });
      const deadOther = makePlayer({ id: "other", name: "Other", isAlive: false });
      const room = makeRoom([deadHost, deadOther], "host", "night");

      ensureValidHost(room);

      expect(room.hostId).toBe("host");
    });
  });
});
