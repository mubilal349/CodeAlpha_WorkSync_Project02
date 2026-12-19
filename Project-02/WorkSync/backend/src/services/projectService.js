import mongoose from "mongoose";

import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import User from "../models/User.js";
import { createNotification } from "./notificationService.js";
import { NOTIFICATION_TYPES } from "../constants/notifications.js";

import ApiError from "../utils/ApiError.js";
import generateSlug from "../utils/generateSlug.js";
import { createActivityLog } from "./activityLogService.js";

// Record activity without interrupting the main project operation.
const recordProjectActivity = async (activityData) => {
  try {
    await createActivityLog(activityData);
  } catch (error) {
    console.error("Failed to record project activity.");
  }
};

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

  // Find the user's project membership, regardless of its status.
  const existingMembership = await ProjectMember.findOne({
    project: projectId,
    user: userId,
  });

  // Explicitly removed members must not regain access
  // through workspace-level project visibility.
  if (existingMembership?.status === "removed") {
    throw new ApiError(403, "You have been removed from this project.");
  }

  const projectMembership =
    existingMembership?.status === "active" ? existingMembership : null;

  const hasWorkspaceAdminAccess = ["owner", "admin"].includes(
    workspaceMembership.role,
  );

  const hasWorkspaceProjectAccess = project.visibility === "workspace";

  if (
    !projectMembership &&
    !hasWorkspaceAdminAccess &&
    !hasWorkspaceProjectAccess
  ) {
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

    await recordProjectActivity({
      workspaceId,
      projectId: createdProject._id,
      actorId: userId,
      action: "project.created",
      entityType: "project",
      entityId: createdProject._id,
      description: `Created the project "${createdProject.name}".`,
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

  const filter = {
    workspace: workspaceId,
  };

  let memberships = [];

  if (!isWorkspaceAdmin) {
    memberships = await ProjectMember.find({
      user: userId,
      status: "active",
    }).select("project role");

    const removedMemberships = await ProjectMember.find({
      user: userId,
      status: "removed",
    }).select("project");

    const projectIds = memberships.map((membership) => membership.project);

    const removedProjectIds = removedMemberships.map(
      (membership) => membership.project,
    );

    filter.$and = [
      {
        $or: [{ visibility: "workspace" }, { _id: { $in: projectIds } }],
      },
      {
        _id: { $nin: removedProjectIds },
      },
    ];
  }

  const projects = await Project.find(filter)
    .populate("manager", "name email avatar")
    .sort({ createdAt: -1 });

  const membershipByProjectId = new Map(
    memberships.map((membership) => [
      membership.project.toString(),
      membership.role,
    ]),
  );

  return projects.map((project) => ({
    ...project.toObject(),
    currentUserProjectRole:
      membershipByProjectId.get(project._id.toString()) || null,
  }));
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

  if (project) {
    await recordProjectActivity({
      workspaceId,
      projectId: project._id,
      actorId: userId,
      action: "project.updated",
      entityType: "project",
      entityId: project._id,
      description: `Updated the project "${project.name}".`,
      metadata: {
        changedFields: Object.keys(updateData),
      },
    });
  }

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

  await recordProjectActivity({
    workspaceId,
    projectId: access.project._id,
    actorId: userId,
    action: "project.archived",
    entityType: "project",
    entityId: access.project._id,
    description: `Archived the project "${access.project.name}".`,
  });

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

// Add a workspace member to a project and notify them.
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

  await recordProjectActivity({
    workspaceId,
    projectId,
    actorId: userId,
    action: "project.member_added",
    entityType: "member",
    entityId: projectMembership._id,
    description: "Added a member to the project.",
    metadata: {
      memberId: targetUserId,
      role,
    },
  });

  try {
    await createNotification({
      recipient: targetUserId,
      sender: userId,
      workspace: workspaceId,
      project: projectId,
      type: NOTIFICATION_TYPES.PROJECT_MEMBER_ADDED,
      title: "Added to a project",
      message: `You have been added to a project as a ${role}.`,
      link: `/workspaces/${workspaceId}/projects/${projectId}`,
      metadata: {
        role,
        memberId: projectMembership._id,
      },
    });
  } catch (error) {
    console.error("Failed to create project member notification.");
  }

  return ProjectMember.findById(projectMembership._id)
    .populate("user", "name email avatar")
    .populate("addedBy", "name email");
};

// Update a project member's role and notify them.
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

  const previousRole = targetMembership.role;

  if (previousRole === newRole) {
    return ProjectMember.findById(targetMembership._id)
      .populate("user", "name email avatar")
      .populate("addedBy", "name email");
  }

  targetMembership.role = newRole;
  await targetMembership.save();

  await recordProjectActivity({
    workspaceId,
    projectId,
    actorId: userId,
    action: "project.member_role_updated",
    entityType: "member",
    entityId: targetMembership._id,
    description: "Updated a project member's role.",
    metadata: {
      memberId: targetMembership.user,
      previousRole,
      newRole,
    },
  });

  try {
    await createNotification({
      recipient: targetMembership.user,
      sender: userId,
      workspace: workspaceId,
      project: projectId,
      type: NOTIFICATION_TYPES.PROJECT_ROLE_UPDATED,
      title: "Project role updated",
      message: `Your project role changed from ${previousRole} to ${newRole}.`,
      link: `/workspaces/${workspaceId}/projects/${projectId}`,
      metadata: {
        previousRole,
        newRole,
      },
    });
  } catch (error) {
    console.error("Failed to create project role notification.");
  }

  return ProjectMember.findById(targetMembership._id)
    .populate("user", "name email avatar")
    .populate("addedBy", "name email");
};

// Remove a project member and notify them.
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

  const removedUserId = targetMembership.user;
  const removedRole = targetMembership.role;

  targetMembership.status = "removed";
  await targetMembership.save();

  await recordProjectActivity({
    workspaceId,
    projectId,
    actorId: userId,
    action: "project.member_removed",
    entityType: "member",
    entityId: targetMembership._id,
    description: "Removed a member from the project.",
    metadata: {
      memberId: removedUserId,
      role: removedRole,
    },
  });

  try {
    await createNotification({
      recipient: removedUserId,
      sender: userId,
      workspace: workspaceId,
      project: projectId,
      type: NOTIFICATION_TYPES.PROJECT_MEMBER_REMOVED,
      title: "Removed from a project",
      message: "Your membership in a project has been removed.",
      link: `/workspaces/${workspaceId}/projects/${projectId}`,
      metadata: {
        previousRole: removedRole,
        memberId: targetMembership._id,
      },
    });
  } catch (error) {
    console.error("Failed to create project removal notification.");
  }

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
