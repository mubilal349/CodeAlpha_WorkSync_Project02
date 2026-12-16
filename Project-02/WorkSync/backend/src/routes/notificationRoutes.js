import { Router } from "express";

import { protect } from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";

import {
  notificationListSchema,
  notificationIdSchema,
} from "../validators/notificationValidator.js";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
} from "../controllers/notificationController.js";

const router = Router();

router.use(protect);

router.get("/", validate(notificationListSchema), getNotifications);

router.get("/unread-count", getUnreadNotificationCount);

router.patch("/read-all", markAllNotificationsAsRead);

router.patch(
  "/:notificationId/read",
  validate(notificationIdSchema),
  markNotificationAsRead,
);

router.delete("/all", deleteAllNotifications);

router.delete(
  "/:notificationId",
  validate(notificationIdSchema),
  deleteNotification,
);

export default router;
