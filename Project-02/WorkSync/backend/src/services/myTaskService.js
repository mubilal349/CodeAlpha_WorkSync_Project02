import Task from "../models/Task.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import ApiError from "../utils/ApiError.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getMyTasks = async (userId, filters = {}) => {
  const { status, priority, projectId, search, page = 1, limit = 20 } = filters;

  // Get the user's active workspace memberships.
  const workspaceMemberships = await WorkspaceMember.find({
    user: userId,
    status: "active",
  }).select("workspace role");

  if (!workspaceMemberships.length) {
    return {
      tasks: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
      summary: {
        total: 0,
        todo: 0,
        inProgress: 0,
        completed: 0,
        overdue: 0,
      },
    };
  }

  const workspaceIds = workspaceMemberships.map(
    (membership) => membership.workspace,
  );

  const activeWorkspaces = await Workspace.find({
    _id: { $in: workspaceIds },
    status: "active",
  }).select("_id name slug");

  const activeWorkspaceIds = activeWorkspaces.map((workspace) => workspace._id);

  const workspaceRoleMap = new Map(
    workspaceMemberships.map((membership) => [
      membership.workspace.toString(),
      membership.role,
    ]),
  );

  // Only include projects in active workspaces that are not archived.
  const projects = await Project.find({
    workspace: { $in: activeWorkspaceIds },
    status: { $ne: "archived" },
  }).select("_id workspace name slug status visibility");

  if (!projects.length) {
    return {
      tasks: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
      summary: {
        total: 0,
        todo: 0,
        inProgress: 0,
        completed: 0,
        overdue: 0,
      },
    };
  }

  const projectIds = projects.map((project) => project._id);

  // Retrieve the user's project membership records, including
  // suspended and removed records, so those projects can be excluded.
  const projectMemberships = await ProjectMember.find({
    project: { $in: projectIds },
    user: userId,
  }).select("project role status");

  const projectMembershipMap = new Map(
    projectMemberships.map((membership) => [
      membership.project.toString(),
      membership,
    ]),
  );

  // Apply the same workspace/project access boundaries used by
  // the existing task service, while excluding inactive project members.
  const accessibleProjects = projects.filter((project) => {
    const workspaceRole = workspaceRoleMap.get(project.workspace.toString());

    const isWorkspaceAdmin = ["owner", "admin"].includes(workspaceRole);

    if (isWorkspaceAdmin) {
      return true;
    }

    const membership = projectMembershipMap.get(project._id.toString());

    if (membership) {
      return membership.status === "active";
    }

    return project.visibility === "workspace";
  });

  const accessibleProjectIds = accessibleProjects.map((project) => project._id);

  if (!accessibleProjectIds.length) {
    return {
      tasks: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
      summary: {
        total: 0,
        todo: 0,
        inProgress: 0,
        completed: 0,
        overdue: 0,
      },
    };
  }

  // Base query: only active tasks assigned to the authenticated user
  // in projects they can currently access.
  const baseQuery = {
    assignees: userId,
    workspace: { $in: activeWorkspaceIds },
    project: { $in: accessibleProjectIds },
    isArchived: false,
  };

  // Summary counts are independent of the selected list filters.
  const now = new Date();

  const [totalTasks, todoTasks, inProgressTasks, completedTasks, overdueTasks] =
    await Promise.all([
      Task.countDocuments(baseQuery),

      Task.countDocuments({
        ...baseQuery,
        status: "todo",
      }),

      Task.countDocuments({
        ...baseQuery,
        status: "in_progress",
      }),

      Task.countDocuments({
        ...baseQuery,
        status: "done",
      }),

      Task.countDocuments({
        ...baseQuery,
        status: { $ne: "done" },
        dueDate: {
          $ne: null,
          $lt: now,
        },
      }),
    ]);

  // Apply the user's selected filters.
  const query = { ...baseQuery };

  if (projectId) {
    query.project = {
      $in: accessibleProjectIds,
      $eq: projectId,
    };
  }

  if (priority) {
    query.priority = priority;
  }

  if (status === "overdue") {
    query.status = { $ne: "done" };
    query.dueDate = {
      $ne: null,
      $lt: now,
    };
  } else if (status) {
    query.status = status;
  }

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");

    query.$or = [{ title: searchRegex }, { description: searchRegex }];
  }

  const total = await Task.countDocuments(query);

  const tasks = await Task.find(query)
    .populate("assignees", "name email avatar")
    .populate("createdBy", "name email avatar")
    .populate("project", "name slug status visibility")
    .populate("workspace", "name slug")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return {
    tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    summary: {
      total: totalTasks,
      todo: todoTasks,
      inProgress: inProgressTasks,
      completed: completedTasks,
      overdue: overdueTasks,
    },
  };
};

const myTaskService = {
  getMyTasks,
};

export default myTaskService;
