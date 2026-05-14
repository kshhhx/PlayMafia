import type { Server, Socket } from "socket.io";
import { logger } from "../lib/logger.js";
import {
  getRoom,
  setRoom,
  getPlayerBySession,
  getSpectatorBySession,
  registerSession,
} from "../game/store.js";
import {
  getRoleSetup,
  shuffleArray,
  generateRoomCode,
  generateSessionId,
} from "../game/setup.js";
import {
  resolveNightActions,
  buildNightActions,
  buildDayVoteRound,
  resolveDayVote,
  checkWinCondition,
  clearSilences,
  getDetectiveResult,
  getLawyerResult,
  getJournalistResult,
  getAlivePlayers,
  getMafiaPlayers,
  validateNightActionTarget,
} from "../game/engine.js";
import { CLIENT_EVENTS, SERVER_EVENTS } from "../game/events.js";
import { broadcastRoomState } from "./broadcast.js";
import { buildRoleReveal, buildPlayerRoomState, buildSpectatorRoomState } from "./views.js";
import type { Player, Room, RoleId, Spectator } from "../game/types.js";
import { getRole } from "../game/roles.js";

function sendError(socket: Socket, message: string): void {
  socket.emit(SERVER_EVENTS.ROOM_ERROR, { message });
}

export function transferHostIfNeeded(room: Room, eliminatedPlayerId: string): string | null {
  if (room.hostId !== eliminatedPlayerId) return null;
  const candidates = getAlivePlayers(room).filter((p) => p.id !== eliminatedPlayerId);
  if (candidates.length === 0) return null;
  const newHost = candidates[Math.floor(Math.random() * candidates.length)];
  room.hostId = newHost.id;
  logger.info({ code: room.code, newHostId: newHost.id, newHostName: newHost.name }, "Host transferred after elimination");
  return newHost.id;
}

export function registerHandlers(io: Server, socket: Socket): void {
  socket.on(
    CLIENT_EVENTS.LOBBY_CREATE,
    (data: { playerName: string }, callback?: (res: unknown) => void) => {
      try {
        const name = (data?.playerName ?? "").trim().slice(0, 24);
        if (!name) {
          const err = "Player name required";
          sendError(socket, err);
          if (callback) callback({ ok: false, error: err });
          return;
        }

        let code: string;
        let attempts = 0;
        do {
          code = generateRoomCode();
          attempts++;
        } while (getRoom(code) && attempts < 20);

        const sessionId = generateSessionId();
        const playerId = generateSessionId();

        const player: Player = {
          id: playerId,
          name,
          sessionId,
          socketId: socket.id,
          roleId: null,
          isAlive: true,
          isSilenced: false,
          isBlocked: false,
          isSeduced: false,
          hypnotizedBy: null,
          isConnected: true,
          isHost: true,
        };

        const room: Room = {
          code,
          hostId: playerId,
          players: new Map([[playerId, player]]),
          spectators: new Map(),
          phase: { type: "lobby" },
          history: [],
          paused: false,
          pausedPhase: null,
          pendingTransition: null,
          createdAt: Date.now(),
          mysteryMode: true,
        };

        setRoom(room);
        registerSession(sessionId, code);

        socket.join(code);
        socket.data.sessionId = sessionId;
        socket.data.playerId = playerId;
        socket.data.roomCode = code;

        logger.info({ code, name }, "Room created");

        const state = buildPlayerRoomState(room, player);
        if (callback) {
          callback({ ok: true, sessionId, playerId, roomCode: code, state });
        } else {
          socket.emit(SERVER_EVENTS.ROOM_STATE, state);
        }
      } catch (err) {
        logger.error({ err }, "lobby:create error");
        sendError(socket, "Failed to create room");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to create room" });
      }
    }
  );

  socket.on(
    CLIENT_EVENTS.LOBBY_JOIN,
    (
      data: { roomCode: string; playerName: string },
      callback?: (res: unknown) => void
    ) => {
      try {
        const code = (data?.roomCode ?? "").toUpperCase().trim();
        const name = (data?.playerName ?? "").trim().slice(0, 24);

        if (!code || !name) {
          const msg = !code ? "Room code required" : "Player name required";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const room = getRoom(code);
        if (!room) {
          const msg = "Room not found";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (room.phase.type !== "lobby") {
          const msg = "Game already in progress";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (room.players.size >= 20) {
          const msg = "Room is full (max 20 players)";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const nameTaken = Array.from(room.players.values()).some(
          (p) => p.name.toLowerCase() === name.toLowerCase()
        );
        if (nameTaken) {
          const msg = "Name already taken in this room";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const sessionId = generateSessionId();
        const playerId = generateSessionId();

        const player: Player = {
          id: playerId,
          name,
          sessionId,
          socketId: socket.id,
          roleId: null,
          isAlive: true,
          isSilenced: false,
          isBlocked: false,
          isSeduced: false,
          hypnotizedBy: null,
          isConnected: true,
          isHost: false,
        };

        room.players.set(playerId, player);
        registerSession(sessionId, code);

        socket.join(code);
        socket.data.sessionId = sessionId;
        socket.data.playerId = playerId;
        socket.data.roomCode = code;

        logger.info({ code, name }, "Player joined");

        broadcastRoomState(io, room);

        const state = buildPlayerRoomState(room, player);
        if (callback) {
          callback({ ok: true, sessionId, playerId, roomCode: code, state });
        }
      } catch (err) {
        logger.error({ err }, "lobby:join error");
        sendError(socket, "Failed to join room");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to join room" });
      }
    }
  );

  socket.on(
    CLIENT_EVENTS.LOBBY_SPECTATE,
    (
      data: { roomCode: string; spectatorName: string },
      callback?: (res: unknown) => void
    ) => {
      try {
        const code = (data?.roomCode ?? "").toUpperCase().trim();
        const name = (data?.spectatorName ?? "").trim().slice(0, 24);

        if (!code || !name) {
          const msg = !code ? "Room code required" : "Name required";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const room = getRoom(code);
        if (!room) {
          const msg = "Room not found";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const nameTakenByPlayer = Array.from(room.players.values()).some(
          (p) => p.name.toLowerCase() === name.toLowerCase()
        );
        const nameTakenBySpectator = Array.from(room.spectators.values()).some(
          (s) => s.name.toLowerCase() === name.toLowerCase()
        );
        if (nameTakenByPlayer || nameTakenBySpectator) {
          const msg = "Name already taken in this room";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const sessionId = generateSessionId();
        const spectatorId = generateSessionId();

        const spectator: Spectator = {
          id: spectatorId,
          name,
          sessionId,
          socketId: socket.id,
          isConnected: true,
        };

        room.spectators.set(spectatorId, spectator);
        registerSession(sessionId, code);

        socket.join(code);
        socket.data.sessionId = sessionId;
        socket.data.spectatorId = spectatorId;
        socket.data.roomCode = code;
        socket.data.isSpectator = true;

        logger.info({ code, name }, "Spectator joined");

        broadcastRoomState(io, room);

        const state = buildSpectatorRoomState(room);
        if (callback) {
          callback({ ok: true, sessionId, spectatorId, roomCode: code, state, isSpectator: true });
        }
      } catch (err) {
        logger.error({ err }, "lobby:spectate error");
        sendError(socket, "Failed to join as spectator");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to join as spectator" });
      }
    }
  );

  socket.on(
    CLIENT_EVENTS.LOBBY_REJOIN,
    (data: { sessionId: string }, callback?: (res: unknown) => void) => {
      try {
        const sessionId = data?.sessionId;
        if (!sessionId) {
          const msg = "Session ID required";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const found = getPlayerBySession(sessionId);
        if (!found) {
          const msg = "Session not found";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const { room, player } = found;

        player.socketId = socket.id;
        player.isConnected = true;

        socket.join(room.code);
        socket.data.sessionId = sessionId;
        socket.data.playerId = player.id;
        socket.data.roomCode = room.code;

        logger.info({ code: room.code, name: player.name }, "Player rejoined");

        if (player.roleId) {
          const roleReveal = buildRoleReveal(room, player);
          if (roleReveal) {
            socket.emit(SERVER_EVENTS.ROLE_REVEAL, roleReveal);
          }
        }

        const allAliveConnected = getAlivePlayers(room).every(
          (p) => p.isConnected
        );
        if (room.paused && allAliveConnected) {
          room.paused = false;
          room.pausedPhase = null;
          io.to(room.code).emit(SERVER_EVENTS.GAME_RESUMED, {
            reason: `${player.name} reconnected`,
          });

          const pending = room.pendingTransition;
          if (pending) {
            room.pendingTransition = null;
            if (pending.type === "to-night") {
              startNightPhase(io, room, pending.round);
            } else if (pending.type === "to-end") {
              endGame(io, room, pending.winner);
            }
          } else {
            broadcastRoomState(io, room);
          }
        } else {
          broadcastRoomState(io, room);
        }

        const state = buildPlayerRoomState(room, player);
        if (callback) {
          callback({
            ok: true,
            sessionId,
            playerId: player.id,
            roomCode: room.code,
            state,
          });
        }
      } catch (err) {
        logger.error({ err }, "lobby:rejoin error");
        sendError(socket, "Failed to rejoin");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to rejoin" });
      }
    }
  );

  socket.on(CLIENT_EVENTS.LOBBY_LEAVE, (callback?: (res: unknown) => void) => {
    try {
      const sessionId = socket.data.sessionId as string;
      if (!sessionId) {
        if (callback) callback({ ok: false, error: "Not in a room" });
        return;
      }

      if (socket.data.isSpectator) {
        const found = getSpectatorBySession(sessionId);
        if (!found) {
          socket.data.sessionId = undefined;
          socket.data.spectatorId = undefined;
          socket.data.roomCode = undefined;
          socket.data.isSpectator = undefined;
          if (callback) callback({ ok: true });
          return;
        }
        const { room, spectator } = found;
        room.spectators.delete(spectator.id);
        broadcastRoomState(io, room);
        socket.leave(room.code);
        socket.data.sessionId = undefined;
        socket.data.spectatorId = undefined;
        socket.data.roomCode = undefined;
        socket.data.isSpectator = undefined;
        logger.info({ code: room.code, name: spectator.name }, "Spectator left room");
        if (callback) callback({ ok: true });
        return;
      }

      const found = getPlayerBySession(sessionId);
      if (!found) {
        socket.data.sessionId = undefined;
        socket.data.playerId = undefined;
        socket.data.roomCode = undefined;
        if (callback) callback({ ok: true });
        return;
      }
      const { room, player } = found;
      if (room.phase.type === "lobby") {
        room.players.delete(player.id);
        if (room.hostId === player.id && room.players.size > 0) {
          room.hostId = Array.from(room.players.keys())[0];
        }
        broadcastRoomState(io, room);
      } else {
        player.isConnected = false;
        player.socketId = null;
      }
      socket.leave(room.code);
      socket.data.sessionId = undefined;
      socket.data.playerId = undefined;
      socket.data.roomCode = undefined;
      logger.info({ code: room.code, name: player.name }, "Player left room");
      if (callback) callback({ ok: true });
    } catch (err) {
      logger.error({ err }, "lobby:leave error");
      if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to leave" });
    }
  });

  socket.on(CLIENT_EVENTS.LOBBY_RESTART, (callback?: (res: unknown) => void) => {
    try {
      const sessionId = socket.data.sessionId as string;
      const found = getPlayerBySession(sessionId);
      if (!found) {
        const msg = "Not in a room";
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      const { room, player } = found;

      if (player.id !== room.hostId) {
        const msg = "Only the host can restart the game";
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      if (room.phase.type !== "end") {
        const msg = "Can only restart from end phase";
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      for (const p of room.players.values()) {
        p.roleId = null;
        p.isAlive = true;
        p.isSilenced = false;
        p.isBlocked = false;
        p.isSeduced = false;
        p.hypnotizedBy = null;
      }

      room.phase = { type: "lobby" };
      room.history = [];
      room.paused = false;
      room.pausedPhase = null;
      room.pendingTransition = null;

      logger.info({ code: room.code }, "Room restarted for rematch");

      broadcastRoomState(io, room);

      if (callback) callback({ ok: true });
    } catch (err) {
      logger.error({ err }, "lobby:restart error");
      sendError(socket, "Failed to restart game");
      if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to restart game" });
    }
  });

  socket.on(
    CLIENT_EVENTS.LOBBY_KICK,
    (data: { targetPlayerId: string }, callback?: (res: unknown) => void) => {
      try {
        const sessionId = socket.data.sessionId as string;
        const found = getPlayerBySession(sessionId);
        if (!found) {
          const msg = "Not in a room";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const { room, player } = found;

        if (player.id !== room.hostId) {
          const msg = "Only the host can kick players";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (room.phase.type !== "lobby") {
          const msg = "Can only kick players in the lobby";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const targetId = data?.targetPlayerId;
        const target = targetId ? room.players.get(targetId) : undefined;

        if (!target) {
          const msg = "Player not found";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (target.id === room.hostId) {
          const msg = "Cannot kick the host";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        room.players.delete(targetId);

        const targetSocket = io.sockets.sockets.get(target.socketId ?? "");
        if (targetSocket) {
          targetSocket.emit(SERVER_EVENTS.PLAYER_KICKED, {
            message: "You were removed from the room by the host.",
          });
          targetSocket.leave(room.code);
        }

        logger.info({ code: room.code, targetName: target.name }, "Player kicked");

        broadcastRoomState(io, room);

        if (callback) callback({ ok: true });
      } catch (err) {
        logger.error({ err }, "lobby:kick error");
        sendError(socket, "Failed to kick player");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to kick player" });
      }
    }
  );

  socket.on(
    CLIENT_EVENTS.LOBBY_SET_MYSTERY_MODE,
    (data: { mysteryMode: boolean }, callback?: (res: unknown) => void) => {
      try {
        const sessionId = socket.data.sessionId as string;
        const found = getPlayerBySession(sessionId);
        if (!found) {
          const msg = "Not in a room";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const { room, player } = found;

        if (player.id !== room.hostId) {
          const msg = "Only the host can change mystery mode";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (room.phase.type !== "lobby") {
          const msg = "Can only change mystery mode in the lobby";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        room.mysteryMode = Boolean(data?.mysteryMode);

        logger.info({ code: room.code, mysteryMode: room.mysteryMode }, "Mystery mode updated");

        broadcastRoomState(io, room);

        if (callback) callback({ ok: true });
      } catch (err) {
        logger.error({ err }, "lobby:set-mystery-mode error");
        sendError(socket, "Failed to update mystery mode");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to update mystery mode" });
      }
    }
  );

  socket.on(CLIENT_EVENTS.GAME_START, (callback?: (res: unknown) => void) => {
    try {
      const sessionId = socket.data.sessionId as string;
      const found = getPlayerBySession(sessionId);
      if (!found) {
        const msg = "Not in a room";
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      const { room, player } = found;

      if (player.id !== room.hostId) {
        const msg = "Only the host can start the game";
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      if (room.phase.type !== "lobby") {
        const msg = "Game already started";
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      const disconnectedPlayers = Array.from(room.players.values()).filter(
        (p) => !p.isConnected
      );
      if (disconnectedPlayers.length > 0) {
        const names = disconnectedPlayers.map((p) => p.name).join(", ");
        const msg = `Cannot start: ${names} ${disconnectedPlayers.length === 1 ? "is" : "are"} disconnected`;
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      const playerCount = room.players.size;
      if (playerCount < 6 || playerCount > 20) {
        const msg = `Need 6-20 players, currently have ${playerCount}`;
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      const setup = getRoleSetup(playerCount);
      if (!setup) {
        const msg = "Invalid player count";
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      const shuffledRoles = shuffleArray(setup);
      const playerList = Array.from(room.players.values());
      playerList.forEach((p, i) => {
        p.roleId = shuffledRoles[i];
        p.isAlive = true;
        p.isSilenced = false;
        p.isBlocked = false;
        p.isSeduced = false;
        p.hypnotizedBy = null;
      });

      room.phase = { type: "role-reveal" };
      room.pendingTransition = { type: "to-night", round: 1 };

      logger.info({ code: room.code, playerCount }, "Game started");

      broadcastRoomState(io, room);

      for (const p of room.players.values()) {
        if (!p.socketId || !p.isConnected) continue;
        const roleReveal = buildRoleReveal(room, p);
        io.to(p.socketId).emit(SERVER_EVENTS.ROLE_REVEAL, roleReveal);
      }

      if (callback) callback({ ok: true });

      setTimeout(() => {
        const currentRoom = getRoom(room.code);
        if (!currentRoom || currentRoom.phase.type !== "role-reveal") return;
        if (currentRoom.paused) return;
        const pending = currentRoom.pendingTransition;
        if (!pending || pending.type !== "to-night") return;
        currentRoom.pendingTransition = null;
        startNightPhase(io, currentRoom, 1);
      }, 5000);
    } catch (err) {
      logger.error({ err }, "game:start error");
      sendError(socket, "Failed to start game");
      if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to start game" });
    }
  });

  socket.on(
    CLIENT_EVENTS.NIGHT_ACTION,
    (
      data: {
        suspicionVote?: string;
        roleAction?: string;
        mafiaKillVote?: string;
        priestMode?: "kill" | "investigate";
        journalistTarget2?: string;
      },
      callback?: (res: unknown) => void
    ) => {
      try {
        const sessionId = socket.data.sessionId as string;
        const found = getPlayerBySession(sessionId);
        if (!found) {
          const msg = "Not in a room";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const { room, player } = found;

        if (room.paused) {
          const msg = "Game is paused";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (room.phase.type !== "night") {
          const msg = "Not night phase";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (!player.isAlive) {
          const msg = "You are not alive";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const phase = room.phase;
        const actions = phase.actions;
        const role = player.roleId ? getRole(player.roleId) : null;
        const aliveOthers = getAlivePlayers(room)
          .filter((p) => p.id !== player.id)
          .map((p) => p.id);

        if (data.suspicionVote !== undefined) {
          const suspicionValidation = validateNightActionTarget(room, player, data.suspicionVote, { allowSelf: true });
          if (!suspicionValidation.ok) {
            const msg = `Invalid suspicion vote target: ${suspicionValidation.error}`;
            sendError(socket, msg);
            if (callback) callback({ ok: false, error: msg });
            return;
          }
          actions.suspicionVotes[player.id] = data.suspicionVote;
        }

        if (data.roleAction !== undefined && role?.hasNightAction) {
          const validRoleTarget =
            data.roleAction === "abstain" ||
            aliveOthers.includes(data.roleAction) ||
            (role.id === "journalist" && getAlivePlayers(room).map((p) => p.id).includes(data.roleAction)) ||
            (role.id === "vixen" && data.roleAction === player.id); // self-target normalised to abstain

          if (!validRoleTarget) {
            const msg = "Invalid role action target (must be alive, non-self)";
            sendError(socket, msg);
            if (callback) callback({ ok: false, error: msg });
            return;
          }

          if (role.id === "detective") {
            actions.detectiveTarget = data.roleAction;
          } else if (role.id === "nurse") {
            actions.nurseTarget = data.roleAction;
          } else if (role.id === "godfather") {
            actions.godfatherSilenceTarget = data.roleAction;
          } else if (role.id === "judge") {
            actions.judgeTarget = data.roleAction;
          } else if (role.id === "sheriff") {
            actions.sheriffTarget = data.roleAction;
          } else if (role.id === "bodyguard") {
            actions.bodyguardTarget = data.roleAction;
          } else if (role.id === "vixen") {
            // Self-target treated as abstain per spec
            actions.vixenTarget = data.roleAction === player.id ? "abstain" : data.roleAction;
          } else if (role.id === "hypnotist") {
            actions.hypnotistTarget = data.roleAction;
          } else if (role.id === "journalist") {
            // roleAction = first target, journalistTarget2 = second target
            actions.journalistTarget1 = data.roleAction;
            if (data.journalistTarget2 !== undefined) {
              const allAlive = getAlivePlayers(room).map((p) => p.id);
              if (
                data.journalistTarget2 !== "abstain" &&
                !allAlive.includes(data.journalistTarget2)
              ) {
                const msg = "Invalid journalist second target";
                sendError(socket, msg);
                if (callback) callback({ ok: false, error: msg });
                return;
              }
              actions.journalistTarget2 = data.journalistTarget2;
            }
          } else if (role.id === "thief") {
            actions.thiefTarget = data.roleAction;
          } else if (role.id === "lawyer") {
            actions.lawyerTarget = data.roleAction;
          } else if (role.id === "snitch") {
            actions.snitchTarget = data.roleAction;
          } else if (role.id === "priest") {
            actions.priestTarget = data.roleAction;
            if (data.priestMode !== undefined) {
              if (data.priestMode !== "kill" && data.priestMode !== "investigate") {
                const msg = "Invalid priest mode: must be 'kill' or 'investigate'";
                sendError(socket, msg);
                if (callback) callback({ ok: false, error: msg });
                return;
              }
              actions.priestMode = data.priestMode;
            }
          }
        }

        if (data.mafiaKillVote !== undefined && role?.hasMafiaKillVote) {
          const killValidation = validateNightActionTarget(room, player, data.mafiaKillVote, { allowSelf: false });
          if (!killValidation.ok) {
            const msg = `Invalid kill vote target: ${killValidation.error}`;
            sendError(socket, msg);
            if (callback) callback({ ok: false, error: msg });
            return;
          }

          actions.mafiaKillVotes[player.id] = data.mafiaKillVote;

          for (const mafiaPlayer of getMafiaPlayers(room)) {
            if (!mafiaPlayer.socketId || !mafiaPlayer.isConnected) continue;
            io.to(mafiaPlayer.socketId).emit(SERVER_EVENTS.NIGHT_MAFIA_VOTES, {
              votes: { ...actions.mafiaKillVotes },
            });
          }
        }

        const alreadySubmittedNight = actions.submitted.has(player.id);
        actions.submitted.add(player.id);

        const alive = getAlivePlayers(room);
        const submitted = actions.submitted.size;
        const total = alive.length;

        if (!alreadySubmittedNight) {
          io.to(room.code).emit(SERVER_EVENTS.NIGHT_PROGRESS, {
            submitted,
            total,
          });
        }

        broadcastRoomState(io, room);

        if (callback) callback({ ok: true });

        if (submitted >= total) {
          resolveNight(io, room);
        }
      } catch (err) {
        logger.error({ err }, "night:action error");
        sendError(socket, "Failed to submit night action");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to submit night action" });
      }
    }
  );

  socket.on(
    CLIENT_EVENTS.DAY_VOTE_START,
    (callback?: (res: unknown) => void) => {
      try {
        const sessionId = socket.data.sessionId as string;
        const found = getPlayerBySession(sessionId);
        if (!found) {
          const msg = "Not in a room";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const { room, player } = found;

        if (room.paused) {
          const msg = "Game is paused";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (player.id !== room.hostId) {
          const msg = "Only the host can start voting";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (room.phase.type !== "day") {
          const msg = "Not day phase";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const round = room.phase.round;
        const eligibleTargets = getAlivePlayers(room).map((p) => p.id);
        const voteRound = buildDayVoteRound(room, 1, eligibleTargets);

        room.phase = { type: "day-voting", round, voteRound };

        logger.info({ code: room.code, round }, "Day voting started");

        broadcastRoomState(io, room);
        io.to(room.code).emit(SERVER_EVENTS.DAY_VOTE_OPENED, {});
        if (callback) callback({ ok: true });

        if (voteRound.eligibleVoters.length === 0) {
          logger.info({ code: room.code, round }, "No eligible voters — auto-resolving day vote");
          resolveDayVoteRound(io, room);
        }
      } catch (err) {
        logger.error({ err }, "day:vote:start error");
        sendError(socket, "Failed to start voting");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to start voting" });
      }
    }
  );

  socket.on(
    CLIENT_EVENTS.DAY_VOTE,
    (data: { vote: string }, callback?: (res: unknown) => void) => {
      try {
        const sessionId = socket.data.sessionId as string;
        const found = getPlayerBySession(sessionId);
        if (!found) {
          const msg = "Not in a room";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const { room, player } = found;

        if (room.paused) {
          const msg = "Game is paused";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (room.phase.type !== "day-voting") {
          const msg = "Not in day voting phase";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const voteRound = room.phase.voteRound;

        if (!voteRound.eligibleVoters.includes(player.id)) {
          const msg = "You cannot vote (silenced or dead)";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        if (
          data.vote !== "abstain" &&
          !voteRound.eligibleTargets.includes(data.vote)
        ) {
          const msg = "Invalid vote target";
          sendError(socket, msg);
          if (callback) callback({ ok: false, error: msg });
          return;
        }

        const alreadySubmitted = voteRound.submitted.has(player.id);
        voteRound.votes[player.id] = data.vote;
        voteRound.submitted.add(player.id);

        const submitted = voteRound.submitted.size;
        const total = voteRound.eligibleVoters.length;

        if (!alreadySubmitted) {
          io.to(room.code).emit(SERVER_EVENTS.DAY_VOTE_PROGRESS, {
            submitted,
            total,
          });
        }

        broadcastRoomState(io, room);

        if (callback) callback({ ok: true });

        if (submitted >= total) {
          resolveDayVoteRound(io, room);
        }
      } catch (err) {
        logger.error({ err }, "day:vote error");
        sendError(socket, "Failed to submit vote");
        if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to submit vote" });
      }
    }
  );

  socket.on(CLIENT_EVENTS.HOST_PAUSE, (callback?: (res: unknown) => void) => {
    try {
      const sessionId = socket.data.sessionId as string;
      const found = getPlayerBySession(sessionId);
      if (!found) {
        if (callback) callback({ ok: false, error: "Not in a room" });
        return;
      }

      const { room, player } = found;
      if (player.id !== room.hostId) {
        if (callback) callback({ ok: false, error: "Not host" });
        return;
      }
      if (room.paused) {
        if (callback) callback({ ok: false, error: "Already paused" });
        return;
      }

      room.paused = true;
      room.pausedPhase = room.phase;

      io.to(room.code).emit(SERVER_EVENTS.GAME_PAUSED, {});
      broadcastRoomState(io, room);
      logger.info({ code: room.code }, "Game paused by host");
      if (callback) callback({ ok: true });
    } catch (err) {
      logger.error({ err }, "host:pause error");
    }
  });

  socket.on(CLIENT_EVENTS.HOST_RESUME, (callback?: (res: unknown) => void) => {
    try {
      const sessionId = socket.data.sessionId as string;
      const found = getPlayerBySession(sessionId);
      if (!found) {
        if (callback) callback({ ok: false, error: "Not in a room" });
        return;
      }

      const { room, player } = found;
      if (player.id !== room.hostId) {
        if (callback) callback({ ok: false, error: "Not host" });
        return;
      }
      if (!room.paused) {
        if (callback) callback({ ok: false, error: "Not paused" });
        return;
      }

      const stillDisconnected = getAlivePlayers(room).filter(
        (p) => !p.isConnected
      );
      if (stillDisconnected.length > 0) {
        const names = stillDisconnected.map((p) => p.name).join(", ");
        const msg = `Cannot resume: ${names} ${stillDisconnected.length === 1 ? "is" : "are"} still disconnected`;
        sendError(socket, msg);
        if (callback) callback({ ok: false, error: msg });
        return;
      }

      room.paused = false;
      room.pausedPhase = null;

      io.to(room.code).emit(SERVER_EVENTS.GAME_RESUMED, {});

      const pending = room.pendingTransition;
      if (pending) {
        room.pendingTransition = null;
        if (pending.type === "to-night") {
          startNightPhase(io, room, pending.round);
        } else if (pending.type === "to-end") {
          endGame(io, room, pending.winner);
        }
      } else {
        broadcastRoomState(io, room);
      }

      logger.info({ code: room.code }, "Game resumed by host");
      if (callback) callback({ ok: true });
    } catch (err) {
      logger.error({ err }, "host:resume error");
    }
  });

  socket.on(CLIENT_EVENTS.HOST_END, (callback?: (res: unknown) => void) => {
    try {
      const sessionId = socket.data.sessionId as string;
      const found = getPlayerBySession(sessionId);
      if (!found) {
        if (callback) callback({ ok: false, error: "Not in a room" });
        return;
      }

      const { room, player } = found;
      if (player.id !== room.hostId) {
        if (callback) callback({ ok: false, error: "Not host" });
        return;
      }

      endGameAndReturnToLobby(io, room);
      logger.info({ code: room.code }, "Host ended game");
      if (callback) callback({ ok: true });
    } catch (err) {
      logger.error({ err }, "host:end error");
    }
  });

  socket.on(CLIENT_EVENTS.HOST_NEXT_ROUND, (callback?: (res: unknown) => void) => {
    try {
      const sessionId = socket.data.sessionId as string;
      const found = getPlayerBySession(sessionId);
      if (!found) {
        if (callback) callback({ ok: false, error: "Not in a room" });
        return;
      }

      const { room, player } = found;

      if (player.id !== room.hostId) {
        if (callback) callback({ ok: false, error: "Not host" });
        return;
      }

      if (room.paused) {
        if (callback) callback({ ok: false, error: "Game is paused" });
        return;
      }

      if (room.phase.type === "night") {
        const round = room.phase.round;
        resolveNight(io, room);
        logger.info({ code: room.code, round }, "Host advanced from night phase");
        if (callback) callback({ ok: true });
        return;
      }

      if (room.phase.type === "elimination") {
        const round = room.phase.round;
        const pending = room.pendingTransition;
        room.pendingTransition = null;

        if (pending?.type === "to-end") {
          endGame(io, room, pending.winner);
        } else {
          startNightPhase(io, room, round + 1);
        }

        logger.info({ code: room.code, round }, "Host advanced from elimination phase");
        if (callback) callback({ ok: true });
        return;
      }

      const msg = "Cannot advance: game is not in night or elimination phase";
      sendError(socket, msg);
      if (callback) callback({ ok: false, error: msg });
    } catch (err) {
      logger.error({ err }, "host:next-round error");
      if (callback) (callback as (r: unknown) => void)({ ok: false, error: "Failed to advance round" });
    }
  });

  socket.on("disconnect", () => {
    try {
      const sessionId = socket.data.sessionId as string;
      if (!sessionId) return;

      if (socket.data.isSpectator) {
        const found = getSpectatorBySession(sessionId);
        if (!found) return;
        const { room, spectator } = found;
        spectator.isConnected = false;
        spectator.socketId = null;
        logger.info({ code: room.code, name: spectator.name }, "Spectator disconnected");
        room.spectators.delete(spectator.id);
        broadcastRoomState(io, room);
        return;
      }

      const found = getPlayerBySession(sessionId);
      if (!found) return;

      const { room, player } = found;
      player.isConnected = false;
      player.socketId = null;

      logger.info(
        { code: room.code, name: player.name },
        "Player disconnected"
      );

      broadcastRoomState(io, room);
    } catch (err) {
      logger.error({ err }, "disconnect error");
    }
  });
}

function startNightPhase(io: Server, room: Room, round: number): void {
  clearSilences(room);
  const actions = buildNightActions(round);
  room.phase = { type: "night", round, actions };

  logger.info({ code: room.code, round }, "Night phase started");

  broadcastRoomState(io, room);
  io.to(room.code).emit(SERVER_EVENTS.NIGHT_START, { round });
}

function resolveNight(io: Server, room: Room): void {
  if (room.phase.type !== "night") return;

  const { round, actions } = room.phase;

  const nightResult = resolveNightActions(room, actions);
  const badmouthedPlayerId = nightResult.badmouthedPlayerId;

  // Send private investigation results.
  // NOTE: we do NOT gate on p.isAlive here so that actions submitted before
  // elimination are still delivered even if the actor died during this same night.
  for (const p of room.players.values()) {
    if (!p.socketId || !p.isConnected) continue;

    if (p.roleId === "detective" && actions.detectiveTarget && actions.detectiveTarget !== "abstain") {
      const verdict = getDetectiveResult(room, actions.detectiveTarget, badmouthedPlayerId);
      const targetPlayer = room.players.get(actions.detectiveTarget);
      io.to(p.socketId).emit("detective:result", {
        targetId: actions.detectiveTarget,
        targetName: targetPlayer?.name ?? "Unknown",
        verdict,
      });
    }

    if (p.roleId === "judge" && actions.judgeTarget && actions.judgeTarget !== "abstain") {
      const verdict = getDetectiveResult(room, actions.judgeTarget, badmouthedPlayerId);
      const targetPlayer = room.players.get(actions.judgeTarget);
      io.to(p.socketId).emit("judge:result", {
        targetId: actions.judgeTarget,
        targetName: targetPlayer?.name ?? "Unknown",
        verdict,
      });
    }

    if (p.roleId === "lawyer" && actions.lawyerTarget && actions.lawyerTarget !== "abstain") {
      const roleName = getLawyerResult(room, actions.lawyerTarget, badmouthedPlayerId);
      const targetPlayer = room.players.get(actions.lawyerTarget);
      io.to(p.socketId).emit("lawyer:result", {
        targetId: actions.lawyerTarget,
        targetName: targetPlayer?.name ?? "Unknown",
        roleName,
      });
    }

    if (p.roleId === "journalist" && actions.journalistTarget1 && actions.journalistTarget1 !== "abstain" && actions.journalistTarget2 && actions.journalistTarget2 !== "abstain") {
      const sameTeam = getJournalistResult(room, actions.journalistTarget1, actions.journalistTarget2);
      const t1 = room.players.get(actions.journalistTarget1);
      const t2 = room.players.get(actions.journalistTarget2);
      io.to(p.socketId).emit("journalist:result", {
        target1Id: actions.journalistTarget1,
        target1Name: t1?.name ?? "Unknown",
        target2Id: actions.journalistTarget2,
        target2Name: t2?.name ?? "Unknown",
        sameTeam,
      });
    }

    if (p.roleId === "priest" && actions.priestMode === "investigate" && actions.priestTarget && actions.priestTarget !== "abstain") {
      const verdict = getDetectiveResult(room, actions.priestTarget, badmouthedPlayerId);
      const targetPlayer = room.players.get(actions.priestTarget);
      io.to(p.socketId).emit("priest:investigate:result", {
        targetId: actions.priestTarget,
        targetName: targetPlayer?.name ?? "Unknown",
        verdict,
      });
    }
  }

  // Priest-target notification: sent regardless of whether Priest survived the night.
  // This ensures the investigated player is always informed the following day.
  if (actions.priestMode === "investigate" && actions.priestTarget && actions.priestTarget !== "abstain") {
    const investigatedPlayer = room.players.get(actions.priestTarget);
    if (investigatedPlayer?.socketId && investigatedPlayer.isConnected) {
      io.to(investigatedPlayer.socketId).emit("night:priest:investigated:you", {});
    }
  }

  // Send day notifications for blocked/seduced/hypnotized players (delivered when day starts)
  for (const p of room.players.values()) {
    if (!p.socketId || !p.isConnected) continue;
    if (p.isBlocked) {
      io.to(p.socketId).emit("night:you:were:blocked", {});
    }
    if (p.isSeduced) {
      io.to(p.socketId).emit("night:you:were:seduced", {});
    }
    if (p.hypnotizedBy) {
      io.to(p.socketId).emit("night:you:were:hypnotized", {});
    }
  }

  if (nightResult.eliminated) {
    transferHostIfNeeded(room, nightResult.eliminated.playerId);
  }
  for (const extra of nightResult.additionalEliminated) {
    transferHostIfNeeded(room, extra.playerId);
  }

  room.history.push({
    round,
    nightResult,
    dayVoteRounds: [],
    dayElimination: null,
  });

  const winner = checkWinCondition(room);
  if (winner) {
    endGame(io, room, winner);
    return;
  }

  room.phase = { type: "day", round, nightResult };

  logger.info({ code: room.code, round }, "Day phase started");

  broadcastRoomState(io, room);
  io.to(room.code).emit(SERVER_EVENTS.DAY_START, { round, nightResult });
}

function resolveDayVoteRound(io: Server, room: Room): void {
  if (room.phase.type !== "day-voting") return;

  const { round, voteRound } = room.phase;
  const resolution = resolveDayVote(room, voteRound);

  if (resolution.result === "consensus") {
    let eliminationEvent = null;

    if (resolution.eliminated) {
      const eliminatedPlayer = room.players.get(resolution.eliminated);
      eliminationEvent = {
        type: "day-vote" as const,
        playerId: resolution.eliminated,
        playerName: eliminatedPlayer?.name ?? "Unknown",
        round,
      };
      transferHostIfNeeded(room, resolution.eliminated);
    }

    const histEntry = room.history.find((h) => h.round === round);
    if (histEntry) {
      histEntry.dayElimination = eliminationEvent;
      histEntry.dayVoteRounds.push(voteRound);
    }

    room.phase = { type: "elimination", round, event: eliminationEvent };

    broadcastRoomState(io, room);
    io.to(room.code).emit(SERVER_EVENTS.DAY_VOTE_RESULT, {
      eliminated: eliminationEvent,
      votes: voteRound.votes,
    });

    const winner = checkWinCondition(room);
    if (winner) {
      room.pendingTransition = { type: "to-end", winner };
      setTimeout(() => {
        const currentRoom = getRoom(room.code);
        if (!currentRoom) return;
        const pending = currentRoom.pendingTransition;
        if (!pending || pending.type !== "to-end") return;
        if (currentRoom.paused) return;
        currentRoom.pendingTransition = null;
        endGame(io, currentRoom, winner);
      }, 3000);
      return;
    }

    room.pendingTransition = { type: "to-night", round: round + 1 };
    setTimeout(() => {
      const currentRoom = getRoom(room.code);
      if (!currentRoom) return;
      const pending = currentRoom.pendingTransition;
      if (!pending || pending.type !== "to-night" || pending.round !== round + 1) return;
      if (currentRoom.paused) return;
      currentRoom.pendingTransition = null;
      startNightPhase(io, currentRoom, round + 1);
    }, 3000);
  } else {
    const histEntry = room.history.find((h) => h.round === round);
    if (histEntry) {
      histEntry.dayVoteRounds.push(voteRound);
    }

    const nextRoundNumber = voteRound.roundNumber + 1;
    const newVoteRound = buildDayVoteRound(
      room,
      nextRoundNumber,
      resolution.tied
    );

    room.phase = { type: "day-voting", round, voteRound: newVoteRound };

    broadcastRoomState(io, room);
    io.to(room.code).emit(SERVER_EVENTS.DAY_REVOTE, {
      roundNumber: nextRoundNumber,
      label: newVoteRound.label,
      tied: resolution.tied,
    });

    if (newVoteRound.eligibleVoters.length === 0) {
      logger.info({ code: room.code, round }, "No eligible voters in re-vote — auto-resolving");
      resolveDayVoteRound(io, room);
    }
  }
}

function endGame(io: Server, room: Room, winner: "civilian" | "mafia"): void {
  const roles: Record<string, RoleId> = {};
  for (const [id, player] of room.players.entries()) {
    if (player.roleId) roles[id] = player.roleId;
  }

  room.phase = { type: "end", winner, roles };

  logger.info({ code: room.code, winner }, "Game ended");

  broadcastRoomState(io, room);
  io.to(room.code).emit(SERVER_EVENTS.GAME_END, { winner, roles });
}

function endGameAndReturnToLobby(io: Server, room: Room): void {
  for (const player of room.players.values()) {
    player.roleId = null;
    player.isAlive = true;
    player.isSilenced = false;
    player.isBlocked = false;
    player.isSeduced = false;
    player.hypnotizedBy = null;
  }

  room.phase = { type: "lobby" };
  room.history = [];
  room.paused = false;
  room.pausedPhase = null;
  room.pendingTransition = null;

  broadcastRoomState(io, room);
}
