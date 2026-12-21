import multer from "multer";

import ApiError from "../utils/ApiError.js";

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_ATTACHMENT_SIZE,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return callback(
        new ApiError(
          400,
          "Unsupported file type. Upload an image, document, spreadsheet, presentation, or ZIP file.",
        ),
      );
    }

    callback(null, true);
  },
});

const uploadTaskAttachment = (req, res, next) => {
  upload.single("attachment")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new ApiError(400, "Attachment cannot exceed 10 MB."));
      }

      if (error.code === "LIMIT_FILE_COUNT") {
        return next(
          new ApiError(400, "Only one attachment can be uploaded at a time."),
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

export default uploadTaskAttachment;
