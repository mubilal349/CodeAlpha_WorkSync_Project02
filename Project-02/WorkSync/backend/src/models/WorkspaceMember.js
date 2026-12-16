import mongoose from "mongoose";

const workspaceMemberSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    role: {
      type: String,
      enum: ["owner", "admin", "member"],
      default: "member",
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "suspended", "removed"],
      default: "active",
    },

    joinedAt: {
      type: Date,
      default: Date.now,
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// A user can have only one membership record per workspace.
workspaceMemberSchema.index({ workspace: 1, user: 1 }, { unique: true });

// Efficiently retrieve a user's active workspace memberships.
workspaceMemberSchema.index({
  user: 1,
  status: 1,
  createdAt: -1,
});

const WorkspaceMember = mongoose.model(
  "WorkspaceMember",
  workspaceMemberSchema,
);

export default WorkspaceMember;
