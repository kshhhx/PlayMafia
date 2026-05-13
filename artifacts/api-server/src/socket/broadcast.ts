import type { Server } from "socket.io";
import type { Room } from "../game/types.js";
import { buildPlayerRoomState, buildSpectatorRoomState } from "./views.js";
import { SERVER_EVENTS } from "../game/events.js";
import { getAlivePlayers } from "../game/engine.js";
import { logger } from "../lib/logger.js";

export function ensureValidHost(room: Room): void {
  if (room.phase.type === "lobby" || room.phase.type === "end") return;
  const currentHost = room.players.get(room.hostId);
  if (currentHost && currentHost.isAlive) return;
  const candidates = getAlivePlayers(room);
  if (candidates.length === 0) return;
  room.hostId = candidates[Math.floor(Math.random() * candidates.length)].id;
  logger.info({ code: room.code, newHostId: room.hostId }, "Host auto-reassigned (dead/missing)");
}

export function broadcastRoomState(io: Server, room: Room): void {
  ensureValidHost(room);
  for (const player of room.players.values()) {
    if (!player.socketId || !player.isConnected) continue;
    const state = buildPlayerRoomState(room, player);
    io.to(player.socketId).emit(SERVER_EVENTS.ROOM_STATE, state);
  }
  const spectatorState = buildSpectatorRoomState(room);
  for (const spectator of room.spectators.values()) {
    if (!spectator.socketId || !spectator.isConnected) continue;
    io.to(spectator.socketId).emit(SERVER_EVENTS.ROOM_STATE, spectatorState);
  }
}

export function broadcastPlayerList(io: Server, room: Room): void {
  const players = Array.from(room.players.values()).map((p) => ({
    id: p.id,
    name: p.name,
    isAlive: p.isAlive,
    isSilenced: p.isSilenced,
    isConnected: p.isConnected,
    isHost: p.id === room.hostId,
  }));

  io.to(room.code).emit(SERVER_EVENTS.PLAYER_LIST, { players });
}
