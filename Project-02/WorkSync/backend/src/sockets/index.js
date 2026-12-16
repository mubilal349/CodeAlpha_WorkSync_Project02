import { Server } from "socket.io";

import { env } from "../config/env.js";
import socketAuth from "./socketAuth.js";
import socketHandler from "./socketHandlers.js";

let io;

const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    // Each authenticated user joins their private notification room.
    socket.join(`user:${socket.user.id}`);

    socketHandler(io, socket);
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized.");
  }

  return io;
};

const emitToUser = (userId, event, payload) => {
  if (!io) {
    return false;
  }

  io.to(`user:${userId}`).emit(event, payload);
  return true;
};

export { initializeSocket, getIO, emitToUser };
