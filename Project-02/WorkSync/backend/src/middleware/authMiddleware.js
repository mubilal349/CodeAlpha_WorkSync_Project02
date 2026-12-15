import jwt from "jsonwebtoken";

import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { env } from "../config/env.js";

const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Read JWT from the Authorization header
  const authorizationHeader = req.headers.authorization;

  if (authorizationHeader && authorizationHeader.startsWith("Bearer ")) {
    token = authorizationHeader.split(" ")[1];
  }

  if (!token) {
    throw new ApiError(401, "Authentication required. Please log in.");
  }

  // Verify JWT
  let decoded;

  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired authentication token.");
  }

  // Retrieve authenticated user
  const user = await User.findById(decoded.id);

  if (!user) {
    throw new ApiError(
      401,
      "The account associated with this token no longer exists.",
    );
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is currently unavailable.");
  }

  // Attach authenticated user to request
  req.user = {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    avatar: user.avatar,
  };

  next();
});

export { protect };
