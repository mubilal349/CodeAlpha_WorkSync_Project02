import projectService from "../services/projectService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Create a project.
const createProject = asyncHandler(async (req, res) => {
  const { workspaceId } = req.validated.params;

  const project = await projectService.createProject(
    workspaceId,
    req.user.id,
    req.validated.body,
  );

  return res
    .status(201)
    .json(new ApiResponse(201, project, "Project created successfully."));
});

// Get all accessible projects in a workspace.
const getWorkspaceProjects = asyncHandler(async (req, res) => {
  const { workspaceId } = req.validated.params;

  const projects = await projectService.getWorkspaceProjects(
    workspaceId,
    req.user.id,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        projects,
        "Workspace projects retrieved successfully.",
      ),
    );
});

// Get a project by ID.
const getProjectById = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.validated.params;

  const project = await projectService.getProjectById(
    workspaceId,
    projectId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project retrieved successfully."));
});

// Update project information.
const updateProject = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.validated.params;

  const project = await projectService.updateProject(
    workspaceId,
    projectId,
    req.user.id,
    req.validated.body,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project updated successfully."));
});

// Archive a project.
const deleteProject = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.validated.params;

  const project = await projectService.deleteProject(
    workspaceId,
    projectId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project archived successfully."));
});

// Get project members.
const getProjectMembers = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.validated.params;

  const members = await projectService.getProjectMembers(
    workspaceId,
    projectId,
    req.user.id,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, members, "Project members retrieved successfully."),
    );
});

// Add a project member.
const addProjectMember = asyncHandler(async (req, res) => {
  const { workspaceId, projectId } = req.validated.params;

  const member = await projectService.addProjectMember(
    workspaceId,
    projectId,
    req.user.id,
    req.validated.body,
  );

  return res
    .status(201)
    .json(new ApiResponse(201, member, "Project member added successfully."));
});

// Update a project member's role.
const updateProjectMemberRole = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, memberId } = req.validated.params;

  const { role } = req.validated.body;

  const member = await projectService.updateProjectMemberRole(
    workspaceId,
    projectId,
    memberId,
    req.user.id,
    role,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, member, "Project member role updated successfully."),
    );
});

// Remove a project member.
const removeProjectMember = asyncHandler(async (req, res) => {
  const { workspaceId, projectId, memberId } = req.validated.params;

  const member = await projectService.removeProjectMember(
    workspaceId,
    projectId,
    memberId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, member, "Project member removed successfully."));
});

const projectController = {
  createProject,
  getWorkspaceProjects,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
};

export default projectController;
