import jwt from "jsonwebtoken";

import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";

// Generate JWT access token
const createAccessToken = (userId) => {
  return jwt.sign({ id: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
};

// Register a new user
const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
  });

  const accessToken = createAccessToken(user._id);

  return {
    user: user.toJSON(),
    accessToken,
  };
};

// Authenticate an existing user
const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (user.status !== "active") {
    throw new ApiError(
      403,
      "Your account is currently unavailable. Please contact support.",
    );
  }

  user.lastActiveAt = new Date();
  await user.save();

  const accessToken = createAccessToken(user._id);

  return {
    user: user.toJSON(),
    accessToken,
  };
};

// Retrieve the authenticated user's profile
const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is currently unavailable.");
  }

  return user;
};

const authService = {
  registerUser,
  loginUser,
  getCurrentUser,
};

export default authService;
