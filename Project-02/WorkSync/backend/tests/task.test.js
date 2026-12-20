import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

const {
  emitToProjectRoomMock,
  taskCreateMock,
  taskFindOneMock,
  taskFindByIdMock,
  taskFindMock,
  taskCountDocumentsMock,
  taskUpdateManyMock,
  taskBulkWriteMock,
  workspaceFindOneMock,
  workspaceMemberFindOneMock,
  workspaceMemberCountDocumentsMock,
  projectFindOneMock,
  projectMemberFindOneMock,
  projectMemberFindMock,
  boardFindOneMock,
  createNotificationsMock,
  createActivityLogMock,
} = vi.hoisted(() => ({
  emitToProjectRoomMock: vi.fn(),
  taskCreateMock: vi.fn(),
  taskFindOneMock: vi.fn(),
  taskFindByIdMock: vi.fn(),
  taskFindMock: vi.fn(),
  taskCountDocumentsMock: vi.fn(),
  taskUpdateManyMock: vi.fn(),
  taskBulkWriteMock: vi.fn(),
  workspaceFindOneMock: vi.fn(),
  workspaceMemberFindOneMock: vi.fn(),
  workspaceMemberCountDocumentsMock: vi.fn(),
  projectFindOneMock: vi.fn(),
  projectMemberFindOneMock: vi.fn(),
  projectMemberFindMock: vi.fn(),
  boardFindOneMock: vi.fn(),
  createNotificationsMock: vi.fn(),
  createActivityLogMock: vi.fn(),
}));

vi.mock("../src/sockets/index.js", () => ({
  emitToProjectRoom: emitToProjectRoomMock,
}));

vi.mock("../src/models/Task.js", () => ({
  default: {
    create: taskCreateMock,
    findOne: taskFindOneMock,
    findById: taskFindByIdMock,
    find: taskFindMock,
    countDocuments: taskCountDocumentsMock,
    updateMany: taskUpdateManyMock,
    bulkWrite: taskBulkWriteMock,
  },
}));

vi.mock("../src/models/Board.js", () => ({
  default: {
    findOne: boardFindOneMock,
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
    countDocuments: workspaceMemberCountDocumentsMock,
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
    find: projectMemberFindMock,
  },
}));

vi.mock("../src/services/notificationService.js", () => ({
  createNotifications: createNotificationsMock,
}));

vi.mock("../src/services/activityLogService.js", () => ({
  createActivityLog: createActivityLogMock,
}));

import taskService from "../src/services/taskService.js";

// Create a small thenable query mock supporting the Mongoose methods
// used by taskService.
const createQuery = (value) => {
  const query = {
    populate: vi.fn(() => query),
    sort: vi.fn(() => query),
    skip: vi.fn(() => query),
    limit: vi.fn(() => query),
    select: vi.fn(() => query),

    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };

  return query;
};

describe("Task real-time event broadcasting", () => {
  let workspaceId;
  let projectId;
  let userId;
  let taskId;
  let boardId;
  let todoColumnId;
  let progressColumnId;
  let doneColumnId;
  let assigneeId;

  let workspace;
  let workspaceMembership;
  let project;
  let projectMembership;
  let board;
  let task;
  let populatedTask;

  const getLastEvent = () => {
    const calls = emitToProjectRoomMock.mock.calls;

    return calls[calls.length - 1];
  };

  beforeEach(() => {
    vi.clearAllMocks();

    workspaceId = new mongoose.Types.ObjectId();
    projectId = new mongoose.Types.ObjectId();
    userId = new mongoose.Types.ObjectId();
    taskId = new mongoose.Types.ObjectId();
    boardId = new mongoose.Types.ObjectId();
    todoColumnId = new mongoose.Types.ObjectId();
    progressColumnId = new mongoose.Types.ObjectId();
    doneColumnId = new mongoose.Types.ObjectId();
    assigneeId = new mongoose.Types.ObjectId();

    workspace = {
      _id: workspaceId,
      status: "active",
    };

    workspaceMembership = {
      workspace: workspaceId,
      user: userId,
      role: "owner",
      status: "active",
    };

    project = {
      _id: projectId,
      workspace: workspaceId,
      visibility: "private",
    };

    projectMembership = {
      project: projectId,
      user: userId,
      role: "manager",
      status: "active",
    };

    board = {
      _id: boardId,
      columns: {
        id: (columnId) => {
          const columns = [
            {
              _id: todoColumnId,
              name: "To Do",
            },
            {
              _id: progressColumnId,
              name: "In Progress",
            },
            {
              _id: doneColumnId,
              name: "Done",
            },
          ];

          return columns.find(
            (column) => column._id.toString() === columnId.toString(),
          );
        },
      },
    };

    task = {
      _id: taskId,
      workspace: workspaceId,
      project: projectId,
      board: boardId,
      column: todoColumnId,
      title: "Original task",
      description: "Task description",
      priority: "medium",
      status: "todo",
      assignees: [],
      order: 0,
      createdBy: userId,
      completedAt: null,
      isArchived: false,
      startDate: null,
      dueDate: null,
      save: vi.fn().mockResolvedValue(undefined),
    };

    populatedTask = {
      ...task,
      assignees: [],
      createdBy: {
        _id: userId,
        name: "Test Owner",
        email: "owner@example.com",
      },
    };

    workspaceFindOneMock.mockResolvedValue(workspace);
    workspaceMemberFindOneMock.mockResolvedValue(workspaceMembership);
    workspaceMemberCountDocumentsMock.mockResolvedValue(1);

    projectFindOneMock.mockResolvedValue(project);
    projectMemberFindOneMock.mockResolvedValue(projectMembership);
    projectMemberFindMock.mockReturnValue(createQuery([{ user: assigneeId }]));

    boardFindOneMock.mockResolvedValue(board);

    taskCreateMock.mockResolvedValue(task);
    taskFindOneMock.mockResolvedValue(task);
    taskFindByIdMock.mockImplementation(() => createQuery(populatedTask));
    taskFindMock.mockImplementation(() => createQuery([]));
    taskCountDocumentsMock.mockResolvedValue(0);
    taskUpdateManyMock.mockResolvedValue({ modifiedCount: 0 });
    taskBulkWriteMock.mockResolvedValue({ modifiedCount: 0 });

    createNotificationsMock.mockResolvedValue([]);
    createActivityLogMock.mockResolvedValue(undefined);
    emitToProjectRoomMock.mockReturnValue(true);
  });

  it("broadcasts task:created after successfully creating a task", async () => {
    const result = await taskService.createTask(
      workspaceId,
      projectId,
      userId,
      {
        columnId: todoColumnId,
        title: "New task",
      },
    );

    expect(result).toBe(populatedTask);

    expect(emitToProjectRoomMock).toHaveBeenCalledOnce();

    const [emittedWorkspaceId, emittedProjectId, event, payload] =
      getLastEvent();

    expect(emittedWorkspaceId).toBe(workspaceId);
    expect(emittedProjectId).toBe(projectId);
    expect(event).toBe("task:created");

    expect(payload).toMatchObject({
      workspaceId: workspaceId.toString(),
      projectId: projectId.toString(),
      actorId: userId.toString(),
      task: populatedTask,
      metadata: {},
    });

    expect(payload.timestamp).toBeDefined();
  });

  it("broadcasts task:updated with changed fields and changes", async () => {
    const result = await taskService.updateTask(
      workspaceId,
      projectId,
      taskId,
      userId,
      {
        title: "Updated task",
        priority: "high",
      },
    );

    expect(result).toBe(populatedTask);

    const [, , event, payload] = getLastEvent();

    expect(event).toBe("task:updated");

    expect(payload.metadata.changedFields).toEqual(["title", "priority"]);

    expect(payload.metadata.changes).toMatchObject({
      title: {
        from: "Original task",
        to: "Updated task",
      },
      priority: {
        from: "medium",
        to: "high",
      },
    });

    expect(createActivityLogMock).toHaveBeenCalled();
  });

  it("does not broadcast task:updated when no values change", async () => {
    await taskService.updateTask(workspaceId, projectId, taskId, userId, {
      title: "Original task",
      priority: "medium",
    });

    expect(emitToProjectRoomMock).not.toHaveBeenCalled();
    expect(createNotificationsMock).not.toHaveBeenCalled();
  });

  it("broadcasts task:moved with previous and new column information", async () => {
    taskFindMock.mockReturnValueOnce(createQuery([]));

    const result = await taskService.moveTask(
      workspaceId,
      projectId,
      taskId,
      userId,
      {
        columnId: progressColumnId,
        order: 0,
      },
    );

    expect(result).toBe(populatedTask);

    const [, , event, payload] = getLastEvent();

    expect(event).toBe("task:moved");

    expect(payload.metadata).toMatchObject({
      previousColumnId: todoColumnId.toString(),
      newColumnId: progressColumnId.toString(),
      previousOrder: 0,
      newOrder: 0,
      previousStatus: "todo",
      newStatus: "in_progress",
    });
  });

  it("broadcasts task:assigned with previous and new assignees", async () => {
    const result = await taskService.assignTask(
      workspaceId,
      projectId,
      taskId,
      userId,
      [assigneeId.toString()],
    );

    expect(result).toBe(populatedTask);

    const [, , event, payload] = getLastEvent();

    expect(event).toBe("task:assigned");

    expect(payload.metadata).toEqual({
      previousAssignees: [],
      newAssignees: [assigneeId.toString()],
    });
  });

  it("broadcasts task:reordered with the updated task list", async () => {
    const secondTaskId = new mongoose.Types.ObjectId();

    const existingTasks = [
      {
        _id: taskId,
        order: 0,
        title: "First task",
      },
      {
        _id: secondTaskId,
        order: 1,
        title: "Second task",
      },
    ];

    const reorderedTasks = [
      {
        taskId: secondTaskId.toString(),
        order: 0,
      },
      {
        taskId: taskId.toString(),
        order: 1,
      },
    ];

    const updatedTaskList = [
      {
        _id: secondTaskId,
        title: "Second task",
        order: 0,
      },
      {
        _id: taskId,
        title: "First task",
        order: 1,
      },
    ];

    taskFindMock
      .mockReturnValueOnce(createQuery(existingTasks))
      .mockReturnValueOnce(createQuery(updatedTaskList));

    const result = await taskService.reorderTasks(
      workspaceId,
      projectId,
      userId,
      todoColumnId,
      reorderedTasks,
    );

    expect(result).toBe(updatedTaskList);

    const [, , event, payload] = getLastEvent();

    expect(event).toBe("task:reordered");
    expect(payload.task).toBe(updatedTaskList);

    expect(payload.metadata).toEqual({
      columnId: todoColumnId.toString(),
      reorderedTasks,
    });
  });

  it("broadcasts task:archived after successfully archiving a task", async () => {
    const result = await taskService.deleteTask(
      workspaceId,
      projectId,
      taskId,
      userId,
    );

    expect(result).toBe(task);
    expect(task.isArchived).toBe(true);

    const [, , event, payload] = getLastEvent();

    expect(event).toBe("task:archived");
    expect(payload.task).toBe(task);

    expect(payload.metadata).toEqual({
      title: "Original task",
      columnId: todoColumnId.toString(),
    });
  });

  it("does not fail a successful task creation when Socket.IO throws", async () => {
    emitToProjectRoomMock.mockImplementation(() => {
      throw new Error("Socket server unavailable");
    });

    const result = await taskService.createTask(
      workspaceId,
      projectId,
      userId,
      {
        columnId: todoColumnId,
        title: "Task without socket connection",
      },
    );

    expect(result).toBe(populatedTask);
    expect(taskCreateMock).toHaveBeenCalledOnce();
    expect(emitToProjectRoomMock).toHaveBeenCalledOnce();
  });
});
