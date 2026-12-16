import activityLogService from "../services/activityLogService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Get workspace activity.
export const getWorkspaceActivity = asyncHandler(async (req, res) => {
  const result = await activityLogService.getWorkspaceActivity(
    req.params.workspaceId,
    req.user.id,
    req.validated.query,
  );

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        "Workspace activity retrieved successfully.",
      ),
    );
});

// Get project activity.
export const getProjectActivity = asyncHandler(async (req, res) => {
  const result = await activityLogService.getProjectActivity(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.validated.query,
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, result, "Project activity retrieved successfully."),
    );
});

// Get task activity.
export const getTaskActivity = asyncHandler(async (req, res) => {
  const result = await activityLogService.getTaskActivity(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
    req.validated.query,
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, result, "Task activity retrieved successfully."),
    );
});
