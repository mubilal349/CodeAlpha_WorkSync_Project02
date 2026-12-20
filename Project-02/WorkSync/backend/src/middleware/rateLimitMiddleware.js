import { rateLimit } from "express-rate-limit";

import ApiResponse from "../utils/ApiResponse.js";

// General API rate limiter
const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    return res
      .status(429)
      .json(
        new ApiResponse(
          429,
          null,
          "Too many requests. Please try again later.",
        ),
      );
  },
});

// Login rate limiter
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    return res
      .status(429)
      .json(
        new ApiResponse(
          429,
          null,
          "Too many login attempts. Please try again after 15 minutes.",
        ),
      );
  },
});

// Registration rate limiter
const registerRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",

  handler: (req, res) => {
    return res
      .status(429)
      .json(
        new ApiResponse(
          429,
          null,
          "Too many registration attempts. Please try again later.",
        ),
      );
  },
});

// Password-reset rate limiter
const passwordResetRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    return res
      .status(429)
      .json(
        new ApiResponse(
          429,
          null,
          "Too many password reset requests. Please try again after 15 minutes.",
        ),
      );
  },
});

// Email-verification rate limiter
const emailVerificationRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    return res
      .status(429)
      .json(
        new ApiResponse(
          429,
          null,
          "Too many email verification requests. Please try again after 15 minutes.",
        ),
      );
  },
});

export {
  generalRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  passwordResetRateLimiter,
  emailVerificationRateLimiter,
};
