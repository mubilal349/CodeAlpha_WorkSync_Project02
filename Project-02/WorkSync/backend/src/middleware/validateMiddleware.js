import ApiError from "../utils/ApiError.js";

const validateMiddleware = (schema) => {
  return (req, res, next) => {
    const validationResult = schema.safeParse({
      body: req.body ?? {},
      params: req.params,
      query: req.query,
    });

    if (!validationResult.success) {
      const errors = validationResult.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return next(new ApiError(400, "Request validation failed!", errors));
    }

    req.validated = validationResult.data;

    next();
  };
};

export default validateMiddleware;
