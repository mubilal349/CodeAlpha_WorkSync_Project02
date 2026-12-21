import mongoose from "mongoose";

const taskAttachmentSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: [true, "Workspace is required."],
      index: true,
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project is required."],
    },

    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: [true, "Task is required."],
      index: true,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Uploader is required."],
    },

    originalName: {
      type: String,
      required: [true, "Original filename is required."],
      trim: true,
      maxlength: [255, "Filename cannot exceed 255 characters."],
    },

    publicId: {
      type: String,
      required: [true, "Cloudinary public ID is required."],
      trim: true,
    },

    secureUrl: {
      type: String,
      required: [true, "File URL is required."],
      trim: true,
    },

    resourceType: {
      type: String,
      enum: ["image", "raw"],
      required: [true, "Cloudinary resource type is required."],
    },

    format: {
      type: String,
      required: [true, "File format is required."],
      lowercase: true,
      trim: true,
    },

    mimeType: {
      type: String,
      required: [true, "File MIME type is required."],
      trim: true,
    },

    size: {
      type: Number,
      required: [true, "File size is required."],
      min: [1, "File cannot be empty."],
      max: [10 * 1024 * 1024, "File cannot exceed 10 MB."],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

taskAttachmentSchema.index({
  task: 1,
  createdAt: -1,
});

taskAttachmentSchema.index({
  workspace: 1,
  project: 1,
  task: 1,
});

const TaskAttachment = mongoose.model("TaskAttachment", taskAttachmentSchema);

export default TaskAttachment;
