import { Router } from "express";

import {
  createBoard,
  getBoard,
  updateBoard,
  addColumn,
  updateColumn,
  deleteColumn,
  reorderColumns,
} from "../controllers/boardController.js";

import { protect } from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createBoardSchema,
  updateBoardSchema,
  addBoardColumnSchema,
  updateBoardColumnSchema,
  deleteBoardColumnSchema,
  reorderBoardColumnsSchema,
} from "../validators/boardValidator.js";

const router = Router({ mergeParams: true });

router.use(protect);

// Board operations
router
  .route("/")
  .post(validateMiddleware(createBoardSchema), createBoard)
  .get(getBoard)
  .patch(validateMiddleware(updateBoardSchema), updateBoard);

// Column operations
router.post("/columns", validateMiddleware(addBoardColumnSchema), addColumn);

router.patch(
  "/columns/reorder",
  validateMiddleware(reorderBoardColumnsSchema),
  reorderColumns,
);

router
  .route("/columns/:columnId")
  .patch(validateMiddleware(updateBoardColumnSchema), updateColumn)
  .delete(validateMiddleware(deleteBoardColumnSchema), deleteColumn);

export default router;
