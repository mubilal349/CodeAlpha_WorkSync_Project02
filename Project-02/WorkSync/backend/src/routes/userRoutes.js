import { Router } from "express";

import userController from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import uploadAvatar from "../middleware/uploadMiddleware.js";

import { updateProfileSchema } from "../validators/userValidator.js";

const router = Router();

// All profile routes require authentication.
router.use(protect);

// Retrieve current user's profile.
router.get("/me", userController.getProfile);

// Update name and bio.
router.put(
  "/me",
  validateMiddleware(updateProfileSchema),
  userController.updateProfile,
);

// Upload or replace profile avatar.
router.post("/me/avatar", uploadAvatar, userController.uploadAvatar);

// Remove profile avatar.
router.delete("/me/avatar", userController.removeAvatar);

export default router;
