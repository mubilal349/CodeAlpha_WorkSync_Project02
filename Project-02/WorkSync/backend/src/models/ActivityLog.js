import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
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
      default: null,
      index: true,
    },

    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
      index: true,
    },

    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Activity actor is required."],
      index: true,
    },

    action: {
      type: String,
      required: [true, "Activity action is required."],
      enum: [
        "workspace.created",
        "workspace.updated",
        "workspace.deleted",
        "workspace.member_added",
        "workspace.member_removed",
        "workspace.member_role_updated",
        "project.created",
        "project.updated",
        "project.archived",
        "project.member_added",
        "project.member_removed",
        "project.member_role_updated",
        "board.created",
        "board.updated",
        "board.column_added",
        "board.column_updated",
        "board.column_deleted",
        "task.created",
        "task.updated",
        "task.moved",
        "task.assigned",
        "task.unassigned",
        "task.archived",
        "comment.created",
        "comment.updated",
        "comment.deleted",
      ],
      index: true,
    },

    entityType: {
      type: String,
      required: [true, "Activity entity type is required."],
      enum: [
        "workspace",
        "project",
        "board",
        "column",
        "task",
        "comment",
        "member",
      ],
    },

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "Activity entity ID is required."],
    },

    description: {
      type: String,
      required: [true, "Activity description is required."],
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters."],
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Efficient workspace and project activity timelines.
activityLogSchema.index({ workspace: 1, createdAt: -1 });
activityLogSchema.index({ project: 1, createdAt: -1 });
activityLogSchema.index({ task: 1, createdAt: -1 });

// Activity records are append-only.
// New records can be created, but existing records cannot be saved again.
activityLogSchema.pre("save", function () {
  if (!this.isNew) {
    throw new Error("Activity logs cannot be modified.");
  }
});

// Block document-level update and delete operations.
activityLogSchema.pre(
  "updateOne",
  { document: true, query: false },
  function () {
    throw new Error("Activity logs cannot be modified.");
  },
);

activityLogSchema.pre(
  "deleteOne",
  { document: true, query: false },
  function () {
    throw new Error("Activity logs cannot be deleted.");
  },
);

// Block query-level update and replacement operations.
const immutableUpdateOperations = [
  "update",
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "replaceOne",
  "findOneAndReplace",
];

for (const operation of immutableUpdateOperations) {
  activityLogSchema.pre(operation, function () {
    throw new Error("Activity logs cannot be modified.");
  });
}

// Block query-level delete operations.
const immutableDeleteOperations = [
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
];

for (const operation of immutableDeleteOperations) {
  activityLogSchema.pre(operation, function () {
    throw new Error("Activity logs cannot be deleted.");
  });
}

// Block bulk operations that could bypass individual query middleware.
activityLogSchema.pre("bulkWrite", function () {
  throw new Error("Bulk operations on activity logs are not allowed.");
});

const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);

export default ActivityLog;
