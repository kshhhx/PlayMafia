import type { Server } from "socket.io";
import type { Room } from "../game/types.js";
import { buildPlayerRoomState, buildSpectatorRoomState } from "./views.js";
import { SERVER_EVENTS } from "../game/events.js";

export function broadcastRoomState(io: Server, room: Room): void {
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
