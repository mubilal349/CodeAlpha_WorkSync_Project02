import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

const {
  emitToProjectRoomMock,
  commentCreateMock,
  commentFindOneMock,
  commentFindByIdMock,
  taskFindOneMock,
  workspaceFindOneMock,
  workspaceMemberFindOneMock,
  projectFindOneMock,
  projectMemberFindOneMock,
  createNotificationsMock,
  createActivityLogMock,
} = vi.hoisted(() => ({
  emitToProjectRoomMock: vi.fn(),
  commentCreateMock: vi.fn(),
  commentFindOneMock: vi.fn(),
  commentFindByIdMock: vi.fn(),
  taskFindOneMock: vi.fn(),
  workspaceFindOneMock: vi.fn(),
  workspaceMemberFindOneMock: vi.fn(),
  projectFindOneMock: vi.fn(),
  projectMemberFindOneMock: vi.fn(),
  createNotificationsMock: vi.fn(),
  createActivityLogMock: vi.fn(),
}));

vi.mock("../src/sockets/index.js", () => ({
  emitToProjectRoom: emitToProjectRoomMock,
}));

vi.mock("../src/models/Comment.js", () => ({
  default: {
    create: commentCreateMock,
    findOne: commentFindOneMock,
    findById: commentFindByIdMock,
  },
}));

vi.mock("../src/models/Task.js", () => ({
  default: {
    findOne: taskFindOneMock,
  },
}));

vi.mock("../src/models/Workspace.js", () => ({
  default: {
    findOne: workspaceFindOneMock,
  },
}));

vi.mock("../src/models/WorkspaceMember.js", () => ({
  default: {
    findOne: workspaceMemberFindOneMock,
  },
}));

vi.mock("../src/models/Project.js", () => ({
  default: {
    findOne: projectFindOneMock,
  },
}));

vi.mock("../src/models/ProjectMember.js", () => ({
  default: {
    findOne: projectMemberFindOneMock,
  },
}));

vi.mock("../src/services/notificationService.js", () => ({
  createNotifications: createNotificationsMock,
}));

vi.mock("../src/services/activityLogService.js", () => ({
  createActivityLog: createActivityLogMock,
}));

import commentService from "../src/services/commentService.js";

// Create a thenable Mongoose query mock.
const createQuery = (value) => {
  const query = {
    populate: vi.fn(() => query),

    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };

  return query;
};

describe("Comment real-time event broadcasting", () => {
  let workspaceId;
  let projectId;
  let taskId;
  let commentId;
  let userId;
  let assigneeId;

  let task;
  let comment;
  let populatedComment;

  const getLastEvent = () => {
    const calls = emitToProjectRoomMock.mock.calls;

    return calls[calls.length - 1];
  };

  beforeEach(() => {
    vi.clearAllMocks();

    workspaceId = new mongoose.Types.ObjectId();
    projectId = new mongoose.Types.ObjectId();
    taskId = new mongoose.Types.ObjectId();
    commentId = new mongoose.Types.ObjectId();
    userId = new mongoose.Types.ObjectId();
    assigneeId = new mongoose.Types.ObjectId();

    task = {
      _id: taskId,
      title: "Test task",
      assignees: [],
      isArchived: false,
    };

    comment = {
      _id: commentId,
      workspace: workspaceId,
      project: projectId,
      task: taskId,
      author: {
        equals: (id) => id.toString() === userId.toString(),
      },
      content: "Original comment",
      editedAt: null,
      isDeleted: false,
      deletedAt: null,
      save: vi.fn().mockResolvedValue(undefined),
    };

    populatedComment = {
      _id: commentId,
      workspace: workspaceId,
      project: projectId,
      task: taskId,
      author: {
        _id: userId,
        name: "Test User",
        email: "test@example.com",
        avatar: null,
      },
      content: "Original comment",
    };

    workspaceFindOneMock.mockResolvedValue({
      _id: workspaceId,
      status: "active",
    });

    workspaceMemberFindOneMock.mockResolvedValue({
      workspace: workspaceId,
      user: userId,
      role: "owner",
      status: "active",
    });

    projectFindOneMock.mockResolvedValue({
      _id: projectId,
      workspace: workspaceId,
      visibility: "private",
    });

    projectMemberFindOneMock.mockResolvedValue({
      project: projectId,
      user: userId,
      status: "active",
    });

    taskFindOneMock.mockResolvedValue(task);

    commentCreateMock.mockResolvedValue(comment);
    commentFindOneMock.mockResolvedValue(comment);
    commentFindByIdMock.mockImplementation(() => createQuery(populatedComment));

    createNotificationsMock.mockResolvedValue([]);
    createActivityLogMock.mockResolvedValue(undefined);
    emitToProjectRoomMock.mockReturnValue(true);
  });

  it("broadcasts comment:created with the populated comment", async () => {
    const result = await commentService.createComment(
      workspaceId,
      projectId,
      taskId,
      userId,
      "  New comment  ",
    );

    expect(result).toBe(populatedComment);

    expect(commentCreateMock).toHaveBeenCalledWith({
      workspace: workspaceId,
      project: projectId,
      task: taskId,
      author: userId,
      content: "New comment",
    });

    expect(emitToProjectRoomMock).toHaveBeenCalledOnce();

    const [emittedWorkspaceId, emittedProjectId, event, payload] =
      getLastEvent();

    expect(emittedWorkspaceId).toBe(workspaceId);
    expect(emittedProjectId).toBe(projectId);
    expect(event).toBe("comment:created");

    expect(payload).toMatchObject({
      workspaceId: workspaceId.toString(),
      projectId: projectId.toString(),
      taskId: taskId.toString(),
      actorId: userId.toString(),
      comment: populatedComment,
      commentId: commentId.toString(),
    });

    expect(payload.timestamp).toBeDefined();
    expect(createActivityLogMock).toHaveBeenCalledOnce();
  });

  it("broadcasts comment:updated with the populated comment", async () => {
    populatedComment.content = "Updated comment";

    const result = await commentService.updateComment(
      workspaceId,
      projectId,
      taskId,
      commentId,
      userId,
      "  Updated comment  ",
    );

    expect(result).toBe(populatedComment);
    expect(comment.content).toBe("Updated comment");
    expect(comment.editedAt).toBeInstanceOf(Date);
    expect(comment.save).toHaveBeenCalledOnce();

    const [, , event, payload] = getLastEvent();

    expect(event).toBe("comment:updated");

    expect(payload).toMatchObject({
      workspaceId: workspaceId.toString(),
      projectId: projectId.toString(),
      taskId: taskId.toString(),
      actorId: userId.toString(),
      comment: populatedComment,
      commentId: commentId.toString(),
    });

    expect(createActivityLogMock).toHaveBeenCalledOnce();
  });

  it("broadcasts comment:deleted with the deleted comment ID", async () => {
    const result = await commentService.deleteComment(
      workspaceId,
      projectId,
      taskId,
      commentId,
      userId,
    );

    expect(result).toEqual({
      commentId,
      deleted: true,
    });

    expect(comment.isDeleted).toBe(true);
    expect(comment.deletedAt).toBeInstanceOf(Date);
    expect(comment.content).toBe("This comment has been deleted.");
    expect(comment.save).toHaveBeenCalledOnce();

    const [, , event, payload] = getLastEvent();

    expect(event).toBe("comment:deleted");

    expect(payload).toMatchObject({
      workspaceId: workspaceId.toString(),
      projectId: projectId.toString(),
      taskId: taskId.toString(),
      actorId: userId.toString(),
      comment: null,
      commentId: commentId.toString(),
    });

    expect(createActivityLogMock).toHaveBeenCalledOnce();
  });

  it("does not fail comment creation when Socket.IO throws", async () => {
    emitToProjectRoomMock.mockImplementation(() => {
      throw new Error("Socket server unavailable");
    });

    const result = await commentService.createComment(
      workspaceId,
      projectId,
      taskId,
      userId,
      "Comment without socket connection",
    );

    expect(result).toBe(populatedComment);
    expect(commentCreateMock).toHaveBeenCalledOnce();
    expect(emitToProjectRoomMock).toHaveBeenCalledOnce();
  });

  it("does not fail comment updates when Socket.IO throws", async () => {
    emitToProjectRoomMock.mockImplementation(() => {
      throw new Error("Socket server unavailable");
    });

    const result = await commentService.updateComment(
      workspaceId,
      projectId,
      taskId,
      commentId,
      userId,
      "Updated despite socket failure",
    );

    expect(result).toBe(populatedComment);
    expect(comment.save).toHaveBeenCalledOnce();
  });

  it("does not fail comment deletion when Socket.IO throws", async () => {
    emitToProjectRoomMock.mockImplementation(() => {
      throw new Error("Socket server unavailable");
    });

    const result = await commentService.deleteComment(
      workspaceId,
      projectId,
      taskId,
      commentId,
      userId,
    );

    expect(result.deleted).toBe(true);
    expect(comment.save).toHaveBeenCalledOnce();
  });

  it("does not broadcast when comment creation is rejected by permissions", async () => {
    projectMemberFindOneMock.mockResolvedValueOnce(null);

    workspaceMemberFindOneMock.mockResolvedValueOnce({
      workspace: workspaceId,
      user: userId,
      role: "member",
      status: "active",
    });

    await expect(
      commentService.createComment(
        workspaceId,
        projectId,
        taskId,
        userId,
        "Unauthorized comment",
      ),
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(commentCreateMock).not.toHaveBeenCalled();
    expect(emitToProjectRoomMock).not.toHaveBeenCalled();
  });
});
