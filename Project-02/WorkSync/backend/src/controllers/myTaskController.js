import myTaskService from "../services/myTaskService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const getMyTasks = asyncHandler(async (req, res) => {
  const result = await myTaskService.getMyTasks(
    req.user.id,
    req.validated.query,
  );

  res
    .status(200)
    .json(new ApiResponse(200, result, "Your tasks fetched successfully."));
});

export default {
  getMyTasks,
};
