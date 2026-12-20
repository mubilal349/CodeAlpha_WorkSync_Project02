import { emitToProjectRoom } from "../sockets/index.js";
import Task from "../models/Task.js";
import Board from "../models/Board.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import { createNotifications } from "./notificationService.js";
import { NOTIFICATION_TYPES } from "../constants/notifications.js";

import ApiError from "../utils/ApiError.js";
import { createActivityLog } from "./activityLogService.js";

// Record activity without making a successful task operation fail
// if the activity logging operation encounters an error.
const recordTaskActivity = async (activityData) => {
  try {
    await createActivityLog(activityData);
  } catch (error) {
    console.error("Failed to record task activity.", error.message);
  }
};

// Broadcast task changes without allowing Socket.IO failures
// to interrupt successful task operations.
const broadcastTaskEvent = ({
  workspaceId,
  projectId,
  userId,
  event,
  task,
  metadata = {},
}) => {
  try {
    emitToProjectRoom(workspaceId, projectId, event, {
      workspaceId: workspaceId.toString(),
      projectId: projectId.toString(),
      actorId: userId.toString(),
      task,
      metadata,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error(`Failed to broadcast ${event}.`, error.message);
  }
};

const formatActivityDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString().slice(0, 10);
};

const getProjectAccess = async (workspaceId, projectId, userId) => {
  const workspace = await Workspace.findOne({
    _id: workspaceId,
    status: "active",
  });

  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  const workspaceMembership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: userId,
    status: "active",
  });

  if (!workspaceMembership) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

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

  const hasWorkspaceAdminAccess = ["owner", "admin"].includes(
    workspaceMembership.role,
  );

  if (
    existingProjectMembership?.status === "removed" &&
    !hasWorkspaceAdminAccess
  ) {
    throw new ApiError(403, "You no longer have access to this project.");
  }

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

const canManageTasks = (access) => {
  return (
    access.hasWorkspaceAdminAccess ||
    ["manager", "contributor"].includes(access.projectMembership?.role)
  );
};

const getBoard = async (workspaceId, projectId) => {
  const board = await Board.findOne({
    workspace: workspaceId,
    project: projectId,
  });

  if (!board) {
    throw new ApiError(404, "Board not found for this project.");
  }

  return board;
};

const getColumn = (board, columnId) => {
  const column = board.columns.id(columnId);

  if (!column) {
    throw new ApiError(404, "Board column not found.");
  }

  return column;
};

const getTask = async (workspaceId, projectId, taskId) => {
  const task = await Task.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
    isArchived: false,
  });

  if (!task) {
    throw new ApiError(404, "Task not found.");
  }

  return task;
};

const populateTask = (query) => {
  return query
    .populate("assignees", "name email avatar")
    .populate("createdBy", "name email avatar");
};

const getStatusFromColumn = (column) => {
  const name = column.name.toLowerCase().trim();

  if (["done", "completed", "complete"].includes(name)) {
    return "done";
  }

  if (
    ["in progress", "in-progress", "doing", "in development"].includes(name)
  ) {
    return "in_progress";
  }

  return "todo";
};

const validateAssignees = async (workspaceId, projectId, assigneeIds = []) => {
  const uniqueIds = [...new Set(assigneeIds.map(String))];

  if (uniqueIds.length !== assigneeIds.length) {
    throw new ApiError(400, "Duplicate assignees are not allowed.");
  }

  if (uniqueIds.length === 0) {
    return [];
  }

  const projectMembers = await ProjectMember.find({
    project: projectId,
    user: { $in: uniqueIds },
    status: "active",
  }).select("user");

  if (projectMembers.length !== uniqueIds.length) {
    throw new ApiError(
      400,
      "All assignees must be active members of this project.",
    );
  }

  const activeWorkspaceMembers = await WorkspaceMember.countDocuments({
    workspace: workspaceId,
    user: { $in: uniqueIds },
    status: "active",
  });

  if (activeWorkspaceMembers !== uniqueIds.length) {
    throw new ApiError(400, "All assignees must be active workspace members.");
  }

  return uniqueIds;
};

// Create a task.
const createTask = async (workspaceId, projectId, userId, taskData) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageTasks(access)) {
    throw new ApiError(403, "You do not have permission to create tasks.");
  }

  const board = await getBoard(workspaceId, projectId);
  const column = getColumn(board, taskData.columnId);

  const assignees = await validateAssignees(
    workspaceId,
    projectId,
    taskData.assignees || [],
  );

  const order =
    taskData.order ??
    (await Task.countDocuments({
      project: projectId,
      column: column._id,
      isArchived: false,
    }));

  const task = await Task.create({
    workspace: workspaceId,
    project: projectId,
    board: board._id,
    column: column._id,
    title: taskData.title,
    description: taskData.description || "",
    priority: taskData.priority || "medium",
    status: taskData.status || getStatusFromColumn(column),
    assignees,
    startDate: taskData.startDate ?? null,
    dueDate: taskData.dueDate ?? null,
    order,
    createdBy: userId,
  });

  await recordTaskActivity({
    workspaceId,
    projectId,
    taskId: task._id,
    actorId: userId,
    action: "task.created",
    entityType: "task",
    entityId: task._id,
    description: `created task "${task.title}"`,
    metadata: {
      title: task.title,
      columnId: column._id,
      priority: task.priority,
    },
  });

  const populatedTask = await populateTask(Task.findById(task._id));

  broadcastTaskEvent({
    workspaceId,
    projectId,
    userId,
    event: "task:created",
    task: populatedTask,
  });

  return populatedTask;
};

// Get all tasks in a project with filters and pagination.
const getProjectTasks = async (
  workspaceId,
  projectId,
  userId,
  filters = {},
) => {
  await getProjectAccess(workspaceId, projectId, userId);

  const board = await getBoard(workspaceId, projectId);

  const {
    columnId,
    assigneeId,
    priority,
    status,
    search,
    page = 1,
    limit = 20,
  } = filters;

  const query = {
    workspace: workspaceId,
    project: projectId,
    board: board._id,
    isArchived: false,
  };

  if (columnId) {
    getColumn(board, columnId);
    query.column = columnId;
  }

  if (assigneeId) {
    query.assignees = assigneeId;
  }

  if (priority) {
    query.priority = priority;
  }

  if (status) {
    query.status = status;
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    query.title = {
      $regex: escapedSearch,
      $options: "i",
    };
  }

  const currentPage = Number(page);
  const pageSize = Number(limit);
  const skip = (currentPage - 1) * pageSize;

  const [tasks, total] = await Promise.all([
    populateTask(
      Task.find(query)
        .sort({ column: 1, order: 1, createdAt: 1 })
        .skip(skip)
        .limit(pageSize),
    ),
    Task.countDocuments(query),
  ]);

  return {
    tasks,
    pagination: {
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasNextPage: skip + tasks.length < total,
      hasPreviousPage: currentPage > 1,
    },
  };
};

// Get a single task.
const getTaskById = async (workspaceId, projectId, taskId, userId) => {
  await getProjectAccess(workspaceId, projectId, userId);

  const task = await getTask(workspaceId, projectId, taskId);

  return populateTask(Task.findById(task._id));
};

// Update task details.
const updateTask = async (
  workspaceId,
  projectId,
  taskId,
  userId,
  updateData,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageTasks(access)) {
    throw new ApiError(403, "You do not have permission to update tasks.");
  }

  const task = await getTask(workspaceId, projectId, taskId);

  const nextStartDate =
    updateData.startDate !== undefined ? updateData.startDate : task.startDate;

  const nextDueDate =
    updateData.dueDate !== undefined ? updateData.dueDate : task.dueDate;

  if (
    nextStartDate &&
    nextDueDate &&
    new Date(nextDueDate) < new Date(nextStartDate)
  ) {
    throw new ApiError(
      400,
      "Task due date cannot be earlier than its start date.",
    );
  }

  const allowedFields = [
    "title",
    "description",
    "priority",
    "status",
    "startDate",
    "dueDate",
  ];

  const changedFields = [];
  const changes = {};

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      const previousValue = task[field];
      const nextValue = updateData[field];

      const isDateField = ["startDate", "dueDate"].includes(field);

      const previousComparable = isDateField
        ? formatActivityDate(previousValue)
        : String(previousValue ?? "");

      const nextComparable = isDateField
        ? formatActivityDate(nextValue)
        : String(nextValue ?? "");

      if (previousComparable !== nextComparable) {
        changedFields.push(field);

        changes[field] = {
          from: isDateField
            ? formatActivityDate(previousValue)
            : (previousValue ?? null),
          to: isDateField ? formatActivityDate(nextValue) : (nextValue ?? null),
        };
      }

      task[field] = nextValue;
    }
  }

  if (updateData.status !== undefined) {
    task.completedAt =
      updateData.status === "done" ? task.completedAt || new Date() : null;
  }

  await task.save();

  if (changedFields.length > 0) {
    await recordTaskActivity({
      workspaceId,
      projectId,
      taskId: task._id,
      actorId: userId,
      action: "task.updated",
      entityType: "task",
      entityId: task._id,
      description: `updated task "${task.title}"`,
      metadata: {
        changedFields,
        changes,
      },
    });

    const notifications = [];

    for (const assigneeId of task.assignees) {
      if (assigneeId.toString() === userId.toString()) continue;

      notifications.push({
        recipient: assigneeId,
        sender: userId,
        workspace: workspaceId,
        project: projectId,
        task: task._id,
        type: NOTIFICATION_TYPES.TASK_UPDATED,
        title: "Task updated",
        message: `"${task.title}" was updated: ${changedFields.join(", ")}.`,
        link: `/workspaces/${workspaceId}/projects/${projectId}/tasks/${task._id}`,
        metadata: {
          changedFields,
        },
      });
    }

    if (notifications.length > 0) {
      try {
        await createNotifications(notifications);
      } catch (error) {
        console.error("Failed to create task update notifications.");
      }
    }
  }

  const populatedTask = await populateTask(Task.findById(task._id));

  if (changedFields.length > 0) {
    broadcastTaskEvent({
      workspaceId,
      projectId,
      userId,
      event: "task:updated",
      task: populatedTask,
      metadata: {
        changedFields,
        changes,
      },
    });
  }

  return populatedTask;
};

// Move a task to another board column.
const moveTask = async (
  workspaceId,
  projectId,
  taskId,
  userId,
  { columnId, order },
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageTasks(access)) {
    throw new ApiError(403, "You do not have permission to move tasks.");
  }

  const board = await getBoard(workspaceId, projectId);
  const targetColumn = getColumn(board, columnId);
  const task = await getTask(workspaceId, projectId, taskId);

  const previousColumnId = task.column.toString();
  const targetColumnId = targetColumn._id.toString();
  const previousOrder = task.order;
  const previousStatus = task.status;

  const isSameColumn = previousColumnId === targetColumnId;

  const targetTasks = await Task.find({
    workspace: workspaceId,
    project: projectId,
    column: targetColumn._id,
    isArchived: false,
    _id: { $ne: task._id },
  }).sort({ order: 1, createdAt: 1 });

  const targetOrder = Math.min(
    Math.max(order ?? targetTasks.length, 0),
    targetTasks.length,
  );

  if (!isSameColumn) {
    await Task.updateMany(
      {
        workspace: workspaceId,
        project: projectId,
        column: task.column,
        isArchived: false,
        order: { $gt: task.order },
      },
      { $inc: { order: -1 } },
    );
  }

  await Task.updateMany(
    {
      workspace: workspaceId,
      project: projectId,
      column: targetColumn._id,
      isArchived: false,
      _id: { $ne: task._id },
      order: { $gte: targetOrder },
    },
    { $inc: { order: 1 } },
  );

  task.column = targetColumn._id;
  task.order = targetOrder;
  task.status = getStatusFromColumn(targetColumn);

  task.completedAt =
    task.status === "done" ? task.completedAt || new Date() : null;

  await task.save();

  const taskWasMoved =
    previousColumnId !== targetColumnId ||
    previousOrder !== targetOrder ||
    previousStatus !== task.status;

  if (taskWasMoved) {
    await recordTaskActivity({
      workspaceId,
      projectId,
      taskId: task._id,
      actorId: userId,
      action: "task.moved",
      entityType: "task",
      entityId: task._id,
      description: `moved task "${task.title}" to "${targetColumn.name}"`,
      metadata: {
        previousColumnId,
        newColumnId: targetColumn._id,
        previousOrder,
        newOrder: targetOrder,
        previousStatus,
        newStatus: task.status,
      },
    });

    const notifications = [];

    for (const assigneeId of task.assignees) {
      if (assigneeId.toString() === userId.toString()) continue;

      notifications.push({
        recipient: assigneeId,
        sender: userId,
        workspace: workspaceId,
        project: projectId,
        task: task._id,
        type: NOTIFICATION_TYPES.TASK_MOVED,
        title: "Task moved",
        message: `"${task.title}" was moved to "${targetColumn.name}".`,
        link: `/workspaces/${workspaceId}/projects/${projectId}/tasks/${task._id}`,
        metadata: {
          previousColumnId,
          newColumnId: targetColumn._id,
          previousStatus,
          newStatus: task.status,
        },
      });
    }

    if (notifications.length > 0) {
      try {
        await createNotifications(notifications);
      } catch (error) {
        console.error("Failed to create task movement notifications.");
      }
    }
  }

  const populatedTask = await populateTask(Task.findById(task._id));

  if (taskWasMoved) {
    broadcastTaskEvent({
      workspaceId,
      projectId,
      userId,
      event: "task:moved",
      task: populatedTask,
      metadata: {
        previousColumnId,
        newColumnId: targetColumnId,
        previousOrder,
        newOrder: targetOrder,
        previousStatus,
        newStatus: task.status,
      },
    });
  }

  return populatedTask;
};

// Assign or replace task assignees.
const assignTask = async (
  workspaceId,
  projectId,
  taskId,
  userId,
  assigneeIds,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageTasks(access)) {
    throw new ApiError(403, "You do not have permission to assign tasks.");
  }

  const task = await getTask(workspaceId, projectId, taskId);

  const assignees = await validateAssignees(
    workspaceId,
    projectId,
    assigneeIds,
  );

  const previousAssignees = task.assignees.map(String);
  const newAssignees = assignees.map(String);

  const hasChanged =
    previousAssignees.length !== newAssignees.length ||
    !previousAssignees.every((id) => newAssignees.includes(id));

  task.assignees = assignees;

  await task.save();

  if (hasChanged) {
    await recordTaskActivity({
      workspaceId,
      projectId,
      taskId: task._id,
      actorId: userId,
      action: assignees.length > 0 ? "task.assigned" : "task.unassigned",
      entityType: "task",
      entityId: task._id,
      description:
        assignees.length > 0
          ? `updated assignees for task "${task.title}"`
          : `removed all assignees from task "${task.title}"`,
      metadata: {
        previousAssignees,
        newAssignees,
      },
    });

    const newlyAssigned = newAssignees.filter(
      (id) => !previousAssignees.includes(id),
    );

    const removedAssignees = previousAssignees.filter(
      (id) => !newAssignees.includes(id),
    );

    const notifications = [];

    for (const assigneeId of newlyAssigned) {
      if (assigneeId === userId.toString()) continue;

      notifications.push({
        recipient: assigneeId,
        sender: userId,
        workspace: workspaceId,
        project: projectId,
        task: task._id,
        type: NOTIFICATION_TYPES.TASK_ASSIGNED,
        title: "New task assigned",
        message: `You have been assigned to "${task.title}".`,
        link: `/workspaces/${workspaceId}/projects/${projectId}/tasks/${task._id}`,
        metadata: {
          taskTitle: task.title,
        },
      });
    }

    for (const assigneeId of removedAssignees) {
      if (assigneeId === userId.toString()) continue;

      notifications.push({
        recipient: assigneeId,
        sender: userId,
        workspace: workspaceId,
        project: projectId,
        task: task._id,
        type: NOTIFICATION_TYPES.TASK_UNASSIGNED,
        title: "Task assignment removed",
        message: `You are no longer assigned to "${task.title}".`,
        link: `/workspaces/${workspaceId}/projects/${projectId}/tasks/${task._id}`,
        metadata: {
          taskTitle: task.title,
        },
      });
    }

    if (notifications.length > 0) {
      try {
        await createNotifications(notifications);
      } catch (error) {
        console.error(
          "Failed to create task assignment notifications:",
          error.message,
        );
      }
    }
  }

  const populatedTask = await populateTask(Task.findById(task._id));

  if (hasChanged) {
    broadcastTaskEvent({
      workspaceId,
      projectId,
      userId,
      event: "task:assigned",
      task: populatedTask,
      metadata: {
        previousAssignees,
        newAssignees,
      },
    });
  }

  return populatedTask;
};

// Reorder tasks within a board column.
const reorderTasks = async (
  workspaceId,
  projectId,
  userId,
  columnId,
  tasks,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageTasks(access)) {
    throw new ApiError(403, "You do not have permission to reorder tasks.");
  }

  const board = await getBoard(workspaceId, projectId);
  const column = getColumn(board, columnId);

  const existingTasks = await Task.find({
    workspace: workspaceId,
    project: projectId,
    board: board._id,
    column: column._id,
    isArchived: false,
  }).select("_id order title");

  if (existingTasks.length !== tasks.length) {
    throw new ApiError(
      400,
      "The reorder request must include every active task in this column.",
    );
  }

  const requestedIds = tasks.map((item) => item.taskId);

  if (new Set(requestedIds).size !== requestedIds.length) {
    throw new ApiError(400, "Duplicate task IDs are not allowed.");
  }

  const existingIds = existingTasks.map((task) => task._id.toString());

  if (!requestedIds.every((id) => existingIds.includes(id))) {
    throw new ApiError(400, "The reorder request contains an invalid task ID.");
  }

  const orderValues = tasks.map((item) => item.order);

  if (new Set(orderValues).size !== tasks.length) {
    throw new ApiError(400, "Each task must have a unique order value.");
  }

  const sortedOrders = [...orderValues].sort((a, b) => a - b);

  if (sortedOrders.some((order, index) => order !== index)) {
    throw new ApiError(
      400,
      "Task orders must be consecutive and start at zero.",
    );
  }

  const previousOrders = new Map(
    existingTasks.map((task) => [task._id.toString(), task.order]),
  );

  const operations = tasks.map((item) => ({
    updateOne: {
      filter: {
        _id: item.taskId,
        workspace: workspaceId,
        project: projectId,
        column: column._id,
        isArchived: false,
      },
      update: {
        $set: { order: item.order },
      },
    },
  }));

  await Task.bulkWrite(operations);

  const reorderedTasks = tasks.filter(
    (item) => previousOrders.get(item.taskId) !== item.order,
  );

  if (reorderedTasks.length > 0) {
    await Promise.all(
      reorderedTasks.map((item) => {
        const existingTask = existingTasks.find(
          (task) => task._id.toString() === item.taskId,
        );

        return recordTaskActivity({
          workspaceId,
          projectId,
          taskId: item.taskId,
          actorId: userId,
          action: "task.moved",
          entityType: "task",
          entityId: item.taskId,
          description: `reordered task "${existingTask?.title || "Untitled"}"`,
          metadata: {
            columnId: column._id,
            previousOrder: previousOrders.get(item.taskId),
            newOrder: item.order,
            reorderedWithinColumn: true,
          },
        });
      }),
    );
  }

  const reorderedTaskList = await populateTask(
    Task.find({
      workspace: workspaceId,
      project: projectId,
      column: column._id,
      isArchived: false,
    }).sort({ order: 1 }),
  );

  if (reorderedTasks.length > 0) {
    broadcastTaskEvent({
      workspaceId,
      projectId,
      userId,
      event: "task:reordered",
      task: reorderedTaskList,
      metadata: {
        columnId: column._id.toString(),
        reorderedTasks: reorderedTasks.map((item) => ({
          taskId: item.taskId,
          order: item.order,
        })),
      },
    });
  }

  return reorderedTaskList;
};

// Archive a task instead of permanently deleting it.
const deleteTask = async (workspaceId, projectId, taskId, userId) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageTasks(access)) {
    throw new ApiError(403, "You do not have permission to archive tasks.");
  }

  const task = await getTask(workspaceId, projectId, taskId);

  task.isArchived = true;

  await task.save();

  await Task.updateMany(
    {
      workspace: workspaceId,
      project: projectId,
      column: task.column,
      isArchived: false,
      order: { $gt: task.order },
    },
    { $inc: { order: -1 } },
  );

  await recordTaskActivity({
    workspaceId,
    projectId,
    taskId: task._id,
    actorId: userId,
    action: "task.archived",
    entityType: "task",
    entityId: task._id,
    description: `archived task "${task.title}"`,
    metadata: {
      title: task.title,
      columnId: task.column,
    },
  });

  broadcastTaskEvent({
    workspaceId,
    projectId,
    userId,
    event: "task:archived",
    task,
    metadata: {
      title: task.title,
      columnId: task.column.toString(),
    },
  });

  return task;
};

const taskService = {
  createTask,
  getProjectTasks,
  getTaskById,
  updateTask,
  moveTask,
  assignTask,
  reorderTasks,
  deleteTask,
};

export default taskService;
