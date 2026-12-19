import { Router } from "express";

import myTaskController from "../controllers/myTaskController.js";
import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import { myTasksQuerySchema } from "../validators/myTaskValidator.js";

const router = Router();

router.use(protect);

router.get(
  "/my-tasks",
  validateMiddleware(myTasksQuerySchema),
  myTaskController.getMyTasks,
);

export default router;
