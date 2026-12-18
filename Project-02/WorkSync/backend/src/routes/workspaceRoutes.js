import { Router } from "express";

import workspaceController from "../controllers/workspaceController.js";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceIdSchema,
  updateWorkspaceMemberRoleSchema,
  workspaceMemberIdSchema,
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

router.get(
  "/members/summary",
  workspaceController.getUniqueWorkspaceMemberCount,
);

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

// Get all active members of a workspace.
router.get(
  "/:workspaceId/members",
  validateMiddleware(workspaceIdSchema),
  workspaceController.getWorkspaceMembers,
);

// Update a workspace member's role.
router.patch(
  "/:workspaceId/members/:memberId",
  validateMiddleware(updateWorkspaceMemberRoleSchema),
  workspaceController.updateWorkspaceMemberRole,
);

// Remove a member from a workspace.
router.delete(
  "/:workspaceId/members/:memberId",
  validateMiddleware(workspaceMemberIdSchema),
  workspaceController.removeWorkspaceMember,
);

export default router;
