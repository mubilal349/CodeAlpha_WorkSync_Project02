import { Router } from "express";

import workspaceController from "../controllers/workspaceController.js";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceIdSchema,
} from "../validators/workspaceValidator.js";

const router = Router();

// All workspace routes require authentication.
router.use(protect);

// Create a workspace.
router.post(
  "/",
  validateMiddleware(createWorkspaceSchema),
  workspaceController.createWorkspace,
);

// Get all workspaces belonging to the logged-in user.
router.get("/", workspaceController.getUserWorkspaces);

// Get a specific workspace.
router.get(
  "/:workspaceId",
  validateMiddleware(workspaceIdSchema),
  workspaceController.getWorkspaceById,
);

// Update workspace information.
router.patch(
  "/:workspaceId",
  validateMiddleware(updateWorkspaceSchema),
  workspaceController.updateWorkspace,
);

// Soft-delete a workspace.
router.delete(
  "/:workspaceId",
  validateMiddleware(workspaceIdSchema),
  workspaceController.deleteWorkspace,
);

export default router;
