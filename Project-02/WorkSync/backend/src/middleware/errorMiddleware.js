import ApiError from "../utils/ApiError.js";

const errorMiddleware = (err, req, res, next) => {
  let error = err;

  // Handle MongoDB duplicate-key errors.
  if (error?.code === 11000) {
    const duplicateField = Object.keys(error.keyValue || {})[0];

    const message =
      duplicateField === "email"
        ? "An account with this email already exists."
        : "A record with this value already exists.";

    error = new ApiError(409, message);
  }

  // Normalize unexpected errors.
  if (!(error instanceof ApiError)) {
    error = new ApiError(
      error.statusCode || error.status || 500,
      error.message || "Internal server error!",
    );
  }

  const statusCode = error.statusCode || 500;

  const response = {
    success: false,
    message:
      statusCode >= 500 && process.env.NODE_ENV === "production"
        ? "Internal server error!"
        : error.message,
    errors: error.errors || [],
  };

  if (process.env.NODE_ENV !== "production") {
    response.stack = error.stack;
  }

  return res.status(statusCode).json(response);
};

export default errorMiddleware;
