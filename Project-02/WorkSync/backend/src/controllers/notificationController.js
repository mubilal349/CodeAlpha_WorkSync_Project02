import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

import notificationService from "../services/notificationService.js";

const getNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getUserNotifications(req.user.id, {
    page: req.validated.query.page,
    limit: req.validated.query.limit,
    unreadOnly: req.validated.query.unreadOnly,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(200, result, "Notifications retrieved successfully."),
    );
});

const getUnreadNotificationCount = asyncHandler(async (req, res) => {
  const unreadCount = await notificationService.getUnreadNotificationCount(
    req.user.id,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { unreadCount },
        "Unread notification count retrieved successfully.",
      ),
    );
});

const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationAsRead(
    req.params.notificationId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, notification, "Notification marked as read."));
});

const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsAsRead(
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, result, "All notifications marked as read."));
});

const deleteNotification = asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(
    req.params.notificationId,
    req.user.id,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Notification deleted successfully."));
});

const deleteAllNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.deleteAllNotifications(req.user.id);

  return res
    .status(200)
    .json(
      new ApiResponse(200, result, "All notifications deleted successfully."),
    );
});

export {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
};
