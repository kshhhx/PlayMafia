import type { Room, Player, Spectator } from "./types.js";

const rooms = new Map<string, Room>();
const sessionToRoom = new Map<string, string>();

export function getRoom(code: string): Room | undefined {
  return rooms.get(code);
}

export function setRoom(room: Room): void {
  rooms.set(room.code, room);
}

export function deleteRoom(code: string): void {
  const room = rooms.get(code);
  if (room) {
    for (const player of room.players.values()) {
      sessionToRoom.delete(player.sessionId);
    }
    rooms.delete(code);
  }
}

export function getRoomBySession(sessionId: string): Room | undefined {
  const code = sessionToRoom.get(sessionId);
  if (!code) return undefined;
  return rooms.get(code);
}

export function registerSession(sessionId: string, roomCode: string): void {
  sessionToRoom.set(sessionId, roomCode);
}

export function unregisterSession(sessionId: string): void {
  sessionToRoom.delete(sessionId);
}

export function getPlayerBySession(
  sessionId: string
): { room: Room; player: Player } | undefined {
  const room = getRoomBySession(sessionId);
  if (!room) return undefined;
  for (const player of room.players.values()) {
    if (player.sessionId === sessionId) {
      return { room, player };
    }
  }
  return undefined;
}

export function getSpectatorBySession(
  sessionId: string
): { room: Room; spectator: Spectator } | undefined {
  const room = getRoomBySession(sessionId);
  if (!room) return undefined;
  for (const spectator of room.spectators.values()) {
    if (spectator.sessionId === sessionId) {
      return { room, spectator };
    }
  }
  return undefined;
}

export function getAllRooms(): Room[] {
  return Array.from(rooms.values());
}
