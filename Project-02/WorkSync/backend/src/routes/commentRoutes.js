import { Router } from "express";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createCommentSchema,
  updateCommentSchema,
  deleteCommentSchema,
  commentListSchema,
} from "../validators/commentValidator.js";

import {
  createComment,
  getTaskComments,
  updateComment,
  deleteComment,
} from "../controllers/commentController.js";

const router = Router({ mergeParams: true });

// All comment routes require authentication.
router.use(protect);

// Create a comment.
router.post("/", validateMiddleware(createCommentSchema), createComment);

// Get comments for a task.
router.get("/", validateMiddleware(commentListSchema), getTaskComments);

// Update or delete an individual comment.
router
  .route("/:commentId")
  .patch(validateMiddleware(updateCommentSchema), updateComment)
  .delete(validateMiddleware(deleteCommentSchema), deleteComment);

export default router;
