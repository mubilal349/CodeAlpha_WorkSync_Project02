import { Router } from "express";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import uploadTaskAttachment from "../middleware/attachmentUploadMiddleware.js";

import {
  createTaskSchema,
  updateTaskSchema,
  moveTaskSchema,
  assignTaskSchema,
  reorderTasksSchema,
  taskIdSchema,
  taskListSchema,
  taskAttachmentIdSchema,
} from "../validators/taskValidator.js";

import {
  createTask,
  getProjectTasks,
  getTask,
  updateTask,
  moveTask,
  assignTask,
  reorderTasks,
  deleteTask,
} from "../controllers/taskController.js";

import {
  uploadTaskAttachment as uploadTaskAttachmentController,
  getTaskAttachments,
  deleteTaskAttachment,
} from "../controllers/taskAttachmentController.js";

const router = Router({ mergeParams: true });

router.use(protect);

// Create a task.
router.post("/", validateMiddleware(createTaskSchema), createTask);

// List project tasks.
router.get("/", validateMiddleware(taskListSchema), getProjectTasks);

// Reorder tasks.
router.patch("/reorder", validateMiddleware(reorderTasksSchema), reorderTasks);

// Task attachment management.
router
  .route("/:taskId/attachments")
  .get(validateMiddleware(taskIdSchema), getTaskAttachments)
  .post(
    validateMiddleware(taskIdSchema),
    uploadTaskAttachment,
    uploadTaskAttachmentController,
  );

// Delete a specific attachment.
router.delete(
  "/:taskId/attachments/:attachmentId",
  validateMiddleware(taskAttachmentIdSchema),
  deleteTaskAttachment,
);

// Individual task operations.
router
  .route("/:taskId")
  .get(validateMiddleware(taskIdSchema), getTask)
  .patch(validateMiddleware(updateTaskSchema), updateTask)
  .delete(validateMiddleware(taskIdSchema), deleteTask);

// Move task.
router.patch("/:taskId/move", validateMiddleware(moveTaskSchema), moveTask);

// Assign task members.
router.patch(
  "/:taskId/assign",
  validateMiddleware(assignTaskSchema),
  assignTask,
);

export default router;
