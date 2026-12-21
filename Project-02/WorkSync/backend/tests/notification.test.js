import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

const {
  emitToUserMock,
  notificationCreateMock,
  notificationInsertManyMock,
  notificationFindMock,
  notificationCountDocumentsMock,
  notificationFindOneAndUpdateMock,
  notificationUpdateManyMock,
  notificationFindOneAndDeleteMock,
  notificationDeleteManyMock,
} = vi.hoisted(() => ({
  emitToUserMock: vi.fn(),
  notificationCreateMock: vi.fn(),
  notificationInsertManyMock: vi.fn(),
  notificationFindMock: vi.fn(),
  notificationCountDocumentsMock: vi.fn(),
  notificationFindOneAndUpdateMock: vi.fn(),
  notificationUpdateManyMock: vi.fn(),
  notificationFindOneAndDeleteMock: vi.fn(),
  notificationDeleteManyMock: vi.fn(),
}));

vi.mock("../src/sockets/index.js", () => ({
  emitToUser: emitToUserMock,
}));

vi.mock("../src/models/Notification.js", () => ({
  default: {
    create: notificationCreateMock,
    insertMany: notificationInsertManyMock,
    find: notificationFindMock,
    countDocuments: notificationCountDocumentsMock,
    findOneAndUpdate: notificationFindOneAndUpdateMock,
    updateMany: notificationUpdateManyMock,
    findOneAndDelete: notificationFindOneAndDeleteMock,
    deleteMany: notificationDeleteManyMock,
  },
}));

import notificationService from "../src/services/notificationService.js";

const createQuery = (value) => {
  const query = {
    populate: vi.fn(() => query),
    sort: vi.fn(() => query),
    skip: vi.fn(() => query),
    limit: vi.fn(() => query),
    select: vi.fn(() => query),
    lean: vi.fn(() => query),

    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };

  return query;
};

describe("Notification service", () => {
  let recipientId;
  let senderId;
  let workspaceId;
  let projectId;
  let taskId;
  let notificationId;
  let notification;

  beforeEach(() => {
    vi.clearAllMocks();

    recipientId = new mongoose.Types.ObjectId();
    senderId = new mongoose.Types.ObjectId();
    workspaceId = new mongoose.Types.ObjectId();
    projectId = new mongoose.Types.ObjectId();
    taskId = new mongoose.Types.ObjectId();
    notificationId = new mongoose.Types.ObjectId();

    notification = {
      _id: notificationId,
      recipient: recipientId,
      sender: senderId,
      workspace: workspaceId,
      project: projectId,
      task: taskId,
      type: "task_assigned",
      title: "You were assigned a task",
      message: "A task was assigned to you.",
      link: "/workspaces/test/projects/test",
      metadata: {},
      isRead: false,
      readAt: null,
    };

    notificationCreateMock.mockResolvedValue([notification]);
    notificationInsertManyMock.mockResolvedValue([notification]);
    notificationFindMock.mockReturnValue(createQuery([notification]));
    notificationCountDocumentsMock.mockResolvedValue(1);
    notificationFindOneAndUpdateMock.mockResolvedValue({
      ...notification,
      isRead: true,
      readAt: new Date(),
    });
    notificationUpdateManyMock.mockResolvedValue({ modifiedCount: 2 });
    notificationFindOneAndDeleteMock.mockResolvedValue(notification);
    notificationDeleteManyMock.mockResolvedValue({ deletedCount: 3 });
    emitToUserMock.mockReturnValue(true);
  });

  it("creates a notification and sends it to the recipient", async () => {
    const result = await notificationService.createNotification({
      recipient: recipientId,
      sender: senderId,
      workspace: workspaceId,
      project: projectId,
      task: taskId,
      type: "task_assigned",
      title: "You were assigned a task",
      message: "A task was assigned to you.",
      link: "/workspaces/test/projects/test",
      metadata: { source: "task" },
    });

    expect(result).toBe(notification);

    expect(notificationCreateMock).toHaveBeenCalledWith([
      expect.objectContaining({
        recipient: recipientId,
        sender: senderId,
        type: "task_assigned",
        title: "You were assigned a task",
      }),
    ]);

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:new",
      notification,
    );

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:unread-count",
      { unreadCount: 1 },
    );
  });

  it("creates multiple notifications and delivers each one", async () => {
    const secondNotification = {
      ...notification,
      _id: new mongoose.Types.ObjectId(),
    };

    notificationInsertManyMock.mockResolvedValue([
      notification,
      secondNotification,
    ]);

    const result = await notificationService.createNotifications([
      {
        recipient: recipientId,
        type: "task_assigned",
        title: "Task assigned",
        message: "You have been assigned a task.",
      },
      {
        recipient: recipientId,
        type: "comment_added",
        title: "New comment",
        message: "Someone commented on your task.",
      },
    ]);

    expect(result).toEqual([notification, secondNotification]);
    expect(notificationInsertManyMock).toHaveBeenCalledOnce();

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:new",
      notification,
    );

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:new",
      secondNotification,
    );
  });

  it("returns an empty array when there are no valid bulk notifications", async () => {
    const result = await notificationService.createNotifications([
      {},
      { title: "Missing recipient" },
      {
        recipient: recipientId,
        title: "Missing type",
        message: "Missing notification type.",
      },
    ]);

    expect(result).toEqual([]);
    expect(notificationInsertManyMock).not.toHaveBeenCalled();
    expect(emitToUserMock).not.toHaveBeenCalled();
  });

  it("does not fail notification creation when socket delivery throws", async () => {
    emitToUserMock.mockImplementation(() => {
      throw new Error("Socket server unavailable");
    });

    const result = await notificationService.createNotification({
      recipient: recipientId,
      type: "system",
      title: "System update",
      message: "A system update is available.",
    });

    expect(result).toBe(notification);
    expect(notificationCreateMock).toHaveBeenCalledOnce();
    expect(emitToUserMock).toHaveBeenCalled();
  });

  it("lists notifications for the requested recipient with pagination", async () => {
    const result = await notificationService.getUserNotifications(recipientId, {
      page: 2,
      limit: 10,
    });

    expect(notificationFindMock).toHaveBeenCalledWith({
      recipient: recipientId,
    });

    const query = notificationFindMock.mock.results[0].value;

    expect(query.populate).toHaveBeenCalled();
    expect(query.sort).toHaveBeenCalled();
    expect(query.skip).toHaveBeenCalledWith(10);
    expect(query.limit).toHaveBeenCalledWith(10);
    expect(query.lean).toHaveBeenCalled();

    expect(result).toMatchObject({
      notifications: [notification],
      pagination: {
        page: 2,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
      unreadCount: 1,
    });
  });

  it("filters the notification list to unread notifications when requested", async () => {
    await notificationService.getUserNotifications(recipientId, {
      page: 1,
      limit: 20,
      unreadOnly: true,
    });

    expect(notificationFindMock).toHaveBeenCalledWith({
      recipient: recipientId,
      isRead: false,
    });
  });

  it("returns the unread notification count for a recipient", async () => {
    notificationCountDocumentsMock.mockResolvedValue(4);

    const result =
      await notificationService.getUnreadNotificationCount(recipientId);

    expect(result).toBe(4);
    expect(notificationCountDocumentsMock).toHaveBeenCalledWith({
      recipient: recipientId,
      isRead: false,
    });
  });

  it("marks a notification as read only for its recipient", async () => {
    const result = await notificationService.markNotificationAsRead(
      notificationId,
      recipientId,
    );

    expect(notificationFindOneAndUpdateMock).toHaveBeenCalledWith(
      {
        _id: notificationId,
        recipient: recipientId,
      },
      {
        $set: {
          isRead: true,
          readAt: expect.any(Date),
        },
      },
      { new: true, runValidators: true },
    );

    expect(result.isRead).toBe(true);

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:read",
      expect.objectContaining({
        notificationId: notificationId.toString(),
      }),
    );
  });

  it("marks all unread notifications as read for the recipient", async () => {
    const result =
      await notificationService.markAllNotificationsAsRead(recipientId);

    expect(notificationUpdateManyMock).toHaveBeenCalledWith(
      {
        recipient: recipientId,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: expect.any(Date),
        },
      },
    );

    expect(result).toEqual({ modifiedCount: 2 });

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:read-all",
      { modifiedCount: 2 },
    );

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:unread-count",
      { unreadCount: 0 },
    );
  });

  it("deletes a notification only when it belongs to the recipient", async () => {
    const result = await notificationService.deleteNotification(
      notificationId,
      recipientId,
    );

    expect(notificationFindOneAndDeleteMock).toHaveBeenCalledWith({
      _id: notificationId,
      recipient: recipientId,
    });

    expect(result).toBe(notification);

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:deleted",
      { notificationId: notificationId.toString() },
    );
  });

  it("deletes all notifications belonging to the recipient", async () => {
    const result =
      await notificationService.deleteAllNotifications(recipientId);

    expect(notificationDeleteManyMock).toHaveBeenCalledWith({
      recipient: recipientId,
    });

    expect(result).toEqual({ deletedCount: 3 });

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:deleted-all",
      { deletedCount: 3 },
    );

    expect(emitToUserMock).toHaveBeenCalledWith(
      recipientId.toString(),
      "notification:unread-count",
      { unreadCount: 0 },
    );
  });

  it("rejects invalid notification IDs when marking a notification as read", async () => {
    await expect(
      notificationService.markNotificationAsRead(
        "invalid-notification-id",
        recipientId,
      ),
    ).rejects.toThrow();

    expect(notificationFindOneAndUpdateMock).not.toHaveBeenCalled();
  });

  it("rejects invalid notification IDs when deleting a notification", async () => {
    await expect(
      notificationService.deleteNotification(
        "invalid-notification-id",
        recipientId,
      ),
    ).rejects.toThrow();

    expect(notificationFindOneAndDeleteMock).not.toHaveBeenCalled();
  });
});
