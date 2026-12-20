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
    // Make authenticated user details available to project presence tracking.
    socket.data.user = socket.user;

    // Track project rooms joined by this socket.
    socket.data.projectRooms = new Set();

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

// Broadcast an event to all connected members of a project room.
const emitToProjectRoom = (workspaceId, projectId, event, payload) => {
  if (!io) {
    return false;
  }

  const room = `workspace:${workspaceId}:project:${projectId}`;

  io.to(room).emit(event, payload);

  return true;
};

// Close Socket.IO connections during graceful application shutdown.
const closeSocket = async () => {
  if (!io) {
    return;
  }

  const socketServer = io;
  io = undefined;

  await new Promise((resolve) => {
    socketServer.close(() => resolve());
  });
};

export { initializeSocket, getIO, emitToUser, emitToProjectRoom, closeSocket };
