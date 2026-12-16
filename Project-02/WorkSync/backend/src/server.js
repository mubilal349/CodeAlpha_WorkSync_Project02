import http from "node:http";
import mongoose from "mongoose";

import app from "./app.js";
import connectDB from "./config/database.js";
import { env } from "./config/env.js";
import { initializeSocket, closeSocket } from "./sockets/index.js";

const server = http.createServer(app);

let isShuttingDown = false;

const startServer = async () => {
  try {
    await connectDB();

    // Initialize Socket.IO after the database connection succeeds.
    initializeSocket(server);

    server.on("error", (error) => {
      console.error("WorkSync server error:", error.message);

      if (error.code === "EACCES") {
        console.error(
          `Permission denied for port ${env.PORT}. Try another port.`,
        );
      }

      if (error.code === "EADDRINUSE") {
        console.error(`Port ${env.PORT} is already in use.`);
      }

      process.exit(1);
    });

    server.listen(env.PORT, "127.0.0.1", () => {
      console.log("---------------------------------------");
      console.log("          WorkSync API Server");
      console.log("---------------------------------------");
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`Port: ${env.PORT}`);
      console.log(`URL: http://localhost:${env.PORT}`);
      console.log(`Health: http://localhost:${env.PORT}/api/v1/health`);
      console.log("Socket.IO: Enabled");
      console.log("---------------------------------------");
    });
  } catch (error) {
    console.error("Failed to start WorkSync:", error.message);
    await mongoose.connection.close().catch(() => {});
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down WorkSync...`);

  try {
    // Socket.IO closes its connections and the attached HTTP server.
    await closeSocket();

    await mongoose.connection.close();

    console.log("Socket.IO connections closed.");
    console.log("MongoDB connection closed.");

    process.exit(0);
  } catch (error) {
    console.error("Shutdown error:", error.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
