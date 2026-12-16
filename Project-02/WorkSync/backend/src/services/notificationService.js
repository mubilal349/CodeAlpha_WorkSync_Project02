import mongoose from "mongoose";

import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import { emitToUser } from "../sockets/index.js";

const emitNotification = async (notification) => {
  try {
    const recipientId = notification.recipient.toString();

    emitToUser(recipientId, "notification:new", notification);

    const unreadCount = await Notification.countDocuments({
      recipient: recipientId,
      isRead: false,
    });

    emitToUser(recipientId, "notification:unread-count", {
      unreadCount,
    });
  } catch (error) {
    // Real-time delivery must not interrupt notification persistence.
    console.error("Notification socket delivery failed:", error.message);
  }
};

const createNotification = async ({
  recipient,
  sender = null,
  workspace = null,
  project = null,
  task = null,
  type,
  title,
  message,
  link = null,
  metadata = {},
}) => {
  if (!recipient || !type || !title || !message) {
    throw new ApiError(
      400,
      "Recipient, type, title, and message are required.",
    );
  }

  const [notification] = await Notification.create([
    {
      recipient,
      sender,
      workspace,
      project,
      task,
      type,
      title,
      message,
      link,
      metadata,
    },
  ]);

  await emitNotification(notification);

  return notification;
};

const createNotifications = async (notifications) => {
  if (!Array.isArray(notifications) || notifications.length === 0) {
    return [];
  }

  const validNotifications = notifications.filter(
    (notification) =>
      notification.recipient &&
      notification.type &&
      notification.title &&
      notification.message,
  );

  if (validNotifications.length === 0) {
    return [];
  }

  const createdNotifications = await Notification.insertMany(
    validNotifications,
    {
      ordered: false,
    },
  );

  await Promise.all(
    createdNotifications.map((notification) => emitNotification(notification)),
  );

  return createdNotifications;
};

const getUserNotifications = async (
  userId,
  { page = 1, limit = 20, unreadOnly = false } = {},
) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

  const filter = {
    recipient: userId,
  };

  if (unreadOnly === true || unreadOnly === "true") {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate("sender", "name email avatar")
      .populate("workspace", "name slug")
      .populate("project", "name")
      .populate("task", "title")
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize)
      .lean(),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      recipient: userId,
      isRead: false,
    }),
  ]);

  return {
    notifications,
    pagination: {
      page: currentPage,
      limit: pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
    unreadCount,
  };
};

const getUnreadNotificationCount = async (userId) => {
  return Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });
};

const markNotificationAsRead = async (notificationId, userId) => {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new ApiError(400, "Invalid notification ID.");
  }

  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      recipient: userId,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!notification) {
    throw new ApiError(404, "Notification not found.");
  }

  emitToUser(userId.toString(), "notification:read", {
    notificationId: notification._id.toString(),
  });

  const unreadCount = await getUnreadNotificationCount(userId);

  emitToUser(userId.toString(), "notification:unread-count", {
    unreadCount,
  });

  return notification;
};

const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    {
      recipient: userId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
  );

  emitToUser(userId.toString(), "notification:read-all", {
    modifiedCount: result.modifiedCount,
  });

  emitToUser(userId.toString(), "notification:unread-count", {
    unreadCount: 0,
  });

  return {
    modifiedCount: result.modifiedCount,
  };
};

const deleteNotification = async (notificationId, userId) => {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new ApiError(400, "Invalid notification ID.");
  }

  const notification = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: userId,
  });

  if (!notification) {
    throw new ApiError(404, "Notification not found.");
  }

  emitToUser(userId.toString(), "notification:deleted", {
    notificationId: notification._id.toString(),
  });

  const unreadCount = await getUnreadNotificationCount(userId);

  emitToUser(userId.toString(), "notification:unread-count", {
    unreadCount,
  });

  return notification;
};

const deleteAllNotifications = async (userId) => {
  const result = await Notification.deleteMany({
    recipient: userId,
  });

  emitToUser(userId.toString(), "notification:deleted-all", {
    deletedCount: result.deletedCount,
  });

  emitToUser(userId.toString(), "notification:unread-count", {
    unreadCount: 0,
  });

  return {
    deletedCount: result.deletedCount,
  };
};

const notificationService = {
  createNotification,
  createNotifications,
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
};

export {
  createNotification,
  createNotifications,
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
};

export default notificationService;
