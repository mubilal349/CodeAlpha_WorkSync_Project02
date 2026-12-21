import { Router } from "express";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import uploadTaskAttachment from "../middleware/attachmentUploadMiddleware.js";

import { taskIdSchema } from "../validators/taskValidator.js";

import { uploadTaskAttachment as uploadTaskAttachmentController } from "../controllers/taskAttachmentController.js";

const router = Router({ mergeParams: true });

router.use(protect);

router.post(
  "/",
  validateMiddleware(taskIdSchema),
  uploadTaskAttachment,
  uploadTaskAttachmentController,
);

export default router;
