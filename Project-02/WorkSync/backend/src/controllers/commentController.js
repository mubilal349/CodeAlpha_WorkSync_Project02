import commentService from "../services/commentService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Create a comment.
export const createComment = asyncHandler(async (req, res) => {
  const comment = await commentService.createComment(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
    req.validated.body.content,
  );

  res
    .status(201)
    .json(new ApiResponse(201, comment, "Comment created successfully."));
});

// Get all comments for a task.
export const getTaskComments = asyncHandler(async (req, res) => {
  const result = await commentService.getTaskComments(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
    req.validated.query,
  );

  res
    .status(200)
    .json(new ApiResponse(200, result, "Comments retrieved successfully."));
});

// Update a comment.
export const updateComment = asyncHandler(async (req, res) => {
  const comment = await commentService.updateComment(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.params.commentId,
    req.user.id,
    req.validated.body.content,
  );

  res
    .status(200)
    .json(new ApiResponse(200, comment, "Comment updated successfully."));
});

// Delete a comment.
export const deleteComment = asyncHandler(async (req, res) => {
  const result = await commentService.deleteComment(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.params.commentId,
    req.user.id,
  );

  res
    .status(200)
    .json(new ApiResponse(200, result, "Comment deleted successfully."));
});
