import taskService from "../services/taskService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Create a task.
export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.validated.body,
  );

  res
    .status(201)
    .json(new ApiResponse(201, task, "Task created successfully."));
});

// Get all project tasks.
export const getProjectTasks = asyncHandler(async (req, res) => {
  const result = await taskService.getProjectTasks(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.validated.query,
  );

  res
    .status(200)
    .json(new ApiResponse(200, result, "Tasks retrieved successfully."));
});

// Get a single task.
export const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
  );

  res
    .status(200)
    .json(new ApiResponse(200, task, "Task retrieved successfully."));
});

// Update task details.
export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
    req.validated.body,
  );

  res
    .status(200)
    .json(new ApiResponse(200, task, "Task updated successfully."));
});

// Move a task to another board column.
export const moveTask = asyncHandler(async (req, res) => {
  const task = await taskService.moveTask(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
    req.validated.body,
  );

  res.status(200).json(new ApiResponse(200, task, "Task moved successfully."));
});

// Assign task members.
export const assignTask = asyncHandler(async (req, res) => {
  const task = await taskService.assignTask(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
    req.validated.body.assignees,
  );

  res
    .status(200)
    .json(new ApiResponse(200, task, "Task assignments updated successfully."));
});

// Reorder tasks in a column.
export const reorderTasks = asyncHandler(async (req, res) => {
  const { columnId, tasks } = req.validated.body;

  const result = await taskService.reorderTasks(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    columnId,
    tasks,
  );

  res
    .status(200)
    .json(new ApiResponse(200, result, "Tasks reordered successfully."));
});

// Archive a task.
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await taskService.deleteTask(
    req.params.workspaceId,
    req.params.projectId,
    req.params.taskId,
    req.user.id,
  );

  res
    .status(200)
    .json(new ApiResponse(200, task, "Task archived successfully."));
});
