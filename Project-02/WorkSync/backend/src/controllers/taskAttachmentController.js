import taskAttachmentService from "../services/taskAttachmentService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const uploadTaskAttachment = asyncHandler(async (req, res) => {
  const attachment = await taskAttachmentService.uploadTaskAttachment(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
    req.file,
  );

  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        attachment,
        "Task attachment uploaded successfully.",
      ),
    );
});

export const getTaskAttachments = asyncHandler(async (req, res) => {
  const attachments = await taskAttachmentService.getTaskAttachments(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
  );

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        attachments,
        "Task attachments retrieved successfully.",
      ),
    );
});

export const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const result = await taskAttachmentService.deleteTaskAttachment(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.params.attachmentId,
    req.user.id,
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, result, "Task attachment deleted successfully."),
    );
});
