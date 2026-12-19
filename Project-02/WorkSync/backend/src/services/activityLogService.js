import ActivityLog from "../models/ActivityLog.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import Task from "../models/Task.js";

import ApiError from "../utils/ApiError.js";

const getWorkspaceAccess = async (workspaceId, userId) => {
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
    throw new ApiError(403, "You are not a member of this workspace.");
  }

  const isAdmin = ["owner", "admin"].includes(membership.role);

  return { workspace, membership, isAdmin };
};

const getProjectAccess = async (workspaceId, projectId, userId) => {
  const { workspace, membership, isAdmin } = await getWorkspaceAccess(
    workspaceId,
    userId,
  );

  const project = await Project.findOne({
    _id: projectId,
    workspace: workspaceId,
  });

  if (!project) {
    throw new ApiError(404, "Project not found.");
  }

  const existingProjectMembership = await ProjectMember.findOne({
    project: projectId,
    user: userId,
  });

  const projectMembership =
    existingProjectMembership?.status === "active"
      ? existingProjectMembership
      : null;

  if (existingProjectMembership?.status === "removed" && !isAdmin) {
    throw new ApiError(403, "You no longer have access to this project.");
  }

  const hasWorkspaceProjectAccess = project.visibility === "workspace";

  if (!isAdmin && !projectMembership && !hasWorkspaceProjectAccess) {
    throw new ApiError(403, "You do not have access to this project.");
  }

  return {
    workspace,
    project,
    membership,
    projectMembership,
    isAdmin,
  };
};

const getTaskAccess = async (workspaceId, projectId, taskId, userId) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  const task = await Task.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
    isArchived: false,
  });

  if (!task) {
    throw new ApiError(404, "Task not found.");
  }

  return { ...access, task };
};

const buildPagination = (query) => {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const sort = query.sort ?? "newest";

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    sort: sort === "oldest" ? 1 : -1,
  };
};

// Record a new activity event.
// This is intended to be called internally by other backend services.
export const createActivityLog = async ({
  workspaceId,
  projectId = null,
  taskId = null,
  actorId,
  action,
  entityType,
  entityId,
  description,
  metadata = {},
}) => {
  if (
    !workspaceId ||
    !actorId ||
    !action ||
    !entityType ||
    !entityId ||
    !description
  ) {
    throw new ApiError(400, "Required activity log information is missing.");
  }

  return ActivityLog.create({
    workspace: workspaceId,
    project: projectId,
    task: taskId,
    actor: actorId,
    action,
    entityType,
    entityId,
    description,
    metadata,
  });
};

// Retrieve workspace activity.
export const getWorkspaceActivity = async (workspaceId, userId, query = {}) => {
  await getWorkspaceAccess(workspaceId, userId);

  const { page, limit, skip, sort } = buildPagination(query);

  const filter = { workspace: workspaceId };

  const [activities, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate("actor", "name email avatar")
      .sort({ createdAt: sort, _id: sort })
      .skip(skip)
      .limit(limit)
      .lean(),

    ActivityLog.countDocuments(filter),
  ]);

  return {
    activities,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// Retrieve project activity.
export const getProjectActivity = async (
  workspaceId,
  projectId,
  userId,
  query = {},
) => {
  await getProjectAccess(workspaceId, projectId, userId);

  const { page, limit, skip, sort } = buildPagination(query);

  const filter = {
    workspace: workspaceId,
    project: projectId,
  };

  const [activities, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate("actor", "name email avatar")
      .sort({ createdAt: sort, _id: sort })
      .skip(skip)
      .limit(limit)
      .lean(),

    ActivityLog.countDocuments(filter),
  ]);

  return {
    activities,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// Retrieve task activity.
export const getTaskActivity = async (
  workspaceId,
  projectId,
  taskId,
  userId,
  query = {},
) => {
  await getTaskAccess(workspaceId, projectId, taskId, userId);

  const { page, limit, skip, sort } = buildPagination(query);

  const filter = {
    workspace: workspaceId,
    project: projectId,
    task: taskId,
  };

  const [activities, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate("actor", "name email avatar")
      .sort({ createdAt: sort, _id: sort })
      .skip(skip)
      .limit(limit)
      .lean(),

    ActivityLog.countDocuments(filter),
  ]);

  return {
    activities,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

export default {
  createActivityLog,
  getWorkspaceActivity,
  getProjectActivity,
  getTaskActivity,
};
