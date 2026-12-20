import userService from "../services/userService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Retrieve the authenticated user's profile.
const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Profile retrieved successfully."));
});

// Update profile information.
const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.validated.body);

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Profile updated successfully."));
});

// Upload or replace avatar.
const uploadAvatar = asyncHandler(async (req, res) => {
  const user = await userService.uploadAvatar(req.user.id, req.file);

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Profile avatar updated successfully."));
});

// Remove avatar.
const removeAvatar = asyncHandler(async (req, res) => {
  const user = await userService.removeAvatar(req.user.id);

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Profile avatar removed successfully."));
});

const userController = {
  getProfile,
  updateProfile,
  uploadAvatar,
  removeAvatar,
};

export default userController;
