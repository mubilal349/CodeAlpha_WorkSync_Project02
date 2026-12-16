import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { env } from "../config/env.js";

const protect = asyncHandler(async (req, res, next) => {
  // Read JWT from the Authorization header.
  const authorizationHeader = req.headers.authorization;

  if (!authorizationHeader?.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Please log in.");
  }

  const token = authorizationHeader.slice(7).trim();

  if (!token) {
    throw new ApiError(401, "Authentication required. Please log in.");
  }

  // Verify JWT signature and expiration.
  let decoded;

  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired authentication token.");
  }

  // Validate JWT payload before querying MongoDB.
  if (
    !decoded ||
    typeof decoded !== "object" ||
    Array.isArray(decoded) ||
    typeof decoded.id !== "string" ||
    !mongoose.isValidObjectId(decoded.id)
  ) {
    throw new ApiError(401, "Invalid authentication token.");
  }

  // Retrieve authenticated user.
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

  // Attach authenticated user to request.
  req.user = {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    avatar: user.avatar,
  };

  next();
});

export { protect };
