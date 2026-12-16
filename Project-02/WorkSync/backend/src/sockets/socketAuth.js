import jwt from "jsonwebtoken";

import User from "../models/User.js";
import { env } from "../config/env.js";

const socketAuth = async (socket, next) => {
  try {
    const authToken = socket.handshake.auth?.token;

    const authorizationHeader = socket.handshake.headers?.authorization;

    const headerToken = authorizationHeader?.startsWith("Bearer ")
      ? authorizationHeader.split(" ")[1]
      : null;

    const token = authToken || headerToken;

    if (!token) {
      return next(new Error("Authentication required."));
    }

    let decoded;

    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      return next(new Error("Invalid or expired authentication token."));
    }

    if (!decoded.id) {
      return next(new Error("Invalid authentication token."));
    }

    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new Error("Authenticated user not found."));
    }

    if (user.status !== "active") {
      return next(new Error("Your account is currently unavailable."));
    }

    socket.user = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      avatar: user.avatar,
    };

    next();
  } catch (error) {
    next(new Error("Socket authentication failed."));
  }
};

export default socketAuth;
