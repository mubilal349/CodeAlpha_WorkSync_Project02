import { Router } from "express";

import authController from "../controllers/authController.js";

import validateMiddleware from "../middleware/validateMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";

import {
  loginRateLimiter,
  registerRateLimiter,
} from "../middleware/rateLimitMiddleware.js";

import { registerSchema, loginSchema } from "../validators/authValidator.js";

const router = Router();

// Public registration route
router.post(
  "/register",
  registerRateLimiter,
  validateMiddleware(registerSchema),
  authController.register,
);

// Public login route
router.post(
  "/login",
  loginRateLimiter,
  validateMiddleware(loginSchema),
  authController.login,
);

// Protected current-user route
router.get("/me", protect, authController.getCurrentUser);

export default router;
