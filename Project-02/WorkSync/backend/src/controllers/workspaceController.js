import workspaceService from "../services/workspaceService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const createWorkspace = asyncHandler(async (req, res) => {
  const { name, description } = req.validated.body;

  const workspace = await workspaceService.createWorkspace(req.user.id, {
    name,
    description,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, workspace, "Workspace created successfully."));
});

const getUserWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await workspaceService.getUserWorkspaces(req.user.id);

  return res
    .status(200)
    .json(
      new ApiResponse(200, workspaces, "Workspaces retrieved successfully."),
    );
});

const getWorkspaceById = asyncHandler(async (req, res) => {
  const { workspaceId } = req.validated.params;

  const workspace = await workspaceService.getWorkspaceById(
    workspaceId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, workspace, "Workspace retrieved successfully."));
});

const updateWorkspace = asyncHandler(async (req, res) => {
  const { workspaceId } = req.validated.params;
  const updateData = req.validated.body;

  const workspace = await workspaceService.updateWorkspace(
    workspaceId,
    req.user.id,
    updateData,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, workspace, "Workspace updated successfully."));
});

const deleteWorkspace = asyncHandler(async (req, res) => {
  const { workspaceId } = req.validated.params;

  await workspaceService.deleteWorkspace(workspaceId, req.user.id);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Workspace deleted successfully."));
});

const workspaceController = {
  createWorkspace,
  getUserWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
};

export default workspaceController;
