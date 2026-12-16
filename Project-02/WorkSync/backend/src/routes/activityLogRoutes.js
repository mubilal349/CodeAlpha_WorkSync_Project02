import { Router } from "express";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  workspaceActivitySchema,
  projectActivitySchema,
  taskActivitySchema,
} from "../validators/activityLogValidator.js";

import {
  getWorkspaceActivity,
  getProjectActivity,
  getTaskActivity,
} from "../controllers/activityLogController.js";

const router = Router({ mergeParams: true });

// All activity routes require authentication.
router.use(protect);

// Get workspace activity.
router.get(
  "/",
  validateMiddleware(workspaceActivitySchema),
  getWorkspaceActivity,
);

// Get project activity.
router.get(
  "/projects/:projectId",
  validateMiddleware(projectActivitySchema),
  getProjectActivity,
);

// Get task activity.
router.get(
  "/projects/:projectId/tasks/:taskId",
  validateMiddleware(taskActivitySchema),
  getTaskActivity,
);

export default router;
