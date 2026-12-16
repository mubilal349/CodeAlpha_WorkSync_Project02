import mongoose from "mongoose";

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Workspace name is required."],
      trim: true,
      minlength: [2, "Workspace name must contain at least 2 characters."],
      maxlength: [100, "Workspace name cannot exceed 100 characters."],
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
      maxlength: [500, "Description cannot exceed 500 characters."],
    },

    logo: {
      type: String,
      default: null,
      trim: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    settings: {
      visibility: {
        type: String,
        enum: ["private", "public"],
        default: "private",
      },
    },

    status: {
      type: String,
      enum: ["active", "archived", "deleted"],
      default: "active",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

workspaceSchema.index({ slug: 1 }, { unique: true });

workspaceSchema.index({ owner: 1, createdAt: -1 });

const Workspace = mongoose.model("Workspace", workspaceSchema);

export default Workspace;
