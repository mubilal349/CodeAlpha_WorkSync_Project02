import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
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

    board: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Board",
      required: [true, "Board is required."],
    },

    column: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "Board column is required."],
    },

    title: {
      type: String,
      required: [true, "Task title is required."],
      trim: true,
      minlength: [2, "Task title must contain at least 2 characters."],
      maxlength: [150, "Task title cannot exceed 150 characters."],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [5000, "Task description cannot exceed 5000 characters."],
      default: "",
    },

    priority: {
      type: String,
      enum: {
        values: ["low", "medium", "high", "urgent"],
        message: "Invalid task priority.",
      },
      default: "medium",
      index: true,
    },

    status: {
      type: String,
      enum: {
        values: ["todo", "in_progress", "done"],
        message: "Invalid task status.",
      },
      default: "todo",
      index: true,
    },

    assignees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    dueDate: {
      type: Date,
      default: null,
    },

    startDate: {
      type: Date,
      default: null,
    },

    order: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Task creator is required."],
    },

    completedAt: {
      type: Date,
      default: null,
    },

    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

taskSchema.index({
  project: 1,
  column: 1,
  isArchived: 1,
  order: 1,
});

taskSchema.index({
  workspace: 1,
  project: 1,
  createdAt: -1,
});

taskSchema.index({
  assignees: 1,
  dueDate: 1,
});

taskSchema.pre("validate", function () {
  if (this.startDate && this.dueDate && this.dueDate < this.startDate) {
    this.invalidate(
      "dueDate",
      "Task due date cannot be earlier than its start date.",
    );
  }
});

const Task = mongoose.model("Task", taskSchema);

export default Task;
