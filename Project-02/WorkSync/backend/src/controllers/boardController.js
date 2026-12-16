import boardService from "../services/boardService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Create a board.
export const createBoard = asyncHandler(async (req, res) => {
  const board = await boardService.createBoard(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.validated.body,
  );

  res
    .status(201)
    .json(new ApiResponse(201, board, "Board created successfully."));
});

// Get a project's board.
export const getBoard = asyncHandler(async (req, res) => {
  const board = await boardService.getBoardByProject(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
  );

  res
    .status(200)
    .json(new ApiResponse(200, board, "Board retrieved successfully."));
});

// Update board details.
export const updateBoard = asyncHandler(async (req, res) => {
  const board = await boardService.updateBoard(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.validated.body,
  );

  res
    .status(200)
    .json(new ApiResponse(200, board, "Board updated successfully."));
});

// Add a board column.
export const addColumn = asyncHandler(async (req, res) => {
  const board = await boardService.addColumn(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.validated.body,
  );

  res
    .status(201)
    .json(new ApiResponse(201, board, "Board column added successfully."));
});

// Update a board column.
export const updateColumn = asyncHandler(async (req, res) => {
  const board = await boardService.updateColumn(
    req.params.workspaceId,
    req.params.projectId,
    req.params.columnId,
    req.user.id,
    req.validated.body,
  );

  res
    .status(200)
    .json(new ApiResponse(200, board, "Board column updated successfully."));
});

// Delete a board column.
export const deleteColumn = asyncHandler(async (req, res) => {
  const board = await boardService.deleteColumn(
    req.params.workspaceId,
    req.params.projectId,
    req.params.columnId,
    req.user.id,
  );

  res
    .status(200)
    .json(new ApiResponse(200, board, "Board column deleted successfully."));
});

// Reorder board columns.
export const reorderColumns = asyncHandler(async (req, res) => {
  const board = await boardService.reorderColumns(
    req.params.workspaceId,
    req.params.projectId,
    req.user.id,
    req.validated.body.columns,
  );

  res
    .status(200)
    .json(new ApiResponse(200, board, "Board columns reordered successfully."));
});
