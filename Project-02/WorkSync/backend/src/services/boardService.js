import Board from "../models/Board.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";

import ApiError from "../utils/ApiError.js";
import { createActivityLog } from "./activityLogService.js";

const DEFAULT_COLUMNS = [
  {
    name: "To Do",
    order: 0,
    color: "#64748b",
    isDefault: true,
  },
  {
    name: "In Progress",
    order: 1,
    color: "#3b82f6",
    isDefault: true,
  },
  {
    name: "Done",
    order: 2,
    color: "#22c55e",
    isDefault: true,
  },
];

// Record activity without interrupting the main board operation.
const recordBoardActivity = async (activityData) => {
  try {
    await createActivityLog(activityData);
  } catch (error) {
    console.error("Failed to record board activity.");
  }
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

const canManageBoard = (access) => {
  return (
    access.hasWorkspaceAdminAccess ||
    access.projectMembership?.role === "manager"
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

// Create one board for a project.
const createBoard = async (workspaceId, projectId, userId, boardData = {}) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageBoard(access)) {
    throw new ApiError(
      403,
      "Only project managers and workspace admins can create a board.",
    );
  }

  const existingBoard = await Board.findOne({
    project: projectId,
  });

  if (existingBoard) {
    throw new ApiError(409, "A board already exists for this project.");
  }

  const columns =
    boardData.columns?.length > 0 ? boardData.columns : DEFAULT_COLUMNS;

  try {
    const board = await Board.create({
      project: projectId,
      workspace: workspaceId,
      name: boardData.name || "Project Board",
      description: boardData.description || "",
      columns,
      createdBy: userId,
    });

    await recordBoardActivity({
      workspaceId,
      projectId,
      actorId: userId,
      action: "board.created",
      entityType: "board",
      entityId: board._id,
      description: `Created the board "${board.name}".`,
    });

    return board;
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "A board already exists for this project.");
    }

    throw error;
  }
};

// Get a project's board.
const getBoardByProject = async (workspaceId, projectId, userId) => {
  await getProjectAccess(workspaceId, projectId, userId);

  return getBoard(workspaceId, projectId);
};

// Update board details.
const updateBoard = async (workspaceId, projectId, userId, updateData) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageBoard(access)) {
    throw new ApiError(403, "You do not have permission to update this board.");
  }

  const board = await getBoard(workspaceId, projectId);
  const changedFields = [];

  if (updateData.name !== undefined && board.name !== updateData.name) {
    board.name = updateData.name;
    changedFields.push("name");
  }

  if (
    updateData.description !== undefined &&
    board.description !== updateData.description
  ) {
    board.description = updateData.description;
    changedFields.push("description");
  }

  await board.save();

  if (changedFields.length > 0) {
    await recordBoardActivity({
      workspaceId,
      projectId,
      actorId: userId,
      action: "board.updated",
      entityType: "board",
      entityId: board._id,
      description: `Updated the board "${board.name}".`,
      metadata: {
        changedFields,
      },
    });
  }

  return board;
};

// Add a column to the board.
const addColumn = async (workspaceId, projectId, userId, columnData) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageBoard(access)) {
    throw new ApiError(403, "You do not have permission to add board columns.");
  }

  const board = await getBoard(workspaceId, projectId);

  if (board.columns.length >= 20) {
    throw new ApiError(400, "A board cannot have more than 20 columns.");
  }

  const duplicateColumn = board.columns.some(
    (column) => column.name.toLowerCase() === columnData.name.toLowerCase(),
  );

  if (duplicateColumn) {
    throw new ApiError(409, "A column with this name already exists.");
  }

  board.columns.push({
    name: columnData.name,
    color: columnData.color || "#64748b",
    order: board.columns.length,
    isDefault: false,
  });

  await board.save();

  const addedColumn = board.columns[board.columns.length - 1];

  await recordBoardActivity({
    workspaceId,
    projectId,
    actorId: userId,
    action: "board.column_added",
    entityType: "column",
    entityId: addedColumn._id,
    description: `Added the "${addedColumn.name}" column.`,
    metadata: {
      columnName: addedColumn.name,
      color: addedColumn.color,
    },
  });

  return board;
};

// Update a column.
const updateColumn = async (
  workspaceId,
  projectId,
  columnId,
  userId,
  updateData,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageBoard(access)) {
    throw new ApiError(
      403,
      "You do not have permission to update board columns.",
    );
  }

  const board = await getBoard(workspaceId, projectId);
  const column = board.columns.id(columnId);

  if (!column) {
    throw new ApiError(404, "Board column not found.");
  }

  const changedFields = [];
  const previousValues = {};

  if (updateData.name !== undefined && column.name !== updateData.name) {
    const duplicateColumn = board.columns.some(
      (item) =>
        !item._id.equals(column._id) &&
        item.name.toLowerCase() === updateData.name.toLowerCase(),
    );

    if (duplicateColumn) {
      throw new ApiError(409, "A column with this name already exists.");
    }

    previousValues.name = column.name;
    column.name = updateData.name;
    changedFields.push("name");
  }

  if (updateData.color !== undefined && column.color !== updateData.color) {
    previousValues.color = column.color;
    column.color = updateData.color;
    changedFields.push("color");
  }

  await board.save();

  if (changedFields.length > 0) {
    await recordBoardActivity({
      workspaceId,
      projectId,
      actorId: userId,
      action: "board.column_updated",
      entityType: "column",
      entityId: column._id,
      description: `Updated the "${column.name}" column.`,
      metadata: {
        columnName: column.name,
        changedFields,
        previousValues,
      },
    });
  }

  return board;
};

// Delete a column.
const deleteColumn = async (workspaceId, projectId, columnId, userId) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageBoard(access)) {
    throw new ApiError(
      403,
      "You do not have permission to delete board columns.",
    );
  }

  const board = await getBoard(workspaceId, projectId);
  const column = board.columns.id(columnId);

  if (!column) {
    throw new ApiError(404, "Board column not found.");
  }

  if (column.isDefault) {
    throw new ApiError(400, "Default board columns cannot be deleted.");
  }

  const deletedColumnId = column._id;
  const deletedColumnName = column.name;

  board.columns.pull(columnId);

  board.columns.forEach((item, index) => {
    item.order = index;
  });

  await board.save();

  await recordBoardActivity({
    workspaceId,
    projectId,
    actorId: userId,
    action: "board.column_deleted",
    entityType: "column",
    entityId: deletedColumnId,
    description: `Deleted the "${deletedColumnName}" column.`,
    metadata: {
      columnName: deletedColumnName,
    },
  });

  return board;
};

// Reorder all board columns.
const reorderColumns = async (workspaceId, projectId, userId, columns) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!canManageBoard(access)) {
    throw new ApiError(
      403,
      "You do not have permission to reorder board columns.",
    );
  }

  const board = await getBoard(workspaceId, projectId);

  if (columns.length !== board.columns.length) {
    throw new ApiError(
      400,
      "The reorder request must include every board column.",
    );
  }

  const requestedIds = columns.map((item) => item.columnId);

  if (new Set(requestedIds).size !== requestedIds.length) {
    throw new ApiError(400, "Duplicate column IDs are not allowed.");
  }

  const existingIds = board.columns.map((column) => column._id.toString());

  const allColumnsMatch = requestedIds.every((id) => existingIds.includes(id));

  if (!allColumnsMatch) {
    throw new ApiError(
      400,
      "The reorder request contains an invalid column ID.",
    );
  }

  const orderValues = columns.map((item) => item.order);
  const uniqueOrders = new Set(orderValues);

  if (uniqueOrders.size !== columns.length) {
    throw new ApiError(400, "Each column must have a unique order value.");
  }

  const sortedOrders = [...orderValues].sort((a, b) => a - b);

  if (sortedOrders.some((order, index) => order !== index)) {
    throw new ApiError(
      400,
      "Column orders must be consecutive and start at zero.",
    );
  }

  const orderMap = new Map(columns.map((item) => [item.columnId, item.order]));

  board.columns.forEach((column) => {
    column.order = orderMap.get(column._id.toString());
  });

  board.columns.sort((a, b) => a.order - b.order);

  await board.save();

  return board;
};

const boardService = {
  createBoard,
  getBoardByProject,
  updateBoard,
  addColumn,
  updateColumn,
  deleteColumn,
  reorderColumns,
};

export default boardService;
