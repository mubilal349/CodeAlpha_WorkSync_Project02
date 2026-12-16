import { Router } from "express";

import projectController from "../controllers/projectController.js";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createProjectSchema,
  updateProjectSchema,
  projectIdSchema,
  addProjectMemberSchema,
  updateProjectMemberRoleSchema,
  projectMemberIdSchema,
} from "../validators/projectValidator.js";

const router = Router();

router.use(protect);

// Create a project inside a workspace.
router.post(
  "/workspaces/:workspaceId",
  validateMiddleware(createProjectSchema),
  projectController.createProject,
);

// Get all accessible projects in a workspace.
router.get(
  "/workspaces/:workspaceId",
  validateMiddleware(
    projectIdSchema
      .pick({
        params: true,
        body: true,
        query: true,
      })
      .extend({
        params: projectIdSchema.shape.params.pick({
          workspaceId: true,
        }),
      }),
  ),
  projectController.getWorkspaceProjects,
);

// Get project members.
router.get(
  "/workspaces/:workspaceId/:projectId/members",
  validateMiddleware(projectIdSchema),
  projectController.getProjectMembers,
);

// Add a project member.
router.post(
  "/workspaces/:workspaceId/:projectId/members",
  validateMiddleware(addProjectMemberSchema),
  projectController.addProjectMember,
);

// Update a project member's role.
router.patch(
  "/workspaces/:workspaceId/:projectId/members/:memberId/role",
  validateMiddleware(updateProjectMemberRoleSchema),
  projectController.updateProjectMemberRole,
);

// Remove a project member.
router.delete(
  "/workspaces/:workspaceId/:projectId/members/:memberId",
  validateMiddleware(projectMemberIdSchema),
  projectController.removeProjectMember,
);

// Get a project by ID.
router.get(
  "/workspaces/:workspaceId/:projectId",
  validateMiddleware(projectIdSchema),
  projectController.getProjectById,
);

// Update a project.
router.patch(
  "/workspaces/:workspaceId/:projectId",
  validateMiddleware(updateProjectSchema),
  projectController.updateProject,
);

// Archive a project.
router.delete(
  "/workspaces/:workspaceId/:projectId",
  validateMiddleware(projectIdSchema),
  projectController.deleteProject,
);

export default router;
