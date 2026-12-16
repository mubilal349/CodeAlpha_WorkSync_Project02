import { Router } from "express";

import invitationController from "../controllers/invitationController.js";
import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createInvitationSchema,
  acceptInvitationSchema,
  workspaceInvitationListSchema,
  invitationIdSchema,
} from "../validators/invitationValidator.js";

const router = Router();

router.use(protect);

// Accept a workspace invitation.
router.post(
  "/accept",
  validateMiddleware(acceptInvitationSchema),
  invitationController.acceptInvitation,
);

// Create a workspace invitation.
router.post(
  "/workspaces/:workspaceId",
  validateMiddleware(createInvitationSchema),
  invitationController.createInvitation,
);

// Get workspace invitations.
router.get(
  "/workspaces/:workspaceId",
  validateMiddleware(workspaceInvitationListSchema),
  invitationController.getWorkspaceInvitations,
);

// Revoke a workspace invitation.
router.delete(
  "/workspaces/:workspaceId/:invitationId",
  validateMiddleware(invitationIdSchema),
  invitationController.revokeInvitation,
);

export default router;
