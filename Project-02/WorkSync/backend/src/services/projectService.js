import mongoose from "mongoose";

import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import User from "../models/User.js";

import ApiError from "../utils/ApiError.js";
import generateSlug from "../utils/generateSlug.js";

const getWorkspaceMembership = async (workspaceId, userId) => {
  const workspace = await Workspace.findOne({
    _id: workspaceId,
    status: "active",
  });

  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  const membership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: userId,
    status: "active",
  });

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

  return { workspace, membership };
};

const getProjectAccess = async (workspaceId, projectId, userId) => {
  const { workspace, membership: workspaceMembership } =
    await getWorkspaceMembership(workspaceId, userId);

  const project = await Project.findOne({
    _id: projectId,
    workspace: workspaceId,
  });

  if (!project) {
    throw new ApiError(404, "Project not found.");
  }

  const projectMembership = await ProjectMember.findOne({
    project: projectId,
    user: userId,
    status: "active",
  });

  const hasWorkspaceAdminAccess = ["owner", "admin"].includes(
    workspaceMembership.role,
  );

  if (!projectMembership && !hasWorkspaceAdminAccess) {
    throw new ApiError(403, "You do not have access to this project.");
  }

  return {
    workspace,
    project,
    workspaceMembership,
    projectMembership,
    hasWorkspaceAdminAccess,
  };
};

const canManageProject = (access) => {
  return (
    access.hasWorkspaceAdminAccess ||
    access.projectMembership?.role === "manager"
  );
};

const generateUniqueProjectSlug = async (
  workspaceId,
  projectName,
  excludeProjectId = null,
) => {
  const baseSlug = generateSlug(projectName);

  if (!baseSlug) {
    throw new ApiError(
      400,
      "Project name must contain valid letters or numbers.",
    );
  }

  let slug = baseSlug;
  let counter = 1;

  while (
    await Project.exists({
      workspace: workspaceId,
      slug,
      ...(excludeProjectId ? { _id: { $ne: excludeProjectId } } : {}),
    })
  ) {
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }

  return slug;
};

// Create a project and assign its creator as project manager.
const createProject = async (workspaceId, userId, projectData) => {
  await getWorkspaceMembership(workspaceId, userId);

  const session = await mongoose.startSession();

  try {
    let createdProject;

    await session.withTransaction(async () => {
      const slug = await generateUniqueProjectSlug(
        workspaceId,
        projectData.name,
      );

      const [project] = await Project.create(
        [
          {
            workspace: workspaceId,
            name: projectData.name,
            slug,
            description: projectData.description || "",
            manager: userId,
            visibility: projectData.visibility || "private",
            startDate: projectData.startDate ?? null,
            dueDate: projectData.dueDate ?? null,
          },
        ],
        { session },
      );

      await ProjectMember.create(
        [
          {
            project: project._id,
            user: userId,
            role: "manager",
            status: "active",
            addedBy: userId,
          },
        ],
        { session },
      );

      createdProject = project;
    });

    return createdProject;
  } finally {
    await session.endSession();
  }
};

// Get projects accessible to the current user in a workspace.
const getWorkspaceProjects = async (workspaceId, userId) => {
  const { membership: workspaceMembership } = await getWorkspaceMembership(
    workspaceId,
    userId,
  );

  const isWorkspaceAdmin = ["owner", "admin"].includes(
    workspaceMembership.role,
  );

  let projectIds = null;

  if (!isWorkspaceAdmin) {
    const memberships = await ProjectMember.find({
      user: userId,
      status: "active",
    }).select("project");

    projectIds = memberships.map((membership) => membership.project);
  }

  const filter = {
    workspace: workspaceId,
  };

  if (!isWorkspaceAdmin) {
    filter._id = { $in: projectIds };
  }

  return Project.find(filter)
    .populate("manager", "name email avatar")
    .sort({ createdAt: -1 });
};

// Get a single project.
const getProjectById = async (workspaceId, projectId, userId) => {
  const { project } = await getProjectAccess(workspaceId, projectId, userId);

  return Project.findById(project._id).populate("manager", "name email avatar");
};

// Update project information.
const updateProject = async (workspaceId, projectId, userId, updateData) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageProject(access)) {
    throw new ApiError(
      403,
      "You do not have permission to update this project.",
    );
  }

  if (updateData.name) {
    updateData.slug = await generateUniqueProjectSlug(
      workspaceId,
      updateData.name,
      projectId,
    );
  }

  const project = await Project.findByIdAndUpdate(
    projectId,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    },
  ).populate("manager", "name email avatar");

  return project;
};

// Archive a project.
const deleteProject = async (workspaceId, projectId, userId) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can archive projects.",
    );
  }

  access.project.status = "archived";
  await access.project.save();

  return access.project;
};

// Get project members.
const getProjectMembers = async (workspaceId, projectId, userId) => {
  await getProjectAccess(workspaceId, projectId, userId);

  return ProjectMember.find({
    project: projectId,
    status: "active",
  })
    .populate("user", "name email avatar")
    .populate("addedBy", "name email")
    .sort({ createdAt: 1 });
};

// Add a workspace member to a project.
const addProjectMember = async (
  workspaceId,
  projectId,
  userId,
  { userId: targetUserId, role = "contributor" },
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageProject(access)) {
    throw new ApiError(
      403,
      "You do not have permission to add project members.",
    );
  }

  if (role === "manager" && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can assign the manager role.",
    );
  }

  const targetUser = await User.findById(targetUserId).select("_id");

  if (!targetUser) {
    throw new ApiError(404, "User not found.");
  }

  const targetWorkspaceMembership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: targetUserId,
    status: "active",
  });

  if (!targetWorkspaceMembership) {
    throw new ApiError(
      400,
      "The selected user must be an active workspace member.",
    );
  }

  let projectMembership = await ProjectMember.findOne({
    project: projectId,
    user: targetUserId,
  });

  if (projectMembership?.status === "active") {
    throw new ApiError(409, "This user is already a project member.");
  }

  if (projectMembership) {
    projectMembership.role = role;
    projectMembership.status = "active";
    projectMembership.joinedAt = new Date();
    projectMembership.addedBy = userId;

    await projectMembership.save();
  } else {
    projectMembership = await ProjectMember.create({
      project: projectId,
      user: targetUserId,
      role,
      status: "active",
      addedBy: userId,
    });
  }

  return ProjectMember.findById(projectMembership._id)
    .populate("user", "name email avatar")
    .populate("addedBy", "name email");
};

// Update a project member's role.
const updateProjectMemberRole = async (
  workspaceId,
  projectId,
  memberId,
  userId,
  newRole,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageProject(access)) {
    throw new ApiError(
      403,
      "You do not have permission to change project member roles.",
    );
  }

  if (newRole === "manager" && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can assign the manager role.",
    );
  }

  const targetMembership = await ProjectMember.findOne({
    _id: memberId,
    project: projectId,
    status: "active",
  });

  if (!targetMembership) {
    throw new ApiError(404, "Project member not found.");
  }

  if (
    targetMembership.user.equals(access.project.manager) &&
    newRole !== "manager"
  ) {
    throw new ApiError(
      400,
      "Transfer the primary project manager before changing this member's role.",
    );
  }

  targetMembership.role = newRole;
  await targetMembership.save();

  return ProjectMember.findById(targetMembership._id)
    .populate("user", "name email avatar")
    .populate("addedBy", "name email");
};

// Remove a project member.
const removeProjectMember = async (
  workspaceId,
  projectId,
  memberId,
  userId,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageProject(access)) {
    throw new ApiError(
      403,
      "You do not have permission to remove project members.",
    );
  }

  const targetMembership = await ProjectMember.findOne({
    _id: memberId,
    project: projectId,
    status: "active",
  });

  if (!targetMembership) {
    throw new ApiError(404, "Project member not found.");
  }

  if (targetMembership.user.equals(access.project.manager)) {
    throw new ApiError(
      400,
      "Transfer the primary project manager before removing this member.",
    );
  }

  if (targetMembership.role === "manager" && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can remove a project manager.",
    );
  }

  targetMembership.status = "removed";
  await targetMembership.save();

  return targetMembership;
};

const projectService = {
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

export default projectService;
