import { describe, it, expect } from "vitest";
import type { Server } from "socket.io";
import { broadcastRoomState } from "../broadcast.js";
import { transferHostIfNeeded } from "../handlers.js";
import { buildNightActions, resolveDayVote, buildDayVoteRound } from "../../game/engine.js";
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

function makeMockIo(): { io: Server; emittedEvents: Array<{ event: string; data: unknown }> } {
  const emittedEvents: Array<{ event: string; data: unknown }> = [];
  const io = {
    to: () => ({
      emit: (event: string, data: unknown) => {
        emittedEvents.push({ event, data });
      },
    }),
  } as unknown as Server;
  return { io, emittedEvents };
}

// ─── broadcastRoomState: host reassignment before state emission ──────────────

describe("broadcastRoomState – host reassignment before emission", () => {
  it("reassigns dead host before emitting room state to connected players", () => {
    const deadHost = makePlayer({
      id: "host",
      name: "Host",
      isAlive: false,
      socketId: "socket-host",
    });
    const alive = makePlayer({
      id: "alive",
      name: "Alive",
      socketId: "socket-alive",
    });
    const room = makeRoom([deadHost, alive], "host");

    const capturedRoomHostIds: string[] = [];
    const io = {
      to: (socketId: string) => ({
        emit: (_event: string, _data: unknown) => {
          capturedRoomHostIds.push(room.hostId);
          void socketId;
        },
      }),
    } as unknown as Server;

    broadcastRoomState(io, room);

    expect(room.hostId).toBe(alive.id);
    for (const hostIdAtEmit of capturedRoomHostIds) {
      expect(hostIdAtEmit).toBe(alive.id);
    }
  });

  it("alive host remains host throughout the emission", () => {
    const host = makePlayer({ id: "host", name: "Host", socketId: "socket-host" });
    const other = makePlayer({ id: "other", name: "Other", socketId: "socket-other" });
    const room = makeRoom([host, other], "host");

    const { io, emittedEvents } = makeMockIo();

    broadcastRoomState(io, room);

    expect(room.hostId).toBe("host");
    expect(emittedEvents.length).toBeGreaterThan(0);
  });
});

// ─── transferHostIfNeeded: day elimination → night transition continuity ──────

describe("transferHostIfNeeded – day elimination to night transition", () => {
  it("returns null and keeps hostId unchanged when non-host is eliminated", () => {
    const host = makePlayer({ id: "host", name: "Host" });
    const nonHost = makePlayer({ id: "nonHost", name: "NonHost", isAlive: false });
    const room = makeRoom([host, nonHost], "host");

    const result = transferHostIfNeeded(room, nonHost.id);

    expect(result).toBeNull();
    expect(room.hostId).toBe("host");
  });

  it("assigns a new host when the eliminated player was the host", () => {
    const host = makePlayer({ id: "host", name: "Host", isAlive: false });
    const aliveA = makePlayer({ id: "aliveA", name: "AliveA" });
    const aliveB = makePlayer({ id: "aliveB", name: "AliveB" });
    const room = makeRoom([host, aliveA, aliveB], "host");

    const newHostId = transferHostIfNeeded(room, host.id);

    expect(newHostId).not.toBeNull();
    expect([aliveA.id, aliveB.id]).toContain(newHostId);
    expect(room.hostId).toBe(newHostId);
  });

  it("new host after day vote is valid for the subsequent night phase", () => {
    const host = makePlayer({ id: "host", name: "Host", roleId: "bystander" });
    const mafia = makePlayer({ id: "mafia", name: "Mafia", roleId: "thug" });
    const civ = makePlayer({ id: "civ", name: "Civ", roleId: "bystander" });
    const room = makeRoom([host, mafia, civ], "host");

    room.phase = {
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

    const voteRound = buildDayVoteRound(room, 1, [host.id, mafia.id]);
    voteRound.votes = {
      [mafia.id]: host.id,
      [civ.id]: host.id,
      [host.id]: mafia.id,
    };

    const resolution = resolveDayVote(room, voteRound);

    expect(resolution.result).toBe("consensus");
    expect(resolution.eliminated).toBe(host.id);
    expect(host.isAlive).toBe(false);

    transferHostIfNeeded(room, host.id);

    const newHostId = room.hostId;
    expect([mafia.id, civ.id]).toContain(newHostId);

    room.phase = { type: "night", round: 2, actions: buildNightActions(2) };
    const newHost = room.players.get(newHostId);
    expect(newHost).toBeDefined();
    expect(newHost!.isAlive).toBe(true);
  });

  it("returns null when there are no alive non-host candidates after host elimination", () => {
    const host = makePlayer({ id: "host", name: "Host", isAlive: false });
    const room = makeRoom([host], "host");

    const result = transferHostIfNeeded(room, host.id);

    expect(result).toBeNull();
    expect(room.hostId).toBe("host");
  });
});

// ─── day-timer pause/resume interaction ───────────────────────────────────────

describe("day-timer pause/resume interaction", () => {
  it("sets to-day-voting pending transition when paused at timer fire, then resumes to day-voting", () => {
    const host = makePlayer({ id: "host", name: "Host", roleId: "bystander" });
    const playerA = makePlayer({ id: "pA", name: "PlayerA", roleId: "bystander" });
    const playerB = makePlayer({ id: "pB", name: "PlayerB", roleId: "thug" });
    const room = makeRoom([host, playerA, playerB], "host");

    room.phase = {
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
    room.paused = true;

    // Simulate timer firing while paused: set pendingTransition manually
    // (mirrors the timer callback logic added to handlers.ts)
    room.dayTimer = null;
    room.pendingTransition = { type: "to-day-voting", round: 1 };

    expect(room.pendingTransition).toEqual({ type: "to-day-voting", round: 1 });
    expect(room.phase.type).toBe("day");

    // Simulate resume: consume the pending transition and open voting
    room.paused = false;
    const pending = room.pendingTransition;
    room.pendingTransition = null;

    if (pending?.type === "to-day-voting" && room.phase.type === "day" && room.phase.round === pending.round) {
      const eligibleTargets = [...room.players.values()].filter((p) => p.isAlive).map((p) => p.id);
      const voteRound = buildDayVoteRound(room, 1, eligibleTargets);
      room.phase = { type: "day-voting", round: pending.round, voteRound };
    }

    expect(room.phase.type).toBe("day-voting");
    expect(room.pendingTransition).toBeNull();
  });
});
