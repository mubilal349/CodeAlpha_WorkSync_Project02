import multer from "multer";

import ApiError from "../utils/ApiError.js";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_AVATAR_SIZE,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(
        new ApiError(400, "Only JPG, PNG, and WebP images are allowed."),
      );
    }

    callback(null, true);
  },
});

const uploadAvatar = (req, res, next) => {
  upload.single("avatar")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new ApiError(400, "Avatar image cannot exceed 5 MB."));
      }

      if (error.code === "LIMIT_FILE_COUNT") {
        return next(
          new ApiError(400, "Only one avatar image can be uploaded."),
        );
      }

      return next(new ApiError(400, error.message));
    }

    if (error) {
      return next(error);
    }

    next();
  });
};

export default uploadAvatar;
