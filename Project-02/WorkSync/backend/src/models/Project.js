import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: [true, "Project name is required."],
      trim: true,
      minlength: [2, "Project name must contain at least 2 characters."],
      maxlength: [100, "Project name cannot exceed 100 characters."],
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [1000, "Project description cannot exceed 1000 characters."],
    },

    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    visibility: {
      type: String,
      enum: ["private", "workspace"],
      default: "private",
    },

    status: {
      type: String,
      enum: ["active", "archived", "completed"],
      default: "active",
      index: true,
    },

    startDate: {
      type: Date,
      default: null,
    },

    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

projectSchema.index({ workspace: 1, slug: 1 }, { unique: true });

projectSchema.index({
  workspace: 1,
  status: 1,
  createdAt: -1,
});

projectSchema.index({
  manager: 1,
  createdAt: -1,
});

const Project = mongoose.model("Project", projectSchema);

export default Project;
