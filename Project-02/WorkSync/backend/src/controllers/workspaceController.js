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

const getUniqueWorkspaceMemberCount = asyncHandler(async (req, res) => {
  const summary = await workspaceService.getUniqueWorkspaceMemberCount(
    req.user.id,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        summary,
        "Workspace member summary retrieved successfully.",
      ),
    );
});

const getWorkspaceById = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.getWorkspaceById(
    req.validated.params.workspaceId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, workspace, "Workspace retrieved successfully."));
});

const updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.updateWorkspace(
    req.validated.params.workspaceId,
    req.user.id,
    req.validated.body,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, workspace, "Workspace updated successfully."));
});

const deleteWorkspace = asyncHandler(async (req, res) => {
  await workspaceService.deleteWorkspace(
    req.validated.params.workspaceId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Workspace deleted successfully."));
});

// Get workspace members.
const getWorkspaceMembers = asyncHandler(async (req, res) => {
  const members = await workspaceService.getWorkspaceMembers(
    req.validated.params.workspaceId,
    req.user.id,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        members,
        "Workspace members retrieved successfully.",
      ),
    );
});

// Update a member's workspace role.
const updateWorkspaceMemberRole = asyncHandler(async (req, res) => {
  const { workspaceId, memberId } = req.validated.params;
  const { role } = req.validated.body;

  const member = await workspaceService.updateWorkspaceMemberRole(
    workspaceId,
    memberId,
    req.user.id,
    role,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        member,
        "Workspace member role updated successfully.",
      ),
    );
});

// Remove a member from a workspace.
const removeWorkspaceMember = asyncHandler(async (req, res) => {
  const { workspaceId, memberId } = req.validated.params;

  await workspaceService.removeWorkspaceMember(
    workspaceId,
    memberId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Workspace member removed successfully."));
});

const workspaceController = {
  createWorkspace,
  getUserWorkspaces,
  getUniqueWorkspaceMemberCount,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  getWorkspaceMembers,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
};

export default workspaceController;
