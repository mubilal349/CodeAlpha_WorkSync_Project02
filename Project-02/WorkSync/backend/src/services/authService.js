import jwt from "jsonwebtoken";

import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";

import emailService from "./emailService.js";

import generateToken from "../utils/generateToken.js";
import hashToken from "../utils/hashToken.js";

// Generate JWT access token
const createAccessToken = (userId) => {
  return jwt.sign({ id: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
};

// Escape user-provided text before inserting it into HTML
const escapeHtml = (value = "") => {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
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

// Request a password-reset email
const forgotPassword = async ({ email }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
  });

  // Do not reveal whether an account exists.
  if (!user) {
    return {
      message:
        "If an account exists with that email, a password reset link will be sent.",
    };
  }

  const resetToken = generateToken();
  const hashedToken = hashToken(resetToken);

  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);

  await user.save();

  const resetUrl = `${env.CLIENT_URL.replace(/\/+$/, "")}/reset-password?token=${encodeURIComponent(resetToken)}`;

  const safeName = escapeHtml(user.name);

  await emailService.sendEmail({
    to: user.email,
    subject: "Reset your WorkSync password",
    text: [
      `Hello ${user.name},`,
      "",
      "We received a request to reset your WorkSync password.",
      `Use this link to reset your password: ${resetUrl}`,
      "",
      "This link expires in 15 minutes and can only be used once.",
      "If you did not request this change, you can ignore this email.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1f2937;">
        <h2>Reset your WorkSync password</h2>
        <p>Hello ${safeName},</p>
        <p>We received a request to reset your WorkSync password.</p>
        <p>
          <a
            href="${resetUrl}"
            style="display: inline-block; padding: 12px 20px; background: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px;"
          >
            Reset Password
          </a>
        </p>
        <p>This link expires in 15 minutes and can only be used once.</p>
        <p>If you did not request this change, you can safely ignore this email.</p>
      </div>
    `,
  });

  return {
    message:
      "If an account exists with that email, a password reset link will be sent.",
  };
};

// Reset a password using a valid, unused reset token
const resetPassword = async ({ token, password }) => {
  const hashedToken = hashToken(token);

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: {
      $gt: new Date(),
    },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) {
    throw new ApiError(400, "Invalid or expired password reset token.");
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;

  // The existing User pre-save hook hashes the new password.
  await user.save();

  return {
    message: "Your password has been reset successfully. You can now log in.",
  };
};

const authService = {
  registerUser,
  loginUser,
  getCurrentUser,
  forgotPassword,
  resetPassword,
};

export default authService;
