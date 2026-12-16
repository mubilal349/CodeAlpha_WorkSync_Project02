import { Router } from "express";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createTaskSchema,
  updateTaskSchema,
  moveTaskSchema,
  assignTaskSchema,
  reorderTasksSchema,
  taskIdSchema,
  taskListSchema,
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

const router = Router({ mergeParams: true });

// All task routes require authentication.
router.use(protect);

// Create a task.
router.post("/", validateMiddleware(createTaskSchema), createTask);

// Get all tasks in a project with optional filters.
router.get("/", validateMiddleware(taskListSchema), getProjectTasks);

// Reorder tasks within a column.
router.patch("/reorder", validateMiddleware(reorderTasksSchema), reorderTasks);

// Get, update, or archive an individual task.
router
  .route("/:taskId")
  .get(validateMiddleware(taskIdSchema), getTask)
  .patch(validateMiddleware(updateTaskSchema), updateTask)
  .delete(validateMiddleware(taskIdSchema), deleteTask);

// Move a task to another board column.
router.patch("/:taskId/move", validateMiddleware(moveTaskSchema), moveTask);

// Replace task assignees.
router.patch(
  "/:taskId/assign",
  validateMiddleware(assignTaskSchema),
  assignTask,
);

export default router;
