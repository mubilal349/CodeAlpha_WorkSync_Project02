import authService from "../services/authService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Register a new user
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validated.body;

  const result = await authService.registerUser({
    name,
    email,
    password,
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        result,
        "Your WorkSync account has been created successfully.",
      ),
    );
});

// Login an existing user
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;

  const result = await authService.loginUser({
    email,
    password,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "You have logged in successfully."));
});

// Get the authenticated user's profile
const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Current user retrieved successfully."));
});

const authController = {
  register,
  login,
  getCurrentUser,
};

export default authController;
