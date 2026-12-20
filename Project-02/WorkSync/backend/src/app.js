import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";

import { env } from "./config/env.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import invitationRoutes from "./routes/invitationRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import boardRoutes from "./routes/boardRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import activityLogRoutes from "./routes/activityLogRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import myTaskRoutes from "./routes/myTaskRoutes.js";
import userRoutes from "./routes/userRoutes.js";

import notFoundMiddleware from "./middleware/notFoundMiddleware.js";
import errorMiddleware from "./middleware/errorMiddleware.js";
import { generalRateLimiter } from "./middleware/rateLimitMiddleware.js";

const app = express();

// Security middleware
app.use(helmet());

// Cross-origin resource sharing
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

// Request body parsers
app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  }),
);

// Cookie parser
app.use(cookieParser());

// HTTP request logger
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the WorkSync API.",
    application: "WorkSync",
  });
});

// API health endpoint
app.get("/api/v1/health", (req, res) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;

  return res.status(isDatabaseConnected ? 200 : 503).json({
    success: isDatabaseConnected,
    message: isDatabaseConnected
      ? "WorkSync API is running successfully."
      : "WorkSync database is unavailable.",
    data: {
      application: "WorkSync",
      environment: env.NODE_ENV,
      database: isDatabaseConnected ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    },
  });
});

// API rate limiting
app.use("/api/v1", generalRateLimiter);

// API routes
app.use("/api/v1/auth", authRoutes);

// API Workspace routes
app.use("/api/v1/workspaces", workspaceRoutes);

// API Invitation routes
app.use("/api/v1/invitations", invitationRoutes);

// API Projects routes
app.use("/api/v1/projects", projectRoutes);

// API Boards routes
app.use(
  "/api/v1/workspaces/:workspaceId/projects/:projectId/board",
  boardRoutes,
);

// API Tasks routes
app.use(
  "/api/v1/workspaces/:workspaceId/projects/:projectId/tasks",
  taskRoutes,
);

// API Comments routes
app.use(
  "/api/v1/workspaces/:workspaceId/projects/:projectId/tasks/:taskId/comments",
  commentRoutes,
);

// API ActivityLog routes
app.use("/api/v1/workspaces/:workspaceId/activity", activityLogRoutes);

// API Notifications routes
app.use("/api/v1/notifications", notificationRoutes);

// API Tasks routes
app.use("/api/v1/tasks", myTaskRoutes);

// API User routes
app.use("/api/v1/users", userRoutes);

// Handle unknown routes
app.use(notFoundMiddleware);

// Centralized error handling
app.use(errorMiddleware);

export default app;
