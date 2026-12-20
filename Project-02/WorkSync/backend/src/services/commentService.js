import Comment from "../models/Comment.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import { createNotifications } from "./notificationService.js";
import { NOTIFICATION_TYPES } from "../constants/notifications.js";

import ApiError from "../utils/ApiError.js";
import { createActivityLog } from "./activityLogService.js";
import { emitToProjectRoom } from "../sockets/index.js";

// Record activity without interrupting the main comment operation.
const recordCommentActivity = async (activityData) => {
  try {
    await createActivityLog(activityData);
  } catch (error) {
    console.error("Failed to record comment activity.");
  }
};

// Broadcast comment events without interrupting the main operation.
const broadcastCommentEvent = ({
  workspaceId,
  projectId,
  taskId,
  userId,
  event,
  comment = null,
  commentId = null,
}) => {
  try {
    emitToProjectRoom(workspaceId, projectId, event, {
      workspaceId: workspaceId.toString(),
      projectId: projectId.toString(),
      taskId: taskId.toString(),
      actorId: userId.toString(),
      comment,
      commentId: commentId?.toString() || null,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error(`Failed to broadcast ${event}.`, error.message);
  }
};

// Verify workspace, project, and project membership.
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

// Verify that the task belongs to the requested project.
const getActiveTask = async (workspaceId, projectId, taskId) => {
  const task = await Task.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
    isArchived: false,
  });

  if (!task) {
    throw new ApiError(404, "Task not found or has been archived.");
  }

  return task;
};

// Verify that a comment belongs to the requested task.
const getComment = async (workspaceId, projectId, taskId, commentId) => {
  const comment = await Comment.findOne({
    _id: commentId,
    workspace: workspaceId,
    project: projectId,
    task: taskId,
    isDeleted: false,
  });

  if (!comment) {
    throw new ApiError(404, "Comment not found.");
  }

  return comment;
};

// Populate comment author information.
const populateComment = (query) => {
  return query.populate("author", "name email avatar");
};

// Create a comment and notify the task's other assignees.
const createComment = async (
  workspaceId,
  projectId,
  taskId,
  userId,
  content,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!access.projectMembership && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "You do not have permission to comment on this task.",
    );
  }

  const task = await getActiveTask(workspaceId, projectId, taskId);

  const comment = await Comment.create({
    workspace: workspaceId,
    project: projectId,
    task: taskId,
    author: userId,
    content: content.trim(),
  });

  await recordCommentActivity({
    workspaceId,
    projectId,
    taskId,
    actorId: userId,
    action: "comment.created",
    entityType: "comment",
    entityId: comment._id,
    description: "Added a comment to a task.",
  });

  const notifications = task.assignees
    .map((assigneeId) => assigneeId.toString())
    .filter((assigneeId) => assigneeId !== userId.toString())
    .map((assigneeId) => ({
      recipient: assigneeId,
      sender: userId,
      workspace: workspaceId,
      project: projectId,
      task: taskId,
      type: NOTIFICATION_TYPES.COMMENT_ADDED,
      title: "New task comment",
      message: `A new comment was added to "${task.title}".`,
      link: `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
      metadata: {
        commentId: comment._id,
      },
    }));

  if (notifications.length > 0) {
    try {
      await createNotifications(notifications);
    } catch (error) {
      console.error("Failed to create comment notifications.");
    }
  }

  const populatedComment = await populateComment(Comment.findById(comment._id));

  broadcastCommentEvent({
    workspaceId,
    projectId,
    taskId,
    userId,
    event: "comment:created",
    comment: populatedComment,
    commentId: comment._id,
  });

  return populatedComment;
};

// Get comments belonging to a task.
const getTaskComments = async (
  workspaceId,
  projectId,
  taskId,
  userId,
  filters = {},
) => {
  await getProjectAccess(workspaceId, projectId, userId);

  await getActiveTask(workspaceId, projectId, taskId);

  const { page = 1, limit = 20, sort = "oldest" } = filters;

  const currentPage = Number(page);
  const pageSize = Number(limit);
  const skip = (currentPage - 1) * pageSize;

  const query = {
    workspace: workspaceId,
    project: projectId,
    task: taskId,
    isDeleted: false,
  };

  const sortOrder = sort === "newest" ? -1 : 1;

  const [comments, total] = await Promise.all([
    populateComment(
      Comment.find(query)
        .sort({ createdAt: sortOrder, _id: sortOrder })
        .skip(skip)
        .limit(pageSize),
    ),
    Comment.countDocuments(query),
  ]);

  return {
    comments,
    pagination: {
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasNextPage: skip + comments.length < total,
      hasPreviousPage: currentPage > 1,
    },
  };
};

// Update a comment. Only its author can edit it.
const updateComment = async (
  workspaceId,
  projectId,
  taskId,
  commentId,
  userId,
  content,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!access.projectMembership && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "You do not have permission to edit comments in this project.",
    );
  }

  await getActiveTask(workspaceId, projectId, taskId);

  const comment = await getComment(workspaceId, projectId, taskId, commentId);

  if (!comment.author.equals(userId)) {
    throw new ApiError(403, "Only the comment author can edit this comment.");
  }

  comment.content = content.trim();
  comment.editedAt = new Date();

  await comment.save();

  await recordCommentActivity({
    workspaceId,
    projectId,
    taskId,
    actorId: userId,
    action: "comment.updated",
    entityType: "comment",
    entityId: comment._id,
    description: "Updated a task comment.",
  });

  const populatedComment = await populateComment(Comment.findById(comment._id));

  broadcastCommentEvent({
    workspaceId,
    projectId,
    taskId,
    userId,
    event: "comment:updated",
    comment: populatedComment,
    commentId: comment._id,
  });

  return populatedComment;
};

// Soft-delete a comment.
// The author or workspace owner/admin can delete it.
const deleteComment = async (
  workspaceId,
  projectId,
  taskId,
  commentId,
  userId,
) => {
  const access = await getProjectAccess(workspaceId, projectId, userId);

  await getActiveTask(workspaceId, projectId, taskId);

  const comment = await getComment(workspaceId, projectId, taskId, commentId);

  const isAuthor = comment.author.equals(userId);

  if (!isAuthor && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "You do not have permission to delete this comment.",
    );
  }

  comment.isDeleted = true;
  comment.deletedAt = new Date();
  comment.content = "This comment has been deleted.";

  await comment.save();

  await recordCommentActivity({
    workspaceId,
    projectId,
    taskId,
    actorId: userId,
    action: "comment.deleted",
    entityType: "comment",
    entityId: comment._id,
    description: "Deleted a task comment.",
  });

  const result = {
    commentId: comment._id,
    deleted: true,
  };

  broadcastCommentEvent({
    workspaceId,
    projectId,
    taskId,
    userId,
    event: "comment:deleted",
    commentId: comment._id,
  });

  return result;
};

const commentService = {
  createComment,
  getTaskComments,
  updateComment,
  deleteComment,
};

export default commentService;
