import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { logger } from "../lib/logger.js";
import { registerHandlers } from "./handlers.js";

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    path: "/api/socket.io",
    transports: ["websocket", "polling"],
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "Socket connected");
    registerHandlers(io, socket);
  });

  logger.info("Socket.IO server initialized");
  return io;
}
