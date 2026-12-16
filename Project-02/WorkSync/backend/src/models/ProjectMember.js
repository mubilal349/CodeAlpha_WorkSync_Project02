import mongoose from "mongoose";

const projectMemberSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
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
      enum: ["manager", "contributor", "viewer"],
      default: "contributor",
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "suspended", "removed"],
      default: "active",
      index: true,
    },

    joinedAt: {
      type: Date,
      default: Date.now,
    },

    addedBy: {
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

projectMemberSchema.index({ project: 1, user: 1 }, { unique: true });

projectMemberSchema.index({
  user: 1,
  status: 1,
  createdAt: -1,
});

const ProjectMember = mongoose.model("ProjectMember", projectMemberSchema);

export default ProjectMember;
